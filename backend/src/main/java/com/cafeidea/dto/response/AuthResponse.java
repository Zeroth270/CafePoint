package com.cafeidea.dto.response;

public record AuthResponse(
    String token,
    String email,
    String phone,
    String name,
    String role,
    boolean isNewUser
) {}
