# Portfolio Pilot Backend

## Structure
- `app/main.py`: FastAPI app entry point, CORS, health check, router includes
- `app/core/config.py`: Loads environment variables from `.env`
- `app/api/routes/`: Route modules (auth, portfolios, transactions, stocks, ai)
- `.env`: Environment variables (not committed)

## Running the Backend
1. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
2. Configure environment variables in `backend/.env`:
   ```env
   DATABASE_URL=
   SECRET_KEY=
   ALPHA_VANTAGE_API_KEY=
   EMAIL_API_KEY=
   EMAIL_FROM=Portfolio Pilot <onboarding@resend.dev>
   ```
   `EMAIL_FROM` defaults to Resend's onboarding sender for local testing. Use a verified domain in production.
3. Start the server:
   ```bash
   uvicorn app.main:app --reload
   ```

## Health Check
- `GET /health` returns `{ "status": "ok" }`
