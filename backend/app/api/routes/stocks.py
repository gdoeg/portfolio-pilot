# TODO: Implement stock routes
from fastapi import APIRouter

router = APIRouter()

@router.get("/")
def test_route():
	return {"message": "stocks route working"}