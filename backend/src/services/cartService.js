const { query } = require('../config/db');

/**
 * Get active user cart with computed subtotals and grand total
 */
async function getUserCart(userId) {
  const cartQuery = `
    SELECT
      ci.id,
      ci.product_id AS "productId",
      ci.variant_id AS "variantId",
      ci.size,
      ci.quantity,
      ci.created_at AS "createdAt",
      ci.updated_at AS "updatedAt",
      p.name,
      p.price AS "basePrice",
      p.image,
      p.in_stock AS "inStock",
      p.stock_quantity AS "stockQuantity",
      pv.id AS "matchedVariantId",
      pv.price AS "variantPrice",
      pv.old_price AS "variantOldPrice",
      pv.discount AS "variantDiscount",
      pv.stock_quantity AS "variantStockQuantity",
      pv.is_active AS "variantIsActive"
    FROM cart_items ci
    JOIN products p ON ci.product_id = p.id
    LEFT JOIN product_variants pv ON (
      ci.variant_id = pv.id OR (ci.variant_id IS NULL AND pv.product_id = ci.product_id AND LOWER(TRIM(pv.size)) = LOWER(TRIM(ci.size)) AND pv.is_active = true)
    )
    WHERE ci.user_id = $1
    ORDER BY ci.id ASC;
  `;
  const result = await query(cartQuery, [userId]);

  // Fetch all active variants for products currently in user's cart
  const productIds = [...new Set(result.rows.map((r) => r.productId))];
  const variantsByProduct = {};

  if (productIds.length > 0) {
    const varsRes = await query(
      `SELECT id, product_id AS "productId", size, price, old_price AS "oldPrice", discount, stock_quantity AS "stockQuantity"
       FROM product_variants
       WHERE product_id = ANY($1::int[]) AND is_active = true
       ORDER BY price ASC, id ASC;`,
      [productIds]
    );
    for (const v of varsRes.rows) {
      if (!variantsByProduct[v.productId]) {
        variantsByProduct[v.productId] = [];
      }
      variantsByProduct[v.productId].push({
        id: v.id,
        size: v.size,
        price: Number(v.price),
        oldPrice: v.oldPrice !== null && v.oldPrice !== undefined ? Number(v.oldPrice) : null,
        discount: v.discount || null,
        stockQuantity: parseInt(v.stockQuantity, 10) || 0,
      });
    }
  }

  let total = 0;
  let itemCount = 0;

  const items = result.rows.map((row) => {
    // Authoritative size-specific price from product_variants if available, falling back to base price
    const hasVariantPrice = row.variantPrice !== null && row.variantPrice !== undefined;
    const priceNum = hasVariantPrice ? Number(row.variantPrice) : Number(row.basePrice);

    // Authoritative size-specific stock
    const availableStock = row.variantStockQuantity !== null && row.variantStockQuantity !== undefined
      ? parseInt(row.variantStockQuantity, 10)
      : (row.stockQuantity !== null && row.stockQuantity !== undefined ? parseInt(row.stockQuantity, 10) : (row.inStock ? 50 : 0));

    const subtotal = Math.round(priceNum * row.quantity * 100) / 100;
    total += subtotal;
    itemCount += row.quantity;

    const productVariants = variantsByProduct[row.productId] || [];

    return {
      id: row.id,
      productId: row.productId,
      variantId: row.variantId || row.matchedVariantId || null,
      name: row.name,
      image: row.image,
      size: row.size || 'Standard',
      price: priceNum,
      oldPrice: row.variantOldPrice !== null && row.variantOldPrice !== undefined ? Number(row.variantOldPrice) : null,
      discount: row.variantDiscount || null,
      quantity: row.quantity,
      subtotal,
      inStock: row.inStock && availableStock > 0,
      stockQuantity: availableStock,
      availableVariants: productVariants,
    };
  });

  total = Math.round(total * 100) / 100;

  return {
    items,
    itemCount,
    total,
  };
}

/**
 * Add product to cart with size-specific pricing and stock validation
 */
