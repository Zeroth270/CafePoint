package com.cafeidea.dto.request;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;

public record CreateMenuItemRequest(
    @NotBlank String name,
    String description,
    String ingredients,
    String category,
    String imageUrl,
    @NotNull @DecimalMin("0.01") BigDecimal price,
    boolean available,
    boolean redeemable,
    int pointsCost,
    boolean availableForDelivery
) {}
