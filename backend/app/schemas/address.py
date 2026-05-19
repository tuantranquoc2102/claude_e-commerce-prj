from datetime import datetime
from pydantic import BaseModel, ConfigDict, Field


class AddressBase(BaseModel):
    label: str = ""
    full_name: str = Field(min_length=1, max_length=120)
    phone: str = ""
    line1: str = Field(min_length=1, max_length=255)
    line2: str = ""
    city: str = Field(min_length=1, max_length=100)
    state: str = ""
    postal_code: str = ""
    country: str = Field(min_length=1, max_length=80)
    is_default_shipping: bool = False
    is_default_billing: bool = False


class AddressCreate(AddressBase):
    pass


class AddressUpdate(BaseModel):
    label: str | None = None
    full_name: str | None = None
    phone: str | None = None
    line1: str | None = None
    line2: str | None = None
    city: str | None = None
    state: str | None = None
    postal_code: str | None = None
    country: str | None = None
    is_default_shipping: bool | None = None
    is_default_billing: bool | None = None


class AddressOut(AddressBase):
    model_config = ConfigDict(from_attributes=True)
    id: int
    created_at: datetime
