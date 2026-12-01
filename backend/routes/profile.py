# routes/profile.py
# Handles all profile endpoints: options, status, get, update, and delete.

import re
import urllib.parse
from datetime import datetime
from typing import Any, List, Optional

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, field_validator
from sqlalchemy.orm import Session

from database import get_db
from models import (
    Career,
    InterestArea,
    ProfileLink,
    Skill,
    StudentInterest,
    StudentProfile,
    StudentSkill,
    User,
)
from routes.auth import get_current_user

# ---------------------------------------------------------------------------
# Router setup
# ---------------------------------------------------------------------------

router = APIRouter(prefix="/api/profile", tags=["profile"])

# Allowed proficiency levels for skills.
VALID_SKILL_LEVELS = {"Beginner", "Intermediate", "Advanced"}


# ---------------------------------------------------------------------------
# Link validation helper
# ---------------------------------------------------------------------------


def validate_generic_url(value: Optional[str]) -> Optional[str]:
    """Validate format, scheme, host, and character limits for a URL string."""
    if value is None:
        return None
    trimmed = value.strip()
    if not trimmed:
        return None
    if len(trimmed) > 300:
        raise ValueError("Link URL must be 300 characters or less.")
    if any(char.isspace() for char in trimmed):
        raise ValueError("Link URL must not contain spaces.")
    parsed = urllib.parse.urlparse(trimmed)
    if parsed.scheme.lower() not in ("http", "https"):
        raise ValueError("Link URL must start with http:// or https://.")
    hostname = (parsed.hostname or "").lower()
    if not hostname:
        raise ValueError("Link URL must include a valid host name.")
    return trimmed


# ---------------------------------------------------------------------------
# Request schemas with Pydantic validators
# ---------------------------------------------------------------------------


class SkillInput(BaseModel):
    """Input representation of a skill selection and proficiency level."""

    skill_id: int
    level: str

    @field_validator("level")
    @classmethod
    def validate_level(cls, value: str) -> str:
        """Reject skill levels not in the approved list."""
        trimmed = value.strip()
        if trimmed not in VALID_SKILL_LEVELS:
            raise ValueError("Skill level must be Beginner, Intermediate, or Advanced.")
        return trimmed


class LinkInput(BaseModel):
    """Input representation of a project or portfolio link."""

    url: str
    label: Optional[str] = None

    @field_validator("url")
    @classmethod
    def validate_item_url(cls, value: str) -> str:
        """Reject empty or invalid link URLs."""
        if not value or not value.strip():
            raise ValueError("Link URL must not be empty.")
        validated = validate_generic_url(value)
        if not validated:
            raise ValueError("Link URL must not be empty.")
        return validated

    @field_validator("label")
    @classmethod
    def validate_item_label(cls, value: Optional[str]) -> Optional[str]:
        """Trim label and enforce 40-character maximum."""
        if value is None:
            return None
        trimmed = value.strip()
        if not trimmed:
            return None
        if len(trimmed) > 40:
            raise ValueError("Link label must be 40 characters or less.")
        return trimmed


