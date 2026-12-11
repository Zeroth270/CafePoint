import os
import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

# Use an isolated temporary SQLite database for tests
TEST_DB = Path(__file__).parent / "test_cafepoint.db"
if TEST_DB.exists():
    TEST_DB.unlink()

os.environ["DATABASE_URL"] = f"sqlite:///{TEST_DB.as_posix()}"
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from main import app  # noqa: E402
from app.routers.billing import _compute_signature  # noqa: E402
from app.database import SessionLocal, engine  # noqa: E402
from app.models import Order  # noqa: E402


@pytest.fixture(scope="module")
def client():
    with TestClient(app) as c:
        yield c
    engine.dispose()
    if TEST_DB.exists():
        TEST_DB.unlink()


def _login(client: TestClient, email: str, password: str, role: str) -> str:
    res = client.post("/api/auth/login", json={"email": email, "password": password, "role": role})
    assert res.status_code == 200, res.text
    return res.json()["token"]


def test_health(client: TestClient):
    res = client.get("/health")
    assert res.status_code == 200
    assert res.json() == {"status": "ok"}


def test_auth_login_and_register(client: TestClient):
    # Seeded users work
    cust_token = _login(client, "sahil@cafeidea.in", "customer123", "CUSTOMER")
    assert cust_token

    # Role mismatch returns 403
    bad_role = client.post(
        "/api/auth/login",
        json={"email": "sahil@cafeidea.in", "password": "customer123", "role": "ADMIN"},
    )
    assert bad_role.status_code == 403

    # Register new customer
    reg = client.post(
        "/api/auth/register",
        json={
            "name": "Test User",
            "email": "newuser@cafepoint.in",
            "password": "password123",
            "role": "CUSTOMER",
            "phone": "9123456789",
        },
    )
    assert reg.status_code == 200, reg.text
    body = reg.json()
    assert body["role"] == "CUSTOMER"
    assert body["isNewUser"] is True
    assert body["token"]

    # Admin self-registration is blocked
    admin_reg = client.post(
        "/api/auth/register",
        json={
            "name": "Fake Admin",
            "email": "fakeadmin@cafepoint.in",
            "password": "password123",
            "role": "ADMIN",
        },
    )
    assert admin_reg.status_code == 403


def test_restaurants_and_menu_public_and_owner(client: TestClient):
    res = client.get("/api/restaurants")
    assert res.status_code == 200
    cafes = res.json()
    assert len(cafes) == 3

    roast = next(c for c in cafes if "Roast" in c["name"])
    menu_res = client.get(f"/api/menu/restaurant/{roast['id']}")
    assert menu_res.status_code == 200
    assert len(menu_res.json()) == 6

    # Owner can add, update, delete menu item in own cafe
    owner_token = _login(client, "priya@cafeidea.in", "owner123", "RESTAURANT_OWNER")
    headers = {"Authorization": f"Bearer {owner_token}"}

    add_res = client.post(
        f"/api/menu/restaurant/{roast['id']}",
        headers=headers,
        json={
            "name": "Hazelnut Latte",
            "description": "Rich espresso with roasted hazelnut syrup.",
            "ingredients": "Espresso, Milk, Hazelnut",
            "category": "Coffee",
            "imageUrl": "/images/menu/cappuccino.jpg",
            "price": 190.0,
            "available": True,
            "redeemable": False,
            "pointsCost": 0,
            "availableForDelivery": False,
        },
    )
    assert add_res.status_code == 200, add_res.text
    item_id = add_res.json()["id"]

    upd_res = client.put(
        f"/api/menu/{item_id}",
        headers=headers,
        json={
            "name": "Hazelnut Latte Grande",
            "description": "Updated description",
            "ingredients": "Espresso, Milk, Hazelnut",
            "category": "Coffee",
            "imageUrl": "/images/menu/cappuccino.jpg",
            "price": 210.0,
            "available": True,
            "redeemable": False,
            "pointsCost": 0,
            "availableForDelivery": False,
        },
    )
    assert upd_res.status_code == 200
    assert upd_res.json()["price"] == 210.0

    del_res = client.delete(f"/api/menu/{item_id}", headers=headers)
    assert del_res.status_code == 204


