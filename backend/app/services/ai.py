"""
AI insights service: generates human-readable portfolio summaries.

The service accepts structured portfolio performance data and returns a concise,
professional summary via Groq.

Fallback behaviour
------------------
If Groq is unavailable (missing API key, network error, etc.)
the service returns a deterministic rule-based summary built from the same input
data.  No exception is ever raised to the caller.

Response shape
--------------
Every public call returns::

    {
        "summary": str,        # 3-6 sentence human-readable portfolio summary
        "provider": str,       # "groq"
        "used_fallback": bool  # True when the rule-based path was taken
    }
"""

import logging
import json
import re
import time
import threading
from typing import Optional
from groq import Groq

from app.core.config import settings

logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# Input schema (plain dataclass – no DB dependency)
# ---------------------------------------------------------------------------

from dataclasses import dataclass, field


@dataclass
class PortfolioInsightInput:
    """Structured portfolio data used to generate an AI insights summary.

    Attributes
    ----------
    total_value:
        Current market value of the portfolio in USD.
    total_unrealized_gain_loss:
        Unrealized profit or loss across all positions in USD.
    daily_change_percent:
        Optional day-over-day change in portfolio value as a percentage.
    top_holdings:
        List of the largest positions, each a dict with keys ``symbol`` (str)
        and ``weight`` (float, 0-1 fraction of total value).
    allocation:
        Sector or asset-class breakdown, mapping label to weight (0-1 fraction).
    """

    total_value: float
    total_unrealized_gain_loss: float
    daily_change_percent: Optional[float] = None
    top_holdings: list = field(default_factory=list)
    allocation: dict = field(default_factory=dict)

    def validate(self) -> list[str]:
        """Return a list of validation error messages (empty list = valid)."""
        errors: list[str] = []
        if self.total_value < 0:
            errors.append("total_value must be non-negative.")
        for h in self.top_holdings:
            if "symbol" not in h or "weight" not in h:
                errors.append("Each top_holding must have 'symbol' and 'weight' keys.")
                break
            if not (0.0 <= h["weight"] <= 1.0):
                errors.append(f"Holding weight for {h['symbol']} must be between 0 and 1.")
        for label, weight in self.allocation.items():
            if not (0.0 <= weight <= 1.0):
                errors.append(f"Allocation weight for '{label}' must be between 0 and 1.")
        return errors




# ---------------------------------------------------------------------------
# Prompt construction
# ---------------------------------------------------------------------------

def _build_prompt(data: PortfolioInsightInput) -> str:
    """Construct a deterministic LLM prompt from *data*.

    The prompt instructs the model to produce a concise, professional summary
    that references only the supplied figures and avoids financial advice.
    """
    gl_sign = "+" if data.total_unrealized_gain_loss >= 0 else ""
    daily_line = (
        f"  - Daily change: {data.daily_change_percent:+.2f}%\n"
        if data.daily_change_percent is not None
        else ""
    )

    holdings_lines = ""
    for h in data.top_holdings:
        symbol = h.get("symbol", "")
        weight = h.get("weight")
        if not symbol or weight is None:
            continue
        holdings_lines += f"  - {symbol}: {weight * 100:.1f}% of portfolio\n"

    allocation_lines = ""
    for label, weight in data.allocation.items():
        allocation_lines += f"  - {label}: {weight * 100:.1f}%\n"

    concentration_warning = ""
    concentrated = [h for h in data.top_holdings if h.get("weight", 0) > 0.30 and h.get("symbol")]
    if concentrated:
        symbols = ", ".join(h["symbol"] for h in concentrated)
        concentration_warning = (
            f"Note: The following holding(s) exceed 30% of portfolio value and "
            f"represent elevated concentration risk: {symbols}.\n"
        )

    default_none_provided = "  (none provided)\n"

    prompt = (
        "You are a professional portfolio analyst. "
        "Write a concise portfolio summary of 3 to 6 sentences in a professional tone "
        "suitable for a non-technical investor. "
        "Use ONLY the data provided below — do NOT add assumptions, predictions, or "
        "financial advice. Highlight performance, concentration risk if present, and "
        "diversification level.\n\n"
        "Portfolio data:\n"
        f"  - Total value: ${data.total_value:,.2f}\n"
        f"  - Unrealized gain/loss: {gl_sign}${data.total_unrealized_gain_loss:,.2f}\n"
        f"{daily_line}"
        "Top holdings:\n"
        f"{holdings_lines or default_none_provided}"
        "Allocation:\n"
        f"{allocation_lines or default_none_provided}"
        f"{concentration_warning}"
        "\nSummary:"
    )
    return prompt


