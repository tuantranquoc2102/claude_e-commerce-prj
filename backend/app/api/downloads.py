import os
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from fastapi.responses import FileResponse
from jose import JWTError, jwt
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.config import settings
from app.core.security import decode_token
from app.db.session import get_db
from app.models.order import Order, OrderItem, OrderStatus
from app.models.product import Product, ProductType
from app.models.user import User

router = APIRouter(prefix="/downloads", tags=["downloads"])


def _user_from_token_or_header(
    request: Request,
    token: str | None,
    db: Session,
    expected_dl: str | None = None,
) -> User:
    user_id: int | None = None

    if token:
        try:
            payload = decode_token(token)
            if expected_dl is None or payload.get("dl") == expected_dl:
                user_id = int(payload.get("sub"))
        except (JWTError, ValueError, TypeError):
            user_id = None

    if user_id is None:
        auth = request.headers.get("authorization", "")
        if auth.startswith("Bearer "):
            try:
                payload = decode_token(auth.split(" ", 1)[1])
                user_id = int(payload.get("sub"))
            except (JWTError, ValueError, TypeError):
                user_id = None

    if user_id is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated",
            headers={"WWW-Authenticate": "Bearer"},
        )

    user = db.get(User, user_id)
    if not user or not user.is_active:
        raise HTTPException(status_code=401, detail="Invalid user")
    return user


def _validate_ownership(
    db: Session, user: User, order_id: int, item_id: int
) -> tuple[Order, OrderItem, Product]:
    order = db.get(Order, order_id)
    if not order or order.user_id != user.id:
        raise HTTPException(status_code=404, detail="Order not found")
    if order.status not in (OrderStatus.paid, OrderStatus.fulfilled):
        raise HTTPException(status_code=403, detail="Order not paid yet")
    item = db.get(OrderItem, item_id)
    if not item or item.order_id != order.id:
        raise HTTPException(status_code=404, detail="Item not found")
    if item.product_type != ProductType.digital.value:
        raise HTTPException(status_code=400, detail="Not a digital product")
    product = db.get(Product, item.product_id)
    if not product or not product.digital_filename:
        raise HTTPException(status_code=404, detail="File not available")
    return order, item, product


@router.get("/{order_id}/{item_id}/url")
def signed_url(
    order_id: int,
    item_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    _validate_ownership(db, user, order_id, item_id)
    expire = datetime.now(timezone.utc) + timedelta(minutes=15)
    token = jwt.encode(
        {
            "sub": str(user.id),
            "dl": f"{order_id}:{item_id}",
            "exp": expire,
        },
        settings.SECRET_KEY,
        algorithm=settings.ALGORITHM,
    )
    return {
        "url": f"/api/v1/downloads/{order_id}/{item_id}?token={token}",
        "expires_at": expire.isoformat(),
    }


@router.get("/{order_id}/{item_id}")
def download_digital(
    order_id: int,
    item_id: int,
    request: Request,
    token: str | None = Query(None),
    db: Session = Depends(get_db),
):
    user = _user_from_token_or_header(
        request, token, db, expected_dl=f"{order_id}:{item_id}"
    )
    _, _, product = _validate_ownership(db, user, order_id, item_id)
    path = os.path.join(settings.DIGITAL_FILES_DIR, product.digital_filename)
    if not os.path.isfile(path):
        raise HTTPException(status_code=404, detail="File missing on server")
    return FileResponse(
        path,
        filename=product.digital_filename,
        media_type="application/octet-stream",
    )
