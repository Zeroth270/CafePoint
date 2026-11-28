package com.cafeidea.repository;

import com.cafeidea.entity.Restaurant;
import com.cafeidea.entity.RestaurantTable;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface RestaurantTableRepository extends JpaRepository<RestaurantTable, Long> {
    List<RestaurantTable> findByRestaurantAndActiveTrue(Restaurant restaurant);
    Optional<RestaurantTable> findByQrCode(String qrCode);
}
