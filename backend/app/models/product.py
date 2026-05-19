import enum
from datetime import datetime, timezone
from sqlalchemy import String, Integer, Numeric, Boolean, DateTime, Enum, Text
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.session import Base
from app.models.associations import product_categories, product_tags


class ProductType(str, enum.Enum):
    physical = "physical"
    digital = "digital"


class Product(Base):
    __tablename__ = "products"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(255), nullable=False, index=True)
    slug: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    description: Mapped[str] = mapped_column(Text, default="")
    type: Mapped[ProductType] = mapped_column(Enum(ProductType), nullable=False, index=True)
    price: Mapped[float] = mapped_column(Numeric(10, 2), nullable=False)
    image_url: Mapped[str] = mapped_column(String(500), default="")
    images: Mapped[list] = mapped_column(JSONB, default=list, server_default="[]", nullable=False)
    translations: Mapped[dict] = mapped_column(JSONB, default=dict, server_default="{}", nullable=False)
    stock: Mapped[int] = mapped_column(Integer, default=0)
    digital_filename: Mapped[str | None] = mapped_column(String(500), nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    is_featured: Mapped[bool] = mapped_column(Boolean, default=False, server_default="false", nullable=False, index=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )

    categories = relationship(
        "Category", secondary=product_categories, back_populates="products"
    )
    tags = relationship(
        "Tag", secondary=product_tags, back_populates="products"
    )
