# PortfolioPilot

![Demo Video](frontend/public/ezgif.com-video-to-gif-converter.gif)

PortfolioPilot is a full-stack fintech application that simulates real-world investing workflows, combining portfolio management, paper trading, and an AI copilot capable of analyzing, advising, and executing trades.

It was built as a production-style system to demonstrate end-to-end ownership across frontend, backend, data, and deployment.

This project is designed to mirror how modern investing platforms operate, focusing on system design, realistic user workflows, and AI-assisted decision-making rather than simple CRUD functionality.


## Live Demo

[https://portfoliopilotai.dev](https://portfoliopilotai.dev)


## Preview

![PortfolioPilot Dashboard](./frontend/public/portfolio-pilot-preview.png)

![AI Assistant](./frontend/public/ai-assistant-preview.png)


## Backend Cold Start Notice

The backend is deployed on Render's free tier, which may enter a sleep state after inactivity.

- Initial requests may take ~30–60 seconds due to cold start
- Subsequent interactions will respond normally

If the Sign In or AI Assistant does not load immediately, please allow time for the service to wake.


## Key Features

- Multi-portfolio system allowing users to manage different investment strategies
- Real-time portfolio analytics (allocation, gain/loss, performance tracking)
- AI copilot capable of:
  - analyzing portfolio state
  - providing contextual insights
  - executing buy and sell transactions on behalf of the user
- Paper trading system with realistic transaction workflows
- Historical transaction tracking and portfolio history visualization
- Alerts and watchlists for market monitoring
- Secure authentication with user-specific data isolation
- Live and historical market data integration via Finnhub API


## Technical Highlights

- Designed modular FastAPI backend with clear separation of routers, services, and schemas
- Built AI layer with structured prompts grounded in real portfolio state, enabling both insights and action execution
- Implemented transaction workflows that simulate real trading systems, including portfolio updates and history tracking
- Built resilient system with fallback logic for AI provider failures
- Integrated third-party APIs (market data, email, AI) with error handling and rate limiting
- Deployed full-stack system across Vercel (frontend), Render (backend), and Supabase (PostgreSQL)
- Configured CI/CD pipelines with GitHub Actions for build validation and integration safety


## Why I Built This

Retail investing tools are often fragmented across multiple platforms: one for tracking, one for research, one for alerts, and another for execution.

PortfolioPilot explores what a unified "personal investing copilot" could look like, where a user can both understand their portfolio and act on it within the same system.

The goal was to build a realistic, deployable product that answers key user questions:

1. What do I own and how is it performing?
2. How is my portfolio structured across different strategies?
3. What should I pay attention to in the market?
4. What actions should I take, and how can those be executed quickly?


## What The Project Does

PortfolioPilot provides a complete investing workflow:

- Users can create and manage multiple portfolios based on different strategies
- Each portfolio tracks holdings, performance, and allocation
- Users can execute simulated buy and sell transactions
- All transactions are recorded and reflected in portfolio history
- AI copilot analyzes portfolio state and can recommend or execute trades
- Historical and live market data powers charts and pricing
- Alerts and watchlists help users monitor key assets

This creates a realistic paper trading environment where users can practice decision-making and execution without using real funds.


## System Overview

### Frontend (Vercel)

- Next.js App Router with TypeScript and Tailwind CSS
- Feature-based UI modules for dashboard, portfolio, alerts, market data, and AI chat
- Dynamic dashboard with portfolio breakdowns, charts, and transaction history
- Auth-aware client state and API abstraction layer
- Responsive UI designed to reflect a production SaaS product

### Backend (Render)

- FastAPI service with modular routing:
  - auth
  - portfolios
  - transactions
  - stocks
  - watchlist
  - alerts
  - ai
  - users
- SQLAlchemy models with PostgreSQL persistence (Supabase)
- Pydantic schemas for validation and API contracts
- Transaction engine handling buy/sell logic and portfolio updates
- Background alert processing service
- Health (/health) and readiness (/ready) endpoints
- IP-based rate limiting for API protection

### AI Layer

- Groq LLM integration for natural-language portfolio insights
- Structured prompts grounded in real portfolio data
- AI capable of triggering portfolio actions (buy/sell) through backend workflows
- Deterministic fallback responses when provider calls fail

### Data and External Services

- PostgreSQL (Supabase) for persistence
- Market data APIs for real-time and historical pricing
- Email service for alert notifications
  

## Architecture

```text
User
  -> Next.js Frontend (Vercel)
  -> FastAPI Backend (Render)
  -> PostgreSQL (Supabase)
  -> External APIs (Groq, market data, email)
```

The frontend manages user experience and interaction, while the backend handles business logic, transaction processing, persistence, and integrations.


## Deployment

- Frontend deployed on Vercel
- Backend deployed on Render
- Database hosted on Supabase PostgreSQL
- Custom domain configured for production

Production features include:

- Cross-origin configuration for local and deployed environments
- Startup initialization for schema validation
- Health and readiness endpoints for operational visibility


## CI/CD

GitHub Actions runs on push to main and pull requests:

- Frontend
  - Install dependencies
  - Build Next.js application
- Backend
  - Setup Python 3.11
  - Install dependencies
  - Validate FastAPI app import

This ensures integration safety before deployment.


## Tech Stack

- Frontend: Next.js, React, TypeScript, Tailwind CSS
- Backend: FastAPI, SQLAlchemy, Pydantic
- Database: PostgreSQL (Supabase)
- AI: Groq (llama-3.3-70b-versatile) with fallback logic
- Infrastructure: Vercel, Render, GitHub Actions


## Repository Structure

```text
frontend/
  app/
  components/
  context/
  lib/

backend/
  app/
    api/routes/
    core/
    models/
    schemas/
    services/
    utils/
```


## Local Development

### Prerequisites

- Node.js 20+
- Python 3.11
- PostgreSQL (Supabase or local instance)

### Environment Variables

Backend (backend/.env):

```bash
DATABASE_URL=
SECRET_KEY=
GROQ_API_KEY=
FINNHUB_API_KEY=
EMAIL_API_KEY=
EMAIL_FROM="Portfolio Pilot <onboarding@resend.dev>"
```

Frontend (frontend/.env.local):

```bash
NEXT_PUBLIC_API_BASE_URL=
```

### Run Locally

Frontend:

```bash
cd frontend
npm install
npm run dev
```

Backend:

```bash
cd backend
pip install -r requirements.txt
uvicorn app.main:app --reload
```


## Product Mindset

PortfolioPilot was built as a realistic product, not a coding exercise.

The focus was on:

- Modeling real investing workflows rather than isolated features
- Designing clear system boundaries and modular architecture
- Building AI that interacts with real system state, not just static prompts
- Handling failure cases and ensuring system reliability
- Delivering a polished, user-centered experience for a complex domain


## For Recruiters

This project reflects how I approach building production-ready systems from idea to deployment, with attention to both technical quality and real-world usability.