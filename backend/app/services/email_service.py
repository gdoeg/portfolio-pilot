import logging

import resend

from app.core.config import settings

logger = logging.getLogger(__name__)


def _fmt_usd(value: float) -> str:
    return f"${value:,.2f}"


def send_alert_email(user_email: str, symbol: str, target_price: float, current_price: float) -> bool:
    """Send a transactional email when a price alert is triggered."""
    if not settings.email_api_key:
        logger.warning("EMAIL_API_KEY is not configured; skipping alert email for %s.", user_email)
        return False

    resend.api_key = settings.email_api_key

    price_direction = "above" if current_price >= target_price else "below"
    subject = f"Price alert triggered for {symbol}"
    headline = f"{symbol} has reached your target price of {_fmt_usd(target_price)}"
    text_body = (
        f"{headline}.\n\n"
        f"Current price: {_fmt_usd(current_price)}\n"
        f"Target price: {_fmt_usd(target_price)}\n"
        f"Direction: {price_direction}\n"
    )
    html_body = f"""
    <div style=\"font-family: Arial, sans-serif; line-height: 1.6; color: #0f172a;\">
      <h2 style=\"margin-bottom: 12px;\">Price Alert Triggered</h2>
      <p style=\"margin: 0 0 12px;\">{headline}.</p>
      <ul style=\"padding-left: 18px; margin: 0 0 12px;\">
        <li><strong>Stock:</strong> {symbol}</li>
        <li><strong>Target price:</strong> {_fmt_usd(target_price)}</li>
        <li><strong>Current price:</strong> {_fmt_usd(current_price)}</li>
      </ul>
      <p style=\"margin: 0; color: #475569;\">Portfolio Pilot marked this alert as triggered and will not send it again.</p>
    </div>
    """

    params: resend.Emails.SendParams = {
        "from": settings.email_from,
        "to": [user_email],
        "subject": subject,
        "html": html_body,
        "text": text_body,
    }
    resend.Emails.send(params)
    logger.info("Sent alert email to %s for %s", user_email, symbol)
    return True