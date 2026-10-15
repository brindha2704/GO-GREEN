const RAW_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';
const CLEAN_BASE_URL = RAW_BASE_URL.replace(/\/+$/, '');
export const API_BASE = CLEAN_BASE_URL.endsWith('/api') ? CLEAN_BASE_URL : `${CLEAN_BASE_URL}/api`;
export const API_ORIGIN = CLEAN_BASE_URL.replace(/\/api$/, '');

const TOKEN_KEY = 'gogreen_jwt_token';
const ADMIN_TOKEN_KEY = 'gogreen_admin_jwt_token';

/**
 * Customer JWT token helpers
 */
export function getAuthToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setAuthToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

/**
 * Administrator JWT token helpers
 */
export function getAdminToken() {
  return localStorage.getItem(ADMIN_TOKEN_KEY);
}

export function setAdminToken(token) {
  if (token) {
    localStorage.setItem(ADMIN_TOKEN_KEY, token);
  } else {
    localStorage.removeItem(ADMIN_TOKEN_KEY);
  }
}

/**
 * Ensures a valid demo customer token exists for development/testing
 */
export async function ensureAuthToken() {
  let token = getAuthToken();
  if (token) return token;

  try {
    const res = await fetch(`${API_BASE}/auth/demo-token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role: 'customer' }),
    });
    if (!res.ok) throw new Error('Failed to obtain customer demo authentication token.');
    const data = await res.json();
    if (data.token) {
      setAuthToken(data.token);
      return data.token;
    }
  } catch (err) {
    console.error('Error in ensureAuthToken:', err);
  }
  return null;
}

/**
 * Checks if a JWT token exists, has role 'admin', and is not expired
 */
export function isTokenValidAdmin(token) {
  if (!token || typeof token !== 'string') return false;
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return false;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const jsonStr = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    const payload = JSON.parse(jsonStr);
    const role = (payload.role || '').toLowerCase();
    if (role !== 'admin' && !payload.isAdmin) return false;
    if (payload.exp && Date.now() >= payload.exp * 1000 - 30000) return false;
    return true;
  } catch {
    return false;
  }
}

/**
 * Ensures a valid admin token exists for the admin panel
 */
export async function ensureAdminToken(forceRefresh = false) {
  if (!forceRefresh) {
    const token = getAdminToken();
    if (token && isTokenValidAdmin(token)) return token;
  }

  try {
    const res = await fetch(`${API_BASE}/auth/admin-token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    });
    if (!res.ok) throw new Error('Failed to obtain administrator demo authentication token.');
    const data = await res.json();
    if (data.token) {
      setAdminToken(data.token);
      return data.token;
    }
  } catch (err) {
    console.error('Error in ensureAdminToken:', err);
  }
  return null;
}

// Native Cross-Tab Synchronization (BroadcastChannel with localStorage storage-event fallback)
let syncChannel = null;
if (typeof window !== 'undefined' && typeof BroadcastChannel !== 'undefined') {
  try {
    syncChannel = new BroadcastChannel('gogreen_cross_tab_sync');
    syncChannel.onmessage = (event) => {
      const { type, detail } = event.data || {};
      if (type === 'products-changed') {
        window.dispatchEvent(new CustomEvent('gogreen:products-changed', { detail }));
      } else if (type === 'categories-changed') {
        window.dispatchEvent(new CustomEvent('gogreen:categories-changed', { detail }));
      }
    };
  } catch {
    syncChannel = null;
  }
}

// Storage event fallback for cross-tab sync in all browsers
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key === 'gogreen_cross_tab_event' && e.newValue) {
      try {
        const { type, detail } = JSON.parse(e.newValue);
        if (type === 'products-changed') {
          window.dispatchEvent(new CustomEvent('gogreen:products-changed', { detail }));
        } else if (type === 'categories-changed') {
          window.dispatchEvent(new CustomEvent('gogreen:categories-changed', { detail }));
        }
      } catch {
        // ignore parse error
      }
    }
  });
}

/**
 * Dispatches an event across same tab AND other tabs so customer and admin views update instantly
 */
