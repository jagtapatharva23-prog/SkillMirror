# main.py
# Entry point for the SkillMirror FastAPI application.

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from database import Base, engine
from models import (
    Skill,
    Career,
    InterestArea,
    StudentProfile,
    StudentSkill,
    StudentInterest,
    ProfileLink,
)
from routes import auth, profile

# ---------------------------------------------------------------------------
# Create all database tables (runs once on startup).
# ---------------------------------------------------------------------------
Base.metadata.create_all(bind=engine)

# ---------------------------------------------------------------------------
# Application setup
# ---------------------------------------------------------------------------

app = FastAPI(
    title="SkillMirror API",
    description="Backend API for the SkillMirror career and study planning platform.",
    version="1.0.0",
)

# Allow the frontend (opened from the filesystem or a local server) to reach
# the API. In production, restrict origins to your actual domain.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],   # Restrict in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------------------------------------------------------------------------
# Register routers
# ---------------------------------------------------------------------------

app.include_router(auth.router)
app.include_router(profile.router)


# ---------------------------------------------------------------------------
# Health-check endpoint
# ---------------------------------------------------------------------------

@app.get("/")
def root():
    """Simple health check — confirms the API is running."""
    return {"status": "ok", "message": "SkillMirror API is running."}
