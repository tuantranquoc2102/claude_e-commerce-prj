from datetime import datetime
from pydantic import BaseModel, ConfigDict, Field

from app.schemas.site_setting import PageSection


class PageBase(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    subtitle: str = Field(default="", max_length=500)
    show_header: bool = True
    slug: str = Field(min_length=1, max_length=200)
    content: str = ""
    sections: list[PageSection] = Field(default_factory=list)
    translations: dict = Field(default_factory=dict)
    parent_id: int | None = None
    show_in_menu: bool = True
    position: int = 0
    is_published: bool = True


class PageCreate(PageBase):
    pass


class PageUpdate(BaseModel):
    title: str | None = None
    subtitle: str | None = None
    show_header: bool | None = None
    slug: str | None = None
    content: str | None = None
    sections: list[PageSection] | None = None
    translations: dict | None = None
    parent_id: int | None = None
    show_in_menu: bool | None = None
    position: int | None = None
    is_published: bool | None = None


class PageOut(PageBase):
    model_config = ConfigDict(from_attributes=True)
    id: int
    depth: int = 1
    created_at: datetime
    updated_at: datetime


class PageMenuOut(BaseModel):
    id: int
    title: str
    slug: str
    children: list["PageMenuOut"] = Field(default_factory=list)


PageMenuOut.model_rebuild()
