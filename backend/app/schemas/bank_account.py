from datetime import datetime
from pydantic import BaseModel, ConfigDict, Field


class BankAccountBase(BaseModel):
    bank_name: str = Field(min_length=1, max_length=120)
    bank_bin: str = ""
    account_number: str = Field(min_length=1, max_length=40)
    account_holder: str = Field(min_length=1, max_length=120)
    branch: str = ""
    is_default: bool = False


class BankAccountCreate(BankAccountBase):
    pass


class BankAccountUpdate(BaseModel):
    bank_name: str | None = None
    bank_bin: str | None = None
    account_number: str | None = None
    account_holder: str | None = None
    branch: str | None = None
    is_default: bool | None = None


class BankAccountOut(BankAccountBase):
    model_config = ConfigDict(from_attributes=True)
    id: int
    created_at: datetime
