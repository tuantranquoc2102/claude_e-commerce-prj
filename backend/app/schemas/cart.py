from pydantic import BaseModel, ConfigDict, Field
from app.schemas.product import ProductOut


class CartItemIn(BaseModel):
    product_id: int
    quantity: int = Field(ge=1, default=1)


class CartItemOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    product: ProductOut
    quantity: int


class CartOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    items: list[CartItemOut]
    subtotal: float
