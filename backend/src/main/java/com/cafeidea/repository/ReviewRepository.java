package com.cafeidea.repository;

import com.cafeidea.entity.Restaurant;
import com.cafeidea.entity.Review;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ReviewRepository extends JpaRepository<Review, Long> {
    List<Review> findByRestaurantOrderByCreatedAtDesc(Restaurant restaurant);
    Optional<Review> findByOrderId(Long orderId);
    boolean existsByOrderId(Long orderId);
}
