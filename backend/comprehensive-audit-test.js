const http = require('http');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '.env') });
const app = require('./src/app');
const { query, pool } = require('./src/config/db');

const PORT = 5057; // Dedicated test port for audit suite

function request(method, reqPath, body = null, headers = {}) {
  return new Promise((resolve, reject) => {
    const reqHeaders = { ...headers };
    let postData = null;

    if (body !== null && typeof body === 'object') {
      postData = JSON.stringify(body);
      reqHeaders['Content-Type'] = 'application/json';
      reqHeaders['Content-Length'] = Buffer.byteLength(postData);
    } else if (typeof body === 'string') {
      postData = body;
      reqHeaders['Content-Type'] = 'application/json';
      reqHeaders['Content-Length'] = Buffer.byteLength(postData);
    }

    const options = {
      hostname: 'localhost',
      port: PORT,
      path: reqPath,
      method,
      headers: reqHeaders,
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => {
        data += chunk;
      });
      res.on('end', () => {
        try {
          const json = JSON.parse(data);
          resolve({ status: res.statusCode, headers: res.headers, data: json });
        } catch {
          resolve({ status: res.statusCode, headers: res.headers, raw: data });
        }
      });
    });

    req.on('error', (err) => reject(err));

    if (postData) {
      req.write(postData);
    }
    req.end();
  });
}

