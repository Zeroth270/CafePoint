package com.cafeidea.controller;

import com.cafeidea.dto.request.CreateReviewRequest;
import com.cafeidea.dto.response.ReviewResponse;
import com.cafeidea.entity.Order;
import com.cafeidea.entity.Restaurant;
import com.cafeidea.entity.Review;
import com.cafeidea.entity.User;
import com.cafeidea.enums.PaymentStatus;
import com.cafeidea.exception.BusinessException;
import com.cafeidea.exception.ResourceNotFoundException;
import com.cafeidea.exception.UnauthorizedException;
import com.cafeidea.repository.OrderRepository;
import com.cafeidea.repository.RestaurantRepository;
import com.cafeidea.repository.ReviewRepository;
import com.cafeidea.service.AccessControlService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.List;

@RestController
@RequestMapping("/reviews")
@RequiredArgsConstructor
public class ReviewController {

    private final ReviewRepository reviewRepository;
    private final RestaurantRepository restaurantRepository;
    private final OrderRepository orderRepository;
    private final AccessControlService accessControl;

    /** Public – customers can read cafe reviews before ordering */
    @GetMapping("/restaurant/{restaurantId}")
    public ResponseEntity<List<ReviewResponse>> getRestaurantReviews(@PathVariable Long restaurantId) {
        Restaurant restaurant = restaurantRepository.findById(restaurantId)
                .orElseThrow(() -> new ResourceNotFoundException("Restaurant not found: " + restaurantId));
        List<ReviewResponse> list = reviewRepository.findByRestaurantOrderByCreatedAtDesc(restaurant)
                .stream()
                .map(this::toResponse)
                .toList();
        return ResponseEntity.ok(list);
    }

    /** Authenticated – check if an order already has a review */
    @GetMapping("/order/{orderId}")
    public ResponseEntity<ReviewResponse> getOrderReview(@PathVariable Long orderId) {
        return reviewRepository.findByOrderId(orderId)
                .map(r -> ResponseEntity.ok(toResponse(r)))
                .orElseGet(() -> ResponseEntity.ok(null));
    }

    /** Customer submits feedback & star rating after completing payment */
    @PostMapping
    public ResponseEntity<ReviewResponse> createReview(
            Principal principal,
            @Valid @RequestBody CreateReviewRequest req) {
        User caller = accessControl.requireCustomerOrAdmin(principal.getName());
        Order order = orderRepository.findById(req.orderId())
                .orElseThrow(() -> new ResourceNotFoundException("Order not found: " + req.orderId()));

        if (!accessControl.isAdmin(caller) && !order.getCustomer().getId().equals(caller.getId())) {
            throw new UnauthorizedException("You can only review your own orders.");
        }
        if (order.getPaymentStatus() != PaymentStatus.PAID) {
            throw new BusinessException("Please complete payment before submitting a review.");
        }
        if (reviewRepository.existsByOrderId(order.getId())) {
            throw new BusinessException("You have already reviewed this order.");
        }

        Review saved = reviewRepository.save(Review.builder()
                .restaurant(order.getRestaurant())
                .customer(caller)
                .order(order)
                .rating(req.rating())
                .comment(req.comment().trim())
                .build());

        return ResponseEntity.ok(toResponse(saved));
    }

    private ReviewResponse toResponse(Review r) {
        String displayName = (r.getCustomer().getName() != null && !r.getCustomer().getName().isBlank())
                ? r.getCustomer().getName()
                : "Guest";
        return new ReviewResponse(
                r.getId(),
                r.getRestaurant().getId(),
                r.getOrder().getId(),
                displayName,
                r.getRating(),
                r.getComment(),
                r.getCreatedAt()
        );
    }
}
