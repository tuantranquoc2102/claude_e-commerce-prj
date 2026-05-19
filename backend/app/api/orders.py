from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.config import settings
from app.db.session import get_db
from app.models.cart import Cart
from app.models.order import Order, OrderItem, OrderStatus
from app.models.product import Product, ProductType
from app.models.user import User
from app.schemas.order import (
    BankQRCheckoutOut,
    CapturePayPalIn,
    CheckoutIn,
    CreatePayPalOrderOut,
    MomoCheckoutOut,
    MomoConfirmIn,
    OrderOut,
)
from app.services import bank_qr as bank_qr_svc
from app.services import momo as momo_svc
from app.services import paypal as paypal_svc
from app.services.email import order_confirmation_html, send_email

router = APIRouter(prefix="/orders", tags=["orders"])


def _calc_total(cart: Cart) -> float:
    return round(
        sum(float(i.product.price) * i.quantity for i in cart.items if i.product and i.product.is_active),
        2,
    )


def _create_pending_order(
    db: Session, user: User, shipping_address: str | None, method: str
) -> Order:
    cart = user.cart
    if not cart or not cart.items:
        raise HTTPException(status_code=400, detail="Cart is empty")
    total = _calc_total(cart)
    if total <= 0:
        raise HTTPException(status_code=400, detail="Invalid cart total")
    order = Order(
        user_id=user.id,
        status=OrderStatus.pending,
        total=total,
        shipping_address=shipping_address,
        payment_method=method,
    )
    db.add(order)
    db.flush()
    for item in cart.items:
        if not item.product or not item.product.is_active:
            continue
        db.add(
            OrderItem(
                order_id=order.id,
                product_id=item.product.id,
                product_name=item.product.name,
                product_type=item.product.type.value,
                unit_price=float(item.product.price),
                quantity=item.quantity,
            )
        )
    db.flush()
    return order


def _finalize_paid(db: Session, order: Order, user: User, subject_prefix: str = "") -> None:
    has_physical = False
    for item in order.items:
        product = db.get(Product, item.product_id)
        if product and product.type == ProductType.physical:
            has_physical = True
            product.stock = max(0, product.stock - item.quantity)
    order.status = OrderStatus.paid if has_physical else OrderStatus.fulfilled
    if user.cart:
        for ci in list(user.cart.items):
            db.delete(ci)
    db.commit()
    db.refresh(order)
    has_digital = any(i.product_type == ProductType.digital.value for i in order.items)
    download_links = [f"{settings.FRONTEND_URL}/orders"] if has_digital else []
    send_email(
        user.email,
        f"{subject_prefix}Your Ocean Store order #{order.id} is confirmed",
        order_confirmation_html(order.id, float(order.total), order.items, download_links),
    )


