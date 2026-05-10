package tests

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	"github.com/stretchr/testify/assert"

	"hackathon-backend-go/config"
	"hackathon-backend-go/models"
)

func TestPredictSyncCompletesWhenWorkerUpdatesRow(t *testing.T) {
	r, _, cleanup := setupTestEnv()
	defer cleanup()

	go func() {
		time.Sleep(40 * time.Millisecond)
		var p models.Prediction
		if err := config.DB.Where("status = ?", "queued").First(&p).Error; err != nil {
			return
		}
		tox := 0.35
		tc := "Moderate"
		ex := "Test rationale"
		_ = config.DB.Model(&p).Updates(map[string]interface{}{
			"status":          "completed",
			"tox_score":       tox,
			"tox_class":       tc,
			"llm_explanation": ex,
		}).Error
	}()

	w := httptest.NewRecorder()
	req, _ := http.NewRequest("POST", "/api/predict", bytes.NewBufferString(`{"smiles":"CCO"}`))
	req.Header.Set("Content-Type", "application/json")
	r.ServeHTTP(w, req)

	assert.Equal(t, http.StatusOK, w.Code)

	var body map[string]interface{}
	assert.NoError(t, json.Unmarshal(w.Body.Bytes(), &body))
	assert.Equal(t, "CCO", body["smiles"])
	assert.NotNil(t, body["endpoints"])
	assert.NotNil(t, body["composite_score"])
}

func TestPredictSyncCacheHit(t *testing.T) {
	r, _, cleanup := setupTestEnv()
	defer cleanup()

	// Pre-seed a completed row
	p := models.Prediction{
		ID:          "cached-id",
		Status:      "completed",
		SmilesInput: "O",
	}
	tox := 0.2
	tc := "Low"
	ex := "cached"
	p.ToxScore = &tox
	p.ToxClass = &tc
	p.LLMExplanation = &ex
	assert.NoError(t, config.DB.Create(&p).Error)

	w := httptest.NewRecorder()
	req, _ := http.NewRequest("POST", "/api/predict", bytes.NewBufferString(`{"smiles":"O"}`))
	req.Header.Set("Content-Type", "application/json")
	r.ServeHTTP(w, req)

	assert.Equal(t, http.StatusOK, w.Code)
	var body map[string]interface{}
	assert.NoError(t, json.Unmarshal(w.Body.Bytes(), &body))
	assert.Equal(t, "O", body["smiles"])
}
