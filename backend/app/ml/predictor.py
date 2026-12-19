"""Model registry for loading Joblib Decision Tree artifacts once at startup and running inference."""

from __future__ import annotations

import json
import logging
import warnings
from pathlib import Path
from typing import Any, Dict, List

import joblib
import numpy as np

from app.ml.feature_config import FEATURES_FULL, FEATURES_QUICK

logger = logging.getLogger(__name__)

ARTIFACT_DIR = Path(__file__).resolve().parent / "artifacts"


class ModelNotLoadedError(RuntimeError):
    """Raised when inference is requested before models are loaded."""


class ModelRegistry:
    def __init__(self, artifact_dir: Path = ARTIFACT_DIR) -> None:
        self.artifact_dir = artifact_dir
        self.quick_model = None
        self.full_model = None
        self.metadata: Dict[str, Any] = {}

    @property
    def is_loaded(self) -> bool:
        return self.quick_model is not None and self.full_model is not None

    def load(self) -> None:
        full_path = self.artifact_dir / "decision_tree_full.joblib"
        quick_path = self.artifact_dir / "decision_tree_quick.joblib"
        meta_path = self.artifact_dir / "model_metadata.json"

        if not full_path.exists() or not quick_path.exists() or not meta_path.exists():
            raise FileNotFoundError(
                f"Artefak model tidak lengkap di {self.artifact_dir}. Jalankan ml/train_models.py terlebih dahulu."
            )

        self.full_model = joblib.load(full_path)
        self.quick_model = joblib.load(quick_path)
        with open(meta_path, "r", encoding="utf-8") as f:
            self.metadata = json.load(f)

        # Verify feature order matches contract
        if hasattr(self.full_model, "feature_names_in_"):
            assert list(self.full_model.feature_names_in_) == FEATURES_FULL, "Urutan fitur model Full tidak sesuai"
        if hasattr(self.quick_model, "feature_names_in_"):
            assert list(self.quick_model.feature_names_in_) == FEATURES_QUICK, "Urutan fitur model Quick tidak sesuai"

        logger.info("Berhasil memuat model Full dan Quick versi %s", self.metadata.get("model_version", "unknown"))

    def _extract_decision_path(self, model: Any, row: np.ndarray, feature_names: List[str]) -> List[str]:
        """Extract human-readable decision tree path for a single sample."""
        tree = model.tree_
        node_indicator = model.decision_path(row)
        node_index = node_indicator.indices[node_indicator.indptr[0] : node_indicator.indptr[1]]
        rules: List[str] = []
        for node_id in node_index:
            if tree.children_left[node_id] == tree.children_right[node_id]:
                continue
            feat_idx = tree.feature[node_id]
            feat_name = feature_names[feat_idx]
            threshold = float(tree.threshold[node_id])
            val = float(row[0, feat_idx])
            op = "<=" if val <= threshold else ">"
            rules.append(f"{feat_name} ({val:g} {op} {threshold:.2f})")
        return rules

    def predict(self, screening_type: str, features: Dict[str, float | int]) -> Dict[str, Any]:
        if not self.is_loaded:
            raise ModelNotLoadedError("Model belum dimuat di server.")

        if screening_type == "quick":
            model, expected = self.quick_model, FEATURES_QUICK
            model_key = "decision_tree_quick"
        elif screening_type == "full":
            model, expected = self.full_model, FEATURES_FULL
            model_key = "decision_tree_full"
        else:
            raise ValueError("screening_type harus 'quick' atau 'full'")

        if set(features.keys()) != set(expected):
            missing = sorted(set(expected) - set(features.keys()))
            extra = sorted(set(features.keys()) - set(expected))
            raise ValueError(f"Field fitur tidak sesuai. Hilang: {missing}, Berlebih: {extra}")

        row = np.array([[features[name] for name in expected]], dtype=float)
        with warnings.catch_warnings():
            warnings.filterwarnings("ignore", message="X does not have valid feature names")
            pred_class = int(model.predict(row)[0])
            decision_rules = self._extract_decision_path(model, row, expected)

        return {
            "prediction": pred_class,
            "label": f"class_{pred_class}",
            "model_key": model_key,
            "model_version": str(self.metadata.get("model_version", "1.0.0")),
            "decision_path": decision_rules,
        }


model_registry = ModelRegistry()
