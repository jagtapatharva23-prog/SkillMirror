# routes/auth.py
# Handles all authentication endpoints: register, login, and get current user.

import os
import re
from datetime import datetime, timedelta

import bcrypt
import jwt
from dotenv import load_dotenv
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel, EmailStr, field_validator
from sqlalchemy import exc as sqlalchemy_exc
from sqlalchemy.orm import Session

from database import get_db
from models import User

# Load environment variables from the .env file BEFORE reading any of them.
load_dotenv()

# ---------------------------------------------------------------------------
# Router setup
# ---------------------------------------------------------------------------

router = APIRouter(prefix="/api/auth", tags=["auth"])

# Bearer token extractor used for protected endpoints.
bearer_scheme = HTTPBearer()

# ---------------------------------------------------------------------------
# Configuration — read from environment variables, never hard-coded.
# ---------------------------------------------------------------------------

# JWT_SECRET must be set in .env. The app refuses to start without it.
JWT_SECRET = os.getenv("JWT_SECRET")
if not JWT_SECRET:
    raise RuntimeError(
        "JWT_SECRET is missing. Copy .env.example to .env and set it."
    )

JWT_ALGORITHM = os.getenv("JWT_ALGORITHM", "HS256")
JWT_EXPIRE_HOURS = int(os.getenv("JWT_EXPIRE_HOURS", "24"))

# ---------------------------------------------------------------------------
# Valid departments accepted at registration.
# ---------------------------------------------------------------------------

VALID_DEPARTMENTS = [
    "Computer",
    "IT",
    "Electronics and Telecommunication",
    "Mechanical",
    "Civil",
    "Chemical",
]

# ---------------------------------------------------------------------------
# Request / response schemas
# ---------------------------------------------------------------------------


class RegisterRequest(BaseModel):
    """Data the frontend sends when a student creates an account."""

    name: str
    email: EmailStr
    department: str
    semester: int
    password: str
    consent: bool

    @field_validator("name")
    @classmethod
    def name_not_empty(cls, value: str) -> str:
        """Reject blank or whitespace-only names."""
        if not value.strip():
            raise ValueError("Name must not be empty.")
        return value.strip()

    @field_validator("password")
    @classmethod
    def password_strength(cls, value: str) -> str:
        """Require 8–72 characters, at least one letter, and at least one digit."""
        if len(value) < 8:
            raise ValueError("Password must be at least 8 characters.")
        # bcrypt silently truncates passwords longer than 72 bytes, so we reject them.
        if len(value.encode("utf-8")) > 72:
            raise ValueError("Password must be at most 72 characters.")
        if not re.search(r"[A-Za-z]", value):
            raise ValueError("Password must contain at least one letter.")
        if not re.search(r"\d", value):
            raise ValueError("Password must contain at least one number.")
        return value

    @field_validator("department")
    @classmethod
    def department_valid(cls, value: str) -> str:
        """Reject departments not in the approved list."""
        if value not in VALID_DEPARTMENTS:
            raise ValueError("Please select a valid department.")
        return value

    @field_validator("semester")
    @classmethod
    def semester_range(cls, value: int) -> int:
        """Semester must be between 1 and 8."""
        if value < 1 or value > 8:
            raise ValueError("Semester must be between 1 and 8.")
        return value

    @field_validator("consent")
    @classmethod
    def consent_required(cls, value: bool) -> bool:
        """Registration requires the consent checkbox to be ticked."""
        if not value:
            raise ValueError("You must give consent to register.")
        return value


class LoginRequest(BaseModel):
    """Data the frontend sends when a student logs in."""

    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    """Returned after a successful login."""

    token: str
    name: str


class UserResponse(BaseModel):
    """Basic user details returned by the /me endpoint."""

    id: int
    name: str
    email: str
    department: str
    semester: int
    role: str

    class Config:
        from_attributes = True


# ---------------------------------------------------------------------------
# Helper functions
# ---------------------------------------------------------------------------


def hash_password(plain: str) -> str:
    """Hash a plain-text password with bcrypt and return the hash string."""
    salt = bcrypt.gensalt()
    hashed = bcrypt.hashpw(plain.encode("utf-8"), salt)
    return hashed.decode("utf-8")


def verify_password(plain: str, hashed: str) -> bool:
    """Return True if the plain password matches the stored bcrypt hash."""
    return bcrypt.checkpw(plain.encode("utf-8"), hashed.encode("utf-8"))


def create_jwt_token(user_id: int) -> str:
    """Build a signed JWT token that expires after JWT_EXPIRE_HOURS hours."""
    expiry = datetime.utcnow() + timedelta(hours=JWT_EXPIRE_HOURS)
    payload = {"sub": str(user_id), "exp": expiry}
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)


def decode_jwt_token(token: str) -> int:
    """Decode a JWT and return the user ID, or raise 401 if invalid."""
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        return int(payload["sub"])
    except jwt.ExpiredSignatureError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Session has expired. Please log in again."
        )
    except jwt.InvalidTokenError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token. Please log in again."
        )


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> User:
    """Extract the current user from the Bearer token header."""
    user_id = decode_jwt_token(credentials.credentials)
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found. Please log in again."
        )
    return user


# ---------------------------------------------------------------------------
# Endpoints
# ---------------------------------------------------------------------------


@router.post("/register", status_code=status.HTTP_201_CREATED)
def register(data: RegisterRequest, db: Session = Depends(get_db)):
    """
    Create a new student account.
    Returns a success message; does not log the student in automatically.
    """
    # Normalise the email to lowercase so Student@mitaoe.ac.in and
    # student@mitaoe.ac.in are treated as the same account.
    email = data.email.lower()

    # Tell the student clearly when their email is already registered,
    # so they know to log in instead of registering again.
    existing = db.query(User).filter(User.email == email).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="An account with that email already exists. Please log in."
        )

    # Store the bcrypt hash — never the plain password.
    new_user = User(
        name=data.name,
        email=email,
        password_hash=hash_password(data.password),
        department=data.department,
        semester=data.semester,
        role="student",
        consent_given=data.consent,
        consent_at=datetime.utcnow() if data.consent else None,
    )

    db.add(new_user)

    # Wrap commit in try/except to catch a rare race-condition duplicate insert.
    try:
        db.commit()
    except sqlalchemy_exc.IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="An account with that email already exists. Please log in."
        )

    return {"message": "Account created successfully. You can now log in."}


@router.post("/login", response_model=TokenResponse)
def login(data: LoginRequest, db: Session = Depends(get_db)):
    """
    Verify credentials and return a JWT token.
    Uses a generic error message so attackers cannot tell which field is wrong.
    """
    # Normalise the email to lowercase so login works regardless of the case
    # the student used at registration.
    email = data.email.lower()

    user = db.query(User).filter(User.email == email).first()

    # Deliberately avoid saying "email not found" or "wrong password".
    invalid_credentials_error = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Incorrect email or password. Please try again."
    )

    if not user:
        raise invalid_credentials_error

    if not verify_password(data.password, user.password_hash):
        raise invalid_credentials_error

    token = create_jwt_token(user.id)
    return TokenResponse(token=token, name=user.name)


@router.get("/me", response_model=UserResponse)
def get_me(current_user: User = Depends(get_current_user)):
    """Return basic details of the currently authenticated student."""
    return current_user
