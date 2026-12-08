import sqlite3

from fastapi import APIRouter, Depends, HTTPException, status

from app.database import get_connection
from app.schemas import AuthResponse, UserCreate, UserLogin, UserPublic
from app.security import create_access_token, get_current_user, hash_password, verify_password


router = APIRouter(prefix="/api/auth", tags=["authentication"])


@router.post("/register", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
def register(payload: UserCreate):
    if len(payload.full_name) < 2:
        raise HTTPException(status_code=422, detail="Имя должно содержать минимум 2 символа")
    try:
        with get_connection() as connection:
            cursor = connection.execute(
                "INSERT INTO users (email, full_name, password_hash) VALUES (?, ?, ?)",
                (payload.email, payload.full_name, hash_password(payload.password)),
            )
            user = connection.execute(
                "SELECT id, full_name, email, created_at FROM users WHERE id = ?",
                (cursor.lastrowid,),
            ).fetchone()
    except sqlite3.IntegrityError:
        raise HTTPException(status_code=409, detail="Этот адрес электронной почты уже зарегистрирован")
    user_data = dict(user)
    return AuthResponse(access_token=create_access_token(user_data["id"]), user=user_data)


@router.post("/login", response_model=AuthResponse)
def login(payload: UserLogin):
    with get_connection() as connection:
        user = connection.execute(
            "SELECT id, full_name, email, created_at, password_hash FROM users WHERE email = ?",
            (payload.email,),
        ).fetchone()
    if user is None or not verify_password(payload.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Неверная почта или пароль")
    user_data = {
        key: user[key] for key in ("id", "full_name", "email", "created_at")
    }
    return AuthResponse(access_token=create_access_token(user_data["id"]), user=user_data)


@router.get("/me", response_model=UserPublic)
def me(user=Depends(get_current_user)):
    return user
