package com.cafeidea.repository;

import com.cafeidea.entity.LoyaltyPoints;
import com.cafeidea.entity.Restaurant;
import com.cafeidea.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface LoyaltyPointsRepository extends JpaRepository<LoyaltyPoints, Long> {
    Optional<LoyaltyPoints> findByCustomerAndRestaurant(User customer, Restaurant restaurant);
}
