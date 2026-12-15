"""
Authentication API: login, current user, and user management (admin only)
"""

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from beanie import PydanticObjectId
from datetime import datetime
from typing import List
import logging

from ...core.security import (
    authenticate_user,
    create_access_token,
    get_current_user,
    hash_password,
    require_admin,
    JWT_EXPIRE_MINUTES,
)
from ...models.user import User, UserCreate, UserUpdate, UserPublic, TokenResponse, UserRole

router = APIRouter()
logger = logging.getLogger(__name__)


@router.post("/login", response_model=TokenResponse)
async def login(form: OAuth2PasswordRequestForm = Depends()):
    """Log in with username and password (form fields) and receive a JWT access token"""
    user = await authenticate_user(form.username, form.password)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    if not user.is_active:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="This account has been disabled")

    user.last_login = datetime.utcnow()
    await user.save()
    logger.info("User '%s' (%s) logged in", user.username, user.role.value)

    return TokenResponse(
        access_token=create_access_token(user),
        expires_in=JWT_EXPIRE_MINUTES * 60,
        user=UserPublic.from_user(user),
    )


@router.get("/me", response_model=UserPublic)
async def read_current_user(user: User = Depends(get_current_user)):
    """The currently logged-in user"""
    return UserPublic.from_user(user)


@router.get("/users", response_model=List[UserPublic], dependencies=[Depends(require_admin)])
async def list_users():
    """List all staff accounts (admin only)"""
    users = await User.find_all().sort("username").to_list()
    return [UserPublic.from_user(u) for u in users]


@router.post("/users", response_model=UserPublic, status_code=status.HTTP_201_CREATED,
             dependencies=[Depends(require_admin)])
async def create_user(data: UserCreate):
    """Create a staff account (admin only)"""
    if await User.find_one(User.username == data.username):
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Username already exists")

    user = User(
        username=data.username,
        full_name=data.full_name,
        hashed_password=hash_password(data.password),
        role=data.role,
    )
    await user.insert()
    logger.info("Created user '%s' with role %s", user.username, user.role.value)
    return UserPublic.from_user(user)


@router.patch("/users/{user_id}", response_model=UserPublic)
async def update_user(user_id: PydanticObjectId, data: UserUpdate, admin: User = Depends(require_admin)):
    """Change a user's name, role, password or active status (admin only)"""
    user = await User.get(user_id)
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

    # Prevent admins from locking themselves out
    if user.id == admin.id and (
        (data.role is not None and data.role != UserRole.ADMIN) or data.is_active is False
    ):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST,
                            detail="You cannot remove your own admin role or disable your own account")

    if data.full_name is not None:
        user.full_name = data.full_name
    if data.role is not None:
        user.role = data.role
    if data.is_active is not None:
        user.is_active = data.is_active
    if data.password is not None:
        user.hashed_password = hash_password(data.password)

    await user.save()
    logger.info("Admin '%s' updated user '%s'", admin.username, user.username)
    return UserPublic.from_user(user)
