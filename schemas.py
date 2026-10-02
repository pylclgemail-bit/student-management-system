"""
The Pydantic schemas for the Student Backend.

This module describes the shape of the JSON that travels over HTTP: what a
request body must contain, and what a response will look like. It is the
Pydantic half of the project - the SQLAlchemy half (the tables in the database)
lives in models.py.

FastAPI uses these classes to:
  1. validate incoming JSON before your endpoint code ever runs
  2. build the interactive documentation at /docs
"""

from pydantic import BaseModel


# ---------------------------------------------------------------------------
# 1. THE PYDANTIC MODEL (the "shape" of the data we send and receive)
# ---------------------------------------------------------------------------
# Pydantic models describe the JSON that travels over HTTP. FastAPI uses this
# class to validate incoming request bodies and to build the /docs page.
class Student(BaseModel):
    id: int
    name: str