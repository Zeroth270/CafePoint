package com.cafeidea.repository;

import com.cafeidea.entity.Restaurant;
import com.cafeidea.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface RestaurantRepository extends JpaRepository<Restaurant, Long> {
    List<Restaurant> findByOwner(User owner);
    Optional<Restaurant> findByQrCode(String qrCode);
}
