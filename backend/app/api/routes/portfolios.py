# TODO: Implement portfolio routes
from fastapi import APIRouter

router = APIRouter()

@router.get("/")
def test_route():
	return {"message": "portfolios route working"}