def _build_portfolio_context(data: PortfolioInsightInput) -> str:
    gl_sign = "+" if data.total_unrealized_gain_loss >= 0 else ""
    daily_line = (
        f"- Daily change: {data.daily_change_percent:+.2f}%\n"
        if data.daily_change_percent is not None
        else ""
    )
    holdings_lines = "".join(
        f"- {h['symbol']}: {h['weight'] * 100:.1f}% of portfolio\n"
        for h in data.top_holdings
        if h.get("symbol") and h.get("weight") is not None
    ) or "- (none provided)\n"
    allocation_lines = "".join(
        f"- {label}: {weight * 100:.1f}%\n"
        for label, weight in data.allocation.items()
    ) or "- (none provided)\n"

    return (
        "Portfolio data:\n"
        f"- Total value: ${data.total_value:,.2f}\n"
        f"- Unrealized gain/loss: {gl_sign}${data.total_unrealized_gain_loss:,.2f}\n"
        f"{daily_line}"
        "Top holdings:\n"
        f"{holdings_lines}"
        "Allocation:\n"
        f"{allocation_lines}"
    )


# ---------------------------------------------------------------------------
# Groq helper
# ---------------------------------------------------------------------------

# Module-level singleton: reuses the same HTTP client and connection pool
# across all requests, avoiding a fresh DNS lookup + TLS handshake per call.
_groq_client: Groq | None = None
_groq_client_lock = threading.Lock()


def _get_groq_client() -> Groq:
    global _groq_client
    if _groq_client is None:
        with _groq_client_lock:
            if _groq_client is None:
                _groq_client = Groq(api_key=settings.groq_api_key)
                logger.info("Groq client initialised (singleton).")
    return _groq_client


def _call_groq(messages: list[dict[str, str]]) -> str:
    """Send *messages* to Groq chat completions and return the response text.

    Raises an exception on any failure so the caller can trigger fallback.
    Requires ``GROQ_API_KEY`` to be set.
    """
    client = _get_groq_client()
    t0 = time.perf_counter()
    response = client.chat.completions.create(
        model=settings.groq_model,
        messages=messages,
        temperature=0.7,
    )
    elapsed = time.perf_counter() - t0
    logger.info("Groq API call completed in %.3fs.", elapsed)
    return (response.choices[0].message.content or "").strip()


# ---------------------------------------------------------------------------
# Fallback summary (deterministic, no external calls)
# ---------------------------------------------------------------------------

def _build_fallback_summary(data: PortfolioInsightInput) -> str:
    """Return a rule-based summary derived purely from *data*.

    Used when the AI provider is unavailable so the endpoint always returns
    a useful response.
    """
    gl = data.total_unrealized_gain_loss
    performance = "a gain" if gl >= 0 else "a loss"
    perf_str = f"${abs(gl):,.2f}"

    daily_str = ""
    if data.daily_change_percent is not None:
        direction = "up" if data.daily_change_percent >= 0 else "down"
        daily_str = f" It moved {direction} {abs(data.daily_change_percent):.2f}% today."

    # Concentration risk
    concentrated = [h for h in data.top_holdings if h.get("weight", 0) > 0.30 and h.get("symbol")]
    concentration_str = ""
    if concentrated:
        symbols = " and ".join(h["symbol"] for h in concentrated)
        concentration_str = (
            f" Concentration risk is elevated: {symbols} "
            f"{'accounts' if len(concentrated) == 1 else 'each account'} for more than "
            f"30% of the portfolio."
        )

    # Diversification
    num_sectors = len(data.allocation)
    if num_sectors >= 5:
        diversification = "broadly diversified across multiple sectors"
    elif num_sectors >= 2:
        diversification = "moderately diversified"
    else:
        diversification = "concentrated in a limited number of sectors"

    summary = (
        f"Your portfolio is currently valued at ${data.total_value:,.2f}, "
        f"reflecting {performance} of {perf_str} on an unrealized basis.{daily_str} "
        f"The portfolio appears {diversification}.{concentration_str}"
    )
    return summary.strip()


