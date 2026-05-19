import hashlib
import hmac
import json
import time
import uuid

import httpx
from fastapi import HTTPException

from app.core.config import settings


def _sign(raw: str) -> str:
    return hmac.new(
        settings.MOMO_SECRET_KEY.encode("utf-8"),
        raw.encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()


def _ensure_configured():
    if not settings.momo_configured:
        raise HTTPException(
            status_code=500,
            detail="MOMO is not configured (set MOMO_PARTNER_CODE/ACCESS_KEY/SECRET_KEY)",
        )


def to_vnd(amount_usd: float) -> int:
    return max(1000, int(round(amount_usd * settings.USD_TO_VND_RATE)))


async def create_payment(
    order_id: int,
    amount_vnd: int,
    order_info: str,
    redirect_url: str,
    ipn_url: str,
) -> dict:
    _ensure_configured()
    request_id = f"req-{order_id}-{int(time.time() * 1000)}-{uuid.uuid4().hex[:6]}"
    momo_order_id = f"order-{order_id}-{int(time.time() * 1000)}"
    extra_data = ""
    request_type = "captureWallet"

    raw = (
        f"accessKey={settings.MOMO_ACCESS_KEY}"
        f"&amount={amount_vnd}"
        f"&extraData={extra_data}"
        f"&ipnUrl={ipn_url}"
        f"&orderId={momo_order_id}"
        f"&orderInfo={order_info}"
        f"&partnerCode={settings.MOMO_PARTNER_CODE}"
        f"&redirectUrl={redirect_url}"
        f"&requestId={request_id}"
        f"&requestType={request_type}"
    )
    signature = _sign(raw)

    payload = {
        "partnerCode": settings.MOMO_PARTNER_CODE,
        "partnerName": "Ocean Store",
        "storeId": "ocean-store",
        "requestId": request_id,
        "amount": amount_vnd,
        "orderId": momo_order_id,
        "orderInfo": order_info,
        "redirectUrl": redirect_url,
        "ipnUrl": ipn_url,
        "lang": "vi",
        "extraData": extra_data,
        "requestType": request_type,
        "signature": signature,
    }

    async with httpx.AsyncClient(timeout=30) as client:
        resp = await client.post(
            f"{settings.momo_api_base}/v2/gateway/api/create",
            headers={"Content-Type": "application/json"},
            content=json.dumps(payload),
        )
    data = resp.json()
    if data.get("resultCode") != 0:
        raise HTTPException(
            status_code=502,
            detail=f"MOMO create failed: {data.get('message')} (code {data.get('resultCode')})",
        )
    return {
        "pay_url": data.get("payUrl"),
        "qr_code_url": data.get("qrCodeUrl"),
        "deeplink": data.get("deeplink"),
        "momo_order_id": momo_order_id,
        "request_id": request_id,
        "raw": data,
    }


async def query_payment(momo_order_id: str) -> dict:
    _ensure_configured()
    request_id = f"q-{int(time.time() * 1000)}-{uuid.uuid4().hex[:6]}"
    raw = (
        f"accessKey={settings.MOMO_ACCESS_KEY}"
        f"&orderId={momo_order_id}"
        f"&partnerCode={settings.MOMO_PARTNER_CODE}"
        f"&requestId={request_id}"
    )
    signature = _sign(raw)
    payload = {
        "partnerCode": settings.MOMO_PARTNER_CODE,
        "requestId": request_id,
        "orderId": momo_order_id,
        "signature": signature,
        "lang": "vi",
    }
    async with httpx.AsyncClient(timeout=30) as client:
        resp = await client.post(
            f"{settings.momo_api_base}/v2/gateway/api/query",
            headers={"Content-Type": "application/json"},
            content=json.dumps(payload),
        )
    return resp.json()
