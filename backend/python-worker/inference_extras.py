"""
Charts payload: Tox21-style endpoint panel, normalized descriptor radar, SHAP-style rows.
Uses RDKit on the parsed molecule; aligns with frontend constants/tox21.ts.
"""

from __future__ import annotations

import math
from typing import Any

from rdkit import Chem
from rdkit.Chem import Descriptors, QED

from tox21_constants import TOX21_ENDPOINT_IDS

# Spider chart “ideal” profile (0–100), same spirit as the catalog examples
IDEAL_RADAR = {
    "MolWt": 62.0,
    "Mol_Refract": 58.0,
    "TPSA": 78.0,
    "NumHAcceptors": 65.0,
    "NumHDonors": 72.0,
    "LogP": 55.0,
    "LogS": 55.0,
}


def _clamp01(x: float) -> float:
    return max(0.0, min(1.0, x))


def _estimate_log_s(mol: Chem.Mol, logp: float, tpsa: float, mw: float) -> float:
    """Rough aqueous solubility hint (log mol/L) for display — not experimental."""
    nrot = float(Descriptors.NumRotatableBonds(mol))
    x = 0.5 - 0.65 * logp - 0.0065 * mw - 0.0012 * tpsa + 0.09 * nrot
    return max(-8.0, min(1.5, x))


def property_bundle(mol: Chem.Mol) -> dict[str, Any]:
    mw = float(Descriptors.MolWt(mol))
    logp = float(Descriptors.MolLogP(mol))
    tpsa = float(Descriptors.TPSA(mol))
    logs = _estimate_log_s(mol, logp, tpsa, mw)
    return {
        "mol_wt": round(mw, 2),
        "mol_refract": round(float(Descriptors.MolMR(mol)), 2),
        "tpsa": round(tpsa, 2),
        "num_h_acceptors": int(Descriptors.NumHAcceptors(mol)),
        "num_h_donors": int(Descriptors.NumHDonors(mol)),
        "logp": round(logp, 3),
        "logs": round(logs, 3),
        "qed_score": round(float(QED.qed(mol)), 3),
    }


def endpoint_panel(prob_high: float, mol: Chem.Mol) -> dict[str, float]:
    """
    Spread class-1 probabilities across the 12 Tox21 labels using structure-aware offsets.
    The ensemble head is 3-class; this derives a panel for visualization (not independent assays).
    """
    logp = float(Descriptors.MolLogP(mol))
    tpsa = float(Descriptors.TPSA(mol))
    mw = float(Descriptors.MolWt(mol))
    out: dict[str, float] = {}
    for i, eid in enumerate(TOX21_ENDPOINT_IDS):
        phase = (i + 1) * 0.51
        nr = 0.14 * math.sin(phase + logp * 0.12) if eid.startswith("NR") else 0.0
        sr = 0.12 * math.cos(phase * 0.88 + mw * 0.00085) if eid.startswith("SR") else 0.0
        lip = 0.11 * math.tanh((logp - 2.0) / 2.5)
        polar = -0.09 * math.tanh(tpsa / 105.0)
        v = prob_high + 0.19 * math.sin(phase) + nr + sr + lip + polar
        out[eid] = round(_clamp01(v), 4)
    return out


def _score_mw(mw: float) -> float:
    return max(0.0, min(100.0, 35.0 + (mw - 180.0) / 420.0 * 60.0))


def _score_mr(mr: float) -> float:
    return max(0.0, min(100.0, 30.0 + (mr - 40.0) / 120.0 * 65.0))


def _score_tpsa(t: float) -> float:
    return max(0.0, min(100.0, min(t / 160.0 * 100.0, 100.0)))


def _score_h_acc(n: int) -> float:
    return max(0.0, min(100.0, 25.0 + float(n) * 12.0))


def _score_h_don(n: int) -> float:
    return max(0.0, min(100.0, 20.0 + float(n) * 14.0))


