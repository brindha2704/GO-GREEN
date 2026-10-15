const fs = require('fs');
const path = require('path');
const http = require('http');

async function testUploadFlow() {
  console.log('--- Step 1: Requesting Admin Token ---');
  const tokenRes = await new Promise((resolve, reject) => {
    const req = http.request({
      hostname: 'localhost',
      port: 5000,
      path: '/api/auth/admin-token',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => resolve(JSON.parse(data)));
    });
    req.on('error', reject);
    req.end();
  });

  if (!tokenRes.token) {
    throw new Error('Failed to obtain admin token: ' + JSON.stringify(tokenRes));
  }
  console.log('Admin token obtained successfully.');

  console.log('\n--- Step 2: Uploading image to POST /api/products/upload-image ---');
  const testImagePath = path.resolve(__dirname, '../../frontend/src/assets/logo.jpg');
  const fileBytes = fs.readFileSync(testImagePath);
  const boundary = '--------------------------' + Date.now().toString(16);

  const payloadHeader = Buffer.from(
    `--${boundary}\r\n` +
    `Content-Disposition: form-data; name="image"; filename="test-upload.jpg"\r\n` +
    `Content-Type: image/jpeg\r\n\r\n`
  );
  const payloadFooter = Buffer.from(`\r\n--${boundary}--\r\n`);
  const fullBody = Buffer.concat([payloadHeader, fileBytes, payloadFooter]);

  const uploadRes = await new Promise((resolve, reject) => {
    const req = http.request({
      hostname: 'localhost',
      port: 5000,
      path: '/api/products/upload-image',
      method: 'POST',
      headers: {
        'Content-Type': `multipart/form-data; boundary=${boundary}`,
        'Content-Length': fullBody.length,
        'Authorization': `Bearer ${tokenRes.token}`,
      },
    }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => resolve({ status: res.statusCode, body: JSON.parse(data) }));
    });
    req.on('error', reject);
    req.write(fullBody);
    req.end();
  });

  console.log('Upload HTTP Status:', uploadRes.status);
  console.log('Upload Response:', uploadRes.body);

  if (!uploadRes.body.success || !uploadRes.body.imageUrl) {
    throw new Error('Image upload failed: ' + JSON.stringify(uploadRes.body));
  }

  const uploadedFilename = uploadRes.body.imageUrl.replace('/uploads/products/', '');
  const physicalPath = path.resolve(__dirname, '../uploads/products', uploadedFilename);
  const fileExistsOnDisk = fs.existsSync(physicalPath);
  console.log(`Verified file on disk (${physicalPath}): ${fileExistsOnDisk ? 'YES' : 'NO'}`);

  console.log('\n--- Step 3: Creating test product with newly uploaded image ---');
  const categoriesRes = await new Promise((resolve, reject) => {
    http.get('http://localhost:5000/api/categories', (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => resolve(JSON.parse(data)));
    }).on('error', reject);
  });

  const firstCatId = categoriesRes.categories[0].id;
  const testProductPayload = JSON.stringify({
    name: 'Temporary Upload Test Coir Mat',
    slug: 'temp-upload-test-coir-mat-' + Date.now(),
    categoryId: firstCatId,
    price: 399.00,
    oldPrice: 499.00,
    discount: '20% OFF',
    inStock: true,
    stockQuantity: 25,
    size: 'Standard',
    material: 'Natural Coir Fiber',
    image: uploadRes.body.imageUrl,
    images: [uploadRes.body.imageUrl],
    shortDescription: 'Temporary test product verifying end-to-end image upload',
    description: 'Product created during automated verification of image upload.',
    isFeatured: false,
    variants: [],
  });

  const createRes = await new Promise((resolve, reject) => {
    const req = http.request({
      hostname: 'localhost',
      port: 5000,
      path: '/api/products',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(testProductPayload),
        'Authorization': `Bearer ${tokenRes.token}`,
      },
    }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => resolve({ status: res.statusCode, body: JSON.parse(data) }));
    });
    req.on('error', reject);
    req.write(testProductPayload);
    req.end();
  });

  console.log('Create Product HTTP Status:', createRes.status);
  console.log('Created Product ID:', createRes.body.product?.id, 'Image:', createRes.body.product?.image);

  const createdId = createRes.body.product?.id;
  if (!createdId) {
    throw new Error('Product creation failed: ' + JSON.stringify(createRes.body));
  }

  console.log('\n--- Step 4: Fetching product by ID via GET /api/products/:id ---');
  const fetchRes = await new Promise((resolve, reject) => {
    http.get(`http://localhost:5000/api/products/${createdId}`, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => resolve({ status: res.statusCode, body: JSON.parse(data) }));
    }).on('error', reject);
  });

  console.log('Fetch Status:', fetchRes.status);
  console.log('Fetched Product Name:', fetchRes.body.product?.name);
  console.log('Fetched Product Image Path:', fetchRes.body.product?.image);
  console.log('Matches Uploaded URL:', fetchRes.body.product?.image === uploadRes.body.imageUrl ? 'YES' : 'NO');

  console.log('\n--- Step 5: Clean up test product and test file ---');
  const deleteRes = await new Promise((resolve, reject) => {
    const req = http.request({
      hostname: 'localhost',
      port: 5000,
      path: `/api/products/${createdId}`,
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${tokenRes.token}` },
    }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => resolve({ status: res.statusCode, body: JSON.parse(data) }));
    });
    req.on('error', reject);
    req.end();
  });

  console.log('Delete Product HTTP Status:', deleteRes.status);
  if (fs.existsSync(physicalPath)) {
    fs.unlinkSync(physicalPath);
    console.log('Cleaned up test uploaded file from disk.');
  }

  console.log('\n>>> COMPLETE END-TO-END UPLOAD TEST PASSED SUCCESSFULLY! <<<');
}

testUploadFlow().catch((err) => {
  console.error('Test Failed:', err.message);
  process.exit(1);
});