async function addToCart(userId, { productId, quantity = 1, size, variantId }) {
  const prodIdNum = parseInt(productId, 10);
  if (isNaN(prodIdNum) || prodIdNum <= 0) {
    const err = new Error('Invalid productId. It must be a positive integer.');
    err.status = 400;
    throw err;
  }

  const qtyNum = parseInt(quantity, 10);
  if (isNaN(qtyNum) || qtyNum <= 0) {
    const err = new Error('Invalid quantity. Quantity must be a positive integer greater than 0.');
    err.status = 400;
    throw err;
  }

  const prodRes = await query(
    'SELECT id, name, price, old_price AS "oldPrice", discount, image, size, in_stock AS "inStock", stock_quantity AS "stockQuantity" FROM products WHERE id = $1;',
    [prodIdNum]
  );

  if (prodRes.rows.length === 0) {
    const err = new Error(`Product with ID ${prodIdNum} does not exist.`);
    err.status = 404;
    throw err;
  }

  const product = prodRes.rows[0];

  // Resolve size variant from PostgreSQL
  let variant = null;
  if (variantId) {
    const vRes = await query(
      'SELECT id, product_id, size, price, old_price, discount, stock_quantity, is_active FROM product_variants WHERE id = $1 AND product_id = $2;',
      [parseInt(variantId, 10), prodIdNum]
    );
    if (vRes.rows.length > 0) {
      variant = vRes.rows[0];
    }
  }

  if (!variant && size && typeof size === 'string' && size.trim()) {
    const vRes = await query(
      'SELECT id, product_id, size, price, old_price, discount, stock_quantity, is_active FROM product_variants WHERE product_id = $1 AND LOWER(TRIM(size)) = LOWER(TRIM($2)) AND is_active = true LIMIT 1;',
      [prodIdNum, size.trim()]
    );
    if (vRes.rows.length > 0) {
      variant = vRes.rows[0];
    }
  }

  // Fallback to first active variant if product has variants but size wasn't specified
  if (!variant && (!size || !size.trim())) {
    const vRes = await query(
      'SELECT id, product_id, size, price, old_price, discount, stock_quantity, is_active FROM product_variants WHERE product_id = $1 AND is_active = true ORDER BY price ASC LIMIT 1;',
      [prodIdNum]
    );
    if (vRes.rows.length > 0) {
      variant = vRes.rows[0];
    }
  }

  let finalVariantId = null;
  let selectedSize = 'Standard';
  let unitPrice = Number(product.price);
  let availableStock = product.stockQuantity !== null && product.stockQuantity !== undefined
    ? parseInt(product.stockQuantity, 10)
    : (product.inStock ? 50 : 0);

  if (variant) {
    finalVariantId = variant.id;
    selectedSize = variant.size;
    unitPrice = Number(variant.price);
    availableStock = variant.stock_quantity !== null && variant.stock_quantity !== undefined
      ? parseInt(variant.stock_quantity, 10)
      : 50;
  } else {
    selectedSize = size && typeof size === 'string' && size.trim()
      ? size.trim()
      : (product.size || 'Standard');
  }

  if (availableStock <= 0 || !product.inStock) {
    const err = new Error(`Size "${selectedSize}" for "${product.name}" is currently out of stock.`);
    err.status = 400;
    throw err;
  }

  // Check if cart item already exists for user + product + size/variant
  const existingRes = await query(
    `SELECT id, quantity, variant_id
     FROM cart_items
     WHERE user_id = $1 AND product_id = $2 AND (
       (variant_id IS NOT NULL AND variant_id = $3) OR
       (LOWER(TRIM(size)) = LOWER(TRIM($4)))
     )
     ORDER BY id ASC
     LIMIT 1;`,
    [userId, prodIdNum, finalVariantId, selectedSize]
  );

  const currentInCart = existingRes.rows.length > 0 ? existingRes.rows[0].quantity : 0;
  if (currentInCart + qtyNum > availableStock) {
    const err = new Error(
      `Cannot add ${qtyNum} unit(s). Only ${availableStock} unit(s) available for "${product.name} (${selectedSize})" (${currentInCart} already in your cart).`
    );
    err.status = 400;
    throw err;
  }

  let cartItem;
  if (existingRes.rows.length > 0) {
    const existingId = existingRes.rows[0].id;
    const updateRes = await query(
      `UPDATE cart_items
       SET quantity = quantity + $1, variant_id = COALESCE($2, variant_id), size = $3, updated_at = CURRENT_TIMESTAMP
       WHERE id = $4
       RETURNING id, user_id AS "userId", product_id AS "productId", variant_id AS "variantId", size, quantity, updated_at AS "updatedAt";`,
      [qtyNum, finalVariantId, selectedSize, existingId]
    );
    cartItem = updateRes.rows[0];
  } else {
    const insertRes = await query(
      `INSERT INTO cart_items (user_id, product_id, variant_id, size, quantity)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, user_id AS "userId", product_id AS "productId", variant_id AS "variantId", size, quantity, created_at AS "createdAt";`,
      [userId, prodIdNum, finalVariantId, selectedSize, qtyNum]
    );
    cartItem = insertRes.rows[0];
  }

  const subtotal = Math.round(unitPrice * cartItem.quantity * 100) / 100;

  return {
    id: cartItem.id,
    productId: cartItem.productId,
    variantId: cartItem.variantId,
    name: product.name,
    image: product.image,
    size: cartItem.size,
    price: unitPrice,
    quantity: cartItem.quantity,
    subtotal,
  };
}

