import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { coirLinearProducts } from '../data/coirLinear'
import '../styles/coir-mat.css'

function CoirLinear() {
  const navigate = useNavigate()
  const [searchTerm, setSearchTerm] = useState('')
  const [showFilters, setShowFilters] = useState(false)
  const [selectedSize, setSelectedSize] = useState('')
  const [selectedType, setSelectedType] = useState('')
  const [selectedShape, setSelectedShape] = useState('')


  const filteredProducts = coirLinearProducts.filter((product) => {
    const matchesSearch = product.name
      .toLowerCase()
      .includes(searchTerm.toLowerCase())

    const matchesSize =
      selectedSize === '' || product.size === selectedSize

    const matchesType =
      selectedType === '' || product.type === selectedType

    const matchesShape =
      selectedShape === '' || product.shape === selectedShape

    return matchesSearch && matchesSize && matchesType && matchesShape
  })

  return (
    <section className="shop-category-page">
      <div className="container">

        <button
  className="back-to-category"
  onClick={() => navigate('/shop')}
>
  <i className="bi bi-arrow-left me-2"></i>
  Back to Categories
</button>

        <h1 className="text-center mb-4">
          Coir Linear
        </h1>

        {/* Search + Filter */}
        <div className="row align-items-center g-2 mb-4">

          <div className="col">
            <div className="input-group">

              <span className="input-group-text">
                <i className="bi bi-search"></i>
              </span>

              <input
                type="text"
                className="form-control"
                placeholder="Search Coir Linear..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />

            </div>
          </div>

          <div className="col-auto">
            <button
              className="btn btn-success"
              onClick={() => setShowFilters(!showFilters)}
            >
              <i className="bi bi-funnel me-2"></i>
              Filter
            </button>
          </div>

        </div>

        {/* Filter Panel */}
        {showFilters && (
          <div className="filter-panel mb-4">

            <h5>Filter Coir Linear</h5>

            <div className="row g-3">

              {/* Size */}
              <div className="col-12 col-md-6">

                <label className="form-label">
                  Size
                </label>

                <select
                  className="form-select"
                  value={selectedSize}
                  onChange={(e) => setSelectedSize(e.target.value)}
                >
                  <option value="">All Sizes</option>
                  <option value="Long">Long</option>
                  <option value="Medium">Medium</option>
                  <option value="Small">Small</option>
                </select>

              </div>

              {/* Type */}
              <div className="col-12 col-md-6">

                <label className="form-label">
                  Type
                </label>

                <select
                  className="form-select"
                  value={selectedType}
                  onChange={(e) => setSelectedType(e.target.value)}
                >
                  <option value="">All Types</option>
                  <option value="Indoor">Indoor</option>
                  <option value="Outdoor">Outdoor</option>
                </select>

              </div>

        <div className="col-12 col-md-4">

  <label className="form-label">
    Shape
  </label>

  <select
    className="form-select"
    value={selectedShape}
    onChange={(e) => setSelectedShape(e.target.value)}
  >
    <option value="">All Shapes</option>
    <option value="Square">Square</option>
    <option value="Rectangle">Rectangle</option>
    <option value="Circle">Circle</option>
    <option value="Other">Other</option>
  </select>

</div>      

            </div>

          </div>
        )}

        {/* Products */}
        <div className="row g-4">

          {filteredProducts.map((product) => (

            <div
              className="col-6 col-lg-3"
              key={product.id}
            >

              <div className="coir-mat-card h-100"
              onClick={() =>
    navigate(`/shop/coir-linear/${product.id}`)
  } >

                <img
                  src={product.image}
                  alt={product.name}
                />

                <div className="card-body">

                  <h5 className="card-title">
                    {product.name}
                  </h5>

                  <p className="coir-mat-size">
                    {product.length} × {product.breadth}
                  </p>

                  <p className="coir-mat-price">
                    ₹{product.price}
                  </p>

                </div>

              </div>

            </div>

          ))}

        </div>

        {/* No Products */}
        {filteredProducts.length === 0 && (
          <p className="text-center mt-4">
            No Coir Linear products found.
          </p>
        )}

      </div>
    </section>
  )
}

export default CoirLinear