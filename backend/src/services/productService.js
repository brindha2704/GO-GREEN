const path = require('path');
const fs = require('fs');
const { query } = require('../config/db');

/**
 * Fetch paginated and filtered products from PostgreSQL
 */
async function getProducts({
  category,
  search,
  minPrice,
  maxPrice,
  sort,
  page = 1,
  limit = 8,
}) {
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 8));
  const offset = (pageNum - 1) * limitNum;

  const whereClauses = [];
  const params = [];
  let paramIndex = 1;

  // Filter by Category (robust: supports canonical slug, aliases, and prefix)
  if (category && category.trim()) {
    const catTrimmed = category.trim();
    let normalized = catTrimmed.toLowerCase();
    if (normalized === 'coir-mat') normalized = 'coir-mats';
    else if (normalized === 'coir-roll') normalized = 'coir-rolls';
    else if (normalized === 'coir-linear') normalized = 'coir-linear-products';

    whereClauses.push(
      `(c.slug ILIKE $${paramIndex} OR c.slug ILIKE $${paramIndex + 1} OR c.name ILIKE $${paramIndex} OR c.slug ILIKE $${paramIndex + 2})`
    );
    params.push(catTrimmed);
    params.push(`${catTrimmed}%`);
    params.push(normalized);
    paramIndex += 3;
  }

  // Filter by Search Query
  if (search && search.trim()) {
    const searchTerm = `%${search.trim()}%`;
    whereClauses.push(
      `(p.name ILIKE $${paramIndex} OR p.description ILIKE $${paramIndex} OR p.short_description ILIKE $${paramIndex})`
    );
    params.push(searchTerm);
    paramIndex++;
  }

  // Filter by Price Range
  if (minPrice !== undefined && minPrice !== '' && !isNaN(Number(minPrice))) {
    whereClauses.push(`p.price >= $${paramIndex}`);
    params.push(Number(minPrice));
    paramIndex++;
  }
  if (maxPrice !== undefined && maxPrice !== '' && !isNaN(Number(maxPrice))) {
    whereClauses.push(`p.price <= $${paramIndex}`);
    params.push(Number(maxPrice));
    paramIndex++;
  }

  const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';

  let orderSql = 'ORDER BY p.id ASC';
  switch (sort) {
    case 'price_asc':
      orderSql = 'ORDER BY p.price ASC, p.id ASC';
      break;
    case 'price_desc':
      orderSql = 'ORDER BY p.price DESC, p.id ASC';
      break;
    case 'name_asc':
      orderSql = 'ORDER BY p.name ASC';
      break;
    case 'name_desc':
      orderSql = 'ORDER BY p.name DESC';
      break;
    case 'rating_desc':
      orderSql = 'ORDER BY p.rating DESC, p.id ASC';
      break;
    case 'newest':
      orderSql = 'ORDER BY p.created_at DESC, p.id DESC';
      break;
    default:
      orderSql = 'ORDER BY p.id ASC';
  }

  // 1. Total matching count
  const countQuery = `
    SELECT COUNT(*)::int AS total
    FROM products p
    LEFT JOIN categories c ON p.category_id = c.id
    ${whereSql};
  `;
  const countResult = await query(countQuery, params);
  const totalCount = countResult.rows[0].total;

  // 2. Fetch page items
  const dataParams = [...params, limitNum, offset];
  const dataQuery = `
    SELECT
      p.id,
      p.name,
      p.slug,
      p.price,
      p.old_price AS "oldPrice",
      p.discount,
      p.length,
      p.breadth,
      p.size,
      p.type,
      p.shape,
      p.material,
      p.image,
      p.images,
      p.short_description AS "shortDescription",
      p.description,
      p.rating,
      p.reviews_count AS "reviewsCount",
      p.in_stock AS "inStock",
      p.stock_quantity AS "stockQuantity",
      p.is_featured AS "isFeatured",
      p.created_at AS "createdAt",
      c.id AS "categoryId",
      c.name AS "categoryName",
      c.slug AS "categorySlug"
    FROM products p
    LEFT JOIN categories c ON p.category_id = c.id
    ${whereSql}
    ${orderSql}
    LIMIT $${paramIndex} OFFSET $${paramIndex + 1};
  `;
  const dataResult = await query(dataQuery, dataParams);
  const totalPages = Math.ceil(totalCount / limitNum) || 1;

  const productRows = dataResult.rows;
  if (productRows.length > 0) {
    const pIds = productRows.map((p) => p.id);
    const variantsRes = await query(
      `SELECT id, product_id AS "productId", size, price, old_price AS "oldPrice", discount, stock_quantity AS "stockQuantity", is_active AS "isActive"
       FROM product_variants
       WHERE product_id = ANY($1::int[]) AND is_active = true
       ORDER BY price ASC, id ASC;`,
      [pIds]
    );

    const variantsByProduct = {};
    for (const v of variantsRes.rows) {
      if (!variantsByProduct[v.productId]) {
        variantsByProduct[v.productId] = [];
      }
      variantsByProduct[v.productId].push({
        id: v.id,
        productId: v.productId,
        size: v.size,
        price: Number(v.price),
        oldPrice: v.oldPrice !== null && v.oldPrice !== undefined ? Number(v.oldPrice) : null,
        discount: v.discount || null,
        stockQuantity: parseInt(v.stockQuantity, 10) || 0,
        isActive: Boolean(v.isActive),
      });
    }

    for (const p of productRows) {
      const vars = variantsByProduct[p.id] || [];
      p.variants = vars;
      p.hasVariants = vars.length > 0;
      if (vars.length > 0) {
        const prices = vars.map((v) => v.price);
        p.minPrice = Math.min(...prices);
        p.maxPrice = Math.max(...prices);
      } else {
        const base = Number(p.price);
        p.minPrice = base;
        p.maxPrice = base;
      }
    }
  }

  return {
    products: productRows,
    pagination: {
      page: pageNum,
      limit: limitNum,
      totalCount,
      totalPages,
      hasNextPage: pageNum < totalPages,
      hasPrevPage: pageNum > 1,
    },
  };
}

