const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });
const { pool } = require('../config/db');

async function migrateVariants() {
  const client = await pool.connect();
  try {
    console.log('--- Starting Size-Wise Product Variants Migration ---');
    await client.query('BEGIN');

    // 1. Create product_variants table
    await client.query(`
      CREATE TABLE IF NOT EXISTS product_variants (
        id SERIAL PRIMARY KEY,
        product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
        size VARCHAR(50) NOT NULL,
        price NUMERIC(10, 2) NOT NULL,
        old_price NUMERIC(10, 2),
        discount VARCHAR(50),
        stock_quantity INTEGER NOT NULL DEFAULT 50,
        is_active BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT unique_product_size UNIQUE (product_id, size)
      );
    `);
    console.log('✓ Created product_variants table');

    // 2. Create index on product_id
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_product_variants_product_id ON product_variants(product_id);
    `);
    console.log('✓ Created index on product_variants.product_id');

    // 3. Add variant_id to cart_items and order_items if not exists
    await client.query(`
      ALTER TABLE cart_items
      ADD COLUMN IF NOT EXISTS variant_id INTEGER REFERENCES product_variants(id) ON DELETE SET NULL;
    `);
    await client.query(`
      ALTER TABLE order_items
      ADD COLUMN IF NOT EXISTS variant_id INTEGER REFERENCES product_variants(id) ON DELETE SET NULL;
    `);
    console.log('✓ Added variant_id columns to cart_items and order_items');

    // 4. Fetch existing products to seed variants
    const prodsRes = await client.query('SELECT id, name, slug, price, old_price, discount, size, stock_quantity FROM products ORDER BY id;');
    const products = prodsRes.rows;

    const variantDefinitions = {
      'outdoor-coir-mat': [
        { size: 'Small', price: 299, old_price: 399, discount: '25% OFF', stock_quantity: 40 },
        { size: 'Medium', price: 350, old_price: 450, discount: '22% OFF', stock_quantity: 47 },
        { size: 'Large', price: 499, old_price: 649, discount: '23% OFF', stock_quantity: 35 },
        { size: 'Long', price: 699, old_price: 899, discount: '22% OFF', stock_quantity: 25 },
      ],
      'natural-coir-mat': [
        { size: 'Small', price: 320, old_price: 420, discount: '24% OFF', stock_quantity: 40 },
        { size: 'Medium', price: 390, old_price: 510, discount: '23% OFF', stock_quantity: 45 },
        { size: 'Large', price: 450, old_price: 599, discount: '25% OFF', stock_quantity: 50 },
        { size: 'Long', price: 599, old_price: 799, discount: '25% OFF', stock_quantity: 30 },
      ],
      'round-coir-mat': [
        { size: 'Small', price: 300, old_price: 399, discount: '25% OFF', stock_quantity: 49 },
        { size: 'Medium', price: 450, old_price: 599, discount: '25% OFF', stock_quantity: 30 },
        { size: 'Large', price: 620, old_price: 799, discount: '22% OFF', stock_quantity: 20 },
      ],
      'square-coir-mat': [
        { size: 'Small', price: 320, old_price: 420, discount: '24% OFF', stock_quantity: 45 },
        { size: 'Medium', price: 400, old_price: 520, discount: '23% OFF', stock_quantity: 50 },
        { size: 'Large', price: 580, old_price: 750, discount: '23% OFF', stock_quantity: 30 },
      ],
      'natural-coir-pot': [
        { size: 'Small', price: 180, old_price: 240, discount: '25% OFF', stock_quantity: 60 },
        { size: 'Medium', price: 250, old_price: 320, discount: '22% OFF', stock_quantity: 50 },
        { size: 'Large', price: 340, old_price: 440, discount: '23% OFF', stock_quantity: 40 },
        { size: 'Long', price: 450, old_price: 580, discount: '22% OFF', stock_quantity: 30 },
      ],
      'hanging-coir-pot': [
        { size: 'Small', price: 200, old_price: 280, discount: '28% OFF', stock_quantity: 50 },
        { size: 'Medium', price: 280, old_price: 370, discount: '24% OFF', stock_quantity: 45 },
        { size: 'Large', price: 360, old_price: 480, discount: '25% OFF', stock_quantity: 35 },
      ],
      'garden-coir-pot': [
        { size: 'Small', price: 220, old_price: 290, discount: '24% OFF', stock_quantity: 50 },
        { size: 'Medium', price: 270, old_price: 350, discount: '23% OFF', stock_quantity: 50 },
        { size: 'Large', price: 300, old_price: 390, discount: '23% OFF', stock_quantity: 50 },
      ],
      'large-coir-planter': [
        { size: 'Medium', price: 320, old_price: 420, discount: '24% OFF', stock_quantity: 45 },
        { size: 'Large', price: 400, old_price: 499, discount: '20% OFF', stock_quantity: 50 },
        { size: 'Long', price: 550, old_price: 699, discount: '21% OFF', stock_quantity: 25 },
      ],
      'natural-coir-roll': [
        { size: 'Small', price: 450, old_price: 580, discount: '22% OFF', stock_quantity: 40 },
        { size: 'Medium', price: 650, old_price: 800, discount: '19% OFF', stock_quantity: 50 },
        { size: 'Large', price: 950, old_price: 1200, discount: '21% OFF', stock_quantity: 35 },
        { size: 'Long', price: 1450, old_price: 1800, discount: '19% OFF', stock_quantity: 20 },
      ],
      'garden-coir-roll': [
        { size: 'Small', price: 390, old_price: 490, discount: '20% OFF', stock_quantity: 40 },
        { size: 'Medium', price: 550, old_price: 690, discount: '20% OFF', stock_quantity: 50 },
        { size: 'Large', price: 780, old_price: 990, discount: '21% OFF', stock_quantity: 30 },
      ],
      'small-coir-roll': [
        { size: 'Small', price: 350, old_price: 450, discount: '22% OFF', stock_quantity: 50 },
        { size: 'Medium', price: 480, old_price: 620, discount: '23% OFF', stock_quantity: 40 },
      ],
      'heavy-duty-coir-roll': [
        { size: 'Medium', price: 650, old_price: 850, discount: '23% OFF', stock_quantity: 35 },
        { size: 'Large', price: 850, old_price: 1100, discount: '23% OFF', stock_quantity: 50 },
        { size: 'Long', price: 1200, old_price: 1550, discount: '23% OFF', stock_quantity: 25 },
      ],
      'natural-coir-linear': [
        { size: 'Small', price: 420, old_price: 550, discount: '24% OFF', stock_quantity: 40 },
        { size: 'Medium', price: 520, old_price: 650, discount: '20% OFF', stock_quantity: 45 },
        { size: 'Large', price: 600, old_price: 750, discount: '20% OFF', stock_quantity: 50 },
      ],
      'garden-coir-linear': [
        { size: 'Small', price: 350, old_price: 450, discount: '22% OFF', stock_quantity: 40 },
        { size: 'Medium', price: 500, old_price: 620, discount: '19% OFF', stock_quantity: 50 },
        { size: 'Large', price: 650, old_price: 820, discount: '21% OFF', stock_quantity: 30 },
      ],
      'small-coir-linear': [
        { size: 'Small', price: 350, old_price: 430, discount: '19% OFF', stock_quantity: 50 },
        { size: 'Medium', price: 450, old_price: 560, discount: '20% OFF', stock_quantity: 40 },
      ],
      'heavy-duty-coir-linear': [
        { size: 'Medium', price: 620, old_price: 780, discount: '21% OFF', stock_quantity: 35 },
        { size: 'Large', price: 800, old_price: 999, discount: '20% OFF', stock_quantity: 50 },
        { size: 'Long', price: 1100, old_price: 1390, discount: '21% OFF', stock_quantity: 20 },
      ],
    };

    let totalVariantsCreated = 0;

    for (const prod of products) {
      // Find matching definition by slug or lowercase name
      const slugKey = prod.slug ? prod.slug.toLowerCase().replace(/-\d+$/, '') : '';
      const nameKey = prod.name ? prod.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') : '';

      const variants = variantDefinitions[slugKey] || variantDefinitions[nameKey];

      if (variants && variants.length > 0) {
        for (const v of variants) {
          await client.query(`
            INSERT INTO product_variants (product_id, size, price, old_price, discount, stock_quantity, is_active)
            VALUES ($1, $2, $3, $4, $5, $6, true)
            ON CONFLICT (product_id, size)
            DO UPDATE SET
              price = EXCLUDED.price,
              old_price = EXCLUDED.old_price,
              discount = EXCLUDED.discount,
              stock_quantity = EXCLUDED.stock_quantity,
              is_active = true;
          `, [prod.id, v.size, v.price, v.old_price, v.discount, v.stock_quantity]);
          totalVariantsCreated++;
        }

        // Also update product.price to the minimum variant price and update total stock_quantity
        const minPrice = Math.min(...variants.map(v => v.price));
        const totalStock = variants.reduce((sum, v) => sum + v.stock_quantity, 0);
        await client.query(`
          UPDATE products
          SET price = $1, stock_quantity = $2
          WHERE id = $3;
        `, [minPrice, totalStock, prod.id]);
      }
    }

    console.log(`✓ Seeded ${totalVariantsCreated} variants across multi-size products`);

    // 5. Link any existing cart items to their corresponding variant_id
    const linkCartRes = await client.query(`
      UPDATE cart_items ci
      SET variant_id = pv.id
      FROM product_variants pv
      WHERE ci.product_id = pv.product_id
        AND LOWER(TRIM(ci.size)) = LOWER(TRIM(pv.size))
        AND ci.variant_id IS NULL;
    `);
    console.log(`✓ Linked ${linkCartRes.rowCount} existing cart items to variants`);

    await client.query('COMMIT');
    console.log('--- Migration completed successfully! ---');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Migration failed:', err);
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

migrateVariants()
  .then(() => process.exit(0))
  .catch(() => process.exit(1));