# ---------------------------------------------------------------------------
# Question-type detection
# ---------------------------------------------------------------------------

_BUY_KEYWORDS = {"buy", "purchase", "invest", "add", "pick", "recommend", "should i get"}
_RISK_KEYWORDS = {"risk", "risky", "volatile", "volatility", "safe", "exposure", "danger"}
_REBALANCE_KEYWORDS = {"rebalance", "diversif", "balanced", "allocation", "spread", "overweight", "underweight"}
_TRADE_ACTION_PATTERN = re.compile(r"TRADE_ACTION:\s*(\{.*?\})\.?\s*$", re.DOTALL)
_TRADE_REQUEST_PATTERNS = [
    re.compile(r"\b(?P<action>buy|sell)\s+(?P<quantity>\d+)\s+(?:shares?\s+of\s+)?(?P<symbol>[A-Za-z]{1,10})\b", re.IGNORECASE),
    re.compile(r"\b(?P<action>buy|sell)\s+(?P<symbol>[A-Za-z]{1,10})\s+(?P<quantity>\d+)\s+shares?\b", re.IGNORECASE),
]


def _detect_question_type(question: str) -> str:
    """Return a category string for *question*: ``'buy'``, ``'risk'``, ``'rebalance'``, or ``'general'``."""
    q = question.lower()
    if any(k in q for k in _BUY_KEYWORDS):
        return "buy"
    if any(k in q for k in _RISK_KEYWORDS):
        return "risk"
    if any(k in q for k in _REBALANCE_KEYWORDS):
        return "rebalance"
    return "general"


def _extract_explicit_trade_request(question: str) -> dict[str, str | int] | None:
    for pattern in _TRADE_REQUEST_PATTERNS:
        match = pattern.search(question.strip())
        if not match:
            continue

        action = match.group("action").lower()
        symbol = match.group("symbol").upper()
        quantity = int(match.group("quantity"))
        if quantity <= 0:
            return None
        return {"action": action, "symbol": symbol, "quantity": quantity}
    return None


def extract_trade_action(response_text: str) -> tuple[str, dict[str, str | int] | None]:
    match = _TRADE_ACTION_PATTERN.search(response_text.strip())
    if not match:
        return response_text.strip(), None

    try:
        payload = json.loads(match.group(1))
    except json.JSONDecodeError:
        return response_text.strip(), None

    action = str(payload.get("action", "")).lower().strip()
    symbol = str(payload.get("symbol", "")).upper().strip()
    quantity_raw = payload.get("quantity")

    if action not in {"buy", "sell"} or not symbol:
        return response_text.strip(), None

    try:
        quantity = int(quantity_raw)
    except (TypeError, ValueError):
        return response_text.strip(), None

    if quantity <= 0:
        return response_text.strip(), None

    cleaned_response = _TRADE_ACTION_PATTERN.sub("", response_text).strip()
    return cleaned_response, {"action": action, "symbol": symbol, "quantity": quantity}


def _ensure_trade_action(question: str, response_text: str) -> str:
    cleaned_response, trade_action = extract_trade_action(response_text)
    if trade_action is not None:
        return response_text

    explicit_trade_request = _extract_explicit_trade_request(question)
    if explicit_trade_request is None:
        return response_text

    action_json = json.dumps(explicit_trade_request, separators=(",", ":"))

    return (
        f"{cleaned_response}\n"
        f"TRADE_ACTION: {action_json}"
    ).strip()


