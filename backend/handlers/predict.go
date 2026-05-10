package handlers

import (
	"context"
	"encoding/json"
	"log"
	"math"
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"github.com/redis/go-redis/v9"

	"hackathon-backend-go/config"
	"hackathon-backend-go/models"
)

// Tox21 endpoint IDs — must match frontend src/constants/tox21.ts
var tox21EndpointIDs = []string{
	"NR-AR", "NR-AR-LBD", "NR-AhR", "NR-Aromatase", "NR-ER", "NR-ER-LBD",
	"NR-PPAR-gamma", "SR-ARE", "SR-ATAD5", "SR-HSE", "SR-MMP", "SR-p53",
}

func clamp01(x float64) float64 {
	if x < 0 {
		return 0
	}
	if x > 1 {
		return 1
	}
	return x
}

func derefStr(s *string) string {
	if s == nil {
		return ""
	}
	return *s
}

func riskBandFromToxClass(tc *string) string {
	if tc == nil {
		return ""
	}
	switch *tc {
	case "Non-toxic", "Low":
		return "Lower concern"
	case "Moderate":
		return "Elevated concern"
	case "High":
		return "Higher concern"
	default:
		return ""
	}
}

func extraRadarAndShap(p *models.Prediction) (radar []gin.H, shap []gin.H) {
	if len(p.ExtraData) == 0 {
		return nil, nil
	}
	var aux struct {
		DescriptorsRadar []struct {
			Metric   string  `json:"metric"`
			Molecule float64 `json:"molecule"`
			Ideal    float64 `json:"ideal"`
		} `json:"descriptors_radar"`
		Shap []struct {
			Feature string  `json:"feature"`
			Value   float64 `json:"value"`
		} `json:"shap"`
	}
	if err := json.Unmarshal(p.ExtraData, &aux); err != nil {
		return nil, nil
	}
	for _, r := range aux.DescriptorsRadar {
		radar = append(radar, gin.H{
			"metric":   r.Metric,
			"molecule": r.Molecule,
			"ideal":    r.Ideal,
		})
	}
	for _, s := range aux.Shap {
		shap = append(shap, gin.H{"feature": s.Feature, "value": s.Value})
	}
	return radar, shap
}

func meanEndpoint01(endpoints map[string]float64) float64 {
	if len(endpoints) == 0 {
		return 0
	}
	var s float64
	for _, v := range endpoints {
		s += v
	}
	return s / float64(len(endpoints))
}

func baselineEndpointsFromExtra(p *models.Prediction, baseline float64) map[string]float64 {
	out := make(map[string]float64)
	b := clamp01(baseline)
	for _, id := range tox21EndpointIDs {
		out[id] = b
	}
	if len(p.ExtraData) == 0 {
		return out
	}
	var raw map[string]json.RawMessage
	if err := json.Unmarshal(p.ExtraData, &raw); err != nil {
		return out
	}
	eps, ok := raw["endpoints"]
	if !ok {
		return out
	}
	var m map[string]float64
	if err := json.Unmarshal(eps, &m); err != nil {
		return out
	}
	for k, v := range m {
		out[k] = clamp01(v)
	}
	return out
}

func compositeScore(p *models.Prediction) float64 {
	if p.ToxScore == nil {
		return 0
	}
	v := *p.ToxScore
	if v <= 1.0 {
		return v * 100
	}
	return v
}

func baselineForEndpoints(p *models.Prediction) float64 {
	if p.ToxScore == nil {
		return 0
	}
	v := *p.ToxScore
	if v > 1.0 {
		return v / 100.0
	}
	return v
}

