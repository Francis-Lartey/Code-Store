# Cold Store Manager Pro: Enterprise Management System
### Senior Software Engineering & System Architecture Documentation

Welcome to **Cold Store Manager Pro**, a production-ready, full-stack logistical management platform specifically designed for industrial cold rooms, sub-zero warehouse inventory, sales checkout workflows, and supplier integrations. 

This repository implements a highly modular structure applying modern **MVC architecture** concepts, deep **REST API** guidelines, **JWT (JSON Web Token) Security**, **Role-Based Access Control (RBAC)**, and interactive analytical graphs.

---

## 📂 System Folder Structure

The implementation follows a highly modular, decoupled full-stack layout split into a robust Express API backend and a responsive React client:

```yaml
├── /                       # Project Root Workspace
│   ├── server.ts           # Full-Stack Server Entrypoint (Express, JWT RBAC, API Router proxies)
│   ├── db.json             # Live database flat-file state (Thread-safe JSON persistence layer)
│   ├── metadata.json       # Applet title and platform credentials configuration
│   ├── package.json        # Core dependencies & deployment scripts
│   ├── tsconfig.json       # Strict compilation parameters
│   ├── vite.config.ts      # Asset build runner configurations
│   ├── /server             # System Database & Schema Files
│   │   ├── db.ts           # Local DB Manager Engine (evaluates dynamic stock warning alarms)
│   │   └── schema.sql      # Production-Ready MySQL 8.0 DDL Scripts (Indexes, Foreign keys)
│   └── /src                # Client Application Source Code
│       ├── main.tsx        # React client entry point
│       ├── App.tsx         # Tab Router, Auth validators, dynamic connection gauges
│       ├── index.css       # Tailwind 4 with Google Fonts (Space Grotesk, Inter, Mono)
│       ├── types.ts        # Typed Interfaces (User, Product, Category, Sale, Supplier)
│       └── /components     # Decoupled component files representing functional modules
│           ├── Login.tsx       # Auth panels, quick role selector fills
│           ├── Dashboard.tsx   # Visual statistics, Recharts curves, WhatsApp Dispatch Simulators
│           ├── Inventory.tsx   # CRUD grids, scanning simulations, threshold gauges, Zone Creators
│           ├── SalesPOS.tsx    # Order baskets, loyalty registers, thermal ticket print engines
│           ├── Customers.tsx   # Customer list nodes, loyalty cards tracker
│           ├── Suppliers.tsx   # Supply contractor managers, bulk restock intake forms
│           ├── Reports.tsx     # Tabular audit reports (Inventory, Revenue, Profit grids with Exporters)
│           └── UsersAdmin.tsx  # Employee register, temporary codes, purge controls
```

---

## 🗄️ Database Design (MySQL 8.0+)

The relational structure is designed for absolute integrity, using exact decimal pricing types and optimized indexes. High-performance barcode laser actions are index-optimized in the DDL.

### Architectural Schema Details (`/server/schema.sql`):
1. **`users`**: Manages credentials, contact accounts, and RBAC tiers (`Admin`, `Manager`, `Salesperson`).
2. **`categories`**: Stores structural thermal zone definitions including Target Operational Temperature ranges (e.g. `-18°C to -25°C`).
3. **`products`**: Maintains deep individual container attributes, critical storage compartments (e.g. "Freezer Row B"), and low stock warning triggers (`min_stock`).
4. **`suppliers`**: Sourcing address catalog segmented by supplied stock profiles.
5. **`customers`**: Builds comprehensive loyalty memberships to accumulate reward cards.
6. **`purchase_history`**: Permanent ledger documenting arrived wholesale deliveries, dynamically incrementing inventory.
7. **`sales` & `sale_items`**: Dual-ledger checkout records displaying purchases and temperature safety directives.
8. **`notifications`**: Live alert logs containing critical near-expiry or drop warning events.

---

## 📡 REST API Specifications

All system interactions communicate via secure stateless HTTP REST endpoints. Routes (except credentials sign-in) require the client to supply an `Authorization: Bearer <token>` header containing valid JWT tokens.

