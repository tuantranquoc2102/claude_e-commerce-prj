import os
import re
import secrets

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.api.deps import get_current_admin
from app.core.config import settings
from app.db.session import get_db
from app.api.pages import MAX_DEPTH, _depth
from app.models.category import Category
from app.models.blog import BlogPost
from app.models.faq import FAQCategory, FAQItem
from app.models.order import Order, OrderStatus
from app.models.page import Page
from app.models.product import Product
from app.models.site_setting import SiteSetting
from app.models.tag import Tag
from app.models.user import User
from app.schemas.blog import (
    BlogConfig,
    BlogPostCreate,
    BlogPostOut,
    BlogPostUpdate,
)
from app.schemas.category import CategoryCreate, CategoryOut, CategoryUpdate
from app.schemas.faq import (
    FAQCategoryCreate,
    FAQCategoryOut,
    FAQCategoryUpdate,
    FAQItemCreate,
    FAQItemOut,
    FAQItemUpdate,
)
from app.schemas.order import OrderOut
from app.schemas.page import PageCreate, PageOut, PageUpdate
from app.schemas.product import ProductCreate, ProductOut, ProductUpdate
from app.schemas.site_setting import FooterConfig, HomeConfig
from app.schemas.tag import TagCreate, TagOut, TagUpdate
from app.schemas.user import UserOut

router = APIRouter(prefix="/admin", tags=["admin"], dependencies=[Depends(get_current_admin)])

IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".gif", ".webp", ".svg", ".bmp"}
IMAGES_DIR = "/app/static/images"
MAX_IMAGE_SIZE = 10 * 1024 * 1024  # 10MB

ALLOWED_EXTENSIONS = {
    ".dxf", ".cdr", ".zip", ".rar", ".7z", ".tar", ".gz",
    ".pdf", ".fig", ".ai", ".psd", ".eps", ".sketch",
    ".jpg", ".jpeg", ".png", ".gif", ".webp", ".svg", ".bmp", ".tiff",
    ".mp3", ".wav", ".flac",
    ".mp4", ".mov", ".webm",
    ".epub", ".doc", ".docx", ".xls", ".xlsx", ".ppt", ".pptx",
    ".json", ".csv", ".txt",
}
MAX_UPLOAD_SIZE = 200 * 1024 * 1024  # 200MB

_safe_re = re.compile(r"[^A-Za-z0-9._-]+")


@router.post("/upload")
async def upload_digital_file(file: UploadFile = File(...)):
    original = file.filename or "file"
    base_name = os.path.basename(original)
    ext = os.path.splitext(base_name)[1].lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail=f"Extension '{ext or '(none)'}' not allowed",
        )
    safe_stem = _safe_re.sub("_", os.path.splitext(base_name)[0])[:60] or "file"
    final_name = f"{safe_stem}_{secrets.token_hex(6)}{ext}"
    os.makedirs(settings.DIGITAL_FILES_DIR, exist_ok=True)
    dest = os.path.join(settings.DIGITAL_FILES_DIR, final_name)

    size = 0
    with open(dest, "wb") as out:
        while True:
            chunk = await file.read(1024 * 1024)
            if not chunk:
                break
            size += len(chunk)
            if size > MAX_UPLOAD_SIZE:
                out.close()
                os.remove(dest)
                raise HTTPException(status_code=413, detail="File too large (max 200MB)")
            out.write(chunk)

    return {"filename": final_name, "size": size, "original_name": base_name}


@router.post("/upload-image")
async def upload_image(file: UploadFile = File(...)):
    original = file.filename or "image"
    base_name = os.path.basename(original)
    ext = os.path.splitext(base_name)[1].lower()
    if ext not in IMAGE_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail=f"Image extension '{ext or '(none)'}' not allowed",
        )
    safe_stem = _safe_re.sub("_", os.path.splitext(base_name)[0])[:60] or "img"
    final_name = f"{safe_stem}_{secrets.token_hex(6)}{ext}"
    os.makedirs(IMAGES_DIR, exist_ok=True)
    dest = os.path.join(IMAGES_DIR, final_name)

    size = 0
    with open(dest, "wb") as out:
        while True:
            chunk = await file.read(1024 * 1024)
            if not chunk:
                break
            size += len(chunk)
            if size > MAX_IMAGE_SIZE:
                out.close()
                os.remove(dest)
                raise HTTPException(status_code=413, detail="Image too large (max 10MB)")
            out.write(chunk)

    return {
        "url": f"/static/images/{final_name}",
        "filename": final_name,
        "size": size,
    }