export function notifyProductChange(changeInfo) {
  if (typeof window !== 'undefined') {
    // 1. Same-tab components
    window.dispatchEvent(new CustomEvent('gogreen:products-changed', { detail: changeInfo }));

    // 2. Cross-tab BroadcastChannel
    if (syncChannel) {
      try {
        syncChannel.postMessage({ type: 'products-changed', detail: changeInfo });
      } catch {
        // BroadcastChannel delivery error ignored
      }
    }

    // 3. Cross-tab localStorage fallback
    try {
      localStorage.setItem(
        'gogreen_cross_tab_event',
        JSON.stringify({ type: 'products-changed', detail: changeInfo, timestamp: Date.now() })
      );
    } catch {
      // LocalStorage access denied or quota exceeded
    }
  }
}

export function notifyCategoryChange(changeInfo) {
  if (typeof window !== 'undefined') {
    // 1. Same-tab components
    window.dispatchEvent(new CustomEvent('gogreen:categories-changed', { detail: changeInfo }));

    // 2. Cross-tab BroadcastChannel
    if (syncChannel) {
      try {
        syncChannel.postMessage({ type: 'categories-changed', detail: changeInfo });
      } catch {
        // BroadcastChannel delivery error ignored
      }
    }

    // 3. Cross-tab localStorage fallback
    try {
      localStorage.setItem(
        'gogreen_cross_tab_event',
        JSON.stringify({ type: 'categories-changed', detail: changeInfo, timestamp: Date.now() })
      );
    } catch {
      // LocalStorage access denied or quota exceeded
    }
  }
}

/**
 * Internal fetch wrapper that attaches headers and handles status codes
 */
async function apiRequest(endpoint, options = {}, requiresAuth = false, useAdminAuth = false) {
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  if (useAdminAuth) {
    let token = getAdminToken();
    if (!token) {
      token = await ensureAdminToken();
    }
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
  } else if (requiresAuth) {
    let token = getAuthToken();
    if (!token) {
      token = await ensureAuthToken();
    }
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
  }

  const url = `${API_BASE}${endpoint}`;
  const response = await fetch(url, { ...options, headers });

  let data;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const message = (data && data.error) || (data && data.message) || `HTTP error ${response.status}`;
    const error = new Error(message);
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}

/* ============================================================
   HEALTH CHECK API
============================================================ */
export async function fetchHealth() {
  return apiRequest('/health');
}

/* ============================================================
   AUTH / PROFILE API
============================================================ */
export async function fetchCurrentUser() {
  const data = await apiRequest('/auth/me', { method: 'GET' }, true);
  return data.user;
}

/* ============================================================
   CATEGORIES API
============================================================ */
export async function fetchCategories() {
  const data = await apiRequest('/categories');
  return data.categories || [];
}

export async function createCategoryApi(categoryData) {
  const res = await apiRequest(
    '/categories',
    {
      method: 'POST',
      body: JSON.stringify(categoryData),
    },
    false,
    true // admin token
  );
  notifyCategoryChange({ action: 'create', category: res.category });
  return res.category;
}

export async function updateCategoryApi(id, categoryData) {
  const res = await apiRequest(
    `/categories/${id}`,
    {
      method: 'PUT',
      body: JSON.stringify(categoryData),
    },
    false,
    true // admin token
  );
  notifyCategoryChange({ action: 'update', category: res.category });
  return res.category;
}

export async function deleteCategoryApi(id, force = false) {
  const endpoint = force ? `/categories/${id}?force=true` : `/categories/${id}`;
  const res = await apiRequest(
    endpoint,
    {
      method: 'DELETE',
    },
    false,
    true // admin token
  );
  notifyCategoryChange({ action: 'delete', categoryId: id });
  return res;
}

/* ============================================================
   ADMIN DASHBOARD & ORDERS APIS
============================================================ */
export async function fetchAdminStats() {
  const data = await apiRequest('/admin/stats', { method: 'GET' }, false, true);
  return data.stats;
}

export async function fetchAdminOrders(params = {}) {
  const query = new URLSearchParams();
  if (params.page) query.append('page', params.page);
  if (params.limit) query.append('limit', params.limit);
  const endpoint = query.toString() ? `/admin/orders?${query.toString()}` : '/admin/orders';
  return apiRequest(endpoint, { method: 'GET' }, false, true);
}