| Entity | Method | Endpoint Route | Request Payload Expectations / Scope | Role Access Clearance |
| :--- | :---: | :--- | :--- | :--- |
| **Authentication** | `POST` | `/api/auth/login` | `{ username, password }` | Public |
| | `GET` | `/api/auth/profile` | `None` (valid token required) | All Staff Roles |
| | `POST` | `/api/auth/reset-password` | `{ userId, newPassword }` | Admin, Self |
| | `POST` | `/api/auth/users` | `{ username, password, name, role, email }` | Admin Only |
| | `GET` | `/api/auth/users` | `None` (retrieves active profiles) | Admin Only |
| | `DELETE`| `/api/auth/users/:id` | `None` (purges accounts except u-admin) | Admin Only |
| **Inventory** | `GET` | `/api/categories` | `None` (lists storage classes with temp tags) | All Staff Roles |
| | `POST` | `/api/categories` | `{ name, description, tempRange }` | Admin, Manager |
| | `GET` | `/api/products` | `None` (evaluates and returns full inventory) | All Staff Roles |
| | `POST` | `/api/products` | `{ name, barcode, categoryId, price, costPrice, stock, minStock, expiryDate, storageSection, unit }` | Admin, Manager |
| | `PUT` | `/api/products/:id` | `{ ...updatedProductSpecs }` | Admin, Manager |
| | `DELETE`| `/api/products/:id` | `None` (purges container profile) | Admin, Manager |
| | `GET` | `/api/products/barcode/:barcode` | `None` (matches barcodes upon laser trigger) | All Staff Roles |
| **Sales Module** | `GET` | `/api/sales` | `None` (retrieves transaction histories) | All Staff Roles |
| | `POST` | `/api/sales` | `{ cart: [{productId, quantity}], discount, customerId, paymentMethod }` | All Staff Roles |
| **Suppliers** | `GET` | `/api/suppliers` | `None` | All Staff Roles |
| | `POST` | `/api/suppliers` | `{ name, contactPerson, phone, email, address, category }` | Admin, Manager |
| | `GET` | `/api/purchases` | `None` (retrieves wholesale sourcing deliveries) | Admin, Manager |
| | `POST` | `/api/purchases` | `{ supplierId, productName, quantity, pricePerUnit }` | Admin, Manager |
| **Customers** | `GET` | `/api/customers` | `None` | All Staff Roles |
| | `POST` | `/api/customers` | `{ name, phone, email }` | All Staff Roles |
| | `PUT` | `/api/customers/:id` | `{ name, phone, email, loyaltyPoints }` | All Staff Roles (Points manually overwritten by Admin/Manager) |
| **Reports** | `GET` | `/api/reports/summary` | `None` (calculates today vs month earnings margins) | Admin, Manager |
| | `GET` | `/api/reports/charts/weekly` | `None` (weekly revenue vs profit arrays) | All Staff Roles |
| **Notifications** | `GET` | `/api/notifications` | `None` (returns active low stock or expiry logs) | All Staff Roles |
| | `POST` | `/api/notifications/whatsapp` | `{ phone, message }` (dispatches simulated WhatsApp alert) | Admin, Manager |

---

## 🛠️ Step-by-Step Installation & Running Guide

### Prerequisites
- Node.js (v18 or higher recommended)
- NPM (v9 or higher)

### 1. File Configuration Setup
Ensure that `.env` files are defined at your project root:
```env
# Create .env from example: cp .env.example .env
JWT_SECRET="YourSecretCryptographicSecureKeyGoesHere"
```

### 2. Dependency Installation
Execute dependency managers to fetch package binaries cleanly:
```bash
npm install
```

### 3. Running local Development Servers
Start the server in development mode. The custom `server.ts` handles asset reloading and boots the backend express router on Port **3000** automatically:
```bash
npm run dev
```
Open your browser and navigate to `http://localhost:3000` to interact with the application.

### 4. Compiling & Production Deployment
To package the applet for high-speed, compiled container environments (like Docker or GCP Cloud Run), build the client bundle and bundle the server script using esbuild:
```bash
npm run build
```
This writes files cleanly into `/dist`, outputting a single cohesive backend bundle in `/dist/server.cjs`.

To boot the live production service:
```bash
npm run start
```

---

## 🔒 Security & Access Credentials Matrices

```yaml
Admin:             "Complete administrative clearance. Controls users RBAC, purges records, overrides loyalty points, resets passwords."
Manager:           "Manages logistics operations. Dispatches WhatsApp alerts, edits products lists, schedules category ranges, receives shipments, views margin profits."
Salesperson:       "Operates POS cashier terminals. Performs rapid barcode selections, registers retail clients, completes discount checkouts, prints receipts."
```

Default credentials to quickly evaluate systems:
- **Chef Admin**: Username `admin` / Password `admin123`
- **Warehouse Manager**: Username `manager` / Password `manager123`
- **Sales Associate**: Username `sales` / Password `sales123`
