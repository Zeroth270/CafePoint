package com.cafeidea.controller;

import com.cafeidea.dto.response.LoyaltyPointsResponse;
import com.cafeidea.dto.response.PointsTransactionResponse;
import com.cafeidea.service.LoyaltyService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.List;

@RestController
@RequestMapping("/loyalty")
@RequiredArgsConstructor
public class LoyaltyController {

    private final LoyaltyService loyaltyService;

    @GetMapping("/restaurant/{restaurantId}")
    public ResponseEntity<LoyaltyPointsResponse> getPoints(
            Principal principal,
            @PathVariable Long restaurantId) {
        return ResponseEntity.ok(loyaltyService.getCustomerPoints(principal.getName(), restaurantId));
    }

    @GetMapping("/restaurant/{restaurantId}/transactions")
    public ResponseEntity<List<PointsTransactionResponse>> getTransactions(
            Principal principal,
            @PathVariable Long restaurantId) {
        return ResponseEntity.ok(loyaltyService.getTransactionHistory(principal.getName(), restaurantId));
    }
}
