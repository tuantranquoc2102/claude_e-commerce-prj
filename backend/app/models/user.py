from datetime import datetime, timezone
from sqlalchemy import String, Boolean, DateTime, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.session import Base


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(primary_key=True)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    full_name: Mapped[str] = mapped_column(String(255), nullable=False)
    hashed_password: Mapped[str] = mapped_column(String(255), nullable=False)
    is_admin: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    phone: Mapped[str] = mapped_column(String(40), default="", server_default="", nullable=False)
    avatar_url: Mapped[str] = mapped_column(String(500), default="", server_default="", nullable=False)
    bio: Mapped[str] = mapped_column(Text, default="", server_default="", nullable=False)
    locale: Mapped[str] = mapped_column(String(10), default="en", server_default="en", nullable=False)
    accept_marketing: Mapped[bool] = mapped_column(
        Boolean, default=False, server_default="false", nullable=False
    )
    accept_order_emails: Mapped[bool] = mapped_column(
        Boolean, default=True, server_default="true", nullable=False
    )
    email_verified_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    phone_verified_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )

    cart = relationship("Cart", back_populates="user", uselist=False, cascade="all, delete-orphan")
    orders = relationship("Order", back_populates="user", cascade="all, delete-orphan")
    addresses = relationship(
        "Address", back_populates="user", cascade="all, delete-orphan",
        order_by="desc(Address.is_default_shipping), Address.id",
    )
    bank_accounts = relationship(
        "BankAccount", back_populates="user", cascade="all, delete-orphan",
        order_by="desc(BankAccount.is_default), BankAccount.id",
    )
