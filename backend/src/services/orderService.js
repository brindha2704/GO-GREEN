const { pool } = require('../config/db');

/**
 * Create an order from the authenticated user's cart.
 * Uses the existing PostgreSQL schema.
 */
async function createOrder(userId, shippingData = {}) {
  const client = await pool.connect();
  let transactionStarted = false;

  try {
    const {
      shippingName,
      shippingPhone,
      shippingAddress,
      paymentMethod = 'Cash on Delivery',
    } = shippingData;

    if (!shippingAddress || !String(shippingAddress).trim()) {
      const error = new Error('Shipping address is required.');
      error.status = 400;
      throw error;
    }

    await client.query('BEGIN');
    transactionStarted = true;

    // 1. Fetch cart items and current product prices.
    const cartRes = await client.query(
      `SELECT
         ci.product_id AS "productId",
         ci.size,
         ci.quantity,
         p.name,
         p.price
       FROM public.cart_items ci
       JOIN public.products p ON p.id = ci.product_id
       WHERE ci.user_id = $1
       FOR UPDATE OF ci`,
      [userId]
    );

    if (cartRes.rows.length === 0) {
      const error = new Error(
        'Cannot create order: your cart is empty.'
      );
      error.status = 400;
      throw error;
    }

    // 2. Calculate the total using database prices.
    let totalAmount = 0;

    const items = cartRes.rows.map((row) => {
      const quantity = Number(row.quantity);
      const price = Number(row.price);

      if (
        !Number.isInteger(quantity) ||
        quantity < 1 ||
        !Number.isFinite(price) ||
        price < 0
      ) {
        const error = new Error(
          'The cart contains an invalid quantity or product price.'
        );
        error.status = 400;
        throw error;
      }

      const subtotal = Math.round(price * quantity * 100) / 100;
      totalAmount += subtotal;

      return {
        productId: row.productId,
        name: row.name,
        quantity,
        price,
        size: row.size || 'Standard',
      };
    });

    totalAmount = Math.round(totalAmount * 100) / 100;

    // 3. Build shipping address for the existing schema.
    const userRes = await client.query(
      `SELECT name, phone, address
       FROM public.users
       WHERE id = $1`,
      [userId]
    );

    const user = userRes.rows[0] || {};

    const recipientName =
      shippingName || user.name || 'Development Customer';

    const recipientPhone =
      shippingPhone || user.phone || '';

    const address = String(shippingAddress).trim();

    const fullShippingAddress = [
      recipientName,
      recipientPhone,
      address,
    ].filter(Boolean).join(', ');

    // 4. Insert order using existing column names.
    const orderRes = await client.query(
      `INSERT INTO public.orders (
         user_id,
         total_amount,
         shipping_address,
         payment_status,
         order_status
       )
       VALUES ($1, $2, $3, $4, $5)
       RETURNING
         id,
         user_id AS "userId",
         total_amount AS "totalAmount",
         shipping_address AS "shippingAddress",
         payment_status AS "paymentStatus",
         order_status AS status,
         created_at AS "createdAt"`,
      [
        userId,
        totalAmount,
        fullShippingAddress,
        'PENDING',
        'PLACED',
      ]
    );

    const order = orderRes.rows[0];

    // 5. Insert order lines using existing columns.
    for (const item of items) {
      await client.query(
        `INSERT INTO public.order_items (
           order_id,
           product_id,
           product_name,
           quantity,
           price,
           size
         )
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          order.id,
          item.productId,
          item.name,
          item.quantity,
          item.price,
          item.size,
        ]
      );
    }

    // 6. Clear cart only after order and order lines are saved.
    if (paymentMethod === 'Cash on Delivery') {
  await client.query(
    'DELETE FROM public.cart_items WHERE user_id = $1',
    [userId]
  );
}

    await client.query('COMMIT');
    transactionStarted = false;

    order.totalAmount = Number(order.totalAmount);
    order.paymentMethod = paymentMethod;
    order.items = items;

    return order;
  } catch (error) {
    if (transactionStarted) {
      await client.query('ROLLBACK');
    }
    throw error;
  } finally {
    client.release();
  }
}

/**
 * Get the authenticated user's order history.
 */
async function getUserOrders(userId) {
  const ordersRes = await pool.query(
    `SELECT
       id,
       user_id AS "userId",
       total_amount AS "totalAmount",
       shipping_address AS "shippingAddress",
       payment_status AS "paymentStatus",
       order_status AS status,
       created_at AS "createdAt"
     FROM public.orders
     WHERE user_id = $1
     ORDER BY id DESC`,
    [userId]
  );

  const orders = [];

  for (const row of ordersRes.rows) {
    const itemsRes = await pool.query(
      `SELECT
         id,
         product_id AS "productId",
         product_name AS name,
         quantity,
         price,
         size
       FROM public.order_items
       WHERE order_id = $1
       ORDER BY id ASC`,
      [row.id]
    );

    orders.push({
      ...row,
      totalAmount: Number(row.totalAmount),
      items: itemsRes.rows.map((item) => ({
        ...item,
        price: Number(item.price),
      })),
    });
  }

  return orders;
}

/**
 * Admin: Get all customer orders with their items.
 */
async function getAllOrders() {
  const ordersRes = await pool.query(
    `SELECT
       o.id,
       o.user_id AS "userId",
       u.name AS "customerName",
       u.email AS "customerEmail",
       o.total_amount AS "totalAmount",
       o.shipping_address AS "shippingAddress",
       o.payment_status AS "paymentStatus",
       o.order_status AS status,
       o.created_at AS "createdAt"
     FROM public.orders o
     LEFT JOIN public.users u ON u.id = o.user_id
     ORDER BY o.id DESC`
  );

  const orders = [];

  for (const row of ordersRes.rows) {
    const itemsRes = await pool.query(
      `SELECT
         id,
         product_id AS "productId",
         product_name AS name,
         quantity,
         price,
         size
       FROM public.order_items
       WHERE order_id = $1
       ORDER BY id ASC`,
      [row.id]
    );

    orders.push({
      ...row,
      totalAmount: Number(row.totalAmount),
      items: itemsRes.rows.map((item) => ({
        ...item,
        price: Number(item.price),
      })),
    });
  }

  return orders;
}

/**
 * Admin: Update order status only.
 * Payment status remains untouched.
 */
async function updateOrderStatus(orderId, status) {
  const allowedStatuses = [
    'PLACED',
    'CONFIRMED',
    'PROCESSING',
    'SHIPPED',
    'OUT_FOR_DELIVERY',
    'DELIVERED',
    'CANCELLED',
  ];

  if (!allowedStatuses.includes(status)) {
    const error = new Error('Invalid order status.');
    error.status = 400;
    throw error;
  }

  const result = await pool.query(
    `UPDATE public.orders
     SET order_status = $1
     WHERE id = $2
     RETURNING
       id,
       user_id AS "userId",
       total_amount AS "totalAmount",
       shipping_address AS "shippingAddress",
       payment_status AS "paymentStatus",
       order_status AS status,
       created_at AS "createdAt"`,
    [status, orderId]
  );

  return result.rows[0] || null;
}


module.exports = {
  createOrder,
  getUserOrders,
  getAllOrders,
  updateOrderStatus,
};