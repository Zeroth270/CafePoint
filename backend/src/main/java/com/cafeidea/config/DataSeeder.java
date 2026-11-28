package com.cafeidea.config;

import com.cafeidea.entity.*;
import com.cafeidea.enums.*;
import com.cafeidea.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

/**
 * Seeds initial demo data on startup when the database is empty.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class DataSeeder implements CommandLineRunner {

        private final UserRepository userRepository;
        private final RestaurantRepository restaurantRepository;
        private final RestaurantTableRepository tableRepository;
        private final MenuItemRepository menuItemRepository;
        private final OrderRepository orderRepository;
        private final LoyaltyPointsRepository loyaltyPointsRepository;
        private final PointsTransactionRepository pointsTransactionRepository;
        private final ReviewRepository reviewRepository;
        private final PasswordEncoder passwordEncoder;

    @Override
    @Transactional
    public void run(String... args) {
        // Always ensure demo users have email, password, and correct roles
        saveUser("9999999999", "admin@cafeidea.in", "admin123", "Platform Admin", UserRole.ADMIN);
        User owner1 = saveUser("9800000001", "aarav@cafeidea.in", "owner123", "Aarav Sharma", UserRole.RESTAURANT_OWNER);
        User owner2 = saveUser("9800000002", "priya@cafeidea.in", "owner123", "Priya Nair", UserRole.RESTAURANT_OWNER);
        User owner3 = saveUser("9800000003", "rohan@cafeidea.in", "owner123", "Rohan Verma", UserRole.RESTAURANT_OWNER);
        User customer1 = saveUser("9876543210", "sahil@cafeidea.in", "customer123", "Sahil", UserRole.CUSTOMER);
        User customer2 = saveUser("9876543211", "ananya@cafeidea.in", "customer123", "Ananya Patel", UserRole.CUSTOMER);

        if (restaurantRepository.count() > 0) {
            backfillMenuImages();
            log.info("Database already contains restaurant data. Skipping DataSeeder.");
            return;
        }

                log.info("Seeding dummy data for CafeIdea...");

                // 2. Restaurants (Basic, Standard, Premium)
                Restaurant chaiCorner = restaurantRepository.save(Restaurant.builder()
                                .name("Chai & Samosa Corner")
                                .description("Authentic street-style masala chai, hot samosas, and quick bites.")
                                .address("14 MG Road, Indiranagar, Bengaluru")
                                .phone("9800000001")
                                .email("hello@chaicorner.in")
                                .qrCode("QR-CHAI-001")
                                .subscriptionPlan(SubscriptionPlan.BASIC)
                                .active(true)
                                .pointsPerHundredRupees(5)
                                .redemptionThreshold(100)
                                .pointValueInRupees(new BigDecimal("0.50"))
                                .owner(owner1)
                                .build());

                Restaurant roastCrumb = restaurantRepository.save(Restaurant.builder()
                                .name("Roast & Crumb Café")
                                .description("Specialty pour-over coffee, artisanal sourdough sandwiches, and desserts.")
                                .address("88 Church Street, Bengaluru")
                                .phone("9800000002")
                                .email("care@roastandcrumb.in")
                                .qrCode("QR-ROAST-002")
                                .subscriptionPlan(SubscriptionPlan.STANDARD)
                                .active(true)
                                .pointsPerHundredRupees(10)
                                .redemptionThreshold(250)
                                .pointValueInRupees(new BigDecimal("0.50"))
                                .owner(owner2)
                                .build());

                Restaurant spiceGarden = restaurantRepository.save(Restaurant.builder()
                                .name("Spice Garden Kitchen")
                                .description("North Indian & Mughlai dining with dine-in and express home delivery.")
                                .address("22 Jubilee Hills, Hyderabad")
                                .phone("9800000003")
                                .email("orders@spicegarden.in")
                                .qrCode("QR-SPICE-003")
                                .subscriptionPlan(SubscriptionPlan.PREMIUM)
                                .active(true)
                                .pointsPerHundredRupees(15)
                                .redemptionThreshold(300)
                                .pointValueInRupees(new BigDecimal("1.00"))
                                .owner(owner3)
                                .build());

                // 3. Tables (Standard & Premium restaurants)
                RestaurantTable rcT1 = saveTable(roastCrumb, "T1", "QR-ROAST-T1", 2);
                RestaurantTable rcT2 = saveTable(roastCrumb, "T2", "QR-ROAST-T2", 4);
                saveTable(roastCrumb, "T3", "QR-ROAST-T3", 4);
                saveTable(roastCrumb, "T4", "QR-ROAST-T4", 6);

                RestaurantTable sgT1 = saveTable(spiceGarden, "T1", "QR-SPICE-T1", 4);
                saveTable(spiceGarden, "T2", "QR-SPICE-T2", 6);
                saveTable(spiceGarden, "T3", "QR-SPICE-T3", 2);

                // 4. Menu Items
                // Chai & Samosa Corner (BASIC)
                saveItem(chaiCorner, "Masala Chai", "Freshly brewed Assam tea with cardamom, ginger, and cloves.",
                                "Assam Tea, Milk, Ginger, Cardamom, Cloves, Sugar", "Beverages", "/images/menu/masala-chai.jpg", "30.00", false, 0,
                                false);
                saveItem(chaiCorner, "Punjabi Samosa (2 pcs)",
                                "Crispy golden pastry stuffed with spiced potatoes and green peas.",
                                "Refined Flour, Potatoes, Green Peas, Cumin, Coriander, Tamarind Chutney", "Snacks", "/images/menu/samosa.jpg",
                                "40.00", true, 80, false);
                saveItem(chaiCorner, "Bun Maska", "Soft toasted sweet bun slathered with whipped salted butter.",
                                "Sweet Bun, Salted Butter", "Snacks", "/images/menu/bun-maska.jpg", "45.00", false, 0, false);
                saveItem(chaiCorner, "Vada Pav",
                                "Mumbai-style spiced potato fritter in a soft pav with garlic chutney.",
                                "Pav, Potato, Gram Flour, Garlic, Green Chilli", "Snacks", "/images/menu/vada-pav.jpg", "35.00", false, 0, false);
                saveItem(chaiCorner, "Cold Coffee", "Chilled blended coffee topped with cocoa dust.",
                                "Espresso, Chilled Milk, Sugar, Ice, Cocoa", "Beverages", "/images/menu/cold-coffee.jpg", "80.00", true, 120, false);

                // Roast & Crumb Café (STANDARD)
                MenuItem cappuccino = saveItem(roastCrumb, "Artisan Cappuccino",
                                "Double-shot Arabica espresso with velvety microfoam.",
                                "100% Arabica Espresso, Steamed Milk", "Coffee", "/images/menu/cappuccino.jpg", "160.00", false, 0, false);
                saveItem(roastCrumb, "Iced Americano", "Chilled double espresso over crystal ice.",
                                "100% Arabica Espresso, Filtered Water, Ice", "Coffee", "/images/menu/iced-americano.jpg", "150.00", false, 0, false);
                MenuItem paneerSandwich = saveItem(roastCrumb, "Grilled Paneer Sandwich",
                                "Herb-marinated cottage cheese, caramelized onions, and mint mayo on multigrain.",
                                "Paneer, Multigrain Bread, Mint Mayo, Bell Peppers, Mozzarella", "Sandwiches", "/images/menu/paneer-sandwich.jpg", "250.00",
                                true, 250, false);
                saveItem(roastCrumb, "Avocado Sourdough Toast",
                                "Smashed Hass avocado, cherry tomatoes, and chili flakes on toasted sourdough.",
                                "Sourdough Bread, Avocado, Cherry Tomatoes, Olive Oil, Chili Flakes",
                                "All-Day Breakfast", "/images/menu/avocado-toast.jpg", "290.00", false, 0, false);
                MenuItem tiramisu = saveItem(roastCrumb, "Classic Tiramisu",
                                "Espresso-soaked savoiardi layered with mascarpone cream.",
                                "Mascarpone, Espresso, Savoiardi, Cocoa Powder, Cream", "Desserts", "/images/menu/tiramisu.jpg", "220.00", true, 200,
                                false);
                saveItem(roastCrumb, "Blueberry Muffin", "Warm bakery-style muffin bursting with wild blueberries.",
                                "Flour, Butter, Blueberries, Sugar, Vanilla", "Bakery", "/images/menu/blueberry-muffin.jpg", "120.00", false, 0, false);

                // Spice Garden Kitchen (PREMIUM - delivery enabled)
                MenuItem paneerTikka = saveItem(spiceGarden, "Paneer Tikka Masala",
                                "Char-grilled cottage cheese cubes simmered in rich tomato-cashew gravy.",
                                "Paneer, Tomato, Cashew, Cream, Garam Masala, Kasuri Methi", "Main Course", "/images/menu/paneer-tikka-masala.jpg", "340.00",
                                false, 0, true);
                MenuItem butterNaan = saveItem(spiceGarden, "Butter Naan",
                                "Tandoor-baked flatbread brushed with melted butter.",
                                "Refined Flour, Yogurt, Butter, Nigella Seeds", "Breads", "/images/menu/butter-naan.jpg", "60.00", false, 0, true);
                MenuItem vegBiryani = saveItem(spiceGarden, "Veg Dum Biryani",
                                "Fragrant basmati rice slow-cooked with seasonal vegetables and saffron.",
                                "Basmati Rice, Saffron, Mixed Vegetables, Mint, Whole Spices", "Rice & Biryani", "/images/menu/veg-biryani.jpg",
                                "310.00", true, 300, true);
                MenuItem mangoLassi = saveItem(spiceGarden, "Mango Lassi",
                                "Creamy Alphonso mango yogurt smoothie with a hint of cardamom.",
                                "Alphonso Mango, Curd, Sugar, Cardamom", "Beverages", "/images/menu/mango-lassi.jpg", "110.00", false, 0, true);
                saveItem(spiceGarden, "Gulab Jamun (2 pcs)", "Warm milk-solid dumplings soaked in rose-cardamom syrup.",
                                "Khoya, Sugar, Rose Water, Cardamom, Pistachio", "Desserts", "/images/menu/gulab-jamun.jpg", "90.00", true, 100, true);

                // 5. Sample Orders + Loyalty Points for customer1 (9876543210)
                // Completed order at Roast & Crumb Café
                Order completedRcOrder = createOrder(roastCrumb, customer1, rcT1, OrderType.DINE_IN,
                                OrderStatus.COMPLETED, PaymentStatus.PAID, 25,
                                null, "Extra crispy sandwich please",
                                List.of(
                                                orderItem(paneerSandwich, 1),
                                                orderItem(cappuccino, 1)));
                completedRcOrder.setUpiTransactionId("UPI-DEMO-901234");
                orderRepository.save(completedRcOrder);

                reviewRepository.save(Review.builder()
                                .restaurant(roastCrumb)
                                .customer(customer1)
                                .order(completedRcOrder)
                                .rating(5)
                                .comment("Crispy grilled paneer sandwich and velvety cappuccino. Quick table service!")
                                .build());

                // Active PREPARING dine-in order at Roast & Crumb Café (shows on Kitchen
                // Dashboard)
                createOrder(roastCrumb, customer2, rcT2, OrderType.DINE_IN,
                                OrderStatus.PREPARING, PaymentStatus.PENDING, 0,
                                null, "Less sugar in tiramisu",
                                List.of(
                                                orderItem(cappuccino, 2),
                                                orderItem(tiramisu, 1)));

                // Active PENDING delivery order at Spice Garden Kitchen (shows on Kitchen
                // Dashboard)
                createOrder(spiceGarden, customer1, null, OrderType.ONLINE_DELIVERY,
                                OrderStatus.PENDING, PaymentStatus.PAID, 60,
                                "Flat 402, Palm Meadows, Whitefield, Bengaluru", "Ring the bell twice",
                                List.of(
                                                orderItem(paneerTikka, 1),
                                                orderItem(butterNaan, 2),
                                                orderItem(mangoLassi, 1)));

                // Loyalty Points (restaurant-scoped!)
                // Customer 1 has 275 pts at Roast & Crumb (above 250 threshold so redemption
                // can be tested right away)
                loyaltyPointsRepository.save(LoyaltyPoints.builder()
                                .customer(customer1).restaurant(roastCrumb)
                                .totalPointsEarned(275).totalPointsRedeemed(0).currentBalance(275)
                                .lastUpdatedAt(LocalDateTime.now())
                                .build());

                pointsTransactionRepository.save(PointsTransaction.builder()
                                .customer(customer1).restaurant(roastCrumb).order(completedRcOrder)
                                .type(PointsTransaction.TransactionType.EARN).points(40)
                                .description("Earned 40 points on order #" + completedRcOrder.getId())
                                .build());
                pointsTransactionRepository.save(PointsTransaction.builder()
                                .customer(customer1).restaurant(roastCrumb)
                                .type(PointsTransaction.TransactionType.EARN).points(235)
                                .description("Welcome & repeat visit bonus points")
                                .build());

                // Customer 1 has 60 pts at Spice Garden Kitchen (separate balance!)
                loyaltyPointsRepository.save(LoyaltyPoints.builder()
                                .customer(customer1).restaurant(spiceGarden)
                                .totalPointsEarned(60).totalPointsRedeemed(0).currentBalance(60)
                                .lastUpdatedAt(LocalDateTime.now())
                                .build());

                pointsTransactionRepository.save(PointsTransaction.builder()
                                .customer(customer1).restaurant(spiceGarden)
                                .type(PointsTransaction.TransactionType.EARN).points(60)
                                .description("Earned 60 points on online delivery order")
                                .build());

                log.info("Dummy data seeded: 3 restaurants, 7 tables, 16 menu items, 3 orders.");
        }

        private User saveUser(String phone, String email, String rawPassword, String name, UserRole role) {
                User user = userRepository.findByEmail(email)
                                .or(() -> userRepository.findByPhone(phone))
                                .orElseGet(() -> User.builder()
                                                .phone(phone)
                                                .email(email)
                                                .password(passwordEncoder.encode(rawPassword))
                                                .name(name)
                                                .role(role)
                                                .verified(true)
                                                .build());

                boolean changed = false;
                if (user.getEmail() == null) {
                        user.setEmail(email);
                        changed = true;
                }
                if (user.getPassword() == null) {
                        user.setPassword(passwordEncoder.encode(rawPassword));
                        changed = true;
                }
                if (user.getName() == null) {
                        user.setName(name);
                        changed = true;
                }
                if (user.getRole() != role) {
                        user.setRole(role);
                        changed = true;
                }
                if (!user.isVerified()) {
                        user.setVerified(true);
                        changed = true;
                }
                return (user.getId() == null || changed) ? userRepository.save(user) : user;
        }

        private RestaurantTable saveTable(Restaurant restaurant, String number, String qr, int capacity) {
                return tableRepository.save(RestaurantTable.builder()
                                .restaurant(restaurant).tableNumber(number).qrCode(qr)
                                .capacity(capacity).active(true).build());
        }

        private static final Map<String, String> MENU_IMAGE_MAP = Map.ofEntries(
                        Map.entry("Masala Chai", "/images/menu/masala-chai.jpg"),
                        Map.entry("Punjabi Samosa (2 pcs)", "/images/menu/samosa.jpg"),
                        Map.entry("Bun Maska", "/images/menu/bun-maska.jpg"),
                        Map.entry("Vada Pav", "/images/menu/vada-pav.jpg"),
                        Map.entry("Cold Coffee", "/images/menu/cold-coffee.jpg"),
                        Map.entry("Artisan Cappuccino", "/images/menu/cappuccino.jpg"),
                        Map.entry("Iced Americano", "/images/menu/iced-americano.jpg"),
                        Map.entry("Grilled Paneer Sandwich", "/images/menu/paneer-sandwich.jpg"),
                        Map.entry("Avocado Sourdough Toast", "/images/menu/avocado-toast.jpg"),
                        Map.entry("Classic Tiramisu", "/images/menu/tiramisu.jpg"),
                        Map.entry("Blueberry Muffin", "/images/menu/blueberry-muffin.jpg"),
                        Map.entry("Paneer Tikka Masala", "/images/menu/paneer-tikka-masala.jpg"),
                        Map.entry("Butter Naan", "/images/menu/butter-naan.jpg"),
                        Map.entry("Veg Dum Biryani", "/images/menu/veg-biryani.jpg"),
                        Map.entry("Mango Lassi", "/images/menu/mango-lassi.jpg"),
                        Map.entry("Gulab Jamun (2 pcs)", "/images/menu/gulab-jamun.jpg")
        );

        private void backfillMenuImages() {
                List<MenuItem> items = menuItemRepository.findAll();
                List<MenuItem> updated = new ArrayList<>();
                for (MenuItem item : items) {
                        if (item.getImageUrl() == null || item.getImageUrl().isBlank()) {
                                String img = MENU_IMAGE_MAP.get(item.getName());
                                if (img != null) {
                                        item.setImageUrl(img);
                                        updated.add(item);
                                }
                        }
                }
                if (!updated.isEmpty()) {
                        menuItemRepository.saveAll(updated);
                        log.info("Backfilled real images for {} menu items.", updated.size());
                }
        }

        private MenuItem saveItem(Restaurant r, String name, String desc, String ingredients,
                        String category, String imageUrl, String price, boolean redeemable, int pointsCost,
                        boolean availableForDelivery) {
                return menuItemRepository.save(MenuItem.builder()
                                .restaurant(r).name(name).description(desc).ingredients(ingredients)
                                .category(category).imageUrl(imageUrl).price(new BigDecimal(price))
                                .available(true).redeemable(redeemable).pointsCost(pointsCost)
                                .availableForDelivery(availableForDelivery)
                                .build());
        }

        private OrderItem orderItem(MenuItem menuItem, int qty) {
                BigDecimal subtotal = menuItem.getPrice().multiply(BigDecimal.valueOf(qty));
                return OrderItem.builder()
                                .menuItem(menuItem).quantity(qty)
                                .unitPrice(menuItem.getPrice()).subtotal(subtotal)
                                .paidWithPoints(false)
                                .build();
        }

        private Order createOrder(Restaurant r, User customer, RestaurantTable table,
                        OrderType type, OrderStatus status, PaymentStatus payStatus,
                        int pointsEarned, String deliveryAddress, String instructions,
                        List<OrderItem> items) {
                BigDecimal total = items.stream()
                                .map(OrderItem::getSubtotal)
                                .reduce(BigDecimal.ZERO, BigDecimal::add);

                List<OrderItem> mutableItems = new ArrayList<>(items);
                Order order = Order.builder()
                                .restaurant(r).customer(customer).table(table)
                                .orderType(type).status(status).paymentStatus(payStatus)
                                .totalAmount(total).pointsRedeemed(0).redemptionDiscount(BigDecimal.ZERO)
                                .amountPaid(total).pointsEarned(pointsEarned)
                                .deliveryAddress(deliveryAddress).specialInstructions(instructions)
                                .items(mutableItems)
                                .build();
                mutableItems.forEach(i -> i.setOrder(order));
                return orderRepository.save(order);
        }
}
