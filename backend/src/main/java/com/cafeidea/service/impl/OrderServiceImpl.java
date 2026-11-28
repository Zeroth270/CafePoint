package com.cafeidea.service.impl;

import com.cafeidea.dto.request.PlaceOrderRequest;
import com.cafeidea.dto.response.OrderResponse;
import com.cafeidea.entity.*;
import com.cafeidea.enums.OrderStatus;
import com.cafeidea.enums.OrderType;
import com.cafeidea.enums.PaymentStatus;
import com.cafeidea.enums.SubscriptionPlan;
import com.cafeidea.exception.BusinessException;
import com.cafeidea.exception.ResourceNotFoundException;
import com.cafeidea.exception.UnauthorizedException;
import com.cafeidea.repository.*;
import com.cafeidea.service.AccessControlService;
import com.cafeidea.service.LoyaltyService;
import com.cafeidea.service.OrderService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class OrderServiceImpl implements OrderService {

    private final OrderRepository orderRepository;
    private final RestaurantRepository restaurantRepository;
    private final MenuItemRepository menuItemRepository;
    private final RestaurantTableRepository tableRepository;
    private final LoyaltyService loyaltyService;
    private final LoyaltyPointsRepository loyaltyPointsRepository;
    private final AccessControlService accessControl;

    @Override
    @Transactional
    public OrderResponse placeOrder(String userPhone, PlaceOrderRequest req) {
        User customer = accessControl.requireCustomerOrAdmin(userPhone);
        Restaurant restaurant = getRestaurant(req.restaurantId());

        if (req.orderType() == OrderType.ONLINE_DELIVERY
                && restaurant.getSubscriptionPlan() != SubscriptionPlan.PREMIUM) {
            throw new BusinessException("This restaurant does not support online delivery orders.");
        }

        RestaurantTable table = null;
        if (req.orderType() == OrderType.DINE_IN && req.tableId() != null) {
            table = tableRepository.findById(req.tableId())
                    .orElseThrow(() -> new ResourceNotFoundException("Table not found"));
        }

        final Restaurant finalRestaurant = restaurant;
        List<OrderItem> items = req.items().stream().map(itemReq -> {
            MenuItem menuItem = menuItemRepository.findById(itemReq.menuItemId())
                    .orElseThrow(() -> new ResourceNotFoundException("Menu item not found: " + itemReq.menuItemId()));
            if (!menuItem.getRestaurant().getId().equals(finalRestaurant.getId())) {
                throw new BusinessException("Menu item does not belong to this restaurant.");
            }
            BigDecimal subtotal = menuItem.getPrice().multiply(BigDecimal.valueOf(itemReq.quantity()));
            return OrderItem.builder()
                    .menuItem(menuItem).quantity(itemReq.quantity())
                    .unitPrice(menuItem.getPrice()).subtotal(subtotal)
                    .build();
        }).collect(Collectors.toCollection(ArrayList::new));

        BigDecimal totalAmount = items.stream()
                .map(OrderItem::getSubtotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        int pointsToRedeem = req.pointsToRedeem();
        BigDecimal redemptionDiscount = BigDecimal.ZERO;
        if (pointsToRedeem > 0) {
            LoyaltyPoints lp = loyaltyPointsRepository
                    .findByCustomerAndRestaurant(customer, restaurant)
                    .orElseThrow(() -> new BusinessException("No points balance found."));
            if (lp.getCurrentBalance() < pointsToRedeem) {
                throw new BusinessException("Insufficient points.");
            }
            redemptionDiscount = restaurant.getPointValueInRupees()
                    .multiply(BigDecimal.valueOf(pointsToRedeem));
            if (redemptionDiscount.compareTo(totalAmount) > 0) {
                redemptionDiscount = totalAmount;
            }
        }

        BigDecimal amountPaid = totalAmount.subtract(redemptionDiscount);

        int pointsEarned = amountPaid
                .divide(BigDecimal.valueOf(100), 0, RoundingMode.DOWN)
                .multiply(BigDecimal.valueOf(restaurant.getPointsPerHundredRupees()))
                .intValue();

        Order order = Order.builder()
                .restaurant(restaurant).customer(customer).table(table)
                .orderType(req.orderType()).status(OrderStatus.PENDING)
                .paymentStatus(PaymentStatus.PENDING)
                .totalAmount(totalAmount)
                .pointsRedeemed(pointsToRedeem).redemptionDiscount(redemptionDiscount)
                .amountPaid(amountPaid).pointsEarned(pointsEarned)
                .deliveryAddress(req.deliveryAddress())
                .specialInstructions(req.specialInstructions())
                .items(items)
                .build();
        items.forEach(i -> i.setOrder(order));
        Order savedOrder = orderRepository.save(order);

        if (pointsToRedeem > 0) {
            loyaltyService.redeemPoints(customer.getId(), restaurant.getId(), savedOrder.getId(), pointsToRedeem);
        }
        if (pointsEarned > 0) {
            loyaltyService.earnPoints(customer.getId(), restaurant.getId(), savedOrder.getId(), pointsEarned);
        }

        return toResponse(savedOrder, savedOrder.getItems());
    }

    @Override
    @Transactional
    public OrderResponse payOrder(String userPhone, Long orderId, String upiTransactionId) {
        User caller = accessControl.requireUser(userPhone);
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found: " + orderId));

        boolean isOrderCustomer = order.getCustomer().getId().equals(caller.getId());
        if (!accessControl.isAdmin(caller) && !isOrderCustomer) {
            throw new UnauthorizedException("You can only pay for your own orders.");
        }
        if (order.getPaymentStatus() == PaymentStatus.PAID) {
            throw new BusinessException("Order #" + orderId + " is already paid.");
        }

        order.setPaymentStatus(PaymentStatus.PAID);
        order.setUpiTransactionId(upiTransactionId);
        return toResponse(orderRepository.save(order), order.getItems());
    }

    @Override
    public List<OrderResponse> getMyOrders(String userPhone) {
        User caller = accessControl.requireUser(userPhone);
        if (accessControl.isAdmin(caller)) {
            return orderRepository.findAll().stream()
                    .map(o -> toResponse(o, o.getItems())).toList();
        }
        return orderRepository.findByCustomerOrderByCreatedAtDesc(caller)
                .stream().map(o -> toResponse(o, o.getItems())).toList();
    }

    @Override
    public OrderResponse getOrderById(String userPhone, Long orderId) {
        User caller = accessControl.requireUser(userPhone);
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found: " + orderId));

        boolean isCustomer = order.getCustomer().getId().equals(caller.getId());
        boolean isCafeOwner = order.getRestaurant().getOwner() != null
                && order.getRestaurant().getOwner().getId().equals(caller.getId());
        if (!accessControl.isAdmin(caller) && !isCustomer && !isCafeOwner) {
            throw new UnauthorizedException("Access denied to order #" + orderId);
        }
        return toResponse(order, order.getItems());
    }

    @Override
    public List<OrderResponse> getActiveOrders(String userPhone, Long restaurantId) {
        Restaurant restaurant = getRestaurant(restaurantId);
        accessControl.requireCafeOwnerOrAdmin(userPhone, restaurant);

        return orderRepository
                .findByRestaurantAndStatusNotOrderByCreatedAtDesc(restaurant, OrderStatus.COMPLETED)
                .stream().map(o -> toResponse(o, o.getItems())).toList();
    }

    @Override
    @Transactional
    public OrderResponse updateOrderStatus(String userPhone, Long orderId, OrderStatus status) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found: " + orderId));
        accessControl.requireCafeOwnerOrAdmin(userPhone, order.getRestaurant());

        order.setStatus(status);
        if (status == OrderStatus.COMPLETED) {
            order.setPaymentStatus(PaymentStatus.PAID);
        }
        return toResponse(orderRepository.save(order), order.getItems());
    }

    // ── Helpers ───────────────────────────────────────────────────────────────

    private Restaurant getRestaurant(Long id) {
        return restaurantRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Restaurant not found: " + id));
    }

    private OrderResponse toResponse(Order o, List<OrderItem> items) {
        List<OrderResponse.OrderItemResponse> itemResponses = items == null ? List.of() :
                items.stream().map(i -> new OrderResponse.OrderItemResponse(
                        i.getMenuItem().getId(), i.getMenuItem().getName(),
                        i.getQuantity(), i.getUnitPrice(), i.getSubtotal(), i.isPaidWithPoints()
                )).toList();
        return new OrderResponse(
                o.getId(), o.getRestaurant().getId(), o.getRestaurant().getName(),
                o.getTable() != null ? o.getTable().getTableNumber() : null,
                o.getOrderType(), o.getStatus(), o.getPaymentStatus(),
                o.getTotalAmount(), o.getPointsRedeemed(), o.getRedemptionDiscount(),
                o.getAmountPaid(), o.getPointsEarned(),
                o.getDeliveryAddress(), o.getSpecialInstructions(),
                itemResponses, o.getCreatedAt(), o.getUpdatedAt()
        );
    }
}
