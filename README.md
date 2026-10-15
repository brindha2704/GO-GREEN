# GO-GREEN 1 — Clean Frontend & Backend Architecture

GO-GREEN 1 is an eco-friendly e-commerce web application specializing in 100% natural, biodegradable coconut coir products (door mats, plant pots, landscape rolls, and garden liners).

The project is organized into a clean, professional **Frontend**, **Backend**, and **Database** modular structure with independent dependency management, parameterized PostgreSQL queries, JWT authentication, role-based administrator authorization, and automatic **Admin-to-Customer synchronization**.

---

## 🛠️ Technology Stack

* **Frontend:**
  * HTML5, CSS3, JavaScript (ES Modules, JSX)
  * React 19
  * Bootstrap 5 & Bootstrap Icons
  * React Router 7
  * Vite 8
* **Authentication & Authorization:**
  * JSON Web Tokens (JWT)
  * Customer & Administrator Role Enforcement
* **Backend:**
  * Node.js & Express.js
  * Clean Architecture: Routes → Controllers → Services → Database
  * Parameterized PostgreSQL client (`pg` Pool)
* **Database & Database Management:**
  * PostgreSQL (`gogreen_db`)
  * pgAdmin 4

---

## 📁 Project Structure

```
GoGreen1/
│
├── frontend/
│   ├── public/
│   │   ├── favicon.svg
│   │   └── icons.svg
│   │
│   ├── src/
│   │   ├── assets/
│   │   │   ├── hero.png
│   │   │   ├── react.svg
│   │   │   ├── vite.svg
│   │   │   └── images/
│   │   │
│   │   ├── components/
│   │   │   ├── common/
│   │   │   │   ├── Navbar.jsx
│   │   │   │   └── Footer.jsx
│   │   │   ├── admin/
│   │   │   │   ├── AdminNavbar.jsx
│   │   │   │   └── AdminProductModal.jsx
│   │   │   └── customer/
│   │   │       └── ProductCard.jsx
│   │   │
│   │   ├── pages/
│   │   │   ├── admin/
│   │   │   │   └── AdminProducts.jsx
│   │   │   └── customer/
│   │   │       ├── Home.jsx
│   │   │       ├── Shop.jsx
│   │   │       ├── ProductDetails.jsx
│   │   │       ├── Cart.jsx
│   │   │       ├── Wishlist.jsx
│   │   │       ├── Orders.jsx
│   │   │       └── Account.jsx
│   │   │
│   │   ├── services/
│   │   │   └── api.js
│   │   │
│   │   ├── context/
│   │   │   ├── CartContext.jsx
│   │   │   └── WishlistContext.jsx
│   │   │
│   │   ├── hooks/
│   │   │   └── usePolling.js
│   │   │
│   │   ├── utils/
│   │   │   └── imageHelper.js
│   │   │
│   │   ├── styles/
│   │   │   ├── account.css
│   │   │   ├── cart.css
│   │   │   ├── coir-mat-product.css
│   │   │   ├── footer.css
│   │   │   ├── home.css
│   │   │   ├── navbar.css
│   │   │   ├── orders.css
│   │   │   ├── product-card.css
│   │   │   ├── shop.css
│   │   │   └── wishlist.css
│   │   │
│   │   ├── App.jsx
│   │   └── main.jsx
│   │
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
│
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   └── db.js
│   │   │
│   │   ├── routes/
│   │   │   ├── productRoutes.js
│   │   │   ├── categoryRoutes.js
│   │   │   ├── cartRoutes.js
│   │   │   ├── authRoutes.js
│   │   │   ├── orderRoutes.js
│   │   │   └── wishlistRoutes.js
│   │   │
│   │   ├── controllers/
│   │   │   ├── productController.js
│   │   │   ├── categoryController.js
│   │   │   ├── cartController.js
│   │   │   ├── authController.js
│   │   │   ├── orderController.js
│   │   │   └── wishlistController.js
│   │   │
│   │   ├── services/
│   │   │   ├── productService.js
│   │   │   ├── categoryService.js
│   │   │   ├── cartService.js
│   │   │   ├── authService.js
│   │   │   ├── orderService.js
│   │   │   └── wishlistService.js
│   │   │
│   │   ├── middleware/
│   │   │   ├── authMiddleware.js
│   │   │   └── adminMiddleware.js
│   │   │
│   │   ├── utils/
│   │   │   └── responseHelper.js
│   │   │
│   │   ├── db/
│   │   │   └── seed.js
│   │   │
│   │   ├── app.js
│   │   └── server.js
│   │
│   ├── .env.example
│   ├── package.json
│   └── test-api.js
│
├── database/
│   ├── schema.sql
│   └── seed.sql
│
├── .gitignore
└── README.md
```

