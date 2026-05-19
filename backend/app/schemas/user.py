from datetime import datetime
from pydantic import BaseModel, ConfigDict, Field


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    email: str
    full_name: str
    is_admin: bool
    is_active: bool
    phone: str = ""
    avatar_url: str = ""
    bio: str = ""
    locale: str = "en"
    accept_marketing: bool = False
    accept_order_emails: bool = True
    email_verified_at: datetime | None = None
    phone_verified_at: datetime | None = None
    created_at: datetime


class ProfileUpdate(BaseModel):
    full_name: str | None = Field(default=None, min_length=1, max_length=255)
    phone: str | None = Field(default=None, max_length=40)
    avatar_url: str | None = Field(default=None, max_length=500)
    bio: str | None = None


class PreferencesUpdate(BaseModel):
    locale: str | None = Field(default=None, max_length=10)
    accept_marketing: bool | None = None
    accept_order_emails: bool | None = None


class PasswordChange(BaseModel):
    current_password: str = Field(min_length=1, max_length=128)
    new_password: str = Field(min_length=6, max_length=128)


class AccountDeleteIn(BaseModel):
    current_password: str


class SendPhoneOTPIn(BaseModel):
    phone: str = Field(min_length=4, max_length=40)


class VerifyPhoneIn(BaseModel):
    code: str = Field(min_length=4, max_length=10)


class VerifyEmailIn(BaseModel):
    token: str = Field(min_length=8, max_length=128)


class SendOTPOut(BaseModel):
    sent: bool = True
    debug_code: str | None = None
    expires_at: datetime
