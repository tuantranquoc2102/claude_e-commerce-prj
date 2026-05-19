import smtplib
from email.message import EmailMessage

from app.core.config import settings


def send_email(to: str, subject: str, html_body: str) -> None:
    msg = EmailMessage()
    msg["Subject"] = subject
    msg["From"] = settings.FROM_EMAIL
    msg["To"] = to
    msg.set_content("This email requires an HTML-capable client.")
    msg.add_alternative(html_body, subtype="html")
    try:
        with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=10) as smtp:
            smtp.send_message(msg)
    except Exception as exc:
        print(f"[email] failed to send to {to}: {exc}")


def verification_email_html(full_name: str, verify_url: str) -> str:
    return f"""
    <div style="font-family:Inter,Arial,sans-serif;background:#F8FAFC;padding:32px">
      <div style="max-width:560px;margin:auto;background:#FFFFFF;border-radius:12px;overflow:hidden;border:1px solid #E2E8F0">
        <div style="background:linear-gradient(135deg,#0A2540,#1E3A8A);padding:24px;color:#FFFFFF">
          <h1 style="margin:0;font-size:22px">Ocean Store</h1>
          <p style="margin:6px 0 0;opacity:0.85">Confirm your email</p>
        </div>
        <div style="padding:28px">
          <p>Hi {full_name},</p>
          <p>Click the button below to verify your email address. The link expires in 24 hours.</p>
          <p style="text-align:center;margin:28px 0">
            <a href="{verify_url}" style="display:inline-block;background:#0A2540;color:#FFFFFF;text-decoration:none;padding:12px 28px;border-radius:8px;font-weight:600">
              Verify email
            </a>
          </p>
          <p style="font-size:12px;color:#64748B">If the button doesn't work, paste this link into your browser:<br><a href="{verify_url}" style="color:#0369A1">{verify_url}</a></p>
          <p style="font-size:12px;color:#64748B">If you didn't request this, ignore this email.</p>
        </div>
      </div>
    </div>
    """


def order_confirmation_html(order_id: int, total: float, items: list, download_links: list[str]) -> str:
    rows = "".join(
        f"<tr><td style='padding:8px;border-bottom:1px solid #E2E8F0'>{i.product_name}</td>"
        f"<td style='padding:8px;border-bottom:1px solid #E2E8F0;text-align:center'>{i.quantity}</td>"
        f"<td style='padding:8px;border-bottom:1px solid #E2E8F0;text-align:right'>${float(i.unit_price):.2f}</td></tr>"
        for i in items
    )
    downloads = ""
    if download_links:
        links = "".join(f"<li><a href='{u}' style='color:#0A2540'>{u}</a></li>" for u in download_links)
        downloads = (
            f"<h3 style='color:#0A2540'>Your digital downloads</h3>"
            f"<ul>{links}</ul>"
            f"<p style='color:#475569;font-size:13px'>Links require login. Available in your Orders page anytime.</p>"
        )
    return f"""
    <div style="font-family:Inter,Arial,sans-serif;background:#F8FAFC;padding:32px">
      <div style="max-width:600px;margin:auto;background:#FFFFFF;border-radius:12px;overflow:hidden;border:1px solid #E2E8F0">
        <div style="background:linear-gradient(135deg,#0A2540,#1E3A8A);padding:24px;color:#FFFFFF">
          <h1 style="margin:0;font-size:22px">Ocean Store</h1>
          <p style="margin:6px 0 0;opacity:0.85">Thanks for your order!</p>
        </div>
        <div style="padding:24px">
          <p>Order <strong>#{order_id}</strong> has been confirmed.</p>
          <table style="width:100%;border-collapse:collapse">
            <thead><tr style="background:#F1F5F9">
              <th style="padding:8px;text-align:left">Item</th>
              <th style="padding:8px">Qty</th>
              <th style="padding:8px;text-align:right">Price</th>
            </tr></thead>
            <tbody>{rows}</tbody>
          </table>
          <p style="text-align:right;font-size:18px;color:#0A2540;margin-top:16px">
            <strong>Total: ${total:.2f}</strong>
          </p>
          {downloads}
        </div>
        <div style="background:#F1F5F9;padding:16px;text-align:center;color:#64748B;font-size:12px">
          Ocean Store - flowing with the tide
        </div>
      </div>
    </div>
    """
