package com.cafeidea.dto.response;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public record BillVerificationResponse(
    boolean valid,
    boolean signatureValid,
    Long orderId,
    Long restaurantId,
    String restaurantName,
    String customerName,
    String orderType,
    String orderStatus,
    String paymentStatus,
    BigDecimal amountPaid,
    String upiTransactionId,
    LocalDateTime createdAt,
    List<OrderResponse.OrderItemResponse> items
) {}
