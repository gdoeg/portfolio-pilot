import type { Portfolio, PortfolioPerformance, HoldingPerformance, UserProfile } from "@/lib/apiClient";

export const MOCK_PORTFOLIO: Portfolio = {
  id: "guest-portfolio-1",
  name: "Demo Portfolio",
  user_id: "guest",
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
};

const MOCK_HOLDINGS: HoldingPerformance[] = [
  {
    symbol: "AAPL",
    shares: 10,
    avg_cost: 170,
    total_invested: 1700,
    current_price: 180,
    current_value: 1800,
    unrealized_gain_loss: 100,
  },
  {
    symbol: "TSLA",
    shares: 5,
    avg_cost: 240,
    total_invested: 1200,
    current_price: 250,
    current_value: 1250,
    unrealized_gain_loss: 50,
  },
  {
    symbol: "MSFT",
    shares: 8,
    avg_cost: 390,
    total_invested: 3120,
    current_price: 415,
    current_value: 3320,
    unrealized_gain_loss: 200,
  },
  {
    symbol: "NVDA",
    shares: 6,
    avg_cost: 850,
    total_invested: 5100,
    current_price: 880,
    current_value: 5280,
    unrealized_gain_loss: 180,
  },
  {
    symbol: "AMZN",
    shares: 4,
    avg_cost: 190,
    total_invested: 760,
    current_price: 215,
    current_value: 860,
    unrealized_gain_loss: 100,
  },
];

export const MOCK_PORTFOLIO_PERFORMANCE: PortfolioPerformance = {
  holdings: MOCK_HOLDINGS,
  totals: {
    total_invested: MOCK_HOLDINGS.reduce((sum, h) => sum + h.total_invested, 0),
    total_current_value: MOCK_HOLDINGS.reduce((sum, h) => sum + (h.current_value ?? 0), 0),
    total_unrealized_gain_loss: MOCK_HOLDINGS.reduce((sum, h) => sum + (h.unrealized_gain_loss ?? 0), 0),
  },
};

export const MOCK_USER_PROFILE: UserProfile = {
  id: "guest",
  email: "guest@example.com",
  first_name: null,
  last_name: null,
  username: null,
  cash_balance: 2500,
  email_notifications_enabled: false,
  updated_at: new Date().toISOString(),
};
