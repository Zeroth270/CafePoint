package com.cafeidea.dto.response;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record MenuItemResponse(
    Long id,
    String name,
    String description,
    String ingredients,
    String category,
    String imageUrl,
    BigDecimal price,
    boolean available,
    boolean redeemable,
    int pointsCost,
    boolean availableForDelivery,
    LocalDateTime createdAt
) {}
