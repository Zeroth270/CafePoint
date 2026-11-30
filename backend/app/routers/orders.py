from datetime import datetime
from decimal import Decimal, ROUND_DOWN

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import (
    LoyaltyPoints,
    MenuItem,
    Order,
    OrderItem,
    OrderStatus,
    OrderType,
    PaymentStatus,
    PointsTransaction,
    Restaurant,
    RestaurantTable,
    SubscriptionPlan,
    TransactionType,
    User,
    UserRole,
)
from app.schemas import (
    OrderItemResponse,
    OrderResponse,
    PayOrderRequest,
    PlaceOrderRequest,
    UpdateOrderStatusRequest,
)
from app.security import (
    get_current_user,
    require_cafe_owner_or_admin,
    require_customer_or_admin,
)
from app.utils import BusinessError, ResourceNotFoundError, UnauthorizedError

router = APIRouter(prefix="/orders", tags=["Orders"])


def order_to_response(o: Order) -> OrderResponse:
    return OrderResponse(
        id=o.id,
        restaurantId=o.restaurant_id,
        restaurantName=o.restaurant.name,
        tableNumber=o.table.table_number if o.table else None,
        orderType=o.order_type,
        status=o.status,
        paymentStatus=o.payment_status,
        totalAmount=float(o.total_amount),
        pointsRedeemed=o.points_redeemed,
        redemptionDiscount=float(o.redemption_discount),
        amountPaid=float(o.amount_paid),
        pointsEarned=o.points_earned,
        deliveryAddress=o.delivery_address,
        specialInstructions=o.special_instructions,
        items=[
            OrderItemResponse(
                menuItemId=i.menu_item_id,
                itemName=i.menu_item.name,
                quantity=i.quantity,
                unitPrice=float(i.unit_price),
                subtotal=float(i.subtotal),
                paidWithPoints=i.paid_with_points,
            )
            for i in o.items
        ],
        createdAt=o.created_at,
        updatedAt=o.updated_at,
    )


