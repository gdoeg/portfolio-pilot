from fastapi import HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
import logging
import time
from app.models.user import User
from app.schemas.user import UserCreate
from app.services.portfolio import create_user_portfolio
from app.utils.security import verify_password, get_password_hash, create_access_token
from sqlalchemy.orm import Session

logger = logging.getLogger(__name__)

class AuthService:
    def register_user(self, user: UserCreate, db: Session):
        t_start = time.perf_counter()

        # Check if user already exists
        t_db0 = time.perf_counter()
        existing = db.query(User).filter(User.email == user.email).first()
        logger.info("register: DB lookup took %.3fs", time.perf_counter() - t_db0)

        if existing:
            raise HTTPException(status_code=400, detail="Email already registered")

        # Hash password
        t_hash0 = time.perf_counter()
        hashed_password = get_password_hash(user.password)
        logger.info("register: bcrypt hash took %.3fs", time.perf_counter() - t_hash0)

        db_user = User(email=user.email, password_hash=hashed_password)
        db.add(db_user)
        db.flush()

        t_portfolio0 = time.perf_counter()
        create_user_portfolio(db, db_user.id, commit=False)
        db.commit()
        logger.info("register: portfolio + commit took %.3fs", time.perf_counter() - t_portfolio0)

        db.refresh(db_user)
        logger.info("register: total request time %.3fs", time.perf_counter() - t_start)
        return db_user

    def login_user(self, form_data: OAuth2PasswordRequestForm, db: Session):
        t_start = time.perf_counter()

        t_db0 = time.perf_counter()
        user = db.query(User).filter(User.email == form_data.username).first()
        logger.info("login: DB lookup took %.3fs", time.perf_counter() - t_db0)

        password_valid = False
        if user is not None:
            t_verify0 = time.perf_counter()
            password_valid = verify_password(form_data.password, user.password_hash)
            logger.info("login: bcrypt verify took %.3fs", time.perf_counter() - t_verify0)

        if not password_valid:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid credentials")

        # Generate JWT token
        access_token = create_access_token(data={"sub": user.email})
        logger.info("login: total request time %.3fs", time.perf_counter() - t_start)
        return {"access_token": access_token, "token_type": "bearer"}