export async function updateOrderStatusApi(orderId, status) {
  return apiRequest(
    `/admin/orders/${orderId}/status`,
    {
      method: 'PUT',
      body: JSON.stringify({ status }),
    },
    false,
    true
  );
}

/* ============================================================
   PRODUCTS API (CUSTOMER CATALOG)
============================================================ */
export async function fetchProducts(params = {}) {
  const query = new URLSearchParams();

  if (params.category) query.append('category', params.category);
  if (params.search) query.append('search', params.search);
  if (params.minPrice !== undefined && params.minPrice !== '') query.append('minPrice', params.minPrice);
  if (params.maxPrice !== undefined && params.maxPrice !== '') query.append('maxPrice', params.maxPrice);
  if (params.sort) query.append('sort', params.sort);
  if (params.page) query.append('page', params.page);
  if (params.limit) query.append('limit', params.limit);

  const queryString = query.toString();
  const endpoint = queryString ? `/products?${queryString}` : '/products';
  return apiRequest(endpoint);
}

export async function fetchProductById(id) {
  const data = await apiRequest(`/products/${id}`);
  return data.product;
}

/* ============================================================
   ADMIN PRODUCT MANAGEMENT APIS (JWT PROTECTED)
============================================================ */
export async function createProductApi(productData) {
  const res = await apiRequest(
    '/products',
    {
      method: 'POST',
      body: JSON.stringify(productData),
    },
    false,
    true // use admin token
  );
  notifyProductChange({ action: 'create', product: res.product });
  return res.product;
}

export async function updateProductApi(id, productData) {
  const res = await apiRequest(
    `/products/${id}`,
    {
      method: 'PUT',
      body: JSON.stringify(productData),
    },
    false,
    true // use admin token
  );
  notifyProductChange({ action: 'update', product: res.product });
  return res.product;
}

export async function deleteProductApi(id) {
  const res = await apiRequest(
    `/products/${id}`,
    {
      method: 'DELETE',
    },
    false,
    true // use admin token
  );
  notifyProductChange({ action: 'delete', productId: id });
  return res;
}

/**
 * Upload a product image file (multipart/form-data) with admin JWT authorization
 * @param {File} file
 * @returns {Promise<{ success: boolean, imageUrl: string, filename: string }>}
 */
export async function uploadProductImageApi(file) {
  if (!file) {
    throw new Error('No image file selected.');
  }

  // Pre-validate file type on frontend for user convenience
  const allowedMimeTypes = ['image/jpeg', 'image/jpg', 'image/pjpeg', 'image/jfif', 'image/png', 'image/x-png', 'image/webp'];
  const ext = (file.name ? file.name.split('.').pop() : '').toLowerCase();
  const allowedExtensions = ['jpg', 'jpeg', 'png', 'webp'];

  const mimeValid = file.type ? allowedMimeTypes.includes(file.type.toLowerCase()) : false;
  const extValid = allowedExtensions.includes(ext);

  if (!mimeValid && !extValid) {
    throw new Error('Unsupported image format. Please select a JPG, PNG, or WebP image.');
  }

  let adminToken = await ensureAdminToken();

  const createFormData = () => {
    const fd = new FormData();
    fd.append('image', file);
    return fd;
  };

  const headers = {};
  if (adminToken) {
    headers['Authorization'] = `Bearer ${adminToken}`;
  }
  // Note: Do NOT set Content-Type header so browser automatically sets multipart/form-data boundary

  const url = `${API_BASE}/products/upload-image`;
  let response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers,
      body: createFormData(),
    });
  } catch (netErr) {
    throw new Error(`Cannot connect to backend server at ${API_BASE}. Please ensure backend is running.`, { cause: netErr });
  }

  // Handle 401 Unauthorized or 403 Forbidden with automatic admin token refresh and retry
  if (response.status === 401 || response.status === 403) {
    setAdminToken(null);
    const freshToken = await ensureAdminToken(true);
    if (freshToken) {
      headers['Authorization'] = `Bearer ${freshToken}`;
      try {
        response = await fetch(url, {
          method: 'POST',
          headers,
          body: createFormData(), // Brand new unconsumed FormData stream
        });
      } catch (retryNetErr) {
        throw new Error(`Cannot connect to backend server at ${API_BASE}.`, { cause: retryNetErr });
      }
    }
  }

  let data;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const errorMsg = data?.error || data?.message || `Image upload failed (HTTP ${response.status})`;
    const error = new Error(errorMsg);
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}

