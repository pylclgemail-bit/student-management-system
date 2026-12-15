"""
Database setup for the Student Management System.

Production persistence:
- Set DATABASE_URL in the hosting provider to a managed PostgreSQL connection
  string (for example, Neon). This keeps student records outside Render's
  temporary application filesystem.
- If DATABASE_URL is not set, use a local SQLite file for development only.
"""

import os
from pathlib import Path

from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

# A managed database URL is required for persistent production storage.
DATABASE_URL = os.getenv("DATABASE_URL", "").strip()

if DATABASE_URL:
    # Support provider URLs that use the older postgres:// scheme.
    if DATABASE_URL.startswith("postgres://"):
        DATABASE_URL = DATABASE_URL.replace("postgres://", "postgresql+psycopg://", 1)
    elif DATABASE_URL.startswith("postgresql://"):
        DATABASE_URL = DATABASE_URL.replace("postgresql://", "postgresql+psycopg://", 1)

    engine = create_engine(DATABASE_URL, pool_pre_ping=True)
else:
    # Local development fallback only. Render's filesystem is ephemeral, so
    # this fallback is NOT persistent across restarts or redeployments.
    DB_PATH = Path(__file__).resolve().parent / "students.db"
    DATABASE_URL = "sqlite:///" + DB_PATH.as_posix()
    engine = create_engine(
        DATABASE_URL,
        connect_args={"check_same_thread": False},
        pool_pre_ping=True,
    )


class Base(DeclarativeBase):
    pass


SessionLocal = sessionmaker(bind=engine)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
