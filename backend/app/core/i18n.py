"""i18n helpers.

Pattern:
- Each translatable entity stores `translations` as JSONB:
    {"vi": {"name": "...", "description": "..."}, "ja": {...}}
- Public list/get endpoints accept `?lang=` query param.
- `apply_translation(obj, locale, fields)` overwrites the named fields on `obj`
  with translated values when present, falling back to base column otherwise.

Adding a new language:
- Add the locale code to SUPPORTED_LOCALES below (e.g. "ja").
- Frontend: add a dict file under src/i18n/dicts/ and register it in i18n/index.tsx.
- Admin can immediately fill translations through the existing admin forms.

Adding translations to a new entity:
- Add `translations: Mapped[dict] = mapped_column(JSONB, default=dict, server_default='{}')` on the model
- Migrate (ALTER TABLE ... ADD COLUMN translations JSONB NOT NULL DEFAULT '{}'::jsonb)
- Add `translations: dict = {}` field to schemas (Base/Create/Update/Out)
- In the public endpoint serializer, call `apply_translation(out, lang, ["name", "description"])`
"""
import copy
from typing import Any, Iterable

DEFAULT_LOCALE = "en"
SUPPORTED_LOCALES = ("en", "vi")


def normalize_locale(locale: str | None) -> str:
    if not locale:
        return DEFAULT_LOCALE
    code = locale.lower().split("-")[0]
    if code in SUPPORTED_LOCALES:
        return code
    return DEFAULT_LOCALE


def apply_translation(obj: Any, locale: str | None, fields: Iterable[str]) -> Any:
    """Overwrite `fields` on `obj` with translated values if available.

    Works on Pydantic models (mutable via setattr) and SQLAlchemy ORM rows.
    Translations live on `obj.translations` (a dict keyed by locale code).
    """
    if not locale or locale == DEFAULT_LOCALE:
        return obj
    translations = getattr(obj, "translations", None) or {}
    bucket = translations.get(locale)
    if not bucket:
        return obj
    for f in fields:
        value = bucket.get(f)
        if value is not None and value != "":
            try:
                setattr(obj, f, value)
            except (AttributeError, TypeError):
                pass
    return obj


def resolve_sections_for_locale(sections: list[dict] | None, locale: str) -> list[dict]:
    """Merge each section's `config.translations[locale]` into its `config`,
    then strip the translations bucket. Returns a deep copy."""
    if not sections:
        return []
    out = copy.deepcopy(sections)
    for section in out:
        cfg = section.get("config", {}) or {}
        translations = cfg.pop("translations", {}) or {}
        if locale and locale != DEFAULT_LOCALE:
            bucket = translations.get(locale) or {}
            for k, v in bucket.items():
                if v not in (None, "", []):
                    cfg[k] = v
        section["config"] = cfg
    return out
