package com.cafeidea.dto.response;

import com.cafeidea.enums.OrderStatus;
import com.cafeidea.enums.OrderType;
import com.cafeidea.enums.PaymentStatus;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public record OrderResponse(
    Long id,
    Long restaurantId,
    String restaurantName,
    String tableNumber,
    OrderType orderType,
    OrderStatus status,
    PaymentStatus paymentStatus,
    BigDecimal totalAmount,
    int pointsRedeemed,
    BigDecimal redemptionDiscount,
    BigDecimal amountPaid,
    int pointsEarned,
    String deliveryAddress,
    String specialInstructions,
    List<OrderItemResponse> items,
    LocalDateTime createdAt,
    LocalDateTime updatedAt
) {
    public record OrderItemResponse(
        Long menuItemId,
        String itemName,
        int quantity,
        BigDecimal unitPrice,
        BigDecimal subtotal,
        boolean paidWithPoints
    ) {}
}
