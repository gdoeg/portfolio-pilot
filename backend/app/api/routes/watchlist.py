from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.watchlist import Watchlist
from app.models.watchlist_item import WatchlistItem
from app.schemas.watchlist_item import WatchlistItemCreate, WatchlistItemRead
from app.services.market_data import MarketDataError, get_stock_quote
from app.utils.security import get_current_user

router = APIRouter()

DEFAULT_WATCHLIST_NAME = "Default"


def _get_or_create_watchlist(db: Session, user_id) -> Watchlist:
    watchlist = (
        db.query(Watchlist)
        .filter(
            Watchlist.user_id == user_id,
            Watchlist.name == DEFAULT_WATCHLIST_NAME,
        )
        .first()
    )
    if watchlist:
        return watchlist

    watchlist = Watchlist(name=DEFAULT_WATCHLIST_NAME, user_id=user_id)
    db.add(watchlist)
    db.commit()
    db.refresh(watchlist)
    return watchlist


@router.get("/", response_model=list[WatchlistItemRead])
def get_watchlist(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    watchlist = _get_or_create_watchlist(db, current_user.id)
    return (
        db.query(WatchlistItem)
        .filter(WatchlistItem.watchlist_id == watchlist.id)
        .order_by(WatchlistItem.created_at.desc())
        .all()
    )


@router.post("/", response_model=WatchlistItemRead)
def add_watchlist_item(
    payload: WatchlistItemCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    symbol = payload.symbol.strip().upper()
    if not symbol:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Symbol is required.")

    try:
        get_stock_quote(symbol)
    except MarketDataError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.detail) from exc

    watchlist = _get_or_create_watchlist(db, current_user.id)
    existing = (
        db.query(WatchlistItem)
        .filter(
            WatchlistItem.watchlist_id == watchlist.id,
            WatchlistItem.symbol == symbol,
        )
        .first()
    )
    if existing:
        return existing

    item = WatchlistItem(watchlist_id=watchlist.id, symbol=symbol)
    db.add(item)
    db.commit()
    db.refresh(item)
    return item


@router.delete("/{symbol}", status_code=status.HTTP_204_NO_CONTENT)
def delete_watchlist_item(
    symbol: str,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    watchlist = _get_or_create_watchlist(db, current_user.id)
    item = (
        db.query(WatchlistItem)
        .filter(
            WatchlistItem.watchlist_id == watchlist.id,
            WatchlistItem.symbol == symbol.strip().upper(),
        )
        .first()
    )
    if not item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Watchlist item not found.")

    db.delete(item)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)