@router.get("/stats")
def stats(db: Session = Depends(get_db)):
    total_users = db.query(func.count(User.id)).scalar() or 0
    total_products = db.query(func.count(Product.id)).scalar() or 0
    total_orders = db.query(func.count(Order.id)).scalar() or 0
    revenue = (
        db.query(func.coalesce(func.sum(Order.total), 0))
        .filter(Order.status.in_([OrderStatus.paid, OrderStatus.fulfilled]))
        .scalar()
    )
    pending = db.query(func.count(Order.id)).filter(Order.status == OrderStatus.pending).scalar() or 0
    return {
        "total_users": total_users,
        "total_products": total_products,
        "total_orders": total_orders,
        "revenue": float(revenue or 0),
        "pending_orders": pending,
    }


@router.get("/products", response_model=list[ProductOut])
def list_all_products(db: Session = Depends(get_db)):
    return db.query(Product).order_by(Product.created_at.desc()).all()


@router.post("/products", response_model=ProductOut)
def create_product(data: ProductCreate, db: Session = Depends(get_db)):
    if db.query(Product).filter(Product.slug == data.slug).first():
        raise HTTPException(status_code=400, detail="Slug already exists")
    payload = data.model_dump()
    cat_ids = payload.pop("category_ids", []) or []
    tag_ids = payload.pop("tag_ids", []) or []
    product = Product(**payload)
    if cat_ids:
        product.categories = db.query(Category).filter(Category.id.in_(cat_ids)).all()
    if tag_ids:
        product.tags = db.query(Tag).filter(Tag.id.in_(tag_ids)).all()
    db.add(product)
    db.commit()
    db.refresh(product)
    return product


@router.put("/products/{product_id}", response_model=ProductOut)
def update_product(product_id: int, data: ProductUpdate, db: Session = Depends(get_db)):
    product = db.get(Product, product_id)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    payload = data.model_dump(exclude_unset=True)
    cat_ids = payload.pop("category_ids", None)
    tag_ids = payload.pop("tag_ids", None)
    for field, value in payload.items():
        setattr(product, field, value)
    if cat_ids is not None:
        product.categories = (
            db.query(Category).filter(Category.id.in_(cat_ids)).all() if cat_ids else []
        )
    if tag_ids is not None:
        product.tags = (
            db.query(Tag).filter(Tag.id.in_(tag_ids)).all() if tag_ids else []
        )
    db.commit()
    db.refresh(product)
    return product


@router.delete("/products/{product_id}")
def delete_product(product_id: int, db: Session = Depends(get_db)):
    product = db.get(Product, product_id)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    product.is_active = False
    db.commit()
    return {"ok": True}


@router.get("/orders", response_model=list[OrderOut])
def list_all_orders(db: Session = Depends(get_db)):
    return db.query(Order).order_by(Order.created_at.desc()).all()


@router.put("/orders/{order_id}/status", response_model=OrderOut)
def update_order_status(order_id: int, status: OrderStatus, db: Session = Depends(get_db)):
    order = db.get(Order, order_id)
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    order.status = status
    db.commit()
    db.refresh(order)
    return order


@router.get("/users", response_model=list[UserOut])
def list_users(db: Session = Depends(get_db)):
    return db.query(User).order_by(User.created_at.desc()).all()


@router.get("/categories", response_model=list[CategoryOut])
def admin_list_categories(db: Session = Depends(get_db)):
    from app.api.categories import _depth

    rows = (
        db.query(Category)
        .order_by(Category.parent_id.nulls_first(), Category.position.asc(), Category.name.asc())
        .all()
    )
    out: list[CategoryOut] = []
    for c in rows:
        o = CategoryOut.model_validate(c)
        o.depth = _depth(c)
        out.append(o)
    return out


@router.post("/categories", response_model=CategoryOut)
def admin_create_category(data: CategoryCreate, db: Session = Depends(get_db)):
    if db.query(Category).filter(Category.slug == data.slug).first():
        raise HTTPException(status_code=400, detail="Category slug already exists")
    if data.parent_id is not None and not db.get(Category, data.parent_id):
        raise HTTPException(status_code=400, detail="Parent category not found")
    cat = Category(**data.model_dump())
    db.add(cat)
    db.commit()
    db.refresh(cat)
    return cat


