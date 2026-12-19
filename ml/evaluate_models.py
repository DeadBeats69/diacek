"""Verify exported Joblib models produce identical predictions and respect feature contracts."""

from __future__ import annotations

import json
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.metrics import accuracy_score, roc_auc_score
from sklearn.model_selection import train_test_split

from feature_config import FEATURES_FULL, FEATURES_QUICK, TARGET

ROOT = Path(__file__).resolve().parents[1]
DATA_PATH = ROOT / "data" / "raw" / "diabetes_binary_health_indicators_BRFSS2015.csv"
ARTIFACT_DIR = ROOT / "backend" / "app" / "ml" / "artifacts"


def main() -> None:
    metadata_path = ARTIFACT_DIR / "model_metadata.json"
    with open(metadata_path, "r", encoding="utf-8") as f:
        metadata = json.load(f)

    model_full = joblib.load(ARTIFACT_DIR / "decision_tree_full.joblib")
    model_quick = joblib.load(ARTIFACT_DIR / "decision_tree_quick.joblib")

    assert list(model_full.feature_names_in_) == FEATURES_FULL, "Urutan fitur Full tidak cocok!"
    assert list(model_quick.feature_names_in_) == FEATURES_QUICK, "Urutan fitur Quick tidak cocok!"

    raw = pd.read_csv(DATA_PATH, sep=";")
    clean = raw.dropna().drop_duplicates().reset_index(drop=True)
    assert len(clean) == metadata["dataset"]["rows_clean"]

    X = clean[FEATURES_FULL].copy()
    y = clean[TARGET].astype(int)
    _, X_test, _, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )

    pred_full = model_full.predict(X_test[FEATURES_FULL])
    prob_full = model_full.predict_proba(X_test[FEATURES_FULL])[:, 1]
    acc_full = float(accuracy_score(y_test, pred_full))
    auc_full = float(roc_auc_score(y_test, prob_full))

    pred_quick = model_quick.predict(X_test[FEATURES_QUICK])
    prob_quick = model_quick.predict_proba(X_test[FEATURES_QUICK])[:, 1]
    acc_quick = float(accuracy_score(y_test, pred_quick))
    auc_quick = float(roc_auc_score(y_test, prob_quick))

    assert np.isclose(acc_full, metadata["metrics_full"]["accuracy"], atol=1e-9)
    assert np.isclose(auc_full, metadata["metrics_full"]["roc_auc"], atol=1e-9)
    assert np.isclose(acc_quick, metadata["metrics_quick"]["accuracy"], atol=1e-9)
    assert np.isclose(auc_quick, metadata["metrics_quick"]["roc_auc"], atol=1e-9)

    print("VERIFICATION PASSED:")
    print(f"  Full  (21 features): accuracy={acc_full:.4f}, roc_auc={auc_full:.4f}")
    print(f"  Quick ( 5 features): accuracy={acc_quick:.4f}, roc_auc={auc_quick:.4f}")


if __name__ == "__main__":
    main()
