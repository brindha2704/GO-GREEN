const { query, pool } = require('../config/db');

/**
 * Fetch real aggregated store statistics from PostgreSQL for the Admin Dashboard
 */
async function getDashboardStats() {
  // 1. Products metrics
  const productsMetricRes = await query(`
    SELECT
      COUNT(*)::int AS "totalProducts",
      COUNT(CASE WHEN in_stock = true THEN 1 END)::int AS "availableProducts",
      COUNT(CASE WHEN in_stock = false THEN 1 END)::int AS "outOfStockProducts",
      COUNT(CASE WHEN in_stock = false OR stock_quantity <= 10 THEN 1 END)::int AS "lowStockProducts"
    FROM products;
  `);
  const productMetrics = productsMetricRes.rows[0] || {
    totalProducts: 0,
    availableProducts: 0,
    outOfStockProducts: 0,
    lowStockProducts: 0,
  };

  // 2. Categories metrics
  const categoriesMetricRes = await query('SELECT COUNT(*)::int AS "totalCategories" FROM categories;');
  const totalCategories = categoriesMetricRes.rows[0]?.totalCategories || 0;

  // 3. Orders metrics
  const ordersMetricRes = await query(`
    SELECT
      COUNT(*)::int AS "totalOrders",
      COALESCE(SUM(total_amount), 0)::numeric AS "totalRevenue",
      COUNT(CASE WHEN status = 'Confirmed' THEN 1 END)::int AS "confirmedOrders",
      COUNT(CASE WHEN status = 'Delivered' THEN 1 END)::int AS "deliveredOrders"
    FROM orders;
  `);
  const orderMetrics = ordersMetricRes.rows[0] || {
    totalOrders: 0,
    totalRevenue: 0,
    confirmedOrders: 0,
    deliveredOrders: 0,
  };

  // 4. Recent Orders (last 5)
  const recentOrdersRes = await query(`
    SELECT
      o.id,
      o.order_number AS "orderNumber",
      o.total_amount AS "totalAmount",
      o.status,
      o.shipping_name AS "shippingName",
      o.created_at AS "createdAt",
      u.email AS "customerEmail"
    FROM orders o
    LEFT JOIN users u ON o.user_id = u.id
    ORDER BY o.id DESC
    LIMIT 5;
  `);

  // 5. Recent Products (last 5)
  const recentProductsRes = await query(`
    SELECT
      p.id,
      p.name,
      p.price,
      p.image,
      p.in_stock AS "inStock",
      p.stock_quantity AS "stockQuantity",
      c.name AS "categoryName"
    FROM products p
    LEFT JOIN categories c ON p.category_id = c.id
    ORDER BY p.id DESC
    LIMIT 5;
  `);

  // 6. Category breakdown
  const categoryBreakdownRes = await query(`
    SELECT
      c.id,
      c.name,
      c.icon,
      COUNT(p.id)::int AS "productCount"
    FROM categories c
    LEFT JOIN products p ON c.id = p.category_id
    GROUP BY c.id, c.name, c.icon
    ORDER BY "productCount" DESC;
  `);

  // 7. Real Sales Timeline (daily aggregations from orders)
  const salesTimelineRes = await query(`
    SELECT
      TO_CHAR(created_at, 'YYYY-MM-DD') AS date,
      TO_CHAR(created_at, 'Mon DD') AS label,
      COUNT(*)::int AS "orderCount",
      COALESCE(SUM(total_amount), 0)::numeric AS revenue
    FROM orders
    GROUP BY TO_CHAR(created_at, 'YYYY-MM-DD'), TO_CHAR(created_at, 'Mon DD')
    ORDER BY date ASC
    LIMIT 14;
  `);

  // 8. Total customer accounts
  const customersRes = await query("SELECT COUNT(*)::int AS count FROM users WHERE role = 'customer' OR role IS NULL;");
  const totalCustomers = customersRes.rows[0]?.count || 0;

  return {
    overview: {
      totalProducts: productMetrics.totalProducts,
      totalCategories,
      availableProducts: productMetrics.availableProducts,
      outOfStockProducts: productMetrics.outOfStockProducts,
      lowStockProducts: productMetrics.lowStockProducts,
      totalOrders: orderMetrics.totalOrders,
      totalRevenue: Number(orderMetrics.totalRevenue),
      confirmedOrders: orderMetrics.confirmedOrders,
      deliveredOrders: orderMetrics.deliveredOrders,
      totalCustomers,
    },
    salesTimeline: salesTimelineRes.rows.map((r) => ({
      ...r,
      revenue: Number(r.revenue),
    })),
    recentOrders: recentOrdersRes.rows.map((o) => ({
      ...o,
      totalAmount: Number(o.totalAmount),
    })),
    recentProducts: recentProductsRes.rows.map((p) => ({
      ...p,
      price: Number(p.price),
    })),
    categoryBreakdown: categoryBreakdownRes.rows,
  };
}

/**
 * Fetch all orders for administrator with items
 */
async function getAllOrders({ limit = 50, page = 1 } = {}) {
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 50));
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const offset = (pageNum - 1) * limitNum;

  const countRes = await query('SELECT COUNT(*)::int AS count FROM orders;');
  const totalCount = countRes.rows[0].count;

  const ordersRes = await query(
    `SELECT
       o.id,
       o.order_number AS "orderNumber",
       o.total_amount AS "totalAmount",
       o.status,
       o.shipping_name AS "shippingName",
       o.shipping_phone AS "shippingPhone",
       o.shipping_address AS "shippingAddress",
       o.payment_method AS "paymentMethod",
       o.created_at AS "createdAt",
       u.name AS "userName",
       u.email AS "userEmail"
     FROM orders o
     LEFT JOIN users u ON o.user_id = u.id
     ORDER BY o.id DESC
     LIMIT $1 OFFSET $2;`,
    [limitNum, offset]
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

  return {
    orders,
    pagination: {
      page: pageNum,
      limit: limitNum,
      totalCount,
      totalPages: Math.ceil(totalCount / limitNum) || 1,
    },
  };
}

/**
 * Update order status
 */
async function updateOrderStatus(orderId, status) {
  const allowed = ['Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];
  if (!allowed.includes(status)) {
    const err = new Error(`Invalid status. Allowed values: ${allowed.join(', ')}`);
    err.status = 400;
    throw err;
  }

  const res = await query(
    `UPDATE orders
     SET status = $1
     WHERE id = $2
     RETURNING id, order_number AS "orderNumber", status;`,
    [status, orderId]
  );

  return res.rows[0] || null;
}

module.exports = {
  getDashboardStats,
  getAllOrders,
  updateOrderStatus,
};