---

## ⚡ Quick Start Guide

### 1. Database Setup (PostgreSQL & pgAdmin 4)

Make sure PostgreSQL is running on port `5432`.

Using **pgAdmin 4** or `psql`:
1. Connect to your PostgreSQL server.
2. Create database `gogreen_db` (if not already existing):
   ```sql
   CREATE DATABASE gogreen_db;
   ```
3. Open Query Tool on `gogreen_db` and execute:
   * `database/schema.sql` (Creates all 7 tables and performance indexes)
   * `database/seed.sql` (Seeds 4 categories, 16 eco products, and customer/admin users)

Alternatively, you can seed using Node from `backend/`:
```bash
cd backend
npm run seed
```

---

### 2. Backend Setup & Startup

1. Navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Create your `.env` file from the template:
   ```bash
   cp .env.example .env
   ```
   Configure your database credentials in `.env`:
   ```env
   PORT=5000
   DB_HOST=localhost
   DB_PORT=5432
   DB_NAME=gogreen_db
   DB_USER=postgres
   DB_PASSWORD=your_postgres_password
   JWT_SECRET=your_super_secret_jwt_key
   ```
4. Run the comprehensive test suite (verifies PostgreSQL connection, JWT auth, Admin authorization, and all endpoints):
   ```bash
   npm test
   ```
5. Start the backend server:
   ```bash
   npm start
   ```
   * The API server will listen on `http://localhost:5000`.
   * Health check is available at `http://localhost:5000/api/health`.

---

### 3. Frontend Setup & Startup

1. Open a new terminal and navigate to the frontend directory:
   ```bash
   cd frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Create your `.env` file from the template:
   ```bash
   cp .env.example .env
   ```
   Verify `VITE_API_BASE_URL`:
   ```env
   VITE_API_BASE_URL=http://localhost:5000
   ```
4. Start the Vite development server:
   ```bash
   npm run dev
   ```
   * Open `http://localhost:5173` in your browser.
5. Create a production build:
   ```bash
   npm run build
   ```

---

## 🔄 Admin & Customer Synchronization

Changes made in the **Admin Panel** (`/admin`) automatically synchronize with the **Customer Website** (`/`, `/shop`, `/product/:id`) **without requiring a manual browser refresh**.

### Synchronization Flow:
1. **Admin Action:** Administrator creates a new product, updates price/stock, or deletes a product.
2. **PostgreSQL Persistence:** The change is persisted in PostgreSQL using parameterized queries via `productService.js`.
3. **Immediate In-App Event:** `api.js` dispatches a window sync event (`gogreen:products-changed`), triggering immediate UI re-render on active components in the current browser session.
4. **Periodic HTTP Polling:** All customer pages employ the `usePolling` hook (polling every 5 seconds with visibility-check optimization), ensuring separate browser windows, tabs, and devices automatically reflect inventory, price, and stock updates in real time.

---

## 📡 API Contract Reference

