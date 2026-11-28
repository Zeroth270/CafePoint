# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

CafePoint serves three primary user roles equally:

1. **Customers** — Dine-in guests (scanning table/café QR codes) and online delivery customers who browse menus with prices and ingredients, place orders, pay via UPI, download PDF bills, track order status, and earn/redeem loyalty points.
2. **Café Owners & Kitchen Staff** — Restaurant and café operators who manage their own café's menu items, loyalty rules (points per ₹100, redemption threshold, rupee value per point), and live kitchen order queue (`PENDING` → `PREPARING` → `READY` → `COMPLETED`).
3. **Platform Admins** — Operators with full cross-café visibility who onboard new restaurants/cafés, assign owners, and manage subscription plans.

## Product Purpose

CafePoint unifies QR-based digital ordering, kitchen order management, UPI billing with downloadable PDF invoices, and café-scoped loyalty rewards into one multi-tenant platform for restaurants, cafés, and small food vendors. Success means customers can order, pay, and redeem points effortlessly while café owners retain repeat guests without sharing loyalty liability across competing venues.

## Positioning

- **Strictly café-scoped loyalty points:** Points earned at Café A can only be redeemed at Café A—never transferred or spent at Café B. Each café configures its own earn rate, redemption threshold, and point value.
- **Subscription-gated capabilities:** All active cafés (`BASIC`, `STANDARD`, `PREMIUM`) are visible for menu browsing, dine-in ordering, and loyalty points, while online home delivery (`ONLINE_DELIVERY`) is exclusively enabled for `PREMIUM` subscription cafés.

## Operating Context

- **Authentication & Role Access:** Users sign in with email, password, and selected role (`CUSTOMER`, `RESTAURANT_OWNER`, `ADMIN`) backed by JWT authentication.
- **Ordering Flows:** Supports both `DINE_IN` (with optional table selection) and `ONLINE_DELIVERY` (with delivery address, restricted to `PREMIUM` cafés).
- **Kitchen & Billing:** Orders flow directly to the café's kitchen dashboard; customers pay via UPI transaction ID and download an iText-generated PDF bill.
- **Local Development:** React 19 + Vite + Tailwind CSS v4 frontend (`http://localhost:5173`) backed by Spring Boot 3.2.5 (`http://localhost:8080/api`) and MySQL 8 (port `3308`).

## Capabilities and Constraints

- **Core stack:** React frontend (`frontend/`), Spring Boot Java 21 backend (`backend/`), MySQL database.
- **Role isolation:** `RESTAURANT_OWNER` access is strictly scoped to cafés they own; `CUSTOMER` access is scoped to their own orders and per-café loyalty balances; `ADMIN` has full access.
- **Delivery constraint:** `ONLINE_DELIVERY` orders must be blocked on both UI and API for `BASIC` and `STANDARD` cafés.
- **Undecided / future scope:** Live SMS gateway integration (MSG91/Twilio) and automated QR code image generation are not yet implemented.

## Brand Commitments

- **Product name:** `CafePoint`
- **Visual craft bar:** Must look purposefully crafted and authentic to hospitality/café operations—never generic or "vibe-coded."

## Evidence on Hand

- Seeded demo cafés in [DataSeeder.java](file:///c:/Users/sahil/Hueco%20Mundo/CafeIdea/backend/src/main/java/com/cafeidea/config/DataSeeder.java): **Chai & Samosa Corner** (`BASIC`), **Roast & Crumb Café** (`STANDARD`), and **Spice Garden Kitchen** (`PREMIUM`).
- Real dish photography stored locally in `frontend/public/images/menu/` for all 16 seeded menu items.
- Demo accounts for all three roles (`sahil@cafeidea.in`, `priya@cafeidea.in`, `admin@cafeidea.in`).

## Product Principles

1. **Café-scoped trust:** Loyalty points, menus, and kitchen queues belong strictly to their café—never leak data or points across cafés.
2. **Role clarity:** Every screen and action matches the signed-in role (`Customer`, `Cafe Owner`, `Admin`) without exposing unauthorized controls.
3. **Fast counter-to-kitchen flow:** Minimize friction from menu browsing to cart, UPI payment, kitchen fulfillment, and PDF bill download.
4. **Tiered capability honesty:** Show all available cafés to customers, and clearly communicate when a capability (like home delivery) requires a `PREMIUM` plan.
