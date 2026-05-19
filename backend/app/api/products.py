from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query, Response
from sqlalchemy.orm import Session
from sqlalchemy import func, or_

from app.api.categories import collect_descendant_ids
from app.core.i18n import apply_translation, normalize_locale
from app.db.session import get_db
from app.models.category import Category
from app.models.order import Order, OrderItem, OrderStatus
from app.models.product import Product, ProductType
from app.models.tag import Tag
from app.schemas.product import ProductOut

ProductSort = Literal["newest", "price_asc", "price_desc"]

router = APIRouter(prefix="/products", tags=["products"])

PRODUCT_FIELDS = ("name", "description")
CAT_FIELDS = ("name", "description")
TAG_FIELDS = ("name",)


def _serialize(product: Product, lang: str | None) -> ProductOut:
    out = ProductOut.model_validate(product)
    apply_translation(out, lang, PRODUCT_FIELDS)
    for c in out.categories:
        apply_translation(c, lang, CAT_FIELDS)
    for t in out.tags:
        apply_translation(t, lang, TAG_FIELDS)
    return out


@router.get("/best-sellers", response_model=list[ProductOut])
def best_sellers(
    db: Session = Depends(get_db),
    limit: int = Query(10, ge=1, le=50),
    lang: str | None = Query(None, description="Locale code (en, vi, ...)"),
):
    sales = (
        db.query(
            OrderItem.product_id.label("product_id"),
            func.coalesce(func.sum(OrderItem.quantity), 0).label("sold"),
        )
        .join(Order, Order.id == OrderItem.order_id)
        .filter(Order.status.in_([OrderStatus.paid, OrderStatus.fulfilled]))
        .group_by(OrderItem.product_id)
        .subquery()
    )
    rows = (
        db.query(Product)
        .outerjoin(sales, sales.c.product_id == Product.id)
        .filter(Product.is_active.is_(True))
        .order_by(
            func.coalesce(sales.c.sold, 0).desc(),
            Product.created_at.desc(),
        )
        .limit(limit)
        .all()
    )
    locale = normalize_locale(lang)
    return [_serialize(p, locale) for p in rows]


@router.get("", response_model=list[ProductOut])
def list_products(
    response: Response,
    db: Session = Depends(get_db),
    type: ProductType | None = None,
    q: str | None = None,
    category: str | None = Query(None, description="Category slug"),
    tag: str | None = Query(None, description="Tag slug"),
    tags: list[str] | None = Query(None, description="Tag slugs (multi, OR semantics)"),
    featured: bool | None = None,
    min_price: float | None = Query(None, ge=0),
    max_price: float | None = Query(None, ge=0),
    sort: ProductSort = Query("newest"),
    limit: int = Query(50, ge=1, le=100),
    offset: int = Query(0, ge=0),
    lang: str | None = Query(None),
):
    query = db.query(Product).filter(Product.is_active.is_(True))
    if type:
        query = query.filter(Product.type == type)
    if q:
        like = f"%{q}%"
        query = query.filter(or_(Product.name.ilike(like), Product.description.ilike(like)))
    if category:
        root = db.query(Category).filter(Category.slug == category).first()
        if root:
            ids = collect_descendant_ids(db, root)
            query = query.join(Product.categories).filter(Category.id.in_(ids))
        else:
            query = query.filter(False)
    if tag:
        query = query.join(Product.tags).filter(Tag.slug == tag)
    if tags:
        query = query.join(Product.tags).filter(Tag.slug.in_(tags))
    if featured is not None:
        query = query.filter(Product.is_featured.is_(featured))
    if min_price is not None:
        query = query.filter(Product.price >= min_price)
    if max_price is not None:
        query = query.filter(Product.price <= max_price)

    # Joining categories/tags can produce duplicate rows; count and select
    # distinct products to keep totals accurate.
    total = query.with_entities(func.count(func.distinct(Product.id))).scalar() or 0

    sort_clause = {
        "price_asc": Product.price.asc(),
        "price_desc": Product.price.desc(),
        "newest": Product.created_at.desc(),
    }[sort]
    rows = (
        query.distinct()
        .order_by(sort_clause, Product.id.asc())
        .offset(offset)
        .limit(limit)
        .all()
    )

    response.headers["X-Total-Count"] = str(total)
    response.headers["Access-Control-Expose-Headers"] = "X-Total-Count"

    locale = normalize_locale(lang)
    return [_serialize(p, locale) for p in rows]


@router.get("/price-range")
def price_range(
    db: Session = Depends(get_db),
    type: ProductType | None = None,
    q: str | None = None,
    category: str | None = Query(None, description="Category slug"),
    tag: str | None = Query(None),
    tags: list[str] | None = Query(None),
    featured: bool | None = None,
):
    """Return {min, max, count} for products matching the given filters (price filters ignored).
    Used to drive a range-slider's bounds on the public shop sections."""
    query = db.query(Product).filter(Product.is_active.is_(True))
    if type:
        query = query.filter(Product.type == type)
    if q:
        like = f"%{q}%"
        query = query.filter(or_(Product.name.ilike(like), Product.description.ilike(like)))
    if category:
        root = db.query(Category).filter(Category.slug == category).first()
        if root:
            ids = collect_descendant_ids(db, root)
            query = query.join(Product.categories).filter(Category.id.in_(ids))
        else:
            return {"min": 0.0, "max": 0.0, "count": 0}
    if tag:
        query = query.join(Product.tags).filter(Tag.slug == tag)
    if tags:
        query = query.join(Product.tags).filter(Tag.slug.in_(tags))
    if featured is not None:
        query = query.filter(Product.is_featured.is_(featured))

    row = query.with_entities(
        func.min(Product.price),
        func.max(Product.price),
        func.count(func.distinct(Product.id)),
    ).first()
    if not row or row[2] == 0:
        return {"min": 0.0, "max": 0.0, "count": 0}
    return {"min": float(row[0] or 0), "max": float(row[1] or 0), "count": int(row[2])}


@router.get("/{slug}", response_model=ProductOut)
def get_product(
    slug: str,
    db: Session = Depends(get_db),
    lang: str | None = Query(None),
):
    product = db.query(Product).filter(Product.slug == slug, Product.is_active.is_(True)).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    return _serialize(product, normalize_locale(lang))
