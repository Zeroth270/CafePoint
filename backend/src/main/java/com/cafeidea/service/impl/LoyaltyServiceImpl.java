package com.cafeidea.service.impl;

import com.cafeidea.dto.response.LoyaltyPointsResponse;
import com.cafeidea.dto.response.PointsTransactionResponse;
import com.cafeidea.entity.*;
import com.cafeidea.exception.BusinessException;
import com.cafeidea.exception.ResourceNotFoundException;
import com.cafeidea.repository.*;
import com.cafeidea.service.AccessControlService;
import com.cafeidea.service.LoyaltyService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class LoyaltyServiceImpl implements LoyaltyService {

    private final LoyaltyPointsRepository loyaltyPointsRepository;
    private final PointsTransactionRepository transactionRepository;
    private final UserRepository userRepository;
    private final RestaurantRepository restaurantRepository;
    private final OrderRepository orderRepository;
    private final AccessControlService accessControl;

    @Override
    public LoyaltyPointsResponse getCustomerPoints(String userPhone, Long restaurantId) {
        User customer = accessControl.requireCustomerOrAdmin(userPhone);
        Restaurant restaurant = getRestaurant(restaurantId);
        LoyaltyPoints lp = loyaltyPointsRepository.findByCustomerAndRestaurant(customer, restaurant)
                .orElse(LoyaltyPoints.builder().customer(customer).restaurant(restaurant)
                        .currentBalance(0).totalPointsEarned(0).totalPointsRedeemed(0).build());
        return new LoyaltyPointsResponse(
                restaurantId, restaurant.getName(),
                lp.getCurrentBalance(), lp.getTotalPointsEarned(), lp.getTotalPointsRedeemed(),
                restaurant.getRedemptionThreshold(),
                lp.getCurrentBalance() >= restaurant.getRedemptionThreshold()
        );
    }

    @Override
    public List<PointsTransactionResponse> getTransactionHistory(String userPhone, Long restaurantId) {
        User customer = accessControl.requireCustomerOrAdmin(userPhone);
        Restaurant restaurant = getRestaurant(restaurantId);
        return transactionRepository
                .findByCustomerAndRestaurantOrderByCreatedAtDesc(customer, restaurant)
                .stream()
                .map(t -> new PointsTransactionResponse(
                        t.getId(), t.getType().name(), t.getPoints(),
                        t.getDescription(),
                        t.getOrder() != null ? t.getOrder().getId() : null,
                        t.getCreatedAt()))
                .toList();
    }

    @Override
    @Transactional
    public void earnPoints(Long customerId, Long restaurantId, Long orderId, int points) {
        User customer = userRepository.findById(customerId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + customerId));
        Restaurant restaurant = getRestaurant(restaurantId);
        Order order = orderRepository.findById(orderId).orElse(null);

        LoyaltyPoints lp = loyaltyPointsRepository.findByCustomerAndRestaurant(customer, restaurant)
                .orElse(LoyaltyPoints.builder().customer(customer).restaurant(restaurant)
                        .currentBalance(0).totalPointsEarned(0).totalPointsRedeemed(0).build());
        lp.setTotalPointsEarned(lp.getTotalPointsEarned() + points);
        lp.setCurrentBalance(lp.getCurrentBalance() + points);
        lp.setLastUpdatedAt(LocalDateTime.now());
        loyaltyPointsRepository.save(lp);

        transactionRepository.save(PointsTransaction.builder()
                .customer(customer).restaurant(restaurant).order(order)
                .type(PointsTransaction.TransactionType.EARN).points(points)
                .description("Earned " + points + " points on order #" + orderId)
                .build());
    }

    @Override
    @Transactional
    public void redeemPoints(Long customerId, Long restaurantId, Long orderId, int points) {
        User customer = userRepository.findById(customerId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + customerId));
        Restaurant restaurant = getRestaurant(restaurantId);
        Order order = orderRepository.findById(orderId).orElse(null);

        LoyaltyPoints lp = loyaltyPointsRepository.findByCustomerAndRestaurant(customer, restaurant)
                .orElseThrow(() -> new BusinessException("No loyalty points account found."));
        if (lp.getCurrentBalance() < points) {
            throw new BusinessException("Insufficient points balance.");
        }
        lp.setTotalPointsRedeemed(lp.getTotalPointsRedeemed() + points);
        lp.setCurrentBalance(lp.getCurrentBalance() - points);
        lp.setLastUpdatedAt(LocalDateTime.now());
        loyaltyPointsRepository.save(lp);

        transactionRepository.save(PointsTransaction.builder()
                .customer(customer).restaurant(restaurant).order(order)
                .type(PointsTransaction.TransactionType.REDEEM).points(points)
                .description("Redeemed " + points + " points on order #" + orderId)
                .build());
    }

    private Restaurant getRestaurant(Long id) {
        return restaurantRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Restaurant not found: " + id));
    }
}
