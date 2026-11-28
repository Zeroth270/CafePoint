package com.cafeidea.repository;

import com.cafeidea.entity.Order;
import com.cafeidea.entity.Restaurant;
import com.cafeidea.entity.User;
import com.cafeidea.enums.OrderStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface OrderRepository extends JpaRepository<Order, Long> {
    List<Order> findByCustomerOrderByCreatedAtDesc(User customer);
    List<Order> findByRestaurantAndStatusNotOrderByCreatedAtDesc(Restaurant restaurant, OrderStatus status);
    List<Order> findByRestaurantOrderByCreatedAtDesc(Restaurant restaurant);
}
