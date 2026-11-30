from decimal import Decimal

from fastapi import APIRouter, Depends, Response
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import MenuItem, Restaurant, User
from app.schemas import CreateMenuItemRequest, MenuItemResponse
from app.security import get_current_user, require_cafe_owner_or_admin
from app.utils import ResourceNotFoundError

router = APIRouter(prefix="/menu", tags=["Menu"])


def _to_response(item: MenuItem) -> MenuItemResponse:
    return MenuItemResponse(
        id=item.id,
        name=item.name,
        description=item.description,
        ingredients=item.ingredients,
        category=item.category,
        imageUrl=item.image_url,
        price=float(item.price),
        available=item.available,
        redeemable=item.redeemable,
        pointsCost=item.points_cost,
        availableForDelivery=item.available_for_delivery,
        createdAt=item.created_at,
    )


def _get_restaurant(db: Session, restaurant_id: int) -> Restaurant:
    restaurant = db.query(Restaurant).filter(Restaurant.id == restaurant_id).first()
    if not restaurant:
        raise ResourceNotFoundError(f"Restaurant not found: {restaurant_id}")
    return restaurant


@router.get("/restaurant/{restaurant_id}", response_model=list[MenuItemResponse])
def get_menu(restaurant_id: int, db: Session = Depends(get_db)) -> list[MenuItemResponse]:
    _get_restaurant(db, restaurant_id)
    items = (
        db.query(MenuItem)
        .filter(MenuItem.restaurant_id == restaurant_id, MenuItem.available.is_(True))
        .all()
    )
    return [_to_response(i) for i in items]


@router.post("/restaurant/{restaurant_id}", response_model=MenuItemResponse)
def add_item(
    restaurant_id: int,
    req: CreateMenuItemRequest,
    caller: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> MenuItemResponse:
    restaurant = _get_restaurant(db, restaurant_id)
    require_cafe_owner_or_admin(caller, restaurant)

    item = MenuItem(
        restaurant_id=restaurant_id,
        name=req.name,
        description=req.description,
        ingredients=req.ingredients,
        category=req.category,
        image_url=req.imageUrl,
        price=Decimal(str(req.price)),
        available=req.available,
        redeemable=req.redeemable,
        points_cost=req.pointsCost,
        available_for_delivery=req.availableForDelivery,
    )
    db.add(item)
    db.commit()
    db.refresh(item)
    return _to_response(item)


@router.put("/{item_id}", response_model=MenuItemResponse)
def update_item(
    item_id: int,
    req: CreateMenuItemRequest,
    caller: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> MenuItemResponse:
    item = db.query(MenuItem).filter(MenuItem.id == item_id).first()
    if not item:
        raise ResourceNotFoundError(f"Menu item not found: {item_id}")
    require_cafe_owner_or_admin(caller, item.restaurant)

    item.name = req.name
    item.description = req.description
    item.ingredients = req.ingredients
    item.category = req.category
    item.image_url = req.imageUrl
    item.price = Decimal(str(req.price))
    item.available = req.available
    item.redeemable = req.redeemable
    item.points_cost = req.pointsCost
    item.available_for_delivery = req.availableForDelivery
    db.commit()
    db.refresh(item)
    return _to_response(item)


@router.delete("/{item_id}", status_code=204)
def delete_item(
    item_id: int,
    caller: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Response:
    item = db.query(MenuItem).filter(MenuItem.id == item_id).first()
    if not item:
        raise ResourceNotFoundError(f"Menu item not found: {item_id}")
    require_cafe_owner_or_admin(caller, item.restaurant)
    db.delete(item)
    db.commit()
    return Response(status_code=204)
