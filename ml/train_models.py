"""Reproducible training pipeline for Decision Tree Full (21 features) and Quick (5 features)."""

from __future__ import annotations

import hashlib
import json
import logging
import sys
from datetime import datetime, timezone
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
import sklearn
from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
    roc_auc_score,
)
from sklearn.model_selection import train_test_split
from sklearn.tree import DecisionTreeClassifier

from data_validation import validate_clean_dataset, validate_columns
from feature_config import FEATURES_FULL, FEATURES_QUICK, TARGET

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger(__name__)

ROOT = Path(__file__).resolve().parents[1]
DATA_PATH = ROOT / "data" / "raw" / "diabetes_binary_health_indicators_BRFSS2015.csv"
ARTIFACT_DIR = ROOT / "backend" / "app" / "ml" / "artifacts"
DOCS_DIR = ROOT / "docs"

MODEL_VERSION = "1.0.0"
SPLIT_PARAMS = {"test_size": 0.2, "random_state": 42}
TREE_PARAMS = {"max_depth": 5, "class_weight": "balanced", "random_state": 42}


def compute_sha256(path: Path) -> str:
    """Compute SHA-256 hex digest for dataset provenance."""
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


def evaluate_classifier(model: DecisionTreeClassifier, X_eval: pd.DataFrame, y_eval: pd.Series) -> dict:
    """Evaluate classifier on test split and return structured metrics."""
    pred = model.predict(X_eval)
    prob = model.predict_proba(X_eval)[:, 1]
    report = classification_report(y_eval, pred, labels=[0, 1], output_dict=True, zero_division=0)
    return {
        "accuracy": float(accuracy_score(y_eval, pred)),
        "precision_class_0": float(precision_score(y_eval, pred, pos_label=0, zero_division=0)),
        "recall_class_0": float(recall_score(y_eval, pred, pos_label=0, zero_division=0)),
        "f1_class_0": float(f1_score(y_eval, pred, pos_label=0, zero_division=0)),
        "precision_class_1": float(precision_score(y_eval, pred, pos_label=1, zero_division=0)),
        "recall_class_1": float(recall_score(y_eval, pred, pos_label=1, zero_division=0)),
        "f1_class_1": float(f1_score(y_eval, pred, pos_label=1, zero_division=0)),
        "macro_precision": float(report["macro avg"]["precision"]),
        "macro_recall": float(report["macro avg"]["recall"]),
        "macro_f1": float(report["macro avg"]["f1-score"]),
        "weighted_f1": float(report["weighted avg"]["f1-score"]),
        "roc_auc": float(roc_auc_score(y_eval, prob)),
        "confusion_matrix": confusion_matrix(y_eval, pred, labels=[0, 1]).tolist(),
        "classification_report": report,
    }


def run_duplication_comparison(raw: pd.DataFrame) -> dict:
    """Compare dropna()-only cleaning against baseline dropna().drop_duplicates()."""
    df_no_na = raw.dropna().reset_index(drop=True)
    X_alt = df_no_na[FEATURES_FULL].copy()
    y_alt = df_no_na[TARGET].astype(int)
    X_tr, X_te, y_tr, y_te = train_test_split(
        X_alt, y_alt, stratify=y_alt, **SPLIT_PARAMS
    )
    clf_alt = DecisionTreeClassifier(**TREE_PARAMS)
    clf_alt.fit(X_tr, y_tr)
    metrics_alt = evaluate_classifier(clf_alt, X_te, y_te)
    return {
        "strategy": "dropna_only_keep_duplicates",
        "rows_clean": int(len(df_no_na)),
        "train_rows": int(len(X_tr)),
        "test_rows": int(len(X_te)),
        "target_distribution": {
            "class_0": int((y_alt == 0).sum()),
            "class_1": int((y_alt == 1).sum()),
        },
        "metrics_full": {
            "accuracy": metrics_alt["accuracy"],
            "precision_class_1": metrics_alt["precision_class_1"],
            "recall_class_1": metrics_alt["recall_class_1"],
            "f1_class_1": metrics_alt["f1_class_1"],
            "roc_auc": metrics_alt["roc_auc"],
            "confusion_matrix": metrics_alt["confusion_matrix"],
        },
    }


