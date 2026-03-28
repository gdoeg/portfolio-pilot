# TODO: Implement transaction routes
from fastapi import APIRouter

router = APIRouter()

@router.get("/")
def test_route():
	return {"message": "transactions route working"}