/**
 * Fetch a single product by numeric ID
 */
async function getProductById(id) {
  const productQuery = `
    SELECT
      p.id,
      p.name,
      p.slug,
      p.price,
      p.old_price AS "oldPrice",
      p.discount,
      p.length,
      p.breadth,
      p.size,
      p.type,
      p.shape,
      p.material,
      p.image,
      p.images,
      p.short_description AS "shortDescription",
      p.description,
      p.rating,
      p.reviews_count AS "reviewsCount",
      p.in_stock AS "inStock",
      p.stock_quantity AS "stockQuantity",
      p.is_featured AS "isFeatured",
      p.created_at AS "createdAt",
      c.id AS "categoryId",
      c.name AS "categoryName",
      c.slug AS "categorySlug"
    FROM products p
    LEFT JOIN categories c ON p.category_id = c.id
    WHERE p.id = $1;
  `;
  const result = await query(productQuery, [id]);
  const product = result.rows[0] || null;
  if (!product) return null;

  const variantsRes = await query(
    `SELECT id, product_id AS "productId", size, price, old_price AS "oldPrice", discount, stock_quantity AS "stockQuantity", is_active AS "isActive"
     FROM product_variants
     WHERE product_id = $1 AND is_active = true
     ORDER BY price ASC, id ASC;`,
    [id]
  );

  const vars = variantsRes.rows.map((v) => ({
    id: v.id,
    productId: v.productId,
    size: v.size,
    price: Number(v.price),
    oldPrice: v.oldPrice !== null && v.oldPrice !== undefined ? Number(v.oldPrice) : null,
    discount: v.discount || null,
    stockQuantity: parseInt(v.stockQuantity, 10) || 0,
    isActive: Boolean(v.isActive),
  }));

  product.variants = vars;
  product.hasVariants = vars.length > 0;
  if (vars.length > 0) {
    const prices = vars.map((v) => v.price);
    product.minPrice = Math.min(...prices);
    product.maxPrice = Math.max(...prices);
  } else {
    const base = Number(product.price);
    product.minPrice = base;
    product.maxPrice = base;
  }

  return product;
}

/**
 * Admin: Create a new product in PostgreSQL
 */