@router.put("/categories/{cat_id}", response_model=CategoryOut)
def admin_update_category(cat_id: int, data: CategoryUpdate, db: Session = Depends(get_db)):
    cat = db.get(Category, cat_id)
    if not cat:
        raise HTTPException(status_code=404, detail="Category not found")
    payload = data.model_dump(exclude_unset=True)
    if "parent_id" in payload:
        new_parent = payload["parent_id"]
        if new_parent == cat.id:
            raise HTTPException(status_code=400, detail="Category cannot be its own parent")
        if new_parent is not None:
            parent = db.get(Category, new_parent)
            if not parent:
                raise HTTPException(status_code=400, detail="Parent category not found")
            ancestor = parent
            seen = {parent.id}
            while ancestor:
                if ancestor.id == cat.id:
                    raise HTTPException(status_code=400, detail="Cannot move under own descendant")
                ancestor = ancestor.parent
                if ancestor and ancestor.id in seen:
                    break
                if ancestor:
                    seen.add(ancestor.id)
    for k, v in payload.items():
        setattr(cat, k, v)
    db.commit()
    db.refresh(cat)
    return cat


@router.delete("/categories/{cat_id}")
def admin_delete_category(cat_id: int, db: Session = Depends(get_db)):
    cat = db.get(Category, cat_id)
    if not cat:
        raise HTTPException(status_code=404, detail="Category not found")
    db.delete(cat)
    db.commit()
    return {"ok": True}


@router.get("/tags", response_model=list[TagOut])
def admin_list_tags(db: Session = Depends(get_db)):
    return db.query(Tag).order_by(Tag.name).all()


@router.post("/tags", response_model=TagOut)
def admin_create_tag(data: TagCreate, db: Session = Depends(get_db)):
    if db.query(Tag).filter(Tag.slug == data.slug).first():
        raise HTTPException(status_code=400, detail="Tag slug already exists")
    tag = Tag(**data.model_dump())
    db.add(tag)
    db.commit()
    db.refresh(tag)
    return tag


@router.put("/tags/{tag_id}", response_model=TagOut)
def admin_update_tag(tag_id: int, data: TagUpdate, db: Session = Depends(get_db)):
    tag = db.get(Tag, tag_id)
    if not tag:
        raise HTTPException(status_code=404, detail="Tag not found")
    for k, v in data.model_dump(exclude_unset=True).items():
        setattr(tag, k, v)
    db.commit()
    db.refresh(tag)
    return tag


@router.delete("/tags/{tag_id}")
def admin_delete_tag(tag_id: int, db: Session = Depends(get_db)):
    tag = db.get(Tag, tag_id)
    if not tag:
        raise HTTPException(status_code=404, detail="Tag not found")
    db.delete(tag)
    db.commit()
    return {"ok": True}


@router.get("/settings/footer", response_model=FooterConfig)
def admin_get_footer(db: Session = Depends(get_db)):
    from app.db.seed import DEFAULT_FOOTER

    setting = db.get(SiteSetting, "footer")
    return setting.value if setting else DEFAULT_FOOTER


@router.put("/settings/footer", response_model=FooterConfig)
def admin_update_footer(data: FooterConfig, db: Session = Depends(get_db)):
    payload = data.model_dump()
    setting = db.get(SiteSetting, "footer")
    if setting:
        setting.value = payload
    else:
        setting = SiteSetting(key="footer", value=payload)
        db.add(setting)
    db.commit()
    return payload


@router.get("/settings/home", response_model=HomeConfig)
def admin_get_home(db: Session = Depends(get_db)):
    from app.db.seed import DEFAULT_HOME

    setting = db.get(SiteSetting, "home")
    return setting.value if setting else DEFAULT_HOME


@router.put("/settings/home", response_model=HomeConfig)
def admin_update_home(data: HomeConfig, db: Session = Depends(get_db)):
    payload = data.model_dump()
    setting = db.get(SiteSetting, "home")
    if setting:
        setting.value = payload
    else:
        setting = SiteSetting(key="home", value=payload)
        db.add(setting)
    db.commit()
    return payload


