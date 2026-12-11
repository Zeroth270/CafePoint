# CafeIdea — Restaurant & Café Loyalty and Ordering Platform

> A full-stack SaaS platform for restaurants, cafés, and small food vendors with QR-based digital ordering, restaurant-scoped loyalty points, kitchen dashboards, digital billing, and optional online delivery — all under a subscription model.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18 + Vite + Tailwind CSS |
| State | Zustand + TanStack Query |
| Backend | Java 21 + Spring Boot 3 |
| Database | MySQL 8 (via Docker) |
| Auth | Mobile OTP + JWT |
| Payments | UPI (pluggable gateway) |
| PDF Bills | iText 8 |
| Deployment | Docker Compose |

---

## Project Structure

```
CafeIdea/
├── backend/                 # Spring Boot application
│   ├── src/main/java/com/cafeidea/
│   │   ├── entity/          # JPA entities
│   │   ├── enums/           # Enums (OrderStatus, SubscriptionPlan …)
│   │   ├── repository/      # Spring Data JPA repositories
│   │   ├── service/         # Service interfaces + impl/
│   │   ├── controller/      # REST controllers
│   │   ├── security/        # JWT + Spring Security
│   │   ├── config/          # SecurityConfig, CORS
│   │   ├── dto/             # Request/Response records
│   │   └── exception/       # Global error handling
│   └── src/main/resources/
│       └── application.yml
├── frontend/                # Vite + React application
│   └── src/
│       ├── pages/           # LoginPage, MenuPage, CartPage, KitchenPage …
│       ├── store/           # Zustand stores (auth + cart)
│       ├── services/        # API calls (axios)
│       └── lib/             # Axios instance with interceptors
├── docker-compose.yml       # MySQL container
└── README.md
```

---

## Quick Start

### 1. Start MySQL via Docker

```bash
docker compose up -d
```

### 2. Run the Backend

> **Requires Maven** — installed at `%USERPROFILE%\tools\maven\bin\mvn`
> Add it to your PATH or use the full path.

```bash
cd backend
.\.venv\Scripts\Activate.ps1
uvicorn main:app --reload --port 8080
```

API available at: `http://localhost:8080/api`

### 3. Run the Frontend

```bash
cd frontend
npm run dev
```

App available at: `http://localhost:5173`

---

## Subscription Plans

| Plan | Features |
|---|---|
| **Basic** | Vendor profile, digital menu, QR access, loyalty points |
| **Standard** | + Table QR codes, kitchen dashboard, live order tracking, UPI billing |
| **Premium** | + Online food ordering, home delivery management |

---

## Loyalty Points System

- Each restaurant configures its own earn rate (e.g. 10 pts / ₹100).
- Points are **restaurant-scoped** — cannot be transferred or redeemed elsewhere.
- Each restaurant sets its own redemption threshold (e.g. 250 pts minimum).
- Points value is configurable (e.g. 1 pt = ₹0.50 discount).

---

## Key API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/send-otp` | Send OTP to phone |
| POST | `/api/auth/verify-otp` | Verify OTP → JWT token |
| GET | `/api/menu/restaurant/{id}` | Get public menu (no auth) |
| POST | `/api/orders` | Place an order |
| GET | `/api/orders/my` | Customer order history |
| GET | `/api/orders/kitchen/{id}` | Kitchen active orders |
| PATCH | `/api/orders/{id}/status` | Update order status |
| GET | `/api/loyalty/restaurant/{id}` | Customer points balance |
| GET | `/api/billing/order/{id}/pdf` | Download PDF bill |

---

## Environment Variables

### Backend (`application.yml`)
- `spring.datasource.*` — MySQL connection
- `app.jwt.secret` — JWT signing secret (change before production!)
- `app.jwt.expiration-ms` — Token TTL (default 24h)
- `app.otp.expiry-minutes` — OTP validity (default 5 min)

### Frontend (`.env`)
- `VITE_API_URL` — Backend base URL (default `http://localhost:8080/api`)

---

## TODO / Next Steps

- [ ] Integrate real SMS gateway (MSG91 / Twilio) for OTP delivery
- [ ] UPI payment gateway integration (Razorpay / PhonePe)
- [ ] Restaurant owner portal (CRUD for menu, tables, analytics)
- [ ] Admin panel for subscription management
- [ ] QR code generation (per restaurant + per table)
- [ ] Push notifications for order status updates
- [ ] Analytics dashboard for restaurant owners
