"""Database CRUD operations and one-time initial sample seeding."""

from datetime import timedelta
from typing import Optional
from sqlalchemy import func
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from .models import AppMeta, Patient
from .schemas import PatientCreate, PatientSummaryStats, PatientUpdate, get_today_ist


def _escape_like(value: str) -> str:
    """Escape SQL LIKE wildcard characters so user search text matches literally."""
    return value.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")


def seed_initial_patients(db: Session) -> None:
    """Seed realistic sample patients once per database so deletions stay persisted across restarts."""
    already_seeded = db.query(AppMeta).filter(AppMeta.key == "seeded").first()
    if already_seeded is not None:
        return

    today = get_today_ist()
    sample_patients = [
        Patient(
            name="Aarav Deshmukh",
            age=54,
            gender="Male",
            ward="ICU",
            department="Cardiology",
            doctor="Dr. Aarav Sharma",
            admission_date=today - timedelta(days=2),
            status="Admitted",
        ),
        Patient(
            name="Meera Krishnan",
            age=32,
            gender="Female",
            ward="Maternity Ward",
            department="General Medicine",
            doctor="Dr. Priya Nair",
            admission_date=today - timedelta(days=1),
            status="Admitted",
        ),
        Patient(
            name="Kabir Malhotra",
            age=9,
            gender="Male",
            ward="Pediatric Ward",
            department="Pediatrics",
            doctor="Dr. Ananya Iyer",
            admission_date=today,
            status="Admitted",
        ),
        Patient(
            name="Sunita Joshi",
            age=67,
            gender="Female",
            ward="Surgical Ward",
            department="Orthopedics",
            doctor="Dr. Vikram Patel",
            admission_date=today - timedelta(days=5),
            status="Discharged",
        ),
        Patient(
            name="Rahul Menon",
            age=41,
            gender="Male",
            ward="Emergency",
            department="Neurology",
            doctor="Dr. Rohan Mehta",
            admission_date=today - timedelta(days=1),
            status="Admitted",
        ),
        Patient(
            name="Neha Kapoor",
            age=48,
            gender="Female",
            ward="General Ward",
            department="Oncology",
            doctor="Dr. Sneha Kulkarni",
            admission_date=today - timedelta(days=7),
            status="Discharged",
        ),
    ]

    db.add_all(sample_patients)
    db.add(AppMeta(key="seeded", value="true"))
    try:
        db.commit()
    except IntegrityError:
        db.rollback()


def list_patients(
    db: Session,
    ward: Optional[str] = None,
    department: Optional[str] = None,
    doctor: Optional[str] = None,
    status: Optional[str] = None,
    search: Optional[str] = None,
) -> tuple[list[Patient], PatientSummaryStats]:
    """Return filtered patients ordered by status/recency plus overall hospital census counts."""
    total_count = db.query(func.count(Patient.id)).scalar() or 0
    admitted_count = (
        db.query(func.count(Patient.id)).filter(Patient.status == "Admitted").scalar() or 0
    )
    discharged_count = (
        db.query(func.count(Patient.id)).filter(Patient.status == "Discharged").scalar() or 0
    )

    query = db.query(Patient)

    if ward and ward.strip():
        query = query.filter(Patient.ward == ward.strip())
    if department and department.strip():
        query = query.filter(Patient.department == department.strip())
    if doctor and doctor.strip():
        query = query.filter(Patient.doctor == doctor.strip())
    if status and status.strip():
        query = query.filter(Patient.status == status.strip())
    if search and search.strip():
        escaped = _escape_like(search.strip())
        query = query.filter(Patient.name.ilike(f"%{escaped}%", escape="\\"))

    patients = (
        query.order_by(Patient.status.asc(), Patient.admission_date.desc(), Patient.id.desc())
        .all()
    )

    stats = PatientSummaryStats(
        total=total_count,
        admitted=admitted_count,
        discharged=discharged_count,
        filtered=len(patients),
    )
    return patients, stats


def get_patient(db: Session, patient_id: int) -> Optional[Patient]:
    """Fetch a single patient by primary key."""
    return db.query(Patient).filter(Patient.id == patient_id).first()


def create_patient(db: Session, payload: PatientCreate) -> Patient:
    """Persist a new validated patient record."""
    patient = Patient(**payload.model_dump())
    db.add(patient)
    db.commit()
    db.refresh(patient)
    return patient


def update_patient(db: Session, patient: Patient, payload: PatientUpdate) -> Patient:
    """Update an existing patient record with validated data."""
    for field, value in payload.model_dump().items():
        setattr(patient, field, value)
    db.commit()
    db.refresh(patient)
    return patient


def discharge_patient(db: Session, patient: Patient) -> Patient:
    """Mark an existing patient as Discharged."""
    patient.status = "Discharged"
    db.commit()
    db.refresh(patient)
    return patient


def delete_patient(db: Session, patient: Patient) -> None:
    """Permanently delete a patient record."""
    db.delete(patient)
    db.commit()
