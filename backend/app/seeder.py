from datetime import datetime
from decimal import Decimal
import logging

from sqlalchemy import or_
from sqlalchemy.orm import Session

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
    Review,
    SubscriptionPlan,
    TransactionType,
    User,
    UserRole,
)
from app.security import hash_password

logger = logging.getLogger("cafepoint.seeder")


def _ensure_user(db: Session, phone: str, email: str, raw_password: str, name: str, role: UserRole) -> User:
    user = db.query(User).filter(or_(User.email == email, User.phone == phone)).first()
    if user is None:
        user = User(
            phone=phone,
            email=email,
            password=hash_password(raw_password),
            name=name,
            role=role,
            verified=True,
        )
        db.add(user)
        db.flush()
        return user

    changed = False
    if not user.email:
        user.email = email
        changed = True
    if not user.password:
        user.password = hash_password(raw_password)
        changed = True
    if not user.name:
        user.name = name
        changed = True
    if user.role != role:
        user.role = role
        changed = True
    if not user.verified:
        user.verified = True
        changed = True
    if changed:
        db.flush()
    return user


def _save_item(
    db: Session,
    restaurant: Restaurant,
    name: str,
    description: str,
    ingredients: str,
    category: str,
    image_url: str,
    price: str,
    redeemable: bool,
    points_cost: int,
    available_for_delivery: bool,
) -> MenuItem:
    item = MenuItem(
        restaurant_id=restaurant.id,
        name=name,
        description=description,
        ingredients=ingredients,
        category=category,
        image_url=image_url,
        price=Decimal(price),
        available=True,
        redeemable=redeemable,
        points_cost=points_cost,
        available_for_delivery=available_for_delivery,
    )
    db.add(item)
    db.flush()
    return item


def _create_order(
    db: Session,
    restaurant: Restaurant,
    customer: User,
    table: RestaurantTable | None,
    order_type: OrderType,
    status: OrderStatus,
    payment_status: PaymentStatus,
    points_earned: int,
    delivery_address: str | None,
    instructions: str | None,
    line_items: list[tuple[MenuItem, int]],
    upi_tx: str | None = None,
) -> Order:
    total = sum((mi.price * qty for mi, qty in line_items), Decimal("0.00"))
    order = Order(
        restaurant_id=restaurant.id,
        customer_id=customer.id,
        table_id=table.id if table else None,
        order_type=order_type,
        status=status,
        payment_status=payment_status,
        total_amount=total,
        points_redeemed=0,
        redemption_discount=Decimal("0.00"),
        amount_paid=total,
        points_earned=points_earned,
        upi_transaction_id=upi_tx,
        delivery_address=delivery_address,
        special_instructions=instructions,
    )
    db.add(order)
    db.flush()

    for mi, qty in line_items:
        db.add(
            OrderItem(
                order_id=order.id,
                menu_item_id=mi.id,
                quantity=qty,
                unit_price=mi.price,
                subtotal=mi.price * qty,
                paid_with_points=False,
            )
        )
    db.flush()
    return order


