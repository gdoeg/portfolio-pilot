# PortfolioPilot

PortfolioPilot is a full-stack, AI-powered portfolio management platform.

## Tech Stack
- **Frontend:** Next.js (React + TypeScript + Tailwind CSS)
- **Backend:** FastAPI (Python)
- **Database:** PostgreSQL (Supabase)
- **AI:** Groq (llama-3.3-70b-versatile) with deterministic fallback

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

## Requirements

- **Python 3.11** is required for the backend. Python 3.12+ (including 3.14) is not yet supported due to `pydantic-core` wheel availability on deployment platforms like Render. Using Python 3.11 ensures prebuilt wheels are used and no Rust compilation is required.

## Getting Started

- Frontend: See `frontend/` for Next.js setup
- Backend: See `backend/app/` for FastAPI setup
- Database: Connect to Supabase/PostgreSQL (not included here)
- AI: Set `GROQ_API_KEY` in your environment or `backend/.env`. Falls back to a deterministic rule-based summary when unavailable.

## TODO
- Add database models and API endpoints
- Connect frontend to backend
- Add tests and CI/CD
