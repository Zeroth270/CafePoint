package com.cafeidea.service;

import com.cafeidea.entity.Restaurant;
import com.cafeidea.entity.User;
import com.cafeidea.enums.UserRole;
import com.cafeidea.exception.ResourceNotFoundException;
import com.cafeidea.exception.UnauthorizedException;
import com.cafeidea.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

/**
 * Central role-based access control service.
 * Enforces:
 * - ADMIN: full access across all cafes, orders, menus, and users.
 * - RESTAURANT_OWNER: access strictly scoped to their own cafe(s).
 * - CUSTOMER: can view menus, place/pay for their own orders, and view their cafe-scoped points.
 */
@Service
@RequiredArgsConstructor
public class AccessControlService {

    private final UserRepository userRepository;

    public User requireUser(String identifier) {
        if (identifier == null || identifier.isBlank()) {
            throw new UnauthorizedException("Authentication required.");
        }
        String key = identifier.trim();
        return userRepository.findByEmail(key)
                .or(() -> userRepository.findByPhone(key))
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + key));
    }

    public User requireAdmin(String phone) {
        User user = requireUser(phone);
        if (user.getRole() != UserRole.ADMIN) {
            throw new UnauthorizedException("Admin access required.");
        }
        return user;
    }

    public User requireCafeOwnerOrAdmin(String phone, Restaurant restaurant) {
        User user = requireUser(phone);
        if (user.getRole() == UserRole.ADMIN) {
            return user;
        }
        if (user.getRole() == UserRole.RESTAURANT_OWNER
                && restaurant.getOwner() != null
                && restaurant.getOwner().getId().equals(user.getId())) {
            return user;
        }
        throw new UnauthorizedException("Access denied: you do not own this cafe.");
    }

    public User requireCustomerOrAdmin(String phone) {
        User user = requireUser(phone);
        if (user.getRole() != UserRole.CUSTOMER && user.getRole() != UserRole.ADMIN) {
            throw new UnauthorizedException("Customer or Admin access required.");
        }
        return user;
    }

    public boolean isAdmin(User user) {
        return user.getRole() == UserRole.ADMIN;
    }
}