| Method | Endpoint | Protection | Description |
|---|---|---|---|
| `GET` | `/api/health` | Public | Server health status |
| `GET` | `/api/categories` | Public | List all categories dynamically from PostgreSQL |
| `GET` | `/api/categories/:id` | Public | Get single category by numeric ID |
| `POST` | `/api/categories` | **Admin Only (JWT)** | Create new category in PostgreSQL |
| `PUT` | `/api/categories/:id` | **Admin Only (JWT)** | Update existing category |
| `DELETE`| `/api/categories/:id` | **Admin Only (JWT)** | Delete category from PostgreSQL |
| `POST` | `/api/categories/upload-image` | **Admin Only (JWT)** | Upload category image (JPG, PNG, WebP) |
| `DELETE`| `/api/categories/upload-image` | **Admin Only (JWT)** | Remove uploaded category image |
| `GET` | `/api/products` | Public | Paginated product list with search, filter, sort |
| `GET` | `/api/products/:id` | Public | Get single product by numeric ID |
| `POST` | `/api/products` | **Admin Only (JWT)** | Create new product in PostgreSQL |
| `PUT` | `/api/products/:id` | **Admin Only (JWT)** | Update existing product details, price, or stock |
| `DELETE`| `/api/products/:id` | **Admin Only (JWT)** | Delete product from PostgreSQL |
| `POST` | `/api/products/upload-image` | **Admin Only (JWT)** | Upload single product image |
| `POST` | `/api/products/upload-images`| **Admin Only (JWT)** | Upload up to 5 product images (no fixed file size limit) |
| `DELETE`| `/api/products/upload-image` | **Admin Only (JWT)** | Remove uploaded product image |
| `POST` | `/api/auth/demo-token` | Public | Generate Customer or Admin demo JWT token |
| `POST` | `/api/auth/admin-token`| Public | Generate Administrator demo JWT token |
| `GET` | `/api/auth/me` | JWT | Get current authenticated user profile |
| `GET` | `/api/cart` | JWT | View user shopping cart & calculated totals |
| `POST` | `/api/cart` | JWT | Add item to cart or increment quantity |
| `PUT` | `/api/cart/:id` | JWT | Update item quantity or size |
| `DELETE`| `/api/cart/:id` | JWT | Remove item from cart |
| `GET` | `/api/wishlist` | JWT | View PostgreSQL-backed saved items |
| `POST` | `/api/wishlist` | JWT | Add product to wishlist |
| `DELETE`| `/api/wishlist/:id`| JWT | Remove product from wishlist |
| `POST` | `/api/orders` | JWT | Convert cart to confirmed order (Transaction) |
| `GET` | `/api/orders` | JWT | View user order history with item lines |

---

## 🛡️ Administrator Panel & Authentication

1. **Accessing Admin Panel:**
   * Navigate to `http://localhost:5173/admin` in the browser.
   * If not logged in, the application provides demo authentication via `/api/auth/admin-token` for seamless evaluation and administration without requiring external OAuth setup.
2. **Product Image Management:**
   * Up to **5 images** per product are supported.
   * Uploads accept JPG, JPEG, PNG, and WebP images.
   * No arbitrary fixed file size limits (5 MB / 20 MB restrictions removed; validated against actual image file headers and MIME types).
   * Previews, re-ordering, individual removal, and replacement are fully supported.
3. **Category Management:**
   * Categories are dynamically loaded from PostgreSQL.
   * Image uploads can be performed directly from the computer file-picker (no manual URL typing needed).
   * Category images are optional. Clean, modern placeholders are rendered when no image is assigned.

---

## 🔧 Troubleshooting Guide

### 1. PostgreSQL Connection Refused (`ECONNREFUSED` / Port 5432)
* **Cause:** PostgreSQL service is stopped or running on a non-standard port.
* **Fix:** Start PostgreSQL via Windows Services or pgAdmin 4. Ensure port `5432` is open and matches `DB_PORT` in `backend/.env`.

### 2. Password Authentication Failed for User `postgres`
* **Cause:** The password in `backend/.env` does not match your local PostgreSQL server password.
* **Fix:** Update `DB_PASSWORD` in `backend/.env` with your actual PostgreSQL superuser password.

### 3. Database `gogreen_db` Does Not Exist
* **Cause:** The database was not created prior to running the backend.
* **Fix:** Connect via `psql -U postgres` or pgAdmin 4 and run:
  ```sql
  CREATE DATABASE gogreen_db;
  ```
  Then run `database/schema.sql` and `database/seed.sql` or run `npm run seed` inside `backend/`.

### 4. Upload Directory Permissions or Missing Images
* **Cause:** Upload folders missing on a fresh clone.
* **Fix:** The backend automatically ensures `backend/uploads/products` and `backend/uploads/categories` exist on startup. Static files are served from `/uploads/` via Express.

### 5. Port Conflicts (Port 5000 or 5173 in use)
* **Backend:** If port 5000 is occupied, set `PORT=5001` in `backend/.env` and update `VITE_API_BASE_URL=http://localhost:5001` in `frontend/.env`.
* **Frontend:** Vite will automatically suggest the next available port (e.g., 5174) if 5173 is occupied.

### 6. Verifying Project Health
* **Backend Tests:** Run `npm test` inside `backend/` to run all 112 automated test suites (verifies database queries, JWT auth, admin endpoints, and upload handlers).
* **Frontend Quality:** Run `npm run lint` and `npm run build` inside `frontend/` to confirm error-free compilation and clean production asset bundling.

