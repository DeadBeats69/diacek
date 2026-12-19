"""API v1 router aggregation."""

from fastapi import APIRouter

from app.api.v1.endpoints import admin, auth, dashboard, models, patients, screenings
from app.ml.predictor import model_registry

api_router = APIRouter(prefix="/api/v1")


@api_router.get("/health", tags=["health"])
def health_check() -> dict:
    return {
        "status": "ok",
        "models_loaded": model_registry.is_loaded,
        "model_version": model_registry.metadata.get("model_version") if model_registry.is_loaded else None,
    }


api_router.include_router(auth.router)
api_router.include_router(models.router)
api_router.include_router(screenings.router)
api_router.include_router(patients.router)
api_router.include_router(dashboard.router)
api_router.include_router(admin.router)
