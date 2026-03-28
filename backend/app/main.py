"""
PortfolioPilot FastAPI backend entrypoint
"""
from fastapi import FastAPI

app = FastAPI()

# TODO: Include routers for auth, portfolios, transactions, stocks, ai

@app.get("/")
def read_root():
    return {"message": "Welcome to PortfolioPilot API!"}
