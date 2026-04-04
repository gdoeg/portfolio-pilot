from fastapi import APIRouter, HTTPException, Depends, status
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from app.schemas.user import UserCreate, UserOut
from app.services.auth import AuthService
from app.utils.security import get_current_user

# Create API router for authentication endpoints
router = APIRouter(tags=["auth"])

# Initialize AuthService
auth_service = AuthService()

# OAuth2 scheme for token extraction
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/login")

@router.post("/register", response_model=UserOut)
def register(user: UserCreate):
    """Register a new user."""
    return auth_service.register_user(user)

@router.post("/login")
def login(form_data: OAuth2PasswordRequestForm = Depends()):
    """Authenticate user and return JWT token."""
    return auth_service.login_user(form_data)

@router.get("/protected")
def protected_route(current_user=Depends(get_current_user)):
    """Example protected route."""
    return {"message": f"Hello, {current_user.email}! This is a protected route."}