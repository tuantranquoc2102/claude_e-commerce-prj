from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.session import get_db
from app.models.cart import Cart, CartItem
from app.models.product import Product
from app.models.user import User
from app.schemas.cart import CartItemIn, CartOut

router = APIRouter(prefix="/cart", tags=["cart"])


def _ensure_cart(db: Session, user: User) -> Cart:
    if not user.cart:
        cart = Cart(user_id=user.id)
        db.add(cart)
        db.commit()
        db.refresh(cart)
        return cart
    return user.cart


def _serialize(cart: Cart) -> dict:
    items = [
        {"id": i.id, "product": i.product, "quantity": i.quantity}
        for i in cart.items
        if i.product and i.product.is_active
    ]
    subtotal = sum(float(i["product"].price) * i["quantity"] for i in items)
    return {"id": cart.id, "items": items, "subtotal": round(subtotal, 2)}


@router.get("", response_model=CartOut)
def get_cart(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return _serialize(_ensure_cart(db, user))


@router.post("/items", response_model=CartOut)
def add_item(data: CartItemIn, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    cart = _ensure_cart(db, user)
    product = db.get(Product, data.product_id)
    if not product or not product.is_active:
        raise HTTPException(status_code=404, detail="Product not found")
    existing = next((i for i in cart.items if i.product_id == product.id), None)
    if existing:
        existing.quantity += data.quantity
    else:
        db.add(CartItem(cart_id=cart.id, product_id=product.id, quantity=data.quantity))
    db.commit()
    db.refresh(cart)
    return _serialize(cart)


@router.put("/items/{item_id}", response_model=CartOut)
def update_item(
    item_id: int,
    data: CartItemIn,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    cart = _ensure_cart(db, user)
    item = db.get(CartItem, item_id)
    if not item or item.cart_id != cart.id:
        raise HTTPException(status_code=404, detail="Cart item not found")
    item.quantity = max(1, data.quantity)
    db.commit()
    db.refresh(cart)
    return _serialize(cart)


@router.delete("/items/{item_id}", response_model=CartOut)
def remove_item(item_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    cart = _ensure_cart(db, user)
    item = db.get(CartItem, item_id)
    if not item or item.cart_id != cart.id:
        raise HTTPException(status_code=404, detail="Cart item not found")
    db.delete(item)
    db.commit()
    db.refresh(cart)
    return _serialize(cart)


@router.delete("", response_model=CartOut)
def clear_cart(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    cart = _ensure_cart(db, user)
    for item in list(cart.items):
        db.delete(item)
    db.commit()
    db.refresh(cart)
    return _serialize(cart)
