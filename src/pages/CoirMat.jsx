/* =================================
   Coir Mat Page
================================= */

import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { coirMatProducts } from '../data/products'
import '../styles/coir-mat.css'


function CoirMat() {

  const navigate = useNavigate()

  const [searchTerm, setSearchTerm] = useState('')

  const [showFilters, setShowFilters] = useState(false)

  const [selectedSize, setSelectedSize] = useState('')
  const [selectedType, setSelectedType] = useState('')
  const [selectedShape, setSelectedShape] = useState('')


  /* =================================
     Filter Products
  ================================= */

  const filteredProducts = coirMatProducts.filter((product) => {

    const matchesSearch =
      product.name
        .toLowerCase()
        .includes(searchTerm.toLowerCase())


    const matchesSize =
      selectedSize === '' ||
      product.size === selectedSize


    const matchesType =
      selectedType === '' ||
      product.type === selectedType


    const matchesShape =
      selectedShape === '' ||
      product.shape === selectedShape


    return (
      matchesSearch &&
      matchesSize &&
      matchesType &&
      matchesShape
    )
  })


  return (

    <section className="shop-category-page">

      <div className="container">


        {/* =================================
            Back Button
        ================================= */}

        <button
          className="back-to-category"
          onClick={() => navigate('/shop')}
        >
          <i className="bi bi-arrow-left me-2"></i>

          Back to Categories
        </button>


        {/* =================================
            Page Heading
        ================================= */}

        <h1 className="text-center mb-4">
          Coir Mat
        </h1>


        {/* =================================
            Search + Filter
        ================================= */}

        <div className="row align-items-center g-2 mb-4">

          {/* Search */}

          <div className="col">

            <div className="input-group">

              <span className="input-group-text">

                <i className="bi bi-search"></i>

              </span>


              <input
                type="text"
                className="form-control"
                placeholder="Search Coir Mat..."
                value={searchTerm}
                onChange={(e) =>
                  setSearchTerm(e.target.value)
                }
              />

            </div>

          </div>


          {/* Filter Button */}

          <div className="col-auto">

            <button
              className="btn btn-success"
              onClick={() =>
                setShowFilters(!showFilters)
              }
            >

              <i className="bi bi-funnel me-2"></i>

              Filter

            </button>

          </div>

        </div>


        {/* =================================
            Filter Overlay
        ================================= */}

        {showFilters && (

          <div className="filter-overlay">

            <div className="filter-panel">

              {/* Filter Header */}

              <div className="d-flex justify-content-between align-items-center mb-3">

                <h5 className="mb-0">
                  Filter Coir Mat
                </h5>


                <button
                  type="button"
                  className="filter-close-btn"
                  onClick={() =>
                    setShowFilters(false)
                  }
                >
                  <i className="bi bi-x-lg"></i>
                </button>

              </div>


              {/* Filter Options */}

              <div className="row g-3">


                {/* Size */}

                <div className="col-12 col-md-4">

                  <label className="form-label">
                    Size
                  </label>


                  <select
                    className="form-select"
                    value={selectedSize}
                    onChange={(e) =>
                      setSelectedSize(e.target.value)
                    }
                  >

                    <option value="">
                      All Sizes
                    </option>

                    <option value="Long">
                      Long
                    </option>

                    <option value="Medium">
                      Medium
                    </option>

                    <option value="Small">
                      Small
                    </option>

                  </select>

                </div>


                {/* Type */}

                <div className="col-12 col-md-4">

                  <label className="form-label">
                    Type
                  </label>


                  <select
                    className="form-select"
                    value={selectedType}
                    onChange={(e) =>
                      setSelectedType(e.target.value)
                    }
                  >

                    <option value="">
                      All Types
                    </option>

                    <option value="Indoor">
                      Indoor
                    </option>

                    <option value="Outdoor">
                      Outdoor
                    </option>

                  </select>

                </div>


                {/* Shape */}

                <div className="col-12 col-md-4">

                  <label className="form-label">
                    Shape
                  </label>


                  <select
                    className="form-select"
                    value={selectedShape}
                    onChange={(e) =>
                      setSelectedShape(e.target.value)
                    }
                  >

                    <option value="">
                      All Shapes
                    </option>

                    <option value="Square">
                      Square
                    </option>

                    <option value="Rectangle">
                      Rectangle
                    </option>

                    <option value="Circle">
                      Circle
                    </option>

                    <option value="Other">
                      Other
                    </option>

                  </select>

                </div>

              </div>


              {/* =================================
                  Apply Button
              ================================= */}

              <div className="text-end mt-4">

                <button
                  type="button"
                  className="btn btn-success"
                  onClick={() =>
                    setShowFilters(false)
                  }
                >

                  <i className="bi bi-check2 me-2"></i>

                  Apply Filter

                </button>

              </div>

            </div>

          </div>

        )}


        {/* =================================
            Products
        ================================= */}

        <div className="row g-4">

          {filteredProducts.map((product) => (

            <div
              className="col-6 col-lg-3"
              key={product.id}
            >

              <div className="coir-mat-card h-100"
                    onClick={() => navigate('/shop/coir-mat/product')} >


                {/* Product Image */}

                <img
                  src={product.image}
                  className="card-img-top"
                  alt={product.name}
                />


                {/* Product Details */}

                <div className="card-body">

                  <h5 className="card-title">
                    {product.name}
                  </h5>


                  <p className="coir-mat-size">
                    {product.length} × {product.breadth}
                  </p>


                  <h6 className="coir-mat-price">
                    ₹{product.price}
                  </h6>

                </div>

              </div>

            </div>

          ))}


          {/* =================================
              No Products Found
          ================================= */}

          {filteredProducts.length === 0 && (

            <div className="col-12 text-center py-5">

              <h5>
                No products found
              </h5>

              <p className="text-muted">
                Try changing your search or filter.
              </p>

            </div>

          )}

        </div>


      </div>

    </section>
  )
}


export default CoirMat