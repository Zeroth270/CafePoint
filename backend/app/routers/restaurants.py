from decimal import Decimal
import uuid

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Restaurant, RestaurantTable, User, UserRole
from app.schemas import (
    CreateRestaurantRequest,
    RestaurantResponse,
    TableResponse,
    UpdateLoyaltyConfigRequest,
)
from app.security import get_current_user, require_admin, require_cafe_owner_or_admin
from app.utils import ResourceNotFoundError, UnauthorizedError

router = APIRouter(prefix="/restaurants", tags=["Restaurants"])


def _to_response(db: Session, r: Restaurant) -> RestaurantResponse:
    tables = (
        db.query(RestaurantTable)
        .filter(RestaurantTable.restaurant_id == r.id, RestaurantTable.active.is_(True))
        .all()
    )
    return RestaurantResponse(
        id=r.id,
        name=r.name,
        description=r.description,
        address=r.address,
        phone=r.phone,
        qrCode=r.qr_code,
        subscriptionPlan=r.subscription_plan,
        pointsPerHundredRupees=r.points_per_hundred_rupees,
        redemptionThreshold=r.redemption_threshold,
        pointValueInRupees=float(r.point_value_in_rupees),
        tables=[
            TableResponse(
                id=t.id,
                tableNumber=t.table_number,
                qrCode=t.qr_code,
                capacity=t.capacity,
            )
            for t in tables
        ],
    )


@router.get("", response_model=list[RestaurantResponse])
def list_all(db: Session = Depends(get_db)) -> list[RestaurantResponse]:
    restaurants = db.query(Restaurant).filter(Restaurant.active.is_(True)).all()
    return [_to_response(db, r) for r in restaurants]


@router.get("/my", response_model=list[RestaurantResponse])
def list_my_cafes(
    caller: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[RestaurantResponse]:
    if caller.role == UserRole.ADMIN:
        return [_to_response(db, r) for r in db.query(Restaurant).all()]
    if caller.role == UserRole.RESTAURANT_OWNER:
        owned = db.query(Restaurant).filter(Restaurant.owner_id == caller.id).all()
        return [_to_response(db, r) for r in owned]
    raise UnauthorizedError("Only Cafe Owners or Admins can access this endpoint.")


@router.get("/qr/{qr_code}", response_model=RestaurantResponse)
def get_by_qr(qr_code: str, db: Session = Depends(get_db)) -> RestaurantResponse:
    r = db.query(Restaurant).filter(Restaurant.qr_code == qr_code).first()
    if not r:
        raise ResourceNotFoundError(f"Restaurant not found for QR: {qr_code}")
    return _to_response(db, r)


@router.get("/{restaurant_id}", response_model=RestaurantResponse)
def get_by_id(restaurant_id: int, db: Session = Depends(get_db)) -> RestaurantResponse:
    r = db.query(Restaurant).filter(Restaurant.id == restaurant_id).first()
    if not r:
        raise ResourceNotFoundError(f"Restaurant not found: {restaurant_id}")
    return _to_response(db, r)


@router.post("", response_model=RestaurantResponse)
def create_restaurant(
    req: CreateRestaurantRequest,
    caller: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> RestaurantResponse:
    require_admin(caller)

    owner = db.query(User).filter(User.phone == req.ownerPhone).first()
    if not owner:
        owner = User(
            phone=req.ownerPhone,
            name=req.ownerName if req.ownerName else "Cafe Owner",
            role=UserRole.RESTAURANT_OWNER,
            verified=True,
        )
        db.add(owner)
        db.flush()

    restaurant = Restaurant(
        name=req.name,
        description=req.description,
        address=req.address,
        phone=req.phone,
        email=req.email,
        qr_code="QR-" + uuid.uuid4().hex[:8].upper(),
        subscription_plan=req.subscriptionPlan,
        active=True,
        points_per_hundred_rupees=req.pointsPerHundredRupees,
        redemption_threshold=req.redemptionThreshold,
        point_value_in_rupees=Decimal(str(req.pointValueInRupees)),
        owner_id=owner.id,
    )
    db.add(restaurant)
    db.commit()
    db.refresh(restaurant)
    return _to_response(db, restaurant)


@router.patch("/{restaurant_id}/loyalty-config", response_model=RestaurantResponse)
def update_loyalty_config(
    restaurant_id: int,
    req: UpdateLoyaltyConfigRequest,
    caller: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> RestaurantResponse:
    r = db.query(Restaurant).filter(Restaurant.id == restaurant_id).first()
    if not r:
        raise ResourceNotFoundError(f"Restaurant not found: {restaurant_id}")
    require_cafe_owner_or_admin(caller, r)

    r.points_per_hundred_rupees = req.pointsPerHundredRupees
    r.redemption_threshold = req.redemptionThreshold
    r.point_value_in_rupees = Decimal(str(req.pointValueInRupees))
    db.commit()
    db.refresh(r)
    return _to_response(db, r)
