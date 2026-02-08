# PROJECT: SAMPATH PHONE SHOP - POS & REPAIR MANAGEMENT SYSTEM
**Version:** 1.0.0
**Date:** 2024-05-21
**Owner:** Sampath Phone Shop

---

## 1. PROJECT OVERVIEW
A comprehensive, browser-based Point of Sale (POS) and Repair Tracking System designed specifically for a mobile phone repair business. The system must run entirely on the client side using local storage (IndexedDB via Dexie.js) to ensure speed and offline capability.

### Core Objectives:
1.  Manage phone repair jobs (Job sheets/Tickets).
2.  Manage inventory (Spare parts and Accessories).
3.  Process sales (POS) for both repairs and retail items.
4.  Maintain customer history.
5.  Generate invoices/receipts.

---

## 2. TECHNOLOGY STACK
* **Structure:** HTML5 (Semantic)
* **Styling:** Tailwind CSS (via CDN for development, or CLI build)
* **Logic:** Vanilla JavaScript (ES6+)
* **Database:** Dexie.js (Wrapper for IndexedDB)
* **Icons:** Phosphor Icons or FontAwesome (via CDN)
* **Alerts/Modals:** SweetAlert2 (Optional but recommended for UX)

---

## 3. BUSINESS REQUIREMENTS (MODULES)

### Module A: Dashboard (Home Screen)
* **Summary Cards:**
    * Total Sales Today (LKR).
    * Pending Repairs (Count).
    * Completed Repairs (Ready to collect).
    * Low Stock Items.
* **Quick Actions:** Large buttons for "New Repair", "New Sale", "Check Status".

### Module B: Repair Management (Job Sheets)
This is the core of the business.
* **Intake Form (New Ticket):**
    * Customer Details (Name, Phone - mandatory).
    * Device Details (Brand, Model, IMEI/Serial, Color).
    * Issue Description (e.g., Broken Screen, No Power).
    * **Security Info:** Passcode / Pattern Lock (Draw grid logic or text input).
    * Accessories Received (SIM tray, Memory card, Back case).
    * Estimated Cost & Advance Payment.
    * **Status:** Default to "Received".
* **Job Status Workflow:**
    * `Received` -> `Checking` -> `Waiting for Parts` -> `Repaired` -> `Delivered/Closed` -> `Cancelled`.
* **Job List View:** Filter by status, Search by Ticket ID or Phone Number.

### Module C: Inventory Management
* **Categories:** Spare Parts (Displays, Batteries) vs. Retail (Chargers, Cases).
* **Product Fields:** Item Name, Barcode/SKU, Cost Price, Selling Price, Quantity on Hand.
* **Stock Adjustment:** Ability to Add stock or Mark as damaged.
* **Low Stock Alert:** Visual indicator when Qty < 5.

### Module D: Point of Sale (POS) & Billing
* **Cart System:**
    * Add Retail Items (from Inventory).
    * Add Repair Jobs (Load by Ticket ID to finalize payment).
* **Calculations:** Subtotal, Discount (%), Total, Amount Paid, Change Due.
* **Checkout:** Updates inventory quantity automatically.
* **Invoice:** Print thermal receipt (58mm/80mm layout).

### Module E: Reports
* **Daily Sales Report:** Total Cash in.
* **Repair Report:** Number of devices fixed vs. pending.

---

## 4. TECHNICAL REQUIREMENTS & IMPLEMENTATION GUIDE

### 4.1. Project Structure
```text
/sampath-pos
│── index.html          # Main SPA container
│── /css
│   └── style.css       # Custom overrides (Print styles)
│── /js
│   ├── app.js          # Main Application Logic & Routing
│   ├── db.js           # Dexie.js Database Configuration
│   ├── repairs.js      # Repair module logic
│   ├── inventory.js    # Inventory module logic
│   └── pos.js          # Billing module logic
│── /assets             # Images/Logos
└── README.md