/**
 * Update cart item quantity or size with dynamic variant price adjustment
 */
async function updateCartItem(userId, cartItemId, { quantity, size, variantId }) {
  const itemId = parseInt(cartItemId, 10);
  if (isNaN(itemId) || itemId <= 0) {
    const err = new Error('Invalid cart item ID.');
    err.status = 400;
    throw err;
  }

  if (quantity === undefined && size === undefined && variantId === undefined) {
    const err = new Error('Please provide at least quantity, size, or variantId to update.');
    err.status = 400;
    throw err;
  }

  const itemRes = await query(
    `SELECT ci.id, ci.user_id, ci.product_id, ci.variant_id, ci.size, ci.quantity,
            p.name, p.price AS "basePrice", p.image, p.in_stock AS "inStock", p.stock_quantity AS "baseStock"
     FROM cart_items ci
     JOIN products p ON ci.product_id = p.id
     WHERE ci.id = $1 AND ci.user_id = $2;`,
    [itemId, userId]
  );

  if (itemRes.rows.length === 0) {
    const err = new Error('Cart item not found or does not belong to you.');
    err.status = 404;
    throw err;
  }

  const existingItem = itemRes.rows[0];
  const prodId = existingItem.product_id;

  let targetSize = existingItem.size;
  let targetVariantId = existingItem.variant_id;
  let targetPrice = Number(existingItem.basePrice);
  let availableStock = existingItem.baseStock !== null ? parseInt(existingItem.baseStock, 10) : 50;

  // Resolve target variant if size or variantId was specified
  let variant = null;
  if (variantId) {
    const vRes = await query(
      'SELECT id, product_id, size, price, old_price, discount, stock_quantity, is_active FROM product_variants WHERE id = $1 AND product_id = $2;',
      [parseInt(variantId, 10), prodId]
    );
    if (vRes.rows.length > 0) {
      variant = vRes.rows[0];
    }
  } else if (size !== undefined && typeof size === 'string' && size.trim()) {
    const vRes = await query(
      'SELECT id, product_id, size, price, old_price, discount, stock_quantity, is_active FROM product_variants WHERE product_id = $1 AND LOWER(TRIM(size)) = LOWER(TRIM($2)) AND is_active = true LIMIT 1;',
      [prodId, size.trim()]
    );
    if (vRes.rows.length > 0) {
      variant = vRes.rows[0];
    } else {
      targetSize = size.trim();
    }
  }

  if (variant) {
    targetVariantId = variant.id;
    targetSize = variant.size;
    targetPrice = Number(variant.price);
    availableStock = variant.stock_quantity !== null ? parseInt(variant.stock_quantity, 10) : 50;
  } else if (targetVariantId) {
    // Keep existing variant price and stock if not changed
    const vRes = await query('SELECT price, stock_quantity FROM product_variants WHERE id = $1;', [targetVariantId]);
    if (vRes.rows.length > 0) {
      targetPrice = Number(vRes.rows[0].price);
      availableStock = vRes.rows[0].stock_quantity !== null ? parseInt(vRes.rows[0].stock_quantity, 10) : 50;
    }
  }

  let newQuantity = existingItem.quantity;
  if (quantity !== undefined) {
    const q = parseInt(quantity, 10);
    if (isNaN(q) || q <= 0) {
      const err = new Error('Quantity must be a positive integer greater than 0.');
      err.status = 400;
      throw err;
    }
    newQuantity = q;
  }

  if (newQuantity > availableStock) {
    const err = new Error(`Only ${availableStock} unit(s) available in stock for "${existingItem.name} (${targetSize})".`);
    err.status = 400;
    throw err;
  }

  // If size changed, check if another item with that size/variant is already in the cart
  if (targetSize !== existingItem.size || (targetVariantId && targetVariantId !== existingItem.variant_id)) {
    const conflictRes = await query(
      `SELECT id, quantity
       FROM cart_items
       WHERE user_id = $1 AND product_id = $2 AND id != $3 AND (
         (variant_id IS NOT NULL AND variant_id = $4) OR
         (LOWER(TRIM(size)) = LOWER(TRIM($5)))
       )
       LIMIT 1;`,
      [userId, prodId, itemId, targetVariantId, targetSize]
    );

    if (conflictRes.rows.length > 0) {
      const conflictItem = conflictRes.rows[0];
      const mergedQty = Math.min(availableStock, conflictItem.quantity + newQuantity);
      // Merge into the conflict item and delete the current item
      await query(
        `UPDATE cart_items
         SET quantity = $1, variant_id = $2, size = $3, updated_at = CURRENT_TIMESTAMP
         WHERE id = $4;`,
        [mergedQty, targetVariantId, targetSize, conflictItem.id]
      );
      await query('DELETE FROM cart_items WHERE id = $1;', [itemId]);

      const subtotal = Math.round(targetPrice * mergedQty * 100) / 100;
      return {
        id: conflictItem.id,
        productId: prodId,
        variantId: targetVariantId,
        name: existingItem.name,
        image: existingItem.image,
        size: targetSize,
        price: targetPrice,
        quantity: mergedQty,
        subtotal,
      };
    }
  }

  const updateRes = await query(
    `UPDATE cart_items
     SET quantity = $1, size = $2, variant_id = $3, updated_at = CURRENT_TIMESTAMP
     WHERE id = $4 AND user_id = $5
     RETURNING id, product_id AS "productId", variant_id AS "variantId", size, quantity, updated_at AS "updatedAt";`,
    [newQuantity, targetSize, targetVariantId, itemId, userId]
  );

  const updatedItem = updateRes.rows[0];
  const subtotal = Math.round(targetPrice * updatedItem.quantity * 100) / 100;

  return {
    id: updatedItem.id,
    productId: updatedItem.productId,
    variantId: updatedItem.variantId,
    name: existingItem.name,
    image: existingItem.image,
    size: updatedItem.size,
    price: targetPrice,
    quantity: updatedItem.quantity,
    subtotal,
  };
}

/**
 * Remove an item from the cart
 */
async function removeCartItem(userId, cartItemId) {
  const itemId = parseInt(cartItemId, 10);
  if (isNaN(itemId) || itemId <= 0) {
    const err = new Error('Invalid cart item ID.');
    err.status = 400;
    throw err;
  }

  const deleteRes = await query(
    `DELETE FROM cart_items
     WHERE id = $1 AND user_id = $2
     RETURNING id;`,
    [itemId, userId]
  );

  if (deleteRes.rows.length === 0) {
    const err = new Error('Cart item not found or does not belong to you.');
    err.status = 404;
    throw err;
  }

  return itemId;
}

module.exports = {
  getUserCart,
  addToCart,
  updateCartItem,
  removeCartItem,
};
