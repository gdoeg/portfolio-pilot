from fastapi import APIRouter, Depends
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from app.schemas.user import UserCreate, UserOut
from app.services.auth import AuthService
from app.utils.security import get_current_user
from app.core.database import get_db

# Create API router for authentication endpoints
router = APIRouter(tags=["auth"])

# Initialize AuthService
auth_service = AuthService()

@router.post("/register", response_model=UserOut)
def register(user: UserCreate, db: Session = Depends(get_db)):
    """Register a new user."""
    return auth_service.register_user(user, db)

@router.post("/login")
def login(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    """Authenticate user and return JWT token."""
    return auth_service.login_user(form_data, db)

@router.get("/protected")
def protected_route(current_user=Depends(get_current_user)):
    """Example protected route."""
    return {"message": f"Hello, {current_user.email}! This is a protected route."}


@router.get("/me", response_model=UserOut)
def get_me(current_user=Depends(get_current_user)):
    """Return the authenticated user's profile."""
    return current_user