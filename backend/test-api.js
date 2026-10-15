const http = require('http');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '.env') });
const app = require('./src/app');
const { query, pool } = require('./src/config/db');

const PORT = 5056; // Dedicated test port to avoid conflict

function request(method, reqPath, body = null, headers = {}) {
  return new Promise((resolve, reject) => {
    const reqHeaders = { ...headers };
    let postData = null;

    if (body) {
      postData = JSON.stringify(body);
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

function uploadMultipart(reqPath, fileBuffer, fileName, mimeType, headers = {}) {
  return new Promise((resolve, reject) => {
    const boundary = '----WebKitFormBoundary' + Math.random().toString(36).substring(2);
    const crlf = '\r\n';

    let headerPart = `--${boundary}${crlf}`;
    headerPart += `Content-Disposition: form-data; name="image"; filename="${fileName}"${crlf}`;
    headerPart += `Content-Type: ${mimeType}${crlf}${crlf}`;

    const footerPart = `${crlf}--${boundary}--${crlf}`;

    const bodyBuffer = Buffer.concat([
      Buffer.from(headerPart, 'utf-8'),
      fileBuffer,
      Buffer.from(footerPart, 'utf-8'),
    ]);

    const reqHeaders = {
      ...headers,
      'Content-Type': `multipart/form-data; boundary=${boundary}`,
      'Content-Length': bodyBuffer.length,
    };

    const options = {
      hostname: 'localhost',
      port: PORT,
      path: reqPath,
      method: 'POST',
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
    req.write(bodyBuffer);
    req.end();
  });
}

function uploadMultipleFilesMultipart(reqPath, files, headers = {}) {
  return new Promise((resolve, reject) => {
    const boundary = '----WebKitFormBoundary' + Math.random().toString(36).substring(2);
    const crlf = '\r\n';

    const parts = [];
    for (const f of files) {
      let headerPart = `--${boundary}${crlf}`;
      headerPart += `Content-Disposition: form-data; name="${f.fieldName || 'images'}"; filename="${f.fileName}"${crlf}`;
      headerPart += `Content-Type: ${f.mimeType}${crlf}${crlf}`;
      parts.push(Buffer.from(headerPart, 'utf-8'));
      parts.push(f.fileBuffer);
      parts.push(Buffer.from(crlf, 'utf-8'));
    }
    parts.push(Buffer.from(`--${boundary}--${crlf}`, 'utf-8'));

    const bodyBuffer = Buffer.concat(parts);

    const reqHeaders = {
      ...headers,
      'Content-Type': `multipart/form-data; boundary=${boundary}`,
      'Content-Length': bodyBuffer.length,
    };

    const options = {
      hostname: 'localhost',
      port: PORT,
      path: reqPath,
      method: 'POST',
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
    req.write(bodyBuffer);
    req.end();
  });
}

async function runTests() {
  console.log('====================================================');
  console.log('🧪 RUNNING GOGREEN 1 COMPLETE BACKEND API TEST SUITE');
  console.log('====================================================\n');

  const server = app.listen(PORT);
  console.log(`Test server running on port ${PORT}\n`);

  let passed = 0;
  let total = 0;

  function assert(condition, message) {
    total++;
    if (condition) {
      passed++;
      console.log(`   ✅ PASS: ${message}`);
    } else {
      console.error(`   ❌ FAIL: ${message}`);
      throw new Error(`Test assertion failed: ${message}`);
    }
  }

  let customerToken = null;
  let adminToken = null;
  let createdProductId = null;
  let sampleProductId = null;
  let cartItemId = null;

  try {
    // 1. Health check
    console.log('▶ 1. Testing GET /api/health');
    const health = await request('GET', '/api/health');
    assert(health.status === 200, 'Health endpoint status is 200');
    assert(health.data.status === 'ok', 'Health status is ok');

    // 2. Categories
    console.log('\n▶ 2. Testing GET /api/categories');
    const cats = await request('GET', '/api/categories');
    assert(cats.status === 200, 'Categories status is 200');
    assert(Array.isArray(cats.data.categories) && cats.data.categories.length >= 1, 'Returns categories list');
    const sampleCategoryId = cats.data.categories[0].id;

    // 3. Products list & filtering
    console.log('\n▶ 3. Testing GET /api/products');
    const prods = await request('GET', '/api/products');
    assert(prods.status === 200, 'Products status is 200');
    assert(Array.isArray(prods.data.products), 'Products list is returned as array');
    if (prods.data.products.length > 0) {
      sampleProductId = prods.data.products[0].id;
    }

    // 4. JWT Auth: Customer & Admin
    console.log('\n▶ 6. Testing POST /api/auth/demo-token (Customer)');
    const custAuth = await request('POST', '/api/auth/demo-token', { role: 'customer' });
    assert(custAuth.status === 200, 'Customer demo token generated');
    assert(Boolean(custAuth.data.token), 'Valid JWT token string returned');
    customerToken = custAuth.data.token;

    console.log('\n▶ 7. Testing GET /api/auth/me (Customer Profile)');
    const custProfile = await request('GET', '/api/auth/me', null, { Authorization: `Bearer ${customerToken}` });
    assert(custProfile.status === 200, 'Customer profile status is 200');
    assert(custProfile.data.user.role === 'customer', 'User role is customer');

    console.log('\n▶ 8. Testing POST /api/auth/admin-token (Administrator)');
    const adminAuth = await request('POST', '/api/auth/admin-token');
    assert(adminAuth.status === 200, 'Admin demo token generated');
    assert(Boolean(adminAuth.data.token), 'Admin JWT token returned');
    adminToken = adminAuth.data.token;

    // 5. Admin Authorization Protection
    console.log('\n▶ 9. Testing Admin Protection on POST /api/products');
    const unauthCreate = await request('POST', '/api/products', { name: 'Test Product', price: 99 });
    assert(unauthCreate.status === 401, 'Unauthenticated product creation returns 401 Unauthorized');

    const customerCreate = await request('POST', '/api/products', { name: 'Test Product', price: 99 }, { Authorization: `Bearer ${customerToken}` });
    assert(customerCreate.status === 403, 'Customer token on admin route returns 403 Forbidden');

    // Validation checks for price, stock, and name
    console.log('\n▶ 9b. Testing Server-Side Product Validation (Negative values & empty fields)');
    const negativePriceCreate = await request('POST', '/api/products', {
      name: 'Invalid Price Product',
      price: -100,
      stockQuantity: 10,
    }, { Authorization: `Bearer ${adminToken}` });
    assert(negativePriceCreate.status === 400, 'Negative price rejected with 400 Bad Request');

    const negativeStockCreate = await request('POST', '/api/products', {
      name: 'Invalid Stock Product',
      price: 150,
      stockQuantity: -10,
    }, { Authorization: `Bearer ${adminToken}` });
    assert(negativeStockCreate.status === 400, 'Negative stock quantity rejected with 400 Bad Request');

    const emptyNameCreate = await request('POST', '/api/products', {
      name: '   ',
      price: 150,
      stockQuantity: 10,
    }, { Authorization: `Bearer ${adminToken}` });
    assert(emptyNameCreate.status === 400, 'Empty product name rejected with 400 Bad Request');

    const adminCreate = await request('POST', '/api/products', {
      name: 'Eco Reorganized Product',
      price: 299,
      oldPrice: 399,
      discount: '25% OFF',
      categoryId: sampleCategoryId,
      stockQuantity: 25,
      description: 'Reorganized test product for Admin verification',
      shortDescription: 'Eco test product',
      inStock: true,
      image: '/src/assets/images/coir-mat-1.jpg',
    }, { Authorization: `Bearer ${adminToken}` });
    assert(adminCreate.status === 201, 'Admin token on admin route returns 201 Created');
    assert(adminCreate.data.product && adminCreate.data.product.name === 'Eco Reorganized Product', 'Product created in PostgreSQL');
    assert(adminCreate.data.product.stockQuantity === 25, 'Stock quantity initialized in PostgreSQL');
    createdProductId = adminCreate.data.product.id;

    console.log(`   Created test product with ID ${createdProductId}`);

    // 9c. Single Product Retrieval and Search Filtering
    console.log('\n▶ 9c. Testing GET /api/products/:id & Search');
    const singleProd = await request('GET', `/api/products/${createdProductId}`);
    assert(singleProd.status === 200, 'Single product status is 200');
    assert(singleProd.data.product.id === createdProductId, 'Product ID matches requested ID');

    const searchProds = await request('GET', '/api/products?search=Eco');
    assert(searchProds.status === 200, 'Search status is 200');
    assert(searchProds.data.products.length > 0, 'Search matches newly created product');

    // Update Product (Admin)
    console.log('\n▶ 10. Testing Admin PUT /api/products/:id (Price & Stock Update)');
    const adminUpdate = await request('PUT', `/api/products/${createdProductId}`, {
      price: 349,
      stockQuantity: 0,
    }, { Authorization: `Bearer ${adminToken}` });
    assert(adminUpdate.status === 200, 'Admin product update returns 200 OK');
    assert(Number(adminUpdate.data.product.price) === 349, 'Product price updated in PostgreSQL');
    assert(adminUpdate.data.product.stockQuantity === 0, 'Stock quantity updated to 0 in PostgreSQL');
    assert(adminUpdate.data.product.inStock === false, 'Product stock status automatically synced to false in PostgreSQL');

    // Restore stock for cart testing
    await request('PUT', `/api/products/${createdProductId}`, {
      stockQuantity: 20,
      inStock: true,
    }, { Authorization: `Bearer ${adminToken}` });

    // 6. Cart Management (Customer)
    console.log('\n▶ 11. Testing Cart Operations with JWT & Stock Enforcement');
    const overStockCart = await request('POST', '/api/cart', {
      productId: createdProductId,
      quantity: 99999,
    }, { Authorization: `Bearer ${customerToken}` });
    assert(overStockCart.status === 400, 'Exceeding available stock quantity rejected with 400 Bad Request');

    const addToCartRes = await request('POST', '/api/cart', {
      productId: createdProductId,
      quantity: 2,
      size: 'Standard',
    }, { Authorization: `Bearer ${customerToken}` });
    assert(addToCartRes.status === 201, 'Product added to cart');
    cartItemId = addToCartRes.data.item.id;

    const getCartRes = await request('GET', '/api/cart', null, { Authorization: `Bearer ${customerToken}` });
    assert(getCartRes.status === 200, 'Cart fetched successfully');
    assert(getCartRes.data.items.length > 0, 'Cart items present');
    assert(getCartRes.data.total > 0, 'Cart total calculated properly');

    const updateCartRes = await request('PUT', `/api/cart/${cartItemId}`, {
      quantity: 3,
    }, { Authorization: `Bearer ${customerToken}` });
    assert(updateCartRes.status === 200, 'Cart item quantity updated to 3');

    // 7. Wishlist Operations (Customer)
    console.log('\n▶ 12. Testing Wishlist Operations with JWT');
    const wishlistTargetId = sampleProductId || createdProductId;
    const addWishlistRes = await request('POST', '/api/wishlist', { productId: wishlistTargetId }, { Authorization: `Bearer ${customerToken}` });
    assert(addWishlistRes.status === 201, 'Product added to wishlist');

    const getWishlistRes = await request('GET', '/api/wishlist', null, { Authorization: `Bearer ${customerToken}` });
    assert(getWishlistRes.status === 200, 'Wishlist fetched');

    const removeWishlistRes = await request('DELETE', `/api/wishlist/${wishlistTargetId}`, null, { Authorization: `Bearer ${customerToken}` });
    assert(removeWishlistRes.status === 200, 'Product removed from wishlist');

    // 8. Order Checkout & Atomic Stock Decrement
    console.log('\n▶ 13. Testing Order Creation & Atomic Stock Decrement in PostgreSQL');
    const stockBeforeOrder = await request('GET', `/api/products/${createdProductId}`);
    const initialStock = stockBeforeOrder.data.product.stockQuantity;

    const orderRes = await request('POST', '/api/orders', {
      shippingName: 'Demo Customer',
      shippingPhone: '+91 98765 43210',
      shippingAddress: '123 Green Way, Eco City',
      paymentMethod: 'Cash on Delivery',
    }, { Authorization: `Bearer ${customerToken}` });
    assert(orderRes.status === 201, 'Order created successfully');
    assert(Boolean(orderRes.data.order.orderNumber), 'Order number generated');

    const stockAfterOrder = await request('GET', `/api/products/${createdProductId}`);
    assert(
      stockAfterOrder.data.product.stockQuantity === initialStock - 3,
      `Stock atomically decremented from ${initialStock} to ${stockAfterOrder.data.product.stockQuantity} upon checkout`
    );

    const cartAfterOrder = await request('GET', '/api/cart', null, { Authorization: `Bearer ${customerToken}` });
    assert(cartAfterOrder.data.items.length === 0, 'Cart emptied automatically after order confirmation');

    const ordersList = await request('GET', '/api/orders', null, { Authorization: `Bearer ${customerToken}` });
    assert(ordersList.status === 200, 'Orders history fetched');
    assert(ordersList.data.orders.length > 0, 'Confirmed orders listed');

    // 9. Admin Overview Real Telemetry
    console.log('\n▶ 14. Testing Admin Overview Real Telemetry');
    const adminOverview = await request('GET', '/api/admin/stats', null, { Authorization: `Bearer ${adminToken}` });
    assert(adminOverview.status === 200, 'Admin stats returned 200 OK');
    assert(Array.isArray(adminOverview.data.stats.salesTimeline), 'Admin stats contains salesTimeline array from PostgreSQL');
    assert(typeof adminOverview.data.stats.overview.totalOrders === 'number', 'Total orders is a valid number');
    assert(typeof adminOverview.data.stats.overview.totalRevenue === 'number', 'Total revenue is a valid number');

    // 10. Admin Category Management CRUD & Protection
    console.log('\n▶ 15. Testing Admin Category Management CRUD & Referential Protection');
    // Test that deleting a category with assigned products is safely blocked
    const protectedCatDelete = await request('DELETE', `/api/categories/${sampleCategoryId}`, null, { Authorization: `Bearer ${adminToken}` });
    assert(protectedCatDelete.status === 400, 'Deleting category with assigned products blocked with 400 Bad Request');

    const newCat = await request('POST', '/api/categories', {
      name: 'Test Botanical Pots',
      description: 'Handmade terracotta eco pots',
    }, { Authorization: `Bearer ${adminToken}` });
    assert(newCat.status === 201, 'Admin category created');
    const testCatId = newCat.data.category.id;

    const updateCat = await request('PUT', `/api/categories/${testCatId}`, {
      name: 'Updated Botanical Pots',
      description: 'Updated handmade terracotta pots',
    }, { Authorization: `Bearer ${adminToken}` });
    assert(updateCat.status === 200, 'Admin category updated in PostgreSQL');
    assert(updateCat.data.category.name === 'Updated Botanical Pots', 'Category name updated');

    const deleteCat = await request('DELETE', `/api/categories/${testCatId}`, null, { Authorization: `Bearer ${adminToken}` });
    assert(deleteCat.status === 200, 'Admin category deleted safely from PostgreSQL');

    // 11. Admin Clean-up: Delete test product
    console.log('\n▶ 16. Testing Admin DELETE /api/products/:id');
    const deleteRes = await request('DELETE', `/api/products/${createdProductId}`, null, { Authorization: `Bearer ${adminToken}` });
    assert(deleteRes.status === 200, 'Test product deleted successfully from PostgreSQL');

    // 12. Non-existent Product 404 Handling
    console.log('\n▶ 17. Testing Non-Existent Product Error Handling');
    const notFoundProd = await request('GET', '/api/products/999999');
    assert(notFoundProd.status === 404, 'Non-existent product ID returns 404 Not Found');

    // 13. Hero Carousel Data Consistency & Field Integrity Check
    console.log('\n▶ 18. Testing Hero Carousel Data-Matching & Field Integrity Across PostgreSQL');
    const allProdsRes = await request('GET', '/api/products?limit=50');
    assert(allProdsRes.status === 200, 'Fetched all products for Hero Carousel verification');
    assert(Array.isArray(allProdsRes.data.products), 'Hero product pool is an array');

    let allFieldsValid = true;
    for (const prod of allProdsRes.data.products) {
      if (!prod.id || !prod.name || !prod.price || !prod.image || !prod.categoryName) {
        allFieldsValid = false;
        break;
      }
      if (Number(prod.price) <= 0) {
        allFieldsValid = false;
        break;
      }
      if (prod.stockQuantity !== null && prod.stockQuantity !== undefined) {
        if (prod.stockQuantity > 0 && prod.inStock !== true) {
          allFieldsValid = false;
          break;
        }
      }
    }
    assert(allFieldsValid, 'Every hero carousel product has cohesive ID, name, price > 0, image, and category');

    // 14. Database direct check
    console.log('\n▶ 19. Testing Direct PostgreSQL Database State');
    const catDb = await query('SELECT count(*)::int as c FROM categories;');
    const prodDb = await query('SELECT count(*)::int as c FROM products;');
    const userDb = await query('SELECT count(*)::int as c FROM users;');
    assert(catDb.rows[0].c >= 1, 'PostgreSQL categories intact: >= 1');
    assert(prodDb.rows[0].c >= 0, 'PostgreSQL products queryable: >= 0');
    assert(userDb.rows[0].c >= 2, 'PostgreSQL users intact: >= 2 (Customer & Admin)');

    // 15. Product Image Upload System & Security Tests
    console.log('\n▶ 20. Testing Multer Image Upload & Static Serving System');

    // 20a. Unauthenticated upload rejected
    const validJpgBuffer = Buffer.from([
      0xFF, 0xD8, 0xFF, 0xE0, 0x00, 0x10, 0x4A, 0x46, 0x49, 0x46, 0x00, 0x01,
      0x01, 0x01, 0x00, 0x48, 0x00, 0x48, 0x00, 0x00, 0xFF, 0xDB, 0x00, 0x43,
      0xFF, 0xD9
    ]);

    const unauthUpload = await uploadMultipart('/api/products/upload-image', validJpgBuffer, 'test.jpg', 'image/jpeg');
    assert(unauthUpload.status === 401, 'Unauthenticated upload rejected with 401 Unauthorized');

    // 20b. Customer role rejected
    const custUpload = await uploadMultipart('/api/products/upload-image', validJpgBuffer, 'test.jpg', 'image/jpeg', {
      Authorization: `Bearer ${customerToken}`
    });
    assert(custUpload.status === 403, 'Customer upload rejected with 403 Forbidden');

    // 20c. Spoofed magic bytes rejected
    const fakeJpgBuffer = Buffer.from('NOT A REAL JPEG FILE CONTENT');
    const fakeUpload = await uploadMultipart('/api/products/upload-image', fakeJpgBuffer, 'fake.jpg', 'image/jpeg', {
      Authorization: `Bearer ${adminToken}`
    });
    assert(fakeUpload.status === 400, 'Spoofed file disguised as .jpg rejected by magic bytes check (400 Bad Request)');

    // 20d. Large file (> 20 MB, e.g. 21 MB) succeeds without fixed size restriction
    const large21MbBuffer = Buffer.alloc(21 * 1024 * 1024, 0x00);
    large21MbBuffer[0] = 0xFF; large21MbBuffer[1] = 0xD8; large21MbBuffer[2] = 0xFF;
    const large21MbUpload = await uploadMultipart('/api/products/upload-image', large21MbBuffer, 'large-21mb.jpg', 'image/jpeg', {
      Authorization: `Bearer ${adminToken}`
    });
    assert(large21MbUpload.status === 200, 'Image (> 20 MB, 21 MB) accepted without fixed file-size limit (200 OK)');
    assert(large21MbUpload.data.success === true, 'Upload response for 21 MB file indicates success');
    assert(typeof large21MbUpload.data.imageUrl === 'string' && large21MbUpload.data.imageUrl.startsWith('/uploads/products/'), 'Returns valid /uploads/products/ path for 21 MB image');

    // 20e. Valid image upload succeeds
    const adminUpload = await uploadMultipart('/api/products/upload-image', validJpgBuffer, 'plant-pot.jpg', 'image/jpeg', {
      Authorization: `Bearer ${adminToken}`
    });
    assert(adminUpload.status === 200, 'Valid admin image upload returns 200 OK');
    assert(adminUpload.data.success === true, 'Upload response indicates success');
    assert(typeof adminUpload.data.imageUrl === 'string' && adminUpload.data.imageUrl.startsWith('/uploads/products/'), 'Returns valid /uploads/products/ path');

    const uploadedUrl = adminUpload.data.imageUrl;

    // 20f. Static serving verification
    const staticFetch = await request('GET', uploadedUrl);
    assert(staticFetch.status === 200, `Static file served at ${uploadedUrl} returns 200 OK`);
    assert(staticFetch.headers['content-type'].includes('image/jpeg'), 'Static file served with image/jpeg Content-Type');

    // 20g. Create product with uploaded image
    const prodWithUpload = await request('POST', '/api/products', {
      name: 'Multer Uploaded Pot',
      price: 199,
      categoryId: sampleCategoryId,
      stockQuantity: 15,
      image: uploadedUrl,
      description: 'Product created with real uploaded image',
    }, { Authorization: `Bearer ${adminToken}` });
    assert(prodWithUpload.status === 201, 'Product created in PostgreSQL with uploaded image path');
    const uploadTestProdId = prodWithUpload.data.product.id;

    // 20h. Verify image path retrieved in customer endpoint
    const fetchedUploadProd = await request('GET', `/api/products/${uploadTestProdId}`);
    assert(fetchedUploadProd.status === 200, 'Customer can fetch product with uploaded image');
    assert(fetchedUploadProd.data.product.image === uploadedUrl, 'Returned image matches uploaded URL');

    // 20i. Delete product and verify automatic file cleanup
    const deleteUploadProd = await request('DELETE', `/api/products/${uploadTestProdId}`, null, {
      Authorization: `Bearer ${adminToken}`
    });
    assert(deleteUploadProd.status === 200, 'Product deleted and associated image file cleaned up');

    const staticAfterDelete = await request('GET', uploadedUrl);
    assert(staticAfterDelete.status === 404, 'Cleaned up uploaded file is no longer served (returns 404)');

    // 20j. Multi-image upload: Unauthenticated rejected
    const validPngBuffer = Buffer.from([
      0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A,
      0x00, 0x00, 0x00, 0x0D, 0x49, 0x48, 0x44, 0x52,
    ]);
    const validWebpBuffer = Buffer.concat([
      Buffer.from('RIFF', 'ascii'),
      Buffer.alloc(4, 0),
      Buffer.from('WEBP', 'ascii'),
      Buffer.from('VP8 ', 'ascii'),
    ]);

    const multiUnauth = await uploadMultipleFilesMultipart('/api/products/upload-images', [
      { fieldName: 'images', fileBuffer: validJpgBuffer, fileName: 'img1.jpg', mimeType: 'image/jpeg' },
    ]);
    assert(multiUnauth.status === 401, 'Unauthenticated multi-image upload rejected with 401 Unauthorized');

    // 20k. Multi-image upload: Customer role forbidden
    const multiCust = await uploadMultipleFilesMultipart('/api/products/upload-images', [
      { fieldName: 'images', fileBuffer: validJpgBuffer, fileName: 'img1.jpg', mimeType: 'image/jpeg' },
    ], { Authorization: `Bearer ${customerToken}` });
    assert(multiCust.status === 403, 'Customer role multi-image upload rejected with 403 Forbidden');

    // 20l. Multi-image upload: Spoofed magic bytes rejected
    const multiSpoof = await uploadMultipleFilesMultipart('/api/products/upload-images', [
      { fieldName: 'images', fileBuffer: validJpgBuffer, fileName: 'valid.jpg', mimeType: 'image/jpeg' },
      { fieldName: 'images', fileBuffer: fakeJpgBuffer, fileName: 'corrupt.jpg', mimeType: 'image/jpeg' },
    ], { Authorization: `Bearer ${adminToken}` });
    assert(multiSpoof.status === 400, 'Batch upload with invalid magic bytes rejected with 400 Bad Request');

    // 20m. Multi-image upload: Exceeding 5 images limit rejected
    const sixFiles = [1, 2, 3, 4, 5, 6].map((num) => ({
      fieldName: 'images',
      fileBuffer: validJpgBuffer,
      fileName: `image-${num}.jpg`,
      mimeType: 'image/jpeg',
    }));
    const exceedLimitUpload = await uploadMultipleFilesMultipart('/api/products/upload-images', sixFiles, {
      Authorization: `Bearer ${adminToken}`
    });
    assert(exceedLimitUpload.status === 400, 'Exceeding 5 images limit rejected with 400 Bad Request');
    assert(
      (exceedLimitUpload.data.error || '').includes('maximum of 5 images'),
      'Clear validation message returned when selecting >5 images'
    );

    // 20n. Valid batch upload of 5 images (JPG, PNG, WebP)
    const fiveFiles = [
      { fieldName: 'images', fileBuffer: validJpgBuffer, fileName: 'photo-1.jpg', mimeType: 'image/jpeg' },
      { fieldName: 'images', fileBuffer: validPngBuffer, fileName: 'photo-2.png', mimeType: 'image/png' },
      { fieldName: 'images', fileBuffer: validWebpBuffer, fileName: 'photo-3.webp', mimeType: 'image/webp' },
      { fieldName: 'images', fileBuffer: validJpgBuffer, fileName: 'photo-4.jpg', mimeType: 'image/jpeg' },
      { fieldName: 'images', fileBuffer: validJpgBuffer, fileName: 'photo-5.jpg', mimeType: 'image/jpeg' },
    ];
    const fiveUploadRes = await uploadMultipleFilesMultipart('/api/products/upload-images', fiveFiles, {
      Authorization: `Bearer ${adminToken}`
    });
    assert(fiveUploadRes.status === 200, 'Batch upload of 5 images returns 200 OK');
    assert(Array.isArray(fiveUploadRes.data.imageUrls) && fiveUploadRes.data.imageUrls.length === 5, 'Returned 5 image URLs');
    const fiveUploadedUrls = fiveUploadRes.data.imageUrls;

    // 20o. Create product with all 5 uploaded images in PostgreSQL
    const fiveImagesProd = await request('POST', '/api/products', {
      name: 'Eco 5-Image Deluxe Mat',
      price: 549,
      categoryId: sampleCategoryId,
      stockQuantity: 30,
      image: fiveUploadedUrls[0],
      images: fiveUploadedUrls,
      description: 'Product with full 5-image gallery',
    }, { Authorization: `Bearer ${adminToken}` });
    assert(fiveImagesProd.status === 201, 'Product created in PostgreSQL with 5-image gallery');
    assert(Array.isArray(fiveImagesProd.data.product.images) && fiveImagesProd.data.product.images.length === 5, 'PostgreSQL stores all 5 image references in images array');
    assert(fiveImagesProd.data.product.image === fiveUploadedUrls[0], 'Primary image is first uploaded image');
    const multiProdId = fiveImagesProd.data.product.id;

    // 20p. Retrieve product and verify customer endpoint returns full gallery
    const fetchMultiProd = await request('GET', `/api/products/${multiProdId}`);
    assert(fetchMultiProd.status === 200, 'Customer endpoint retrieves product with multiple images');
    assert(fetchMultiProd.data.product.images.length === 5, 'Customer receives full 5-image gallery');
    assert(fetchMultiProd.data.product.image === fiveUploadedUrls[0], 'Customer receives correct primary thumbnail');

    // 20q. Update product images (keep 2, replace others) and verify orphan cleanup
    const updatedGallery = [fiveUploadedUrls[0], fiveUploadedUrls[1]];
    const removedUrl1 = fiveUploadedUrls[2];
    const removedUrl2 = fiveUploadedUrls[3];
    const removedUrl3 = fiveUploadedUrls[4];

    const updateGalleryRes = await request('PUT', `/api/products/${multiProdId}`, {
      images: updatedGallery,
      image: updatedGallery[0],
    }, { Authorization: `Bearer ${adminToken}` });
    assert(updateGalleryRes.status === 200, 'Product images updated successfully in PostgreSQL');
    assert(updateGalleryRes.data.product.images.length === 2, 'PostgreSQL images array updated to 2 items');

    const checkCleaned1 = await request('GET', removedUrl1);
    const checkCleaned2 = await request('GET', removedUrl2);
    assert(checkCleaned1.status === 404 && checkCleaned2.status === 404, 'Removed images automatically cleaned up as orphans');

    // 20r. Delete product and verify all remaining images cleaned up
    const deleteMultiProd = await request('DELETE', `/api/products/${multiProdId}`, null, {
      Authorization: `Bearer ${adminToken}`
    });
    assert(deleteMultiProd.status === 200, 'Product deleted successfully from PostgreSQL');
    const checkCleaned0 = await request('GET', fiveUploadedUrls[0]);
    assert(checkCleaned0.status === 404, 'All product images cleaned up from disk upon product deletion');

    // 21. Testing Category Image Upload & Icon Customization System
    console.log('\n▶ 21. Testing Category Image Upload & Icon Customization System');

    // 21a. Unauthenticated category upload rejected
    const unauthCatUpload = await uploadMultipart('/api/categories/upload-image', validJpgBuffer, 'cat.jpg', 'image/jpeg');
    assert(unauthCatUpload.status === 401, 'Unauthenticated category upload rejected with 401 Unauthorized');

    // 21b. Customer role rejected
    const custCatUpload = await uploadMultipart('/api/categories/upload-image', validJpgBuffer, 'cat.jpg', 'image/jpeg', {
      Authorization: `Bearer ${customerToken}`
    });
    assert(custCatUpload.status === 403, 'Customer category upload rejected with 403 Forbidden');

    // 21c. Spoofed magic bytes rejected
    const fakeCatUpload = await uploadMultipart('/api/categories/upload-image', fakeJpgBuffer, 'fake-cat.jpg', 'image/jpeg', {
      Authorization: `Bearer ${adminToken}`
    });
    assert(fakeCatUpload.status === 400, 'Spoofed category image rejected by magic bytes check (400 Bad Request)');

    // 21d. Valid category image upload succeeds
    const adminCatUpload = await uploadMultipart('/api/categories/upload-image', validJpgBuffer, 'eco-pots.jpg', 'image/jpeg', {
      Authorization: `Bearer ${adminToken}`
    });
    assert(adminCatUpload.status === 200, 'Valid admin category image upload returns 200 OK');
    assert(adminCatUpload.data.success === true, 'Category upload response indicates success');
    assert(typeof adminCatUpload.data.imageUrl === 'string' && adminCatUpload.data.imageUrl.startsWith('/uploads/categories/'), 'Returns valid /uploads/categories/ path');

    const catUploadedUrl = adminCatUpload.data.imageUrl;

    // 21e. Static serving of category image
    const catStaticFetch = await request('GET', catUploadedUrl);
    assert(catStaticFetch.status === 200, `Category static file served at ${catUploadedUrl} returns 200 OK`);

    // 21f. Create category without icon and with uploaded image
    const testCatRes = await request('POST', '/api/categories', {
      name: 'Test Planters Collection',
      slug: 'test-planters-collection',
      description: 'Handmade coconut coir planters',
      image: catUploadedUrl,
    }, { Authorization: `Bearer ${adminToken}` });
    assert(testCatRes.status === 201, 'Admin category created without icon and with uploaded image');
    assert(testCatRes.data.category.image === catUploadedUrl, 'Uploaded category image path saved in PostgreSQL');
    assert(testCatRes.data.category.icon === null, 'No icon generated (null) in PostgreSQL');
    const uploadTestCatId = testCatRes.data.category.id;

    // 21g. Public categories list returns category with uploaded image
    const publicCatsRes = await request('GET', '/api/categories');
    assert(publicCatsRes.status === 200, 'Public categories list status is 200');
    const matchedPublicCat = publicCatsRes.data.categories.find(c => c.id === uploadTestCatId);
    assert(Boolean(matchedPublicCat), 'Newly created category found in public list');
    assert(matchedPublicCat.image === catUploadedUrl, 'Public category has correct uploaded image');

    // 21h. Update category: remove image (optional image support)
    const updateCatRes = await request('PUT', `/api/categories/${uploadTestCatId}`, {
      name: 'Test Planters Collection Updated',
      image: null,
    }, { Authorization: `Bearer ${adminToken}` });
    assert(updateCatRes.status === 200, 'Category updated with image set to null');
    assert(updateCatRes.data.category.image === null, 'Category image successfully removed (null) in PostgreSQL');

    // 21i. Verify replaced/removed orphaned category image was cleaned up
    const catStaticAfterRemove = await request('GET', catUploadedUrl);
    assert(catStaticAfterRemove.status === 404, 'Orphaned category image cleaned up from disk (returns 404)');

    // 21j. Create category without image (completely optional)
    const noImgCatRes = await request('POST', '/api/categories', {
      name: 'Test Pure Image-Free Category',
      slug: 'test-pure-image-free-category',
      image: null,
    }, { Authorization: `Bearer ${adminToken}` });
    assert(noImgCatRes.status === 201, 'Category without image created successfully');
    assert(noImgCatRes.data.category.image === null, 'Category created with image: null');
    const noImgCatId = noImgCatRes.data.category.id;

    // Clean up test categories
    await request('DELETE', `/api/categories/${uploadTestCatId}`, null, { Authorization: `Bearer ${adminToken}` });
    await request('DELETE', `/api/categories/${noImgCatId}`, null, { Authorization: `Bearer ${adminToken}` });

    console.log('\n====================================================');
    console.log(`🎉 ALL ${passed}/${total} BACKEND API TESTS COMPLETED AND PASSED!`);
    console.log('====================================================\n');
  } finally {
    server.close();
    await pool.end();
  }
}

runTests().catch((err) => {
  console.error('\n❌ Test execution failed:', err);
  process.exit(1);
});
