package com.cafeidea.dto.request;

import jakarta.validation.constraints.NotBlank;

public record PayOrderRequest(
    @NotBlank(message = "UPI transaction ID is required") String upiTransactionId
) {}
