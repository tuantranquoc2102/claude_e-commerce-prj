from urllib.parse import quote

from app.core.config import settings


def to_vnd(amount_usd: float) -> int:
    return max(1000, int(round(amount_usd * settings.USD_TO_VND_RATE)))


def build_qr(amount_vnd: int, content: str, template: str = "compact2") -> dict:
    safe_content = quote(content)
    safe_name = quote(settings.BANK_ACCOUNT_NAME)
    image_url = (
        f"https://img.vietqr.io/image/"
        f"{settings.BANK_BIN}-{settings.BANK_ACCOUNT_NUMBER}-{template}.png"
        f"?amount={amount_vnd}&addInfo={safe_content}&accountName={safe_name}"
    )
    return {
        "image_url": image_url,
        "bank_name": settings.BANK_NAME,
        "bank_bin": settings.BANK_BIN,
        "account_number": settings.BANK_ACCOUNT_NUMBER,
        "account_name": settings.BANK_ACCOUNT_NAME,
        "amount_vnd": amount_vnd,
        "transfer_content": content,
    }
