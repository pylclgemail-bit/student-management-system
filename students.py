"""
The Student CRUD routes.

This module holds every endpoint that deals with students. Instead of
decorating functions with @app.get / @app.post (which would require importing
the FastAPI app instance here), we build an APIRouter - a small collection of
routes - and hand it to main.py, which attaches it with include_router().

Everything a route needs is imported from the module that owns it:
    database.py  -> the get_db() dependency that hands us a database session
    models.py    -> StudentRow, the SQLAlchemy table model
    schemas.py   -> Student, the Pydantic model used for request bodies
"""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from database import get_db
from models import StudentRow
from schemas import Student

# An APIRouter is a mini FastAPI app: you register routes on it exactly like you
# would on the main app, but it is not running anything by itself. main.py calls
# app.include_router(router) to publish these routes.
router = APIRouter()


# GET /students -> list every student
@router.get("/students")
def get_students(db: Session = Depends(get_db)):
    # Depends(get_db) is FastAPI's way of saying: "before running this function,
    # give me a database session". It shows up in /docs as a dependency.
    # select(...) builds a SELECT statement; .scalars().all() runs it and
    # collects every row into a Python list.
    return db.scalars(select(StudentRow)).all()


# POST /students -> create one student
@router.post("/students")
def add_student(student: Student, db: Session = Depends(get_db)):
    # Duplicate-ID protection. We check first so we can return a friendly
    # message instead of a raw database error.
    existing = db.get(StudentRow, student.id)
    if existing is not None:
        raise HTTPException(status_code=400, detail=f"Student {student.id} already exists")

    row = StudentRow(id=student.id, name=student.name)
    db.add(row)  # stage the new row
    db.commit()  # write the staged changes to the database file
    db.refresh(row)  # reload the row so it has the final database values
    return row


# GET /students/{student_id} -> fetch one student by id
@router.get("/students/{student_id}")
def get_student(student_id: int, db: Session = Depends(get_db)):
    # db.get() looks a row up by its primary key. It returns None if missing.
    row = db.get(StudentRow, student_id)
    if row is None:
        raise HTTPException(status_code=404, detail=f"Student {student_id} not found")
    return row


# PUT /students/{student_id} -> update one student's name
@router.put("/students/{student_id}")
def update_student(student_id: int, student: Student, db: Session = Depends(get_db)):
    row = db.get(StudentRow, student_id)
    if row is None:
        raise HTTPException(status_code=404, detail=f"Student {student_id} not found")

    # The path parameter is the source of truth for the id, so we only take the
    # name from the request body. (Same behaviour as the in-memory version.)
    row.name = student.name
    db.commit()
    db.refresh(row)
    return row


# DELETE /students/{student_id} -> remove one student
@router.delete("/students/{student_id}")
def delete_student(student_id: int, db: Session = Depends(get_db)):
    row = db.get(StudentRow, student_id)
    if row is None:
        raise HTTPException(status_code=404, detail=f"Student {student_id} not found")

    db.delete(row)  # stage the row for deletion
    db.commit()  # actually remove it from the database file
    return {"message": f"Student {student_id} deleted"}