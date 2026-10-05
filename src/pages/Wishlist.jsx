import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import '../styles/wishlist.css'

function Wishlist() {
  const navigate = useNavigate()

  const [wishlistItems, setWishlistItems] = useState([])

  useEffect(() => {
    const savedWishlist = localStorage.getItem('gogreen-wishlist')

    if (!savedWishlist) {
      setWishlistItems([])
      return
    }

    try {
      const items = JSON.parse(savedWishlist)
      setWishlistItems(items)
    } catch {
      setWishlistItems([])
    }
  }, [])

  const removeFromWishlist = (id) => {
    const updatedWishlist = wishlistItems.filter(
      (item) => item.id !== id
    )

    setWishlistItems(updatedWishlist)

    localStorage.setItem(
      'gogreen-wishlist',
      JSON.stringify(updatedWishlist)
    )
  }

  return (
    <section className="wishlist-page">
      <div className="container">

        {/* Back to Account */}
        <button
          className="wishlist-back-btn"
          onClick={() => navigate('/shop/account')}
        >
          <i className="bi bi-arrow-left"></i>
          <span>Back to Account</span>
        </button>

        {/* Heading */}
        <div className="wishlist-heading">
          <h1>My Wishlist</h1>
          <p>Products you saved for later</p>
        </div>

        {/* Wishlist Products */}
        {wishlistItems.length > 0 ? (
          <div className="wishlist-products">

            {wishlistItems.map((product) => (
              <div
                className="wishlist-product-card"
                key={product.id}
              >

                {/* Product Image */}
                <div className="wishlist-product-image">
                  <img
                    src={product.image}
                    alt={product.name}
                  />
                </div>

                {/* Product Details */}
                <div className="wishlist-product-details">

                  <span className="wishlist-product-category">
                    {product.category}
                  </span>

                  <h2>{product.name}</h2>

                  <div className="wishlist-price-row">
                    <strong>₹{product.price}</strong>

                    <span className="wishlist-old-price">
                      ₹{product.oldPrice}
                    </span>

                    <span className="wishlist-discount">
                      {product.discount}
                    </span>
                  </div>

                  {/* Actions */}
                  <div className="wishlist-actions">

                    <button
                      className="wishlist-view-btn"
                      onClick={() =>
                        navigate('/shop/coir-mat/product')
                      }
                    >
                      <i className="bi bi-eye"></i>
                      View Product
                    </button>

                    <button
                      className="wishlist-remove-btn"
                      onClick={() =>
                        removeFromWishlist(product.id)
                      }
                    >
                      <i className="bi bi-trash"></i>
                      Remove
                    </button>

                  </div>

                </div>

              </div>
            ))}

          </div>
        ) : (
          /* Empty Wishlist */
          <div className="wishlist-empty">

            <div className="wishlist-empty-icon">
              <i className="bi bi-heart"></i>
            </div>

            <h2>Your Wishlist is Empty</h2>

            <p>
              Products you add to your wishlist will appear here.
            </p>

            <button
              className="wishlist-shop-btn"
              onClick={() => navigate('/shop')}
            >
              <i className="bi bi-shop me-2"></i>
              Explore Products
            </button>

          </div>
        )}

      </div>
    </section>
  )
}

export default Wishlist