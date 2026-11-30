import hashlib
import hmac
from io import BytesIO
from urllib.parse import quote_plus

from fastapi import APIRouter, Depends, Query, Response
import qrcode
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import Image, Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle
from sqlalchemy.orm import Session

from app.config import get_settings
from app.database import get_db
from app.models import Order, PaymentStatus, User
from app.schemas import BillVerificationResponse, OrderItemResponse
from app.security import get_current_user, require_cafe_owner_or_admin
from app.utils import ResourceNotFoundError

router = APIRouter(prefix="/billing", tags=["Billing"])


def _compute_signature(order: Order) -> str:
    settings = get_settings()
    amt = f"{order.amount_paid:.2f}"
    upi = order.upi_transaction_id or ""
    data = f"{order.id}|{order.restaurant_id}|{amt}|{order.payment_status.value}|{upi}"
    digest = hmac.new(
        settings.jwt_secret.encode("utf-8"),
        data.encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()
    return digest[:16]


def _build_qr_payload(order: Order) -> str:
    settings = get_settings()
    sig = _compute_signature(order)
    item_summary = ", ".join(f"{i.menu_item.name} x{i.quantity}" for i in order.items)
    upi = order.upi_transaction_id or "N/A"
    amt = f"{order.amount_paid:.2f}"
    return (
        f"{settings.frontend_url}/verify-bill"
        f"?orderId={order.id}"
        f"&cafe={quote_plus(order.restaurant.name)}"
        f"&amt={quote_plus(amt)}"
        f"&status={order.payment_status.value}"
        f"&upi={quote_plus(upi)}"
        f"&items={quote_plus(item_summary)}"
        f"&sig={sig}"
    )


def _generate_pdf_bytes(order: Order) -> bytes:
    buf = BytesIO()
    doc = SimpleDocTemplate(buf, pagesize=A4, leftMargin=18 * mm, rightMargin=18 * mm, topMargin=16 * mm, bottomMargin=16 * mm)
    styles = getSampleStyleSheet()
    story = []

    story.append(Paragraph(f"<b>{order.restaurant.name}</b>", styles["Title"]))
    story.append(Paragraph("Tax Invoice / Bill", styles["Normal"]))
    story.append(Spacer(1, 8))

    date_str = order.created_at.strftime("%d-%m-%Y %H:%M") if order.created_at else "-"
    story.append(Paragraph(f"Order #{order.id} &nbsp;&nbsp;&nbsp; Date: {date_str}", styles["Normal"]))
    if order.table:
        story.append(Paragraph(f"Table: {order.table.table_number}", styles["Normal"]))
    story.append(Paragraph(f"Order Type: {order.order_type.value} &nbsp;&nbsp;&nbsp; Payment Status: {order.payment_status.value}", styles["Normal"]))
    if order.upi_transaction_id:
        story.append(Paragraph(f"UPI Ref: {order.upi_transaction_id}", styles["Normal"]))
    story.append(Spacer(1, 10))

    table_data = [["Item", "Qty", "Rate (Rs.)", "Amount (Rs.)"]]
    for item in order.items:
        table_data.append([
            item.menu_item.name,
            str(item.quantity),
            f"{item.unit_price:.2f}",
            f"{item.subtotal:.2f}",
        ])

    tbl = Table(table_data, colWidths=[85 * mm, 20 * mm, 30 * mm, 35 * mm])
    tbl.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.lightgrey),
        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.grey),
        ("ALIGN", (1, 0), (-1, -1), "RIGHT"),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("PADDING", (0, 0), (-1, -1), 6),
    ]))
    story.append(tbl)
    story.append(Spacer(1, 10))

    story.append(Paragraph(f"Sub-Total: Rs. {order.total_amount:.2f}", styles["Normal"]))
    if order.points_redeemed > 0:
        story.append(Paragraph(f"Points Redeemed: {order.points_redeemed} (-Rs. {order.redemption_discount:.2f})", styles["Normal"]))
    story.append(Paragraph(f"<b>Amount Paid: Rs. {order.amount_paid:.2f}</b>", styles["Heading3"]))
    if order.points_earned > 0:
        story.append(Paragraph(f"Points Earned: +{order.points_earned}", styles["Normal"]))
    story.append(Spacer(1, 12))

    if order.payment_status == PaymentStatus.PAID:
        qr_payload = _build_qr_payload(order)
        qr_img = qrcode.make(qr_payload)
        qr_buf = BytesIO()
        qr_img.save(qr_buf, format="PNG")
        qr_buf.seek(0)

        story.append(Paragraph("<b>Scan to Verify Payment & Order Details</b>", styles["Normal"]))
        story.append(Spacer(1, 6))
        story.append(Image(qr_buf, width=42 * mm, height=42 * mm))
        story.append(Paragraph(f"Order #{order.id} · Paid Rs. {order.amount_paid:.2f}", styles["Normal"]))
    else:
        story.append(Paragraph("Payment Pending — Verification QR code is generated after payment.", styles["Normal"]))

    story.append(Spacer(1, 10))
    story.append(Paragraph(f"<i>Thank you for visiting {order.restaurant.name}!</i>", styles["Normal"]))

    doc.build(story)
    return buf.getvalue()


@router.get("/order/{order_id}/pdf")
def download_bill(
    order_id: int,
    _caller: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Response:
    order = db.query(Order).filter(Order.id == order_id).first()
    if not order:
        raise ResourceNotFoundError(f"Order not found: {order_id}")

    pdf_bytes = _generate_pdf_bytes(order)
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename=bill-{order_id}.pdf"},
    )


@router.get("/verify", response_model=BillVerificationResponse)
def verify_bill(
    orderId: int = Query(...),
    sig: str = Query(...),
    caller: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> BillVerificationResponse:
    order = db.query(Order).filter(Order.id == orderId).first()
    if not order:
        raise ResourceNotFoundError(f"Order not found: {orderId}")
    require_cafe_owner_or_admin(caller, order.restaurant)

    expected_sig = _compute_signature(order)
    sig_valid = hmac.compare_digest(expected_sig, sig.strip())
    is_paid = order.payment_status == PaymentStatus.PAID

    customer_name = (
        order.customer.name
        if order.customer.name and order.customer.name.strip()
        else (order.customer.email or order.customer.phone or "Guest")
    )

    return BillVerificationResponse(
        valid=sig_valid and is_paid,
        signatureValid=sig_valid,
        orderId=order.id,
        restaurantId=order.restaurant_id,
        restaurantName=order.restaurant.name,
        customerName=customer_name,
        orderType=order.order_type.value,
        orderStatus=order.status.value,
        paymentStatus=order.payment_status.value,
        amountPaid=float(order.amount_paid),
        upiTransactionId=order.upi_transaction_id,
        createdAt=order.created_at,
        items=[
            OrderItemResponse(
                menuItemId=i.menu_item_id,
                itemName=i.menu_item.name,
                quantity=i.quantity,
                unitPrice=float(i.unit_price),
                subtotal=float(i.subtotal),
                paidWithPoints=i.paid_with_points,
            )
            for i in order.items
        ],
    )