// predictionToPredictResponse maps a completed Prediction row to the JSON shape expected by the Vite app (see frontend/src/api/types.ts).
func predictionToPredictResponse(p *models.Prediction) gin.H {
	base := baselineForEndpoints(p)
	endpoints := baselineEndpointsFromExtra(p, base)
	radar, shapRows := extraRadarAndShap(p)

	cs := compositeScore(p)
	if len(p.ExtraData) > 0 {
		var raw map[string]json.RawMessage
		if err := json.Unmarshal(p.ExtraData, &raw); err == nil {
			if _, ok := raw["endpoints"]; ok {
				m := meanEndpoint01(endpoints)
				cs = math.Round(m * 100)
			}
		}
	}

	rb := riskBandFromToxClass(p.ToxClass)
	explain := derefStr(p.LLMExplanation)

	logLines := []string{
		"[api] SMILES resolved: " + truncateRunes(p.SmilesInput, 48),
		"[api] Tox21 panel: 12 pathway scores + RDKit descriptors (from worker)",
		"[api] Job " + p.ID + " — report materialized",
	}

	out := gin.H{
		"smiles":              p.SmilesInput,
		"mol_id":              p.ID,
		"endpoints":           endpoints,
		"composite_score":     cs,
		"uncertainty":         5,
		"risk_band":           rb,
		"narrative_summary":   explain,
		"narrative_rationale": explain,
		"activity_log":        logLines,
	}
	if len(radar) > 0 {
		out["descriptors_radar"] = radar
	} else {
		out["descriptors_radar"] = nil
	}
	if len(shapRows) > 0 {
		out["shap"] = shapRows
	} else {
		out["shap"] = []gin.H{}
	}
	return out
}

func truncateRunes(s string, max int) string {
	r := []rune(s)
	if len(r) <= max {
		return s
	}
	return string(r[:max]) + "…"
}

const predictPollInterval = 150 * time.Millisecond
const predictTimeout = 120 * time.Second

// PredictSync runs the same Redis-backed job as POST /v1/api/jobs, polls Postgres until the worker
// finishes, and returns the UI contract in one response (POST /api/predict).
func PredictSync(c *gin.Context) {
	var req struct {
		Smiles string `json:"smiles" binding:"required"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request payload: " + err.Error()})
		return
	}

	if cached, ok := findCompletedBySmiles(req.Smiles); ok {
		c.JSON(http.StatusOK, predictionToPredictResponse(cached))
		return
	}

	jobID := uuid.New().String()
	prediction := models.Prediction{
		ID:          jobID,
		Status:      "queued",
		SmilesInput: req.Smiles,
	}
	if err := config.DB.Create(&prediction).Error; err != nil {
		log.Printf("predict: failed to create prediction row %s: %v", jobID, err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create job record"})
		return
	}

	ctx := context.Background()
	err := config.RDB.XAdd(ctx, &redis.XAddArgs{
		Stream: "llm_task_queue",
		Values: map[string]interface{}{
			"job_id": jobID,
			"smiles": req.Smiles,
		},
	}).Err()
	if err != nil {
		log.Printf("predict: failed to enqueue job %s: %v", jobID, err)
		_ = config.DB.Model(&models.Prediction{}).Where("id = ?", jobID).Update("status", "failed").Error
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to enqueue job"})
		return
	}

	deadline := time.Now().Add(predictTimeout)
	for time.Now().Before(deadline) {
		var p models.Prediction
		if err := config.DB.Where("id = ?", jobID).First(&p).Error; err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Job record lost"})
			return
		}
		switch p.Status {
		case "completed":
			c.JSON(http.StatusOK, predictionToPredictResponse(&p))
			return
		case "failed":
			msg := derefStr(p.LLMExplanation)
			if msg == "" {
				msg = "inference failed"
			}
			c.JSON(http.StatusBadGateway, gin.H{"error": "inference failed", "detail": msg})
			return
		default:
			time.Sleep(predictPollInterval)
		}
	}

	c.JSON(http.StatusGatewayTimeout, gin.H{"error": "Timed out waiting for inference result"})
}

func findCompletedBySmiles(smiles string) (*models.Prediction, bool) {
	var cached models.Prediction
	if err := config.DB.
		Where("smiles_input = ? AND status = ?", smiles, "completed").
		Order("created_at DESC").
		First(&cached).Error; err != nil {
		return nil, false
	}
	return &cached, true
}
