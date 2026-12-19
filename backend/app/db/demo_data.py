"""Twenty anonymized screening samples from the cleaned BRFSS dataset."""

from __future__ import annotations

from datetime import UTC, datetime

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.ml.feature_config import FEATURES_FULL
from app.ml.predictor import model_registry
from app.models.entities import ModelVersion, Patient, Screening, ScreeningAnswer

DEMO_PATIENTS: tuple[tuple[str, tuple[int, ...]], ...] = (
    ("Pasien Demo Dataset 01", (1, 1, 1, 40, 1, 0, 0, 0, 0, 1, 0, 1, 0, 5, 18, 15, 1, 0, 9, 4, 3)),
    ("Pasien Demo Dataset 02", (0, 0, 0, 25, 1, 0, 0, 1, 0, 0, 0, 0, 1, 3, 0, 0, 0, 0, 7, 6, 1)),
    ("Pasien Demo Dataset 03", (1, 1, 1, 28, 0, 0, 0, 0, 1, 0, 0, 1, 1, 5, 30, 30, 1, 0, 9, 4, 8)),
    ("Pasien Demo Dataset 04", (1, 0, 1, 27, 0, 0, 0, 1, 1, 1, 0, 1, 0, 2, 0, 0, 0, 0, 11, 3, 6)),
    ("Pasien Demo Dataset 05", (1, 1, 1, 24, 0, 0, 0, 1, 1, 1, 0, 1, 0, 2, 3, 0, 0, 0, 11, 5, 4)),
    ("Pasien Demo Dataset 06", (1, 1, 1, 25, 1, 0, 0, 1, 1, 1, 0, 1, 0, 2, 0, 2, 0, 1, 10, 6, 8)),
    ("Pasien Demo Dataset 07", (1, 0, 1, 30, 1, 0, 0, 0, 0, 0, 0, 1, 0, 3, 0, 14, 0, 0, 9, 6, 7)),
    ("Pasien Demo Dataset 08", (1, 1, 1, 25, 1, 0, 0, 1, 0, 1, 0, 1, 0, 3, 0, 0, 1, 0, 11, 4, 4)),
    ("Pasien Demo Dataset 09", (1, 1, 1, 30, 1, 0, 1, 0, 1, 1, 0, 1, 0, 5, 30, 30, 1, 0, 9, 5, 1)),
    ("Pasien Demo Dataset 10", (0, 0, 1, 24, 0, 0, 0, 0, 0, 1, 0, 1, 0, 2, 0, 0, 0, 1, 8, 4, 3)),
    ("Pasien Demo Dataset 11", (0, 0, 1, 25, 1, 0, 0, 1, 1, 1, 0, 1, 0, 3, 0, 0, 0, 1, 13, 6, 8)),
    ("Pasien Demo Dataset 12", (1, 1, 1, 34, 1, 0, 0, 0, 1, 1, 0, 1, 0, 3, 0, 30, 1, 0, 10, 5, 1)),
    ("Pasien Demo Dataset 13", (0, 0, 1, 26, 1, 0, 0, 0, 0, 1, 0, 1, 0, 3, 0, 15, 0, 0, 7, 5, 7)),
    ("Pasien Demo Dataset 14", (1, 1, 1, 28, 0, 0, 0, 0, 0, 1, 0, 1, 0, 4, 0, 0, 1, 0, 11, 4, 6)),
    ("Pasien Demo Dataset 15", (0, 1, 1, 33, 1, 1, 0, 1, 0, 1, 0, 1, 1, 4, 30, 28, 0, 0, 4, 6, 2)),
    ("Pasien Demo Dataset 16", (1, 0, 1, 33, 0, 0, 0, 1, 0, 0, 0, 1, 0, 2, 5, 0, 0, 0, 6, 6, 8)),
    ("Pasien Demo Dataset 17", (1, 1, 1, 21, 0, 0, 0, 1, 1, 1, 0, 1, 0, 3, 0, 0, 0, 0, 10, 4, 3)),
    ("Pasien Demo Dataset 18", (0, 0, 1, 23, 1, 0, 0, 1, 0, 0, 0, 1, 0, 2, 0, 0, 0, 1, 7, 5, 6)),
    ("Pasien Demo Dataset 19", (0, 0, 0, 23, 0, 0, 0, 0, 0, 1, 0, 1, 0, 2, 15, 0, 0, 0, 2, 6, 7)),
    ("Pasien Demo Dataset 20", (0, 1, 1, 28, 0, 0, 0, 0, 0, 0, 1, 1, 0, 2, 10, 0, 0, 1, 4, 6, 8)),
)


def seed_demo_screenings(db: Session, staff_user_id) -> int:
    """Seed 20 anonymized patients and their Full-screening results."""
    if not model_registry.is_loaded:
        return 0

    created = 0
    now = datetime.now(UTC)

    for name, values in DEMO_PATIENTS:
        existing = db.scalar(select(Patient).where(Patient.display_name == name))
        if existing:
            continue

        patient = Patient(
            patient_code=f"TEMP-{name[-2:]}",
            display_name=name,
            consent_recorded_at=now,
            created_by=staff_user_id,
        )
        db.add(patient)
        db.flush()
        patient.patient_code = f"PT-{patient.id:06d}"

        features = dict(zip(FEATURES_FULL, values, strict=True))
        result = model_registry.predict("full", features)
        model_version = db.scalar(
            select(ModelVersion).where(
                ModelVersion.model_key == result["model_key"],
                ModelVersion.version == result["model_version"],
            )
        )
        if model_version is None:
            raise RuntimeError(f"Versi model {result['model_key']} belum tersedia.")

        screening = Screening(
            patient_id=patient.id,
            created_by=staff_user_id,
            model_version_id=model_version.id,
            screening_type="full",
            prediction=result["prediction"],
            result_label=result["label"],
            notes="Data dummy dari 20 baris pertama dataset BRFSS 2015 yang telah dibersihkan.",
        )
        db.add(screening)
        db.flush()
        db.add(ScreeningAnswer(screening_id=screening.id, answers=features))
        created += 1

    db.commit()
    return created
