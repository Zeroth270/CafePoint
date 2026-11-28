package com.cafeidea.service;

import com.cafeidea.dto.request.PlaceOrderRequest;
import com.cafeidea.dto.response.OrderResponse;
import com.cafeidea.enums.OrderStatus;
import java.util.List;

public interface OrderService {
    OrderResponse placeOrder(String userPhone, PlaceOrderRequest request);
    OrderResponse payOrder(String userPhone, Long orderId, String upiTransactionId);
    List<OrderResponse> getMyOrders(String userPhone);
    OrderResponse getOrderById(String userPhone, Long orderId);
    List<OrderResponse> getActiveOrders(String userPhone, Long restaurantId);
    OrderResponse updateOrderStatus(String userPhone, Long orderId, OrderStatus status);
}
