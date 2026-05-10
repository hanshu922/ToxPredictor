/**
 * Tox21 assay column names — must match `tox21.csv` / `tox_model.ipynb` pipeline output.
 * LightGBM heads: one binary classifier per label; UI shows predict_proba(class=1).
 */
export const TOX21_ENDPOINT_IDS = [
  "NR-AR",
  "NR-AR-LBD",
  "NR-AhR",
  "NR-Aromatase",
  "NR-ER",
  "NR-ER-LBD",
  "NR-PPAR-gamma",
  "SR-ARE",
  "SR-ATAD5",
  "SR-HSE",
  "SR-MMP",
  "SR-p53",
] as const;

export type Tox21EndpointId = (typeof TOX21_ENDPOINT_IDS)[number];

/** Assay / pathway short descriptions (UI only). */
export const TOX21_ENDPOINT_LABELS: Record<Tox21EndpointId, string> = {
  "NR-AR": "Nuclear receptor — androgen receptor",
  "NR-AR-LBD": "NR-AR ligand-binding domain",
  "NR-AhR": "Aryl hydrocarbon receptor",
  "NR-Aromatase": "Aromatase",
  "NR-ER": "Estrogen receptor alpha",
  "NR-ER-LBD": "NR-ER ligand-binding domain",
  "NR-PPAR-gamma": "Peroxisome proliferator-activated receptor γ",
  "SR-ARE": "Antioxidant response element",
  "SR-ATAD5": "ATAD5 transcriptional stress",
  "SR-HSE": "Heat shock protein stress",
  "SR-MMP": "Mitochondrial membrane potential",
  "SR-p53": "Tumor suppressor p53 pathway",
};

/**
 * Leading RDKit / rule-based descriptor names used before Morgan fingerprint
 * (see `descriptor_names` in tox_model.ipynb: MolWt … BBB).
 */
export const DESCRIPTOR_DISPLAY_ORDER = [
  "MolWt",
  "Mol_Refract",
  "TPSA",
  "NumHAcceptors",
  "NumHDonors",
  "LogP",
  "LogS",
] as const;

export const TOX21_PANEL_SIZE = TOX21_ENDPOINT_IDS.length;
