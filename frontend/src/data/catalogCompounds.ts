import { TOX21_ENDPOINT_IDS, TOX21_ENDPOINT_LABELS } from "../constants/tox21";

export type RiskLevel = "low" | "moderate" | "high";

export type AssayPoint = {
  id: string;
  label: string;
  probability: number;
};

export type RadarPoint = {
  metric: string;
  molecule: number;
  ideal: number;
};

export type ShapRow = {
  feature: string;
  value: number;
};

export type DataSource = "local" | "api";

export type CompoundProfile = {
  id: string;
  name: string;
  smiles: string;
  globalScore: number;
  riskLevel: RiskLevel;
  bandLabel: string;
  ciPlusMinus: number;
  howMuchText: string;
  whyText: string;
  assays: AssayPoint[];
  radar: RadarPoint[];
  shap: ShapRow[];
  activityLog: string[];
  dataSource?: DataSource;
};

/** Same shape as `CompoundProfile` — use this name in UI code where “one prediction run” reads more clearly. */
export type MoleculePrediction = CompoundProfile;

/** Build assay list fixed to Tox21 column order; missing keys → 0 (matches .pkl / CSV schema). */
export function assaysFromRecord(record: Partial<Record<string, number>>): AssayPoint[] {
  return TOX21_ENDPOINT_IDS.map((id) => ({
    id,
    label: TOX21_ENDPOINT_LABELS[id],
    probability: Math.min(1, Math.max(0, record[id] ?? 0)),
  }));
}

function ep(record: Partial<Record<string, number>>): AssayPoint[] {
  return assaysFromRecord(record);
}

