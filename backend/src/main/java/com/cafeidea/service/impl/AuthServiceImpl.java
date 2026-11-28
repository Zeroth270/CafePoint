package com.cafeidea.service.impl;

import com.cafeidea.dto.request.LoginRequest;
import com.cafeidea.dto.request.RegisterRequest;
import com.cafeidea.dto.response.AuthResponse;
import com.cafeidea.entity.User;
import com.cafeidea.enums.UserRole;
import com.cafeidea.exception.BusinessException;
import com.cafeidea.exception.UnauthorizedException;
import com.cafeidea.repository.UserRepository;
import com.cafeidea.security.JwtTokenProvider;
import com.cafeidea.service.AuthService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Random;

@Slf4j
@Service
@RequiredArgsConstructor
public class AuthServiceImpl implements AuthService {

    private final UserRepository userRepository;
    private final JwtTokenProvider jwtTokenProvider;
    private final PasswordEncoder passwordEncoder;

    @Value("${app.otp.expiry-minutes}")
    private int otpExpiryMinutes;

    @Override
    @Transactional
    public void sendOtp(String phone) {
        User user = userRepository.findByPhone(phone)
                .orElseGet(() -> User.builder()
                        .phone(phone)
                        .role(UserRole.CUSTOMER)
                        .verified(false)
                        .build());

        String otp = generateOtp();
        user.setOtp(otp);
        user.setOtpExpiry(LocalDateTime.now().plusMinutes(otpExpiryMinutes));
        userRepository.save(user);

        // TODO: Integrate with SMS gateway (e.g., MSG91, Twilio) to send real OTP
        log.info("OTP for {} : {}", phone, otp);
    }

    @Override
    @Transactional
    public AuthResponse verifyOtp(String phone, String otp) {
        User user = userRepository.findByPhone(phone)
                .orElseThrow(() -> new BusinessException("User not found. Please request OTP first."));

        if (user.getOtp() == null || !user.getOtp().equals(otp)) {
            throw new BusinessException("Invalid OTP.");
        }
        if (user.getOtpExpiry() == null || LocalDateTime.now().isAfter(user.getOtpExpiry())) {
            throw new BusinessException("OTP has expired. Please request a new one.");
        }

        boolean isNewUser = !user.isVerified();
        user.setVerified(true);
        user.setOtp(null);
        user.setOtpExpiry(null);
        userRepository.save(user);

        String subject = user.getEmail() != null ? user.getEmail() : phone;
        String token = jwtTokenProvider.generateToken(subject, user.getRole().name());
        return new AuthResponse(token, user.getEmail(), phone, user.getName(), user.getRole().name(), isNewUser);
    }

    @Override
    @Transactional
    public AuthResponse register(RegisterRequest request) {
        String normalizedEmail = request.email().trim().toLowerCase();
        if (userRepository.existsByEmail(normalizedEmail)) {
            throw new BusinessException("An account with this email already exists.");
        }

        String phone = (request.phone() != null && !request.phone().isBlank()) ? request.phone().trim() : null;
        if (phone != null && userRepository.existsByPhone(phone)) {
            throw new BusinessException("An account with this phone number already exists.");
        }

        User user = User.builder()
                .name(request.name().trim())
                .email(normalizedEmail)
                .password(passwordEncoder.encode(request.password().trim()))
                .role(request.role())
                .phone(phone)
                .verified(true)
                .build();
        userRepository.save(user);

        String token = jwtTokenProvider.generateToken(normalizedEmail, user.getRole().name());
        return new AuthResponse(token, normalizedEmail, user.getPhone(), user.getName(), user.getRole().name(), true);
    }

    @Override
    public AuthResponse login(LoginRequest request) {
        String normalizedEmail = request.email().trim().toLowerCase();
        User user = userRepository.findByEmail(normalizedEmail)
                .orElseThrow(() -> new UnauthorizedException("Invalid email or password."));

        String rawPassword = request.password().trim();
        if (user.getPassword() == null || !passwordEncoder.matches(rawPassword, user.getPassword())) {
            throw new UnauthorizedException("Invalid email or password.");
        }

        if (user.getRole() != request.role()) {
            throw new UnauthorizedException(
                    "Selected role (" + request.role().name() + ") does not match your account role (" + user.getRole().name() + ")."
            );
        }

        String token = jwtTokenProvider.generateToken(normalizedEmail, user.getRole().name());
        return new AuthResponse(token, normalizedEmail, user.getPhone(), user.getName(), user.getRole().name(), false);
    }

    private String generateOtp() {
        return String.format("%04d", new Random().nextInt(10000));
    }
}
