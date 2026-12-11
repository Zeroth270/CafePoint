from datetime import datetime, timedelta
import logging
import random

from fastapi import APIRouter, Depends
from fastapi.responses import PlainTextResponse
from sqlalchemy.orm import Session

from app.config import get_settings
from app.database import get_db
from app.models import User, UserRole
from app.schemas import (
    AuthResponse,
    LoginRequest,
    OtpVerifyRequest,
    RegisterRequest,
    SendOtpRequest,
)
from app.security import create_access_token, hash_password, verify_password
from app.utils import BusinessError, UnauthorizedError

router = APIRouter(prefix="/auth", tags=["Auth"])
logger = logging.getLogger("cafepoint.auth")


@router.post("/register", response_model=AuthResponse)
def register(req: RegisterRequest, db: Session = Depends(get_db)) -> AuthResponse:
    if req.role == UserRole.ADMIN:
        raise UnauthorizedError("Admin registration is not allowed.")

    normalized_email = req.email.strip().lower()
    if db.query(User).filter(User.email == normalized_email).first():
        raise BusinessError("An account with this email already exists.")

    phone = req.phone.strip() if req.phone and req.phone.strip() else None
    if phone and db.query(User).filter(User.phone == phone).first():
        raise BusinessError("An account with this phone number already exists.")

    user = User(
        name=req.name.strip(),
        email=normalized_email,
        password=hash_password(req.password.strip()),
        role=req.role,
        phone=phone,
        verified=True,
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    token = create_access_token(normalized_email, user.role.value)
    return AuthResponse(
        token=token,
        email=normalized_email,
        phone=user.phone,
        name=user.name,
        role=user.role.value,
        isNewUser=True,
    )


@router.post("/login", response_model=AuthResponse)
def login(req: LoginRequest, db: Session = Depends(get_db)) -> AuthResponse:
    normalized_email = req.email.strip().lower()
    user = db.query(User).filter(User.email == normalized_email).first()
    if not user or not verify_password(req.password.strip(), user.password):
        raise UnauthorizedError("Invalid email or password.")

    if user.role != req.role:
        raise UnauthorizedError(
            f"Selected role ({req.role.value}) does not match your account role ({user.role.value})."
        )

    token = create_access_token(normalized_email, user.role.value)
    return AuthResponse(
        token=token,
        email=normalized_email,
        phone=user.phone,
        name=user.name,
        role=user.role.value,
        isNewUser=False,
    )


@router.post("/send-otp", response_class=PlainTextResponse)
def send_otp(req: SendOtpRequest, db: Session = Depends(get_db)) -> str:
    settings = get_settings()
    user = db.query(User).filter(User.phone == req.phone).first()
    if not user:
        user = User(phone=req.phone, role=UserRole.CUSTOMER, verified=False)
        db.add(user)

    otp = f"{random.randint(0, 9999):04d}"
    user.otp = otp
    user.otp_expiry = datetime.now() + timedelta(minutes=settings.otp_expiry_minutes)
    db.commit()

    logger.info("OTP for %s : %s", req.phone, otp)
    return f"OTP sent to {req.phone}"


@router.post("/verify-otp", response_model=AuthResponse)
def verify_otp(req: OtpVerifyRequest, db: Session = Depends(get_db)) -> AuthResponse:
    user = db.query(User).filter(User.phone == req.phone).first()
    if not user:
        raise BusinessError("User not found. Please request OTP first.")

    if not user.otp or user.otp != req.otp:
        raise BusinessError("Invalid OTP.")
    if not user.otp_expiry or datetime.now() > user.otp_expiry:
        raise BusinessError("OTP has expired. Please request a new one.")

    is_new_user = not user.verified
    user.verified = True
    user.otp = None
    user.otp_expiry = None
    db.commit()

    subject = user.email if user.email else req.phone
    token = create_access_token(subject, user.role.value)
    return AuthResponse(
        token=token,
        email=user.email,
        phone=req.phone,
        name=user.name,
        role=user.role.value,
        isNewUser=is_new_user,
    )
