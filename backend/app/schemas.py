from datetime import datetime
from typing import Optional

from pydantic import BaseModel, EmailStr, Field

from app.models import OrderStatus, OrderType, PaymentStatus, SubscriptionPlan, UserRole


# ── Auth ──────────────────────────────────────────────────────────────────────


class RegisterRequest(BaseModel):
    name: str = Field(..., min_length=1)
    email: EmailStr
    password: str = Field(..., min_length=6)
    role: UserRole
    phone: Optional[str] = None


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=1)
    role: UserRole


class SendOtpRequest(BaseModel):
    phone: str = Field(..., pattern=r"^[6-9]\d{9}$")


class OtpVerifyRequest(BaseModel):
    phone: str = Field(..., min_length=1)
    otp: str = Field(..., min_length=4, max_length=6)


class AuthResponse(BaseModel):
    token: str
    email: Optional[str] = None
    phone: Optional[str] = None
    name: Optional[str] = None
    role: str
    isNewUser: bool


# ── Restaurants ───────────────────────────────────────────────────────────────


class TableResponse(BaseModel):
    id: int
    tableNumber: str
    qrCode: str
    capacity: int


class RestaurantResponse(BaseModel):
    id: int
    name: str
    description: Optional[str] = None
    address: Optional[str] = None
    phone: Optional[str] = None
    qrCode: str
    subscriptionPlan: SubscriptionPlan
    pointsPerHundredRupees: int
    redemptionThreshold: int
    pointValueInRupees: float
    tables: list[TableResponse] = []


class CreateRestaurantRequest(BaseModel):
    name: str = Field(..., min_length=1)
    description: Optional[str] = None
    address: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    subscriptionPlan: SubscriptionPlan
    ownerPhone: str = Field(..., min_length=1)
    ownerName: Optional[str] = None
    pointsPerHundredRupees: int = Field(..., ge=1)
    redemptionThreshold: int = Field(..., ge=1)
    pointValueInRupees: float = Field(..., ge=0.01)


class UpdateLoyaltyConfigRequest(BaseModel):
    pointsPerHundredRupees: int = Field(..., ge=1)
    redemptionThreshold: int = Field(..., ge=1)
    pointValueInRupees: float = Field(..., ge=0.01)


# ── Menu ──────────────────────────────────────────────────────────────────────


class CreateMenuItemRequest(BaseModel):
    name: str = Field(..., min_length=1)
    description: Optional[str] = None
    ingredients: Optional[str] = None
    category: Optional[str] = None
    imageUrl: Optional[str] = None
    price: float = Field(..., ge=0.01)
    available: bool = True
    redeemable: bool = False
    pointsCost: int = 0
    availableForDelivery: bool = False


class MenuItemResponse(BaseModel):
    id: int
    name: str
    description: Optional[str] = None
    ingredients: Optional[str] = None
    category: Optional[str] = None
    imageUrl: Optional[str] = None
    price: float
    available: bool
    redeemable: bool
    pointsCost: int
    availableForDelivery: bool
    createdAt: datetime


# ── Orders ────────────────────────────────────────────────────────────────────


class OrderItemRequest(BaseModel):
    menuItemId: int
    quantity: int = Field(..., ge=1)


class PlaceOrderRequest(BaseModel):
    restaurantId: int
    tableId: Optional[int] = None
    orderType: OrderType
    items: list[OrderItemRequest] = Field(..., min_length=1)
    pointsToRedeem: int = 0
    deliveryAddress: Optional[str] = None
    specialInstructions: Optional[str] = None


class PayOrderRequest(BaseModel):
    upiTransactionId: str = Field(..., min_length=1)


class UpdateOrderStatusRequest(BaseModel):
    status: OrderStatus


class OrderItemResponse(BaseModel):
    menuItemId: int
    itemName: str
    quantity: int
    unitPrice: float
    subtotal: float
    paidWithPoints: bool


class OrderResponse(BaseModel):
    id: int
    restaurantId: int
    restaurantName: str
    tableNumber: Optional[str] = None
    orderType: OrderType
    status: OrderStatus
    paymentStatus: PaymentStatus
    totalAmount: float
    pointsRedeemed: int
    redemptionDiscount: float
    amountPaid: float
    pointsEarned: int
    deliveryAddress: Optional[str] = None
    specialInstructions: Optional[str] = None
    items: list[OrderItemResponse] = []
    createdAt: datetime
    updatedAt: datetime


# ── Billing ───────────────────────────────────────────────────────────────────


class BillVerificationResponse(BaseModel):
    valid: bool
    signatureValid: bool
    orderId: int
    restaurantId: int
    restaurantName: str
    customerName: str
    orderType: str
    orderStatus: str
    paymentStatus: str
    amountPaid: float
    upiTransactionId: Optional[str] = None
    createdAt: datetime
    items: list[OrderItemResponse] = []


# ── Loyalty ───────────────────────────────────────────────────────────────────


class LoyaltyPointsResponse(BaseModel):
    restaurantId: int
    restaurantName: str
    currentBalance: int
    totalEarned: int
    totalRedeemed: int
    redemptionThreshold: int
    canRedeem: bool


class PointsTransactionResponse(BaseModel):
    id: int
    type: str
    points: int
    description: Optional[str] = None
    orderId: Optional[int] = None
    createdAt: datetime


# ── Reviews ───────────────────────────────────────────────────────────────────


class CreateReviewRequest(BaseModel):
    orderId: int
    rating: int = Field(..., ge=1, le=5)
    comment: str = Field(..., min_length=1, max_length=1000)


class ReviewResponse(BaseModel):
    id: int
    restaurantId: int
    orderId: int
    customerName: str
    rating: int
    comment: str
    createdAt: datetime
