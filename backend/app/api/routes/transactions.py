from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.core.database import get_db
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