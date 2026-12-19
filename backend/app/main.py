"""FastAPI application entrypoint with CORS, clear validation errors, and optional SPA hosting."""

import os
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles

from .crud import seed_initial_patients
from .database import (
    Base,
    SessionLocal,
    engine,
    mark_db_initialized,
    register_db_initializer,
)
from .routes import router as api_router

FIELD_LABELS = {
    "name": "Name",
    "age": "Age",
    "gender": "Gender",
    "ward": "Ward",
    "department": "Department",
    "doctor": "Doctor",
    "admission_date": "Admission Date",
    "status": "Status",
}


def init_db(seed: bool = True) -> None:
    """Create database tables and optionally populate initial sample records."""
    Base.metadata.create_all(bind=engine)
    if seed:
        db = SessionLocal()
        try:
            seed_initial_patients(db)
        finally:
            db.close()
    mark_db_initialized()


def _init_from_env() -> None:
    should_seed = os.getenv("SKIP_INITIAL_SEED", "").lower() not in {"1", "true", "yes"}
    init_db(seed=should_seed)


register_db_initializer(_init_from_env)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    """Initialize database schema and initial data on startup."""
    _init_from_env()
    yield


app = FastAPI(
    title="Patient Admission Management API",
    description="REST API for managing hospital patient admissions, filtering, validation, and discharge workflows.",
    version="1.0.0",
    lifespan=lifespan,
)

raw_origins = os.getenv("ALLOWED_ORIGINS", "*").strip()
if raw_origins == "*" or not raw_origins:
    allowed_origins = ["*"]
else:
    allowed_origins = [origin.strip() for origin in raw_origins.split(",") if origin.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(_request: Request, exc: RequestValidationError):
    """Return clear HTTP 400 JSON errors with field-level messages for invalid input."""
    field_errors: dict[str, str] = {}
    messages: list[str] = []

    for err in exc.errors():
        err_type = err.get("type", "")
        if err_type == "json_invalid":
            return JSONResponse(
                status_code=400,
                content={
                    "detail": "Invalid JSON request body.",
                    "message": "Invalid JSON request body.",
                    "errors": {},
                },
            )

        loc = err.get("loc", ())
        field_key = str(loc[-1]) if loc else "request"
        if len(loc) >= 2 and loc[0] == "body":
            field_key = str(loc[1])

        label = FIELD_LABELS.get(field_key, field_key.replace("_", " ").title())
        raw_msg = str(err.get("msg", "Invalid value."))

        if err_type == "missing":
            clean_msg = f"{label} is required."
        elif raw_msg.startswith("Value error, "):
            clean_msg = raw_msg[len("Value error, "):]
        elif err_type == "int_parsing":
            clean_msg = f"{label} must be a whole number."
        else:
            clean_msg = raw_msg

        if field_key not in field_errors:
            field_errors[field_key] = clean_msg
        if clean_msg not in messages:
            messages.append(clean_msg)

    summary = " ".join(messages) if messages else "Invalid request data."
    return JSONResponse(
        status_code=400,
        content={
            "detail": summary,
            "message": summary,
            "errors": field_errors,
        },
    )


app.include_router(api_router)

FRONTEND_DIST = Path(__file__).resolve().parent.parent.parent / "frontend" / "dist"
FRONTEND_INDEX = FRONTEND_DIST / "index.html"

if FRONTEND_INDEX.exists():
    assets_dir = FRONTEND_DIST / "assets"
    if assets_dir.exists():
        app.mount("/assets", StaticFiles(directory=str(assets_dir)), name="frontend-assets")

    @app.get("/{full_path:path}", include_in_schema=False)
    def serve_spa(full_path: str):
        """Serve the built React SPA for non-API routes in unified deployments."""
        if full_path.startswith("api/") or full_path == "api":
            raise HTTPException(status_code=404, detail="API endpoint not found.")
        candidate = (FRONTEND_DIST / full_path).resolve()
        try:
            candidate.relative_to(FRONTEND_DIST.resolve())
        except ValueError as exc:
            raise HTTPException(status_code=404, detail="Not found.") from exc
        if full_path and candidate.is_file():
            return FileResponse(str(candidate))
        return FileResponse(str(FRONTEND_INDEX))
else:

    @app.get("/", include_in_schema=False)
    def root():
        """Helpful status payload when running the API standalone."""
        return {
            "service": "Patient Admission Management API",
            "status": "running",
            "docs": "/docs",
            "health": "/api/health",
        }