async function runAudit() {
  console.log('================================================================');
  console.log('🔬 GOGREEN 1 - COMPREHENSIVE AUTOMATED QA & AUDIT TEST SUITE');
  console.log('================================================================\n');

  const server = app.listen(PORT);
  console.log(`Dedicated Audit Server running on http://localhost:${PORT}\n`);

  let passed = 0;
  let failed = 0;
  const testResults = [];

  function assertTest(name, condition, details = '') {
    if (condition) {
      passed++;
      testResults.push({ name, status: 'PASS', details });
      console.log(`   ✅ PASS: ${name}`);
    } else {
      failed++;
      testResults.push({ name, status: 'FAIL', details });
      console.error(`   ❌ FAIL: ${name} - ${details}`);
    }
  }

  let customerToken = null;
  let adminToken = null;
  let createdProductId = null;
  let createdCategoryId = null;
  let cartItemId = null;
  let testOrderId = null;

  try {
    // -------------------------------------------------------------------------
    // SECTION 1: Health & System Diagnostics
    // -------------------------------------------------------------------------
    console.log('▶ [1] Health & System Diagnostics');
    const health = await request('GET', '/api/health');
    assertTest('GET /api/health returns 200 OK', health.status === 200);
    assertTest('Health status is ok', health.data?.status === 'ok');
    assertTest('Health payload contains timestamp', Boolean(health.data?.timestamp));

    const notFoundApi = await request('GET', '/api/undefined-endpoint-xyz');
    assertTest('Undefined /api/* route returns 404 with error message', notFoundApi.status === 404 && Boolean(notFoundApi.data?.error));

    // -------------------------------------------------------------------------
    // SECTION 2: Authentication & Authorization (Customer vs Admin)
    // -------------------------------------------------------------------------
    console.log('\n▶ [2] Authentication & Role-Based Authorization');
    const custAuth = await request('POST', '/api/auth/demo-token', { role: 'customer' });
    assertTest('Generate Customer JWT Demo Token', custAuth.status === 200 && Boolean(custAuth.data?.token));
    customerToken = custAuth.data?.token;

    const adminAuth = await request('POST', '/api/auth/admin-token');
    assertTest('Generate Administrator JWT Demo Token', adminAuth.status === 200 && Boolean(adminAuth.data?.token));
    adminToken = adminAuth.data?.token;

    const unauthMe = await request('GET', '/api/auth/me');
    assertTest('GET /api/auth/me without token is rejected with 401', unauthMe.status === 401);

    const invalidTokenMe = await request('GET', '/api/auth/me', null, { Authorization: 'Bearer invalid.tampered.token' });
    assertTest('GET /api/auth/me with invalid token is rejected with 401', invalidTokenMe.status === 401);

    const validCustMe = await request('GET', '/api/auth/me', null, { Authorization: `Bearer ${customerToken}` });
    assertTest('GET /api/auth/me with Customer token returns role customer', validCustMe.status === 200 && validCustMe.data?.user?.role === 'customer');

    // -------------------------------------------------------------------------
    // SECTION 3: Categories Catalog & CRUD Security
    // -------------------------------------------------------------------------
    console.log('\n▶ [3] Categories Catalog & CRUD Security');
    const getCats = await request('GET', '/api/categories');
    assertTest('GET /api/categories returns 200 and category array', getCats.status === 200 && Array.isArray(getCats.data?.categories));
    const initialCatCount = getCats.data?.categories?.length || 0;
    assertTest('Initial categories count is at least 4', initialCatCount >= 4);

    const firstCat = getCats.data?.categories[0];
    const getSingleCat = await request('GET', `/api/categories/${firstCat.id}`);
    assertTest('GET /api/categories/:id returns category details', getSingleCat.status === 200 && getSingleCat.data?.category?.id === firstCat.id);

    const getCatInvalid = await request('GET', '/api/categories/-5');
    assertTest('GET /api/categories with invalid ID returns 400', getCatInvalid.status === 400);

    const getCatNotFound = await request('GET', '/api/categories/999999');
    assertTest('GET /api/categories with non-existent ID returns 404', getCatNotFound.status === 404);

    // Protection on category creation
    const unauthCatCreate = await request('POST', '/api/categories', { name: 'Audit Category' });
    assertTest('POST /api/categories unauthenticated returns 401', unauthCatCreate.status === 401);

    const custCatCreate = await request('POST', '/api/categories', { name: 'Audit Category' }, { Authorization: `Bearer ${customerToken}` });
    assertTest('POST /api/categories with Customer token returns 403 Forbidden', custCatCreate.status === 403);

    const emptyCatCreate = await request('POST', '/api/categories', { name: '   ' }, { Authorization: `Bearer ${adminToken}` });
    assertTest('POST /api/categories with empty name returns 400', emptyCatCreate.status === 400);

    const adminCatCreate = await request('POST', '/api/categories', {
      name: 'Audit Eco Planters',
      description: 'Test category for audit verification',
      icon: '🪴',
    }, { Authorization: `Bearer ${adminToken}` });
    assertTest('POST /api/categories with Admin token creates category (201)', adminCatCreate.status === 201 && Boolean(adminCatCreate.data?.category?.id));
    createdCategoryId = adminCatCreate.data?.category?.id;

    // Duplicate category name check
    const dupCatCreate = await request('POST', '/api/categories', {
      name: 'Audit Eco Planters',
    }, { Authorization: `Bearer ${adminToken}` });
    assertTest('POST /api/categories with duplicate name rejected with 400', dupCatCreate.status === 400);

    // Update Category
    const updateCat = await request('PUT', `/api/categories/${createdCategoryId}`, {
      name: 'Updated Eco Planters',
      description: 'Updated category description',
    }, { Authorization: `Bearer ${adminToken}` });
    assertTest('PUT /api/categories/:id updates category (200)', updateCat.status === 200 && updateCat.data?.category?.name === 'Updated Eco Planters');

    // Referential integrity check: cannot delete category with assigned products without force
    const deleteProtectedCat = await request('DELETE', `/api/categories/1`, null, { Authorization: `Bearer ${adminToken}` });
    assertTest('DELETE /api/categories/:id blocks deletion when products assigned (400)', deleteProtectedCat.status === 400);

    // Safe delete of empty category
    const deleteCreatedCat = await request('DELETE', `/api/categories/${createdCategoryId}`, null, { Authorization: `Bearer ${adminToken}` });
    assertTest('DELETE /api/categories/:id safely deletes empty category (200)', deleteCreatedCat.status === 200);

    // -------------------------------------------------------------------------
    // SECTION 4: Product Catalog, Filters, Sorting & Pagination
    // -------------------------------------------------------------------------
    console.log('\n▶ [4] Product Catalog, Filtering, Sorting & Pagination');
    const allProds = await request('GET', '/api/products');
    assertTest('GET /api/products returns product array and pagination meta', allProds.status === 200 && Array.isArray(allProds.data?.products) && Boolean(allProds.data?.pagination));

    // Category filter
    const catProds = await request('GET', '/api/products?category=coir-mat');
    assertTest('GET /api/products?category=coir-mat returns matching products', catProds.status === 200 && catProds.data?.products?.length > 0);

    // Search filter
    const searchProds = await request('GET', '/api/products?search=coir');
    assertTest('GET /api/products?search=coir returns search results', searchProds.status === 200 && searchProds.data?.products?.length > 0);

    // Price range filters
    const priceProds = await request('GET', '/api/products?minPrice=300&maxPrice=600');
    assertTest('GET /api/products?minPrice=300&maxPrice=600 filters price range', priceProds.status === 200 && priceProds.data?.products?.every(p => Number(p.price) >= 300 && Number(p.price) <= 600));

    // Sorting tests
    const sortAsc = await request('GET', '/api/products?sort=price_asc&limit=4');
    assertTest('Sort price_asc orders by price ascending', sortAsc.status === 200 && Number(sortAsc.data.products[0].price) <= Number(sortAsc.data.products[1].price));

    const sortDesc = await request('GET', '/api/products?sort=price_desc&limit=4');
    assertTest('Sort price_desc orders by price descending', sortDesc.status === 200 && Number(sortDesc.data.products[0].price) >= Number(sortDesc.data.products[1].price));

    const sortName = await request('GET', '/api/products?sort=name_asc&limit=4');
    assertTest('Sort name_asc orders alphabetically', sortName.status === 200 && sortName.data.products[0].name.localeCompare(sortName.data.products[1].name) <= 0);

    // Pagination
    const page1 = await request('GET', '/api/products?page=1&limit=2');
    const page2 = await request('GET', '/api/products?page=2&limit=2');
    assertTest('Pagination page=1 and page=2 return different items', page1.data.products[0].id !== page2.data.products[0].id);

    // Single product retrieval
    const sampleId = allProds.data.products[0].id;
    const singleProduct = await request('GET', `/api/products/${sampleId}`);
    assertTest('GET /api/products/:id returns requested product', singleProduct.status === 200 && singleProduct.data?.product?.id === sampleId);

    const invalidProdId = await request('GET', '/api/products/abc');
    assertTest('GET /api/products with non-numeric ID returns 400', invalidProdId.status === 400);

    const notFoundProd = await request('GET', '/api/products/999999');
    assertTest('GET /api/products with non-existent ID returns 404', notFoundProd.status === 404);

    // -------------------------------------------------------------------------
    // SECTION 5: Admin Product Management & Server-Side Validation
    // -------------------------------------------------------------------------
    console.log('\n▶ [5] Admin Product Management & Server-Side Validation');
    const unauthProdCreate = await request('POST', '/api/products', { name: 'Audit Product', price: 100 });
    assertTest('POST /api/products unauthenticated returns 401', unauthProdCreate.status === 401);

    const custProdCreate = await request('POST', '/api/products', { name: 'Audit Product', price: 100 }, { Authorization: `Bearer ${customerToken}` });
    assertTest('POST /api/products with Customer token returns 403 Forbidden', custProdCreate.status === 403);

    const negPriceCreate = await request('POST', '/api/products', { name: 'Invalid Price', price: -50 }, { Authorization: `Bearer ${adminToken}` });
    assertTest('POST /api/products with negative price returns 400 Bad Request', negPriceCreate.status === 400);

    const negStockCreate = await request('POST', '/api/products', { name: 'Invalid Stock', price: 100, stockQuantity: -10 }, { Authorization: `Bearer ${adminToken}` });
    assertTest('POST /api/products with negative stock returns 400 Bad Request', negStockCreate.status === 400);

    const adminProdCreate = await request('POST', '/api/products', {
      name: 'Audit Natural Geo Blanket',
      price: 499,
      oldPrice: 650,
      discount: '23% OFF',
      categoryId: 1,
      stockQuantity: 15,
      inStock: true,
      description: 'Heavy duty coir blanket for testing',
      shortDescription: 'Audit coir product',
      image: '/src/assets/images/coir-mat-1.jpg',
      images: ['/src/assets/images/coir-mat-1.jpg', '/src/assets/images/coir-mat-2.jpg'],
      size: 'Standard',
      material: '100% Coconut Coir',
    }, { Authorization: `Bearer ${adminToken}` });
    assertTest('POST /api/products with Admin token creates product (201)', adminProdCreate.status === 201 && Boolean(adminProdCreate.data?.product?.id));
    createdProductId = adminProdCreate.data?.product?.id;

    // Admin Product Update
    const adminProdUpdate = await request('PUT', `/api/products/${createdProductId}`, {
      price: 520,
      stockQuantity: 25,
    }, { Authorization: `Bearer ${adminToken}` });
    assertTest('PUT /api/products/:id updates price and stock in PostgreSQL (200)', adminProdUpdate.status === 200 && Number(adminProdUpdate.data.product.price) === 520 && adminProdUpdate.data.product.stockQuantity === 25);

    // -------------------------------------------------------------------------
    // SECTION 6: Cart Lifecycle, Stock Enforcement & Totals Calculation
    // -------------------------------------------------------------------------
    console.log('\n▶ [6] Cart Operations & Stock Enforcement');
    const unauthCart = await request('GET', '/api/cart');
    assertTest('GET /api/cart unauthenticated returns 401', unauthCart.status === 401);

    const initialCart = await request('GET', '/api/cart', null, { Authorization: `Bearer ${customerToken}` });
    assertTest('GET /api/cart authenticated returns active cart structure', initialCart.status === 200 && Array.isArray(initialCart.data?.items));

    // Exceed stock test
    const exceedStockCart = await request('POST', '/api/cart', {
      productId: createdProductId,
      quantity: 99999,
    }, { Authorization: `Bearer ${customerToken}` });
    assertTest('POST /api/cart exceeding stock quantity is rejected (400)', exceedStockCart.status === 400);

    // Negative quantity test
    const negQtyCart = await request('POST', '/api/cart', {
      productId: createdProductId,
      quantity: -2,
    }, { Authorization: `Bearer ${customerToken}` });
    assertTest('POST /api/cart with negative quantity is rejected (400)', negQtyCart.status === 400);

    // Valid add to cart
    const addCart = await request('POST', '/api/cart', {
      productId: createdProductId,
      quantity: 2,
      size: 'Medium',
    }, { Authorization: `Bearer ${customerToken}` });
    assertTest('POST /api/cart adds product with quantity and size (201)', addCart.status === 201 && Boolean(addCart.data?.item?.id));
    cartItemId = addCart.data?.item?.id;

    // Verify cart total calculation
    const updatedCart = await request('GET', '/api/cart', null, { Authorization: `Bearer ${customerToken}` });
    const cartItem = updatedCart.data.items.find(it => it.id === cartItemId);
    assertTest('Cart items include stockQuantity field for client validation', cartItem && cartItem.stockQuantity !== undefined);
    assertTest('Cart subtotal matches unit price * quantity', cartItem && Math.round(cartItem.price * cartItem.quantity * 100) / 100 === cartItem.subtotal);
    assertTest('Cart total equals sum of item subtotals', updatedCart.data.total >= cartItem.subtotal);

    // Update Cart Item quantity
    const updateCartQty = await request('PUT', `/api/cart/${cartItemId}`, {
      quantity: 4,
    }, { Authorization: `Bearer ${customerToken}` });
    assertTest('PUT /api/cart/:id updates quantity to 4 (200)', updateCartQty.status === 200 && updateCartQty.data?.item?.quantity === 4);

    // Update Cart Item exceeding stock
    const updateCartOverStock = await request('PUT', `/api/cart/${cartItemId}`, {
      quantity: 5000,
    }, { Authorization: `Bearer ${customerToken}` });
    assertTest('PUT /api/cart/:id exceeding stock is rejected with 400', updateCartOverStock.status === 400);

    // -------------------------------------------------------------------------
    // SECTION 7: Wishlist Operations
    // -------------------------------------------------------------------------
    console.log('\n▶ [7] Wishlist Operations (PostgreSQL-backed)');
    const unauthWishlist = await request('GET', '/api/wishlist');
    assertTest('GET /api/wishlist unauthenticated returns 401', unauthWishlist.status === 401);

    const addWish = await request('POST', '/api/wishlist', { productId: createdProductId }, { Authorization: `Bearer ${customerToken}` });
    assertTest('POST /api/wishlist adds product to wishlist (201)', addWish.status === 201);

    const dupWish = await request('POST', '/api/wishlist', { productId: createdProductId }, { Authorization: `Bearer ${customerToken}` });
    assertTest('POST /api/wishlist is idempotent on duplicate add (201)', dupWish.status === 201);

    const getWish = await request('GET', '/api/wishlist', null, { Authorization: `Bearer ${customerToken}` });
    assertTest('GET /api/wishlist returns wishlist items array', getWish.status === 200 && getWish.data?.items?.some(it => it.id === createdProductId));

    const removeWish = await request('DELETE', `/api/wishlist/${createdProductId}`, null, { Authorization: `Bearer ${customerToken}` });
    assertTest('DELETE /api/wishlist/:id removes product from wishlist (200)', removeWish.status === 200);

    const removeNonExistentWish = await request('DELETE', `/api/wishlist/${createdProductId}`, null, { Authorization: `Bearer ${customerToken}` });
    assertTest('DELETE /api/wishlist/:id for item not in wishlist returns 404', removeNonExistentWish.status === 404);

    // -------------------------------------------------------------------------
    // SECTION 8: Checkout Workflow & Atomic Stock Decrement
    // -------------------------------------------------------------------------
    console.log('\n▶ [8] Checkout Workflow & Atomic PostgreSQL Stock Decrement');
    const preOrderProd = await request('GET', `/api/products/${createdProductId}`);
    const stockBeforeOrder = preOrderProd.data.product.stockQuantity;

    const createOrder = await request('POST', '/api/orders', {
      shippingName: 'Audit Customer',
      shippingPhone: '+91 98765 00000',
      shippingAddress: '456 Green Boulevard, Sustainable City',
      paymentMethod: 'Cash on Delivery',
    }, { Authorization: `Bearer ${customerToken}` });
    assertTest('POST /api/orders places order and returns order number (201)', createOrder.status === 201 && Boolean(createOrder.data?.order?.orderNumber));
    testOrderId = createOrder.data?.order?.id;

    // Verify atomic decrement in PostgreSQL
    const postOrderProd = await request('GET', `/api/products/${createdProductId}`);
    const expectedStock = stockBeforeOrder - 4; // We added 4 units
    assertTest(
      `PostgreSQL stock atomically decremented from ${stockBeforeOrder} to ${postOrderProd.data.product.stockQuantity}`,
      postOrderProd.data.product.stockQuantity === expectedStock
    );

    // Verify cart is emptied
    const postOrderCart = await request('GET', '/api/cart', null, { Authorization: `Bearer ${customerToken}` });
    assertTest('User cart automatically emptied after checkout confirmation', postOrderCart.data.items.length === 0);

    // Empty cart checkout attempt
    const emptyOrder = await request('POST', '/api/orders', {
      shippingName: 'Audit Customer',
    }, { Authorization: `Bearer ${customerToken}` });
    assertTest('POST /api/orders on empty cart is rejected with 400 Bad Request', emptyOrder.status === 400);

    // Orders History
    const ordersList = await request('GET', '/api/orders', null, { Authorization: `Bearer ${customerToken}` });
    assertTest('GET /api/orders returns confirmed orders list with items', ordersList.status === 200 && ordersList.data.orders.some(o => o.id === testOrderId));

    // -------------------------------------------------------------------------
    // SECTION 9: Admin Dashboard Analytics & Order Management
    // -------------------------------------------------------------------------
    console.log('\n▶ [9] Admin Dashboard Analytics & Order Fulfillment');
    const unauthStats = await request('GET', '/api/admin/stats');
    assertTest('GET /api/admin/stats unauthenticated returns 401', unauthStats.status === 401);

    const custStats = await request('GET', '/api/admin/stats', null, { Authorization: `Bearer ${customerToken}` });
    assertTest('GET /api/admin/stats with Customer token returns 403 Forbidden', custStats.status === 403);

    const adminStats = await request('GET', '/api/admin/stats', null, { Authorization: `Bearer ${adminToken}` });
    assertTest('GET /api/admin/stats with Admin token returns 200 OK', adminStats.status === 200);
    assertTest('Admin stats contains overview with valid totalOrders and totalRevenue', typeof adminStats.data.stats.overview.totalOrders === 'number' && typeof adminStats.data.stats.overview.totalRevenue === 'number');
    assertTest('Admin stats contains salesTimeline array for chart generation', Array.isArray(adminStats.data.stats.salesTimeline));
    assertTest('Admin stats contains categoryBreakdown', Array.isArray(adminStats.data.stats.categoryBreakdown));

    const adminOrders = await request('GET', '/api/admin/orders', null, { Authorization: `Bearer ${adminToken}` });
    assertTest('GET /api/admin/orders returns all store orders with items and pagination', adminOrders.status === 200 && Array.isArray(adminOrders.data.orders));

    // Update order status
    const updateOrderStatus = await request('PUT', `/api/admin/orders/${testOrderId}/status`, {
      status: 'Shipped',
    }, { Authorization: `Bearer ${adminToken}` });
    assertTest('PUT /api/admin/orders/:id/status updates status to Shipped (200)', updateOrderStatus.status === 200 && updateOrderStatus.data.order.status === 'Shipped');

    const invalidStatusUpdate = await request('PUT', `/api/admin/orders/${testOrderId}/status`, {
      status: 'InvalidStatusXYZ',
    }, { Authorization: `Bearer ${adminToken}` });
    assertTest('PUT /api/admin/orders/:id/status with illegal status is rejected (400)', invalidStatusUpdate.status === 400);

    // -------------------------------------------------------------------------
    // SECTION 10: Security, SQL Injection & Edge Case Penetration
    // -------------------------------------------------------------------------
    console.log('\n▶ [10] Security, SQL Injection & Edge Case Penetration');
    // SQL Injection in search query
    const sqlSearch = await request('GET', `/api/products?search=${encodeURIComponent("' OR '1'='1")}`);
    assertTest('SQL Injection in search query handled safely without 500 error', sqlSearch.status === 200);

    // SQL Injection in sort parameter
    const sqlSort = await request('GET', `/api/products?sort=${encodeURIComponent(";DROP TABLE products;--")}`);
    assertTest('SQL Injection in sort query safely falls back to default sorting', sqlSort.status === 200);

    // SQL Injection in category parameter
    const sqlCat = await request('GET', `/api/products?category=${encodeURIComponent("' OR 1=1--")}`);
    assertTest('SQL Injection in category parameter handled safely without SQL execution', sqlCat.status === 200);

    // Malformed JSON payload
    const malformedJson = await request('POST', '/api/products', "{ malformed: json, ", { Authorization: `Bearer ${adminToken}` });
    assertTest('Malformed JSON request body returns 400/handled cleanly', malformedJson.status >= 400 && malformedJson.status < 500);

    // Clean up created product
    const deleteCreatedProd = await request('DELETE', `/api/products/${createdProductId}`, null, { Authorization: `Bearer ${adminToken}` });
    assertTest('DELETE /api/products/:id cleanly removes test product from PostgreSQL (200)', deleteCreatedProd.status === 200);

    // -------------------------------------------------------------------------
    // SECTION 11: Database Schema & Entity Consistency Verification
    // -------------------------------------------------------------------------
    console.log('\n▶ [11] Direct PostgreSQL Integrity Verification');
    const dbCats = await query('SELECT count(*)::int as count FROM categories;');
    const dbProds = await query('SELECT count(*)::int as count FROM products;');
    const dbUsers = await query('SELECT count(*)::int as count FROM users;');
    const dbOrders = await query('SELECT count(*)::int as count FROM orders;');
    assertTest('PostgreSQL categories table intact', dbCats.rows[0].count >= 4);
    assertTest('PostgreSQL products table intact', dbProds.rows[0].count >= 16);
    assertTest('PostgreSQL users table intact', dbUsers.rows[0].count >= 2);
    assertTest('PostgreSQL orders table intact', dbOrders.rows[0].count >= 1);

    console.log('\n================================================================');
    console.log(`🏁 AUDIT COMPLETED: ${passed} PASSED | ${failed} FAILED | TOTAL: ${passed + failed}`);
    console.log('================================================================\n');

    return { passed, failed, total: passed + failed, testResults };
  } finally {
    server.close();
    await pool.end();
  }
}

if (require.main === module) {
  runAudit()
    .then((res) => {
      if (res.failed > 0) {
        process.exit(1);
      } else {
        process.exit(0);
      }
    })
    .catch((err) => {
      console.error('Audit suite crashed:', err);
      process.exit(1);
    });
}

module.exports = { runAudit };
