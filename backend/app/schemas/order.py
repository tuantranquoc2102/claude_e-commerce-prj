from datetime import datetime
from pydantic import BaseModel, ConfigDict
from app.models.order import OrderStatus


class OrderItemOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    product_id: int
    product_name: str
    product_type: str
    unit_price: float
    quantity: int


class OrderOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    user_id: int
    status: OrderStatus
    total: float
    paypal_order_id: str | None
    payment_method: str
    payment_ref: str | None
    shipping_address: str | None
    created_at: datetime
    items: list[OrderItemOut]


class CheckoutIn(BaseModel):
    shipping_address: str | None = None


class CreatePayPalOrderOut(BaseModel):
    order_id: int
    paypal_order_id: str


class CapturePayPalIn(BaseModel):
    paypal_order_id: str


class MomoCheckoutOut(BaseModel):
    order_id: int
    pay_url: str
    qr_code_url: str | None = None
    deeplink: str | None = None
    amount_vnd: int


class MomoConfirmIn(BaseModel):
    order_id: int


class BankQRCheckoutOut(BaseModel):
    order_id: int
    image_url: str
    bank_name: str
    bank_bin: str
    account_number: str
    account_name: str
    amount_vnd: int
    transfer_content: str
