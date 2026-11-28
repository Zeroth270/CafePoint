package com.cafeidea.service;

import com.cafeidea.dto.request.CreateMenuItemRequest;
import com.cafeidea.dto.response.MenuItemResponse;
import java.util.List;

public interface MenuService {
    List<MenuItemResponse> getMenuByRestaurant(Long restaurantId);
    MenuItemResponse addMenuItem(String userPhone, Long restaurantId, CreateMenuItemRequest request);
    MenuItemResponse updateMenuItem(String userPhone, Long itemId, CreateMenuItemRequest request);
    void deleteMenuItem(String userPhone, Long itemId);
}
