# Portfolio Pilot Backend

## Structure
- `app/main.py`: FastAPI app entry point, CORS, health check, router includes
- `app/core/config.py`: Loads environment variables from `.env`
- `app/api/routes/`: Route modules (auth, portfolios, transactions, stocks, ai)
- `.env`: Environment variables (not committed)

## Running the Backend
1. Install dependencies:
   ```bash
   pip install fastapi uvicorn pydantic python-dotenv
   ```
2. Start the server:
   ```bash
   uvicorn app.main:app --reload
   ```

## Health Check
- `GET /health` returns `{ "status": "ok" }`
