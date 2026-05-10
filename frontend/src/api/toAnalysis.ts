import {
  TOX21_ENDPOINT_IDS,
  TOX21_ENDPOINT_LABELS,
  TOX21_PANEL_SIZE,
} from "../constants/tox21";
import type {
  CompoundProfile,
  AssayPoint,
  RadarPoint,
  ShapRow,
  RiskLevel,
} from "../data/catalogCompounds";
import type { BackendPredictResponse } from "./types";

function clamp01(n: number): number {
  if (Number.isNaN(n)) return 0;
  return Math.min(1, Math.max(0, n));
}

function riskFromScore(score: number): { level: RiskLevel; band: string } {
  if (score < 34) return { level: "low", band: "Lower concern" };
  if (score < 67) return { level: "moderate", band: "Elevated concern" };
  return { level: "high", band: "Higher concern" };
}

function defaultRadarFallback(): RadarPoint[] {
  return [
    { metric: "MolWt", molecule: 55, ideal: 60 },
    { metric: "TPSA", molecule: 55, ideal: 70 },
    { metric: "LogP", molecule: 50, ideal: 55 },
    { metric: "NumHDonors", molecule: 50, ideal: 65 },
  ];
}

function assaysFromBackend(endpoints: Record<string, unknown>): AssayPoint[] {
  return TOX21_ENDPOINT_IDS.map((id) => {
    const raw = endpoints[id];
    const p = typeof raw === "number" ? clamp01(raw) : 0;
    return {
      id,
      label: TOX21_ENDPOINT_LABELS[id],
      probability: p,
    };
  });
}

function compositeFromEndpoints(assays: AssayPoint[]): number {
  if (assays.length === 0) return 0;
  const mean = assays.reduce((s, a) => s + a.probability, 0) / assays.length;
  return Math.round(mean * 100);
}

function pct(p: number): number {
  return Math.round(clamp01(p) * 100);
}

/** When the API omits narratives, derive plain copy from scores (still clearly “model view”). */
function defaultNarrativesFromAssays(
  score: number,
  band: string,
  assays: AssayPoint[]
): { howMuch: string; why: string } {
  const sorted = [...assays].sort((a, b) => b.probability - a.probability);
  const top = sorted[0];
  const second = sorted[1];
  const howMuch = `On this run the overall hazard index is ${score} out of 100 (${band.toLowerCase()}). That number averages predicted "active" probability across all ${TOX21_PANEL_SIZE} Tox21 screens—use it to rank ideas, not as a stand-alone safety decision.`;

  if (!top || top.probability < 0.12) {
    return {
      howMuch,
      why:
        "No single assay dominates; probabilities are spread out or low. The structure may still merit follow-up if you have orthogonal evidence.",
    };
  }
  if (second && second.probability >= 0.22) {
    return {
      howMuch,
      why: `The model pushes risk mainly through ${top.label} (${pct(top.probability)}%) and ${second.label} (${pct(second.probability)}%). That pattern often shows up when nuclear-receptor and stress-response readouts move together in training data like Tox21.`,
    };
  }
  return {
    howMuch,
    why: `The clearest lift is on ${top.label} (${pct(top.probability)}%). Descriptor and fragment patterns that resemble training positives drive that head—see SHAP and structure panels below for detail.`,
  };
}

/**
 * Maps backend / pickle-serialized API payload into the UI `CompoundProfile` shape.
 */
export function backendResponseToProfile(
  res: BackendPredictResponse,
  fallbackId: string
): CompoundProfile {
  const endpointsObj = res.endpoints as Record<string, unknown>;
  const assays = assaysFromBackend(endpointsObj);
  const score =
    typeof res.composite_score === "number" && !Number.isNaN(res.composite_score)
      ? Math.round(Math.min(100, Math.max(0, res.composite_score)))
      : compositeFromEndpoints(assays);
  const { level, band } = riskFromScore(score);

  const radar =
    Array.isArray(res.descriptors_radar) && res.descriptors_radar.length > 0
      ? res.descriptors_radar.map((r) => ({
          metric: r.metric,
          molecule: r.molecule,
          ideal: r.ideal,
        }))
      : defaultRadarFallback();

  const shap: ShapRow[] =
    Array.isArray(res.shap) && res.shap.length > 0
      ? res.shap.map((r) => ({ feature: r.feature, value: r.value }))
      : [
          { feature: "LogP", value: 0 },
          { feature: "TPSA", value: 0 },
          { feature: "MolWt", value: 0 },
        ];

  const log =
    Array.isArray(res.activity_log) && res.activity_log.length > 0
      ? [...res.activity_log]
      : [
          `[api] SMILES resolved: ${res.smiles.slice(0, 48)}${res.smiles.length > 48 ? "…" : ""}`,
          `[api] Tox21 panel: ${TOX21_PANEL_SIZE} class-1 probabilities`,
          `[api] Report materialized`,
        ];

  const bandResolved = res.risk_band ?? band;
  const plain = defaultNarrativesFromAssays(score, bandResolved, assays);

  return {
    id: res.mol_id ?? fallbackId,
    name: res.mol_id ? `API: ${res.mol_id}` : "API result",
    smiles: res.smiles,
    globalScore: score,
    riskLevel: level,
    bandLabel: bandResolved,
    ciPlusMinus:
      typeof res.uncertainty === "number" && !Number.isNaN(res.uncertainty)
        ? Math.round(res.uncertainty)
        : 5,
    howMuchText: res.narrative_summary ?? plain.howMuch,
    whyText: res.narrative_rationale ?? plain.why,
    assays,
    radar,
    shap,
    activityLog: log,
    dataSource: "api",
  };
}
