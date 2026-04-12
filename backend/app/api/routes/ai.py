"""
AI insights routes.

All business logic lives in :mod:`app.services.ai`.  This module only handles
HTTP concerns: request parsing, response serialisation, and authentication.
"""

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session
from typing import Optional

from app.core.database import get_db
from app.models.ai_conversation import Conversation, Message
from app.models.portfolio import Portfolio
from app.models.transaction import TransactionType
from app.schemas.ai_conversation import ConversationHistoryResponse, MessageRead
from app.schemas.portfolio import PortfolioPerformance
from app.schemas.transaction import TransactionRead
from app.services.portfolio import compute_portfolio_performance, get_or_create_default_portfolio, get_user_portfolios
from app.services.ai import PortfolioInsightInput, extract_trade_action, generate_portfolio_insights, generate_copilot_response, generate_guest_copilot_response
from app.services.market_data import MarketDataError
from app.services.transactions import TradeExecutionError, execute_paper_trade, get_position_quantity
from app.utils.security import get_current_user

router = APIRouter()
CONTEXT_MESSAGE_LIMIT = 12
HISTORY_MESSAGE_LIMIT = 50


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

class ExecutedTradeResponse(BaseModel):
    portfolio_id: str
    portfolio_name: str
    transaction: TransactionRead
    cash_balance: float
    portfolio_performance: PortfolioPerformance


class CopilotResponse(BaseModel):
    response: str
    trade_confirmation: Optional[str] = None
    trade: Optional[ExecutedTradeResponse] = None


def _build_portfolio_input_from_summary(summary: PortfolioSummary) -> PortfolioInsightInput:
    return PortfolioInsightInput(
        total_value=summary.total_value,
        total_unrealized_gain_loss=summary.total_unrealized_gain_loss,
        daily_change_percent=summary.daily_change_percent,
        top_holdings=[h.model_dump() for h in summary.top_holdings],
        allocation=summary.allocation,
    )


def _build_portfolio_input_from_performance(performance: dict) -> PortfolioInsightInput:
    holdings = performance["holdings"]
    totals = performance["totals"]
    total_value = totals["total_current_value"]

    valued_holdings = [h for h in holdings if h["current_value"] is not None]
    weighted_holdings = valued_holdings or [h for h in holdings if h["total_invested"] > 0]

    if total_value is None:
        total_value = totals["total_invested"]

    denominator = total_value if total_value and total_value > 0 else 0.0
    sorted_holdings = sorted(
        weighted_holdings,
        key=lambda holding: holding["current_value"]
        if holding["current_value"] is not None
        else holding["total_invested"],
        reverse=True,
    )

    top_holdings = [
        {
            "symbol": holding["symbol"],
            "weight": (
                (holding["current_value"] if holding["current_value"] is not None else holding["total_invested"])
                / denominator
            )
            if denominator > 0
            else 0.0,
        }
        for holding in sorted_holdings[:5]
    ]
    allocation = {
        holding["symbol"]: (
            (holding["current_value"] if holding["current_value"] is not None else holding["total_invested"])
            / denominator
        )
        if denominator > 0
        else 0.0
        for holding in sorted_holdings
    }

    return PortfolioInsightInput(
        total_value=total_value or 0.0,
        total_unrealized_gain_loss=totals["total_unrealized_gain_loss"] or 0.0,
        daily_change_percent=None,
        top_holdings=top_holdings,
        allocation=allocation,
    )


def _load_authenticated_portfolio_input(
    db: Session,
    current_user,
) -> PortfolioInsightInput | None:
    portfolios = get_user_portfolios(db, current_user.id)

    first_portfolio_input: PortfolioInsightInput | None = None

    for portfolio in portfolios:
        performance = compute_portfolio_performance(portfolio.id, db)
        portfolio_input = _build_portfolio_input_from_performance(performance)

        if first_portfolio_input is None:
            first_portfolio_input = portfolio_input

        if performance["holdings"]:
            return portfolio_input

    return first_portfolio_input


def _get_latest_conversation(db: Session, user_id) -> Conversation | None:
    return (
        db.query(Conversation)
        .filter(Conversation.user_id == user_id)
        .order_by(Conversation.created_at.desc())
        .first()
    )


def _get_or_create_latest_conversation(db: Session, user_id) -> Conversation:
    conversation = _get_latest_conversation(db, user_id)
    if conversation is not None:
        return conversation

    conversation = Conversation(user_id=user_id)
    db.add(conversation)
    db.flush()
    return conversation


def _load_recent_messages(db: Session, conversation_id, limit: int) -> list[Message]:
    recent_messages = (
        db.query(Message)
        .filter(Message.conversation_id == conversation_id)
        .order_by(Message.created_at.desc())
        .limit(limit)
        .all()
    )
    return list(reversed(recent_messages))