async function createProduct(data) {
  const {
    name,
    slug,
    categoryId,
    price,
    oldPrice,
    discount,
    description,
    shortDescription,
    length,
    breadth,
    size,
    type,
    shape,
    material = 'Natural Coir Fiber',
    image = '/uploads/products/coir-mat-1.jpg',
    images = [],
    rating = 4.5,
    reviewsCount = 0,
    inStock,
    stockQuantity,
    isFeatured = false,
  } = data || {};

  const initialStock = stockQuantity !== undefined ? Math.max(0, parseInt(stockQuantity, 10)) : 50;
  const effectiveInStock = inStock !== undefined ? Boolean(inStock) : (initialStock > 0);

  let productSlug = slug || name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  const existingSlugCheck = await query('SELECT id FROM products WHERE slug = $1', [productSlug]);
  if (existingSlugCheck.rows.length > 0) {
    productSlug = `${productSlug}-${Date.now().toString().slice(-4)}`;
  }
  let imagesArray = [];
  if (Array.isArray(images) && images.length > 0) {
    imagesArray = images.filter(Boolean).slice(0, 5);
  } else if (image && typeof image === 'string' && image.trim()) {
    imagesArray = [image.trim()];
  } else {
    imagesArray = ['/uploads/products/coir-mat-1.jpg'];
  }
  const primaryImage = imagesArray[0] || image || '/uploads/products/coir-mat-1.jpg';

  const insertQuery = `
    INSERT INTO products (
      name, slug, category_id, price, old_price, discount,
      description, short_description, length, breadth, size,
      type, shape, material, image, images, rating,
      reviews_count, in_stock, stock_quantity, is_featured
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21)
    RETURNING id;
  `;

  const insertResult = await query(insertQuery, [
    name,
    productSlug,
    categoryId || null,
    price,
    oldPrice || null,
    discount || null,
    description || '',
    shortDescription || '',
    length || null,
    breadth || null,
    size || 'Standard',
    type || 'Eco Product',
    shape || 'Custom',
    material,
    primaryImage,
    imagesArray,
    rating,
    reviewsCount,
    effectiveInStock,
    initialStock,
    isFeatured,
  ]);

  const createdId = insertResult.rows[0].id;

  // Insert variants if provided
  if (Array.isArray(data.variants) && data.variants.length > 0) {
    const validVariants = data.variants.filter((v) => v && v.size && v.price !== undefined && !isNaN(Number(v.price)));
    for (const v of validVariants) {
      await query(
        `INSERT INTO product_variants (product_id, size, price, old_price, discount, stock_quantity, is_active)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         ON CONFLICT (product_id, size)
         DO UPDATE SET
           price = EXCLUDED.price,
           old_price = EXCLUDED.old_price,
           discount = EXCLUDED.discount,
           stock_quantity = EXCLUDED.stock_quantity,
           is_active = EXCLUDED.is_active;`,
        [
          createdId,
          v.size.trim(),
          Number(v.price),
          v.oldPrice !== undefined && v.oldPrice !== null && v.oldPrice !== '' ? Number(v.oldPrice) : null,
          v.discount || null,
          v.stockQuantity !== undefined ? Math.max(0, parseInt(v.stockQuantity, 10)) : 50,
          v.isActive !== undefined ? Boolean(v.isActive) : true,
        ]
      );
    }

    if (validVariants.length > 0) {
      const minP = Math.min(...validVariants.map((v) => Number(v.price)));
      const sumStock = validVariants.reduce((sum, v) => sum + (parseInt(v.stockQuantity, 10) || 50), 0);
      await query(
        'UPDATE products SET price = $1, stock_quantity = $2, in_stock = ($2 > 0) WHERE id = $3;',
        [minP, sumStock, createdId]
      );
    }
  }

  return getProductById(createdId);
}

/**
 * Admin: Update an existing product in PostgreSQL
 */
