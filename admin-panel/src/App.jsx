import { useEffect, useState } from 'react';
import './App.css';
import { adminApiRequest, adminLogin, setAdminToken } from './api';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';
const IMAGE_BASE_URL = API_BASE_URL.replace(/\/api\/?$/, '');
const ORDER_STATUSES = ['PLACED', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED'];

const emptyProductForm = {
  name: '', categoryId: '', price: '', length: '', breadth: '', size: '', type: '',
  shape: '', material: 'Natural Coir Fiber', description: '', inStock: true, isFeatured: false,
};

function getImageUrl(image) {
  if (!image) return '';
  if (/^https?:\/\//i.test(image)) return image;
  return `${IMAGE_BASE_URL}/${image.replace(/^\/+/, '')}`;
}

function getOrderStatusClass(status) {
  return `status-${String(status || 'PLACED').toLowerCase().replace(/_/g, '-')}`;
}

function App() {
  const [activePage, setActivePage] = useState('products');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);

  // Product state
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [productsLoading, setProductsLoading] = useState(false);
  const [productsError, setProductsError] = useState('');
  const [showProductForm, setShowProductForm] = useState(false);
  const [productForm, setProductForm] = useState({ ...emptyProductForm });
  const [productImage, setProductImage] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [creatingProduct, setCreatingProduct] = useState(false);
  const [createProductError, setCreateProductError] = useState('');
  const [createProductSuccess, setCreateProductSuccess] = useState('');

  // Order state
  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersError, setOrdersError] = useState('');
  const [orderSuccess, setOrderSuccess] = useState('');
  const [savingOrderId, setSavingOrderId] = useState(null);
  const [selectedStatuses, setSelectedStatuses] = useState({});
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState('ALL');

  const menuItems = [
    { id: 'products', label: 'Products', icon: '□' },
    { id: 'orders', label: 'Orders', icon: '▤' },
    { id: 'settings', label: 'Settings', icon: '⚙' },
  ];

  const handleLogin = async (event) => {
    event.preventDefault();
    setLoginError('');
    setLoginLoading(true);
    try {
      const user = await adminLogin(loginEmail, loginPassword);
      if (String(user?.role || '').toLowerCase() !== 'admin') {
        setAdminToken(null);
        throw new Error('Administrator access is required.');
      }
      setIsAuthenticated(true);
      setLoginPassword('');
    } catch (error) {
      setAdminToken(null);
      setLoginError(error.message || 'Unable to log in.');
    } finally {
      setLoginLoading(false);
    }
  };

  const handleLogout = () => {
    setAdminToken(null);
    setIsAuthenticated(false);
    setLoginPassword('');
    setOrders([]);
    setProducts([]);
    setActivePage('products');
  };

  // ---------------- PRODUCTS ----------------
  const fetchProducts = async () => {
    setProductsLoading(true);
    setProductsError('');
    try {
      const data = await adminApiRequest('/products');
      setProducts(Array.isArray(data) ? data : Array.isArray(data?.products) ? data.products : []);
    } catch (error) {
      console.error('Get products error:', error);
      setProductsError(error.message || 'Unable to load products.');
    } finally {
      setProductsLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const data = await adminApiRequest('/categories');
      setCategories(Array.isArray(data) ? data : Array.isArray(data?.categories) ? data.categories : []);
    } catch (error) {
      console.error('Get categories error:', error);
    }
  };

  useEffect(() => {
    if (!isAuthenticated) return;
    fetchProducts();
    fetchCategories();
  }, [isAuthenticated]);

  const handleProductChange = (event) => {
    const { name, value, type, checked } = event.target;
    setProductForm((previous) => ({ ...previous, [name]: type === 'checkbox' ? checked : value }));
  };

  const handleImageChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setCreateProductError('Choose a JPG, PNG, or WEBP image.');
      event.target.value = '';
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setCreateProductError('Image size must be 5 MB or less.');
      event.target.value = '';
      return;
    }
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setCreateProductError('');
    setProductImage(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const resetProductForm = () => {
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setProductForm({ ...emptyProductForm });
    setProductImage(null);
    setImagePreview('');
    setCreateProductError('');
    setCreateProductSuccess('');
  };

  const handleCreateProduct = async (event) => {
    event.preventDefault();
    setCreateProductError('');
    setCreateProductSuccess('');
    if (!productForm.name.trim()) return setCreateProductError('Product name is required.');
    if (productForm.price === '' || !Number.isFinite(Number(productForm.price)) || Number(productForm.price) < 0) {
      return setCreateProductError('Enter a valid product price.');
    }
    if (productForm.categoryId && !categories.some((c) => String(c.id) === String(productForm.categoryId))) {
      return setCreateProductError('Please select a valid product category.');
    }
    setCreatingProduct(true);
    try {
      const formData = new FormData();
      formData.append('name', productForm.name.trim());
      formData.append('price', String(Number(productForm.price)));
      formData.append('categoryId', productForm.categoryId || '');
      formData.append('description', productForm.description.trim());
      formData.append('shortDescription', '');
      ['length', 'breadth', 'size', 'type', 'shape', 'material'].forEach((key) => formData.append(key, productForm[key].trim()));
      formData.append('inStock', String(productForm.inStock));
      formData.append('isFeatured', String(productForm.isFeatured));
      if (productImage) formData.append('image', productImage);
      const data = await adminApiRequest('/products', { method: 'POST', body: formData }, true);
      const createdProduct = data?.product || data;
      setCreateProductSuccess(`Product "${createdProduct?.name || productForm.name.trim()}" created successfully.`);
      resetProductForm();
      await fetchProducts();
    } catch (error) {
      console.error('Create product error:', error);
      setCreateProductError(error.message || 'Unable to create product.');
    } finally {
      setCreatingProduct(false);
    }
  };

  // ---------------- ORDERS ----------------
  const fetchOrders = async () => {
    setOrdersLoading(true);
    setOrdersError('');
    setOrderSuccess('');
    try {
      const data = await adminApiRequest('/orders/admin/all', {}, true);
      const list = Array.isArray(data) ? data : Array.isArray(data?.orders) ? data.orders : [];
      setOrders(list);
      setSelectedStatuses((previous) => {
        const next = { ...previous };
        list.forEach((order) => {
          next[order.id] = previous[order.id] !== undefined ? previous[order.id] : order.status || 'PLACED';
        });
        return next;
      });
    } catch (error) {
      console.error('Get orders error:', error);
      setOrdersError(error.message || 'Unable to load customer orders.');
      if (/session expired|log in|authentication|token/i.test(error.message || '')) {
        setAdminToken(null);
        setIsAuthenticated(false);
      }
    } finally {
      setOrdersLoading(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated && activePage === 'orders') fetchOrders();
  }, [isAuthenticated, activePage]);

  const handleSaveOrderStatus = async (orderId) => {
    const status = selectedStatuses[orderId];
    if (!ORDER_STATUSES.includes(status)) {
      setOrdersError('Please select a valid order status.');
      return;
    }
    setSavingOrderId(orderId);
    setOrdersError('');
    setOrderSuccess('');
    try {
      const data = await adminApiRequest(`/orders/admin/${orderId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      }, true);
      if (!data?.order) throw new Error('The server did not return the updated order.');
      setOrders((previous) => previous.map((order) => order.id === orderId ? { ...order, ...data.order } : order));
      setSelectedStatuses((previous) => ({ ...previous, [orderId]: data.order.status }));
      setOrderSuccess(`Order #${orderId} status updated successfully.`);
    } catch (error) {
      console.error('Update order status error:', error);
      setOrdersError(error.message || 'Unable to update order status.');
      if (/session expired|log in|authentication|token/i.test(error.message || '')) {
        setAdminToken(null);
        setIsAuthenticated(false);
      }
    } finally {
      setSavingOrderId(null);
    }
  };

  const filteredOrders = orders.filter((order) => {
    const search = orderSearch.trim().toLowerCase();
    const matchesSearch = !search || String(order.id).includes(search) ||
      String(order.customerName || '').toLowerCase().includes(search) ||
      String(order.customerEmail || '').toLowerCase().includes(search);
    const matchesStatus = orderStatusFilter === 'ALL' || (order.status || 'PLACED') === orderStatusFilter;
    return matchesSearch && matchesStatus;
  });

  // ---------------- PRODUCTS PAGE ----------------
  const renderProducts = () => (
    <>
      <div className="page-header">
        <div><h1>Products Management</h1><p>Manage products displayed on the GoGreen store</p></div>
        <button className="primary-button" onClick={() => { setShowProductForm((p) => !p); setCreateProductError(''); setCreateProductSuccess(''); }}>
          {showProductForm ? 'Close Form' : '+ Create Product'}
        </button>
      </div>
      {showProductForm && <div className="panel product-form-panel">
        <div className="panel-header"><div><h3>Add New Product</h3><span>Enter product details and select an image</span></div></div>
        <form className="product-form" onSubmit={handleCreateProduct}>
          <div className="form-grid">
            <div className="form-group"><label htmlFor="product-name">Product Name *</label><input id="product-name" name="name" value={productForm.name} onChange={handleProductChange} placeholder="Natural Coir Mat" required /></div>
            <div className="form-group"><label htmlFor="product-category">Category</label><select id="product-category" name="categoryId" value={productForm.categoryId} onChange={handleProductChange}><option value="">No category</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>{categories.length === 0 && <small>No categories loaded.</small>}</div>
            <div className="form-group"><label htmlFor="product-price">Price (₹) *</label><input id="product-price" type="number" name="price" min="0" step="0.01" value={productForm.price} onChange={handleProductChange} placeholder="450" required /></div>
            <div className="form-group"><label htmlFor="product-length">Length</label><input id="product-length" name="length" value={productForm.length} onChange={handleProductChange} placeholder="60 cm" /></div>
            <div className="form-group"><label htmlFor="product-breadth">Breadth</label><input id="product-breadth" name="breadth" value={productForm.breadth} onChange={handleProductChange} placeholder="40 cm" /></div>
            <div className="form-group"><label htmlFor="product-size">Size</label><input id="product-size" name="size" value={productForm.size} onChange={handleProductChange} placeholder="40 x 60 cm" /></div>
            <div className="form-group"><label htmlFor="product-type">Type</label><input id="product-type" name="type" value={productForm.type} onChange={handleProductChange} placeholder="Door Mat" /></div>
            <div className="form-group"><label htmlFor="product-shape">Shape</label><input id="product-shape" name="shape" value={productForm.shape} onChange={handleProductChange} placeholder="Rectangle" /></div>
            <div className="form-group"><label htmlFor="product-material">Material</label><input id="product-material" name="material" value={productForm.material} onChange={handleProductChange} placeholder="Natural Coir Fiber" /></div>
            <div className="form-group"><label htmlFor="product-image">Product Image</label><input id="product-image" type="file" accept="image/jpeg,image/png,image/webp" onChange={handleImageChange} /><small>JPG, PNG, or WEBP. Maximum 5 MB.</small>{imagePreview && <div style={{ marginTop: 12 }}><img src={imagePreview} alt="Product preview" style={{ width: 140, height: 140, objectFit: 'cover', borderRadius: 8 }} /><p>{productImage?.name}</p></div>}</div>
            <div className="form-group form-group-full"><label htmlFor="product-description">Description</label><textarea id="product-description" name="description" value={productForm.description} onChange={handleProductChange} placeholder="Enter product description" rows="4" /></div>
            <div className="form-checkbox"><input type="checkbox" id="product-in-stock" name="inStock" checked={productForm.inStock} onChange={handleProductChange} /><label htmlFor="product-in-stock">Product is in stock</label></div>
            <div className="form-checkbox"><input type="checkbox" id="product-featured" name="isFeatured" checked={productForm.isFeatured} onChange={handleProductChange} /><label htmlFor="product-featured">Featured product</label></div>
          </div>
          {createProductError && <p className="error">{createProductError}</p>}
          {createProductSuccess && <p className="success">{createProductSuccess}</p>}
          <button className="primary-button" type="submit" disabled={creatingProduct}>{creatingProduct ? 'Creating...' : 'Save Product'}</button>
        </form>
      </div>}
      <div className="panel table-panel">
        {productsLoading && <div className="admin-table-message">Loading products...</div>}
        {!productsLoading && productsError && <div className="admin-table-message error"><p>{productsError}</p><button className="small-action" onClick={fetchProducts}>Try Again</button></div>}
        {!productsLoading && !productsError && products.length === 0 && <div className="admin-table-message">No products found. Add your first product.</div>}
        {!productsLoading && !productsError && products.length > 0 && <table className="product-table"><thead><tr><th>Image</th><th>Product Name</th><th>Category</th><th>Price</th><th>Availability</th></tr></thead><tbody>
          {products.map((product) => <tr key={product.id}><td>{product.image ? <img className="product-thumb" src={getImageUrl(product.image)} alt={product.name} style={{ width: 55, height: 55, objectFit: 'cover' }} /> : <div className="product-thumb">{product.name?.charAt(0)?.toUpperCase() || '?'}</div>}</td><td><strong>{product.name}</strong></td><td>{product.categoryName || 'Uncategorized'}</td><td>₹{Number(product.price || 0).toFixed(2)}</td><td><span className={`stock-badge ${product.inStock ? 'stock-active' : 'stock-low'}`}>{product.inStock ? 'In Stock' : 'Out of Stock'}</span></td></tr>)}
        </tbody></table>}
      </div>
    </>
  );

  // ---------------- ORDERS PAGE ----------------
  const renderOrders = () => (
    <>
      <div className="page-header"><div><h1>Orders Management</h1><p>Search, filter, and manage customer orders</p></div><button className="primary-button" onClick={fetchOrders} disabled={ordersLoading}>{ordersLoading ? 'Refreshing...' : 'Refresh Orders'}</button></div>
      {orderSuccess && <p className="success">{orderSuccess}</p>}
      {ordersError && <div className="admin-table-message error"><p>{ordersError}</p><button className="small-action" onClick={fetchOrders}>Try Again</button></div>}
      <div className="panel order-filters">
        <div className="form-group"><label htmlFor="order-search">Search orders</label><input id="order-search" type="search" placeholder="Order ID, customer name, or email" value={orderSearch} onChange={(e) => setOrderSearch(e.target.value)} /></div>
        <div className="form-group"><label htmlFor="order-status-filter">Filter by status</label><select id="order-status-filter" value={orderStatusFilter} onChange={(e) => setOrderStatusFilter(e.target.value)}><option value="ALL">All statuses</option>{ORDER_STATUSES.map((status) => <option key={status} value={status}>{status.replace(/_/g, ' ')}</option>)}</select></div>
        <p>Showing {filteredOrders.length} of {orders.length} orders</p>
      </div>
      {ordersLoading ? <div className="panel table-panel"><p>Loading customer orders...</p></div> : filteredOrders.length === 0 ? <div className="panel table-panel"><p>{orders.length === 0 ? 'No customer orders found.' : 'No orders match your search or status filter.'}</p></div> : <div className="orders-list">
        {filteredOrders.map((order) => {
          const currentStatus = order.status || 'PLACED';
          const selectedStatus = selectedStatuses[order.id] ?? currentStatus;
          return <article className="order-card" key={order.id}>
            <div className="order-card-header"><div><h3>Order #{order.id}</h3><div className="order-card-meta"><div>{order.customerName || `Customer #${order.userId}`}</div>{order.customerEmail && <div>{order.customerEmail}</div>}<div>{order.createdAt ? new Date(order.createdAt).toLocaleString() : 'Date unavailable'}</div></div></div>
              <div><div className="order-total">₹{Number(order.totalAmount || 0).toFixed(2)}</div><span className={`order-status-badge ${getOrderStatusClass(currentStatus)}`}>{currentStatus.replace(/_/g, ' ')}</span></div>
            </div>
            <div className="order-card-section"><h4>Shipping address</h4><p>{order.shippingAddress || 'Not provided'}</p></div>
            <div className="order-card-section"><h4>Payment</h4><p className="order-payment-label">Payment status: {order.paymentStatus || 'Unknown'}</p></div>
            <div className="order-card-section"><h4>Order items</h4>{Array.isArray(order.items) && order.items.length > 0 ? <ul className="order-item-list">{order.items.map((item) => <li key={item.id || `${order.id}-${item.productId}`}>{item.name} × {item.quantity} — ₹{Number(item.price || 0).toFixed(2)}</li>)}</ul> : <p>No item details available.</p>}</div>
            <div className="order-card-actions"><div className="form-group"><label htmlFor={`order-status-${order.id}`}>Update order status</label><select id={`order-status-${order.id}`} value={selectedStatus} onChange={(e) => setSelectedStatuses((previous) => ({ ...previous, [order.id]: e.target.value }))}>{ORDER_STATUSES.map((status) => <option key={status} value={status}>{status.replace(/_/g, ' ')}</option>)}</select></div><button className="primary-button" disabled={savingOrderId === order.id || selectedStatus === currentStatus} onClick={() => handleSaveOrderStatus(order.id)}>{savingOrderId === order.id ? 'Saving...' : 'Save Status'}</button></div>
          </article>;
        })}
      </div>}
    </>
  );

  const renderSettings = () => <><div className="page-header"><div><h1>Settings</h1><p>Manage administrator settings</p></div></div><div className="panel empty-panel"><div className="empty-icon">⚙</div><h2>Admin Settings</h2><p>Settings can be added here later.</p></div></>;

  if (!isAuthenticated) {
    return <div className="admin-login-page"><form className="admin-login-card" onSubmit={handleLogin}>
      <div className="admin-login-logo">✿</div><h1>GoGreen Admin</h1><p>Sign in to manage your store.</p>
      {loginError && <p className="error" role="alert">{loginError}</p>}
      <div className="form-group"><label htmlFor="admin-email">Email address</label><input id="admin-email" type="email" autoComplete="username" value={loginEmail} onChange={(e) => setLoginEmail(e.target.value)} required /></div>
      <div className="form-group"><label htmlFor="admin-password">Password</label><input id="admin-password" type="password" autoComplete="current-password" value={loginPassword} onChange={(e) => setLoginPassword(e.target.value)} required /></div>
      <button className="primary-button" type="submit" disabled={loginLoading}>{loginLoading ? 'Signing in...' : 'Sign In'}</button>
    </form></div>;
  }

  return <div className="admin-app">
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark">✿</div><div><strong>GoGreen</strong><span>Admin Panel</span></div></div>
      <div className="sidebar-search"><span>⌕</span><input placeholder="Search" /></div>
      <nav className="sidebar-nav">{menuItems.map((item) => <button key={item.id} className={`nav-item ${activePage === item.id ? 'nav-item-active' : ''}`} onClick={() => setActivePage(item.id)}><span className="nav-icon">{item.icon}</span><span>{item.label}</span></button>)}</nav>
      <div className="sidebar-footer"><div className="admin-user"><div className="avatar">AD</div><div><strong>Admin</strong><span>Administrator</span></div></div><button type="button" className="logout-button" onClick={handleLogout}>Sign Out</button></div>
    </aside>
    <main className="main-content"><header className="topbar"><div><span className="breadcrumb">Admin Panel / {activePage}</span></div><div className="topbar-right"><div className="profile-menu"><div className="avatar small">AD</div><span>Admin</span></div></div></header><section className="content">{activePage === 'products' && renderProducts()}{activePage === 'orders' && renderOrders()}{activePage === 'settings' && renderSettings()}</section></main>
  </div>;
}

export default App;
