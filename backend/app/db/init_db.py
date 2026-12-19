"""Database initialization: create tables, sync model versions from metadata, and seed default accounts."""

from __future__ import annotations

import logging
from datetime import UTC, datetime

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.security import hash_password
from app.db.base import Base
from app.db.demo_data import seed_demo_screenings
from app.db.session import SessionLocal, engine
from app.ml.predictor import model_registry
from app.models.entities import ModelVersion, User

logger = logging.getLogger(__name__)


def sync_model_versions(db: Session) -> None:
    """Ensure model_versions rows exist for loaded Quick and Full models."""
    if not model_registry.is_loaded:
        return

    meta = model_registry.metadata
    version = str(meta.get("model_version", "1.0.0"))
    trained_at_raw = meta.get("trained_at")
    trained_at = (
        datetime.fromisoformat(trained_at_raw)
        if trained_at_raw
        else datetime.now(UTC)
    )
    sklearn_version = str(meta.get("environment", {}).get("scikit_learn_version", "unknown"))

    configs = [
        {
            "model_key": "decision_tree_full",
            "feature_set": "full",
            "feature_names": meta.get("full_features", []),
            "metrics": meta.get("metrics_full", {}),
            "artifact_filename": "decision_tree_full.joblib",
        },
        {
            "model_key": "decision_tree_quick",
            "feature_set": "quick",
            "feature_names": meta.get("quick_features", []),
            "metrics": meta.get("metrics_quick", {}),
            "artifact_filename": "decision_tree_quick.joblib",
        },
    ]

    for cfg in configs:
        existing = db.scalar(
            select(ModelVersion).where(
                ModelVersion.model_key == cfg["model_key"],
                ModelVersion.version == version,
            )
        )
        if not existing:
            db.add(
                ModelVersion(
                    model_key=cfg["model_key"],
                    version=version,
                    algorithm=str(meta.get("algorithm", "DecisionTreeClassifier")),
                    feature_set=cfg["feature_set"],
                    feature_names=cfg["feature_names"],
                    parameters=meta.get("parameters", {}),
                    metrics=cfg["metrics"],
                    artifact_filename=cfg["artifact_filename"],
                    sklearn_version=sklearn_version,
                    trained_at=trained_at,
                )
            )
    db.commit()


def seed_default_users(db: Session) -> None:
    """Seed initial admin and staff accounts if none exist (for local dev/demo)."""
    settings = get_settings()
    for email, full_name, password, role in [
        (settings.default_admin_email, "Administrator Sistem", settings.default_admin_password, "admin"),
        (settings.default_staff_email, "Petugas Skrining", settings.default_staff_password, "staff"),
    ]:
        existing = db.scalar(select(User).where(User.email == email))
        if not existing:
            db.add(
                User(
                    full_name=full_name,
                    email=email,
                    password_hash=hash_password(password),
                    role=role,
                    is_active=True,
                )
            )
    db.commit()


def seed_development_demo_data(db: Session) -> None:
    settings = get_settings()
    if settings.app_env != "development":
        return

    staff = db.scalar(
        select(User).where(User.email == settings.default_staff_email)
    )
    if staff is None:
        raise RuntimeError("Akun staff default belum tersedia untuk seeding data demo.")

    count = seed_demo_screenings(db, staff.id)
    if count:
        logger.info("Menambahkan %s data demo skrining dari dataset bersih.", count)


def init_db() -> None:
    Base.metadata.create_all(bind=engine)
    with SessionLocal() as db:
        sync_model_versions(db)
        seed_default_users(db)
        seed_development_demo_data(db)
    logger.info("Database initialized and seeded.")
