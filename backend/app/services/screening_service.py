"""Service layer for running predictions and persisting patient screenings."""

from __future__ import annotations

import uuid
from datetime import datetime, timezone

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.ml.feature_config import DISCLAIMER_TEXT
from app.ml.predictor import ModelNotLoadedError, model_registry
from app.models.entities import ModelVersion, Patient, Screening, ScreeningAnswer, User
from app.schemas.schemas import (
    ModelRefOut,
    PredictRequest,
    PredictResponse,
    StoredScreeningCreateRequest,
    StoredScreeningOut,
)


def run_public_prediction(payload: PredictRequest) -> PredictResponse:
    try:
        result = model_registry.predict(payload.screening_type, payload.features)
    except ModelNotLoadedError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(exc),
        ) from exc

    return PredictResponse(
        prediction=result["prediction"],
        label=result["label"],
        screening_type=payload.screening_type,
        model=ModelRefOut(key=result["model_key"], version=result["model_version"]),
        created_at=datetime.now(timezone.utc),
        decision_path=result["decision_path"],
        disclaimer=DISCLAIMER_TEXT,
    )


def create_patient_screening(
    db: Session,
    payload: StoredScreeningCreateRequest,
    current_user: User,
) -> StoredScreeningOut:
    patient = db.scalar(select(Patient).where(Patient.id == payload.patient_id))
    if patient is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Pasien tidak ditemukan.")
    if patient.archived_at is not None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Pasien sudah diarsipkan dan tidak dapat dilakukan skrining baru.",
        )

    pred_response = run_public_prediction(
        PredictRequest(screening_type=payload.screening_type, features=payload.features)
    )

    model_ver = db.scalar(
        select(ModelVersion).where(
            ModelVersion.model_key == pred_response.model.key,
            ModelVersion.version == pred_response.model.version,
        )
    )
    if model_ver is None:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Metadata versi model belum terdaftar di database.",
        )

    screening = Screening(
        patient_id=patient.id,
        created_by=current_user.id,
        model_version_id=model_ver.id,
        screening_type=payload.screening_type,
        prediction=pred_response.prediction,
        result_label=pred_response.label,
        notes=payload.notes,
    )
    db.add(screening)
    db.flush()

    answer = ScreeningAnswer(
        screening_id=screening.id,
        answers=payload.features,
    )
    db.add(answer)
    db.commit()
    db.refresh(screening)

    return StoredScreeningOut(
        id=screening.id,
        patient_id=patient.id,
        patient_code=patient.patient_code,
        patient_name=patient.display_name,
        created_by=screening.created_by,
        screening_type=screening.screening_type,  # type: ignore[arg-type]
        prediction=screening.prediction,  # type: ignore[arg-type]
        result_label=screening.result_label,
        model_key=model_ver.model_key,
        model_version=model_ver.version,
        created_at=screening.created_at,
        notes=screening.notes,
        answers=payload.features,
        disclaimer=DISCLAIMER_TEXT,
    )


def screening_to_out(screening: Screening, include_answers: bool = False) -> StoredScreeningOut:
    return StoredScreeningOut(
        id=screening.id,
        patient_id=screening.patient_id,
        patient_code=screening.patient.patient_code if screening.patient else None,
        patient_name=screening.patient.display_name if screening.patient else None,
        created_by=screening.created_by,
        screening_type=screening.screening_type,  # type: ignore[arg-type]
        prediction=screening.prediction,  # type: ignore[arg-type]
        result_label=screening.result_label,
        model_key=screening.model_version.model_key,
        model_version=screening.model_version.version,
        created_at=screening.created_at,
        notes=screening.notes,
        answers=screening.answer_record.answers if (include_answers and screening.answer_record) else None,
        disclaimer=DISCLAIMER_TEXT,
    )


def get_screening_detail(db: Session, screening_id: uuid.UUID) -> StoredScreeningOut:
    screening = db.scalar(
        select(Screening)
        .options(
            joinedload(Screening.patient),
            joinedload(Screening.model_version),
            joinedload(Screening.answer_record),
        )
        .where(Screening.id == screening_id)
    )
    if screening is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Data skrining tidak ditemukan.")
    return screening_to_out(screening, include_answers=True)
