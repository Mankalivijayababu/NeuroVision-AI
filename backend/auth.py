import os
from dotenv import load_dotenv
import sqlite3
from datetime import datetime, timedelta, timezone
from pathlib import Path
from fastapi import Request
from backend.limiter import limiter

from fastapi import APIRouter, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel, EmailStr
from pwdlib import PasswordHash
from jose import jwt, JWTError


# =========================================
# CONFIGURATION
# =========================================

BASE_DIR = Path(__file__).resolve().parent
DB_PATH = BASE_DIR / "users.db"
load_dotenv(os.path.join(os.path.dirname(__file__), ".env"))
SECRET_KEY = os.getenv("SECRET_KEY")

if not SECRET_KEY:
    raise RuntimeError("SECRET_KEY is missing from backend/.env")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60

password_hash = PasswordHash.recommended()
security = HTTPBearer()

router = APIRouter(prefix="/auth", tags=["Authentication"])


# =========================================
# DATABASE
# =========================================

def get_connection():
    return sqlite3.connect(DB_PATH)


def initialize_database():

    conn = get_connection()

    conn.execute("""
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT NOT NULL UNIQUE,
            hashed_password TEXT NOT NULL,
            created_at TEXT NOT NULL
        )
    """)

    conn.commit()
    conn.close()


initialize_database()


# =========================================
# REQUEST SCHEMAS
# =========================================

class RegisterRequest(BaseModel):
    name: str
    email: EmailStr
    password: str


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


# =========================================
# JWT
# =========================================

def create_access_token(user_id: int):

    expire = datetime.now(timezone.utc) + timedelta(
        minutes=ACCESS_TOKEN_EXPIRE_MINUTES
    )

    payload = {
        "sub": str(user_id),
        "exp": expire
    }

    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security)
):

    token = credentials.credentials

    try:
        payload = jwt.decode(
            token,
            SECRET_KEY,
            algorithms=[ALGORITHM]
        )

        user_id = payload.get("sub")

        if not user_id:
            raise HTTPException(
                status_code=401,
                detail="Invalid token"
            )

    except JWTError:
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired token"
        )

    conn = get_connection()

    user = conn.execute(
        "SELECT id, name, email FROM users WHERE id = ?",
        (user_id,)
    ).fetchone()

    conn.close()

    if not user:
        raise HTTPException(
            status_code=401,
            detail="User not found"
        )

    return {
        "id": user[0],
        "name": user[1],
        "email": user[2]
    }


# =========================================
# REGISTER
# =========================================

@router.post("/register")
@limiter.limit("3/hour")
def register_user(request: Request, data: RegisterRequest):

    name = data.name.strip()
    email = data.email.lower().strip()

    if not name:
        raise HTTPException(
            status_code=400,
            detail="Name cannot be empty"
        )

    if len(data.password) < 8:
        raise HTTPException(
            status_code=400,
            detail="Password must contain at least 8 characters"
        )

    conn = get_connection()

    existing = conn.execute(
        "SELECT id FROM users WHERE email = ?",
        (email,)
    ).fetchone()

    if existing:
        conn.close()

        raise HTTPException(
            status_code=409,
            detail="Email already registered"
        )

    hashed_password = password_hash.hash(data.password)

    created_at = datetime.now(timezone.utc).isoformat()

    cursor = conn.execute(
        """
        INSERT INTO users (name, email, hashed_password, created_at)
        VALUES (?, ?, ?, ?)
        """,
        (name, email, hashed_password, created_at)
    )

    user_id = cursor.lastrowid

    conn.commit()
    conn.close()

    return {
        "message": "Registration successful",
        "user_id": user_id
    }


# =========================================
# LOGIN
# =========================================

@router.post("/login")
@limiter.limit("5/minute")
def login_user(request: Request, data: LoginRequest):

    email = data.email.lower().strip()

    conn = get_connection()

    user = conn.execute(
        """
        SELECT id, name, email, hashed_password
        FROM users
        WHERE email = ?
        """,
        (email,)
    ).fetchone()

    conn.close()

    if not user or not password_hash.verify(
        data.password,
        user[3]
    ):
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password"
        )

    token = create_access_token(user[0])

    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "id": user[0],
            "name": user[1],
            "email": user[2]
        }
    }


# =========================================
# PROFILE
# =========================================

@router.get("/me")
def get_profile(user=Depends(get_current_user)):

    return user
