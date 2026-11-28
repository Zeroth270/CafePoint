-- CafeIdea demo order + loyalty data
-- Creates 2 sample DINE_IN orders per active restaurant (40 orders for 20 restaurants),
-- with 2 menu items per order, plus EARN transactions and loyalty balance updates.
--
-- Prerequisites:
--   * MySQL 8.0+ (uses ROW_NUMBER()).
--   * Each active restaurant has at least 4 available menu items.
--   * At least one user has role='CUSTOMER'.
--   * Run this script ONCE. It does not delete existing order history.
--
-- This script uses special_instructions='CAFEIDEA_DEMO_SEED_R<restaurant>_O<order>'
-- to link inserted orders to their order_items and point transactions.

START TRANSACTION;

DROP TEMPORARY TABLE IF EXISTS tmp_customers;
DROP TEMPORARY TABLE IF EXISTS tmp_restaurants;
DROP TEMPORARY TABLE IF EXISTS tmp_menu_ranked;
DROP TEMPORARY TABLE IF EXISTS tmp_order_plan;
DROP TEMPORARY TABLE IF EXISTS tmp_item_plan;
DROP TEMPORARY TABLE IF EXISTS tmp_order_totals;
DROP TEMPORARY TABLE IF EXISTS tmp_points_earned;
DROP TEMPORARY TABLE IF EXISTS tmp_order_slots;
DROP TEMPORARY TABLE IF EXISTS tmp_new_orders;
DROP TEMPORARY TABLE IF EXISTS tmp_order_slots;
DROP TEMPORARY TABLE IF EXISTS tmp_new_orders;

CREATE TEMPORARY TABLE tmp_customers AS
SELECT id AS customer_id,
       ROW_NUMBER() OVER (ORDER BY id) AS customer_no
FROM users
WHERE role = 'CUSTOMER';

CREATE TEMPORARY TABLE tmp_restaurants AS
SELECT id AS restaurant_id,
       points_per_hundred_rupees
FROM restaurants
WHERE active = b'1';

CREATE TEMPORARY TABLE tmp_menu_ranked AS
SELECT id AS menu_item_id,
       restaurant_id,
       price,
       ROW_NUMBER() OVER (PARTITION BY restaurant_id ORDER BY id) AS item_no
FROM menu_items
WHERE available = b'1';

-- Two orders per active restaurant. Customers are selected cyclically from existing CUSTOMER users.
CREATE TEMPORARY TABLE tmp_order_slots AS
SELECT r.restaurant_id,
       r.points_per_hundred_rupees,
       n.order_no,
       ROW_NUMBER() OVER (ORDER BY r.restaurant_id, n.order_no) AS slot_no
FROM tmp_restaurants r
CROSS JOIN (
    SELECT 1 AS order_no
    UNION ALL
    SELECT 2 AS order_no
) n;

SET @customer_count = (SELECT COUNT(*) FROM tmp_customers);

CREATE TEMPORARY TABLE tmp_order_plan AS
SELECT s.restaurant_id,
       s.points_per_hundred_rupees,
       s.order_no,
       c.customer_id,
       CONCAT('CAFEIDEA_DEMO_SEED_R', s.restaurant_id, '_O', s.order_no) AS seed_key
FROM tmp_order_slots s
JOIN tmp_customers c
  ON c.customer_no = MOD(s.slot_no - 1, @customer_count) + 1;

-- Two menu items for each order; item numbers 1-2 for order 1 and 3-4 for order 2.
CREATE TEMPORARY TABLE tmp_item_plan AS
SELECT p.restaurant_id,
       p.order_no,
       p.customer_id,
       p.seed_key,
       m.menu_item_id,
       m.price AS unit_price,
       CASE WHEN m.item_no = ((p.order_no - 1) * 2 + 2) THEN 2 ELSE 1 END AS quantity,
       m.price * CASE WHEN m.item_no = ((p.order_no - 1) * 2 + 2) THEN 2 ELSE 1 END AS subtotal
FROM tmp_order_plan p
JOIN tmp_menu_ranked m
  ON m.restaurant_id = p.restaurant_id
 AND m.item_no IN (((p.order_no - 1) * 2 + 1), ((p.order_no - 1) * 2 + 2));

CREATE TEMPORARY TABLE tmp_order_totals AS
SELECT p.restaurant_id,
       p.order_no,
       p.customer_id,
       p.points_per_hundred_rupees,
       p.seed_key,
       COALESCE(SUM(i.subtotal), 0.00) AS total_amount
FROM tmp_order_plan p
LEFT JOIN tmp_item_plan i
  ON i.seed_key = p.seed_key
GROUP BY p.restaurant_id, p.order_no, p.customer_id,
         p.points_per_hundred_rupees, p.seed_key;

-- Insert only plans that successfully found exactly two menu items.
INSERT INTO orders
(amount_paid, created_at, delivery_address, order_type, payment_status,
 points_earned, points_redeemed, redemption_discount, special_instructions,
 status, total_amount, updated_at, upi_transaction_id,
 customer_id, restaurant_id, table_id)
