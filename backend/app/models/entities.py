"""SQLAlchemy ORM models matching Section 9 database design."""

from __future__ import annotations

import uuid
from datetime import date, datetime, timezone
from typing import Any, Dict, List, Optional

from sqlalchemy import (
    Integer,
    JSON,
    Boolean,
    CheckConstraint,
    Date,
    DateTime,
    ForeignKey,
    Index,
    SmallInteger,
    String,
    Text,
    Uuid,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base

JSONType = JSON().with_variant(JSONB(), "postgresql")


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    full_name: Mapped[str] = mapped_column(String(150), nullable=False)
    email: Mapped[str] = mapped_column(String(255), unique=True, nullable=False, index=True)
    password_hash: Mapped[str] = mapped_column(Text, nullable=False)
    role: Mapped[str] = mapped_column(String(20), nullable=False, default="staff")
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow)

    __table_args__ = (
        CheckConstraint("role IN ('admin', 'staff')", name="ck_users_role"),
    )

    patients_created: Mapped[List["Patient"]] = relationship(back_populates="creator")
    screenings_performed: Mapped[List["Screening"]] = relationship(back_populates="performer")


class Patient(Base):
    __tablename__ = "patients"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    patient_code: Mapped[str] = mapped_column(String(40), unique=True, nullable=False, index=True)
    display_name: Mapped[str] = mapped_column(String(150), nullable=False)
    birth_date: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    contact: Mapped[Optional[str]] = mapped_column(String(80), nullable=True)
    consent_recorded_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    created_by: Mapped[uuid.UUID] = mapped_column(Uuid, ForeignKey("users.id"), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow)
    archived_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)

    creator: Mapped["User"] = relationship(back_populates="patients_created")
    screenings: Mapped[List["Screening"]] = relationship(back_populates="patient")


class ModelVersion(Base):
    __tablename__ = "model_versions"

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    model_key: Mapped[str] = mapped_column(String(80), nullable=False)
    version: Mapped[str] = mapped_column(String(40), nullable=False)
    algorithm: Mapped[str] = mapped_column(String(80), nullable=False)
    feature_set: Mapped[str] = mapped_column(String(20), nullable=False)
    feature_names: Mapped[List[str]] = mapped_column(JSONType, nullable=False)
    parameters: Mapped[Dict[str, Any]] = mapped_column(JSONType, nullable=False)
    metrics: Mapped[Dict[str, Any]] = mapped_column(JSONType, nullable=False)
    artifact_filename: Mapped[str] = mapped_column(String(255), nullable=False)
    sklearn_version: Mapped[str] = mapped_column(String(40), nullable=False)
    trained_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)

    __table_args__ = (
        CheckConstraint("feature_set IN ('full', 'quick')", name="ck_model_versions_feature_set"),
        Index("ix_model_key_version", "model_key", "version", unique=True),
    )

    screenings: Mapped[List["Screening"]] = relationship(back_populates="model_version")


class Screening(Base):
    __tablename__ = "screenings"

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    patient_id: Mapped[Optional[int]] = mapped_column(Integer, ForeignKey("patients.id"), nullable=True, index=True)
    created_by: Mapped[Optional[uuid.UUID]] = mapped_column(Uuid, ForeignKey("users.id"), nullable=True)
    model_version_id: Mapped[uuid.UUID] = mapped_column(Uuid, ForeignKey("model_versions.id"), nullable=False)
    screening_type: Mapped[str] = mapped_column(String(20), nullable=False, index=True)
    prediction: Mapped[int] = mapped_column(SmallInteger, nullable=False, index=True)
    result_label: Mapped[str] = mapped_column(String(50), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow, index=True)
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    __table_args__ = (
        CheckConstraint("screening_type IN ('quick', 'full')", name="ck_screenings_type"),
        CheckConstraint("prediction IN (0, 1)", name="ck_screenings_prediction"),
    )

    patient: Mapped[Optional["Patient"]] = relationship(back_populates="screenings")
    performer: Mapped[Optional["User"]] = relationship(back_populates="screenings_performed")
    model_version: Mapped["ModelVersion"] = relationship(back_populates="screenings")
    answer_record: Mapped["ScreeningAnswer"] = relationship(
        back_populates="screening",
        uselist=False,
        cascade="all, delete-orphan",
    )


class ScreeningAnswer(Base):
    __tablename__ = "screening_answers"

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    screening_id: Mapped[uuid.UUID] = mapped_column(Uuid, ForeignKey("screenings.id"), unique=True, nullable=False)
    answers: Mapped[Dict[str, Any]] = mapped_column(JSONType, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)

    screening: Mapped["Screening"] = relationship(back_populates="answer_record")