/** Built-in example compounds aligned with notebook terminology (12 heads + RDKit descriptor names in SHAP/radar). */
export const CATALOG_COMPOUNDS: CompoundProfile[] = [
  {
    id: "cmp-a",
    name: "Aryl acid — isopropyl benzoic analog",
    smiles: "CC(C)Cc1ccc(cc1)C(C)C(=O)O",
    globalScore: 42,
    riskLevel: "moderate",
    bandLabel: "Moderate concern",
    ciPlusMinus: 5,
    dataSource: "local",
    howMuchText:
      "Composite index 42/100 from ensemble mean over twelve Tox21 class-1 probabilities; several nuclear-receptor and stress-response heads sit near common screening cutoffs.",
    whyText:
      "Descriptor space shifts toward higher LogP versus the notional oral-drug reference; Mol_Refract and aromatic burden contribute positively in the illustrative SHAP-style attribution.",
    assays: ep({
      "NR-AR": 0.38,
      "NR-AR-LBD": 0.22,
      "NR-AhR": 0.31,
      "NR-Aromatase": 0.51,
      "NR-ER": 0.19,
      "NR-ER-LBD": 0.14,
      "NR-PPAR-gamma": 0.31,
      "SR-ARE": 0.44,
      "SR-ATAD5": 0.27,
      "SR-HSE": 0.27,
      "SR-MMP": 0.36,
      "SR-p53": 0.22,
    }),
    radar: [
      { metric: "MolWt", molecule: 68, ideal: 62 },
      { metric: "Mol_Refract", molecule: 64, ideal: 58 },
      { metric: "TPSA", molecule: 72, ideal: 78 },
      { metric: "NumHDonors", molecule: 58, ideal: 72 },
    ],
    shap: [
      { feature: "LogP", value: 0.28 },
      { feature: "TPSA", value: -0.18 },
      { feature: "MolWt", value: 0.12 },
      { feature: "Mol_Refract", value: 0.22 },
      { feature: "NumHAcceptors", value: 0.15 },
      { feature: "NumHDonors", value: -0.09 },
    ],
    activityLog: [
      "[12:04:01] RDKit: SMILES → Mol + 13 scalar descriptors + Morgan fingerprint",
      "[12:04:02] Feature matrix aligned to training variance filter",
      "[12:04:03] Ensemble: 12× (LightGBM + XGBoost) heads, class-1 probability",
      "[12:04:03] SHAP: TreeExplainer on selected feature columns",
    ],
  },
  {
    id: "cmp-b",
    name: "Naphthoquinone — stress-bias pattern",
    smiles: "O=C1C=CC(=O)c2ccccc12",
    globalScore: 78,
    riskLevel: "high",
    bandLabel: "High concern",
    ciPlusMinus: 4,
    dataSource: "local",
    howMuchText:
      "Composite index 78/100; SR-ARE and SR-MMP heads are markedly elevated together with multiple nuclear-receptor readouts—pattern typical of redox-active scaffolds.",
    whyText:
      "High LogP and low relative TPSA in normalized space increase predicted stress-pathway engagement; Mol_Refract tracks conjugated surface in line with the notebook’s top split features.",
    assays: ep({
      "NR-AR": 0.79,
      "NR-AR-LBD": 0.62,
      "NR-AhR": 0.71,
      "NR-Aromatase": 0.64,
      "NR-ER": 0.58,
      "NR-ER-LBD": 0.41,
      "NR-PPAR-gamma": 0.52,
      "SR-ARE": 0.84,
      "SR-ATAD5": 0.55,
      "SR-HSE": 0.69,
      "SR-MMP": 0.76,
      "SR-p53": 0.71,
    }),
    radar: [
      { metric: "MolWt", molecule: 82, ideal: 62 },
      { metric: "Mol_Refract", molecule: 85, ideal: 58 },
      { metric: "TPSA", molecule: 48, ideal: 78 },
      { metric: "NumHDonors", molecule: 35, ideal: 72 },
    ],
    shap: [
      { feature: "LogP", value: 0.52 },
      { feature: "TPSA", value: -0.31 },
      { feature: "MolWt", value: 0.22 },
      { feature: "Mol_Refract", value: 0.38 },
      { feature: "NumHAcceptors", value: 0.11 },
      { feature: "NumHDonors", value: -0.12 },
    ],
    activityLog: [
      "[12:18:44] Substructure: quinone/carbonyl on fused ring (informational)",
      "[12:18:45] Panel: 9/12 endpoints ≥ 0.5 in ensemble",
      "[12:18:45] Export payload serializable to .pkl-compatible dict",
    ],
  },
  {
    id: "cmp-c",
    name: "Small polar amide — low activation",
    smiles: "CC(=O)NCCO",
    globalScore: 19,
    riskLevel: "low",
    bandLabel: "Low concern",
    ciPlusMinus: 6,
    dataSource: "local",
    howMuchText:
      "Composite index 19/100; class-1 probabilities remain below typical screening thresholds across the Tox21 panel.",
    whyText:
      "Compressed LogP, elevated relative TPSA, and favorable NumHDonors alignment to the reference reduce predicted hit rate on stress reporters.",
    assays: ep({
      "NR-AR": 0.12,
      "NR-AR-LBD": 0.08,
      "NR-AhR": 0.14,
      "NR-Aromatase": 0.15,
      "NR-ER": 0.11,
      "NR-ER-LBD": 0.07,
      "NR-PPAR-gamma": 0.14,
      "SR-ARE": 0.18,
      "SR-ATAD5": 0.11,
      "SR-HSE": 0.13,
      "SR-MMP": 0.16,
      "SR-p53": 0.09,
    }),
    radar: [
      { metric: "MolWt", molecule: 52, ideal: 62 },
      { metric: "Mol_Refract", molecule: 48, ideal: 58 },
      { metric: "TPSA", molecule: 86, ideal: 78 },
      { metric: "NumHDonors", molecule: 78, ideal: 72 },
    ],
    shap: [
      { feature: "MolWt", value: -0.35 },
      { feature: "LogP", value: -0.28 },
      { feature: "TPSA", value: -0.19 },
      { feature: "Mol_Refract", value: -0.21 },
      { feature: "NumHAcceptors", value: -0.11 },
      { feature: "NumHDonors", value: -0.14 },
    ],
    activityLog: [
      "[09:31:12] RDKit: valid Mol, hydrogen hygiene routine",
      "[09:31:13] Descriptors pass Lipinski / Veber checks",
      "[09:31:13] All twelve heads below 0.20 in this run",
    ],
  },
  {
    id: "cmp-d",
    name: "Aniline ester — mixed NR / SR pattern",
    smiles: "Nc1ccccc1C(=O)OC",
    globalScore: 61,
    riskLevel: "moderate",
    bandLabel: "Elevated concern",
    ciPlusMinus: 5,
    dataSource: "local",
    howMuchText:
      "Composite index 61/100; NR-Aromatase and SR-ARE show the strongest class-1 mass, with several remaining heads in the mid-range.",
    whyText:
      "Aniline-related electronic effects and moderate LogP push multiple receptors; TPSA partially offsets activation in the attribution slice.",
    assays: ep({
      "NR-AR": 0.55,
      "NR-AR-LBD": 0.38,
      "NR-AhR": 0.44,
      "NR-Aromatase": 0.62,
      "NR-ER": 0.41,
      "NR-ER-LBD": 0.29,
      "NR-PPAR-gamma": 0.39,
      "SR-ARE": 0.67,
      "SR-ATAD5": 0.33,
      "SR-HSE": 0.44,
      "SR-MMP": 0.58,
      "SR-p53": 0.48,
    }),
    radar: [
      { metric: "MolWt", molecule: 64, ideal: 62 },
      { metric: "Mol_Refract", molecule: 68, ideal: 58 },
      { metric: "TPSA", molecule: 66, ideal: 78 },
      { metric: "NumHDonors", molecule: 48, ideal: 72 },
    ],
    shap: [
      { feature: "NumHDonors", value: 0.24 },
      { feature: "LogP", value: 0.31 },
      { feature: "TPSA", value: -0.2 },
      { feature: "Mol_Refract", value: 0.18 },
      { feature: "NumHAcceptors", value: 0.12 },
      { feature: "MolWt", value: 0.08 },
    ],
    activityLog: [
      "[16:02:01] Alert: primary aromatic amine (review flag)",
      "[16:02:02] Heterogeneous Tox21 signature — manual review recommended",
      "[16:02:02] Session snapshot stored",
    ],
  },
  {
    id: "nb-ref",
    name: "Notebook dump alignment (ethanol example row)",
    smiles:
      "Cc1[nH]c2ccc(C(=O)Nc3cc(C(C)(C)C)nn3-c3ncccn3)cc2c1C",
    globalScore: 47,
    riskLevel: "moderate",
    bandLabel: "Moderate (illustrative)",
    ciPlusMinus: 4,
    dataSource: "local",
    howMuchText:
      "Probabilities below mirror the printed `full_analysis` console sample in tox_model.ipynb (SR-MMP / SR-ARE emphasis) for regression testing of the UI against known floats.",
    whyText:
      "Use this row to diff API payloads against notebook output before wiring production pickle-loaded models.",
    assays: ep({
      "NR-AR": 0.0,
      "NR-AR-LBD": 0.0,
      "NR-AhR": 0.53,
      "NR-Aromatase": 0.37,
      "NR-ER": 0.34,
      "NR-ER-LBD": 0.01,
      "NR-PPAR-gamma": 0.11,
      "SR-ARE": 0.74,
      "SR-ATAD5": 0.01,
      "SR-HSE": 0.03,
      "SR-MMP": 0.8,
      "SR-p53": 0.35,
    }),
    radar: [
      { metric: "MolWt", molecule: 70, ideal: 62 },
      { metric: "Mol_Refract", molecule: 72, ideal: 58 },
      { metric: "TPSA", molecule: 65, ideal: 78 },
      { metric: "NumHDonors", molecule: 55, ideal: 72 },
    ],
    shap: [
      { feature: "LogP", value: 0.41 },
      { feature: "TPSA", value: -0.36 },
      { feature: "MolWt", value: 0.19 },
      { feature: "Mol_Refract", value: 0.27 },
      { feature: "NumHAcceptors", value: 0.14 },
      { feature: "NumHDonors", value: -0.08 },
    ],
    activityLog: [
      "[align] Source: tox_model.ipynb printed pred_df row",
      "[align] 12 keys: NR-AR … SR-p53",
      "[align] Ready for API contract validation",
    ],
  },
];

export function findCatalogById(id: string): CompoundProfile | undefined {
  return CATALOG_COMPOUNDS.find((c) => c.id === id);
}

export function findCatalogBySmiles(smiles: string): CompoundProfile | undefined {
  const norm = smiles.replace(/\s+/g, "").trim();
  if (!norm) return undefined;
  return CATALOG_COMPOUNDS.find((c) => c.smiles.replace(/\s+/g, "").trim() === norm);
}
