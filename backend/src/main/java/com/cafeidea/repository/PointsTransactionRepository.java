package com.cafeidea.repository;

import com.cafeidea.entity.PointsTransaction;
import com.cafeidea.entity.Restaurant;
import com.cafeidea.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface PointsTransactionRepository extends JpaRepository<PointsTransaction, Long> {
    List<PointsTransaction> findByCustomerAndRestaurantOrderByCreatedAtDesc(User customer, Restaurant restaurant);
}
