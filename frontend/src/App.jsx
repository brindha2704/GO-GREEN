import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { CartProvider } from './context/CartContext';
import { WishlistProvider } from './context/WishlistContext';

// Common Components
import Navbar from './components/common/Navbar';
import Footer from './components/common/Footer';

// Customer Pages
import Home from './pages/customer/Home';
import Shop from './pages/customer/Shop';
import ProductDetails from './pages/customer/ProductDetails';
import Cart from './pages/customer/Cart';
import Account from './pages/customer/Account';
import Orders from './pages/customer/Orders';
import Wishlist from './pages/customer/Wishlist';

// Admin Pages
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminProducts from './pages/admin/AdminProducts';
import AdminCategories from './pages/admin/AdminCategories';
import AdminOrders from './pages/admin/AdminOrders';

function App() {
  return (
    <BrowserRouter>
      <CartProvider>
        <WishlistProvider>
          <div className="d-flex flex-column min-vh-100">
            <Navbar />
            <main className="flex-grow-1">
              <Routes>
                {/* Home Page */}
                <Route path="/" element={<Home />} />

                {/* Shop Catalog Page */}
                <Route path="/shop" element={<Shop />} />

                {/* Dynamic Product Details */}
                <Route path="/product/:id" element={<ProductDetails />} />

                {/* Shopping Cart */}
                <Route path="/cart" element={<Cart />} />

                {/* Wishlist Routes */}
                <Route path="/wishlist" element={<Wishlist />} />
                <Route path="/shop/account/wishlist" element={<Wishlist />} />

                {/* Orders Routes */}
                <Route path="/orders" element={<Orders />} />
                <Route path="/shop/account/orders" element={<Orders />} />

                {/* Customer Account View */}
                <Route path="/account" element={<Account />} />
                <Route path="/shop/account" element={<Account />} />

                {/* Admin Management Routes */}
                <Route path="/admin" element={<AdminDashboard />} />
                <Route path="/admin/dashboard" element={<AdminDashboard />} />
                <Route path="/admin/products" element={<AdminProducts />} />
                <Route path="/admin/categories" element={<AdminCategories />} />
                <Route path="/admin/orders" element={<AdminOrders />} />

                {/* Backward-Compatible Category & Product Routes */}
                <Route path="/shop/coir-mat" element={<Navigate to="/shop?category=coir-mats" replace />} />
                <Route path="/shop/coir-mats" element={<Navigate to="/shop?category=coir-mats" replace />} />
                <Route path="/shop/coir-pots" element={<Navigate to="/shop?category=coir-pots" replace />} />
                <Route path="/shop/coir-roll" element={<Navigate to="/shop?category=coir-rolls" replace />} />
                <Route path="/shop/coir-rolls" element={<Navigate to="/shop?category=coir-rolls" replace />} />
                <Route path="/shop/coir-linear" element={<Navigate to="/shop?category=coir-linear-products" replace />} />
                <Route path="/shop/coir-linear-products" element={<Navigate to="/shop?category=coir-linear-products" replace />} />

                <Route path="/shop/coir-mat/product" element={<Navigate to="/shop" replace />} />
                <Route path="/shop/coir-pots/:id" element={<ProductDetails />} />
                <Route path="/shop/coir-roll/:id" element={<ProductDetails />} />
                <Route path="/shop/coir-linear/:id" element={<ProductDetails />} />

                {/* Fallback Route */}
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </main>
            <Footer />
          </div>
        </WishlistProvider>
      </CartProvider>
    </BrowserRouter>
  );
}

export default App;
