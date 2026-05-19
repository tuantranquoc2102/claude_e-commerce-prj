from datetime import datetime
from typing import Literal
from pydantic import BaseModel, ConfigDict, Field


BlogLayout = Literal["row", "block", "card"]


class BlogPostBase(BaseModel):
    title: str = Field(min_length=1, max_length=300)
    slug: str = Field(min_length=1, max_length=300)
    excerpt: str = Field(default="", max_length=500)
    content: str = ""
    thumbnail_url: str = Field(default="", max_length=500)
    is_published: bool = False
    published_at: datetime | None = None
    position: int = 0
    translations: dict = Field(default_factory=dict)


class BlogPostCreate(BlogPostBase):
    pass


class BlogPostUpdate(BaseModel):
    title: str | None = None
    slug: str | None = None
    excerpt: str | None = None
    content: str | None = None
    thumbnail_url: str | None = None
    is_published: bool | None = None
    published_at: datetime | None = None
    position: int | None = None
    translations: dict | None = None


class BlogPostOut(BlogPostBase):
    model_config = ConfigDict(from_attributes=True)
    id: int
    created_at: datetime
    updated_at: datetime


class BlogPostListItem(BaseModel):
    """Lighter listing payload (no `content`) for the public index."""

    model_config = ConfigDict(from_attributes=True)
    id: int
    title: str
    slug: str
    excerpt: str
    thumbnail_url: str
    published_at: datetime | None
    created_at: datetime
    translations: dict = Field(default_factory=dict)


class BlogConfig(BaseModel):
    layout: BlogLayout = "card"
    title: str = "Blog"
    subtitle: str = ""
    page_size: int = Field(default=12, ge=1, le=60)
