"""
The SQLAlchemy table models for the Student Backend.

This module describes what the DATABASE looks like: the tables, their columns
and their types. It is the SQLAlchemy half of the project - the Pydantic half
(the shapes of the JSON we send and receive) lives in schemas.py.

These classes say nothing about HTTP. They only know about rows in SQLite.
"""

# Base is the declarative base class defined in database.py. Every table model
# in this file inherits from it, which is how SQLAlchemy collects them into
# Base.metadata - the list that create_all() reads to build the tables.
from database import Base

# The column types we need from SQLAlchemy:
#   Integer  - a whole number
#   String   - text
from sqlalchemy import Integer, String

# The modern SQLAlchemy 2.x way of describing a column:
#   Mapped[...]       says what Python type the value will be
#   mapped_column(...) says how to store it in the database
from sqlalchemy.orm import Mapped, mapped_column


# ---------------------------------------------------------------------------
# THE DATABASE TABLE (the SQLAlchemy model)
# ---------------------------------------------------------------------------
# "StudentRow" is the SQLAlchemy model that maps to the database table.
# It looks almost identical to the Pydantic model, but the two serve different
# jobs:
#   Student      (Pydantic)  -> JSON in / JSON out, validation, Swagger docs
#   StudentRow   (SQLAlchemy)-> rows in the students table, SQL queries
class StudentRow(Base):
    __tablename__ = "students"  # the table name in the database

    # primary_key=True makes this the unique identifier for each row.
    # A primary key is already unique, so we never need a separate unique=True.
    id: Mapped[int] = mapped_column(Integer, primary_key=True)

    # nullable=False means the column is REQUIRED - you cannot insert a student
    # with an empty/NULL name.
    name: Mapped[str] = mapped_column(String, nullable=False)