SELECT t.total_amount,
       NOW(6),
       NULL,
       'DINE_IN',
       'PAID',
       FLOOR(t.total_amount * t.points_per_hundred_rupees / 100),
       0,
       0.00,
       t.seed_key,
       'CONFIRMED',
       t.total_amount,
       NOW(6),
       NULL,
       t.customer_id,
       t.restaurant_id,
       NULL
FROM tmp_order_totals t
WHERE t.total_amount > 0
  AND (SELECT COUNT(*) FROM tmp_item_plan i WHERE i.seed_key = t.seed_key) = 2
  AND NOT EXISTS (
      SELECT 1
      FROM orders existing_order
      WHERE existing_order.special_instructions = t.seed_key
  );

-- Insert the order line items using the order marker.
INSERT INTO order_items
(paid_with_points, quantity, subtotal, unit_price, menu_item_id, order_id)
SELECT b'0',
       i.quantity,
       i.subtotal,
       i.unit_price,
       i.menu_item_id,
       o.id
FROM tmp_item_plan i
JOIN orders o
  ON o.special_instructions = i.seed_key
WHERE NOT EXISTS (
    SELECT 1
    FROM order_items existing_item
    WHERE existing_item.order_id = o.id
      AND existing_item.menu_item_id = i.menu_item_id
);

-- Capture demo orders whose EARN transaction has not yet been recorded.
CREATE TEMPORARY TABLE tmp_new_orders AS
SELECT o.id AS order_id,
       o.customer_id,
       o.restaurant_id,
       o.points_earned
FROM orders o
WHERE o.special_instructions LIKE 'CAFEIDEA_DEMO_SEED_R%_O%'
  AND NOT EXISTS (
      SELECT 1
      FROM points_transactions pt
      WHERE pt.order_id = o.id
        AND pt.type = 'EARN'
  );

-- Record points earned for each newly processed demo order.
INSERT INTO points_transactions
(created_at, description, points, type, customer_id, order_id, restaurant_id)
SELECT NOW(6),
       CONCAT('Points earned for demo order ', n.order_id),
       n.points_earned,
       'EARN',
       n.customer_id,
       n.order_id,
       n.restaurant_id
FROM tmp_new_orders n
WHERE n.points_earned > 0;

-- Aggregate only newly processed points, preventing balance duplication on reruns.
CREATE TEMPORARY TABLE tmp_points_earned AS
SELECT customer_id,
       restaurant_id,
       SUM(points_earned) AS earned_points
FROM tmp_new_orders
GROUP BY customer_id, restaurant_id;

-- Update existing loyalty balances.
UPDATE loyalty_points lp
JOIN tmp_points_earned p
  ON p.customer_id = lp.customer_id
 AND p.restaurant_id = lp.restaurant_id
SET lp.current_balance = lp.current_balance + p.earned_points,
    lp.total_points_earned = lp.total_points_earned + p.earned_points,
    lp.last_updated_at = NOW(6);

-- Create loyalty rows for customer/restaurant pairs that do not yet have one.
INSERT INTO loyalty_points
(created_at, current_balance, last_updated_at, total_points_earned,
 total_points_redeemed, customer_id, restaurant_id)
SELECT NOW(6),
       p.earned_points,
       NOW(6),
       p.earned_points,
       0,
       p.customer_id,
       p.restaurant_id
FROM tmp_points_earned p
WHERE NOT EXISTS (
    SELECT 1
    FROM loyalty_points lp
    WHERE lp.customer_id = p.customer_id
      AND lp.restaurant_id = p.restaurant_id
);

-- Verification: orders and items created per restaurant.
SELECT r.id AS restaurant_id,
       r.name AS restaurant_name,
       COUNT(DISTINCT o.id) AS demo_orders,
       COUNT(oi.id) AS order_items,
       COALESCE(SUM(o.points_earned), 0) AS points_earned
FROM restaurants r
LEFT JOIN orders o
  ON o.restaurant_id = r.id
 AND o.special_instructions LIKE 'CAFEIDEA_DEMO_SEED_R%_O%'
LEFT JOIN order_items oi
  ON oi.order_id = o.id
GROUP BY r.id, r.name
ORDER BY r.id;

COMMIT;

DROP TEMPORARY TABLE IF EXISTS tmp_customers;
DROP TEMPORARY TABLE IF EXISTS tmp_restaurants;
DROP TEMPORARY TABLE IF EXISTS tmp_menu_ranked;
DROP TEMPORARY TABLE IF EXISTS tmp_order_plan;
DROP TEMPORARY TABLE IF EXISTS tmp_item_plan;
DROP TEMPORARY TABLE IF EXISTS tmp_order_totals;
DROP TEMPORARY TABLE IF EXISTS tmp_points_earned;
DROP TEMPORARY TABLE IF EXISTS tmp_order_slots;
DROP TEMPORARY TABLE IF EXISTS tmp_new_orders;
DROP TEMPORARY TABLE IF EXISTS tmp_order_slots;
DROP TEMPORARY TABLE IF EXISTS tmp_new_orders;