def test_order_payment_pdf_qr_loyalty_and_review_flow(client: TestClient):
    cust_token = _login(client, "sahil@cafeidea.in", "customer123", "CUSTOMER")
    owner_token = _login(client, "priya@cafeidea.in", "owner123", "RESTAURANT_OWNER")
    cust_headers = {"Authorization": f"Bearer {cust_token}"}
    owner_headers = {"Authorization": f"Bearer {owner_token}"}

    cafes = client.get("/api/restaurants").json()
    roast = next(c for c in cafes if "Roast" in c["name"])
    menu = client.get(f"/api/menu/restaurant/{roast['id']}").json()
    cappuccino = menu[0]

    # Place dine-in order with 50 loyalty points redeemed
    order_res = client.post(
        "/api/orders",
        headers=cust_headers,
        json={
            "restaurantId": roast["id"],
            "tableId": roast["tables"][0]["id"],
            "orderType": "DINE_IN",
            "items": [{"menuItemId": cappuccino["id"], "quantity": 2}],
            "pointsToRedeem": 50,
            "specialInstructions": "Extra hot",
        },
    )
    assert order_res.status_code == 200, order_res.text
    order = order_res.json()
    order_id = order["id"]
    assert order["paymentStatus"] == "PENDING"
    assert order["pointsRedeemed"] == 50

    # Pay order
    pay_res = client.post(
        f"/api/orders/{order_id}/pay",
        headers=cust_headers,
        json={"upiTransactionId": "UPI-FASTAPI-999"},
    )
    assert pay_res.status_code == 200
    assert pay_res.json()["paymentStatus"] == "PAID"

    # Download PDF bill with QR
    pdf_res = client.get(f"/api/billing/order/{order_id}/pdf", headers=cust_headers)
    assert pdf_res.status_code == 200
    assert pdf_res.headers["content-type"] == "application/pdf"
    assert pdf_res.content.startswith(b"%PDF-")

    # Owner verifies QR signature
    with SessionLocal() as db:
        db_order = db.query(Order).filter(Order.id == order_id).first()
        sig = _compute_signature(db_order)

    verify_ok = client.get(
        f"/api/billing/verify?orderId={order_id}&sig={sig}",
        headers=owner_headers,
    )
    assert verify_ok.status_code == 200
    assert verify_ok.json()["valid"] is True
    assert verify_ok.json()["signatureValid"] is True

    verify_bad = client.get(
        f"/api/billing/verify?orderId={order_id}&sig=0000000000000000",
        headers=owner_headers,
    )
    assert verify_bad.status_code == 200
    assert verify_bad.json()["valid"] is False

    # Kitchen updates status
    kitchen_res = client.get(f"/api/orders/kitchen/{roast['id']}", headers=owner_headers)
    assert kitchen_res.status_code == 200
    assert any(o["id"] == order_id for o in kitchen_res.json())

    status_res = client.patch(
        f"/api/orders/{order_id}/status",
        headers=owner_headers,
        json={"status": "READY"},
    )
    assert status_res.status_code == 200
    assert status_res.json()["status"] == "READY"

    # Loyalty check
    loyalty_res = client.get(f"/api/loyalty/restaurant/{roast['id']}", headers=cust_headers)
    assert loyalty_res.status_code == 200
    assert loyalty_res.json()["totalRedeemed"] == 50

    tx_res = client.get(f"/api/loyalty/restaurant/{roast['id']}/transactions", headers=cust_headers)
    assert tx_res.status_code == 200
    assert len(tx_res.json()) >= 2

    # Review submission
    rev_res = client.post(
        "/api/reviews",
        headers=cust_headers,
        json={"orderId": order_id, "rating": 5, "comment": "Smooth espresso and fast service!"},
    )
    assert rev_res.status_code == 200
    assert rev_res.json()["rating"] == 5

    dup_rev = client.post(
        "/api/reviews",
        headers=cust_headers,
        json={"orderId": order_id, "rating": 4, "comment": "Duplicate"},
    )
    assert dup_rev.status_code == 400
