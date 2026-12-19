"""Unit tests for ML model loading, feature contracts, and inference."""

import pytest

from app.ml.feature_config import FEATURES_FULL, FEATURES_QUICK
from app.ml.predictor import ModelRegistry


@pytest.fixture(scope="module")
def registry() -> ModelRegistry:
    reg = ModelRegistry()
    reg.load()
    return reg


def test_models_loaded_with_exact_feature_order(registry: ModelRegistry) -> None:
    assert registry.is_loaded
    assert list(registry.full_model.feature_names_in_) == FEATURES_FULL
    assert list(registry.quick_model.feature_names_in_) == FEATURES_QUICK


def test_quick_prediction_valid(registry: ModelRegistry) -> None:
    res = registry.predict(
        "quick",
        {"HighBP": 1, "GenHlth": 4, "BMI": 32, "Age": 9, "HighChol": 1},
    )
    assert res["prediction"] in (0, 1)
    assert res["label"] in ("class_0", "class_1")
    assert res["model_key"] == "decision_tree_quick"
    assert len(res["decision_path"]) >= 1


def test_full_prediction_valid(registry: ModelRegistry) -> None:
    features = {
        "HighBP": 0, "HighChol": 0, "CholCheck": 1, "BMI": 22, "Smoker": 0,
        "Stroke": 0, "HeartDiseaseorAttack": 0, "PhysActivity": 1, "Fruits": 1,
        "Veggies": 1, "HvyAlcoholConsump": 0, "AnyHealthcare": 1, "NoDocbcCost": 0,
        "GenHlth": 1, "MentHlth": 0, "PhysHlth": 0, "DiffWalk": 0, "Sex": 0,
        "Age": 3, "Education": 6, "Income": 8,
    }
    res = registry.predict("full", features)
    assert res["prediction"] in (0, 1)
    assert res["model_key"] == "decision_tree_full"


def test_rejects_mismatched_features(registry: ModelRegistry) -> None:
    with pytest.raises(ValueError):
        registry.predict("quick", {"HighBP": 1, "GenHlth": 4})
    with pytest.raises(ValueError):
        registry.predict("unknown", {"HighBP": 1})