class ProfileSaveRequest(BaseModel):
    """Payload for creating or replacing a student profile."""

    cgpa: float
    preferred_domain_id: int
    target_career_id: Optional[int] = None
    interest_ids: List[int]
    skills: List[SkillInput] = []
    study_hours_per_week: int
    target_month: Optional[str] = None
    linkedin_url: Optional[str] = None
    github_url: Optional[str] = None
    project_links: List[LinkInput] = []
    other_links: List[LinkInput] = []
    consent: bool

    @field_validator("cgpa")
    @classmethod
    def validate_cgpa(cls, value: float) -> float:
        """Require CGPA to be a valid number between 0 and 10."""
        if value < 0.0 or value > 10.0:
            raise ValueError("CGPA must be between 0 and 10.")
        return round(value, 2)

    @field_validator("target_career_id", mode="before")
    @classmethod
    def parse_target_career_id(cls, value: Any) -> Optional[int]:
        """Convert empty string or zero from form dropdowns to None."""
        if value is None or value == "" or value == 0:
            return None
        return value

    @field_validator("study_hours_per_week")
    @classmethod
    def validate_study_hours(cls, value: int) -> int:
        """Require study hours per week to be between 1 and 60."""
        if value < 1 or value > 60:
            raise ValueError("Study hours per week must be between 1 and 60.")
        return value

    @field_validator("target_month")
    @classmethod
    def validate_target_month(cls, value: Optional[str]) -> Optional[str]:
        """Enforce YYYY-MM format if a target month is provided."""
        if value is None:
            return None
        trimmed = value.strip()
        if not trimmed:
            return None
        if not re.match(r"^\d{4}-(0[1-9]|1[0-2])$", trimmed):
            raise ValueError("Target month must be in YYYY-MM format.")
        return trimmed

    @field_validator("interest_ids")
    @classmethod
    def validate_interest_ids(cls, value: List[int]) -> List[int]:
        """Require between 1 and 5 unique interest area IDs."""
        if len(value) < 1 or len(value) > 5:
            raise ValueError("Please select between 1 and 5 interest areas.")
        if len(value) != len(set(value)):
            raise ValueError("Interest areas must not contain duplicates.")
        return value

    @field_validator("skills")
    @classmethod
    def validate_skills(cls, value: List[SkillInput]) -> List[SkillInput]:
        """Allow at most 10 skills without duplicate skill IDs."""
        if len(value) > 10:
            raise ValueError("You can select at most 10 skills.")
        skill_ids = [s.skill_id for s in value]
        if len(skill_ids) != len(set(skill_ids)):
            raise ValueError("Skills list must not contain duplicate skills.")
        return value

    @field_validator("linkedin_url")
    @classmethod
    def validate_linkedin(cls, value: Optional[str]) -> Optional[str]:
        """Ensure LinkedIn URL is valid and belongs to linkedin.com."""
        cleaned = validate_generic_url(value)
        if not cleaned:
            return None
        parsed = urllib.parse.urlparse(cleaned)
        hostname = (parsed.hostname or "").lower()
        if hostname != "linkedin.com" and not hostname.endswith(".linkedin.com"):
            raise ValueError("LinkedIn URL must belong to linkedin.com.")
        return cleaned

    @field_validator("github_url")
    @classmethod
    def validate_github(cls, value: Optional[str]) -> Optional[str]:
        """Ensure GitHub URL is valid and belongs to github.com."""
        cleaned = validate_generic_url(value)
        if not cleaned:
            return None
        parsed = urllib.parse.urlparse(cleaned)
        hostname = (parsed.hostname or "").lower()
        if hostname != "github.com" and not hostname.endswith(".github.com"):
            raise ValueError("GitHub URL must belong to github.com.")
        return cleaned

    @field_validator("project_links")
    @classmethod
    def validate_project_links(cls, value: List[LinkInput]) -> List[LinkInput]:
        """Allow at most 3 project links."""
        if len(value) > 3:
            raise ValueError("At most 3 project links are allowed.")
        return value

    @field_validator("other_links")
    @classmethod
    def validate_other_links(cls, value: List[LinkInput]) -> List[LinkInput]:
        """Allow at most 3 other links."""
        if len(value) > 3:
            raise ValueError("At most 3 other links are allowed.")
        return value

    @field_validator("consent")
    @classmethod
    def validate_consent(cls, value: bool) -> bool:
        """Reject submission if consent checkbox is not checked."""
        if not value:
            raise ValueError("Please tick the consent box to continue.")
        return value


# ---------------------------------------------------------------------------
# Endpoints
# ---------------------------------------------------------------------------


