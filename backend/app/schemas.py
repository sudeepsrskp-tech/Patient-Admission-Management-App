"""Pydantic schemas, domain option lists, and strict backend validation rules."""

import re
from datetime import date, datetime, timedelta, timezone
from typing import Literal, Optional
from pydantic import BaseModel, ConfigDict, Field, field_validator

IST_TIMEZONE = timezone(timedelta(hours=5, minutes=30))

GENDER_OPTIONS = ["Male", "Female", "Other"]
WARD_OPTIONS = [
    "General Ward",
    "ICU",
    "Emergency",
    "Pediatric Ward",
    "Maternity Ward",
    "Surgical Ward",
]
DEPARTMENT_OPTIONS = [
    "Cardiology",
    "Neurology",
    "Orthopedics",
    "Pediatrics",
    "General Medicine",
    "Oncology",
]
DOCTOR_OPTIONS = [
    "Dr. Aarav Sharma",
    "Dr. Priya Nair",
    "Dr. Rohan Mehta",
    "Dr. Ananya Iyer",
    "Dr. Vikram Patel",
    "Dr. Sneha Kulkarni",
]
STATUS_OPTIONS = ["Admitted", "Discharged"]

NAME_REGEX = re.compile(r"^[A-Za-z]+(?: [A-Za-z]+)*$")
ISO_DATE_REGEX = re.compile(r"^\d{4}-\d{2}-\d{2}$")
INTEGER_STRING_REGEX = re.compile(r"^[+-]?\d+$")


def get_today_ist() -> date:
    """Return today's date in IST (+05:30) to align with hospital/user local date."""
    return datetime.now(IST_TIMEZONE).date()


def _validate_choice(value: object, allowed: list[str], label: str) -> str:
    if not isinstance(value, str):
        raise ValueError(f"{label} is required and must be selected from the list.")
    cleaned = value.strip()
    if not cleaned:
        raise ValueError(f"{label} is required.")
    if cleaned not in allowed:
        raise ValueError(f"{label} must be selected from the valid list: {', '.join(allowed)}.")
    return cleaned


class PatientBase(BaseModel):
    """Shared validated fields for creating and updating a patient."""

    name: str = Field(..., description="Patient full name (letters and spaces only)")
    age: int = Field(..., description="Patient age as a whole number between 0 and 120")
    gender: str = Field(..., description="Selected from allowed gender options")
    ward: str = Field(..., description="Selected from allowed ward options")
    department: str = Field(..., description="Selected from allowed department options")
    doctor: str = Field(..., description="Selected from allowed doctor options")
    admission_date: date = Field(..., description="Admission date (YYYY-MM-DD), cannot be in the future")
    status: str = Field(default="Admitted", description="Admitted or Discharged")

    @field_validator("name", mode="before")
    @classmethod
    def validate_name(cls, value: object) -> str:
        if value is None:
            raise ValueError("Name is required.")
        if not isinstance(value, str):
            raise ValueError("Name must be text containing letters only.")
        normalized = " ".join(value.strip().split())
        if not normalized:
            raise ValueError("Name is required.")
        if len(normalized) > 100:
            raise ValueError("Name must be 100 characters or fewer.")
        if not NAME_REGEX.fullmatch(normalized):
            raise ValueError("Name must contain letters only (spaces allowed between words).")
        return normalized

    @field_validator("age", mode="before")
    @classmethod
    def validate_age(cls, value: object) -> int:
        if value is None or (isinstance(value, str) and not value.strip()):
            raise ValueError("Age is required.")
        if isinstance(value, bool):
            raise ValueError("Age must be a whole number between 0 and 120.")
        if isinstance(value, float):
            raise ValueError("Age must be a whole number between 0 and 120.")
        if isinstance(value, str):
            stripped = value.strip()
            if not INTEGER_STRING_REGEX.fullmatch(stripped):
                raise ValueError("Age must be a whole number between 0 and 120.")
            parsed = int(stripped)
        elif isinstance(value, int):
            parsed = value
        else:
            raise ValueError("Age must be a whole number between 0 and 120.")

        if parsed < 0 or parsed > 120:
            raise ValueError("Age must be between 0 and 120.")
        return parsed

    @field_validator("gender", mode="before")
    @classmethod
    def validate_gender(cls, value: object) -> str:
        return _validate_choice(value, GENDER_OPTIONS, "Gender")

    @field_validator("ward", mode="before")
    @classmethod
    def validate_ward(cls, value: object) -> str:
        return _validate_choice(value, WARD_OPTIONS, "Ward")

    @field_validator("department", mode="before")
    @classmethod
    def validate_department(cls, value: object) -> str:
        return _validate_choice(value, DEPARTMENT_OPTIONS, "Department")

    @field_validator("doctor", mode="before")
    @classmethod
    def validate_doctor(cls, value: object) -> str:
        return _validate_choice(value, DOCTOR_OPTIONS, "Doctor")

    @field_validator("admission_date", mode="before")
    @classmethod
    def validate_admission_date(cls, value: object) -> date:
        if value is None or (isinstance(value, str) and not value.strip()):
            raise ValueError("Admission Date is required.")
        if isinstance(value, datetime):
            raise ValueError("Admission Date must be a valid date in YYYY-MM-DD format.")
        if isinstance(value, date):
            parsed = value
        elif isinstance(value, str):
            stripped = value.strip()
            if not ISO_DATE_REGEX.fullmatch(stripped):
                raise ValueError("Admission Date must be a valid date in YYYY-MM-DD format.")
            try:
                parsed = date.fromisoformat(stripped)
            except ValueError as exc:
                raise ValueError("Admission Date is not a valid calendar date.") from exc
        else:
            raise ValueError("Admission Date must be a valid date in YYYY-MM-DD format.")

        if parsed > get_today_ist():
            raise ValueError("Admission Date cannot be a future date.")
        if parsed.year < 1900:
            raise ValueError("Admission Date must be on or after 1900-01-01.")
        return parsed

    @field_validator("status", mode="before")
    @classmethod
    def validate_status(cls, value: object) -> str:
        if value is None:
            return "Admitted"
        return _validate_choice(value, STATUS_OPTIONS, "Status")


class PatientCreate(PatientBase):
    """Schema for creating a new patient admission."""


class PatientUpdate(PatientBase):
    """Schema for editing an existing patient admission."""


class PatientOut(BaseModel):
    """Serialized patient record returned by the API."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    age: int
    gender: Literal["Male", "Female", "Other"] | str
    ward: str
    department: str
    doctor: str
    admission_date: date
    status: str
    created_at: datetime
    updated_at: datetime


class PatientSummaryStats(BaseModel):
    """Overall census counts alongside filtered count."""

    total: int
    admitted: int
    discharged: int
    filtered: int


class PatientListResponse(BaseModel):
    """Response payload for listing patients with census summary."""

    patients: list[PatientOut]
    stats: PatientSummaryStats


class OptionsResponse(BaseModel):
    """Allowed dropdown lists served from the backend."""

    genders: list[str]
    wards: list[str]
    departments: list[str]
    doctors: list[str]
    statuses: list[str]
