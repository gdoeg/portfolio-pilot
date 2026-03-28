# TODO: Implement authentication routes
from fastapi import APIRouter

router = APIRouter()

@router.get("/")
def test_route():
	return {"message": "auth route working"}