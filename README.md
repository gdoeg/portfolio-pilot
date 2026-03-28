# PortfolioPilot

PortfolioPilot is a full-stack, AI-powered portfolio management platform.

## Tech Stack
- **Frontend:** Next.js (React + TypeScript + Tailwind CSS)
- **Backend:** FastAPI (Python)
- **Database:** PostgreSQL (Supabase)
- **AI:** OpenAI or Gemini (planned)

## Structure

```
frontend/   # Next.js app (React, TypeScript, Tailwind)
  app/         # App routes/pages
  components/  # UI and feature components
  lib/         # API client, utilities
  types/       # TypeScript types

backend/    # FastAPI app (Python)
  app/
    main.py           # Entrypoint
    api/routes/       # API route modules
    core/             # Core logic/config
    models/           # Database models
    schemas/          # Pydantic schemas
    services/         # Business logic
    utils/            # Utilities

```

## Getting Started

- Frontend: See `frontend/` for Next.js setup
- Backend: See `backend/app/` for FastAPI setup
- Database: Connect to Supabase/PostgreSQL (not included here)
- AI: Integration planned (OpenAI, Gemini)

## TODO
- Implement authentication, portfolios, transactions, stocks, and AI features
- Add database models and API endpoints
- Connect frontend to backend
- Add tests and CI/CD