# ---------------------------------------------------------------------------
# Copilot prompt construction
# ---------------------------------------------------------------------------

def _build_copilot_prompt(question: str, data: PortfolioInsightInput) -> str:
    """Build a question-aware LLM prompt that includes portfolio context."""
    question_type = _detect_question_type(question)

    gl_sign = "+" if data.total_unrealized_gain_loss >= 0 else ""
    daily_line = (
        f"  - Daily change: {data.daily_change_percent:+.2f}%\n"
        if data.daily_change_percent is not None
        else ""
    )

    holdings_lines = "".join(
        f"  - {h['symbol']}: {h['weight'] * 100:.1f}% of portfolio\n"
        for h in data.top_holdings
        if h.get("symbol") and h.get("weight") is not None
    ) or "  (none provided)\n"

    allocation_lines = "".join(
        f"  - {label}: {weight * 100:.1f}%\n"
        for label, weight in data.allocation.items()
    ) or "  (none provided)\n"

    if question_type == "buy":
        guidance = (
            "Focus your answer on whether adding to any current holding or buying a new "
            "asset makes sense given the current portfolio composition. Consider concentration "
            "risk and diversification. Be direct and actionable."
        )
    elif question_type == "risk":
        guidance = (
            "Focus your answer on the risk profile of this portfolio. Highlight concentrated "
            "positions (>30%), sector exposure, and overall volatility indicators implied by "
            "the data. Be concise and direct."
        )
    elif question_type == "rebalance":
        guidance = (
            "Focus your answer on whether the portfolio appears balanced. Call out any "
            "over-concentrated positions or sectors and suggest what a more balanced "
            "allocation might look like based on the data provided."
        )
    else:
        guidance = (
            "Provide a concise, actionable answer to the user's question using only the "
            "portfolio data provided below. Highlight relevant performance, risk, or "
            "diversification details as appropriate."
        )

    prompt = (
        "You are a knowledgeable investing copilot. "
        f"{guidance} "
        "Keep your response under 5 sentences and avoid generic disclaimers. "
        "Use ONLY the data provided — do not invent figures.\n\n"
        f"User question: {question}\n\n"
        "Portfolio data:\n"
        f"  - Total value: ${data.total_value:,.2f}\n"
        f"  - Unrealized gain/loss: {gl_sign}${data.total_unrealized_gain_loss:,.2f}\n"
        f"{daily_line}"
        "Top holdings:\n"
        f"{holdings_lines}"
        "Allocation:\n"
        f"{allocation_lines}"
        "\nAnswer:"
    )
    return prompt


def _build_copilot_messages(
    question: str,
    data: PortfolioInsightInput,
    conversation_history: list[dict[str, str]] | None = None,
) -> list[dict[str, str]]:
    question_type = _detect_question_type(question)

    if question_type == "buy":
        guidance = (
            "Focus on whether adding to any current holding or buying a new asset makes sense "
            "given the current portfolio composition. Consider concentration risk and diversification."
        )
    elif question_type == "risk":
        guidance = (
            "Focus on the risk profile of the portfolio. Highlight concentrated positions above 30%, "
            "exposure concentration, and diversification tradeoffs implied by the provided data."
        )
    elif question_type == "rebalance":
        guidance = (
            "Focus on whether the portfolio appears balanced. Call out any over-concentrated positions "
            "or allocations and suggest where balance may be improved."
        )
    else:
        guidance = "Answer the user's question using only the supplied portfolio data and prior conversation context."

    messages: list[dict[str, str]] = [
        {
            "role": "system",
            "content": (
                "You are a knowledgeable investing copilot. "
                f"{guidance} Keep your response under 5 sentences, stay contextual to the conversation, "
                "avoid generic disclaimers, and do not invent figures. "
                "If the user explicitly instructs you to execute a trade and clearly specifies buy or sell, "
                "a stock symbol, and a whole-share quantity, append one final line in exactly this format: "
                'TRADE_ACTION: {"action":"buy","symbol":"AAPL","quantity":10} '
                "Do not include TRADE_ACTION for analysis-only questions.\n\n"
                f"{_build_portfolio_context(data)}"
            ),
        }
    ]

    for message in conversation_history or []:
        role = message.get("role")
        content = (message.get("content") or "").strip()
        if role not in {"user", "assistant"} or not content:
            continue
        messages.append({"role": role, "content": content})

    messages.append({"role": "user", "content": question.strip()})
    return messages


