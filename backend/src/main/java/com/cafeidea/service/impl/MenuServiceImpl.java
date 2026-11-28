package com.cafeidea.service.impl;

import com.cafeidea.dto.request.CreateMenuItemRequest;
import com.cafeidea.dto.response.MenuItemResponse;
import com.cafeidea.entity.MenuItem;
import com.cafeidea.entity.Restaurant;
import com.cafeidea.exception.ResourceNotFoundException;
import com.cafeidea.repository.MenuItemRepository;
import com.cafeidea.repository.RestaurantRepository;
import com.cafeidea.service.AccessControlService;
import com.cafeidea.service.MenuService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class MenuServiceImpl implements MenuService {

    private final MenuItemRepository menuItemRepository;
    private final RestaurantRepository restaurantRepository;
    private final AccessControlService accessControl;

    @Override
    public List<MenuItemResponse> getMenuByRestaurant(Long restaurantId) {
        Restaurant restaurant = getRestaurant(restaurantId);
        return menuItemRepository.findByRestaurantAndAvailableTrue(restaurant)
                .stream().map(this::toResponse).toList();
    }

    @Override
    @Transactional
    public MenuItemResponse addMenuItem(String userPhone, Long restaurantId, CreateMenuItemRequest req) {
        Restaurant restaurant = getRestaurant(restaurantId);
        accessControl.requireCafeOwnerOrAdmin(userPhone, restaurant);

        MenuItem item = MenuItem.builder()
                .restaurant(restaurant)
                .name(req.name())
                .description(req.description())
                .ingredients(req.ingredients())
                .category(req.category())
                .imageUrl(req.imageUrl())
                .price(req.price())
                .available(req.available())
                .redeemable(req.redeemable())
                .pointsCost(req.pointsCost())
                .availableForDelivery(req.availableForDelivery())
                .build();
        return toResponse(menuItemRepository.save(item));
    }

    @Override
    @Transactional
    public MenuItemResponse updateMenuItem(String userPhone, Long itemId, CreateMenuItemRequest req) {
        MenuItem item = menuItemRepository.findById(itemId)
                .orElseThrow(() -> new ResourceNotFoundException("Menu item not found: " + itemId));
        accessControl.requireCafeOwnerOrAdmin(userPhone, item.getRestaurant());

        item.setName(req.name());
        item.setDescription(req.description());
        item.setIngredients(req.ingredients());
        item.setCategory(req.category());
        item.setImageUrl(req.imageUrl());
        item.setPrice(req.price());
        item.setAvailable(req.available());
        item.setRedeemable(req.redeemable());
        item.setPointsCost(req.pointsCost());
        item.setAvailableForDelivery(req.availableForDelivery());
        return toResponse(menuItemRepository.save(item));
    }

    @Override
    @Transactional
    public void deleteMenuItem(String userPhone, Long itemId) {
        MenuItem item = menuItemRepository.findById(itemId)
                .orElseThrow(() -> new ResourceNotFoundException("Menu item not found: " + itemId));
        accessControl.requireCafeOwnerOrAdmin(userPhone, item.getRestaurant());
        menuItemRepository.delete(item);
    }

    private Restaurant getRestaurant(Long id) {
        return restaurantRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Restaurant not found: " + id));
    }

    private MenuItemResponse toResponse(MenuItem item) {
        return new MenuItemResponse(
                item.getId(), item.getName(), item.getDescription(),
                item.getIngredients(), item.getCategory(), item.getImageUrl(),
                item.getPrice(), item.isAvailable(), item.isRedeemable(),
                item.getPointsCost(), item.isAvailableForDelivery(), item.getCreatedAt()
        );
    }
}
