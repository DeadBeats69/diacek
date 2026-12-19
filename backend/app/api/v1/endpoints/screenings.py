"""Screening prediction (public) and stored screening history (Staff/Admin) endpoints."""

from __future__ import annotations

import uuid
from datetime import datetime
from typing import List, Optional

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.core.dependencies import require_roles
from app.db.session import get_db
from app.models.entities import Screening, User
from app.schemas.schemas import (
    PredictRequest,
    PredictResponse,
    StoredScreeningCreateRequest,
    StoredScreeningOut,
)
from app.services.screening_service import (
    create_patient_screening,
    get_screening_detail,
    run_public_prediction,
    screening_to_out,
)

router = APIRouter(prefix="/screenings", tags=["screenings"])


@router.post("/predict", response_model=PredictResponse)
def predict_public(payload: PredictRequest) -> PredictResponse:
    """Stateless prediction endpoint for public visitors (no database persistence)."""
    return run_public_prediction(payload)


@router.post("", response_model=StoredScreeningOut, status_code=status.HTTP_201_CREATED)
def create_stored_screening(
    payload: StoredScreeningCreateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("staff", "admin")),
) -> StoredScreeningOut:
    """Run prediction and persist patient screening + answer snapshot."""
    return create_patient_screening(db=db, payload=payload, current_user=current_user)


@router.get("", response_model=List[StoredScreeningOut])
def list_screenings(
    screening_type: Optional[str] = Query(default=None, pattern="^(quick|full)$"),
    prediction: Optional[int] = Query(default=None, ge=0, le=1),
    patient_id: Optional[int] = Query(default=None),
    date_from: Optional[datetime] = Query(default=None),
    date_to: Optional[datetime] = Query(default=None),
    limit: int = Query(default=100, ge=1, le=500),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
    _: User = Depends(require_roles("staff", "admin")),
) -> List[StoredScreeningOut]:
    stmt = (
        select(Screening)
        .options(joinedload(Screening.patient), joinedload(Screening.model_version))
        .order_by(Screening.created_at.desc())
    )
    if screening_type is not None:
        stmt = stmt.where(Screening.screening_type == screening_type)
    if prediction is not None:
        stmt = stmt.where(Screening.prediction == prediction)
    if patient_id is not None:
        stmt = stmt.where(Screening.patient_id == patient_id)
    if date_from is not None:
        stmt = stmt.where(Screening.created_at >= date_from)
    if date_to is not None:
        stmt = stmt.where(Screening.created_at <= date_to)

    rows = db.scalars(stmt.offset(offset).limit(limit)).all()
    return [screening_to_out(r) for r in rows]


@router.get("/{screening_id}", response_model=StoredScreeningOut)
def get_screening(
    screening_id: uuid.UUID,
    db: Session = Depends(get_db),
    _: User = Depends(require_roles("staff", "admin")),
) -> StoredScreeningOut:
    return get_screening_detail(db=db, screening_id=screening_id)
