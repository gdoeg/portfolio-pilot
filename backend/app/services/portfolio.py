"""
Portfolio service: computes per-symbol and portfolio-level performance metrics.

Uses transactions as the sole source of truth.  Real-time prices are
fetched via market_data.get_stock_price() – this module never calls
Alpha Vantage directly, keeping calculation logic decoupled from I/O.
"""

import logging
from typing import Optional
from uuid import UUID
from sqlalchemy.orm import Session

from app.models.portfolio import Portfolio
from app.models.transaction import Transaction, TransactionType
from app.services.market_data import get_stock_price

logger = logging.getLogger(__name__)
DEFAULT_PORTFOLIO_NAME = "My Portfolio"


def get_user_portfolios(db: Session, user_id: UUID) -> list[Portfolio]:
    return (
        db.query(Portfolio)
        .filter(Portfolio.user_id == user_id)
        .order_by(Portfolio.created_at.asc())
        .all()
    )


def create_user_portfolio(
    db: Session,
    user_id: UUID,
    name: str = DEFAULT_PORTFOLIO_NAME,
    *,
    commit: bool = True,
) -> Portfolio:
    portfolio = Portfolio(name=name, user_id=user_id)
    db.add(portfolio)
    db.flush()

    if commit:
        db.commit()
        db.refresh(portfolio)

    return portfolio


def get_or_create_default_portfolio(db: Session, user_id: UUID) -> Portfolio:
    portfolio = (
        db.query(Portfolio)
        .filter(Portfolio.user_id == user_id)
        .order_by(Portfolio.created_at.asc())
        .first()
    )

    if portfolio is not None:
        return portfolio

    return create_user_portfolio(db, user_id)


def compute_portfolio_performance(portfolio_id: UUID, db: Session) -> dict:
    """Compute per-symbol and portfolio-level performance for *portfolio_id*.

    Per-symbol metrics:
        - shares: net number of shares held
        - avg_cost: weighted average cost basis per share
        - total_invested: total capital deployed (cost basis * shares)
        - current_price: latest market price (None if unavailable)
        - current_value: current_price * shares (None if price unavailable)
        - unrealized_gain_loss: current_value - total_invested (None if unavailable)

    Symbols with zero net shares (fully exited positions) are excluded.

    Portfolio-level totals:
        - total_invested: sum across all held positions
        - total_current_value: sum across all held positions (None if any price missing)
        - total_unrealized_gain_loss: derived from totals (None if any price missing)

    Returns a dict with keys ``holdings`` (list) and ``totals`` (dict).
    """
    transactions = (
        db.query(Transaction)
        .filter(Transaction.portfolio_id == portfolio_id)
        .order_by(Transaction.transaction_date)
        .all()
    )

    # Aggregate raw shares and cost basis per symbol
    symbol_data: dict[str, dict] = {}

    for txn in transactions:
        sym = txn.symbol.upper()
        if sym not in symbol_data:
            symbol_data[sym] = {"total_shares": 0, "total_cost": 0.0}

        if txn.transaction_type == TransactionType.buy:
            symbol_data[sym]["total_shares"] += txn.quantity
            symbol_data[sym]["total_cost"] += txn.quantity * txn.price_per_share
        elif txn.transaction_type == TransactionType.sell:
            # Reduce shares; cost basis released is proportional to the current average cost.
            # We use the average-cost method to track remaining invested capital.
            current_shares = symbol_data[sym]["total_shares"]
            sell_qty = txn.quantity
            if sell_qty > current_shares:
                logger.warning(
                    "Sell quantity %d for %s exceeds held shares %d; clamping to held amount.",
                    sell_qty, sym, current_shares,
                )
                sell_qty = current_shares
            if current_shares > 0:
                avg_cost = symbol_data[sym]["total_cost"] / current_shares
                symbol_data[sym]["total_cost"] -= avg_cost * sell_qty
            symbol_data[sym]["total_shares"] -= sell_qty

    # Build per-symbol holdings list
    holdings = []
    portfolio_total_invested = 0.0
    portfolio_total_value: Optional[float] = 0.0  # becomes None if any price is missing

    for sym, data in symbol_data.items():
        net_shares = data["total_shares"]

        # Skip fully-exited positions
        if net_shares <= 0:
            continue

        # Use full precision internally; only round at the serialization step below.
        raw_total_invested = data["total_cost"]
        avg_cost = raw_total_invested / net_shares

        current_price = get_stock_price(sym)

        if current_price is not None:
            current_value_raw = current_price * net_shares
            unrealized_raw: Optional[float] = current_value_raw - raw_total_invested
        else:
            logger.warning("Could not fetch price for %s; gain/loss will be None.", sym)
            current_value_raw = None
            unrealized_raw = None

        holdings.append(
            {
                "symbol": sym,
                "shares": net_shares,
                "avg_cost": round(avg_cost, 4),
                "total_invested": round(raw_total_invested, 2),
                "current_price": current_price,
                "current_value": round(current_value_raw, 2) if current_value_raw is not None else None,
                "unrealized_gain_loss": round(unrealized_raw, 2) if unrealized_raw is not None else None,
            }
        )

        portfolio_total_invested += raw_total_invested
        if portfolio_total_value is not None:
            if current_value_raw is not None:
                portfolio_total_value += current_value_raw
            else:
                # Cannot compute a meaningful total if any symbol is missing a price
                portfolio_total_value = None

    total_unrealized = (
        round(portfolio_total_value - portfolio_total_invested, 2)
        if portfolio_total_value is not None
        else None
    )

    return {
        "holdings": holdings,
        "totals": {
            "total_invested": round(portfolio_total_invested, 2),
            "total_current_value": (
                round(portfolio_total_value, 2) if portfolio_total_value is not None else None
            ),
            "total_unrealized_gain_loss": total_unrealized,
        },
    }
