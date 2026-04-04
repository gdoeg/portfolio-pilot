"""
AI insights service: generates human-readable portfolio summaries.

The service accepts structured portfolio performance data and returns a concise,
professional summary via an AI provider (OpenAI or Gemini).  Provider selection
is driven by the ``AI_PROVIDER`` environment variable (default: ``"openai"``).

Fallback behaviour
------------------
If the configured provider is unavailable (missing API key, network error, etc.)
the service returns a deterministic rule-based summary built from the same input
data.  No exception is ever raised to the caller.

Response shape
--------------
Every public call returns::

    {
        "summary": str,        # 3-6 sentence human-readable portfolio summary
        "provider": str,       # "openai" | "gemini" | "fallback"
        "used_fallback": bool  # True when the rule-based path was taken
    }
"""

import logging
from typing import Optional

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
        holdings_lines += f"  - {h['symbol']}: {h['weight'] * 100:.1f}% of portfolio\n"

    allocation_lines = ""
    for label, weight in data.allocation.items():
        allocation_lines += f"  - {label}: {weight * 100:.1f}%\n"

    concentration_warning = ""
    concentrated = [h for h in data.top_holdings if h["weight"] > 0.30]
    if concentrated:
        symbols = ", ".join(h["symbol"] for h in concentrated)
        concentration_warning = (
            f"Note: The following holding(s) exceed 30% of portfolio value and "
            f"represent elevated concentration risk: {symbols}.\n"
        )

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
        f"{holdings_lines or '  (none provided)\n'}"
        "Allocation:\n"
        f"{allocation_lines or '  (none provided)\n'}"
        f"{concentration_warning}"
        "\nSummary:"
    )
    return prompt


# ---------------------------------------------------------------------------
# Provider helpers
# ---------------------------------------------------------------------------

def _call_openai(prompt: str) -> str:
    """Send *prompt* to OpenAI ChatCompletion and return the response text.

    Raises an exception on any failure so the caller can trigger fallback.
    Requires ``OPENAI_API_KEY`` to be set.
    """
    import openai  # imported lazily to keep startup fast when not configured

    client = openai.OpenAI(api_key=settings.openai_api_key)
    response = client.chat.completions.create(
        model="gpt-4o-mini",
        messages=[{"role": "user", "content": prompt}],
        max_tokens=300,
        temperature=0.3,
    )
    return response.choices[0].message.content.strip()


def _call_gemini(prompt: str) -> str:
    """Send *prompt* to Google Gemini and return the response text.

    Raises an exception on any failure so the caller can trigger fallback.
    Requires ``GEMINI_API_KEY`` to be set.
    """
    import google.generativeai as genai  # imported lazily

    genai.configure(api_key=settings.gemini_api_key)
    model = genai.GenerativeModel("gemini-1.5-flash")
    response = model.generate_content(prompt)
    return response.text.strip()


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
    concentrated = [h for h in data.top_holdings if h["weight"] > 0.30]
    concentration_str = ""
    if concentrated:
        symbols = " and ".join(h["symbol"] for h in concentrated)
        concentration_str = (
            f" Concentration risk is elevated: {symbols} "
            f"{'each account' if len(concentrated) == 1 else 'accounts'} for more than "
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
# Public API
# ---------------------------------------------------------------------------

def generate_portfolio_insights(data: PortfolioInsightInput) -> dict:
    """Generate a human-readable portfolio summary and return a structured response.

    The function selects the AI provider based on the ``AI_PROVIDER`` setting
    (``"openai"`` or ``"gemini"``).  If the provider call fails for any reason
    (missing key, network error, etc.) it silently falls back to a deterministic
    rule-based summary.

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

    prompt = _build_prompt(data)
    provider = settings.ai_provider.lower().strip()

    try:
        if provider == "openai":
            if not settings.openai_api_key:
                raise ValueError("OPENAI_API_KEY is not set.")
            logger.info("Calling OpenAI for portfolio insights.")
            summary = _call_openai(prompt)
            return {"summary": summary, "provider": "openai", "used_fallback": False}

        if provider == "gemini":
            if not settings.gemini_api_key:
                raise ValueError("GEMINI_API_KEY is not set.")
            logger.info("Calling Gemini for portfolio insights.")
            summary = _call_gemini(prompt)
            return {"summary": summary, "provider": "gemini", "used_fallback": False}

        logger.warning("Unknown AI_PROVIDER '%s'; using fallback.", provider)

    except Exception as exc:  # noqa: BLE001
        logger.warning(
            "AI provider '%s' call failed (%s); returning fallback summary.", provider, exc
        )

    summary = _build_fallback_summary(data)
    return {"summary": summary, "provider": "fallback", "used_fallback": True}