@router.get("", response_model=list[OrderOut])
def list_my_orders(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return (
        db.query(Order)
        .filter(Order.user_id == user.id)
        .order_by(Order.created_at.desc())
        .all()
    )


@router.get("/{order_id}", response_model=OrderOut)
def get_my_order(order_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    order = db.get(Order, order_id)
    if not order or (order.user_id != user.id and not user.is_admin):
        raise HTTPException(status_code=404, detail="Order not found")
    return order


@router.post("/checkout", response_model=CreatePayPalOrderOut)
async def checkout(
    data: CheckoutIn,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    cart: Cart | None = user.cart
    if not cart or not cart.items:
        raise HTTPException(status_code=400, detail="Cart is empty")
    total = _calc_total(cart)
    if total <= 0:
        raise HTTPException(status_code=400, detail="Invalid cart total")

    order = Order(
        user_id=user.id,
        status=OrderStatus.pending,
        total=total,
        shipping_address=data.shipping_address,
        payment_method="paypal",
    )
    db.add(order)
    db.flush()
    for item in cart.items:
        if not item.product or not item.product.is_active:
            continue
        db.add(
            OrderItem(
                order_id=order.id,
                product_id=item.product.id,
                product_name=item.product.name,
                product_type=item.product.type.value,
                unit_price=float(item.product.price),
                quantity=item.quantity,
            )
        )
    db.flush()

    paypal_order = await paypal_svc.create_order(amount=total, reference_id=str(order.id))
    order.paypal_order_id = paypal_order.get("id")
    db.commit()
    db.refresh(order)

    return CreatePayPalOrderOut(order_id=order.id, paypal_order_id=order.paypal_order_id)


@router.post("/capture", response_model=OrderOut)
async def capture(
    data: CapturePayPalIn,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    order = (
        db.query(Order)
        .filter(Order.paypal_order_id == data.paypal_order_id, Order.user_id == user.id)
        .first()
    )
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    if order.status == OrderStatus.paid or order.status == OrderStatus.fulfilled:
        return order

    capture_resp = await paypal_svc.capture_order(data.paypal_order_id)
    try:
        capture_id = capture_resp["purchase_units"][0]["payments"]["captures"][0]["id"]
    except (KeyError, IndexError):
        capture_id = None

    order.paypal_capture_id = capture_id
    order.status = OrderStatus.paid

    has_physical = False
    for item in order.items:
        product = db.get(Product, item.product_id)
        if product and product.type == ProductType.physical:
            has_physical = True
            product.stock = max(0, product.stock - item.quantity)
    if not has_physical:
        order.status = OrderStatus.fulfilled

    if user.cart:
        for ci in list(user.cart.items):
            db.delete(ci)
    db.commit()
    db.refresh(order)

    has_digital = any(i.product_type == ProductType.digital.value for i in order.items)
    download_links = [f"{settings.FRONTEND_URL}/orders"] if has_digital else []
    send_email(
        user.email,
        f"Your Ocean Store order #{order.id} is confirmed",
        order_confirmation_html(order.id, float(order.total), order.items, download_links),
    )
    return order


@router.post("/demo-pay", response_model=OrderOut)
def demo_pay(
    data: CheckoutIn,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    cart: Cart | None = user.cart
    if not cart or not cart.items:
        raise HTTPException(status_code=400, detail="Cart is empty")
    total = _calc_total(cart)
    if total <= 0:
        raise HTTPException(status_code=400, detail="Invalid cart total")

    order = Order(
        user_id=user.id,
        status=OrderStatus.paid,
        total=total,
        shipping_address=data.shipping_address,
        paypal_order_id=f"DEMO-{int(__import__('time').time())}",
        paypal_capture_id="DEMO-CAPTURE",
        payment_method="demo",
    )
    db.add(order)
    db.flush()

    has_physical = False
    for item in cart.items:
        if not item.product or not item.product.is_active:
            continue
        if item.product.type == ProductType.physical:
            has_physical = True
            item.product.stock = max(0, item.product.stock - item.quantity)
        db.add(
            OrderItem(
                order_id=order.id,
                product_id=item.product.id,
                product_name=item.product.name,
                product_type=item.product.type.value,
                unit_price=float(item.product.price),
                quantity=item.quantity,
            )
        )
    if not has_physical:
        order.status = OrderStatus.fulfilled

    for ci in list(cart.items):
        db.delete(ci)
    db.commit()
    db.refresh(order)

    has_digital = any(i.product_type == ProductType.digital.value for i in order.items)
    download_links = [f"{settings.FRONTEND_URL}/orders"] if has_digital else []
    send_email(
        user.email,
        f"[DEMO] Your Ocean Store order #{order.id} is confirmed",
        order_confirmation_html(order.id, float(order.total), order.items, download_links),
    )
    return order


@router.post("/momo-checkout", response_model=MomoCheckoutOut)
async def momo_checkout(
    data: CheckoutIn,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    if not settings.momo_configured:
        raise HTTPException(
            status_code=400,
            detail="MOMO is not configured on the server",
        )
    order = _create_pending_order(db, user, data.shipping_address, "momo")
    amount_vnd = momo_svc.to_vnd(float(order.total))
    redirect_url = f"{settings.FRONTEND_URL}/checkout/momo-return"
    ipn_url = f"{settings.FRONTEND_URL}/api/v1/orders/momo-ipn"
    try:
        result = await momo_svc.create_payment(
            order_id=order.id,
            amount_vnd=amount_vnd,
            order_info=f"Ocean Store order #{order.id}",
            redirect_url=redirect_url,
            ipn_url=ipn_url,
        )
    except HTTPException:
        db.delete(order)
        db.commit()
        raise
    order.payment_ref = result["momo_order_id"]
    db.commit()
    db.refresh(order)
    return MomoCheckoutOut(
        order_id=order.id,
        pay_url=result["pay_url"],
        qr_code_url=result.get("qr_code_url"),
        deeplink=result.get("deeplink"),
        amount_vnd=amount_vnd,
    )


@router.post("/momo-confirm", response_model=OrderOut)
async def momo_confirm(
    data: MomoConfirmIn,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    order = db.get(Order, data.order_id)
    if not order or order.user_id != user.id:
        raise HTTPException(status_code=404, detail="Order not found")
    if order.status in (OrderStatus.paid, OrderStatus.fulfilled):
        return order
    if order.payment_method != "momo" or not order.payment_ref:
        raise HTTPException(status_code=400, detail="Order is not a MOMO order")

    result = await momo_svc.query_payment(order.payment_ref)
    code = result.get("resultCode")
    if code == 0:
        _finalize_paid(db, order, user)
        return order
    if code in (1000, 1001, 9000):
        raise HTTPException(status_code=202, detail="Payment still pending at MOMO")
    raise HTTPException(
        status_code=400,
        detail=f"MOMO payment failed: {result.get('message', code)}",
    )


@router.post("/bank-qr-checkout", response_model=BankQRCheckoutOut)
def bank_qr_checkout(
    data: CheckoutIn,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    order = _create_pending_order(db, user, data.shipping_address, "bank_qr")
    amount_vnd = bank_qr_svc.to_vnd(float(order.total))
    content = f"OS{order.id}-{user.id}"
    qr = bank_qr_svc.build_qr(amount_vnd=amount_vnd, content=content)
    order.payment_ref = content
    db.commit()
    db.refresh(order)
    return BankQRCheckoutOut(
        order_id=order.id,
        image_url=qr["image_url"],
        bank_name=qr["bank_name"],
        bank_bin=qr["bank_bin"],
        account_number=qr["account_number"],
        account_name=qr["account_name"],
        amount_vnd=amount_vnd,
        transfer_content=content,
    )