def _serialize_page(p: Page, db: Session) -> PageOut:
    out = PageOut.model_validate(p)
    out.depth = _depth(p, db)
    return out


@router.get("/pages", response_model=list[PageOut])
def admin_list_pages(db: Session = Depends(get_db)):
    pages = (
        db.query(Page).order_by(Page.position.asc(), Page.id.asc()).all()
    )
    return [_serialize_page(p, db) for p in pages]


@router.post("/pages", response_model=PageOut)
def admin_create_page(data: PageCreate, db: Session = Depends(get_db)):
    if db.query(Page).filter(Page.slug == data.slug).first():
        raise HTTPException(status_code=400, detail="Page slug already exists")
    if data.parent_id is not None:
        parent = db.get(Page, data.parent_id)
        if not parent:
            raise HTTPException(status_code=400, detail="Parent page not found")
        if _depth(parent, db) >= MAX_DEPTH:
            raise HTTPException(
                status_code=400,
                detail=f"Cannot nest beyond {MAX_DEPTH} levels",
            )
    page = Page(**data.model_dump())
    db.add(page)
    db.commit()
    db.refresh(page)
    return _serialize_page(page, db)


@router.put("/pages/{page_id}", response_model=PageOut)
def admin_update_page(
    page_id: int, data: PageUpdate, db: Session = Depends(get_db)
):
    page = db.get(Page, page_id)
    if not page:
        raise HTTPException(status_code=404, detail="Page not found")
    payload = data.model_dump(exclude_unset=True)
    if "parent_id" in payload:
        new_parent_id = payload["parent_id"]
        if new_parent_id == page.id:
            raise HTTPException(status_code=400, detail="Page cannot be its own parent")
        if new_parent_id is not None:
            parent = db.get(Page, new_parent_id)
            if not parent:
                raise HTTPException(status_code=400, detail="Parent page not found")
            ancestor = parent
            seen = {parent.id}
            while ancestor:
                if ancestor.id == page.id:
                    raise HTTPException(
                        status_code=400, detail="Cannot move under own descendant"
                    )
                ancestor = ancestor.parent
                if ancestor and ancestor.id in seen:
                    break
                if ancestor:
                    seen.add(ancestor.id)
            if _depth(parent, db) >= MAX_DEPTH:
                raise HTTPException(
                    status_code=400,
                    detail=f"Cannot nest beyond {MAX_DEPTH} levels",
                )
    if "slug" in payload and payload["slug"] != page.slug:
        if db.query(Page).filter(Page.slug == payload["slug"]).first():
            raise HTTPException(status_code=400, detail="Page slug already exists")
    for field, value in payload.items():
        setattr(page, field, value)
    db.commit()
    db.refresh(page)
    return _serialize_page(page, db)


@router.delete("/pages/{page_id}")
def admin_delete_page(page_id: int, db: Session = Depends(get_db)):
    page = db.get(Page, page_id)
    if not page:
        raise HTTPException(status_code=404, detail="Page not found")
    db.delete(page)
    db.commit()
    return {"ok": True}


@router.get("/faq/categories", response_model=list[FAQCategoryOut])
def admin_list_faq_categories(db: Session = Depends(get_db)):
    return (
        db.query(FAQCategory)
        .order_by(FAQCategory.position.asc(), FAQCategory.id.asc())
        .all()
    )


@router.post("/faq/categories", response_model=FAQCategoryOut)
def admin_create_faq_category(
    data: FAQCategoryCreate, db: Session = Depends(get_db)
):
    if db.query(FAQCategory).filter(FAQCategory.slug == data.slug).first():
        raise HTTPException(status_code=400, detail="FAQ category slug already exists")
    cat = FAQCategory(**data.model_dump())
    db.add(cat)
    db.commit()
    db.refresh(cat)
    return cat


@router.put("/faq/categories/{cat_id}", response_model=FAQCategoryOut)
def admin_update_faq_category(
    cat_id: int, data: FAQCategoryUpdate, db: Session = Depends(get_db)
):
    cat = db.get(FAQCategory, cat_id)
    if not cat:
        raise HTTPException(status_code=404, detail="Category not found")
    for k, v in data.model_dump(exclude_unset=True).items():
        setattr(cat, k, v)
    db.commit()
    db.refresh(cat)
    return cat


