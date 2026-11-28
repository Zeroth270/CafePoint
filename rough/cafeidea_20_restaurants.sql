-- 20 additional restaurant records for CafeIdea
-- owner_id values cycle through the supplied existing owner IDs (7, 8, 9).
-- Confirm these users exist and have RESTAURANT_OWNER role before running.
-- QR codes are sample identifiers; replace with generated QR assets/URLs if required.
START TRANSACTION;

INSERT INTO restaurants
(active, address, created_at, description, email, logo_url, name, phone,
 point_value_in_rupees, points_per_hundred_rupees, qr_code, redemption_threshold,
 subscription_plan, updated_at, owner_id)
VALUES
(b'1', '14 MG Road, Indiranagar, Bengaluru', NOW(6), 'Authentic street-style chai, samosas, and quick Indian snacks.', 'hello@chaicorner.in', NULL, 'Chai & Samosa Corner', '9800000001', 0.50, 5, 'QR-CHAI-001', 100, 'BASIC', NOW(6), 7),
(b'1', '88 Church Street, Bengaluru', NOW(6), 'Specialty coffee, sourdough sandwiches, and freshly baked desserts.', 'care@roastandcrumb.in', NULL, 'Roast & Crumb Café', '9800000002', 0.50, 10, 'QR-ROAST-002', 250, 'STANDARD', NOW(6), 8),
(b'1', '22 Jubilee Hills, Hyderabad', NOW(6), 'North Indian and Mughlai dining with dine-in and home delivery.', 'orders@spicegarden.in', NULL, 'Spice Garden Kitchen', '9800000003', 1.00, 15, 'QR-SPICE-003', 300, 'PREMIUM', NOW(6), 9),
(b'1', '45 FC Road, Pune', NOW(6), 'Contemporary Indian meals, rich curries, and freshly baked breads.', 'hello@urbantadka.in', NULL, 'The Urban Tadka', '9800000004', 0.50, 8, 'QR-TADKA-004', 200, 'STANDARD', NOW(6), 7),
(b'1', '12 Vijay Nagar, Indore', NOW(6), 'Fresh salads, nourishing grain bowls, and wholesome smoothies.', 'contact@greenbowl.in', NULL, 'Green Bowl Bistro', '9800000005', 1.00, 12, 'QR-GREEN-005', 250, 'PREMIUM', NOW(6), 8),
(b'1', '31 Sarafa Bazaar, Indore', NOW(6), 'Popular Indian street food, chaats, rolls, and refreshing drinks.', 'team@saffronstreet.in', NULL, 'Saffron Street', '9800000006', 0.50, 5, 'QR-SAFFRON-006', 100, 'BASIC', NOW(6), 9),
(b'1', '9 Koregaon Park, Pune', NOW(6), 'Italian-inspired pizzas, handmade pasta, and fresh salads.', 'hello@oliveoregano.in', NULL, 'Olive & Oregano', '9800000007', 1.00, 15, 'QR-OLIVE-007', 300, 'PREMIUM', NOW(6), 7),
(b'1', '67 Anna Nagar, Chennai', NOW(6), 'South Indian breakfast favourites, dosas, idlis, and filter coffee.', 'care@dosajunction.in', NULL, 'Dosa Junction', '9800000008', 0.50, 7, 'QR-DOSA-008', 150, 'STANDARD', NOW(6), 8),
(b'1', '18 Sector 29, Gurugram', NOW(6), 'Tandoori starters, kebabs, paneer specials, and Indian breads.', 'orders@tandoortales.in', NULL, 'Tandoor Tales', '9800000009', 0.50, 10, 'QR-TANDOOR-009', 200, 'STANDARD', NOW(6), 9),
(b'1', '25 Park Street, Kolkata', NOW(6), 'Indo-Chinese favourites, noodles, fried rice, and spicy appetisers.', 'hello@wokandroll.in', NULL, 'Wok & Roll', '9800000010', 0.50, 6, 'QR-WOK-010', 150, 'BASIC', NOW(6), 7),
(b'1', '7 Banjara Hills, Hyderabad', NOW(6), 'Fresh cakes, pastries, cookies, breads, and celebration desserts.', 'orders@mithaasbakery.in', NULL, 'Mithaas Bakery', '9800000011', 0.50, 8, 'QR-MITHAAS-011', 200, 'STANDARD', NOW(6), 8),
(b'1', '52 Marine Drive, Kochi', NOW(6), 'Coastal Indian cuisine, seafood specials, and traditional rice meals.', 'contact@coastalcurry.in', NULL, 'Coastal Curry House', '9800000012', 1.00, 15, 'QR-COASTAL-012', 300, 'PREMIUM', NOW(6), 9),
(b'1', '16 HSR Layout, Bengaluru', NOW(6), 'Gourmet burgers, loaded fries, and house-made sauces.', 'hello@burgerfoundry.in', NULL, 'The Burger Foundry', '9800000013', 0.50, 10, 'QR-BURGER-013', 200, 'STANDARD', NOW(6), 7),
(b'1', '40 Model Town, Delhi', NOW(6), 'Stuffed parathas, homestyle curries, curd, and traditional sides.', 'care@parathapantry.in', NULL, 'Paratha Pantry', '9800000014', 0.50, 5, 'QR-PARATHA-014', 100, 'BASIC', NOW(6), 8),
(b'1', '28 Law Garden, Ahmedabad', NOW(6), 'Craft coffee, cold brews, tea blends, and light café bites.', 'hello@brewberry.in', NULL, 'Brewberry Coffee Co.', '9800000015', 1.00, 12, 'QR-BREW-015', 250, 'PREMIUM', NOW(6), 9),
(b'1', '11 Alkapuri, Vadodara', NOW(6), 'Traditional regional thalis with seasonal vegetarian preparations.', 'orders@royalthali.in', NULL, 'Royal Thali House', '9800000016', 0.50, 8, 'QR-THALI-016', 200, 'STANDARD', NOW(6), 7),
(b'1', '63 Salt Lake, Kolkata', NOW(6), 'Asian-inspired noodle bowls, dumplings, and wok-tossed meals.', 'team@noodletheory.in', NULL, 'Noodle Theory', '9800000017', 0.50, 7, 'QR-NOODLE-017', 150, 'BASIC', NOW(6), 8),
(b'1', '5 Boring Road, Patna', NOW(6), 'Handcrafted waffles, brownies, ice creams, and dessert jars.', 'hello@sweetcravings.in', NULL, 'Sweet Cravings', '9800000018', 0.50, 10, 'QR-SWEET-018', 200, 'STANDARD', NOW(6), 9),
(b'1', '21 Civil Lines, Jaipur', NOW(6), 'Punjabi comfort food, chole, paneer dishes, and tandoori breads.', 'orders@punjabgrillexpress.in', NULL, 'Punjab Grill Express', '9800000019', 1.00, 15, 'QR-PUNJAB-019', 300, 'PREMIUM', NOW(6), 7),
(b'1', '33 Baner Road, Pune', NOW(6), 'All-day breakfast, sandwiches, fresh juices, and coffee.', 'care@dailydosecafe.in', NULL, 'Daily Dose Café', '9800000020', 0.50, 6, 'QR-DAILY-020', 150, 'BASIC', NOW(6), 8);

COMMIT;
