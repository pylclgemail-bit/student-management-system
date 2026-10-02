"""
Database setup for the Student Backend.

Everything needed to *connect* to SQLite lives here:

    engine      - the object that knows how to talk to the database
    Base        - the parent class every SQLAlchemy table model inherits from
    SessionLocal- a factory that creates one short-lived database "session"
    get_db()    - the FastAPI dependency that hands a session to each request

The table definitions themselves (the SQLAlchemy models) are NOT here. They
live in main.py for now and will move to models.py in a later step. They import
Base from this file.
"""

from pathlib import Path

from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

# ---------------------------------------------------------------------------
# 1. THE DATABASE ENGINE (how we connect to SQLite)
# ---------------------------------------------------------------------------
# An "engine" is the object that knows how to talk to a database.
#   "sqlite:///students.db" means: use SQLite, and store everything in a file
#   called students.db.
#   The third slash is what makes it a *file* instead of a memory database.
# check_same_thread=False lets FastAPI use the connection from its thread pool.
#
# The path is built from __file__ so it always points at the students.db sitting
# next to this file. A plain "sqlite:///./students.db" would instead be read
# relative to whatever folder the process happens to be started from, so the app
# would quietly open a brand-new empty database if it were ever launched from
# somewhere else - and every existing student would appear to have vanished.
#
# .resolve() makes the path absolute. .as_posix() turns the Windows backslashes
# into forward slashes, which is the form SQLAlchemy expects for an absolute
# SQLite path ("sqlite:///C:/folder/students.db").
DB_PATH = Path(__file__).resolve().parent / "students.db"
DATABASE_URL = "sqlite:///" + DB_PATH.as_posix()
engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})


# ---------------------------------------------------------------------------
# 2. THE DECLARATIVE BASE (the parent of every table model)
# ---------------------------------------------------------------------------
# DeclarativeBase is SQLAlchemy's base class. Every table we define inherits it.
# SQLAlchemy collects those subclasses into Base.metadata, and that metadata is
# what create_all() reads to decide which tables to build.
class Base(DeclarativeBase):
    pass


# ---------------------------------------------------------------------------
# 3. THE SESSION FACTORY
# ---------------------------------------------------------------------------
# A session "factory". We make a brand new Session for every request, so two
# simultaneous requests never share a connection.
SessionLocal = sessionmaker(bind=engine)


# ---------------------------------------------------------------------------
# 4. A HELPER TO GET A DATABASE SESSION PER REQUEST
# ---------------------------------------------------------------------------
# A "session" is a short-lived conversation with the database.
# FastAPI calls get_db() once per request, hands the session to our endpoint,
# and cleans it up automatically afterwards. That means each request gets its
# own connection - no shared state between users.
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        # Always close the session, even if the endpoint raised an error.
        db.close()