/**
 * Upload multiple product image files (multipart/form-data) with admin JWT authorization (up to 5 images)
 * @param {File[]|FileList} files
 * @returns {Promise<{ success: boolean, imageUrls: string[], filenames: string[], imageUrl: string }>}
 */
export async function uploadProductImagesApi(files) {
  const fileArray = Array.from(files || []).filter(Boolean);
  if (fileArray.length === 0) {
    throw new Error('No image files selected.');
  }

  if (fileArray.length > 5) {
    throw new Error('You can upload a maximum of 5 images per product.');
  }

  // Pre-validate file types on frontend for user convenience
  const allowedMimeTypes = ['image/jpeg', 'image/jpg', 'image/pjpeg', 'image/jfif', 'image/png', 'image/x-png', 'image/webp'];
  const allowedExtensions = ['jpg', 'jpeg', 'png', 'webp'];

  for (const file of fileArray) {
    const ext = (file.name ? file.name.split('.').pop() : '').toLowerCase();
    const mimeValid = file.type ? allowedMimeTypes.includes(file.type.toLowerCase()) : false;
    const extValid = allowedExtensions.includes(ext);

    if (!mimeValid && !extValid) {
      throw new Error(`File "${file.name}" has an unsupported format. Please select JPG, PNG, or WebP images only.`);
    }
  }

  let adminToken = await ensureAdminToken();

  const createFormData = () => {
    const fd = new FormData();
    for (const file of fileArray) {
      fd.append('images', file);
    }
    return fd;
  };

  const headers = {};
  if (adminToken) {
    headers['Authorization'] = `Bearer ${adminToken}`;
  }

  const url = `${API_BASE}/products/upload-images`;
  let response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers,
      body: createFormData(),
    });
  } catch (netErr) {
    throw new Error(`Cannot connect to backend server at ${API_BASE}. Please ensure backend is running.`, { cause: netErr });
  }

  // Handle 401 Unauthorized or 403 Forbidden with automatic admin token refresh and retry
  if (response.status === 401 || response.status === 403) {
    setAdminToken(null);
    const freshToken = await ensureAdminToken(true);
    if (freshToken) {
      headers['Authorization'] = `Bearer ${freshToken}`;
      try {
        response = await fetch(url, {
          method: 'POST',
          headers,
          body: createFormData(),
        });
      } catch (retryNetErr) {
        throw new Error(`Cannot connect to backend server at ${API_BASE}.`, { cause: retryNetErr });
      }
    }
  }

  let data;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const errorMsg = data?.error || data?.message || `Image upload failed (HTTP ${response.status})`;
    const error = new Error(errorMsg);
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}

/**
 * Safely remove orphaned uploaded file(s) if not referenced in any product
 * @param {string|string[]} imageUrls
 */
export async function deleteUploadedImageApi(imageUrls) {
  if (!imageUrls) return;
  const urls = Array.isArray(imageUrls)
    ? imageUrls.filter((u) => u && typeof u === 'string' && u.startsWith('/uploads/products/'))
    : (typeof imageUrls === 'string' && imageUrls.startsWith('/uploads/products/') ? [imageUrls] : []);
  if (urls.length === 0) return;

  try {
    await apiRequest(
      '/products/upload-image',
      {
        method: 'DELETE',
        body: JSON.stringify({ imageUrls: urls }),
      },
      false,
      true
    );
  } catch (err) {
    console.warn('Could not clean up uploaded image(s):', err.message);
  }
}

/**
 * Upload a category image file (multipart/form-data) with admin JWT authorization
 * @param {File} file
 * @returns {Promise<{ success: boolean, imageUrl: string, filename: string }>}
 */
