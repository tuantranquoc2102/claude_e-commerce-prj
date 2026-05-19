from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.core.i18n import apply_translation, normalize_locale
from app.db.session import get_db
from app.models.category import Category
from app.schemas.category import CategoryOut

router = APIRouter(prefix="/categories", tags=["categories"])

FIELDS = ("name", "description")


def _depth(cat: Category, max_iter: int = 10) -> int:
    depth = 1
    current = cat.parent
    seen = {cat.id}
    while current and depth < max_iter:
        if current.id in seen:
            break
        seen.add(current.id)
        depth += 1
        current = current.parent
    return depth


def _serialize(cat: Category, locale: str) -> CategoryOut:
    out = CategoryOut.model_validate(cat)
    out.depth = _depth(cat)
    apply_translation(out, locale, FIELDS)
    return out


@router.get("", response_model=list[CategoryOut])
def list_categories(
    db: Session = Depends(get_db),
    lang: str | None = Query(None),
    parent_id: int | None = Query(None, description="Filter by parent id"),
    top_level_only: bool = Query(False, description="Only categories with no parent"),
):
    locale = normalize_locale(lang)
    query = db.query(Category)
    if top_level_only:
        query = query.filter(Category.parent_id.is_(None))
    elif parent_id is not None:
        query = query.filter(Category.parent_id == parent_id)
    rows = query.order_by(Category.position.asc(), Category.name.asc()).all()
    return [_serialize(c, locale) for c in rows]


@router.get("/{slug}", response_model=CategoryOut)
def get_category(
    slug: str,
    db: Session = Depends(get_db),
    lang: str | None = Query(None),
):
    cat = db.query(Category).filter(Category.slug == slug).first()
    if not cat:
        raise HTTPException(status_code=404, detail="Category not found")
    return _serialize(cat, normalize_locale(lang))


def collect_descendant_ids(db: Session, root: Category, max_depth: int = 6) -> list[int]:
    ids = [root.id]
    frontier = [root.id]
    visited = {root.id}
    for _ in range(max_depth):
        if not frontier:
            break
        children = (
            db.query(Category.id, Category.parent_id)
            .filter(Category.parent_id.in_(frontier))
            .all()
        )
        next_frontier: list[int] = []
        for cid, _pid in children:
            if cid in visited:
                continue
            visited.add(cid)
            ids.append(cid)
            next_frontier.append(cid)
        frontier = next_frontier
    return ids