async function updateProduct(id, data) {
  const existing = await getProductById(id);
  if (!existing) return null;

  const updatedName = data.name !== undefined ? data.name : existing.name;
  const updatedSlug = data.slug !== undefined ? data.slug : existing.slug;
  const updatedCategoryId = data.categoryId !== undefined ? data.categoryId : existing.categoryId;
  const updatedPrice = data.price !== undefined ? Number(data.price) : Number(existing.price);
  const updatedOldPrice = data.oldPrice !== undefined ? (data.oldPrice ? Number(data.oldPrice) : null) : existing.oldPrice;
  const updatedDiscount = data.discount !== undefined ? data.discount : existing.discount;
  const updatedDesc = data.description !== undefined ? data.description : existing.description;
  const updatedShortDesc = data.shortDescription !== undefined ? data.shortDescription : existing.shortDescription;
  const updatedLength = data.length !== undefined ? data.length : existing.length;
  const updatedBreadth = data.breadth !== undefined ? data.breadth : existing.breadth;
  const updatedSize = data.size !== undefined ? data.size : existing.size;
  const updatedType = data.type !== undefined ? data.type : existing.type;
  const updatedShape = data.shape !== undefined ? data.shape : existing.shape;
  const updatedMaterial = data.material !== undefined ? data.material : existing.material;
  let updatedImages;
  if (data.images !== undefined) {
    if (Array.isArray(data.images)) {
      updatedImages = data.images.filter(Boolean).slice(0, 5);
    } else if (typeof data.images === 'string' && data.images.trim()) {
      updatedImages = [data.images.trim()];
    } else {
      updatedImages = [];
    }
  } else {
    updatedImages = Array.isArray(existing.images) && existing.images.length > 0
      ? existing.images.filter(Boolean).slice(0, 5)
      : (existing.image ? [existing.image] : []);
  }

  let updatedImage;
  if (data.image !== undefined && data.image) {
    updatedImage = data.image;
  } else if (updatedImages.length > 0) {
    updatedImage = updatedImages[0];
  } else {
    updatedImage = existing.image || '/uploads/products/coir-mat-1.jpg';
  }

  if (updatedImages.length === 0 && updatedImage) {
    updatedImages = [updatedImage];
  }
  if (updatedImages.length > 0 && !data.image) {
    updatedImage = updatedImages[0];
  }

  const updatedRating = data.rating !== undefined ? Number(data.rating) : existing.rating;
  const updatedReviewsCount = data.reviewsCount !== undefined ? parseInt(data.reviewsCount, 10) : existing.reviewsCount;
  const updatedStockQuantity = data.stockQuantity !== undefined ? Math.max(0, parseInt(data.stockQuantity, 10)) : (existing.stockQuantity ?? 50);
  const updatedInStock = data.inStock !== undefined ? Boolean(data.inStock) : (updatedStockQuantity > 0 ? existing.inStock : false);
  const updatedIsFeatured = data.isFeatured !== undefined ? Boolean(data.isFeatured) : existing.isFeatured;

  const updateQuery = `
    UPDATE products SET
      name = $1,
      slug = $2,
      category_id = $3,
      price = $4,
      old_price = $5,
      discount = $6,
      description = $7,
      short_description = $8,
      length = $9,
      breadth = $10,
      size = $11,
      type = $12,
      shape = $13,
      material = $14,
      image = $15,
      images = $16,
      rating = $17,
      reviews_count = $18,
      in_stock = $19,
      stock_quantity = $20,
      is_featured = $21
    WHERE id = $22
    RETURNING id;
  `;

  await query(updateQuery, [
    updatedName,
    updatedSlug,
    updatedCategoryId,
    updatedPrice,
    updatedOldPrice,
    updatedDiscount,
    updatedDesc,
    updatedShortDesc,
    updatedLength,
    updatedBreadth,
    updatedSize,
    updatedType,
    updatedShape,
    updatedMaterial,
    updatedImage,
    updatedImages,
    updatedRating,
    updatedReviewsCount,
    updatedInStock,
    updatedStockQuantity,
    updatedIsFeatured,
    id,
  ]);

  // Clean up any images that were removed during edit if orphaned
  const keptImages = new Set([updatedImage, ...updatedImages]);
  if (Array.isArray(existing.images)) {
    for (const oldImg of existing.images) {
      if (oldImg && !keptImages.has(oldImg) && oldImg.startsWith('/uploads/products/')) {
        await deleteUploadedImageIfOrphan(oldImg);
      }
    }
  }
  if (existing.image && !keptImages.has(existing.image) && existing.image.startsWith('/uploads/products/')) {
    await deleteUploadedImageIfOrphan(existing.image);
  }

  // Handle variants if provided
  if (Array.isArray(data.variants)) {
    const existingVariantsRes = await query(
      'SELECT id, size FROM product_variants WHERE product_id = $1;',
      [id]
    );
    const existingMap = new Map(existingVariantsRes.rows.map((r) => [r.id, r]));
    const keptVariantIds = [];

    for (const v of data.variants) {
      if (!v || !v.size || v.price === undefined || isNaN(Number(v.price))) continue;
      const vSize = v.size.trim();
      const vPrice = Number(v.price);
      const vOldPrice = v.oldPrice !== undefined && v.oldPrice !== null && v.oldPrice !== '' ? Number(v.oldPrice) : null;
      const vDiscount = v.discount || null;
      const vStock = v.stockQuantity !== undefined ? Math.max(0, parseInt(v.stockQuantity, 10)) : 50;
      const vActive = v.isActive !== undefined ? Boolean(v.isActive) : true;

      if (v.id && existingMap.has(v.id)) {
        await query(
          `UPDATE product_variants
           SET size = $1, price = $2, old_price = $3, discount = $4, stock_quantity = $5, is_active = $6
           WHERE id = $7 AND product_id = $8;`,
          [vSize, vPrice, vOldPrice, vDiscount, vStock, vActive, v.id, id]
        );
        keptVariantIds.push(v.id);
      } else {
        const insRes = await query(
          `INSERT INTO product_variants (product_id, size, price, old_price, discount, stock_quantity, is_active)
           VALUES ($1, $2, $3, $4, $5, $6, $7)
           ON CONFLICT (product_id, size)
           DO UPDATE SET
             price = EXCLUDED.price,
             old_price = EXCLUDED.old_price,
             discount = EXCLUDED.discount,
             stock_quantity = EXCLUDED.stock_quantity,
             is_active = EXCLUDED.is_active
           RETURNING id;`,
          [id, vSize, vPrice, vOldPrice, vDiscount, vStock, vActive]
        );
        keptVariantIds.push(insRes.rows[0].id);
      }
    }

    if (keptVariantIds.length > 0) {
      await query(
        `DELETE FROM product_variants WHERE product_id = $1 AND id NOT IN (${keptVariantIds.map((_, i) => `$${i + 2}`).join(',')});`,
        [id, ...keptVariantIds]
      );
    } else {
      await query('DELETE FROM product_variants WHERE product_id = $1;', [id]);
    }

    // Sync base product price and stock quantity with active variants
    const currentVariantsRes = await query(
      'SELECT price, stock_quantity FROM product_variants WHERE product_id = $1 AND is_active = true;',
      [id]
    );
    if (currentVariantsRes.rows.length > 0) {
      const minP = Math.min(...currentVariantsRes.rows.map((r) => Number(r.price)));
      const sumStock = currentVariantsRes.rows.reduce((sum, r) => sum + (parseInt(r.stock_quantity, 10) || 0), 0);
      await query(
        'UPDATE products SET price = $1, stock_quantity = $2, in_stock = ($2 > 0) WHERE id = $3;',
        [minP, sumStock, id]
      );
    }
  }

  return getProductById(id);
}

