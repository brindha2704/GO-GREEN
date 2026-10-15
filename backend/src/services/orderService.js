const { pool } = require('../config/db');

/**
 * Creates an order from the user's active cart with authoritative variant pricing and stock decrements
 */
async function createOrder(userId, shippingData = {}) {
  const client = await pool.connect();
  try {
    const {
      shippingName,
      shippingPhone,
      shippingAddress,
      paymentMethod = 'Cash on Delivery',
    } = shippingData;

    await client.query('BEGIN');

    // 1. Fetch user's cart items with authoritative variant and product info
    const cartRes = await client.query(
      `SELECT
         ci.id,
         ci.product_id AS "productId",
         ci.variant_id AS "variantId",
         ci.size,
         ci.quantity,
         p.name,
         p.price AS "basePrice",
         p.image,
         p.in_stock AS "inStock",
         p.stock_quantity AS "stockQuantity",
         pv.id AS "matchedVariantId",
         pv.price AS "variantPrice",
         pv.stock_quantity AS "variantStock"
       FROM cart_items ci
       JOIN products p ON ci.product_id = p.id
       LEFT JOIN product_variants pv ON (
         ci.variant_id = pv.id OR (ci.variant_id IS NULL AND pv.product_id = ci.product_id AND LOWER(TRIM(pv.size)) = LOWER(TRIM(ci.size)) AND pv.is_active = true)
       )
       WHERE ci.user_id = $1
       ORDER BY ci.id ASC;`,
      [userId]
    );

    if (cartRes.rows.length === 0) {
      await client.query('ROLLBACK');
      const err = new Error('Cannot create order: your cart is currently empty.');
      err.status = 400;
      throw err;
    }

    // Verify stock availability for all cart items
    for (const row of cartRes.rows) {
      const hasVariant = row.variantPrice !== null && row.variantPrice !== undefined;
      const available = hasVariant
        ? (row.variantStock !== null ? parseInt(row.variantStock, 10) : 50)
        : (row.stockQuantity !== null ? parseInt(row.stockQuantity, 10) : (row.inStock ? 50 : 0));

      if ((!hasVariant && !row.inStock) || available < row.quantity) {
        await client.query('ROLLBACK');
        const err = new Error(
          `Product "${row.name} (${row.size || 'Standard'})" has insufficient stock (${available} unit(s) available, ${row.quantity} requested). Please adjust your cart.`
        );
        err.status = 400;
        throw err;
      }
    }

    // 2. Fetch user profile for fallback shipping details
    let userDetails = {};
    const userRes = await client.query(
      'SELECT name, phone, address FROM users WHERE id = $1;',
      [userId]
    );
    if (userRes.rows.length > 0) {
      userDetails = userRes.rows[0];
    }

    const recipientName = shippingName || userDetails.name || 'Valued Customer';
    const recipientPhone = shippingPhone || userDetails.phone || '+91 98765 43210';
    const recipientAddress = shippingAddress || userDetails.address || 'Default Eco Delivery Address';

    // 3. Compute totals using authoritative database prices
    let totalAmount = 0;
    const itemsToInsert = cartRes.rows.map((row) => {
      const unitPrice = row.variantPrice !== null && row.variantPrice !== undefined
        ? Number(row.variantPrice)
        : Number(row.basePrice);
      const subtotal = Math.round(unitPrice * row.quantity * 100) / 100;
      totalAmount += subtotal;
      return {
        productId: row.productId,
        variantId: row.variantId || row.matchedVariantId || null,
        name: row.name,
        image: row.image,
        size: row.size || 'Standard',
        quantity: row.quantity,
        unitPrice,
        subtotal,
      };
    });
    totalAmount = Math.round(totalAmount * 100) / 100;

    // 4. Generate order number
    const orderNumber = `GG-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;

    // 5. Insert order
    const orderInsertRes = await client.query(
      `INSERT INTO orders (
         user_id, order_number, total_amount, status,
         shipping_name, shipping_phone, shipping_address, payment_method
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING id, order_number AS "orderNumber", total_amount AS "totalAmount",
                 status, shipping_name AS "shippingName", shipping_phone AS "shippingPhone",
                 shipping_address AS "shippingAddress", payment_method AS "paymentMethod",
                 created_at AS "createdAt";`,
      [
        userId,
        orderNumber,
        totalAmount,
        'Confirmed',
        recipientName,
        recipientPhone,
        recipientAddress,
        paymentMethod,
      ]
    );

    const createdOrder = orderInsertRes.rows[0];

    // 6. Insert order items & atomically decrement stock in PostgreSQL
    for (const item of itemsToInsert) {
      await client.query(
        `INSERT INTO order_items (
           order_id, product_id, variant_id, product_name, product_image, size, quantity, unit_price, subtotal
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9);`,
        [
          createdOrder.id,
          item.productId,
          item.variantId,
          item.name,
          item.image,
          item.size,
          item.quantity,
          item.unitPrice,
          item.subtotal,
        ]
      );

      // Decrement variant stock if item had a variant
      if (item.variantId) {
        await client.query(
          `UPDATE product_variants
           SET stock_quantity = GREATEST(0, stock_quantity - $1),
               is_active = (GREATEST(0, stock_quantity - $1) > 0)
           WHERE id = $2;`,
          [item.quantity, item.variantId]
        );
      }

      // Decrement overall product stock quantity
      await client.query(
        `UPDATE products
         SET stock_quantity = GREATEST(0, COALESCE(stock_quantity, 50) - $1),
             in_stock = (GREATEST(0, COALESCE(stock_quantity, 50) - $1) > 0)
         WHERE id = $2;`,
        [item.quantity, item.productId]
      );
    }

    // 7. Clear user's active cart
    await client.query('DELETE FROM cart_items WHERE user_id = $1;', [userId]);

    await client.query('COMMIT');

    createdOrder.totalAmount = Number(createdOrder.totalAmount);
    createdOrder.items = itemsToInsert;

    return createdOrder;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

/**
 * Fetch all orders with item lines for a user
 */
async function getUserOrders(userId) {
  const ordersRes = await pool.query(
    `SELECT
       id,
       order_number AS "orderNumber",
       total_amount AS "totalAmount",
       status,
       shipping_name AS "shippingName",
       shipping_phone AS "shippingPhone",
       shipping_address AS "shippingAddress",
       payment_method AS "paymentMethod",
       created_at AS "createdAt"
     FROM orders
     WHERE user_id = $1
     ORDER BY id DESC;`,
    [userId]
  );

  const orders = ordersRes.rows.map((o) => ({
    ...o,
    totalAmount: Number(o.totalAmount),
  }));

  for (const order of orders) {
    const itemsRes = await pool.query(
      `SELECT
         id,
         product_id AS "productId",
         variant_id AS "variantId",
         product_name AS "name",
         product_image AS "image",
         size,
         quantity,
         unit_price AS "price",
         subtotal
       FROM order_items
       WHERE order_id = $1
       ORDER BY id ASC;`,
      [order.id]
    );
    order.items = itemsRes.rows.map((it) => ({
      ...it,
      price: Number(it.price),
      subtotal: Number(it.subtotal),
    }));
  }

  return orders;
}

module.exports = {
  createOrder,
  getUserOrders,
};
