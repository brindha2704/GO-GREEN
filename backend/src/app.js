const express = require('express');
const cors = require('cors');

const path = require('path');
const fs = require('fs');

const categoriesRouter = require('./routes/categoryRoutes');
const productsRouter = require('./routes/productRoutes');
const cartRouter = require('./routes/cartRoutes');
const authRouter = require('./routes/authRoutes');
const wishlistRouter = require('./routes/wishlistRoutes');
const ordersRouter = require('./routes/orderRoutes');
const adminRouter = require('./routes/adminRoutes');

const app = express();

// Ensure upload directory exists
const uploadsDir = path.resolve(__dirname, '../uploads');
const productsUploadDir = path.join(uploadsDir, 'products');
if (!fs.existsSync(productsUploadDir)) {
  fs.mkdirSync(productsUploadDir, { recursive: true });
}
const categoriesUploadDir = path.join(uploadsDir, 'categories');
if (!fs.existsSync(categoriesUploadDir)) {
  fs.mkdirSync(categoriesUploadDir, { recursive: true });
}

// Standard Middlewares
app.use(cors());
app.use(express.json());

// Serve uploaded static assets
app.use('/uploads', express.static(uploadsDir));

// Health Check Endpoint
app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    message: 'GO-GREEN API is running',
    timestamp: new Date().toISOString(),
  });
});

// Mount Modular Routes
app.use('/api/categories', categoriesRouter);
app.use('/api/products', productsRouter);
app.use('/api/cart', cartRouter);
app.use('/api/auth', authRouter);
app.use('/api/wishlist', wishlistRouter);
app.use('/api/orders', ordersRouter);
app.use('/api/admin', adminRouter);

// 404 Route Handler for undefined API routes
app.use('/api/*', (req, res) => {
  res.status(404).json({
    success: false,
    error: `Endpoint '${req.originalUrl}' not found.`,
  });
});

// Centralized Error Handling Middleware
app.use((err, req, res, next) => {
  console.error('Server Error:', err.message);
  const status = err.status || 500;
  res.status(status).json({
    success: false,
    error: status === 500 ? 'Internal Server Error. Please try again later.' : err.message,
  });
});

module.exports = app;
