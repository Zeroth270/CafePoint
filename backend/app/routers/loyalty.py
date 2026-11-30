from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import LoyaltyPoints, PointsTransaction, Restaurant, User
from app.schemas import LoyaltyPointsResponse, PointsTransactionResponse
from app.security import get_current_user, require_customer_or_admin
from app.utils import ResourceNotFoundError

router = APIRouter(prefix="/loyalty", tags=["Loyalty"])


def _get_restaurant(db: Session, restaurant_id: int) -> Restaurant:
    r = db.query(Restaurant).filter(Restaurant.id == restaurant_id).first()
    if not r:
        raise ResourceNotFoundError(f"Restaurant not found: {restaurant_id}")
    return r


@router.get("/restaurant/{restaurant_id}", response_model=LoyaltyPointsResponse)
def get_points(
    restaurant_id: int,
    caller: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> LoyaltyPointsResponse:
    require_customer_or_admin(caller)
    restaurant = _get_restaurant(db, restaurant_id)
    lp = (
        db.query(LoyaltyPoints)
        .filter(LoyaltyPoints.customer_id == caller.id, LoyaltyPoints.restaurant_id == restaurant_id)
        .first()
    )
    current = lp.current_balance if lp else 0
    earned = lp.total_points_earned if lp else 0
    redeemed = lp.total_points_redeemed if lp else 0

    return LoyaltyPointsResponse(
        restaurantId=restaurant_id,
        restaurantName=restaurant.name,
        currentBalance=current,
        totalEarned=earned,
        totalRedeemed=redeemed,
        redemptionThreshold=restaurant.redemption_threshold,
        canRedeem=current >= restaurant.redemption_threshold,
    )


@router.get("/restaurant/{restaurant_id}/transactions", response_model=list[PointsTransactionResponse])
def get_transactions(
    restaurant_id: int,
    caller: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[PointsTransactionResponse]:
    require_customer_or_admin(caller)
    _get_restaurant(db, restaurant_id)
    txs = (
        db.query(PointsTransaction)
        .filter(PointsTransaction.customer_id == caller.id, PointsTransaction.restaurant_id == restaurant_id)
        .order_by(PointsTransaction.created_at.desc())
        .all()
    )
    return [
        PointsTransactionResponse(
            id=t.id,
            type=t.type.value,
            points=t.points,
            description=t.description,
            orderId=t.order_id,
            createdAt=t.created_at,
        )
        for t in txs
    ]