@router.post("", response_model=OrderResponse)
def place_order(
    req: PlaceOrderRequest,
    caller: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> OrderResponse:
    require_customer_or_admin(caller)
    restaurant = db.query(Restaurant).filter(Restaurant.id == req.restaurantId).first()
    if not restaurant:
        raise ResourceNotFoundError(f"Restaurant not found: {req.restaurantId}")

    if req.orderType == OrderType.ONLINE_DELIVERY and restaurant.subscription_plan != SubscriptionPlan.PREMIUM:
        raise BusinessError("This restaurant does not support online delivery orders.")

    table = None
    if req.orderType == OrderType.DINE_IN and req.tableId is not None:
        table = db.query(RestaurantTable).filter(RestaurantTable.id == req.tableId).first()
        if not table:
            raise ResourceNotFoundError("Table not found")

    order_items: list[OrderItem] = []
    total_amount = Decimal("0.00")
    for item_req in req.items:
        menu_item = db.query(MenuItem).filter(MenuItem.id == item_req.menuItemId).first()
        if not menu_item:
            raise ResourceNotFoundError(f"Menu item not found: {item_req.menuItemId}")
        if menu_item.restaurant_id != restaurant.id:
            raise BusinessError("Menu item does not belong to this restaurant.")

        subtotal = menu_item.price * item_req.quantity
        total_amount += subtotal
        order_items.append(
            OrderItem(
                menu_item_id=menu_item.id,
                quantity=item_req.quantity,
                unit_price=menu_item.price,
                subtotal=subtotal,
                paid_with_points=False,
            )
        )

    points_to_redeem = req.pointsToRedeem
    redemption_discount = Decimal("0.00")
    lp: LoyaltyPoints | None = None
    if points_to_redeem > 0:
        lp = (
            db.query(LoyaltyPoints)
            .filter(LoyaltyPoints.customer_id == caller.id, LoyaltyPoints.restaurant_id == restaurant.id)
            .first()
        )
        if not lp:
            raise BusinessError("No points balance found.")
        if lp.current_balance < points_to_redeem:
            raise BusinessError("Insufficient points.")
        redemption_discount = restaurant.point_value_in_rupees * points_to_redeem
        if redemption_discount > total_amount:
            redemption_discount = total_amount

    amount_paid = total_amount - redemption_discount
    points_earned = int(
        (amount_paid / Decimal("100")).quantize(Decimal("1"), rounding=ROUND_DOWN)
        * restaurant.points_per_hundred_rupees
    )

    order = Order(
        restaurant_id=restaurant.id,
        customer_id=caller.id,
        table_id=table.id if table else None,
        order_type=req.orderType,
        status=OrderStatus.PENDING,
        payment_status=PaymentStatus.PENDING,
        total_amount=total_amount,
        points_redeemed=points_to_redeem,
        redemption_discount=redemption_discount,
        amount_paid=amount_paid,
        points_earned=points_earned,
        delivery_address=req.deliveryAddress,
        special_instructions=req.specialInstructions,
        items=order_items,
    )
    db.add(order)
    db.flush()

    if points_to_redeem > 0 and lp is not None:
        lp.total_points_redeemed += points_to_redeem
        lp.current_balance -= points_to_redeem
        lp.last_updated_at = datetime.now()
        db.add(
            PointsTransaction(
                customer_id=caller.id,
                restaurant_id=restaurant.id,
                order_id=order.id,
                type=TransactionType.REDEEM,
                points=points_to_redeem,
                description=f"Redeemed {points_to_redeem} points on order #{order.id}",
            )
        )

    if points_earned > 0:
        lp_earn = (
            db.query(LoyaltyPoints)
            .filter(LoyaltyPoints.customer_id == caller.id, LoyaltyPoints.restaurant_id == restaurant.id)
            .first()
        )
        if lp_earn is None:
            lp_earn = LoyaltyPoints(
                customer_id=caller.id,
                restaurant_id=restaurant.id,
                current_balance=0,
                total_points_earned=0,
                total_points_redeemed=0,
            )
            db.add(lp_earn)
        lp_earn.total_points_earned += points_earned
        lp_earn.current_balance += points_earned
        lp_earn.last_updated_at = datetime.now()
        db.add(
            PointsTransaction(
                customer_id=caller.id,
                restaurant_id=restaurant.id,
                order_id=order.id,
                type=TransactionType.EARN,
                points=points_earned,
                description=f"Earned {points_earned} points on order #{order.id}",
            )
        )

    db.commit()
    db.refresh(order)
    return order_to_response(order)


@router.post("/{order_id}/pay", response_model=OrderResponse)
def pay_order(
    order_id: int,
    req: PayOrderRequest,
    caller: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> OrderResponse:
    order = db.query(Order).filter(Order.id == order_id).first()
    if not order:
        raise ResourceNotFoundError(f"Order not found: {order_id}")

    if caller.role != UserRole.ADMIN and order.customer_id != caller.id:
        raise UnauthorizedError("You can only pay for your own orders.")
    if order.payment_status == PaymentStatus.PAID:
        raise BusinessError(f"Order #{order_id} is already paid.")

    order.payment_status = PaymentStatus.PAID
    order.upi_transaction_id = req.upiTransactionId
    db.commit()
    db.refresh(order)
    return order_to_response(order)


@router.get("/my", response_model=list[OrderResponse])
def my_orders(
    caller: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[OrderResponse]:
    if caller.role == UserRole.ADMIN:
        orders = db.query(Order).order_by(Order.created_at.desc()).all()
    else:
        orders = (
            db.query(Order)
            .filter(Order.customer_id == caller.id)
            .order_by(Order.created_at.desc())
            .all()
        )
    return [order_to_response(o) for o in orders]


@router.get("/kitchen/{restaurant_id}", response_model=list[OrderResponse])
def kitchen_orders(
    restaurant_id: int,
    caller: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[OrderResponse]:
    restaurant = db.query(Restaurant).filter(Restaurant.id == restaurant_id).first()
    if not restaurant:
        raise ResourceNotFoundError(f"Restaurant not found: {restaurant_id}")
    require_cafe_owner_or_admin(caller, restaurant)

    orders = (
        db.query(Order)
        .filter(Order.restaurant_id == restaurant_id, Order.status != OrderStatus.COMPLETED)
        .order_by(Order.created_at.desc())
        .all()
    )
    return [order_to_response(o) for o in orders]


@router.get("/{order_id}", response_model=OrderResponse)
def get_order(
    order_id: int,
    caller: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> OrderResponse:
    order = db.query(Order).filter(Order.id == order_id).first()
    if not order:
        raise ResourceNotFoundError(f"Order not found: {order_id}")

    is_customer = order.customer_id == caller.id
    is_cafe_owner = order.restaurant.owner_id == caller.id
    if caller.role != UserRole.ADMIN and not is_customer and not is_cafe_owner:
        raise UnauthorizedError(f"Access denied to order #{order_id}")
    return order_to_response(order)


@router.patch("/{order_id}/status", response_model=OrderResponse)
def update_status(
    order_id: int,
    req: UpdateOrderStatusRequest,
    caller: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> OrderResponse:
    order = db.query(Order).filter(Order.id == order_id).first()
    if not order:
        raise ResourceNotFoundError(f"Order not found: {order_id}")
    require_cafe_owner_or_admin(caller, order.restaurant)

    order.status = req.status
    if req.status == OrderStatus.COMPLETED:
        order.payment_status = PaymentStatus.PAID
    db.commit()
    db.refresh(order)
    return order_to_response(order)
