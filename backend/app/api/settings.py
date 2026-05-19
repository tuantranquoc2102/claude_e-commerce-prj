import copy

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.i18n import normalize_locale, resolve_sections_for_locale
from app.db.session import get_db
from app.db.seed import DEFAULT_FOOTER, DEFAULT_HOME
from app.models.site_setting import SiteSetting
from app.schemas.site_setting import FooterConfig, HomeConfig

router = APIRouter(prefix="/settings", tags=["settings"])


def _resolve_home_for_locale(home_value: dict, locale: str) -> dict:
    """Merge `config.translations[locale]` keys into each section's config,
    then strip the translations bucket from the output."""
    out = copy.deepcopy(home_value)
    out["sections"] = resolve_sections_for_locale(out.get("sections", []), locale)
    return out


@router.get("/footer", response_model=FooterConfig)
def get_footer(db: Session = Depends(get_db)):
    setting = db.get(SiteSetting, "footer")
    if setting:
        return setting.value
    return DEFAULT_FOOTER


@router.get("/home", response_model=HomeConfig)
def get_home(
    db: Session = Depends(get_db),
    lang: str | None = Query(None),
):
    setting = db.get(SiteSetting, "home")
    raw = setting.value if setting else DEFAULT_HOME
    return _resolve_home_for_locale(raw, normalize_locale(lang))
