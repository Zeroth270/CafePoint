package com.cafeidea.dto.response;

import java.time.LocalDateTime;

public record PointsTransactionResponse(
    Long id,
    String type,
    int points,
    String description,
    Long orderId,
    LocalDateTime createdAt
) {}