# ---------------------------------------------------------------------------
# Copilot fallback (deterministic)
# ---------------------------------------------------------------------------

def _build_copilot_fallback(question: str, data: PortfolioInsightInput) -> str:
    """Return a rule-based answer when the AI provider is unavailable."""
    question_type = _detect_question_type(question)
    gl = data.total_unrealized_gain_loss
    performance = "a gain" if gl >= 0 else "a loss"
    perf_str = f"${abs(gl):,.2f}"

    concentrated = [
        h["symbol"] for h in data.top_holdings if h.get("weight", 0) > 0.30 and h.get("symbol")
    ]

    if question_type == "buy":
        if concentrated:
            symbols = " and ".join(concentrated)
            response = (
                f"Your portfolio is currently valued at ${data.total_value:,.2f} with {performance} of {perf_str}. "
                f"{symbols} already {'accounts' if len(concentrated) == 1 else 'account'} for over 30% of the portfolio, "
                "which represents elevated concentration risk. Consider this before adding more to any single position."
            )
            return _ensure_trade_action(question, response)
        response = (
            f"Your portfolio is currently valued at ${data.total_value:,.2f} with {performance} of {perf_str}. "
            "No single position exceeds 30%, so concentration risk appears manageable. "
            "Review your target allocation before making any new purchases."
        )
        return _ensure_trade_action(question, response)
    if question_type == "risk":
        if concentrated:
            symbols = " and ".join(concentrated)
            response = (
                f"Your portfolio shows elevated concentration risk: {symbols} "
                f"{'exceeds' if len(concentrated) == 1 else 'each exceed'} 30% of the total value. "
                f"Total portfolio value is ${data.total_value:,.2f} with unrealized {performance} of {perf_str}."
            )
            return _ensure_trade_action(question, response)
        num_sectors = len(data.allocation)
        if num_sectors >= 5:
            risk_level = "broadly diversified"
        elif num_sectors >= 2:
            risk_level = "moderately diversified"
        else:
            risk_level = "concentrated"
        response = (
            f"Your portfolio appears {risk_level} with no single position above 30%. "
            f"Total value is ${data.total_value:,.2f} with unrealized {performance} of {perf_str}."
        )
        return _ensure_trade_action(question, response)
    if question_type == "rebalance":
        if concentrated:
            symbols = " and ".join(concentrated)
            response = (
                f"{symbols} {'exceeds' if len(concentrated) == 1 else 'each exceed'} 30% of your portfolio, "
                "suggesting rebalancing may be worth considering to reduce concentration risk. "
                f"Total value: ${data.total_value:,.2f}."
            )
            return _ensure_trade_action(question, response)
        response = (
            f"No position exceeds 30% of your ${data.total_value:,.2f} portfolio. "
            "Allocation appears reasonably balanced based on the available data."
        )
        return _ensure_trade_action(question, response)
    # general
    num_sectors = len(data.allocation)
    if num_sectors >= 5:
        diversification = "broadly diversified"
    elif num_sectors >= 2:
        diversification = "moderately diversified"
    else:
        diversification = "concentrated"
    response = (
        f"Your portfolio is currently valued at ${data.total_value:,.2f}, "
        f"reflecting {performance} of {perf_str}. "
        f"It appears {diversification} across {num_sectors} sector(s)."
    )
    return _ensure_trade_action(question, response)


# ---------------------------------------------------------------------------
# Public API
# ---------------------------------------------------------------------------

