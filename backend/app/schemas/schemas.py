"""Pydantic schemas for requests and responses."""

from __future__ import annotations

import math
import uuid
from datetime import date, datetime
from typing import Annotated, Any, Dict, List, Literal, Optional, Union

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator, model_validator


# --- Auth & Users ---
class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1)


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    full_name: str
    email: EmailStr
    role: Literal["admin", "staff"]
    is_active: bool
    created_at: datetime


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


class UserCreateRequest(BaseModel):
    full_name: str = Field(min_length=2, max_length=150)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    role: Literal["admin", "staff"] = "staff"


class UserUpdateRequest(BaseModel):
    full_name: Optional[str] = Field(default=None, min_length=2, max_length=150)
    role: Optional[Literal["admin", "staff"]] = None
    is_active: Optional[bool] = None


# --- Patients ---
class PatientCreateRequest(BaseModel):
    display_name: str = Field(min_length=2, max_length=150)
    birth_date: Optional[date] = None
    contact: Optional[str] = Field(default=None, max_length=80)
    consent_recorded: bool = True


class PatientUpdateRequest(BaseModel):
    display_name: Optional[str] = Field(default=None, min_length=2, max_length=150)
    birth_date: Optional[date] = None
    contact: Optional[str] = Field(default=None, max_length=80)
    archived: Optional[bool] = None


class PatientOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    patient_code: str
    display_name: str
    birth_date: Optional[date]
    contact: Optional[str]
    consent_recorded_at: Optional[datetime]
    created_by: uuid.UUID
    created_at: datetime
    updated_at: datetime
    archived_at: Optional[datetime]


# --- ML Features ---
BinaryInt = Annotated[int, Field(ge=0, le=1)]


class QuickFeatures(BaseModel):
    model_config = ConfigDict(extra="forbid")

    HighBP: BinaryInt
    GenHlth: int = Field(ge=1, le=5)
    BMI: float = Field(ge=12, le=98)
    Age: int = Field(ge=1, le=13)
    HighChol: BinaryInt

    @field_validator("BMI")
    @classmethod
    def check_finite_bmi(cls, v: float) -> float:
        if not math.isfinite(v):
            raise ValueError("BMI harus berupa angka valid.")
        return v


class FullFeatures(BaseModel):
    model_config = ConfigDict(extra="forbid")

    HighBP: BinaryInt
    HighChol: BinaryInt
    CholCheck: BinaryInt
    BMI: float = Field(ge=12, le=98)
    Smoker: BinaryInt
    Stroke: BinaryInt
    HeartDiseaseorAttack: BinaryInt
    PhysActivity: BinaryInt
    Fruits: BinaryInt
    Veggies: BinaryInt
    HvyAlcoholConsump: BinaryInt
    AnyHealthcare: BinaryInt
    NoDocbcCost: BinaryInt
    GenHlth: int = Field(ge=1, le=5)
    MentHlth: int = Field(ge=0, le=30)
    PhysHlth: int = Field(ge=0, le=30)
    DiffWalk: BinaryInt
    Sex: BinaryInt
    Age: int = Field(ge=1, le=13)
    Education: int = Field(ge=1, le=6)
    Income: int = Field(ge=1, le=8)

    @field_validator("BMI")
    @classmethod
    def check_finite_bmi(cls, v: float) -> float:
        if not math.isfinite(v):
            raise ValueError("BMI harus berupa angka valid.")
        return v


# --- Screening Requests / Responses ---
class PredictRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    screening_type: Literal["quick", "full"]
    features: Dict[str, Any]

    @model_validator(mode="after")
    def validate_feature_contract(self) -> "PredictRequest":
        if self.screening_type == "quick":
            validated = QuickFeatures.model_validate(self.features)
        else:
            validated = FullFeatures.model_validate(self.features)
        self.features = validated.model_dump()
        return self


class StoredScreeningCreateRequest(PredictRequest):
    patient_id: int
    notes: Optional[str] = Field(default=None, max_length=1000)


class ModelRefOut(BaseModel):
    key: str
    version: str


class PredictResponse(BaseModel):
    prediction: Literal[0, 1]
    label: Literal["class_0", "class_1"]
    screening_type: Literal["quick", "full"]
    model: ModelRefOut
    created_at: datetime
    decision_path: List[str]
    disclaimer: str


class StoredScreeningOut(BaseModel):
    id: uuid.UUID
    patient_id: Optional[int]
    patient_code: Optional[str] = None
    patient_name: Optional[str] = None
    created_by: Optional[uuid.UUID]
    screening_type: Literal["quick", "full"]
    prediction: Literal[0, 1]
    result_label: str
    model_key: str
    model_version: str
    created_at: datetime
    notes: Optional[str]
    answers: Optional[Dict[str, Any]] = None
    disclaimer: str
