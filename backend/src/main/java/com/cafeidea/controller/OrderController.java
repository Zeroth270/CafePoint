package com.cafeidea.controller;

import com.cafeidea.dto.request.PayOrderRequest;
import com.cafeidea.dto.request.PlaceOrderRequest;
import com.cafeidea.dto.request.UpdateOrderStatusRequest;
import com.cafeidea.dto.response.OrderResponse;
import com.cafeidea.service.OrderService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.List;

@RestController
@RequestMapping("/orders")
@RequiredArgsConstructor
public class OrderController {

    private final OrderService orderService;

    /** Customer or Admin places an order */
    @PostMapping
    public ResponseEntity<OrderResponse> placeOrder(
            Principal principal,
            @Valid @RequestBody PlaceOrderRequest request) {
        return ResponseEntity.ok(orderService.placeOrder(principal.getName(), request));
    }

    /** Customer or Admin pays for an order via UPI */
    @PostMapping("/{orderId}/pay")
    public ResponseEntity<OrderResponse> payOrder(
            Principal principal,
            @PathVariable Long orderId,
            @Valid @RequestBody PayOrderRequest request) {
        return ResponseEntity.ok(orderService.payOrder(principal.getName(), orderId, request.upiTransactionId()));
    }

    /** Customer views their orders; Admin sees all orders */
    @GetMapping("/my")
    public ResponseEntity<List<OrderResponse>> myOrders(Principal principal) {
        return ResponseEntity.ok(orderService.getMyOrders(principal.getName()));
    }

    /** Track a specific order (Customer who placed it, Cafe Owner, or Admin) */
    @GetMapping("/{orderId}")
    public ResponseEntity<OrderResponse> getOrder(
            Principal principal,
            @PathVariable Long orderId) {
        return ResponseEntity.ok(orderService.getOrderById(principal.getName(), orderId));
    }

    /** Kitchen dashboard – active orders (Cafe Owner of that cafe or Admin) */
    @GetMapping("/kitchen/{restaurantId}")
    public ResponseEntity<List<OrderResponse>> kitchenOrders(
            Principal principal,
            @PathVariable Long restaurantId) {
        return ResponseEntity.ok(orderService.getActiveOrders(principal.getName(), restaurantId));
    }

    /** Kitchen updates order status (Cafe Owner of that cafe or Admin) */
    @PatchMapping("/{orderId}/status")
    public ResponseEntity<OrderResponse> updateStatus(
            Principal principal,
            @PathVariable Long orderId,
            @Valid @RequestBody UpdateOrderStatusRequest request) {
        return ResponseEntity.ok(orderService.updateOrderStatus(principal.getName(), orderId, request.status()));
    }
}
