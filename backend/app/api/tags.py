from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.core.i18n import apply_translation, normalize_locale
from app.db.session import get_db
from app.models.tag import Tag
from app.schemas.tag import TagOut

router = APIRouter(prefix="/tags", tags=["tags"])

FIELDS = ("name",)


@router.get("", response_model=list[TagOut])
def list_tags(
    db: Session = Depends(get_db),
    lang: str | None = Query(None),
):
    locale = normalize_locale(lang)
    rows = db.query(Tag).order_by(Tag.name).all()
    return [apply_translation(TagOut.model_validate(t), locale, FIELDS) for t in rows]


@router.get("/{slug}", response_model=TagOut)
def get_tag(
    slug: str,
    db: Session = Depends(get_db),
    lang: str | None = Query(None),
):
    tag = db.query(Tag).filter(Tag.slug == slug).first()
    if not tag:
        raise HTTPException(status_code=404, detail="Tag not found")
    return apply_translation(TagOut.model_validate(tag), normalize_locale(lang), FIELDS)