def generate_copilot_response(
    question: str,
    data: PortfolioInsightInput,
    conversation_history: list[dict[str, str]] | None = None,
) -> dict:
    """Generate a question-aware investing copilot response.

    Parameters
    ----------
    question:
        The user's free-form investing question.
    data:
        Structured portfolio performance data.

    Returns
    -------
    dict
        ``{"response": str, "provider": str, "used_fallback": bool}``
    """
    errors = data.validate()
    if errors:
        logger.warning("PortfolioInsightInput validation errors: %s", errors)

    provider = "groq"

    try:
        messages = _build_copilot_messages(question, data, conversation_history)

        if not settings.groq_api_key:
            raise ValueError("GROQ_API_KEY is not set.")

        logger.info("Calling Groq for copilot response (question_type=%s).", _detect_question_type(question))
        response_text = _ensure_trade_action(question, _call_groq(messages))
        return {"response": response_text, "provider": provider, "used_fallback": False}
    except Exception:  # noqa: BLE001
        logger.exception("Groq call failed; returning fallback copilot response.")

    response_text = _build_copilot_fallback(question, data)
    return {"response": response_text, "provider": provider, "used_fallback": True}


def generate_guest_copilot_response(question: str) -> dict:
    """Generate a guest-mode copilot response with educational context only.

    This function is used for unauthenticated users. It provides general financial
    education without access to portfolio data or personalized investment advice.

    Parameters
    ----------
    question:
        The user's free-form investing question.

    Returns
    -------
    dict
        ``{"response": str, "provider": str, "used_fallback": bool}``
    """
    provider = "groq"
    guest_system_prompt = (
        "The user is in guest mode. Provide general educational financial insights only. "
        "Do not give personalized investment advice. Do not assume access to a portfolio. "
        "You are a knowledgeable financial educator. Answer the user's question with clear, "
        "educational explanations about stock markets, investing concepts, and financial terms. "
        "Keep your response concise (under 5 sentences) and avoid generic disclaimers. "
        "Do not execute or suggest specific trades."
    )

    try:
        if not settings.groq_api_key:
            raise ValueError("GROQ_API_KEY is not set.")

        messages = [
            {"role": "system", "content": guest_system_prompt},
            {"role": "user", "content": question.strip()},
        ]
        logger.info("Calling Groq for guest copilot response.")
        response_text = _call_groq(messages)
        return {"response": response_text, "provider": provider, "used_fallback": False}
    except Exception:  # noqa: BLE001
        logger.exception("Groq call failed for guest; returning fallback response.")

    return {
        "response": (
            "I can help with general financial education. "
            "For personalized portfolio insights and trading features, please sign in to your account. "
            "Feel free to ask me about investing concepts, market terminology, or general financial topics."
        ),
        "provider": provider,
        "used_fallback": True,
    }

def generate_portfolio_insights(data: PortfolioInsightInput) -> dict:
    """Generate a human-readable portfolio summary and return a structured response.

    The function uses Groq for summary generation. If the provider call fails for
    any reason (missing key, network error, etc.) it silently falls back to a
    deterministic rule-based summary.

    Parameters
    ----------
    data:
        Structured portfolio performance data.

    Returns
    -------
    dict
        ``{"summary": str, "provider": str, "used_fallback": bool}``
    """
    errors = data.validate()
    if errors:
        logger.warning("PortfolioInsightInput validation errors: %s", errors)

    configured_provider = settings.ai_provider.lower().strip() or "groq"
    provider = "groq"

    try:
        prompt = _build_prompt(data)

        if configured_provider != provider:
            logger.warning("Unsupported AI_PROVIDER '%s'; using '%s'.", configured_provider, provider)

        if not settings.groq_api_key:
            raise ValueError("GROQ_API_KEY is not set.")

        logger.info("Calling Groq for portfolio insights.")
        summary = _call_groq(
            [
                {"role": "system", "content": "You are a helpful financial assistant."},
                {"role": "user", "content": prompt},
            ]
        )
        return {"summary": summary, "provider": provider, "used_fallback": False}
    except Exception:  # noqa: BLE001
        logger.exception("Groq call failed; returning fallback summary.")

    summary = _build_fallback_summary(data)
    return {"summary": summary, "provider": provider, "used_fallback": True}
