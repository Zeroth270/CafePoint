package com.cafeidea.service;

import com.cafeidea.dto.response.LoyaltyPointsResponse;
import com.cafeidea.dto.response.PointsTransactionResponse;
import java.util.List;

public interface LoyaltyService {
    LoyaltyPointsResponse getCustomerPoints(String userPhone, Long restaurantId);
    List<PointsTransactionResponse> getTransactionHistory(String userPhone, Long restaurantId);
    void earnPoints(Long customerId, Long restaurantId, Long orderId, int points);
    void redeemPoints(Long customerId, Long restaurantId, Long orderId, int points);
}
