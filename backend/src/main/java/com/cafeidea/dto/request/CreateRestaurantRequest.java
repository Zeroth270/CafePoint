package com.cafeidea.dto.request;

import com.cafeidea.enums.SubscriptionPlan;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;

public record CreateRestaurantRequest(
    @NotBlank String name,
    String description,
    String address,
    String phone,
    String email,
    @NotNull SubscriptionPlan subscriptionPlan,
    @NotBlank String ownerPhone,
    String ownerName,
    @Min(1) int pointsPerHundredRupees,
    @Min(1) int redemptionThreshold,
    @NotNull @DecimalMin("0.01") BigDecimal pointValueInRupees
) {}
