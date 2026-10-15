const fs = require('fs');
const path = require('path');
const { pool, query } = require('../src/config/db');

async function runSeed() {
  const client = await pool.connect();
  try {
    console.log('Connecting to PostgreSQL database...');
    await client.query('BEGIN');

    // 1. Read seed SQL
    const seedFilePath = path.resolve(__dirname, '../../database/seed.sql');
    const seedSql = fs.readFileSync(seedFilePath, 'utf8');

    // 2. Execute seed script
    console.log('Executing seed SQL...');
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

    // 4. Also clean up any legacy product with hardcoded Vite bundle image
    await client.query("UPDATE products SET image = '/uploads/products/coir-mat-1.jpg' WHERE image LIKE '/src/assets%'");
    await client.query("UPDATE products SET images = ARRAY['/uploads/products/coir-mat-1.jpg'] WHERE array_to_string(images, ',') LIKE '%/src/assets%'");

    await client.query('COMMIT');
    console.log('Seed executed successfully!');

    // 5. Verify records
    const categoriesRes = await client.query('SELECT id, name, slug, icon, image FROM categories ORDER BY id ASC');
    console.log(`\n--- Verified Categories (${categoriesRes.rows.length}) ---`);
    categoriesRes.rows.forEach(c => console.log(`[${c.id}] ${c.name} (slug: ${c.slug}, icon: ${c.icon})`));

    const productsRes = await client.query('SELECT id, name, slug, category_id, price, in_stock, is_featured, image FROM products ORDER BY id ASC');
    console.log(`\n--- Verified Products (${productsRes.rows.length}) ---`);
    productsRes.rows.forEach(p => console.log(`[${p.id}] ${p.name} | CatID: ${p.category_id} | ₹${p.price} | Stock: ${p.in_stock} | Featured: ${p.is_featured} | Image: ${p.image}`));

    const variantsRes = await client.query('SELECT count(*) FROM product_variants');
    console.log(`\nTotal Product Variants: ${variantsRes.rows[0].count}`);

  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Error executing seed:', err.message);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

runSeed();
