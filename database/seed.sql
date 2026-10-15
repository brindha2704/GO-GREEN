-- ============================================================
-- GO-GREEN 1 SHOP - Seed Data (PostgreSQL)
-- Compatible with pgAdmin 4, psql, and node-postgres
-- ============================================================

-- 1. Insert / Upsert Categories
INSERT INTO categories (name, slug, description, icon, image) VALUES
  ('Coir Mats', 'coir-mats', 'Eco-friendly, durable natural coir entrance and door mats.', '🌿', '/uploads/products/coir-mat-1.jpg'),
  ('Coir Pots', 'coir-pots', '100% biodegradable coir plant pots and nursery containers.', '🪴', '/uploads/products/coir-pot-1.jpg'),
  ('Coir Rolls', 'coir-rolls', 'High density coir rolls for erosion control and garden ground cover.', '🌾', '/uploads/products/coir-roll-1.jpg'),
  ('Coir Linear Products', 'coir-linear-products', 'Coir plant climbing poles, creepers, and heavy-duty natural rope.', '🎋', '/uploads/products/coir-linear-1.jpg')
ON CONFLICT (slug) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  icon = EXCLUDED.icon,
  image = EXCLUDED.image;

-- 2. Insert / Upsert Realistic Products (linked by category slug)
-- Category 1: Coir Mats
INSERT INTO products (
  name, slug, category_id, price, old_price, discount,
  description, short_description,
  length, breadth, size, type, shape, material,
  image, images, rating, reviews_count, in_stock, stock_quantity, is_featured
) VALUES
(
  'Natural Coir Door Mat',
  'natural-coir-door-mat',
  (SELECT id FROM categories WHERE slug = 'coir-mats'),
  399.00, 499.00, '20% OFF',
  'Handcrafted from dense, coarse natural coconut coir bristles designed to trap dirt, moisture, and debris before it enters your home. Long-lasting, weather-resistant, and 100% eco-friendly with non-slip backing.',
  'Classic 100% natural coconut fiber door mat with anti-skid rubber backing.',
  '60 cm', '40 cm', 'Standard (60x40 cm)', 'Door Mat', 'Rectangular', 'Natural Coir Fiber',
  '/uploads/products/coir-mat-1.jpg',
  ARRAY['/uploads/products/coir-mat-1.jpg', '/uploads/products/coir-mat-2.jpg'],
  4.8, 24, TRUE, 65, TRUE
),
(
  'Heavy-Duty Coir Entrance Mat',
  'heavy-duty-coir-entrance-mat',
  (SELECT id FROM categories WHERE slug = 'coir-mats'),
  699.00, 899.00, '22% OFF',
  'Engineered for high-traffic zones, this extra-thick heavy-duty coir entrance mat withstands harsh outdoor weather while keeping interiors spotless. Reinforced with durable non-slip backing.',
  'Extra-thick 22mm tufted coir entrance mat for high-traffic commercial & residential doorways.',
  '75 cm', '45 cm', 'Large (75x45 cm)', 'Entrance Mat', 'Rectangular', 'Natural Coir Fiber',
  '/uploads/products/coir-mat-2.jpg',
  ARRAY['/uploads/products/coir-mat-2.jpg', '/uploads/products/coir-mat-1.jpg'],
  4.7, 18, TRUE, 45, TRUE
),
(
  'Printed Coir Welcome Mat',
  'printed-coir-welcome-mat',
  (SELECT id FROM categories WHERE slug = 'coir-mats'),
  499.00, 649.00, '23% OFF',
  'Add a warm, sustainable touch to your entryway with this beautifully printed Welcome coir mat. High bristle density catches dirt effectively while greeting visitors with eco-friendly charm.',
  'Warm decorative Welcome greeting printed with fade-resistant eco-friendly dyes.',
  '60 cm', '40 cm', 'Standard (60x40 cm)', 'Door Mat', 'Rectangular', 'Natural Coir Fiber',
  '/uploads/products/coir-mat-3.jpg',
  ARRAY['/uploads/products/coir-mat-3.jpg'],
  4.9, 32, TRUE, 50, TRUE
),
(
  'Geometric Border Coir Mat',
  'geometric-border-coir-mat',
  (SELECT id FROM categories WHERE slug = 'coir-mats'),
  449.00, 599.00, '25% OFF',
  'Combines elegant modern home aesthetics with superior scraping efficiency. Mold-resistant, easy to clean by simply shaking or brushing.',
  'Modern aesthetic geometric border pattern on premium natural coir.',
  '60 cm', '40 cm', 'Standard (60x40 cm)', 'Door Mat', 'Rectangular', 'Natural Coir Fiber',
  '/uploads/products/coir-mat-4.jpg',
  ARRAY['/uploads/products/coir-mat-4.jpg'],
  4.6, 15, TRUE, 35, FALSE
),

