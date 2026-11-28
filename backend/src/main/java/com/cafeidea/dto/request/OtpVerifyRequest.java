package com.cafeidea.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record OtpVerifyRequest(
    @NotBlank String phone,
    @NotBlank @Size(min = 4, max = 6) String otp
) {}
