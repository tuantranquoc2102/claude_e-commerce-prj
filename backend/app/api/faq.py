from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.core.i18n import apply_translation, normalize_locale
from app.db.session import get_db
from app.models.faq import FAQCategory, FAQItem
from app.schemas.faq import FAQCategoryWithItemsOut, FAQItemOut

router = APIRouter(prefix="/faq", tags=["faq"])

CAT_FIELDS = ("name", "description")
ITEM_FIELDS = ("question", "answer")


@router.get("", response_model=list[FAQCategoryWithItemsOut])
def list_faq(
    db: Session = Depends(get_db),
    lang: str | None = Query(None),
):
    locale = normalize_locale(lang)
    cats = (
        db.query(FAQCategory)
        .order_by(FAQCategory.position.asc(), FAQCategory.id.asc())
        .all()
    )
    out: list[FAQCategoryWithItemsOut] = []
    for c in cats:
        items_out = [
            apply_translation(FAQItemOut.model_validate(i), locale, ITEM_FIELDS)
            for i in c.items
            if i.is_published
        ]
        cat_out = FAQCategoryWithItemsOut.model_validate(c)
        apply_translation(cat_out, locale, CAT_FIELDS)
        cat_out.items = items_out
        if cat_out.items:
            out.append(cat_out)
    return out


@router.get("/{slug}", response_model=FAQCategoryWithItemsOut)
def get_faq_category(
    slug: str,
    db: Session = Depends(get_db),
    lang: str | None = Query(None),
):
    locale = normalize_locale(lang)
    cat = db.query(FAQCategory).filter(FAQCategory.slug == slug).first()
    if not cat:
        raise HTTPException(status_code=404, detail="Category not found")
    out = FAQCategoryWithItemsOut.model_validate(cat)
    apply_translation(out, locale, CAT_FIELDS)
    out.items = [
        apply_translation(FAQItemOut.model_validate(i), locale, ITEM_FIELDS)
        for i in cat.items
        if i.is_published
    ]
    return out