-- Category 2: Coir Pots
(
  'Eco-Friendly Coir Plant Pot',
  'eco-friendly-coir-plant-pot',
  (SELECT id FROM categories WHERE slug = 'coir-pots'),
  199.00, 250.00, '20% OFF',
  'Say goodbye to plastic nursery bags. These 100% biodegradable coir pots allow plant roots to breathe freely and prevent root circling. When ready, plant the entire pot directly into soil.',
  '100% biodegradable coir planter pot that enriches soil as plants grow.',
  '15 cm', '15 cm', 'Medium (6 inch)', 'Plant Pot', 'Round', 'Biodegradable Coir & Natural Latex',
  '/uploads/products/coir-pot-1.jpg',
  ARRAY['/uploads/products/coir-pot-1.jpg', '/uploads/products/coir-pot-2.jpg'],
  4.9, 29, TRUE, 100, TRUE
),
(
  'Round Coir Nursery Pot',
  'round-coir-nursery-pot',
  (SELECT id FROM categories WHERE slug = 'coir-pots'),
  149.00, 199.00, '25% OFF',
  'Encourages air-pruning of roots to create robust root systems for vigorous garden transplants. Excellent water retention reduces watering frequency.',
  'Ideal starter pots for seedlings, herbs, and indoor plants with optimal aeration.',
  '12 cm', '12 cm', 'Small (4 inch)', 'Nursery Pot', 'Round', 'Biodegradable Coir',
  '/uploads/products/coir-pot-2.jpg',
  ARRAY['/uploads/products/coir-pot-2.jpg'],
  4.7, 21, TRUE, 80, FALSE
),
(
  'Biodegradable Coir Planter Basket',
  'biodegradable-coir-planter-basket',
  (SELECT id FROM categories WHERE slug = 'coir-pots'),
  349.00, 449.00, '22% OFF',
  'Designed for balconies, verandas, and hanging gardens. The breathable coir liner ensures healthy moisture balance and prevents root rot while lending a rustic organic beauty.',
  'Hanging-ready decorative coir planter basket with superior drainage.',
  '25 cm', '25 cm', 'Large (10 inch)', 'Hanging Basket', 'Bowl', 'Molded Coir Fiber',
  '/uploads/products/coir-pot-3.jpg',
  ARRAY['/uploads/products/coir-pot-3.jpg'],
  4.8, 14, TRUE, 45, TRUE
),
(
  'Compact Coir Seedling Cups (Pack of 10)',
  'compact-coir-seedling-cups',
  (SELECT id FROM categories WHERE slug = 'coir-pots'),
  249.00, 320.00, '22% OFF',
  'Perfect for starting tomatoes, peppers, flowering annuals, and microgreens. Plant directly into garden beds without root shock.',
  'Convenient 10-pack seedling coir cups for organic vegetable and flower starts.',
  '8 cm', '8 cm', 'Pack of 10 (3 inch)', 'Seedling Cup', 'Conical', 'Biodegradable Coir',
  '/uploads/products/coir-pot-4.jpg',
  ARRAY['/uploads/products/coir-pot-4.jpg'],
  4.8, 19, TRUE, 70, FALSE
),

