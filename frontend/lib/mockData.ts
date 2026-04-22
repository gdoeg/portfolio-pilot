import type { Portfolio, PortfolioPerformance, HoldingPerformance, UserProfile } from "@/lib/apiClient";

export const MOCK_PORTFOLIO: Portfolio = {
  id: "guest-portfolio-1",
  name: "Demo Portfolio",
  user_id: "guest",
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
};

const MOCK_HOLDINGS: HoldingPerformance[] = [];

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
  cash_balance: 10000,
  email_notifications_enabled: false,
  updated_at: new Date().toISOString(),
};
