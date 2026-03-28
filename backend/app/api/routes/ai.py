# TODO: Implement AI routes
from fastapi import APIRouter

router = APIRouter()

@router.get("/")
def test_route():
	return {"message": "ai route working"}