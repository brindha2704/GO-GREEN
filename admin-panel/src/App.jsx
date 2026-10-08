import { useEffect, useState } from 'react'
import './App.css'

const API_BASE_URL = 'http://localhost:5000/api'

const orders = [
  {
    id: 1001,
    customer: 'Arun Kumar',
    amount: 850,
    status: 'Paid',
  },
  {
    id: 1002,
    customer: 'Priya S',
    amount: 450,
    status: 'Pending',
  },
  {
    id: 1003,
    customer: 'Rahul M',
    amount: 1200,
    status: 'Paid',
  },
]

const emptyProductForm = {
  name: '',
  category: 'Coir Mats',
  price: '',
  length: '',
  breadth: '',
  size: '',
  type: '',
  shape: '',
  image: '',
  stock: '',
  description: '',
  available: true,
}

function App() {
  const [activePage, setActivePage] = useState('products')

  const [products, setProducts] = useState([])
  const [productsLoading, setProductsLoading] = useState(false)
  const [productsError, setProductsError] = useState('')

  const [showProductForm, setShowProductForm] = useState(false)
  const [productForm, setProductForm] = useState(
    emptyProductForm
  )

  const [creatingProduct, setCreatingProduct] = useState(false)
  const [createProductError, setCreateProductError] =
    useState('')
  const [createProductSuccess, setCreateProductSuccess] =
    useState('')

  const menuItems = [
    {
      id: 'products',
      label: 'Products',
      icon: '□',
    },
    {
      id: 'orders',
      label: 'Orders',
      icon: '▤',
    },
    {
      id: 'settings',
      label: 'Settings',
      icon: '⚙',
    },
  ]

  // ==========================================
  // GET ALL PRODUCTS
  // ==========================================

  const fetchProducts = async () => {
    setProductsLoading(true)
    setProductsError('')

    try {
      const response = await fetch(
        `${API_BASE_URL}/products`
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(
          data.message || 'Failed to load products'
        )
      }

      setProducts(data)
    } catch (error) {
      console.error('Get products error:', error)

      setProductsError(
        error instanceof Error
          ? error.message
          : 'Unable to load products'
      )
    } finally {
      setProductsLoading(false)
    }
  }

  useEffect(() => {
    fetchProducts()
  }, [])

  // ==========================================
  // PRODUCT FORM HANDLER
  // ==========================================

  const handleProductChange = (event) => {
    const {
      name,
      value,
      type,
      checked,
    } = event.target

    setProductForm((previous) => ({
      ...previous,
      [name]:
        type === 'checkbox'
          ? checked
          : value,
    }))
  }

  // ==========================================
  // CREATE PRODUCT
  // ==========================================

  const handleCreateProduct = async (event) => {
    event.preventDefault()

    setCreateProductError('')
    setCreateProductSuccess('')

    if (!productForm.name.trim()) {
      setCreateProductError(
        'Product name is required.'
      )
      return
    }

    if (!productForm.category.trim()) {
      setCreateProductError(
        'Product category is required.'
      )
      return
    }

    if (
      productForm.price === '' ||
      Number(productForm.price) < 0
    ) {
      setCreateProductError(
        'Please enter a valid product price.'
      )
      return
    }

    if (
      productForm.stock !== '' &&
      Number(productForm.stock) < 0
    ) {
      setCreateProductError(
        'Stock cannot be negative.'
      )
      return
    }

    setCreatingProduct(true)

    try {
      const response = await fetch(
        `${API_BASE_URL}/products`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            name: productForm.name.trim(),
            category: productForm.category.trim(),
            price: Number(productForm.price),

            length:
              productForm.length.trim() || null,

            breadth:
              productForm.breadth.trim() || null,

            size:
              productForm.size.trim() || null,

            type:
              productForm.type.trim() || null,

            shape:
              productForm.shape.trim() || null,

            image:
              productForm.image.trim() || null,

            stock:
              productForm.stock === ''
                ? 0
                : Number(productForm.stock),

            description:
              productForm.description.trim() || null,

            available:
              productForm.available,
          }),
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(
          data.message ||
            'Failed to create product'
        )
      }

      setCreateProductSuccess(
        `Product "${data.product.name}" created successfully.`
      )

      setProductForm(emptyProductForm)

      await fetchProducts()
    } catch (error) {
      console.error(
        'Create product error:',
        error
      )

      setCreateProductError(
        error instanceof Error
          ? error.message
          : 'Unable to create product.'
      )
    } finally {
      setCreatingProduct(false)
    }
  }

  // ==========================================
  // PRODUCTS PAGE
  // ==========================================

  const renderProducts = () => (
    <>
      <div className="page-header">
        <div>
          <h1>Products Management</h1>

          <p>
            Manage products displayed on the
            GoGreen store
          </p>
        </div>

        <button
          className="primary-button"
          onClick={() => {
            setShowProductForm(
              (previous) => !previous
            )

            setCreateProductError('')
            setCreateProductSuccess('')
          }}
        >
          {showProductForm
            ? 'Close Form'
            : '+ Create Product'}
        </button>
      </div>

      {/* CREATE PRODUCT FORM */}

      {showProductForm && (
        <div className="panel product-form-panel">
          <div className="panel-header">
            <div>
              <h3>Add New Product</h3>

              <span>
                Enter product information
              </span>
            </div>
          </div>

          <form
            className="product-form"
            onSubmit={handleCreateProduct}
          >
            <div className="form-grid">

              <div className="form-group">
                <label>
                  Product Name *
                </label>

                <input
                  type="text"
                  name="name"
                  value={productForm.name}
                  onChange={handleProductChange}
                  placeholder="Natural Coir Mat"
                />
              </div>

              <div className="form-group">
                <label>
                  Category *
                </label>

                <select
                  name="category"
                  value={productForm.category}
                  onChange={handleProductChange}
                >
                  <option>
                    Coir Mats
                  </option>

                  <option>
                    Coir Pots
                  </option>

                  <option>
                    Coir Roll
                  </option>

                  <option>
                    Coir Linear
                  </option>
                </select>
              </div>

              <div className="form-group">
                <label>
                  Price *
                </label>

                <input
                  type="number"
                  name="price"
                  min="0"
                  step="0.01"
                  value={productForm.price}
                  onChange={handleProductChange}
                  placeholder="450"
                />
              </div>

              <div className="form-group">
                <label>
                  Stock
                </label>

                <input
                  type="number"
                  name="stock"
                  min="0"
                  value={productForm.stock}
                  onChange={handleProductChange}
                  placeholder="25"
                />
              </div>

              <div className="form-group">
                <label>
                  Length
                </label>

                <input
                  type="text"
                  name="length"
                  value={productForm.length}
                  onChange={handleProductChange}
                  placeholder="60 cm"
                />
              </div>

              <div className="form-group">
                <label>
                  Breadth
                </label>

                <input
                  type="text"
                  name="breadth"
                  value={productForm.breadth}
                  onChange={handleProductChange}
                  placeholder="40 cm"
                />
              </div>

              <div className="form-group">
                <label>
                  Size
                </label>

                <input
                  type="text"
                  name="size"
                  value={productForm.size}
                  onChange={handleProductChange}
                  placeholder="40 x 60 cm"
                />
              </div>

              <div className="form-group">
                <label>
                  Type
                </label>

                <input
                  type="text"
                  name="type"
                  value={productForm.type}
                  onChange={handleProductChange}
                  placeholder="Door Mat"
                />
              </div>

              <div className="form-group">
                <label>
                  Shape
                </label>

                <input
                  type="text"
                  name="shape"
                  value={productForm.shape}
                  onChange={handleProductChange}
                  placeholder="Rectangle"
                />
              </div>

              <div className="form-group">
                <label>
                  Image URL / Path
                </label>

                <input
                  type="text"
                  name="image"
                  value={productForm.image}
                  onChange={handleProductChange}
                  placeholder="natural-coir-mat.jpg"
                />
              </div>

              <div className="form-group form-group-full">
                <label>
                  Description
                </label>

                <textarea
                  name="description"
                  value={productForm.description}
                  onChange={handleProductChange}
                  placeholder="Enter product description"
                  rows="4"
                ></textarea>
              </div>

              <div className="form-checkbox">
                <input
                  type="checkbox"
                  id="available"
                  name="available"
                  checked={productForm.available}
                  onChange={handleProductChange}
                />

                <label htmlFor="available">
                  Product is available
                </label>
              </div>
            </div>

            {createProductError && (
              <div className="admin-form-error">
                {createProductError}
              </div>
            )}

            {createProductSuccess && (
              <div className="admin-form-success">
                {createProductSuccess}
              </div>
            )}

            <div className="form-actions">

              <button
                type="button"
                className="secondary-button"
                onClick={() => {
                  setShowProductForm(false)
                  setProductForm(
                    emptyProductForm
                  )
                  setCreateProductError('')
                  setCreateProductSuccess('')
                }}
                disabled={creatingProduct}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="primary-button"
                disabled={creatingProduct}
              >
                {creatingProduct
                  ? 'Creating Product...'
                  : 'Create Product'}
              </button>

            </div>
          </form>
        </div>
      )}

      {/* SEARCH / FILTER */}

      <div className="filter-panel">

        <input
          type="text"
          placeholder="Search products..."
        />

        <select>
          <option>
            All Categories
          </option>

          <option>
            Coir Mats
          </option>

          <option>
            Coir Pots
          </option>

          <option>
            Coir Roll
          </option>

          <option>
            Coir Linear
          </option>
        </select>

        <select>
          <option>
            All Stock Status
          </option>

          <option>
            In Stock
          </option>

          <option>
            Low Stock
          </option>

          <option>
            Out of Stock
          </option>
        </select>

      </div>

      {/* PRODUCT TABLE */}

      <div className="panel table-panel">

        {productsLoading && (
          <div className="admin-table-message">
            Loading products...
          </div>
        )}

        {!productsLoading &&
          productsError && (
            <div className="admin-table-message error">

              <div>
                {productsError}
              </div>

              <button
                className="small-action"
                onClick={fetchProducts}
              >
                Try Again
              </button>

            </div>
          )}

        {!productsLoading &&
          !productsError &&
          products.length === 0 && (
            <div className="admin-table-message">
              No products found. Add your first
              product.
            </div>
          )}

        {!productsLoading &&
          !productsError &&
          products.length > 0 && (
            <table className="product-table">

              <thead>
                <tr>
                  <th>Select</th>
                  <th>Image</th>
                  <th>Product Name</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Stock</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>

                {products.map((product) => {
                  const stock =
                    Number(
                      product.stock || 0
                    )

                  const isActive =
                    product.available === true

                  const isLowStock =
                    stock > 0 &&
                    stock <= 5

                  let status = 'Inactive'
                  let statusClass =
                    'stock-low'

                  if (!isActive) {
                    status = 'Inactive'
                  } else if (stock === 0) {
                    status = 'Out of Stock'
                  } else if (isLowStock) {
                    status = 'Low Stock'
                  } else {
                    status = 'Active'
                    statusClass =
                      'stock-active'
                  }

                  return (
                    <tr
                      key={product.id}
                    >
                      <td>
                        <input
                          type="checkbox"
                        />
                      </td>

                      <td>
                        <div className="product-thumb">
                          {product.name
                            ?.charAt(0)
                            ?.toUpperCase()}
                        </div>
                      </td>

                      <td>
                        <strong>
                          {product.name}
                        </strong>
                      </td>

                      <td>
                        {product.category}
                      </td>

                      <td>
                        ₹
                        {Number(
                          product.price
                        ).toFixed(2)}
                      </td>

                      <td>
                        {stock}
                      </td>

                      <td>
                        <span
                          className={`stock-badge ${statusClass}`}
                        >
                          {status}
                        </span>
                      </td>

                      <td>
                        <div className="table-actions">

                          <button
                            type="button"
                            disabled
                          >
                            Edit
                          </button>

                          <button
                            type="button"
                            className="delete-button"
                            disabled
                          >
                            Delete
                          </button>

                        </div>
                      </td>
                    </tr>
                  )
                })}

              </tbody>
            </table>
          )}
      </div>
    </>
  )

  // ==========================================
  // ORDERS PAGE
  // ==========================================

  const renderOrders = () => (
    <>
      <div className="page-header">
        <div>
          <h1>Orders Management</h1>

          <p>
            View and manage customer orders
          </p>
        </div>
      </div>

      <div className="panel table-panel">

        <table className="product-table">

          <thead>
            <tr>
              <th>Order ID</th>
              <th>Customer</th>
              <th>Amount</th>
              <th>Payment</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>

          <tbody>

            {orders.map((order) => (
              <tr key={order.id}>

                <td>
                  <strong>
                    #{order.id}
                  </strong>
                </td>

                <td>
                  {order.customer}
                </td>

                <td>
                  ₹{order.amount}
                </td>

                <td>
                  <span className="stock-badge stock-active">
                    {order.status}
                  </span>
                </td>

                <td>
                  PLACED
                </td>

                <td>
                  <button className="small-action">
                    View Details
                  </button>
                </td>

              </tr>
            ))}

          </tbody>

        </table>

      </div>
    </>
  )

  // ==========================================
  // SETTINGS PAGE
  // ==========================================

  const renderSettings = () => (
    <>
      <div className="page-header">

        <div>
          <h1>Settings</h1>

          <p>
            Manage administrator settings
          </p>
        </div>

      </div>

      <div className="panel empty-panel">

        <div className="empty-icon">
          ⚙
        </div>

        <h2>
          Admin Settings
        </h2>

        <p>
          Settings can be added here later.
        </p>

      </div>
    </>
  )

  // ==========================================
  // MAIN APP
  // ==========================================

  return (
    <div className="admin-app">

      {/* SIDEBAR */}

      <aside className="sidebar">

        <div className="brand">

          <div className="brand-mark">
            ✿
          </div>

          <div>

            <strong>
              GoGreen
            </strong>

            <span>
              Admin Panel
            </span>

          </div>

        </div>

        <div className="sidebar-search">

          <span>
            ⌕
          </span>

          <input
            placeholder="Search"
          />

        </div>

        <nav className="sidebar-nav">

          {menuItems.map((item) => (
            <button
              key={item.id}
              className={`nav-item ${
                activePage === item.id
                  ? 'nav-item-active'
                  : ''
              }`}
              onClick={() =>
                setActivePage(item.id)
              }
            >

              <span className="nav-icon">
                {item.icon}
              </span>

              <span>
                {item.label}
              </span>

            </button>
          ))}

        </nav>

        <div className="sidebar-footer">

          <div className="admin-user">

            <div className="avatar">
              AD
            </div>

            <div>

              <strong>
                Admin
              </strong>

              <span>
                Administrator
              </span>

            </div>

          </div>

        </div>

      </aside>

      {/* MAIN */}

      <main className="main-content">

        <header className="topbar">

          <div>
            <span className="breadcrumb">
              Admin Panel / {activePage}
            </span>
          </div>

          <div className="topbar-right">

            <button className="icon-button">
              ◌
            </button>

            <button className="icon-button">
              ●
            </button>

            <div className="profile-menu">

              <div className="avatar small">
                AD
              </div>

              <span>
                Admin
              </span>

              <span>
                ⌄
              </span>

            </div>

          </div>

        </header>

        <section className="content">

          {activePage === 'products' &&
            renderProducts()}

          {activePage === 'orders' &&
            renderOrders()}

          {activePage === 'settings' &&
            renderSettings()}

        </section>

      </main>

    </div>
  )
}

export default App