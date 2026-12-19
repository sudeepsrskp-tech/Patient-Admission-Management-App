"""Database configuration and session management."""

import os
import threading
from pathlib import Path
from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, sessionmaker
from sqlalchemy.pool import NullPool
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")

DEFAULT_DB_PATH = BASE_DIR / "data" / "patients.db"
VERCEL_TMP_DB_PATH = Path("/tmp/patients.db")


def _is_serverless_env() -> bool:
    return bool(
        os.getenv("VERCEL")
        or os.getenv("VERCEL_ENV")
        or os.getenv("AWS_LAMBDA_FUNCTION_NAME")
    )


def get_database_url() -> str:
    """Resolve database URL from environment, defaulting to SQLite."""
    raw_url = (
        os.getenv("DATABASE_URL")
        or os.getenv("POSTGRES_URL")
        or os.getenv("POSTGRES_PRISMA_URL")
        or ""
    ).strip()
    if not raw_url:
        if _is_serverless_env():
            VERCEL_TMP_DB_PATH.parent.mkdir(parents=True, exist_ok=True)
            return f"sqlite:///{VERCEL_TMP_DB_PATH.as_posix()}"
        try:
            DEFAULT_DB_PATH.parent.mkdir(parents=True, exist_ok=True)
            return f"sqlite:///{DEFAULT_DB_PATH.as_posix()}"
        except OSError:
            VERCEL_TMP_DB_PATH.parent.mkdir(parents=True, exist_ok=True)
            return f"sqlite:///{VERCEL_TMP_DB_PATH.as_posix()}"

    # Some cloud platforms provide postgres:// which SQLAlchemy 2.x expects as postgresql://
    if raw_url.startswith("postgres://"):
        return raw_url.replace("postgres://", "postgresql://", 1)
    return raw_url


DATABASE_URL = get_database_url()

engine_kwargs = {}
if DATABASE_URL.startswith("sqlite"):
    engine_kwargs["connect_args"] = {"check_same_thread": False}
else:
    engine_kwargs["pool_pre_ping"] = True
    if _is_serverless_env():
        engine_kwargs["poolclass"] = NullPool

engine = create_engine(DATABASE_URL, **engine_kwargs)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

_init_lock = threading.Lock()
_init_done = False
_on_first_db_use = None


def register_db_initializer(fn) -> None:
    """Register a one-time initializer fallback for serverless adapters without lifespan."""
    global _on_first_db_use
    _on_first_db_use = fn


def mark_db_initialized() -> None:
    """Mark database initialization complete so request-level fallback does not re-run."""
    global _init_done
    _init_done = True


class Base(DeclarativeBase):
    """Base class for SQLAlchemy ORM models."""


def get_db():
    """Yield a database session per request and ensure closure."""
    global _init_done
    if not _init_done and _on_first_db_use is not None:
        with _init_lock:
            if not _init_done:
                _on_first_db_use()
                _init_done = True
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
