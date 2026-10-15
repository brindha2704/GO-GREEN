const http = require('http');
const app = require('./src/app');
const { pool } = require('./src/config/db');

const PORT = 5058;
let server;

async function request(method, path, body = null, headers = {}) {
  const url = `http://localhost:${PORT}/api${path}`;
  const options = {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...headers,
    },
  };
  if (body) {
    options.body = JSON.stringify(body);
  }
  const res = await fetch(url, options);
  let data = null;
  try {
    data = await res.json();
  } catch {
    // non-json body
  }
  return {
    status: res.status,
    data,
  };
}

async function runSizePricingE2ETests() {
  console.log('================================================================');
  console.log('📐 GOGREEN 1 - SIZE-WISE PRODUCT PRICING E2E TEST SUITE');
  console.log('================================================================\n');

  let passed = 0;
  let failed = 0;

  function assert(condition, message) {
    if (condition) {
      console.log(`   ✅ PASS: ${message}`);
      passed++;
    } else {
      console.error(`   ❌ FAIL: ${message}`);
      failed++;
    }
  }

  try {
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(PORT, resolve));
    console.log(`Size Pricing Test Server running on http://localhost:${PORT}\n`);

    // Generate tokens
    const adminTokenRes = await request('POST', '/auth/admin-token');
    const adminToken = adminTokenRes.data.token;
    const customerTokenRes = await request('POST', '/auth/demo-token');
    const customerToken = customerTokenRes.data.token;

    const adminHeaders = { Authorization: `Bearer ${adminToken}` };
    const customerHeaders = { Authorization: `Bearer ${customerToken}` };

    // 1. Verify existing catalog has products with variants and products without variants
    console.log('▶ [1] Product Catalog Variants Retrieval');
    const prodsRes = await request('GET', '/products?limit=20');
    assert(prodsRes.status === 200, 'GET /api/products returns 200 OK');
    const prods = prodsRes.data.products;
    const multiSizeProd = prods.find((p) => p.hasVariants && p.variants.length > 1);
    assert(Boolean(multiSizeProd), 'Catalog contains multi-size products with hasVariants=true');
    assert(multiSizeProd.variants.length >= 3, `Multi-size product has ${multiSizeProd?.variants?.length} variants`);
    assert(multiSizeProd.minPrice < multiSizeProd.maxPrice, `Price range verified: ₹${multiSizeProd?.minPrice} - ₹${multiSizeProd?.maxPrice}`);

    const singleSizeProd = prods.find((p) => !p.hasVariants || p.variants.length <= 1);
    assert(Boolean(singleSizeProd), 'Catalog supports products without size variants seamlessly');

    // 2. Test Admin Creating a Product with Multi-Size Variants & Validation
    console.log('\n▶ [2] Admin Multi-Size Product Management & Validation');
    const invalidDuplicatePayload = {
      name: 'Duplicate Size Test Coir Mat',
      categoryId: 1,
      price: 300,
      variants: [
        { size: 'Medium', price: 300, stockQuantity: 20 },
        { size: 'Medium', price: 350, stockQuantity: 20 }, // duplicate
      ],
    };
    const dupRes = await request('POST', '/products', invalidDuplicatePayload, adminHeaders);
    assert(dupRes.status === 400 || dupRes.status === 500, 'Duplicate size names handled cleanly with error');

    // Create valid product with 3 size variants
    const validCreatePayload = {
      name: 'E2E Automated Multi-Size Coir Mat',
      categoryId: 1,
      price: 250,
      description: 'End-to-end size pricing test item',
      image: '/src/assets/images/coir-mat-1.jpg',
      variants: [
        { size: 'Small', price: 250, oldPrice: 320, discount: '22% OFF', stockQuantity: 30 },
        { size: 'Medium', price: 350, oldPrice: 450, discount: '22% OFF', stockQuantity: 25 },
        { size: 'Large', price: 490, oldPrice: 620, discount: '21% OFF', stockQuantity: 15 },
      ],
    };
    const createRes = await request('POST', '/products', validCreatePayload, adminHeaders);
    assert(createRes.status === 201, 'POST /api/products creates product with variants (201 Created)');
    const createdProduct = createRes.data.product;
    assert(createdProduct.variants.length === 3, 'Created product contains 3 size variants');
    assert(createdProduct.minPrice === 250, 'Base price synchronized to minimum variant price (₹250)');
    assert(createdProduct.stockQuantity === 70, 'Total stock synchronized to sum of variants (70 units)');

    // 3. Test Admin Updating Variants on the Product
    console.log('\n▶ [3] Admin Modifying Size Variant Details');
    const updatePayload = {
      ...createdProduct,
      variants: [
        { id: createdProduct.variants[0].id, size: 'Small', price: 270, oldPrice: 340, stockQuantity: 28 }, // updated price
        { id: createdProduct.variants[1].id, size: 'Medium', price: 370, oldPrice: 470, stockQuantity: 24 },
        { id: createdProduct.variants[2].id, size: 'Large', price: 520, oldPrice: 650, stockQuantity: 14 },
        { size: 'Custom Runner', price: 750, oldPrice: 950, stockQuantity: 10 }, // newly added 4th variant
      ],
    };
    const updateRes = await request('PUT', `/products/${createdProduct.id}`, updatePayload, adminHeaders);
    assert(updateRes.status === 200, 'PUT /api/products/:id updates variants (200 OK)');
    const updatedProd = updateRes.data.product;
    assert(updatedProd.variants.length === 4, 'Updated product now has 4 variants');
    const smallVar = updatedProd.variants.find((v) => v.size === 'Small');
    assert(smallVar && smallVar.price === 270, 'Small variant price updated to ₹270');
    const runnerVar = updatedProd.variants.find((v) => v.size === 'Custom Runner');
    assert(runnerVar && runnerVar.price === 750, 'Newly added Custom Runner variant price set to ₹750');

    // 4. Test Customer Adding Multiple Sizes to Cart
    console.log('\n▶ [4] Customer Cart with Size-Wise Pricing');
    // Clear cart first
    const existingCart = await request('GET', '/cart', null, customerHeaders);
    if (existingCart.data && existingCart.data.items) {
      for (const item of existingCart.data.items) {
        await request('DELETE', `/cart/${item.id}`, null, customerHeaders);
      }
    }

    // Add Small variant (₹270)
    const addSmallRes = await request(
      'POST',
      '/cart',
      { productId: createdProduct.id, size: 'Small', variantId: smallVar.id, quantity: 2 },
      customerHeaders
    );
    assert(addSmallRes.status === 201, 'Added Small variant to cart (201)');
    assert(addSmallRes.data.item.price === 270, 'Cart item 1 unit price is ₹270');
    assert(addSmallRes.data.item.subtotal === 540, 'Cart item 1 subtotal is ₹540 (2 × ₹270)');

    // Add Custom Runner variant (₹750)
    const addRunnerRes = await request(
      'POST',
      '/cart',
      { productId: createdProduct.id, size: 'Custom Runner', variantId: runnerVar.id, quantity: 1 },
      customerHeaders
    );
    assert(addRunnerRes.status === 201, 'Added Custom Runner variant to cart (201)');
    assert(addRunnerRes.data.item.price === 750, 'Cart item 2 unit price is ₹750');
    assert(addRunnerRes.data.item.subtotal === 750, 'Cart item 2 subtotal is ₹750 (1 × ₹750)');

    // Fetch active cart and verify distinct line items and total
    const cartRes = await request('GET', '/cart', null, customerHeaders);
    assert(cartRes.status === 200, 'GET /api/cart returns active cart');
    assert(cartRes.data.items.length === 2, 'Cart contains 2 distinct size items for the same product');
    assert(cartRes.data.total === 1290, `Grand total calculated accurately (₹540 + ₹750 = ₹1290, got ₹${cartRes.data.total})`);

    // 5. Test Changing Size Inside Cart
    console.log('\n▶ [5] Size Switching Inside Cart with Price Recalculation');
    const firstCartItem = cartRes.data.items.find((it) => it.size === 'Small');
    const mediumVar = updatedProd.variants.find((v) => v.size === 'Medium');
    const updateSizeRes = await request(
      'PUT',
      `/cart/${firstCartItem.id}`,
      { size: 'Medium', variantId: mediumVar.id },
      customerHeaders
    );
    assert(updateSizeRes.status === 200, 'PUT /api/cart/:id changed size from Small to Medium');
    assert(updateSizeRes.data.item.price === 370, 'Unit price updated to Medium variant price (₹370)');
    assert(updateSizeRes.data.item.subtotal === 740, 'Line subtotal recalculated to 2 × ₹370 = ₹740');

    const cartAfterSwitch = await request('GET', '/cart', null, customerHeaders);
    assert(cartAfterSwitch.data.total === 1490, `Cart grand total updated to ₹740 + ₹750 = ₹1490 (got ₹${cartAfterSwitch.data.total})`);

    // 6. Test Checkout & Atomic Stock Decrement per Variant in PostgreSQL
    console.log('\n▶ [6] Checkout & Atomic Variant Stock Decrement');
    const orderRes = await request(
      'POST',
      '/orders',
      {
        shippingName: 'Size Pricing E2E Customer',
        shippingPhone: '+91 91234 56789',
        shippingAddress: '78 Eco Avenue, Green Garden',
        paymentMethod: 'Cash on Delivery',
      },
      customerHeaders
    );
    assert(orderRes.status === 201, 'Order created successfully (201)');
    const placedOrder = orderRes.data.order;
    assert(placedOrder.totalAmount === 1490, `Order total is authoritative ₹1490`);

    // Verify stock decremented specifically on ordered variants in PostgreSQL
    const checkStockProd = await request('GET', `/products/${createdProduct.id}`);
    const checkMedium = checkStockProd.data.product.variants.find((v) => v.size === 'Medium');
    const checkRunner = checkStockProd.data.product.variants.find((v) => v.size === 'Custom Runner');
    assert(checkMedium.stockQuantity === 22, `Medium stock decremented from 24 to 22 (ordered 2 units, got ${checkMedium.stockQuantity})`);
    assert(checkRunner.stockQuantity === 9, `Custom Runner stock decremented from 10 to 9 (ordered 1 unit, got ${checkRunner.stockQuantity})`);

    // 7. Verify Historical Order Integrity
    console.log('\n▶ [7] Customer Order History with Size and Unit Price');
    const myOrdersRes = await request('GET', '/orders', null, customerHeaders);
    assert(myOrdersRes.status === 200, 'GET /api/orders returns orders');
    const recentOrder = myOrdersRes.data.orders.find((o) => o.orderNumber === placedOrder.orderNumber);
    assert(Boolean(recentOrder), 'Order found in user order history');
    const orderItemMedium = recentOrder.items.find((it) => it.size === 'Medium');
    assert(orderItemMedium && orderItemMedium.price === 370, 'Order item preserved size Medium and historical unit price ₹370');

    // 8. Verify Admin Orders View
    console.log('\n▶ [8] Admin Orders View Verification');
    const adminOrdersRes = await request('GET', '/admin/orders?limit=10', null, adminHeaders);
    assert(adminOrdersRes.status === 200, 'GET /api/admin/orders returns 200 OK');
    const adminFoundOrder = adminOrdersRes.data.orders.find((o) => o.orderNumber === placedOrder.orderNumber);
    assert(Boolean(adminFoundOrder), 'Admin retrieved order record with customer shipping and items');
    assert(adminFoundOrder.items.some((it) => it.size === 'Medium'), 'Admin order items display variant size');

    // 9. Teardown
    console.log('\n▶ [9] Teardown Test Data');
    const delRes = await request('DELETE', `/products/${createdProduct.id}`, null, adminHeaders);
    assert(delRes.status === 200, 'DELETE /api/products/:id cleanly deleted test product and cascaded variants');

    console.log('\n================================================================');
    console.log(`🏁 TEST SUITE FINISHED: ${passed} PASSED | ${failed} FAILED | TOTAL: ${passed + failed}`);
    console.log('================================================================\n');

    if (failed > 0) {
      process.exit(1);
    }
  } catch (err) {
    console.error('Fatal test error:', err);
    process.exit(1);
  } finally {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await pool.end();
  }
}

runSizePricingE2ETests();
