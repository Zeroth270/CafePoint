package com.cafeidea.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

/**
 * Tracks the reward points balance for a customer at a specific restaurant.
 * Points are restaurant-scoped and cannot be transferred across restaurants.
 */
@Entity
@Table(name = "loyalty_points",
       uniqueConstraints = @UniqueConstraint(columnNames = {"customer_id", "restaurant_id"}))
@Getter @Setter @Builder @NoArgsConstructor @AllArgsConstructor
public class LoyaltyPoints {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "customer_id", nullable = false)
    private User customer;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "restaurant_id", nullable = false)
    private Restaurant restaurant;

    @Column(nullable = false)
    private int totalPointsEarned = 0;

    @Column(nullable = false)
    private int totalPointsRedeemed = 0;

    @Column(nullable = false)
    private int currentBalance = 0;

    @CreationTimestamp
    private LocalDateTime createdAt;

    private LocalDateTime lastUpdatedAt;
}
