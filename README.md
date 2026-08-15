# Men's Wear Retail POS, Billing, Inventory & Shop Management System

A production-quality **Men's Wear Retail POS, Billing, Inventory and Shop Management System** built with **Django REST Framework (Python)** backend, **SQLite** local database, **React + Vite** frontend, and **PWA** capabilities.

Designed specifically for **LOCAL NETWORK OPERATION** on Windows shop computers, tablets, and mobile phones over Wi-Fi without requiring cloud hosting or active internet connections.

---

## Key Features

1. **Local Network First Architecture**:
   - Host PC runs Django backend + Vite React server.
   - Any authorized mobile phone, tablet, or secondary billing PC on the shop Wi-Fi network can connect via `http://192.168.1.xxx:5173`.
   - Internet connection is NOT required for normal billing, inventory, or receipt printing operations.

2. **Role-Based Authentication & Permissions**:
   - **Admin**: Full system management (Users, Products, Devices, Backup/Restore, Tax, Settings).
   - **Manager**: Dashboard metrics, catalog, stock management, purchases, customer directory, reports.
   - **Cashier**: POS billing screen, product search, barcode scanning, discounts, payments, receipt printing, own sales.
   - **Sales Staff**: Product search, stock lookup, customer registration.

3. **Multi-Variant Apparel Engine**:
   - Support for sizes (**XS, S, M, L, XL, XXL, XXXL, Custom**) and colors (**Black, White, Blue, Navy, Grey, Red, Green, Brown, Custom**).
   - Every size/color variant maintains independent stock quantity, SKU, and barcode.

4. **Fast POS Billing & Thermal Receipts**:
   - Keyboard shortcuts (`F2` Search, `F4` Customer, `F8` Checkout, `Esc` Close).
   - Support for hardware USB HID barcode scanners and webcam scanning.
   - Built-in 58mm and 80mm thermal paper receipt printing via browser print dialog.

5. **Inventory & Purchase Order Restocking**:
   - Automatic inventory deduction on POS sales and automatic restocking on completed Purchase Orders.
   - Full inventory movement audit ledger (`STOCK_IN`, `STOCK_OUT`, `PURCHASE`, `SALE`, `SALE_RETURN`, `ADJUSTMENT`).

6. **Database Backup & Restore**:
   - Admin Web UI for 1-click `.sqlite3` database backup downloads and uploaded restores with automatic pre-restore safety backups.

7. **Installable PWA**:
   - Web App Manifest and Service Worker caching app shell for instant loading on desktop browsers and mobile devices.

---

## Default User Accounts

| Username | Password | Role | Access Level |
| :--- | :--- | :--- | :--- |
| `admin` | `admin123` | **ADMIN** | Full Control + Backup/Restore + Users |
| `manager` | `manager123` | **MANAGER** | Catalog + Reports + Purchases + Inventory |
| `cashier` | `cashier123` | **CASHIER** | POS Billing + Sales Receipts |
| `staff` | `staff123` | **SALES_STAFF** | Catalog Search + Stock Check |

---

## Quick Start Instructions (Windows Shop PC)

### 1. Automated One-Click Start
Double-click `start_server.bat` in the project root directory.

The script automatically:
1. Detects your Windows Host PC's local Wi-Fi IP address (e.g. `192.168.1.100`).
2. Starts the Django REST backend server on port 8000.
3. Starts the Vite React frontend server on port 5173.
4. Displays the URL for secondary tablets and phones to connect.

### 2. Manual Startup Commands

#### Backend:
```bash
py -3 -m venv venv
.\venv\Scripts\pip install -r backend/requirements.txt
cd backend
..\venv\Scripts\python.exe manage.py migrate
..\venv\Scripts\python.exe manage.py seed_users
..\venv\Scripts\python.exe manage.py seed_catalog
..\venv\Scripts\python.exe manage.py runserver 0.0.0.0:8000
```

#### Frontend:
```bash
cd frontend
npm install
npm run dev -- --host 0.0.0.0
```

---

## Accessing from Phones & Tablets on Shop Wi-Fi

1. Ensure the phone or tablet is connected to the same Wi-Fi router as the Windows PC.
2. Open Chrome / Safari / Edge browser on the phone.
3. Type the Local IP displayed in `start_server.bat` (e.g., `http://192.168.1.100:5173`).
4. Log in with `cashier` / `cashier123` or `admin` / `admin123`.
5. Tap **Add to Home Screen** to install as a native PWA app!

---

## Running Automated Backend Tests

```bash
cd backend
..\venv\Scripts\python.exe manage.py test accounts products inventory sales purchases devices store_settings
```

---

## License & Support
Built for Men's Wear Retail Stores. Designed for durability, offline reliability, and zero cloud dependency.