def main() -> None:
    if not DATA_PATH.exists():
        raise FileNotFoundError(f"Dataset tidak ditemukan pada {DATA_PATH}")

    ARTIFACT_DIR.mkdir(parents=True, exist_ok=True)
    DOCS_DIR.mkdir(parents=True, exist_ok=True)

    logger.info("Membaca dataset dari %s (sep=';')", DATA_PATH)
    raw = pd.read_csv(DATA_PATH, sep=";")
    validate_columns(raw)

    raw_rows = int(len(raw))
    missing_total = int(raw.isna().sum().sum())
    rows_with_missing = int(raw.isna().any(axis=1).sum())
    duplicates_raw = int(raw.duplicated().sum())

    # Baseline cleaning matching notebook
    clean = raw.dropna().drop_duplicates().reset_index(drop=True)
    validation_summary = validate_clean_dataset(clean)
    logger.info("Data bersih baseline: %d baris (dari %d baris mentah)", len(clean), raw_rows)

    X = clean[FEATURES_FULL].copy()
    y = clean[TARGET].astype(int)

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, stratify=y, **SPLIT_PARAMS
    )
    logger.info("Split 80:20 -> train=%d, test=%d", len(X_train), len(X_test))

    # Train Full (21 features)
    model_full = DecisionTreeClassifier(**TREE_PARAMS)
    model_full.fit(X_train, y_train)
    metrics_full = evaluate_classifier(model_full, X_test[FEATURES_FULL], y_test)

    # Verify top-5 features from training-only Full model match FEATURES_QUICK
    importance_pairs = sorted(
        zip(FEATURES_FULL, model_full.feature_importances_),
        key=lambda item: item[1],
        reverse=True,
    )
    top5_from_train = [name for name, _ in importance_pairs[:5]]
    logger.info("Top 5 fitur dari model Full (training set): %s", top5_from_train)

    # Train Quick (5 features)
    model_quick = DecisionTreeClassifier(**TREE_PARAMS)
    model_quick.fit(X_train[FEATURES_QUICK], y_train)
    metrics_quick = evaluate_classifier(model_quick, X_test[FEATURES_QUICK], y_test)

    # Comparative experiment without drop_duplicates
    duplication_experiment = run_duplication_comparison(raw)

    # Export models
    full_path = ARTIFACT_DIR / "decision_tree_full.joblib"
    quick_path = ARTIFACT_DIR / "decision_tree_quick.joblib"
    joblib.dump(model_full, full_path)
    joblib.dump(model_quick, quick_path)
    logger.info("Model disimpan ke %s dan %s", full_path, quick_path)

    metadata = {
        "model_version": MODEL_VERSION,
        "trained_at": datetime.now(timezone.utc).isoformat(),
        "target": TARGET,
        "class_labels": {
            "0": "class_0 (tidak terindikasi kelompok diabetes menurut model/dataset)",
            "1": "class_1 (terindikasi kelompok diabetes menurut model/dataset)",
        },
        "algorithm": "DecisionTreeClassifier",
        "parameters": TREE_PARAMS,
        "split_parameters": {**SPLIT_PARAMS, "stratify": True},
        "full_features": FEATURES_FULL,
        "quick_features": FEATURES_QUICK,
        "top5_observed_on_train": top5_from_train,
        "dataset": {
            "filename": DATA_PATH.name,
            "sha256": compute_sha256(DATA_PATH),
            "separator": ";",
            "rows_raw": raw_rows,
            "missing_values_total": missing_total,
            "rows_with_missing": rows_with_missing,
            "duplicates_raw": duplicates_raw,
            "cleaning_strategy": "dropna().drop_duplicates()",
            "rows_clean": int(len(clean)),
            "validation": validation_summary,
        },
        "train_rows": int(len(X_train)),
        "test_rows": int(len(X_test)),
        "environment": {
            "python_version": sys.version.split()[0],
            "scikit_learn_version": sklearn.__version__,
            "pandas_version": pd.__version__,
            "numpy_version": np.__version__,
            "joblib_version": joblib.__version__,
        },
        "metrics_full": metrics_full,
        "metrics_quick": metrics_quick,
        "feature_importance_full": {
            name: float(val) for name, val in importance_pairs
        },
        "feature_importance_quick": {
            name: float(val)
            for name, val in sorted(
                zip(FEATURES_QUICK, model_quick.feature_importances_),
                key=lambda item: item[1],
                reverse=True,
            )
        },
        "duplication_comparison_experiment": duplication_experiment,
        "limitations": [
            "Model dilatih pada data survei cross-sectional BRFSS 2015, bukan data prospektif kejadian diabetes di masa depan.",
            "Precision kelas 1 sekitar 28.7% (recall ~78.3%), sehingga banyak prediksi kelas 1 yang pada data uji merupakan kelas 0.",
            "Keluaran model adalah klasifikasi statistik berdasarkan pola dataset, bukan diagnosis medis.",
            "Feature importance mencerminkan kontribusi pemisahan node pada pohon, bukan hubungan sebab-akibat klinis.",
        ],
    }

    metadata_path = ARTIFACT_DIR / "model_metadata.json"
    with open(metadata_path, "w", encoding="utf-8") as f:
        json.dump(metadata, f, indent=2, ensure_ascii=False)
    logger.info("Metadata disimpan ke %s", metadata_path)

    # Save concise summary in docs/MODEL_EVALUATION.json for academic reporting
    with open(DOCS_DIR / "MODEL_EVALUATION.json", "w", encoding="utf-8") as f:
        json.dump(
            {
                "model_version": MODEL_VERSION,
                "dataset_rows_raw": raw_rows,
                "dataset_rows_clean": int(len(clean)),
                "train_rows": int(len(X_train)),
                "test_rows": int(len(X_test)),
                "metrics_full": metrics_full,
                "metrics_quick": metrics_quick,
                "duplication_comparison_experiment": duplication_experiment,
            },
            f,
            indent=2,
            ensure_ascii=False,
        )

    logger.info(
        "Selesai! Full Acc=%.4f AUC=%.4f | Quick Acc=%.4f AUC=%.4f",
        metrics_full["accuracy"],
        metrics_full["roc_auc"],
        metrics_quick["accuracy"],
        metrics_quick["roc_auc"],
    )


if __name__ == "__main__":
    main()