/**
 * Safely removes an uploaded image file if it is not referenced by any product
 */
async function deleteUploadedImageIfOrphan(imageUrl) {
  if (!imageUrl || typeof imageUrl !== 'string' || !imageUrl.startsWith('/uploads/products/')) {
    return false;
  }

  // Check if image is referenced in products table
  const checkRes = await query(
    'SELECT id FROM products WHERE image = $1 OR $1 = ANY(images) LIMIT 1;',
    [imageUrl]
  );
  if (checkRes.rows.length > 0) {
    // In use by another product, do not delete
    return false;
  }

  const filename = path.basename(imageUrl);
  if (filename.startsWith('coir-')) {
    // Preserve static seeded coir images
    return false;
  }
  const fullPath = path.resolve(__dirname, '../../uploads/products', filename);
  if (fs.existsSync(fullPath)) {
    try {
      fs.unlinkSync(fullPath);
      return true;
    } catch (err) {
      console.error(`Failed to unlink orphaned image ${fullPath}:`, err.message);
      return false;
    }
  }
  return false;
}

/**
 * Admin: Delete a product from PostgreSQL
 */
async function deleteProduct(id) {
  const existing = await getProductById(id);
  if (!existing) return null;

  await query('DELETE FROM products WHERE id = $1;', [id]);

  // Clean up uploaded image if not referenced by any other product
  if (existing.image && existing.image.startsWith('/uploads/products/')) {
    await deleteUploadedImageIfOrphan(existing.image);
  }
  if (Array.isArray(existing.images)) {
    for (const img of existing.images) {
      if (img && img.startsWith('/uploads/products/')) {
        await deleteUploadedImageIfOrphan(img);
      }
    }
  }

  return existing;
}

module.exports = {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  deleteUploadedImageIfOrphan,
};