@router.get("/options")
def get_profile_options(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Return dropdown options: skills, careers, interest areas, and skill levels."""
    skills = db.query(Skill).order_by(Skill.id).all()
    careers = db.query(Career).order_by(Career.id).all()
    interest_areas = db.query(InterestArea).order_by(InterestArea.id).all()

    return {
        "skills": [
            {"id": s.id, "name": s.name, "category": s.category}
            for s in skills
        ],
        "careers": [
            {"id": c.id, "title": c.title}
            for c in careers
        ],
        "interest_areas": [
            {"id": ia.id, "name": ia.name}
            for ia in interest_areas
        ],
        "skill_levels": ["Beginner", "Intermediate", "Advanced"],
    }


@router.get("/status")
def get_profile_status(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Return whether the authenticated student has completed their profile."""
    profile = (
        db.query(StudentProfile)
        .filter(StudentProfile.user_id == current_user.id)
        .first()
    )
    if not profile:
        return {"profile_completed": False}
    return {"profile_completed": bool(profile.profile_completed)}


@router.get("")
@router.get("/", include_in_schema=False)
def get_profile(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Retrieve the full profile details of the authenticated student."""
    profile = (
        db.query(StudentProfile)
        .filter(StudentProfile.user_id == current_user.id)
        .first()
    )

    if not profile:
        return {"profile_completed": False, "profile": None}

    # Retrieve preferred domain
    preferred_domain_data = None
    if profile.preferred_domain_id:
        domain = (
            db.query(InterestArea)
            .filter(InterestArea.id == profile.preferred_domain_id)
            .first()
        )
        if domain:
            preferred_domain_data = {"id": domain.id, "name": domain.name}

    # Retrieve target career if specified
    target_career_data = None
    if profile.target_career_id:
        career = (
            db.query(Career)
            .filter(Career.id == profile.target_career_id)
            .first()
        )
        if career:
            target_career_data = {"id": career.id, "title": career.title}

    # Retrieve interest areas
    interests = (
        db.query(InterestArea.id, InterestArea.name)
        .join(StudentInterest, StudentInterest.interest_area_id == InterestArea.id)
        .filter(StudentInterest.user_id == current_user.id)
        .order_by(InterestArea.id)
        .all()
    )
    interests_data = [{"id": r[0], "name": r[1]} for r in interests]

    # Retrieve self-declared skills
    skills = (
        db.query(Skill.id, Skill.name, StudentSkill.level, StudentSkill.source)
        .join(StudentSkill, StudentSkill.skill_id == Skill.id)
        .filter(StudentSkill.user_id == current_user.id)
        .order_by(Skill.id)
        .all()
    )
    skills_data = [
        {"skill_id": r[0], "name": r[1], "level": r[2], "source": r[3]}
        for r in skills
    ]

    # Retrieve external links
    links = (
        db.query(ProfileLink)
        .filter(ProfileLink.user_id == current_user.id)
        .order_by(ProfileLink.id)
        .all()
    )
    project_links = [
        {"url": l.url, "label": l.label}
        for l in links if l.link_type == "project"
    ]
    other_links = [
        {"url": l.url, "label": l.label}
        for l in links if l.link_type == "other"
    ]

    profile_data = {
        "cgpa": profile.cgpa,
        "preferred_domain": preferred_domain_data,
        "target_career": target_career_data,
        "interests": interests_data,
        "skills": skills_data,
        "study_hours_per_week": profile.study_hours_per_week,
        "target_month": profile.target_month,
        "linkedin_url": profile.linkedin_url,
        "github_url": profile.github_url,
        "project_links": project_links,
        "other_links": other_links,
        "consent_given": profile.consent_given,
        "consent_at": profile.consent_at,
        "updated_at": profile.updated_at,
    }

    return {
        "profile_completed": profile.profile_completed,
        "profile": profile_data,
    }


@router.put("")
@router.put("/", include_in_schema=False)
def update_profile(
    data: ProfileSaveRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Create or completely replace the authenticated student's profile."""
    # 1. Verify consent is granted
    if not data.consent:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please tick the consent box to continue.",
        )

    # 2. Verify preferred domain exists
    pref_domain = (
        db.query(InterestArea)
        .filter(InterestArea.id == data.preferred_domain_id)
        .first()
    )
    if not pref_domain:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Selected preferred domain does not exist.",
        )

    # 3. Verify target career exists if given
    if data.target_career_id is not None:
        career = db.query(Career).filter(Career.id == data.target_career_id).first()
        if not career:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Selected target career does not exist.",
            )

    # 4. Verify all interest IDs exist
    existing_interests = (
        db.query(InterestArea.id)
        .filter(InterestArea.id.in_(data.interest_ids))
        .all()
    )
    existing_interest_ids = {r[0] for r in existing_interests}
    for i_id in data.interest_ids:
        if i_id not in existing_interest_ids:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="One or more selected interest areas do not exist.",
            )

    # 5. Verify all skill IDs exist
    if data.skills:
        skill_ids = [s.skill_id for s in data.skills]
        existing_skills = (
            db.query(Skill.id)
            .filter(Skill.id.in_(skill_ids))
            .all()
        )
        existing_skill_ids = {r[0] for r in existing_skills}
        for s_id in skill_ids:
            if s_id not in existing_skill_ids:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="One or more selected skills do not exist.",
                )

    # 6. Save or update profile in a single atomic transaction
    try:
        now = datetime.utcnow()
        profile = (
            db.query(StudentProfile)
            .filter(StudentProfile.user_id == current_user.id)
            .first()
        )

        if profile is None:
            # First creation: record consent_at timestamp
            profile = StudentProfile(
                user_id=current_user.id,
                cgpa=data.cgpa,
                preferred_domain_id=data.preferred_domain_id,
                target_career_id=data.target_career_id,
                study_hours_per_week=data.study_hours_per_week,
                target_month=data.target_month,
                linkedin_url=data.linkedin_url,
                github_url=data.github_url,
                profile_completed=True,
                consent_given=True,
                consent_at=now,
                created_at=now,
                updated_at=now,
            )
            db.add(profile)
        else:
            # Edit: preserve original consent_at timestamp
            profile.cgpa = data.cgpa
            profile.preferred_domain_id = data.preferred_domain_id
            profile.target_career_id = data.target_career_id
            profile.study_hours_per_week = data.study_hours_per_week
            profile.target_month = data.target_month
            profile.linkedin_url = data.linkedin_url
            profile.github_url = data.github_url
            profile.profile_completed = True
            profile.consent_given = True
            profile.updated_at = now

        # Replace interest associations
        db.query(StudentInterest).filter(StudentInterest.user_id == current_user.id).delete()
        for interest_id in data.interest_ids:
            db.add(
                StudentInterest(
                    user_id=current_user.id,
                    interest_area_id=interest_id,
                )
            )

        # Replace skill associations
        db.query(StudentSkill).filter(StudentSkill.user_id == current_user.id).delete()
        for s in data.skills:
            db.add(
                StudentSkill(
                    user_id=current_user.id,
                    skill_id=s.skill_id,
                    level=s.level,
                    source="self-declared",
                )
            )

        # Replace links
        db.query(ProfileLink).filter(ProfileLink.user_id == current_user.id).delete()
        for p in data.project_links:
            db.add(
                ProfileLink(
                    user_id=current_user.id,
                    link_type="project",
                    url=p.url,
                    label=p.label,
                )
            )
        for o in data.other_links:
            db.add(
                ProfileLink(
                    user_id=current_user.id,
                    link_type="other",
                    url=o.url,
                    label=o.label,
                )
            )

        db.commit()
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to save profile. Please try again.",
        )

    return {"message": "Profile saved successfully."}


@router.delete("")
@router.delete("/", include_in_schema=False)
def delete_profile(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Delete all profile records for the authenticated student."""
    try:
        db.query(ProfileLink).filter(ProfileLink.user_id == current_user.id).delete()
        db.query(StudentInterest).filter(StudentInterest.user_id == current_user.id).delete()
        db.query(StudentSkill).filter(StudentSkill.user_id == current_user.id).delete()
        db.query(StudentProfile).filter(StudentProfile.user_id == current_user.id).delete()
        db.commit()
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to delete profile data. Please try again.",
        )

    return {"message": "Profile deleted successfully."}
