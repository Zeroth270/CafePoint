package com.cafeidea.service;

import com.cafeidea.dto.request.LoginRequest;
import com.cafeidea.dto.request.RegisterRequest;
import com.cafeidea.dto.response.AuthResponse;

public interface AuthService {
    void sendOtp(String phone);
    AuthResponse verifyOtp(String phone, String otp);
    AuthResponse register(RegisterRequest request);
    AuthResponse login(LoginRequest request);
}
