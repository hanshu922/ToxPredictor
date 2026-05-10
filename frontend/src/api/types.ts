/**
 * Expected JSON from backend after `POST /api/predict` (or your route).
 * Align fields with outputs of `full_analysis` / ensemble in tox_model.ipynb:
 * - `endpoints`: LightGBM+XGB ensemble predict_proba, keys = Tox21 column names
 * - Optional SHAP row aligned with `X_selected_df.columns` (descriptors + selected FP bits are opaque in UI)
 */
export type BackendPredictRequest = {
  smiles: string;
};

/** Partial endpoints OK — missing keys treated as 0. */
export type BackendEndpointsMap = Partial<Record<string, number>> &
  Record<string, number | undefined>;

export type BackendShapRow = {
  feature: string;
  value: number;
};

/** Normalized radar axes (0–100), same keys as notebook-facing descriptors. */
export type BackendRadarRow = {
  metric: string;
  molecule: number;
  ideal: number;
};

export type BackendPredictResponse = {
  smiles: string;
  /** mol_id optional, e.g. Tox21 ID */
  mol_id?: string;
  /** Class-1 probability per Tox21 endpoint (0–1). */
  endpoints: BackendEndpointsMap;
  /** Mean or max across heads × 100, or your aggregate. */
  composite_score?: number;
  uncertainty?: number;
  risk_band?: string;
  narrative_summary?: string;
  narrative_rationale?: string;
  descriptors_radar?: BackendRadarRow[];
  shap?: BackendShapRow[];
  activity_log?: string[];
};
