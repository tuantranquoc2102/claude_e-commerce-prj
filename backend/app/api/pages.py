from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.core.i18n import apply_translation, normalize_locale, resolve_sections_for_locale
from app.db.session import get_db
from app.models.page import Page
from app.schemas.page import PageMenuOut, PageOut

router = APIRouter(prefix="/pages", tags=["pages"])

MAX_DEPTH = 4
PAGE_FIELDS = ("title", "subtitle", "content")


def _depth(page: Page, db: Session) -> int:
    depth = 1
    current = page.parent
    seen = {page.id}
    while current and depth < MAX_DEPTH + 1:
        if current.id in seen:
            break
        seen.add(current.id)
        depth += 1
        current = current.parent
    return depth


@router.get("/menu", response_model=list[PageMenuOut])
def menu(
    db: Session = Depends(get_db),
    lang: str | None = Query(None),
):
    locale = normalize_locale(lang)
    rows = (
        db.query(Page)
        .filter(Page.show_in_menu.is_(True), Page.is_published.is_(True))
        .order_by(Page.position.asc(), Page.id.asc())
        .all()
    )
    nodes: dict[int, dict] = {}
    for p in rows:
        title = p.title
        bucket = (p.translations or {}).get(locale) if locale != "en" else None
        if bucket and bucket.get("title"):
            title = bucket["title"]
        nodes[p.id] = {"id": p.id, "title": title, "slug": p.slug, "children": []}
    roots: list[dict] = []
    for p in rows:
        node = nodes[p.id]
        if p.parent_id and p.parent_id in nodes:
            nodes[p.parent_id]["children"].append(node)
        else:
            roots.append(node)
    return roots


@router.get("/{slug}", response_model=PageOut)
def get_page(
    slug: str,
    db: Session = Depends(get_db),
    lang: str | None = Query(None),
):
    page = (
        db.query(Page)
        .filter(Page.slug == slug, Page.is_published.is_(True))
        .first()
    )
    if not page:
        raise HTTPException(status_code=404, detail="Page not found")
    out = PageOut.model_validate(page)
    out.depth = _depth(page, db)
    locale = normalize_locale(lang)
    apply_translation(out, locale, PAGE_FIELDS)
    resolved = resolve_sections_for_locale(
        [s.model_dump() if hasattr(s, "model_dump") else s for s in (out.sections or [])],
        locale,
    )
    out.sections = resolved  # type: ignore[assignment]
    return out
