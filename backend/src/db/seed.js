const fs = require('fs');
const path = require('path');

// Ensure .env is loaded before pool initialization
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });
const { pool } = require('../config/db');

async function seedDatabase() {
  const client = await pool.connect();
  try {
    console.log('🌱 Starting GoGreen1 PostgreSQL database seeding...');
    await client.query('BEGIN');

    // 1. Read seed SQL
    const seedFilePath = path.resolve(__dirname, '../../../database/seed.sql');
    if (!fs.existsSync(seedFilePath)) {
      throw new Error(`Seed SQL file not found at: ${seedFilePath}`);
    }
    const seedSql = fs.readFileSync(seedFilePath, 'utf8');

    // 2. Execute idempotent seed SQL
    await client.query(seedSql);

    // 3. Clean up obsolete typo category 'coil-mat' if present
    const typoCheck = await client.query("SELECT id FROM categories WHERE slug = 'coil-mat'");
    if (typoCheck.rows.length > 0) {
      const coirMatsCat = await client.query("SELECT id FROM categories WHERE slug = 'coir-mats'");
      const newCatId = coirMatsCat.rows[0]?.id;
      if (newCatId) {
        await client.query("UPDATE products SET category_id = $1 WHERE category_id = $2", [newCatId, typoCheck.rows[0].id]);
        await client.query("DELETE FROM categories WHERE slug = 'coil-mat'");
        console.log("Migrated and removed obsolete 'coil-mat' category.");
      }
    }

    // 4. Clean up any legacy product with hardcoded Vite bundle image
    await client.query("UPDATE products SET image = '/uploads/products/coir-mat-1.jpg' WHERE image LIKE '/src/assets%'");
    await client.query("UPDATE products SET images = ARRAY['/uploads/products/coir-mat-1.jpg'] WHERE array_to_string(images, ',') LIKE '%/src/assets%'");

    await client.query('COMMIT');
    console.log('✅ Seed SQL executed and committed successfully.');

    // 5. Verification
    const categoriesRes = await client.query('SELECT COUNT(*)::int AS count FROM categories;');
    const productsRes = await client.query('SELECT COUNT(*)::int AS count FROM products;');
    const variantsRes = await client.query('SELECT COUNT(*)::int AS count FROM product_variants;');

    console.log(`\nVerified Database Records:`);
    console.log(`   ✓ Categories: ${categoriesRes.rows[0].count}`);
    console.log(`   ✓ Products:   ${productsRes.rows[0].count}`);
    console.log(`   ✓ Variants:   ${variantsRes.rows[0].count}\n`);

  } catch (err) {
    await client.query('ROLLBACK');
    console.error('❌ Database seeding failed:', err.message);
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

if (require.main === module) {
  seedDatabase()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
}

module.exports = { seedDatabase };
