package com.cafeidea.dto.response;

import com.cafeidea.enums.SubscriptionPlan;

import java.math.BigDecimal;
import java.util.List;

public record RestaurantResponse(
    Long id,
    String name,
    String description,
    String address,
    String phone,
    String qrCode,
    SubscriptionPlan subscriptionPlan,
    int pointsPerHundredRupees,
    int redemptionThreshold,
    BigDecimal pointValueInRupees,
    List<TableResponse> tables
) {
    public record TableResponse(
        Long id,
        String tableNumber,
        String qrCode,
        int capacity
    ) {}
}
