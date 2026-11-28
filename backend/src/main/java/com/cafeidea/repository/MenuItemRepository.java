package com.cafeidea.repository;

import com.cafeidea.entity.MenuItem;
import com.cafeidea.entity.Restaurant;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface MenuItemRepository extends JpaRepository<MenuItem, Long> {
    List<MenuItem> findByRestaurantAndAvailableTrue(Restaurant restaurant);
    List<MenuItem> findByRestaurant(Restaurant restaurant);
}
