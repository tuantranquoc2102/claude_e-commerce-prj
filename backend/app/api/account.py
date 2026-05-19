import os
import re
import secrets
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.config import settings
from app.core.security import hash_password, verify_password
from app.db.session import get_db
from app.models.address import Address
from app.models.bank_account import BankAccount
from app.models.user import User
from app.models.verification_token import VerificationToken
from app.schemas.address import AddressCreate, AddressOut, AddressUpdate
from app.schemas.bank_account import BankAccountCreate, BankAccountOut, BankAccountUpdate
from app.schemas.user import (
    AccountDeleteIn,
    PasswordChange,
    PreferencesUpdate,
    ProfileUpdate,
    SendOTPOut,
    SendPhoneOTPIn,
    UserOut,
    VerifyEmailIn,
    VerifyPhoneIn,
)
from app.services.email import send_email, verification_email_html

router = APIRouter(prefix="/account", tags=["account"])


@router.get("/me", response_model=UserOut)
def get_me(user: User = Depends(get_current_user)):
    return user


@router.put("/me", response_model=UserOut)
def update_me(
    data: ProfileUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    for k, v in data.model_dump(exclude_unset=True).items():
        setattr(user, k, v)
    db.commit()
    db.refresh(user)
    return user


@router.put("/preferences", response_model=UserOut)
def update_preferences(
    data: PreferencesUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    for k, v in data.model_dump(exclude_unset=True).items():
        setattr(user, k, v)
    db.commit()
    db.refresh(user)
    return user


@router.put("/password")
def change_password(
    data: PasswordChange,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    if not verify_password(data.current_password, user.hashed_password):
        raise HTTPException(status_code=400, detail="Current password is incorrect")
    if data.current_password == data.new_password:
        raise HTTPException(status_code=400, detail="New password must differ from current")
    user.hashed_password = hash_password(data.new_password)
    db.commit()
    return {"ok": True}


@router.delete("/", status_code=status.HTTP_204_NO_CONTENT)
def deactivate_account(
    data: AccountDeleteIn,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    if user.is_admin:
        raise HTTPException(status_code=400, detail="Admin accounts cannot be self-deactivated")
    if not verify_password(data.current_password, user.hashed_password):
        raise HTTPException(status_code=400, detail="Password is incorrect")
    user.is_active = False
    db.commit()
    return None


@router.get("/export")
def export_data(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return {
        "user": UserOut.model_validate(user).model_dump(mode="json"),
        "addresses": [
            AddressOut.model_validate(a).model_dump(mode="json") for a in user.addresses
        ],
        "bank_accounts": [
            BankAccountOut.model_validate(b).model_dump(mode="json") for b in user.bank_accounts
        ],
        "orders": [
            {
                "id": o.id,
                "status": o.status.value,
                "total": float(o.total),
                "payment_method": o.payment_method,
                "created_at": o.created_at.isoformat(),
                "items": [
                    {
                        "product_name": i.product_name,
                        "quantity": i.quantity,
                        "unit_price": float(i.unit_price),
                    }
                    for i in o.items
                ],
            }
            for o in user.orders
        ],
    }


@router.get("/addresses", response_model=list[AddressOut])
def list_addresses(user: User = Depends(get_current_user)):
    return user.addresses


def _clear_default(db: Session, user_id: int, field: str, exclude_id: int | None = None):
    q = db.query(Address).filter(Address.user_id == user_id, getattr(Address, field).is_(True))
    if exclude_id is not None:
        q = q.filter(Address.id != exclude_id)
    for row in q.all():
        setattr(row, field, False)


@router.post("/addresses", response_model=AddressOut)
def create_address(
    data: AddressCreate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    if data.is_default_shipping:
        _clear_default(db, user.id, "is_default_shipping")
    if data.is_default_billing:
        _clear_default(db, user.id, "is_default_billing")
    if not user.addresses:
        data.is_default_shipping = True
        data.is_default_billing = True
    addr = Address(user_id=user.id, **data.model_dump())
    db.add(addr)
    db.commit()
    db.refresh(addr)
    return addr


@router.put("/addresses/{addr_id}", response_model=AddressOut)
def update_address(
    addr_id: int,
    data: AddressUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    addr = db.get(Address, addr_id)
    if not addr or addr.user_id != user.id:
        raise HTTPException(status_code=404, detail="Address not found")
    payload = data.model_dump(exclude_unset=True)
    if payload.get("is_default_shipping"):
        _clear_default(db, user.id, "is_default_shipping", exclude_id=addr.id)
    if payload.get("is_default_billing"):
        _clear_default(db, user.id, "is_default_billing", exclude_id=addr.id)
    for k, v in payload.items():
        setattr(addr, k, v)
    db.commit()
    db.refresh(addr)
    return addr


@router.delete("/addresses/{addr_id}")
def delete_address(
    addr_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    addr = db.get(Address, addr_id)
    if not addr or addr.user_id != user.id:
        raise HTTPException(status_code=404, detail="Address not found")
    was_default_ship = addr.is_default_shipping
    was_default_bill = addr.is_default_billing
    db.delete(addr)
    db.flush()
    if was_default_ship or was_default_bill:
        next_addr = (
            db.query(Address).filter(Address.user_id == user.id).order_by(Address.id).first()
        )
        if next_addr:
            if was_default_ship:
                next_addr.is_default_shipping = True
            if was_default_bill:
                next_addr.is_default_billing = True
    db.commit()
    return {"ok": True}


@router.get("/bank-accounts", response_model=list[BankAccountOut])
def list_bank_accounts(user: User = Depends(get_current_user)):
    return user.bank_accounts


def _clear_bank_default(db: Session, user_id: int, exclude_id: int | None = None):
    q = db.query(BankAccount).filter(
        BankAccount.user_id == user_id, BankAccount.is_default.is_(True)
    )
    if exclude_id is not None:
        q = q.filter(BankAccount.id != exclude_id)
    for row in q.all():
        row.is_default = False


@router.post("/bank-accounts", response_model=BankAccountOut)
def create_bank_account(
    data: BankAccountCreate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    if data.is_default:
        _clear_bank_default(db, user.id)
    if not user.bank_accounts:
        data.is_default = True
    ba = BankAccount(user_id=user.id, **data.model_dump())
    db.add(ba)
    db.commit()
    db.refresh(ba)
    return ba


@router.put("/bank-accounts/{ba_id}", response_model=BankAccountOut)
def update_bank_account(
    ba_id: int,
    data: BankAccountUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    ba = db.get(BankAccount, ba_id)
    if not ba or ba.user_id != user.id:
        raise HTTPException(status_code=404, detail="Bank account not found")
    payload = data.model_dump(exclude_unset=True)
    if payload.get("is_default"):
        _clear_bank_default(db, user.id, exclude_id=ba.id)
    for k, v in payload.items():
        setattr(ba, k, v)
    db.commit()
    db.refresh(ba)
    return ba


@router.delete("/bank-accounts/{ba_id}")
def delete_bank_account(
    ba_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    ba = db.get(BankAccount, ba_id)
    if not ba or ba.user_id != user.id:
        raise HTTPException(status_code=404, detail="Bank account not found")
    was_default = ba.is_default
    db.delete(ba)
    db.flush()
    if was_default:
        next_ba = (
            db.query(BankAccount)
            .filter(BankAccount.user_id == user.id)
            .order_by(BankAccount.id)
            .first()
        )
        if next_ba:
            next_ba.is_default = True
    db.commit()
    return {"ok": True}


AVATAR_DIR = "/app/static/images/avatars"
AVATAR_EXTS = {".jpg", ".jpeg", ".png", ".gif", ".webp"}
MAX_AVATAR_SIZE = 5 * 1024 * 1024  # 5MB
_safe_name = re.compile(r"[^A-Za-z0-9._-]+")


@router.post("/avatar", response_model=UserOut)
async def upload_avatar(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    ext = os.path.splitext(file.filename or "")[1].lower()
    if ext not in AVATAR_EXTS:
        raise HTTPException(status_code=400, detail=f"Image type {ext or '(none)'} not allowed")
    os.makedirs(AVATAR_DIR, exist_ok=True)
    final_name = f"u{user.id}_{secrets.token_hex(6)}{ext}"
    dest = os.path.join(AVATAR_DIR, final_name)
    size = 0
    with open(dest, "wb") as out:
        while True:
            chunk = await file.read(1024 * 1024)
            if not chunk:
                break
            size += len(chunk)
            if size > MAX_AVATAR_SIZE:
                out.close()
                os.remove(dest)
                raise HTTPException(status_code=413, detail="Image too large (max 5MB)")
            out.write(chunk)
    user.avatar_url = f"/static/images/avatars/{final_name}"
    db.commit()
    db.refresh(user)
    return user


@router.delete("/avatar", response_model=UserOut)
def remove_avatar(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    user.avatar_url = ""
    db.commit()
    db.refresh(user)
    return user


def _now_utc() -> datetime:
    return datetime.now(timezone.utc)


def _invalidate_tokens(db: Session, user_id: int, kind: str) -> None:
    tokens = (
        db.query(VerificationToken)
        .filter(
            VerificationToken.user_id == user_id,
            VerificationToken.kind == kind,
            VerificationToken.consumed_at.is_(None),
        )
        .all()
    )
    for t in tokens:
        t.consumed_at = _now_utc()


@router.post("/email/send", response_model=SendOTPOut)
def send_email_verification(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    if user.email_verified_at is not None:
        raise HTTPException(status_code=400, detail="Email already verified")
    _invalidate_tokens(db, user.id, "email")
    code = secrets.token_urlsafe(32)
    expires = _now_utc() + timedelta(hours=settings.EMAIL_TOKEN_TTL_HOURS)
    db.add(
        VerificationToken(
            user_id=user.id, kind="email", code=code,
            target=user.email, expires_at=expires,
        )
    )
    db.commit()
    verify_url = f"{settings.FRONTEND_URL}/verify-email?token={code}"
    send_email(
        user.email,
        "Confirm your Ocean Store email",
        verification_email_html(user.full_name, verify_url),
    )
    print(f"[email] verification link for {user.email}: {verify_url}")
    return SendOTPOut(sent=True, expires_at=expires)


@router.post("/email/verify", response_model=UserOut)
def verify_email(
    data: VerifyEmailIn,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    token = (
        db.query(VerificationToken)
        .filter(
            VerificationToken.user_id == user.id,
            VerificationToken.kind == "email",
            VerificationToken.code == data.token,
            VerificationToken.consumed_at.is_(None),
        )
        .first()
    )
    if not token:
        raise HTTPException(status_code=400, detail="Invalid verification token")
    if token.expires_at < _now_utc():
        raise HTTPException(status_code=400, detail="Verification token expired")
    token.consumed_at = _now_utc()
    user.email_verified_at = _now_utc()
    db.commit()
    db.refresh(user)
    return user


@router.post("/phone/send", response_model=SendOTPOut)
def send_phone_otp(
    data: SendPhoneOTPIn,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    if user.phone != data.phone:
        user.phone = data.phone
        user.phone_verified_at = None
    _invalidate_tokens(db, user.id, "phone")
    code = "".join(secrets.choice("0123456789") for _ in range(6))
    expires = _now_utc() + timedelta(minutes=settings.OTP_TTL_MINUTES)
    db.add(
        VerificationToken(
            user_id=user.id, kind="phone", code=code,
            target=data.phone, expires_at=expires,
        )
    )
    db.commit()
    print(f"[sms] OTP for {data.phone} (user {user.id}): {code}  ttl={settings.OTP_TTL_MINUTES}m")
    return SendOTPOut(
        sent=True,
        debug_code=code if settings.DEBUG_OTP else None,
        expires_at=expires,
    )


@router.post("/phone/verify", response_model=UserOut)
def verify_phone(
    data: VerifyPhoneIn,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    token = (
        db.query(VerificationToken)
        .filter(
            VerificationToken.user_id == user.id,
            VerificationToken.kind == "phone",
            VerificationToken.code == data.code,
            VerificationToken.consumed_at.is_(None),
        )
        .order_by(VerificationToken.id.desc())
        .first()
    )
    if not token:
        raise HTTPException(status_code=400, detail="Invalid OTP code")
    if token.expires_at < _now_utc():
        raise HTTPException(status_code=400, detail="OTP code expired")
    token.consumed_at = _now_utc()
    user.phone_verified_at = _now_utc()
    if token.target:
        user.phone = token.target
    db.commit()
    db.refresh(user)
    return user
