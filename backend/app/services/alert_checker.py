"""
Background alert checker service.

Polls active (untriggered) price alerts every POLL_INTERVAL_SECONDS seconds.
When the current price satisfies an alert's condition the alert is marked as
triggered so the frontend can surface the notification to the user.
"""

import logging
import threading
import time

from app.core.database import SessionLocal
from app.models.alert import Alert
from app.services.market_data import get_stock_price

logger = logging.getLogger(__name__)

POLL_INTERVAL_SECONDS = 60


def _check_alerts() -> None:
    """Check all untriggered alerts against the current market price."""
    db = SessionLocal()
    try:
        pending = db.query(Alert).filter(Alert.triggered.is_(False)).all()
        if not pending:
            return

        # Gather unique symbols to minimize API calls.
        symbols = {alert.symbol for alert in pending}
        prices: dict[str, float | None] = {}
        for symbol in symbols:
            prices[symbol] = get_stock_price(symbol)

        for alert in pending:
            price = prices.get(alert.symbol)
            if price is None:
                continue

            triggered = (
                alert.direction == "above" and price >= alert.target_price
            ) or (
                alert.direction == "below" and price <= alert.target_price
            )

            if triggered:
                alert.triggered = True
                logger.info(
                    "Alert triggered: %s %s %.4f (current price %.4f)",
                    alert.symbol,
                    alert.direction,
                    alert.target_price,
                    price,
                )

        db.commit()
    except Exception:
        logger.exception("Error while checking alerts")
        db.rollback()
    finally:
        db.close()


def _run_loop() -> None:
    """Background loop that runs _check_alerts at a fixed interval."""
    logger.info("Alert checker started (interval=%ds)", POLL_INTERVAL_SECONDS)
    while True:
        try:
            _check_alerts()
        except Exception:
            logger.exception("Unhandled error in alert checker loop")
        time.sleep(POLL_INTERVAL_SECONDS)


def start_alert_checker() -> None:
    """Spawn a daemon thread that periodically checks price alerts."""
    thread = threading.Thread(target=_run_loop, daemon=True, name="alert-checker")
    thread.start()
