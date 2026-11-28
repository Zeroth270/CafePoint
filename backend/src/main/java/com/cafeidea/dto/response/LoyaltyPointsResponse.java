package com.cafeidea.dto.response;

public record LoyaltyPointsResponse(
    Long restaurantId,
    String restaurantName,
    int currentBalance,
    int totalEarned,
    int totalRedeemed,
    int redemptionThreshold,
    boolean canRedeem
) {}
