from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.core.i18n import apply_translation, normalize_locale
from app.db.session import get_db
from app.models.blog import BlogPost
from app.models.site_setting import SiteSetting
from app.schemas.blog import (
    BlogConfig,
    BlogPostListItem,
    BlogPostOut,
)

router = APIRouter(prefix="/blog", tags=["blog"])

POST_FIELDS = ("title", "excerpt", "content")
LIST_FIELDS = ("title", "excerpt")

DEFAULT_BLOG_CONFIG: dict = {
    "layout": "card",
    "title": "Blog",
    "subtitle": "",
    "page_size": 12,
}


def _get_blog_config(db: Session) -> dict:
    setting = db.get(SiteSetting, "blog")
    return setting.value if setting else DEFAULT_BLOG_CONFIG


@router.get("/config", response_model=BlogConfig)
def get_blog_config(db: Session = Depends(get_db)):
    return _get_blog_config(db)


@router.get("", response_model=list[BlogPostListItem])
def list_blog_posts(
    db: Session = Depends(get_db),
    lang: str | None = Query(None),
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
):
    locale = normalize_locale(lang)
    rows = (
        db.query(BlogPost)
        .filter(BlogPost.is_published.is_(True))
        .order_by(
            BlogPost.published_at.desc().nullslast(),
            BlogPost.created_at.desc(),
        )
        .offset(offset)
        .limit(limit)
        .all()
    )
    out: list[BlogPostListItem] = []
    for r in rows:
        item = BlogPostListItem.model_validate(r)
        apply_translation(item, locale, LIST_FIELDS)
        out.append(item)
    return out


@router.get("/{slug}", response_model=BlogPostOut)
def get_blog_post(
    slug: str,
    db: Session = Depends(get_db),
    lang: str | None = Query(None),
):
    post = (
        db.query(BlogPost)
        .filter(BlogPost.slug == slug, BlogPost.is_published.is_(True))
        .first()
    )
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
    out = BlogPostOut.model_validate(post)
    apply_translation(out, normalize_locale(lang), POST_FIELDS)
    return out
