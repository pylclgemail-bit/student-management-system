# Student Management System

A full-stack Student Management System built with **FastAPI**, **SQLAlchemy**, **Neon PostgreSQL**, and a responsive HTML/CSS/JavaScript frontend.

<p align="center">
  <a href="https://student-management-system-ximb.onrender.com">
    <img src="https://img.shields.io/badge/Live_Demo-Open_Student_Management_System-2ea44f?style=for-the-badge" alt="Open Live Demo">
  </a>
</p>

## Live Demo

**[Open the Student Management System](https://student-management-system-ximb.onrender.com)**

The link opens the actual website (the server redirects the root URL to the frontend).

## Features

- Add student records
- View student records
- Edit student details
- Delete student records
- REST API built with FastAPI
- Persistent PostgreSQL database in production
- SQLite fallback for local development
- Frontend served by the FastAPI application

## Tech Stack

| Layer | Technology |
|---|---|
| Backend | Python, FastAPI |
| ORM | SQLAlchemy |
| Production database | Neon PostgreSQL |
| Local development database | SQLite |
| Frontend | HTML, CSS, JavaScript |
| Hosting | Render |

## Database and Deployment

In production, the application reads its database connection from the `DATABASE_URL` environment variable.

- The deployed Render service uses a Neon PostgreSQL connection.
- Keep the connection string private. Do not commit it to GitHub.
- For local development, if `DATABASE_URL` is not set, the app uses a local SQLite database file.
- Render's temporary application filesystem should not be used for production student-record storage.

## Run Locally

1. Clone this repository:

   ```bash
   git clone https://github.com/pylclgemail-bit/student-management-system.git
   cd student-management-system
   ```

2. Create and activate a virtual environment, then install dependencies:

   ```bash
   python -m venv .venv
   # Windows:
   .venv\Scripts\activate
   # macOS/Linux:
   source .venv/bin/activate

   pip install -r requirements.txt
   ```

3. Start the application:

   ```bash
   uvicorn main:app --reload
   ```

4. Open the website at http://127.0.0.1:8000 or the API documentation at http://127.0.0.1:8000/docs.

For local use, the app defaults to SQLite. To use PostgreSQL locally, set `DATABASE_URL` to your own database connection string in your environment; never put credentials in source code.

## Repository

[View the source code on GitHub](https://github.com/pylclgemail-bit/student-management-system)
