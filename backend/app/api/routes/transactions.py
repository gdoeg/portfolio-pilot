from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.portfolio import Portfolio
from app.models.transaction import Transaction
from app.schemas.portfolio import PortfolioPerformance
from app.schemas.transaction import TransactionCreate, TransactionRead
from app.services.market_data import MarketDataError
from app.services.portfolio import compute_portfolio_performance
from app.services.transactions import TradeExecutionError, execute_paper_trade, get_portfolio_for_user
from app.utils.security import get_current_user

router = APIRouter()


class TransactionExecutionResponse(BaseModel):
	transaction: TransactionRead
	cash_balance: float
	portfolio_performance: PortfolioPerformance


@router.get("/", response_model=list[TransactionRead])
def list_transactions(
	portfolio_id: UUID | None = None,
	db: Session = Depends(get_db),
	current_user=Depends(get_current_user),
):
	if portfolio_id is not None:
		portfolio = get_portfolio_for_user(db, portfolio_id, current_user.id)
		if portfolio is None:
			raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Portfolio not found.")

	query = (
		db.query(Transaction)
		.join(Portfolio, Transaction.portfolio_id == Portfolio.id)
		.filter(Portfolio.user_id == current_user.id)
	)

	if portfolio_id is not None:
		query = query.filter(Transaction.portfolio_id == portfolio_id)

	return query.order_by(Transaction.transaction_date.asc(), Transaction.created_at.asc()).all()


@router.post("/", response_model=TransactionExecutionResponse, status_code=status.HTTP_201_CREATED)
def create_transaction(
	payload: TransactionCreate,
	db: Session = Depends(get_db),
	current_user=Depends(get_current_user),
):
	portfolio = get_portfolio_for_user(db, payload.portfolio_id, current_user.id)
	if portfolio is None:
		raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Portfolio not found.")

	try:
		transaction = execute_paper_trade(
			db,
			user=current_user,
			portfolio=portfolio,
			symbol=payload.symbol,
			transaction_type=payload.transaction_type,
			quantity=payload.quantity,
			price_per_share=payload.price_per_share,
			transaction_date=payload.transaction_date,
		)
	except TradeExecutionError as exc:
		raise HTTPException(status_code=exc.status_code, detail=exc.detail) from exc
	except MarketDataError as exc:
		raise HTTPException(status_code=exc.status_code, detail=exc.detail) from exc

	return TransactionExecutionResponse(
		transaction=TransactionRead.model_validate(transaction),
		cash_balance=current_user.cash_balance,
		portfolio_performance=PortfolioPerformance.model_validate(
			compute_portfolio_performance(portfolio.id, db)
		),
	)