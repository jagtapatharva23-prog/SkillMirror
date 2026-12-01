# models.py
# Defines the SQLAlchemy ORM model for the users table.

from datetime import datetime
from sqlalchemy import Column, Integer, String, Boolean, DateTime, Float, ForeignKey, UniqueConstraint
from database import Base


class User(Base):
    """Represents a student account in the database."""

    __tablename__ = "users"

    # Primary key, auto-incremented.
    id = Column(Integer, primary_key=True, index=True)

    # Full name of the student.
    name = Column(String, nullable=False)

    # College email — must be unique across all accounts.
    email = Column(String, unique=True, index=True, nullable=False)

    # Bcrypt hash of the student's password. Never store plain text.
    password_hash = Column(String, nullable=False)

    # Department the student belongs to.
    department = Column(String, nullable=False)

    # Current semester (1–8).
    semester = Column(Integer, nullable=False)

    # Role defaults to "student". Reserved for future admin roles.
    role = Column(String, default="student", nullable=False)

    # Whether the student ticked the consent checkbox at registration.
    consent_given = Column(Boolean, default=False, nullable=False)

    # UTC timestamp of when consent was recorded.
    consent_at = Column(DateTime, nullable=True)

    # UTC timestamp of account creation.
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)


# ---------------------------------------------------------------------------
# Skills reference table
# ---------------------------------------------------------------------------


class Skill(Base):
    """Reference table of available technical and professional skills."""

    __tablename__ = "skills"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, unique=True, nullable=False)
    category = Column(String, nullable=False)


# ---------------------------------------------------------------------------
# Careers reference table
# ---------------------------------------------------------------------------


class Career(Base):
    """Reference table of target career paths and their industry domains."""

    __tablename__ = "careers"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, unique=True, nullable=False)
    domain = Column(String, nullable=False)


# ---------------------------------------------------------------------------
# Interest areas reference table
# ---------------------------------------------------------------------------


class InterestArea(Base):
    """Reference table of broad academic and engineering interest areas."""

    __tablename__ = "interest_areas"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, unique=True, nullable=False)


# ---------------------------------------------------------------------------
# Student profile table
# ---------------------------------------------------------------------------


class StudentProfile(Base):
    """Stores the self-declared profile and study preferences for a student."""

    __tablename__ = "student_profiles"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), unique=True, nullable=False)
    cgpa = Column(Float, nullable=False)
    preferred_domain_id = Column(Integer, ForeignKey("interest_areas.id"), nullable=False)
    target_career_id = Column(Integer, ForeignKey("careers.id"), nullable=True)
    study_hours_per_week = Column(Integer, nullable=False)
    target_month = Column(String, nullable=True)
    linkedin_url = Column(String, nullable=True)
    github_url = Column(String, nullable=True)
    profile_completed = Column(Boolean, default=False, nullable=False)
    consent_given = Column(Boolean, default=False, nullable=False)
    consent_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)


# ---------------------------------------------------------------------------
# Student skills table
# ---------------------------------------------------------------------------


class StudentSkill(Base):
    """Links a student to their self-declared skills and proficiency levels."""

    __tablename__ = "student_skills"
    __table_args__ = (
        UniqueConstraint("user_id", "skill_id", name="uq_student_skills_user_skill"),
    )

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    skill_id = Column(Integer, ForeignKey("skills.id"), nullable=False)
    level = Column(String, nullable=False)
    source = Column(String, default="self-declared", nullable=False)


# ---------------------------------------------------------------------------
# Student interests table
# ---------------------------------------------------------------------------


class StudentInterest(Base):
    """Links a student to their selected interest areas."""

    __tablename__ = "student_interests"
    __table_args__ = (
        UniqueConstraint("user_id", "interest_area_id", name="uq_student_interests_user_interest"),
    )

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    interest_area_id = Column(Integer, ForeignKey("interest_areas.id"), nullable=False)


# ---------------------------------------------------------------------------
# Profile links table
# ---------------------------------------------------------------------------


class ProfileLink(Base):
    """Stores external portfolio, project, or custom links for a student."""

    __tablename__ = "profile_links"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    link_type = Column(String, nullable=False)
    url = Column(String, nullable=False)
    label = Column(String, nullable=True)

