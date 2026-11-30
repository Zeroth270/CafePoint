from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Order, PaymentStatus, Restaurant, Review, User, UserRole
from app.schemas import CreateReviewRequest, ReviewResponse
from app.security import get_current_user, require_customer_or_admin
from app.utils import BusinessError, ResourceNotFoundError, UnauthorizedError

router = APIRouter(prefix="/reviews", tags=["Reviews"])


def _to_response(r: Review) -> ReviewResponse:
    display_name = r.customer.name.strip() if r.customer.name and r.customer.name.strip() else "Guest"
    return ReviewResponse(
        id=r.id,
        restaurantId=r.restaurant_id,
        orderId=r.order_id,
        customerName=display_name,
        rating=r.rating,
        comment=r.comment,
        createdAt=r.created_at,
    )


@router.get("/restaurant/{restaurant_id}", response_model=list[ReviewResponse])
def get_restaurant_reviews(restaurant_id: int, db: Session = Depends(get_db)) -> list[ReviewResponse]:
    restaurant = db.query(Restaurant).filter(Restaurant.id == restaurant_id).first()
    if not restaurant:
        raise ResourceNotFoundError(f"Restaurant not found: {restaurant_id}")
    reviews = (
        db.query(Review)
        .filter(Review.restaurant_id == restaurant_id)
        .order_by(Review.created_at.desc())
        .all()
    )
    return [_to_response(r) for r in reviews]


@router.get("/order/{order_id}", response_model=ReviewResponse | None)
def get_order_review(
    order_id: int,
    _caller: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ReviewResponse | None:
    review = db.query(Review).filter(Review.order_id == order_id).first()
    return _to_response(review) if review else None


@router.post("", response_model=ReviewResponse)
def create_review(
    req: CreateReviewRequest,
    caller: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ReviewResponse:
    require_customer_or_admin(caller)
    order = db.query(Order).filter(Order.id == req.orderId).first()
    if not order:
        raise ResourceNotFoundError(f"Order not found: {req.orderId}")

    if caller.role != UserRole.ADMIN and order.customer_id != caller.id:
        raise UnauthorizedError("You can only review your own orders.")
    if order.payment_status != PaymentStatus.PAID:
        raise BusinessError("Please complete payment before submitting a review.")
    if db.query(Review).filter(Review.order_id == order.id).first():
        raise BusinessError("You have already reviewed this order.")

    review = Review(
        restaurant_id=order.restaurant_id,
        customer_id=caller.id,
        order_id=order.id,
        rating=req.rating,
        comment=req.comment.strip(),
    )
    db.add(review)
    db.commit()
    db.refresh(review)
    return _to_response(review)
