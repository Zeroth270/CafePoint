package com.cafeidea.dto.request;

import com.cafeidea.enums.OrderType;
import jakarta.validation.constraints.*;
import java.util.List;

public record PlaceOrderRequest(
    @NotNull Long restaurantId,
    Long tableId,            // null for delivery orders
    @NotNull OrderType orderType,
    @NotEmpty List<OrderItemRequest> items,
    int pointsToRedeem,     // 0 = do not redeem
    String deliveryAddress,
    String specialInstructions
) {
    public record OrderItemRequest(
        @NotNull Long menuItemId,
        @Min(1) int quantity
    ) {}
}
