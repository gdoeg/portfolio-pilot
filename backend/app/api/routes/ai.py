"""
AI insights routes.

All business logic lives in :mod:`app.services.ai`.  This module only handles
HTTP concerns: request parsing, response serialisation, and authentication.
"""

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field
from typing import Optional

from app.services.ai import PortfolioInsightInput, generate_portfolio_insights, generate_copilot_response
from app.utils.security import get_current_user

router = APIRouter()


# ---------------------------------------------------------------------------
# Request / response schemas
# ---------------------------------------------------------------------------

class TopHolding(BaseModel):
    symbol: str
    weight: float = Field(..., ge=0.0, le=1.0)


class PortfolioInsightRequest(BaseModel):
    total_value: float = Field(..., ge=0.0)
    total_unrealized_gain_loss: float
    daily_change_percent: Optional[float] = None
    top_holdings: list[TopHolding] = Field(default_factory=list)
    allocation: dict[str, float] = Field(default_factory=dict)


class PortfolioInsightResponse(BaseModel):
    summary: str
    provider: str
    used_fallback: bool


class PortfolioSummary(BaseModel):
    total_value: float = Field(..., ge=0.0)
    total_unrealized_gain_loss: float
    daily_change_percent: Optional[float] = None
    top_holdings: list[TopHolding] = Field(default_factory=list)
    allocation: dict[str, float] = Field(default_factory=dict)


class CopilotRequest(BaseModel):
    question: str = Field(..., min_length=1)
    portfolio: PortfolioSummary


class CopilotResponse(BaseModel):
    response: str


# ---------------------------------------------------------------------------
# Endpoint
# ---------------------------------------------------------------------------

@router.post(
    "/insights",
    response_model=PortfolioInsightResponse,
    summary="Generate AI portfolio summary",
)
def get_portfolio_insights(
    payload: PortfolioInsightRequest,
    current_user=Depends(get_current_user),
) -> PortfolioInsightResponse:
    """Generate a human-readable AI summary for the provided portfolio data.

    Delegates entirely to :func:`app.services.ai.generate_portfolio_insights`.
    Returns a fallback deterministic summary when the AI provider is unavailable.
    """
    data = PortfolioInsightInput(
        total_value=payload.total_value,
        total_unrealized_gain_loss=payload.total_unrealized_gain_loss,
        daily_change_percent=payload.daily_change_percent,
        top_holdings=[h.model_dump() for h in payload.top_holdings],
        allocation=payload.allocation,
    )

    result = generate_portfolio_insights(data)
    return PortfolioInsightResponse(**result)


@router.post(
    "/analyze",
    response_model=CopilotResponse,
    summary="Ask the AI copilot a portfolio question",
)
def analyze_portfolio(
    payload: CopilotRequest,
    current_user=Depends(get_current_user),
) -> CopilotResponse:
    """Answer a free-form investing question with portfolio context.

    Accepts a natural-language question and structured portfolio data.
    Returns a concise, actionable response from the AI copilot.
    Falls back to a deterministic rule-based answer when the AI provider is unavailable.
    """
    p = payload.portfolio
    data = PortfolioInsightInput(
        total_value=p.total_value,
        total_unrealized_gain_loss=p.total_unrealized_gain_loss,
        daily_change_percent=p.daily_change_percent,
        top_holdings=[h.model_dump() for h in p.top_holdings],
        allocation=p.allocation,
    )

    result = generate_copilot_response(payload.question, data)
    return CopilotResponse(response=result["response"])
