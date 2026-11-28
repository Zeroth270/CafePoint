package com.cafeidea.entity;

import com.cafeidea.enums.SubscriptionPlan;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Entity
@Table(name = "restaurants")
@Getter @Setter @Builder @NoArgsConstructor @AllArgsConstructor
public class Restaurant {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    private String description;
    private String address;
    private String phone;
    private String email;
    private String logoUrl;

    /** QR code value that links customers to this restaurant's menu */
    @Column(unique = true)
    private String qrCode;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private SubscriptionPlan subscriptionPlan;

    @Column(nullable = false)
    private boolean active = true;

    // ── Reward points configuration ──────────────────────────────────────────
    /** Points awarded per ₹100 spent (e.g., 10 → 10 pts / ₹100) */
    @Column(nullable = false)
    private int pointsPerHundredRupees = 10;

    /** Minimum points required before redemption is allowed */
    @Column(nullable = false)
    private int redemptionThreshold = 250;

    /** Monetary value of one reward point in rupees */
    @Column(nullable = false, precision = 5, scale = 2)
    private BigDecimal pointValueInRupees = new BigDecimal("0.50");

    // ── Owner reference ───────────────────────────────────────────────────────
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "owner_id", nullable = false)
    private User owner;

    // ── Relations ─────────────────────────────────────────────────────────────
    @OneToMany(mappedBy = "restaurant", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<MenuItem> menuItems;

    @OneToMany(mappedBy = "restaurant", cascade = CascadeType.ALL)
    private List<RestaurantTable> tables;

    @CreationTimestamp
    private LocalDateTime createdAt;

    @UpdateTimestamp
    private LocalDateTime updatedAt;
}
