"""Patient management endpoints for Staff and Admin."""

from __future__ import annotations

import uuid
from datetime import datetime, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import or_, select
from sqlalchemy.orm import Session, joinedload

from app.core.dependencies import require_roles
from app.db.session import get_db
from app.models.entities import Patient, Screening, User
from app.schemas.schemas import PatientCreateRequest, PatientOut, PatientUpdateRequest, StoredScreeningOut
from app.services.screening_service import screening_to_out

router = APIRouter(prefix="/patients", tags=["patients"])


@router.get("", response_model=List[PatientOut])
def list_patients(
    search: Optional[str] = Query(default=None),
    include_archived: bool = Query(default=False),
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
    _: User = Depends(require_roles("staff", "admin")),
) -> List[PatientOut]:
    stmt = select(Patient).order_by(Patient.created_at.desc())
    if not include_archived:
        stmt = stmt.where(Patient.archived_at.is_(None))
    if search:
        pattern = f"%{search.strip()}%"
        stmt = stmt.where(
            or_(
                Patient.patient_code.ilike(pattern),
                Patient.display_name.ilike(pattern),
            )
        )
    patients = db.scalars(stmt.offset(offset).limit(limit)).all()
    return [PatientOut.model_validate(p) for p in patients]


@router.post("", response_model=PatientOut, status_code=status.HTTP_201_CREATED)
def create_patient(
    payload: PatientCreateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("staff", "admin")),
) -> PatientOut:
    patient = Patient(
        patient_code=f"TEMP-{uuid.uuid4().hex[:20]}",
        display_name=payload.display_name.strip(),
        birth_date=payload.birth_date,
        contact=payload.contact.strip() if payload.contact else None,
        consent_recorded_at=datetime.now(timezone.utc) if payload.consent_recorded else None,
        created_by=current_user.id,
    )
    db.add(patient)
    db.flush()
    patient.patient_code = f"PT-{patient.id:06d}"
    db.commit()
    db.refresh(patient)
    return PatientOut.model_validate(patient)


@router.get("/{patient_id}", response_model=PatientOut)
def get_patient(
    patient_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(require_roles("staff", "admin")),
) -> PatientOut:
    patient = db.scalar(select(Patient).where(Patient.id == patient_id))
    if patient is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Pasien tidak ditemukan.")
    return PatientOut.model_validate(patient)


@router.patch("/{patient_id}", response_model=PatientOut)
def update_patient(
    patient_id: int,
    payload: PatientUpdateRequest,
    db: Session = Depends(get_db),
    _: User = Depends(require_roles("staff", "admin")),
) -> PatientOut:
    patient = db.scalar(select(Patient).where(Patient.id == patient_id))
    if patient is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Pasien tidak ditemukan.")

    if payload.display_name is not None:
        patient.display_name = payload.display_name.strip()
    if "birth_date" in payload.model_fields_set:
        patient.birth_date = payload.birth_date
    if payload.contact is not None:
        patient.contact = payload.contact.strip() or None
    if payload.archived is not None:
        patient.archived_at = datetime.now(timezone.utc) if payload.archived else None

    db.commit()
    db.refresh(patient)
    return PatientOut.model_validate(patient)


@router.get("/{patient_id}/screenings", response_model=List[StoredScreeningOut])
def get_patient_screenings(
    patient_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(require_roles("staff", "admin")),
) -> List[StoredScreeningOut]:
    patient = db.scalar(select(Patient).where(Patient.id == patient_id))
    if patient is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Pasien tidak ditemukan.")

    screenings = db.scalars(
        select(Screening)
        .options(joinedload(Screening.patient), joinedload(Screening.model_version))
        .where(Screening.patient_id == patient_id)
        .order_by(Screening.created_at.desc())
    ).all()
    return [screening_to_out(s) for s in screenings]
