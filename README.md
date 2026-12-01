# SkillMirror

**AI-Powered Career, Skill and Personalised Study Planning Platform for MITAOE**

> All recommendations provided by this platform are for guidance only and are not a guarantee of any career outcome.

---

## Project Overview

SkillMirror helps students of MIT Academy of Engineering discover career paths, identify skill gaps, and receive personalised study plans based on their academic profile and interests.

---

## Tech Stack

| Layer       | Technology                       |
|-------------|----------------------------------|
| Frontend    | HTML, Tailwind CSS (CDN), Vanilla JS |
| Backend     | Python 3.10 – 3.12 · FastAPI     |
| Database    | SQLite · SQLAlchemy              |
| Auth        | JWT · bcrypt                     |

---

## Folder Structure

```
skillmirror/
  frontend/
    pages/        ← one HTML file per page
    js/           ← api.js + one JS file per page
    css/          ← custom styles (if needed)
  backend/
    main.py
    database.py
    models.py
    routes/
      auth.py
  .env.example
  .gitignore
  README.md
```

---

## Requirements

- **Python 3.10, 3.11 or 3.12** — newer versions (3.13+) may fail to install some pinned packages.
- **pip** — comes with Python.
- A modern browser (Chrome, Edge, or Firefox).

---

## Getting Started

### 1 — Clone the repository

```bash
git clone <repo-url>
cd skillmirror
```

### 2 — Create and activate a virtual environment

```bash
# Windows
python -m venv venv
venv\Scripts\activate

# macOS / Linux
python3 -m venv venv
source venv/bin/activate
```

### 3 — Install Python dependencies

```bash
pip install fastapi uvicorn sqlalchemy bcrypt pyjwt python-dotenv email-validator
```

### 4 — Configure environment variables

```bash
# Copy the example file and edit the values
copy .env.example .env      # Windows
cp .env.example .env        # macOS / Linux
```

Open `.env` and replace `replace-this-with-a-long-random-secret` with a long random string.

### 5 — Start the backend

```bash
cd backend
uvicorn main:app --reload --port 8000
```

The API will be available at `http://127.0.0.1:8000`.
Interactive API docs: `http://127.0.0.1:8000/docs`.

### 6 — Open the frontend

Open `frontend/pages/auth.html` directly in your browser.

In Antigravity IDE you can right-click the file and choose **Open in Browser**, or drag it into a browser window.

---

## API Endpoints

| Method | Path               | Auth required | Description                    |
|--------|--------------------|---------------|--------------------------------|
| POST   | /api/auth/register | No            | Create a new student account   |
| POST   | /api/auth/login    | No            | Log in and receive a JWT token |
| GET    | /api/auth/me       | Yes (Bearer)  | Return the current user        |

---

## Environment Variables

See `.env.example` for all variables. The key ones are:

| Variable         | Purpose                                  |
|------------------|------------------------------------------|
| `JWT_SECRET`     | Secret used to sign tokens               |
| `JWT_ALGORITHM`  | Signing algorithm (default: HS256)       |
| `JWT_EXPIRE_HOURS` | Session length in hours (default: 24) |
| `DATABASE_URL`   | SQLAlchemy connection string             |

---

## Security Notes

- Passwords are hashed with bcrypt — plain-text passwords are never stored.
- Secrets are loaded from environment variables — never hard-coded.
- Login error messages never reveal which field (email or password) was wrong.
- The `.env` file and the database file are excluded from version control via `.gitignore`.

---

## Team

Built by second-year students at MIT Academy of Engineering, Pune, as a minor project.
