""""
Student CRUD API backed by SQLite via SQLAlchemy.

main.py is now just the entry point. It creates the FastAPI app, makes sure the
tables exist, and attaches the routers that hold the actual endpoints.

The rest of the project is split by responsibility:

    database.py  engine, Base, SessionLocal, get_db()   - how we reach SQLite
    models.py    StudentRow                              - the students table
    schemas.py   Student                                 - the JSON shapes
    students.py  the five /students routes              - the CRUD logic

Run it with:
    python -m uvicorn main:app --reload
Then open http://127.0.0.1:8000/docs to see the interactive Swagger docs.
"""

from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import RedirectResponse
from fastapi.staticfiles import StaticFiles

from database import Base, engine

# The student routes live in their own file as an APIRouter. Importing this
# module is also what executes the StudentRow class in models.py, which is what
# registers the `students` table in Base.metadata - see the create_all() comment
# below.
from students import router as students_router

# The folder holding our HTML/CSS/JS frontend, next to this file.
FRONTEND_DIR = Path(__file__).resolve().parent / "frontend"

app = FastAPI(title="Student API", version="2.1.0")


# ---------------------------------------------------------------------------
# 1. LET THE BROWSER TALK TO THIS API
# ---------------------------------------------------------------------------
# Browsers block a page on one address from calling an API on another address.
# That protection is called CORS, and CORSMiddleware is what lifts it for the
# addresses we care about.
#
# NOTE: because we also serve the frontend from this same server (section 3),
# the page and the API share an origin, so CORS is not strictly needed for
# http://127.0.0.1:8124/frontend/. It IS needed if you ever open index.html
# straight off disk, because then the page's origin is "null".
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://127.0.0.1:8124",
        "http://localhost:8124",
        "http://127.0.0.1:8000",
        "http://localhost:8000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------------------------------------------------------------------------
# 2. ATTACH THE ROUTERS
# ---------------------------------------------------------------------------
app.include_router(students_router)


# ---------------------------------------------------------------------------
# 2. CREATE THE TABLES IF THEY DO NOT EXIST YET
# ---------------------------------------------------------------------------
Base.metadata.create_all(bind=engine)


# ---------------------------------------------------------------------------
# 3. THE ROOT ENDPOINT
# ---------------------------------------------------------------------------
# Send visitors to the actual student management website.
@app.get("/")
def home():
    return RedirectResponse(url="/frontend/")


# ---------------------------------------------------------------------------
# 4. SERVE THE FRONTEND FROM THIS SERVER
# ---------------------------------------------------------------------------
@app.get("/frontend", include_in_schema=False)
def frontend_redirect():
    return RedirectResponse(url="/frontend/")


app.mount("/frontend", StaticFiles(directory=FRONTEND_DIR, html=True), name="frontend")
