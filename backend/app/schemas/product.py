from datetime import datetime
from pydantic import BaseModel, ConfigDict, Field
from app.models.product import ProductType
from app.schemas.category import CategoryOut
from app.schemas.tag import TagOut


class ProductBase(BaseModel):
    name: str = Field(min_length=1, max_length=255)
    slug: str = Field(min_length=1, max_length=255)
    description: str = ""
    type: ProductType
    price: float = Field(gt=0)
    image_url: str = ""
    images: list[str] = Field(default_factory=list, max_length=6)
    translations: dict = Field(default_factory=dict)
    stock: int = 0
    digital_filename: str | None = None
    is_active: bool = True
    is_featured: bool = False


class ProductCreate(ProductBase):
    category_ids: list[int] = Field(default_factory=list)
    tag_ids: list[int] = Field(default_factory=list)


class ProductUpdate(BaseModel):
    name: str | None = None
    slug: str | None = None
    description: str | None = None
    type: ProductType | None = None
    price: float | None = None
    image_url: str | None = None
    images: list[str] | None = Field(default=None, max_length=6)
    translations: dict | None = None
    stock: int | None = None
    digital_filename: str | None = None
    is_active: bool | None = None
    is_featured: bool | None = None
    category_ids: list[int] | None = None
    tag_ids: list[int] | None = None


class ProductOut(ProductBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    created_at: datetime
    categories: list[CategoryOut] = Field(default_factory=list)
    tags: list[TagOut] = Field(default_factory=list)
