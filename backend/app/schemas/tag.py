from datetime import datetime
from pydantic import BaseModel, ConfigDict, Field


class TagBase(BaseModel):
    name: str = Field(min_length=1, max_length=50)
    slug: str = Field(min_length=1, max_length=50)
    translations: dict = Field(default_factory=dict)


class TagCreate(TagBase):
    pass


class TagUpdate(BaseModel):
    name: str | None = None
    slug: str | None = None
    translations: dict | None = None


class TagOut(TagBase):
    model_config = ConfigDict(from_attributes=True)
    id: int
    created_at: datetime