def _get_trade_portfolio(
    db: Session,
    current_user,
    trade_action: dict[str, str | int],
) -> Portfolio | None:
    portfolios = get_user_portfolios(db, current_user.id)

    if not portfolios:
        return get_or_create_default_portfolio(db, current_user.id)

    if trade_action["action"] != "sell":
        return portfolios[0]

    symbol = str(trade_action["symbol"])
    quantity = int(trade_action["quantity"])
    for portfolio in portfolios:
        if get_position_quantity(db, portfolio.id, symbol) >= quantity:
            return portfolio

    return portfolios[0]


class GuestCopilotRequest(BaseModel):
    question: str = Field(..., min_length=1)


class GuestCopilotResponse(BaseModel):
    response: str


# ---------------------------------------------------------------------------
# Endpoint
# ---------------------------------------------------------------------------

@router.post(
    "/guest-analyze",
    response_model=GuestCopilotResponse,
    summary="Ask the AI copilot a general question (no authentication required)",
)
def guest_analyze(payload: GuestCopilotRequest) -> GuestCopilotResponse:
    """Answer a general financial or educational question without authentication.

    Provides general stock market education and financial explanations.
    Does not access portfolio data or provide personalized investment advice.
    """
    result = generate_guest_copilot_response(payload.question)
    return GuestCopilotResponse(response=result["response"])


@router.get(
    "/conversation",
    response_model=ConversationHistoryResponse,
    summary="Get the latest AI conversation for the current user",
)
def get_latest_conversation(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
) -> ConversationHistoryResponse:
    conversation = _get_latest_conversation(db, current_user.id)
    if conversation is None:
        return ConversationHistoryResponse()

    messages = _load_recent_messages(db, conversation.id, HISTORY_MESSAGE_LIMIT)
    return ConversationHistoryResponse(
        conversation_id=conversation.id,
        messages=[MessageRead.model_validate(message) for message in messages],
    )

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
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
) -> CopilotResponse:
    """Answer a free-form investing question with portfolio context.

    Accepts a natural-language question and structured portfolio data.
    Returns a concise, actionable response from the AI copilot.
    Falls back to a deterministic rule-based answer when the AI provider is unavailable.
    """
    data = _load_authenticated_portfolio_input(db, current_user)
    if data is None:
        data = _build_portfolio_input_from_summary(payload.portfolio)

    conversation = _get_or_create_latest_conversation(db, current_user.id)
    recent_messages = _load_recent_messages(db, conversation.id, CONTEXT_MESSAGE_LIMIT)

    user_message = Message(
        conversation_id=conversation.id,
        role="user",
        content=payload.question.strip(),
    )
    db.add(user_message)
    db.flush()

    result = generate_copilot_response(
        payload.question,
        data,
        conversation_history=[
            {"role": message.role, "content": message.content}
            for message in recent_messages
        ],
    )

    clean_response, trade_action = extract_trade_action(result["response"])
    final_response = clean_response
    trade_confirmation: str | None = None
    executed_trade: ExecutedTradeResponse | None = None

    if trade_action is not None:
        trade_portfolio = _get_trade_portfolio(db, current_user, trade_action)

        if trade_portfolio is None:
            trade_confirmation = "Trade action detected, but you do not have a portfolio available for execution."
        else:
            try:
                transaction = execute_paper_trade(
                    db,
                    user=current_user,
                    portfolio=trade_portfolio,
                    symbol=str(trade_action["symbol"]),
                    transaction_type=TransactionType(str(trade_action["action"])),
                    quantity=int(trade_action["quantity"]),
                )
                portfolio_performance = PortfolioPerformance.model_validate(
                    compute_portfolio_performance(trade_portfolio.id, db)
                )
                trade_confirmation = (
                    f"Executed {transaction.transaction_type.value.upper()} {transaction.quantity} share(s) of "
                    f"{transaction.symbol} in {trade_portfolio.name} at ${transaction.price_per_share:.2f}. "
                    f"Cash balance: ${current_user.cash_balance:,.2f}."
                )
                executed_trade = ExecutedTradeResponse(
                    portfolio_id=str(trade_portfolio.id),
                    portfolio_name=trade_portfolio.name,
                    transaction=TransactionRead.model_validate(transaction),
                    cash_balance=current_user.cash_balance,
                    portfolio_performance=portfolio_performance,
                )
            except (TradeExecutionError, MarketDataError) as exc:
                detail = exc.detail if hasattr(exc, "detail") else str(exc)
                trade_confirmation = f"Trade action detected, but execution failed: {detail}"

        if trade_confirmation:
            final_response = (
                f"{final_response}\n\n{trade_confirmation}" if final_response else trade_confirmation
            )

    assistant_message = Message(
        conversation_id=conversation.id,
        role="assistant",
        content=final_response,
    )
    db.add(assistant_message)
    db.commit()
    return CopilotResponse(
        response=final_response,
        trade_confirmation=trade_confirmation,
        trade=executed_trade,
    )
