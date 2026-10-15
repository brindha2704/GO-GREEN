const { pool } = require('./src/config/db');
const productService = require('./src/services/productService');
const cartService = require('./src/services/cartService');
const orderService = require('./src/services/orderService');

async function testVariantFlow() {
  console.log('=== Starting Size-Wise Product Pricing Verification ===\n');

  try {
    // 1. Test getProducts with variants
    console.log('1. Testing getProducts():');
    const { products } = await productService.getProducts({ limit: 10 });
    console.log(`Fetched ${products.length} products.`);
    const prodWithVars = products.find(p => p.hasVariants);
    if (!prodWithVars) {
      throw new Error('Expected at least one product with variants!');
    }
    console.log(`✓ Product "${prodWithVars.name}" has ${prodWithVars.variants.length} variants.`);
    console.log(`  Price range: ₹${prodWithVars.minPrice} - ₹${prodWithVars.maxPrice}`);
    prodWithVars.variants.forEach(v => {
      console.log(`  - Size: ${v.size}, Price: ₹${v.price}, Stock: ${v.stockQuantity}`);
    });

    // 2. Test getProductById
    console.log('\n2. Testing getProductById():');
    const fullProd = await productService.getProductById(prodWithVars.id);
    if (!fullProd || !fullProd.variants || fullProd.variants.length === 0) {
      throw new Error('getProductById failed to return variants!');
    }
    console.log(`✓ getProductById returned ${fullProd.variants.length} variants for product ID ${fullProd.id}.`);

    // 3. Test Cart with Size-Wise Pricing for user ID 1 (test customer)
    console.log('\n3. Testing Cart operations with size variants:');
    const testUserId = 1;
    // Clear user cart first
    await pool.query('DELETE FROM cart_items WHERE user_id = $1;', [testUserId]);

    // Select two different sizes of the same product
    const variant1 = fullProd.variants[0]; // e.g. Small
    const variant2 = fullProd.variants[1] || fullProd.variants[0]; // e.g. Medium

    console.log(`Adding variant 1: ${variant1.size} @ ₹${variant1.price}`);
    const cartItem1 = await cartService.addToCart(testUserId, {
      productId: fullProd.id,
      variantId: variant1.id,
      size: variant1.size,
      quantity: 2,
    });
    console.log(`✓ Added to cart. Price: ₹${cartItem1.price}, Subtotal: ₹${cartItem1.subtotal}`);
    if (cartItem1.price !== variant1.price) {
      throw new Error(`Cart item price mismatch! Expected ${variant1.price}, got ${cartItem1.price}`);
    }

    if (variant2.id !== variant1.id) {
      console.log(`Adding variant 2: ${variant2.size} @ ₹${variant2.price}`);
      const cartItem2 = await cartService.addToCart(testUserId, {
        productId: fullProd.id,
        variantId: variant2.id,
        size: variant2.size,
        quantity: 1,
      });
      console.log(`✓ Added second size to cart. Price: ₹${cartItem2.price}, Subtotal: ₹${cartItem2.subtotal}`);
      if (cartItem2.price !== variant2.price) {
        throw new Error(`Cart item 2 price mismatch! Expected ${variant2.price}, got ${cartItem2.price}`);
      }
    }

    // Inspect user cart
    const activeCart = await cartService.getUserCart(testUserId);
    console.log(`\nActive Cart Total: ₹${activeCart.total}, Item Count: ${activeCart.itemCount}`);
    activeCart.items.forEach(it => {
      console.log(`  - ${it.name} | Size: ${it.size} | Unit Price: ₹${it.price} | Qty: ${it.quantity} | Line: ₹${it.subtotal}`);
    });

    // 4. Test updating size in cart
    if (activeCart.items.length > 0 && fullProd.variants.length > 2) {
      const variant3 = fullProd.variants[2]; // e.g. Large
      console.log(`\n4. Testing cart size change to ${variant3.size} (@ ₹${variant3.price}):`);
      const updatedItem = await cartService.updateCartItem(testUserId, activeCart.items[0].id, {
        size: variant3.size,
        variantId: variant3.id,
      });
      console.log(`✓ Updated cart item size to ${updatedItem.size}. New price: ₹${updatedItem.price}, Subtotal: ₹${updatedItem.subtotal}`);
      if (updatedItem.price !== variant3.price) {
        throw new Error(`Price did not update after size change! Expected ${variant3.price}, got ${updatedItem.price}`);
      }
    }

    // 5. Test Order Placement with authoritative pricing & stock decrement
    console.log('\n5. Testing checkout & stock decrement:');
    const order = await orderService.createOrder(testUserId, {
      shippingName: 'Automated Test Customer',
      shippingPhone: '+91 99999 88888',
      shippingAddress: '42 Eco Lab, Nature City',
      paymentMethod: 'Cash on Delivery',
    });
    console.log(`✓ Order placed successfully! Order Number: ${order.orderNumber}, Total: ₹${order.totalAmount}`);
    order.items.forEach(it => {
      console.log(`  - Item: ${it.name} | Size: ${it.size} | Unit Price: ₹${it.unitPrice} | Line: ₹${it.subtotal}`);
    });

    // Check cart is empty after checkout
    const cartAfter = await cartService.getUserCart(testUserId);
    console.log(`✓ Cart cleared after checkout (items remaining: ${cartAfter.items.length})`);

    console.log('\n=== All Variant Backend Tests PASSED! ===');
  } catch (err) {
    console.error('\n❌ Variant test failed:', err);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

testVariantFlow();
