from datetime import datetime
from pydantic import BaseModel, ConfigDict, Field


class FAQItemBase(BaseModel):
    category_id: int
    question: str = Field(min_length=1, max_length=500)
    answer: str = ""
    translations: dict = Field(default_factory=dict)
    position: int = 0
    is_published: bool = True


class FAQItemCreate(FAQItemBase):
    pass


class FAQItemUpdate(BaseModel):
    category_id: int | None = None
    question: str | None = None
    answer: str | None = None
    translations: dict | None = None
    position: int | None = None
    is_published: bool | None = None


class FAQItemOut(FAQItemBase):
    model_config = ConfigDict(from_attributes=True)
    id: int
    created_at: datetime


class FAQCategoryBase(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    slug: str = Field(min_length=1, max_length=100)
    description: str = ""
    translations: dict = Field(default_factory=dict)
    position: int = 0


class FAQCategoryCreate(FAQCategoryBase):
    pass


class FAQCategoryUpdate(BaseModel):
    name: str | None = None
    slug: str | None = None
    description: str | None = None
    translations: dict | None = None
    position: int | None = None


class FAQCategoryOut(FAQCategoryBase):
    model_config = ConfigDict(from_attributes=True)
    id: int
    created_at: datetime


class FAQCategoryWithItemsOut(FAQCategoryOut):
    items: list[FAQItemOut] = Field(default_factory=list)
