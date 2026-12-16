"""FastAPI REST API routes for patient admission management."""

from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import text
from sqlalchemy.orm import Session

from . import crud
from .database import get_db
from .schemas import (
    DEPARTMENT_OPTIONS,
    DOCTOR_OPTIONS,
    GENDER_OPTIONS,
    STATUS_OPTIONS,
    WARD_OPTIONS,
    OptionsResponse,
    PatientCreate,
    PatientListResponse,
    PatientOut,
    PatientUpdate,
)

router = APIRouter(prefix="/api", tags=["Patients"])


@router.get("/health")
def health_check(db: Session = Depends(get_db)):
    """Verify API and database connectivity."""
    db.execute(text("SELECT 1"))
    return {"status": "ok", "database": "connected"}


@router.get("/options", response_model=OptionsResponse)
def get_options():
    """Return canonical allowed dropdown options for the frontend."""
    return OptionsResponse(
        genders=GENDER_OPTIONS,
        wards=WARD_OPTIONS,
        departments=DEPARTMENT_OPTIONS,
        doctors=DOCTOR_OPTIONS,
        statuses=STATUS_OPTIONS,
    )


@router.get("/patients", response_model=PatientListResponse)
def get_patients(
    ward: Optional[str] = Query(default=None, description="Filter by Ward"),
    department: Optional[str] = Query(default=None, description="Filter by Department"),
    doctor: Optional[str] = Query(default=None, description="Filter by Doctor"),
    status_filter: Optional[str] = Query(
        default=None, alias="status", description="Filter by Status"
    ),
    search: Optional[str] = Query(default=None, description="Search patients by name"),
    db: Session = Depends(get_db),
):
    """List patients with optional search and Ward/Department/Doctor/Status filters."""
    patients, stats = crud.list_patients(
        db=db,
        ward=ward,
        department=department,
        doctor=doctor,
        status=status_filter,
        search=search,
    )
    return PatientListResponse(patients=patients, stats=stats)


@router.get("/patients/{patient_id}", response_model=PatientOut)
def get_patient_by_id(patient_id: int, db: Session = Depends(get_db)):
    """Retrieve a single patient record by ID."""
    patient = crud.get_patient(db, patient_id)
    if patient is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Patient with ID {patient_id} was not found.",
        )
    return patient


@router.post("/patients", response_model=PatientOut, status_code=status.HTTP_201_CREATED)
def create_patient(payload: PatientCreate, db: Session = Depends(get_db)):
    """Admit (create) a new patient after strict backend validation."""
    return crud.create_patient(db, payload)


@router.put("/patients/{patient_id}", response_model=PatientOut)
def update_patient(patient_id: int, payload: PatientUpdate, db: Session = Depends(get_db)):
    """Edit an existing patient record after strict backend validation."""
    patient = crud.get_patient(db, patient_id)
    if patient is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Patient with ID {patient_id} was not found.",
        )
    return crud.update_patient(db, patient, payload)


@router.patch("/patients/{patient_id}/discharge", response_model=PatientOut)
def discharge_patient(patient_id: int, db: Session = Depends(get_db)):
    """Mark a patient's status as Discharged."""
    patient = crud.get_patient(db, patient_id)
    if patient is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Patient with ID {patient_id} was not found.",
        )
    return crud.discharge_patient(db, patient)


@router.delete("/patients/{patient_id}")
def delete_patient(patient_id: int, db: Session = Depends(get_db)):
    """Delete a patient record by ID."""
    patient = crud.get_patient(db, patient_id)
    if patient is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Patient with ID {patient_id} was not found.",
        )
    crud.delete_patient(db, patient)
    return {"detail": "Patient record deleted successfully.", "id": patient_id}
