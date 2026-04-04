"""
Portfolio API routes.

Endpoints:
    GET  /api/portfolios/                      – list portfolios for the current user
    POST /api/portfolios/                      – create a new portfolio
    GET  /api/portfolios/{portfolio_id}/performance – compute live portfolio performance
"""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from uuid import UUID

from app.core.database import get_db
from app.models.portfolio import Portfolio
from app.schemas.portfolio import PortfolioCreate, PortfolioRead, PortfolioPerformance
from app.services.portfolio import compute_portfolio_performance
from app.utils.security import get_current_user

router = APIRouter()


@router.get("/", response_model=list[PortfolioRead])
def list_portfolios(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    """Return all portfolios owned by the authenticated user."""
    return (
        db.query(Portfolio)
        .filter(Portfolio.user_id == current_user.id)
        .all()
    )


@router.post("/", response_model=PortfolioRead, status_code=status.HTTP_201_CREATED)
def create_portfolio(
    payload: PortfolioCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    """Create a new portfolio for the authenticated user."""
    portfolio = Portfolio(name=payload.name, user_id=current_user.id)
    db.add(portfolio)
    db.commit()
    db.refresh(portfolio)
    return portfolio


@router.get("/{portfolio_id}/performance", response_model=PortfolioPerformance)
def get_portfolio_performance(
    portfolio_id: UUID,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    """Compute and return live performance metrics for a portfolio.

    Prices are fetched from Alpha Vantage in real time.  Symbols whose price
    cannot be retrieved will have ``current_price``, ``current_value``, and
    ``unrealized_gain_loss`` set to ``null``.
    """
    portfolio = (
        db.query(Portfolio)
        .filter(
            Portfolio.id == portfolio_id,
            Portfolio.user_id == current_user.id,
        )
        .first()
    )

    if not portfolio:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Portfolio not found.",
        )

    performance = compute_portfolio_performance(str(portfolio_id), db)
    return performance