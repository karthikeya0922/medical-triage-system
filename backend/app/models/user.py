"""
User accounts and roles for authentication
"""

from beanie import Document, Indexed
from pydantic import BaseModel, Field
from datetime import datetime
from typing import Optional
from enum import Enum


class UserRole(str, Enum):
    """Staff roles, from most to least privileged"""
    ADMIN = "admin"
    DOCTOR = "doctor"
    NURSE = "nurse"


class User(Document):
    """Staff user stored in MongoDB"""
    username: Indexed(str, unique=True)
    full_name: str
    hashed_password: str
    role: UserRole = UserRole.NURSE
    is_active: bool = True
    created_at: datetime = Field(default_factory=datetime.utcnow)
    last_login: Optional[datetime] = None

    class Settings:
        name = "users"


class UserCreate(BaseModel):
    """Request body for creating a user (admin only)"""
    username: str = Field(min_length=3, max_length=50, pattern=r"^[a-zA-Z0-9_.-]+$")
    full_name: str = Field(min_length=1, max_length=100)
    password: str = Field(min_length=8, max_length=72)  # bcrypt only uses the first 72 bytes
    role: UserRole = UserRole.NURSE


class UserUpdate(BaseModel):
    """Request body for updating a user (admin only)"""
    full_name: Optional[str] = Field(None, min_length=1, max_length=100)
    role: Optional[UserRole] = None
    is_active: Optional[bool] = None
    password: Optional[str] = Field(None, min_length=8, max_length=72)


class UserPublic(BaseModel):
    """User data that is safe to return to clients (no password hash)"""
    id: str
    username: str
    full_name: str
    role: UserRole
    is_active: bool
    created_at: datetime
    last_login: Optional[datetime] = None

    @classmethod
    def from_user(cls, user: User) -> "UserPublic":
        return cls(
            id=str(user.id),
            username=user.username,
            full_name=user.full_name,
            role=user.role,
            is_active=user.is_active,
            created_at=user.created_at,
            last_login=user.last_login,
        )


class TokenResponse(BaseModel):
    """Response from a successful login"""
    access_token: str
    token_type: str = "bearer"
    expires_in: int  # seconds
    user: UserPublic