-- Category 3: Coir Rolls
(
  'Coir Garden Mesh Roll',
  'coir-garden-mesh-roll',
  (SELECT id FROM categories WHERE slug = 'coir-rolls'),
  899.00, 1199.00, '25% OFF',
  'High-tensile woven open-mesh coir geotextile matting. Shields topsoil from water and wind runoff while giving establishing vegetation a strong holding structure. Naturally biodegrades into humus after 3-5 years.',
  'Woven organic coir geotextile mesh for soil retention, weed suppression, and embankment stabilization.',
  '5 m', '1 m', '5m x 1m', 'Mesh Roll', 'Roll', 'Woven Coir Yarn',
  '/uploads/products/coir-roll-1.jpg',
  ARRAY['/uploads/products/coir-roll-1.jpg', '/uploads/products/coir-roll-2.jpg'],
  4.9, 12, TRUE, 30, TRUE
),
(
  'Heavy-Duty Erosion Control Coir Roll',
  'heavy-duty-erosion-control-coir-roll',
  (SELECT id FROM categories WHERE slug = 'coir-rolls'),
  1299.00, 1699.00, '24% OFF',
  'Specially engineered for slope restoration, highway banks, riverfronts, and construction site stabilization. Provides 100% natural organic erosion mitigation.',
  'Dense 700 GSM coir erosion blanket for steep slopes, riverbanks, and civil engineering.',
  '10 m', '1 m', '10m x 1m', 'Erosion Blanket', 'Roll', 'High-Density Coir Matrix',
  '/uploads/products/coir-roll-2.jpg',
  ARRAY['/uploads/products/coir-roll-2.jpg'],
  4.8, 16, TRUE, 25, TRUE
),
(
  'Coir Mulch Mat Roll',
  'coir-mulch-mat-roll',
  (SELECT id FROM categories WHERE slug = 'coir-rolls'),
  749.00, 950.00, '21% OFF',
  'Lays down cleanly in garden beds, tree basins, and orchards to suppress invasive weeds without chemical herbicides while locking in soil moisture.',
  'Non-woven needle-punched coir mulch blanket for moisture conservation and weed barrier.',
  '5 m', '0.8 m', '5m x 0.8m', 'Mulch Roll', 'Roll', 'Needle-punched Coir',
  '/uploads/products/coir-roll-3.jpg',
  ARRAY['/uploads/products/coir-roll-3.jpg'],
  4.7, 8, TRUE, 35, FALSE
),

-- Category 4: Coir Linear Products
(
  'Coir Plant Climber Pole / Linear Support',
  'coir-plant-climber-pole',
  (SELECT id FROM categories WHERE slug = 'coir-linear-products'),
  299.00, 399.00, '25% OFF',
  'Wrapped in organic coir fiber that mimics natural rainforest tree bark. Aerial roots easily cling to the fibrous texture, supporting faster growth and larger foliage on climbing indoor plants.',
  'Natural coir moss pole alternative providing sturdy aerial root anchorage for monstera & pothos.',
  '90 cm', '5 cm', '3 Feet (90 cm)', 'Plant Pole', 'Cylindrical', 'Natural Coir & Treated Wood Core',
  '/uploads/products/coir-linear-1.jpg',
  ARRAY['/uploads/products/coir-linear-1.jpg', '/uploads/products/coir-linear-2.jpg'],
  4.9, 41, TRUE, 90, TRUE
),
(
  'Coir Rope / Twine Linear Roll',
  'coir-rope-twine-linear-roll',
  (SELECT id FROM categories WHERE slug = 'coir-linear-products'),
  349.00, 450.00, '22% OFF',
  'Biodegradable, weather-resistant natural coir twine. Gentle on plant stems yet tough enough for trellises, hop fields, garden staking, and decorative packaging.',
  'Strong 2-ply twisted coir cordage for agricultural tying, horticulture, and rustic crafts.',
  '100 m', '6 mm', '100m Spool', 'Twine / Rope', 'Spool', '2-Ply Twisted Coir Yarn',
  '/uploads/products/coir-linear-2.jpg',
  ARRAY['/uploads/products/coir-linear-2.jpg'],
  4.8, 22, TRUE, 60, TRUE
),
(
  'Coir Creeper Support Netting',
  'coir-creeper-support-netting',
  (SELECT id FROM categories WHERE slug = 'coir-linear-products'),
  449.00, 580.00, '23% OFF',
  'Sustainable vertical gardening trellis netting made from 100% natural coir cord. Supports heavy fruit and vine yields without cutting into tender plant stems.',
  'Heavy-duty linear coir lattice netting for climbing vegetables, beans, peas, and flowering vines.',
  '4 m', '2 m', '4m x 2m', 'Linear Netting', 'Mesh Sheet', 'Natural Coir Cordage',
  '/uploads/products/coir-linear-3.jpg',
  ARRAY['/uploads/products/coir-linear-3.jpg'],
  4.7, 11, TRUE, 40, FALSE
)
ON CONFLICT (slug) DO UPDATE SET
  name = EXCLUDED.name,
  category_id = EXCLUDED.category_id,
  price = EXCLUDED.price,
  old_price = EXCLUDED.old_price,
  discount = EXCLUDED.discount,
  description = EXCLUDED.description,
  short_description = EXCLUDED.short_description,
  length = EXCLUDED.length,
  breadth = EXCLUDED.breadth,
  size = EXCLUDED.size,
  type = EXCLUDED.type,
  shape = EXCLUDED.shape,
  material = EXCLUDED.material,
  image = EXCLUDED.image,
  images = EXCLUDED.images,
  rating = EXCLUDED.rating,
  reviews_count = EXCLUDED.reviews_count,
  in_stock = EXCLUDED.in_stock,
  stock_quantity = EXCLUDED.stock_quantity,
  is_featured = EXCLUDED.is_featured;