export async function uploadCategoryImageApi(file) {
  if (!file) {
    throw new Error('No image file selected.');
  }

  // Pre-validate file type on frontend for user convenience
  const allowedMimeTypes = ['image/jpeg', 'image/jpg', 'image/pjpeg', 'image/jfif', 'image/png', 'image/x-png', 'image/webp'];
  const ext = (file.name ? file.name.split('.').pop() : '').toLowerCase();
  const allowedExtensions = ['jpg', 'jpeg', 'png', 'webp'];

  const mimeValid = file.type ? allowedMimeTypes.includes(file.type.toLowerCase()) : false;
  const extValid = allowedExtensions.includes(ext);

  if (!mimeValid && !extValid) {
    throw new Error('Unsupported image format. Please select a JPG, PNG, or WebP image.');
  }

  let adminToken = await ensureAdminToken();

  const createFormData = () => {
    const fd = new FormData();
    fd.append('image', file);
    return fd;
  };

  const headers = {};
  if (adminToken) {
    headers['Authorization'] = `Bearer ${adminToken}`;
  }

  const url = `${API_BASE}/categories/upload-image`;
  let response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers,
      body: createFormData(),
    });
  } catch (netErr) {
    throw new Error(`Cannot connect to backend server at ${API_BASE}. Please ensure backend is running.`, { cause: netErr });
  }

  // Handle 401 Unauthorized or 403 Forbidden with automatic admin token refresh and retry
  if (response.status === 401 || response.status === 403) {
    setAdminToken(null);
    const freshToken = await ensureAdminToken(true);
    if (freshToken) {
      headers['Authorization'] = `Bearer ${freshToken}`;
      try {
        response = await fetch(url, {
          method: 'POST',
          headers,
          body: createFormData(),
        });
      } catch (retryNetErr) {
        throw new Error(`Cannot connect to backend server at ${API_BASE}.`, { cause: retryNetErr });
      }
    }
  }

  let data;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const errorMsg = data?.error || data?.message || `Image upload failed (HTTP ${response.status})`;
    const error = new Error(errorMsg);
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}

/**
 * Safely remove an orphaned uploaded category file if not referenced in any category
 * @param {string} imageUrl
 */
export async function deleteUploadedCategoryImageApi(imageUrl) {
  if (!imageUrl || typeof imageUrl !== 'string' || !imageUrl.startsWith('/uploads/categories/')) {
    return;
  }
  try {
    await apiRequest(
      '/categories/upload-image',
      {
        method: 'DELETE',
        body: JSON.stringify({ imageUrl }),
      },
      false,
      true
    );
  } catch (err) {
    console.warn('Could not clean up uploaded category image:', err.message);
  }
}

/* ============================================================
   CART API (JWT PROTECTED)
============================================================ */
export async function fetchCart() {
  return apiRequest('/cart', { method: 'GET' }, true);
}

export async function addToCartApi(productId, quantity = 1, size = 'Standard', variantId = null) {
  return apiRequest(
    '/cart',
    {
      method: 'POST',
      body: JSON.stringify({ productId, quantity, size, variantId }),
    },
    true
  );
}

export async function updateCartItemApi(cartItemId, data) {
  return apiRequest(
    `/cart/${cartItemId}`,
    {
      method: 'PUT',
      body: JSON.stringify(data),
    },
    true
  );
}

export async function removeCartItemApi(cartItemId) {
  return apiRequest(
    `/cart/${cartItemId}`,
    {
      method: 'DELETE',
    },
    true
  );
}

/* ============================================================
   WISHLIST API (JWT PROTECTED - POSTGRESQL BACKED)
============================================================ */
export async function fetchWishlist() {
  const data = await apiRequest('/wishlist', { method: 'GET' }, true);
  return data.items || [];
}

export async function addToWishlistApi(productId) {
  return apiRequest(
    '/wishlist',
    {
      method: 'POST',
      body: JSON.stringify({ productId }),
    },
    true
  );
}

export async function removeFromWishlistApi(productId) {
  return apiRequest(
    `/wishlist/${productId}`,
    {
      method: 'DELETE',
    },
    true
  );
}

/* ============================================================
   ORDERS API (JWT PROTECTED)
============================================================ */
export async function createOrderApi(orderData = {}) {
  return apiRequest(
    '/orders',
    {
      method: 'POST',
      body: JSON.stringify(orderData),
    },
    true
  );
}

export async function fetchOrders() {
  const data = await apiRequest('/orders', { method: 'GET' }, true);
  return data.orders || [];
}