def seed_database(db: Session) -> None:
    """Seed initial demo users, restaurants, menu items, orders, reviews, and loyalty points."""
    _ensure_user(db, "9999999999", "admin@cafeidea.in", "admin123", "Platform Admin", UserRole.ADMIN)
    owner1 = _ensure_user(db, "9800000001", "aarav@cafeidea.in", "owner123", "Aarav Sharma", UserRole.RESTAURANT_OWNER)
    owner2 = _ensure_user(db, "9800000002", "priya@cafeidea.in", "owner123", "Priya Nair", UserRole.RESTAURANT_OWNER)
    owner3 = _ensure_user(db, "9800000003", "rohan@cafeidea.in", "owner123", "Rohan Verma", UserRole.RESTAURANT_OWNER)
    customer1 = _ensure_user(db, "9876543210", "sahil@cafeidea.in", "customer123", "Sahil", UserRole.CUSTOMER)
    customer2 = _ensure_user(db, "9876543211", "ananya@cafeidea.in", "customer123", "Ananya Patel", UserRole.CUSTOMER)

    if db.query(Restaurant).count() > 0:
        db.commit()
        return

    logger.info("Seeding demo data for CafePoint...")

    chai_corner = Restaurant(
        name="Chai & Samosa Corner",
        description="Authentic street-style masala chai, hot samosas, and quick bites.",
        address="14 MG Road, Indiranagar, Bengaluru",
        phone="9800000001",
        email="hello@chaicorner.in",
        qr_code="QR-CHAI-001",
        subscription_plan=SubscriptionPlan.BASIC,
        active=True,
        points_per_hundred_rupees=5,
        redemption_threshold=100,
        point_value_in_rupees=Decimal("0.50"),
        owner_id=owner1.id,
    )
    roast_crumb = Restaurant(
        name="Roast & Crumb Café",
        description="Specialty pour-over coffee, artisanal sourdough sandwiches, and desserts.",
        address="88 Church Street, Bengaluru",
        phone="9800000002",
        email="care@roastandcrumb.in",
        qr_code="QR-ROAST-002",
        subscription_plan=SubscriptionPlan.STANDARD,
        active=True,
        points_per_hundred_rupees=10,
        redemption_threshold=250,
        point_value_in_rupees=Decimal("0.50"),
        owner_id=owner2.id,
    )
    spice_garden = Restaurant(
        name="Spice Garden Kitchen",
        description="North Indian & Mughlai dining with dine-in and express home delivery.",
        address="22 Jubilee Hills, Hyderabad",
        phone="9800000003",
        email="orders@spicegarden.in",
        qr_code="QR-SPICE-003",
        subscription_plan=SubscriptionPlan.PREMIUM,
        active=True,
        points_per_hundred_rupees=15,
        redemption_threshold=300,
        point_value_in_rupees=Decimal("1.00"),
        owner_id=owner3.id,
    )
    db.add_all([chai_corner, roast_crumb, spice_garden])
    db.flush()

    rc_t1 = RestaurantTable(restaurant_id=roast_crumb.id, table_number="T1", qr_code="QR-ROAST-T1", capacity=2, active=True)
    rc_t2 = RestaurantTable(restaurant_id=roast_crumb.id, table_number="T2", qr_code="QR-ROAST-T2", capacity=4, active=True)
    db.add_all([
        rc_t1,
        rc_t2,
        RestaurantTable(restaurant_id=roast_crumb.id, table_number="T3", qr_code="QR-ROAST-T3", capacity=4, active=True),
        RestaurantTable(restaurant_id=roast_crumb.id, table_number="T4", qr_code="QR-ROAST-T4", capacity=6, active=True),
        RestaurantTable(restaurant_id=spice_garden.id, table_number="T1", qr_code="QR-SPICE-T1", capacity=4, active=True),
        RestaurantTable(restaurant_id=spice_garden.id, table_number="T2", qr_code="QR-SPICE-T2", capacity=6, active=True),
        RestaurantTable(restaurant_id=spice_garden.id, table_number="T3", qr_code="QR-SPICE-T3", capacity=2, active=True),
    ])
    db.flush()

    # Chai & Samosa Corner
    _save_item(db, chai_corner, "Masala Chai", "Freshly brewed Assam tea with cardamom, ginger, and cloves.", "Assam Tea, Milk, Ginger, Cardamom, Cloves, Sugar", "Beverages", "/images/menu/masala-chai.jpg", "30.00", False, 0, False)
    _save_item(db, chai_corner, "Punjabi Samosa (2 pcs)", "Crispy golden pastry stuffed with spiced potatoes and green peas.", "Refined Flour, Potatoes, Green Peas, Cumin, Coriander, Tamarind Chutney", "Snacks", "/images/menu/samosa.jpg", "40.00", True, 80, False)
    _save_item(db, chai_corner, "Bun Maska", "Soft toasted sweet bun slathered with whipped salted butter.", "Sweet Bun, Salted Butter", "Snacks", "/images/menu/bun-maska.jpg", "45.00", False, 0, False)
    _save_item(db, chai_corner, "Vada Pav", "Mumbai-style spiced potato fritter in a soft pav with garlic chutney.", "Pav, Potato, Gram Flour, Garlic, Green Chilli", "Snacks", "/images/menu/vada-pav.jpg", "35.00", False, 0, False)
    _save_item(db, chai_corner, "Cold Coffee", "Chilled blended coffee topped with cocoa dust.", "Espresso, Chilled Milk, Sugar, Ice, Cocoa", "Beverages", "/images/menu/cold-coffee.jpg", "80.00", True, 120, False)

    # Roast & Crumb Café
    cappuccino = _save_item(db, roast_crumb, "Artisan Cappuccino", "Double-shot Arabica espresso with velvety microfoam.", "100% Arabica Espresso, Steamed Milk", "Coffee", "/images/menu/cappuccino.jpg", "160.00", False, 0, False)
    _save_item(db, roast_crumb, "Iced Americano", "Chilled double espresso over crystal ice.", "100% Arabica Espresso, Filtered Water, Ice", "Coffee", "/images/menu/iced-americano.jpg", "150.00", False, 0, False)
    paneer_sandwich = _save_item(db, roast_crumb, "Grilled Paneer Sandwich", "Herb-marinated cottage cheese, caramelized onions, and mint mayo on multigrain.", "Paneer, Multigrain Bread, Mint Mayo, Bell Peppers, Mozzarella", "Sandwiches", "/images/menu/paneer-sandwich.jpg", "250.00", True, 250, False)
    _save_item(db, roast_crumb, "Avocado Sourdough Toast", "Smashed Hass avocado, cherry tomatoes, and chili flakes on toasted sourdough.", "Sourdough Bread, Avocado, Cherry Tomatoes, Olive Oil, Chili Flakes", "All-Day Breakfast", "/images/menu/avocado-toast.jpg", "290.00", False, 0, False)
    tiramisu = _save_item(db, roast_crumb, "Classic Tiramisu", "Espresso-soaked savoiardi layered with mascarpone cream.", "Mascarpone, Espresso, Savoiardi, Cocoa Powder, Cream", "Desserts", "/images/menu/tiramisu.jpg", "220.00", True, 200, False)
    _save_item(db, roast_crumb, "Blueberry Muffin", "Warm bakery-style muffin bursting with wild blueberries.", "Flour, Butter, Blueberries, Sugar, Vanilla", "Bakery", "/images/menu/blueberry-muffin.jpg", "120.00", False, 0, False)

    # Spice Garden Kitchen
    paneer_tikka = _save_item(db, spice_garden, "Paneer Tikka Masala", "Char-grilled cottage cheese cubes simmered in rich tomato-cashew gravy.", "Paneer, Tomato, Cashew, Cream, Garam Masala, Kasuri Methi", "Main Course", "/images/menu/paneer-tikka-masala.jpg", "340.00", False, 0, True)
    butter_naan = _save_item(db, spice_garden, "Butter Naan", "Tandoor-baked flatbread brushed with melted butter.", "Refined Flour, Yogurt, Butter, Nigella Seeds", "Breads", "/images/menu/butter-naan.jpg", "60.00", False, 0, True)
    _save_item(db, spice_garden, "Veg Dum Biryani", "Fragrant basmati rice slow-cooked with seasonal vegetables and saffron.", "Basmati Rice, Saffron, Mixed Vegetables, Mint, Whole Spices", "Rice & Biryani", "/images/menu/veg-biryani.jpg", "310.00", True, 300, True)
    mango_lassi = _save_item(db, spice_garden, "Mango Lassi", "Creamy Alphonso mango yogurt smoothie with a hint of cardamom.", "Alphonso Mango, Curd, Sugar, Cardamom", "Beverages", "/images/menu/mango-lassi.jpg", "110.00", False, 0, True)
    _save_item(db, spice_garden, "Gulab Jamun (2 pcs)", "Warm milk-solid dumplings soaked in rose-cardamom syrup.", "Khoya, Sugar, Rose Water, Cardamom, Pistachio", "Desserts", "/images/menu/gulab-jamun.jpg", "90.00", True, 100, True)

    completed_rc_order = _create_order(
        db, roast_crumb, customer1, rc_t1, OrderType.DINE_IN, OrderStatus.COMPLETED,
        PaymentStatus.PAID, 25, None, "Extra crispy sandwich please",
        [(paneer_sandwich, 1), (cappuccino, 1)], upi_tx="UPI-DEMO-901234",
    )
    db.add(
        Review(
            restaurant_id=roast_crumb.id,
            customer_id=customer1.id,
            order_id=completed_rc_order.id,
            rating=5,
            comment="Crispy grilled paneer sandwich and velvety cappuccino. Quick table service!",
        )
    )
    _create_order(
        db, roast_crumb, customer2, rc_t2, OrderType.DINE_IN, OrderStatus.PREPARING,
        PaymentStatus.PENDING, 0, None, "Less sugar in tiramisu",
        [(cappuccino, 2), (tiramisu, 1)],
    )
    _create_order(
        db, spice_garden, customer1, None, OrderType.ONLINE_DELIVERY, OrderStatus.PENDING,
        PaymentStatus.PAID, 60, "Flat 402, Palm Meadows, Whitefield, Bengaluru", "Ring the bell twice",
        [(paneer_tikka, 1), (butter_naan, 2), (mango_lassi, 1)],
    )

    db.add_all([
        LoyaltyPoints(
            customer_id=customer1.id,
            restaurant_id=roast_crumb.id,
            total_points_earned=275,
            total_points_redeemed=0,
            current_balance=275,
            last_updated_at=datetime.now(),
        ),
        PointsTransaction(
            customer_id=customer1.id,
            restaurant_id=roast_crumb.id,
            order_id=completed_rc_order.id,
            type=TransactionType.EARN,
            points=40,
            description=f"Earned 40 points on order #{completed_rc_order.id}",
        ),
        PointsTransaction(
            customer_id=customer1.id,
            restaurant_id=roast_crumb.id,
            type=TransactionType.EARN,
            points=235,
            description="Welcome & repeat visit bonus points",
        ),
        LoyaltyPoints(
            customer_id=customer1.id,
            restaurant_id=spice_garden.id,
            total_points_earned=60,
            total_points_redeemed=0,
            current_balance=60,
            last_updated_at=datetime.now(),
        ),
        PointsTransaction(
            customer_id=customer1.id,
            restaurant_id=spice_garden.id,
            type=TransactionType.EARN,
            points=60,
            description="Earned 60 points on online delivery order",
        ),
    ])
    db.commit()
    logger.info("Seeded 3 restaurants, 7 tables, 16 menu items, 3 orders.")