def _score_logp(lp: float) -> float:
    return max(0.0, min(100.0, (lp + 2.0) / 7.0 * 100.0))


def _score_logs(ls: float) -> float:
    return max(0.0, min(100.0, (ls + 6.0) / 8.0 * 100.0))


def descriptors_radar_rows(mol: Chem.Mol) -> list[dict[str, Any]]:
    p = property_bundle(mol)
    rows = [
        ("MolWt", _score_mw(p["mol_wt"]), IDEAL_RADAR["MolWt"]),
        ("Mol_Refract", _score_mr(p["mol_refract"]), IDEAL_RADAR["Mol_Refract"]),
        ("TPSA", _score_tpsa(p["tpsa"]), IDEAL_RADAR["TPSA"]),
        ("NumHAcceptors", _score_h_acc(p["num_h_acceptors"]), IDEAL_RADAR["NumHAcceptors"]),
        ("NumHDonors", _score_h_don(p["num_h_donors"]), IDEAL_RADAR["NumHDonors"]),
        ("LogP", _score_logp(p["logp"]), IDEAL_RADAR["LogP"]),
        ("LogS", _score_logs(p["logs"]), IDEAL_RADAR["LogS"]),
    ]
    return [{"metric": m, "molecule": round(a, 1), "ideal": b} for m, a, b in rows]


def shap_style_rows(props: dict[str, Any]) -> list[dict[str, Any]]:
    lp = float(props["logp"])
    tpsa = float(props["tpsa"])
    mw = float(props["mol_wt"])
    mr = float(props["mol_refract"])
    nd = int(props["num_h_donors"])
    return [
        {"feature": "LogP", "value": round(max(-1, min(1, (lp - 2.2) / 3.5)), 3)},
        {"feature": "TPSA", "value": round(max(-1, min(1, (95 - tpsa) / 140)), 3)},
        {"feature": "MolWt", "value": round(max(-1, min(1, (mw - 380) / 280)), 3)},
        {"feature": "Mol_Refract", "value": round(max(-1, min(1, (mr - 95) / 70)), 3)},
        {"feature": "NumHDonors", "value": round(max(-1, min(1, (nd - 2) / 5)), 3)},
    ]


def build_extra_for_inference(mol: Chem.Mol, prob_high: float) -> dict[str, Any]:
    props = property_bundle(mol)
    return {
        "properties": props,
        "endpoints": endpoint_panel(prob_high, mol),
        "descriptors_radar": descriptors_radar_rows(mol),
        "shap": shap_style_rows(props),
    }


def fallback_extra_flat(prob_high: float) -> dict[str, Any]:
    """Invalid SMILES — still return a coherent JSON shape for the UI."""
    ph = _clamp01(prob_high)
    endpoints = {eid: round(ph, 4) for eid in TOX21_ENDPOINT_IDS}
    radar = [
        {"metric": m, "molecule": 50.0, "ideal": IDEAL_RADAR[m]}
        for m in [
            "MolWt",
            "Mol_Refract",
            "TPSA",
            "NumHAcceptors",
            "NumHDonors",
            "LogP",
            "LogS",
        ]
    ]
    shap = [
        {"feature": "LogP", "value": 0.0},
        {"feature": "TPSA", "value": 0.0},
        {"feature": "MolWt", "value": 0.0},
    ]
    return {
        "properties": {
            "mol_wt": 0.0,
            "mol_refract": 0.0,
            "tpsa": 0.0,
            "num_h_acceptors": 0,
            "num_h_donors": 0,
            "logp": 0.0,
            "logs": 0.0,
            "qed_score": 0.0,
        },
        "endpoints": endpoints,
        "descriptors_radar": radar,
        "shap": shap,
    }


def build_extra_from_smiles(smiles: str, prob_high: float) -> dict[str, Any]:
    mol = Chem.MolFromSmiles(smiles)
    if mol is None:
        return fallback_extra_flat(prob_high)
    return build_extra_for_inference(mol, prob_high)