-- 3. Insert Product Variants for Multi-size Products
INSERT INTO product_variants (product_id, size, price, old_price, discount, stock_quantity, is_active)
VALUES
  ((SELECT id FROM products WHERE slug = 'natural-coir-door-mat'), 'Standard (60x40 cm)', 399.00, 499.00, '20% OFF', 40, TRUE),
  ((SELECT id FROM products WHERE slug = 'natural-coir-door-mat'), 'Large (75x45 cm)', 549.00, 699.00, '21% OFF', 25, TRUE),
  ((SELECT id FROM products WHERE slug = 'heavy-duty-coir-entrance-mat'), 'Large (75x45 cm)', 699.00, 899.00, '22% OFF', 30, TRUE),
  ((SELECT id FROM products WHERE slug = 'heavy-duty-coir-entrance-mat'), 'Extra Large (90x60 cm)', 999.00, 1299.00, '23% OFF', 15, TRUE),
  ((SELECT id FROM products WHERE slug = 'eco-friendly-coir-plant-pot'), '4 Inch (Pack of 5)', 199.00, 250.00, '20% OFF', 60, TRUE),
  ((SELECT id FROM products WHERE slug = 'eco-friendly-coir-plant-pot'), '6 Inch (Pack of 3)', 279.00, 350.00, '20% OFF', 40, TRUE),
  ((SELECT id FROM products WHERE slug = 'coir-garden-mesh-roll'), '5m x 1m Roll', 899.00, 1199.00, '25% OFF', 20, TRUE),
  ((SELECT id FROM products WHERE slug = 'coir-garden-mesh-roll'), '10m x 1m Roll', 1599.00, 2199.00, '27% OFF', 10, TRUE),
  ((SELECT id FROM products WHERE slug = 'coir-plant-climber-pole'), '2 Feet (60 cm)', 229.00, 299.00, '23% OFF', 45, TRUE),
  ((SELECT id FROM products WHERE slug = 'coir-plant-climber-pole'), '3 Feet (90 cm)', 299.00, 399.00, '25% OFF', 45, TRUE)
ON CONFLICT (product_id, size) DO UPDATE SET
  price = EXCLUDED.price,
  old_price = EXCLUDED.old_price,
  discount = EXCLUDED.discount,
  stock_quantity = EXCLUDED.stock_quantity,
  is_active = EXCLUDED.is_active;

-- Synchronize sequence values
SELECT setval('categories_id_seq', (SELECT COALESCE(MAX(id), 1) FROM categories));
SELECT setval('products_id_seq', (SELECT COALESCE(MAX(id), 1) FROM products));
SELECT setval('product_variants_id_seq', (SELECT COALESCE(MAX(id), 1) FROM product_variants));