@router.delete("/faq/categories/{cat_id}")
def admin_delete_faq_category(cat_id: int, db: Session = Depends(get_db)):
    cat = db.get(FAQCategory, cat_id)
    if not cat:
        raise HTTPException(status_code=404, detail="Category not found")
    db.delete(cat)
    db.commit()
    return {"ok": True}


@router.get("/faq/items", response_model=list[FAQItemOut])
def admin_list_faq_items(db: Session = Depends(get_db)):
    return (
        db.query(FAQItem)
        .order_by(FAQItem.category_id.asc(), FAQItem.position.asc())
        .all()
    )


@router.post("/faq/items", response_model=FAQItemOut)
def admin_create_faq_item(data: FAQItemCreate, db: Session = Depends(get_db)):
    if not db.get(FAQCategory, data.category_id):
        raise HTTPException(status_code=400, detail="Category not found")
    item = FAQItem(**data.model_dump())
    db.add(item)
    db.commit()
    db.refresh(item)
    return item


@router.put("/faq/items/{item_id}", response_model=FAQItemOut)
def admin_update_faq_item(
    item_id: int, data: FAQItemUpdate, db: Session = Depends(get_db)
):
    item = db.get(FAQItem, item_id)
    if not item:
        raise HTTPException(status_code=404, detail="FAQ item not found")
    payload = data.model_dump(exclude_unset=True)
    if "category_id" in payload and not db.get(FAQCategory, payload["category_id"]):
        raise HTTPException(status_code=400, detail="Category not found")
    for k, v in payload.items():
        setattr(item, k, v)
    db.commit()
    db.refresh(item)
    return item


@router.delete("/faq/items/{item_id}")
def admin_delete_faq_item(item_id: int, db: Session = Depends(get_db)):
    item = db.get(FAQItem, item_id)
    if not item:
        raise HTTPException(status_code=404, detail="FAQ item not found")
    db.delete(item)
    db.commit()
    return {"ok": True}


# ---- Blog ----------------------------------------------------------------

from app.api.blog import DEFAULT_BLOG_CONFIG  # noqa: E402


@router.get("/blog/posts", response_model=list[BlogPostOut])
def admin_list_blog_posts(db: Session = Depends(get_db)):
    return (
        db.query(BlogPost)
        .order_by(BlogPost.created_at.desc())
        .all()
    )


@router.post("/blog/posts", response_model=BlogPostOut)
def admin_create_blog_post(data: BlogPostCreate, db: Session = Depends(get_db)):
    if db.query(BlogPost).filter(BlogPost.slug == data.slug).first():
        raise HTTPException(status_code=400, detail="Slug already exists")
    post = BlogPost(**data.model_dump())
    db.add(post)
    db.commit()
    db.refresh(post)
    return post


@router.put("/blog/posts/{post_id}", response_model=BlogPostOut)
def admin_update_blog_post(
    post_id: int, data: BlogPostUpdate, db: Session = Depends(get_db)
):
    post = db.get(BlogPost, post_id)
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
    payload = data.model_dump(exclude_unset=True)
    if "slug" in payload and payload["slug"] != post.slug:
        if db.query(BlogPost).filter(BlogPost.slug == payload["slug"]).first():
            raise HTTPException(status_code=400, detail="Slug already exists")
    for k, v in payload.items():
        setattr(post, k, v)
    db.commit()
    db.refresh(post)
    return post


@router.delete("/blog/posts/{post_id}")
def admin_delete_blog_post(post_id: int, db: Session = Depends(get_db)):
    post = db.get(BlogPost, post_id)
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
    db.delete(post)
    db.commit()
    return {"ok": True}


@router.get("/blog/config", response_model=BlogConfig)
def admin_get_blog_config(db: Session = Depends(get_db)):
    setting = db.get(SiteSetting, "blog")
    return setting.value if setting else DEFAULT_BLOG_CONFIG


@router.put("/blog/config", response_model=BlogConfig)
def admin_update_blog_config(data: BlogConfig, db: Session = Depends(get_db)):
    payload = data.model_dump()
    setting = db.get(SiteSetting, "blog")
    if setting:
        setting.value = payload
    else:
        setting = SiteSetting(key="blog", value=payload)
        db.add(setting)
    db.commit()
    return payload
