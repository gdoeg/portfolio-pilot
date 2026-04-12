from __future__ import annotations

from datetime import datetime, timezone
from uuid import UUID

from fastapi import status
from sqlalchemy.orm import Session

from app.models.portfolio import Portfolio
from app.models.transaction import Transaction, TransactionType
from app.models.user import User
from app.services.market_data import MarketDataError, get_stock_quote


class TradeExecutionError(Exception):
    def __init__(self, detail: str, status_code: int = status.HTTP_400_BAD_REQUEST):
        super().__init__(detail)
        self.detail = detail
        self.status_code = status_code


def get_portfolio_for_user(db: Session, portfolio_id: UUID, user_id: UUID) -> Portfolio | None:
    return (
        db.query(Portfolio)
        .filter(Portfolio.id == portfolio_id, Portfolio.user_id == user_id)
        .first()
    )


def get_position_quantity(db: Session, portfolio_id: UUID, symbol: str) -> int:
    normalized_symbol = symbol.upper().strip()
    transactions = (
        db.query(Transaction)
        .filter(
            Transaction.portfolio_id == portfolio_id,
            Transaction.symbol == normalized_symbol,
        )
        .all()
    )

    return sum(
        transaction.quantity if transaction.transaction_type == TransactionType.buy else -transaction.quantity
        for transaction in transactions
    )


def resolve_execution_price(symbol: str, fallback_price: float | None = None) -> float:
    quote = get_stock_quote(symbol.upper().strip())
    if quote and quote.get("price"):
        return float(quote["price"])
    if fallback_price is not None:
        return float(fallback_price)
    raise TradeExecutionError(f"Unable to determine a trade price for {symbol.upper().strip()}.")


def execute_paper_trade(
    db: Session,
    *,
    user: User,
    portfolio: Portfolio,
    symbol: str,
    transaction_type: TransactionType,
    quantity: int,
    price_per_share: float | None = None,
    transaction_date: datetime | None = None,
) -> Transaction:
    normalized_symbol = symbol.upper().strip()
    execution_price = resolve_execution_price(normalized_symbol, price_per_share)
    trade_value = round(execution_price * quantity, 2)

    if transaction_type == TransactionType.buy:
        if user.cash_balance < trade_value:
            raise TradeExecutionError("Insufficient cash balance for this trade.")
        user.cash_balance = round(user.cash_balance - trade_value, 2)
    else:
        owned_shares = get_position_quantity(db, portfolio.id, normalized_symbol)
        if owned_shares < quantity:
            raise TradeExecutionError("Insufficient shares for this sale.")
        user.cash_balance = round(user.cash_balance + trade_value, 2)

    transaction = Transaction(
        portfolio_id=portfolio.id,
        symbol=normalized_symbol,
        transaction_type=transaction_type,
        quantity=quantity,
        price_per_share=execution_price,
        transaction_date=transaction_date or datetime.now(timezone.utc),
    )

    db.add(transaction)
    db.add(user)
    db.commit()
    db.refresh(transaction)
    db.refresh(user)
    return transaction