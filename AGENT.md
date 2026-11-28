# Restaurant & Café Loyalty and Ordering Management Platform

## 1. Project Overview

The idea is to build a software platform specifically designed for restaurants, cafés, and small food vendors. The platform will provide a digital ordering system integrated with a loyalty-based reward points mechanism.

Customers visiting a restaurant or café can scan a QR code using their smartphones to browse the menu and place orders without requiring assistance from the staff.

Before placing their first order, customers will need to register using their mobile number. This will allow the system to maintain individual customer profiles and track their order history, transactions, and reward points.

## 2. Core Idea: Reward Points System

The main feature of this platform is its restaurant-specific loyalty points system.

Whenever a customer places an order through the platform, they earn reward points based on the order amount.

### Example

- A customer orders a sandwich worth ₹250.
- The customer receives 25 reward points.
- These points are credited to their account.
- Once the customer accumulates a certain number of points, such as 250 points, they can redeem them to purchase eligible food items or services.

### Important: Restaurant-Specific Points

The reward points will be restricted to the restaurant or café where they were earned.

For example:

- Points earned at Restaurant A can only be redeemed at Restaurant A.
- Points earned at Restaurant B can only be redeemed at Restaurant B.
- Customers cannot transfer or redeem points across different restaurants.

Every registered restaurant will have its own independent loyalty and reward points system.

This will encourage customers to revisit the same restaurant and help businesses build long-term customer relationships.

## 3. Additional Features

### A. Digital Menu and QR-Based Ordering

- Every restaurant or café will have its own unique QR code.
- Customers can scan the QR code to access the digital menu.
- Customers can view food items, prices, descriptions, and ingredients.
- Customers can place orders directly through their smartphones.
- Customers can select food items without waiting for a staff member.

### B. Kitchen Order Management

Once a customer places an order:

- The order will automatically appear on the restaurant's kitchen dashboard.
- Kitchen staff and chefs can view incoming orders.
- Each order will display the corresponding table number.
- Chefs can track pending, preparing, and completed orders.
- Customers can also track the status of their orders.

### C. Customer Dashboard

Customers will have access to a personal dashboard where they can:

- View their available reward points.
- Check their previous orders.
- Track their current orders.
- View their transaction history.
- Check available rewards and redemption options.
- View their bills and download them as PDF files.

### D. Digital Billing and Payments

- Customers can pay their bills using supported UPI payment methods.
- The system will generate a digital bill after the transaction.
- Customers can download their bills in PDF format.
- Payment and order records will be maintained in the system.

## 4. Premium Feature: Online Food Ordering and Home Delivery

Restaurants and cafés that want to accept online orders and provide home delivery can subscribe to the premium plan.

This subscription will provide additional functionality, including:

- Online food ordering.
- Home delivery order management.
- Customer delivery details.
- Online order tracking.
- Kitchen order management for online orders.
- The same reward points system for online purchases.

Customers will earn reward points on eligible online orders just as they do with in-restaurant orders.

## 5. Subscription Models

The platform will offer three subscription plans based on the size and requirements of different food businesses.

### 1. Basic Plan – Small Vendors

Designed for small food vendors, street-food businesses, and small cafés.

**Features:**

- Business registration and profile management.
- Digital menu management.
- QR-based menu access.
- Customer registration through mobile numbers.
- Restaurant-specific reward points system.
- Basic order and customer management.

### 2. Standard Plan – Restaurants and Cafés

Designed for established restaurants and cafés that provide dine-in services.

**Features:**

- All Basic Plan features.
- Table-specific QR codes.
- QR-based table ordering.
- Kitchen order management dashboard.
- Live order status tracking.
- Digital billing and PDF invoice generation.
- UPI payment integration.
- Customer order history and analytics.

**Note:** Online home delivery ordering will not be available in this plan.

### 3. Premium Plan – Restaurants with Online Delivery

Designed for restaurants and cafés that want to manage both dine-in and online food delivery operations.

**Features:**

- All Standard Plan features.
- Online food ordering.
- Home delivery order management.
- Customer delivery address management.
- Online order tracking.
- Dedicated online order dashboard.
- Reward points on online purchases.
- Advanced business analytics.

### Subscription Pricing Structure

Each subscription plan will have a different pricing structure:

- **Basic Plan:** Lowest subscription price.
- **Standard Plan:** Moderate subscription price.
- **Premium Plan:** Highest subscription price.

This pricing structure will allow businesses to select a plan according to their operational requirements and budget.

## 6. Proposed Technology Stack

The platform will be developed using the following technologies:

| Layer | Technology |
|---|---|
| Frontend | React.js |
| Backend | Java, Spring Boot |
| Database | MySQL |
| API Communication | REST APIs |
| Payment Integration | UPI Payment Gateway |
| Authentication | Mobile Number / OTP |
| PDF Generation | PDF Generation Library |
| Deployment | Cloud Hosting |

## 7. Overall Business Objective

The primary objective is to create a unified digital platform that helps restaurants, cafés, and small food vendors manage their ordering operations while building customer loyalty through a reward-based system.

For customers, the platform offers convenience, faster ordering, transparent pricing, digital payments, and rewards for every eligible purchase.

For business owners, it provides better order management, customer retention, digital operations, and an opportunity to grow their business through a subscription-based software solution.

## 8. Important Business Rule: Configurable Reward Points

The reward points should be configurable by each restaurant.

For example:

- Restaurant A might offer 10 points for every ₹100 spent.
- Restaurant B might offer 5 points for every ₹100 spent.
- Each restaurant can define its own redemption threshold.
- Each restaurant can decide which food items or services are eligible for redemption.

Points earned at one restaurant must never be redeemable at another restaurant.

This will make the platform more flexible and commercially attractive.