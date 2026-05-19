import base64
import httpx
from fastapi import HTTPException

from app.core.config import settings


async def _get_access_token() -> str:
    if not settings.PAYPAL_CLIENT_ID or not settings.PAYPAL_CLIENT_SECRET:
        raise HTTPException(status_code=500, detail="PayPal credentials are not configured")
    auth = base64.b64encode(
        f"{settings.PAYPAL_CLIENT_ID}:{settings.PAYPAL_CLIENT_SECRET}".encode()
    ).decode()
    async with httpx.AsyncClient(timeout=30) as client:
        resp = await client.post(
            f"{settings.paypal_api_base}/v1/oauth2/token",
            headers={
                "Authorization": f"Basic {auth}",
                "Content-Type": "application/x-www-form-urlencoded",
            },
            data={"grant_type": "client_credentials"},
        )
    if resp.status_code != 200:
        raise HTTPException(status_code=502, detail=f"PayPal auth failed: {resp.text}")
    return resp.json()["access_token"]


async def create_order(amount: float, currency: str = "USD", reference_id: str | None = None) -> dict:
    token = await _get_access_token()
    payload = {
        "intent": "CAPTURE",
        "purchase_units": [
            {
                "amount": {"currency_code": currency, "value": f"{amount:.2f}"},
                "reference_id": reference_id or "default",
            }
        ],
        "application_context": {
            "brand_name": "Ocean Store",
            "user_action": "PAY_NOW",
            "return_url": f"{settings.FRONTEND_URL}/checkout/success",
            "cancel_url": f"{settings.FRONTEND_URL}/checkout/cancel",
        },
    }
    async with httpx.AsyncClient(timeout=30) as client:
        resp = await client.post(
            f"{settings.paypal_api_base}/v2/checkout/orders",
            headers={"Authorization": f"Bearer {token}", "Content-Type": "application/json"},
            json=payload,
        )
    if resp.status_code not in (200, 201):
        raise HTTPException(status_code=502, detail=f"PayPal create failed: {resp.text}")
    return resp.json()


async def capture_order(paypal_order_id: str) -> dict:
    token = await _get_access_token()
    async with httpx.AsyncClient(timeout=30) as client:
        resp = await client.post(
            f"{settings.paypal_api_base}/v2/checkout/orders/{paypal_order_id}/capture",
            headers={"Authorization": f"Bearer {token}", "Content-Type": "application/json"},
        )
    if resp.status_code not in (200, 201):
        raise HTTPException(status_code=502, detail=f"PayPal capture failed: {resp.text}")
    return resp.json()
