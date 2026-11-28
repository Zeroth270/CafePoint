package com.cafeidea.dto.request;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;

public record UpdateLoyaltyConfigRequest(
    @Min(1) int pointsPerHundredRupees,
    @Min(1) int redemptionThreshold,
    @NotNull @DecimalMin("0.01") BigDecimal pointValueInRupees
) {}
