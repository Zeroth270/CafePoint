package com.cafeidea.controller;

import com.cafeidea.dto.request.CreateMenuItemRequest;
import com.cafeidea.dto.response.MenuItemResponse;
import com.cafeidea.service.MenuService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.List;

@RestController
@RequestMapping("/menu")
@RequiredArgsConstructor
public class MenuController {

    private final MenuService menuService;

    /** Public – customers can browse the menu */
    @GetMapping("/restaurant/{restaurantId}")
    public ResponseEntity<List<MenuItemResponse>> getMenu(@PathVariable Long restaurantId) {
        return ResponseEntity.ok(menuService.getMenuByRestaurant(restaurantId));
    }

    /** Cafe Owner (own cafe only) or Admin */
    @PostMapping("/restaurant/{restaurantId}")
    public ResponseEntity<MenuItemResponse> addItem(
            Principal principal,
            @PathVariable Long restaurantId,
            @Valid @RequestBody CreateMenuItemRequest request) {
        return ResponseEntity.ok(menuService.addMenuItem(principal.getName(), restaurantId, request));
    }

    /** Cafe Owner (own cafe only) or Admin */
    @PutMapping("/{itemId}")
    public ResponseEntity<MenuItemResponse> updateItem(
            Principal principal,
            @PathVariable Long itemId,
            @Valid @RequestBody CreateMenuItemRequest request) {
        return ResponseEntity.ok(menuService.updateMenuItem(principal.getName(), itemId, request));
    }

    /** Cafe Owner (own cafe only) or Admin */
    @DeleteMapping("/{itemId}")
    public ResponseEntity<Void> deleteItem(
            Principal principal,
            @PathVariable Long itemId) {
        menuService.deleteMenuItem(principal.getName(), itemId);
        return ResponseEntity.noContent().build();
    }
}
