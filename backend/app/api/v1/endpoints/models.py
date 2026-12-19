"""Public model information metadata endpoint."""

from fastapi import APIRouter, HTTPException, status

from app.ml.predictor import model_registry

router = APIRouter(prefix="/models", tags=["models"])


@router.get("")
def get_models_metadata() -> dict:
    if not model_registry.is_loaded:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Metadata model belum tersedia karena model belum dimuat.",
        )
    return model_registry.metadata
