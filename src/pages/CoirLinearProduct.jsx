import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'

import { coirLinearProducts } from '../data/coirLinear'

import coirLinear1 from '../assets/images/coir-linear-1.jpg'
import coirLinear2 from '../assets/images/coir-linear-2.jpg'
import coirLinear3 from '../assets/images/coir-linear-3.jpg'
import coirLinear4 from '../assets/images/coir-linear-4.jpg'

import '../styles/coir-mat-product.css'

function CoirLinearProduct() {
  const navigate = useNavigate()
  const { productId } = useParams()

  const product = coirLinearProducts.find(
    (item) => item.id === Number(productId)
  )

  const images = [
    coirLinear1,
    coirLinear2,
    coirLinear3,
    coirLinear4,
  ]

  const [activeImage, setActiveImage] = useState(0)
  const [quantity, setQuantity] = useState(1)
  const [wishlist, setWishlist] = useState(false)

  const [activeTab, setActiveTab] = useState('description')

  const [reviews, setReviews] = useState([])

  const [selectedRating, setSelectedRating] = useState(0)
  const [reviewName, setReviewName] = useState('')
  const [reviewText, setReviewText] = useState('')
  const [reviewMessage, setReviewMessage] = useState('')

  if (!product) {
    return (
      <section className="product-detail-page">
        <div className="container">

          <button
            className="product-back-btn"
            onClick={() =>
              navigate('/shop/coir-linear')
            }
          >
            <i className="bi bi-arrow-left"></i>
            <span>Back to Coir Linear</span>
          </button>

          <h2>Product not found</h2>

        </div>
      </section>
    )
  }

  const wishlistId =
    `coir-linear-${product.id}`

  const reviewStorageKey =
    `gogreen-coir-linear-${product.id}-reviews`

  /*
   * LOAD WISHLIST
   */

  useEffect(() => {
    const savedWishlist =
      localStorage.getItem(
        'gogreen-wishlist'
      )

    if (!savedWishlist) {
      setWishlist(false)
      return
    }

    try {
      const items = JSON.parse(savedWishlist)

      setWishlist(
        items.some(
          (item) =>
            item.id === wishlistId
        )
      )
    } catch {
      setWishlist(false)
    }
  }, [wishlistId])

  /*
   * LOAD REVIEWS
   */

  useEffect(() => {
    const savedReviews =
      localStorage.getItem(
        reviewStorageKey
      )

    if (!savedReviews) {
      setReviews([])
      return
    }

    try {
      setReviews(
        JSON.parse(savedReviews)
      )
    } catch {
      setReviews([])
    }
  }, [reviewStorageKey])

  /*
   * WISHLIST
   */

  const toggleWishlist = () => {
    const savedWishlist =
      localStorage.getItem(
        'gogreen-wishlist'
      )

    let wishlistItems = []

    if (savedWishlist) {
      try {
        wishlistItems =
          JSON.parse(savedWishlist)
      } catch {
        wishlistItems = []
      }
    }

    const wishlistProduct = {
      id: wishlistId,
      name: product.name,
      price: product.price,
      oldPrice: product.price,
      discount: '',
      image: product.image,
      category: 'COIR LINEAR',
    }

    const exists =
      wishlistItems.some(
        (item) =>
          item.id === wishlistProduct.id
      )

    if (exists) {
      const updated =
        wishlistItems.filter(
          (item) =>
            item.id !== wishlistProduct.id
        )

      localStorage.setItem(
        'gogreen-wishlist',
        JSON.stringify(updated)
      )

      setWishlist(false)
    } else {
      const updated = [
        ...wishlistItems,
        wishlistProduct,
      ]

      localStorage.setItem(
        'gogreen-wishlist',
        JSON.stringify(updated)
      )

      setWishlist(true)
    }
  }

  /*
   * SUBMIT REVIEW
   */

  const submitReview = () => {
    setReviewMessage('')

    if (!reviewName.trim()) {
      setReviewMessage(
        'Please enter your name.'
      )
      return
    }

    if (selectedRating === 0) {
      setReviewMessage(
        'Please select a rating.'
      )
      return
    }

    if (!reviewText.trim()) {
      setReviewMessage(
        'Please write your review.'
      )
      return
    }

    const newReview = {
      id: Date.now(),
      name: reviewName.trim(),
      rating: selectedRating,
      comment: reviewText.trim(),
      date: new Date().toLocaleDateString(
        'en-IN',
        {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        }
      ),
    }

    const updatedReviews = [
      ...reviews,
      newReview,
    ]

    setReviews(updatedReviews)

    localStorage.setItem(
      reviewStorageKey,
      JSON.stringify(updatedReviews)
    )

    setSelectedRating(0)
    setReviewName('')
    setReviewText('')

    setReviewMessage(
      'Review submitted successfully!'
    )
  }

  /*
   * RATING
   */

  const averageRating =
    reviews.length > 0
      ? reviews.reduce(
          (total, review) =>
            total + review.rating,
          0
        ) / reviews.length
      : 0

  const roundedRating =
    Math.round(averageRating)

  return (
    <section className="product-detail-page">

      <div className="container">

        {/* BACK */}

        <button
          className="product-back-btn"
          onClick={() =>
            navigate('/shop/coir-linear')
          }
        >
          <i className="bi bi-arrow-left"></i>
          <span>Back to Product</span>
        </button>

        {/* BREADCRUMB */}

        <div className="product-breadcrumb">

          <button
            onClick={() =>
              navigate('/shop')
            }
          >
            Shop
          </button>

          <i className="bi bi-chevron-right"></i>

          <button
            onClick={() =>
              navigate('/shop/coir-linear')
            }
          >
            Coir Linear
          </button>

          <i className="bi bi-chevron-right"></i>

          <strong>
            {product.name}
          </strong>

        </div>

        {/* MAIN PRODUCT */}

        <div className="product-main">

          {/* GALLERY */}

          <div className="product-gallery">

            <div className="product-main-image">

              <button
                type="button"
                className="product-slider-arrow product-slider-prev"
                onClick={() =>
                  setActiveImage(
                    activeImage === 0
                      ? images.length - 1
                      : activeImage - 1
                  )
                }
                aria-label="Previous image"
              >
                <i className="bi bi-chevron-left"></i>
              </button>

              <img
                src={images[activeImage]}
                alt={product.name}
              />

              <button
                type="button"
                className="product-slider-arrow product-slider-next"
                onClick={() =>
                  setActiveImage(
                    activeImage ===
                    images.length - 1
                      ? 0
                      : activeImage + 1
                  )
                }
                aria-label="Next image"
              >
                <i className="bi bi-chevron-right"></i>
              </button>

            </div>

            {/* THUMBNAILS */}

            <div className="product-thumbnails">

              {images.map(
                (image, index) => (

                  <button
                    key={index}
                    type="button"
                    className={
                      activeImage === index
                        ? 'product-thumb active'
                        : 'product-thumb'
                    }
                    onClick={() =>
                      setActiveImage(index)
                    }
                  >
                    <img
                      src={image}
                      alt={`Product ${index + 1}`}
                    />
                  </button>

                )
              )}

            </div>

          </div>

          {/* DETAILS */}

          <div className="product-details">

            <span className="product-badge">
              COIR LINEAR
            </span>

            <h1>
              {product.name}
            </h1>

            {/* RATING */}

            <div className="product-rating">

              {reviews.length > 0 ? (

                <>
                  <div className="rating-stars">

                    {[1, 2, 3, 4, 5].map(
                      (star) => (

                        <i
                          key={star}
                          className={
                            roundedRating >= star
                              ? 'bi bi-star-fill'
                              : 'bi bi-star'
                          }
                        ></i>

                      )
                    )}

                  </div>

                  <span>
                    {averageRating.toFixed(1)}
                  </span>

                  <button
                    onClick={() =>
                      setActiveTab('reviews')
                    }
                  >
                    {reviews.length} review
                    {reviews.length !== 1
                      ? 's'
                      : ''}
                  </button>
                </>

              ) : (

                <button
                  onClick={() =>
                    setActiveTab('reviews')
                  }
                >
                  No ratings yet
                </button>

              )}

            </div>

            {/* DESCRIPTION */}

            <p className="product-short-description">
              Natural and durable coir linear
              made from coconut fiber. Suitable
              for indoor and outdoor applications
              requiring a strong natural material.
            </p>

            {/* PRICE */}

            <div className="product-price-row">

              <div className="product-price-box">

                <strong>
                  ₹{product.price}
                </strong>

              </div>

              <div className="product-small-actions">

                <button
                  type="button"
                  className={
                    wishlist
                      ? 'small-action active'
                      : 'small-action'
                  }
                  onClick={toggleWishlist}
                  aria-label="Wishlist"
                >
                  <i
                    className={
                      wishlist
                        ? 'bi bi-heart-fill'
                        : 'bi bi-heart'
                    }
                  ></i>
                </button>

                <button
                  type="button"
                  className="small-action"
                  aria-label="Share"
                >
                  <i className="bi bi-share"></i>
                </button>

              </div>

            </div>

            {/* QUANTITY */}

            <div className="product-quantity">

              <span>Quantity</span>

              <div className="quantity-box">

                <button
                  type="button"
                  onClick={() =>
                    setQuantity(
                      Math.max(
                        1,
                        quantity - 1
                      )
                    )
                  }
                >
                  −
                </button>

                <span>
                  {quantity}
                </span>

                <button
                  type="button"
                  onClick={() =>
                    setQuantity(
                      quantity + 1
                    )
                  }
                >
                  +
                </button>

              </div>

            </div>

            {/* BUTTONS */}

            <div className="product-buttons">

              <button
                type="button"
                className="cart-button"
              >
                <i className="bi bi-cart-plus"></i>
                Add to Cart
              </button>

              <button
                type="button"
                className="buy-button"
              >
                Buy Now
              </button>

            </div>

            {/* ECO FEATURES */}

            <div className="eco-feature-row">

              <div className="eco-item">

                <div className="eco-icon">
                  <i className="bi bi-leaf"></i>
                </div>

                <div>
                  <strong>
                    Eco Friendly
                  </strong>

                  <span>
                    Natural material
                  </span>
                </div>

              </div>

              <div className="eco-item">

                <div className="eco-icon">
                  <i className="bi bi-shield-check"></i>
                </div>

                <div>
                  <strong>
                    Durable
                  </strong>

                  <span>
                    Long lasting
                  </span>
                </div>

              </div>

              <div className="eco-item">

                <div className="eco-icon">
                  <i className="bi bi-recycle"></i>
                </div>

                <div>
                  <strong>
                    Sustainable
                  </strong>

                  <span>
                    Eco friendly
                  </span>
                </div>

              </div>

              <div className="eco-item">

                <div className="eco-icon">
                  <i className="bi bi-tree"></i>
                </div>

                <div>
                  <strong>
                    Natural Fiber
                  </strong>

                  <span>
                    Coconut coir
                  </span>
                </div>

              </div>

            </div>

          </div>

        </div>

        {/* PRODUCT INFORMATION */}

        <div className="product-information">

          {/* TABS */}

          <div className="product-tabs">

            <button
              className={
                activeTab === 'description'
                  ? 'active'
                  : ''
              }
              onClick={() =>
                setActiveTab('description')
              }
            >
              Description
            </button>

            <button
              className={
                activeTab === 'specifications'
                  ? 'active'
                  : ''
              }
              onClick={() =>
                setActiveTab('specifications')
              }
            >
              Specifications
            </button>

            <button
              className={
                activeTab === 'reviews'
                  ? 'active'
                  : ''
              }
              onClick={() =>
                setActiveTab('reviews')
              }
            >
              Reviews ({reviews.length})
            </button>

          </div>

          {/* DESCRIPTION */}

          {activeTab === 'description' && (

            <div className="product-tab-content">

              <h2>
                Product Description
              </h2>

              <p>
                Our {product.name} is made
                using natural coconut coir
                fiber. It provides a strong
                and sustainable solution for
                various applications.
              </p>

              <ul>

                <li>
                  Made from natural coconut fiber
                </li>

                <li>
                  Strong and durable construction
                </li>

                <li>
                  Suitable for indoor and outdoor use
                </li>

                <li>
                  Eco-friendly natural material
                </li>

              </ul>

            </div>

          )}

          {/* SPECIFICATIONS */}

          {activeTab === 'specifications' && (

            <div className="product-tab-content">

              <h2>
                Specifications
              </h2>

              <div className="specifications-list">

                <div>
                  <span>
                    Size
                  </span>

                  <strong>
                    {product.size}
                  </strong>
                </div>

                <div>
                  <span>
                    Dimensions
                  </span>

                  <strong>
                    {product.length} × {product.breadth}
                  </strong>
                </div>

                <div>
                  <span>
                    Material
                  </span>

                  <strong>
                    Natural Coir Fiber
                  </strong>
                </div>

                <div>
                  <span>
                    Type
                  </span>

                  <strong>
                    {product.type}
                  </strong>
                </div>

                <div>
                  <span>
                    Shape
                  </span>

                  <strong>
                    {product.shape}
                  </strong>
                </div>

                <div>
                  <span>
                    Category
                  </span>

                  <strong>
                    Coir Linear
                  </strong>
                </div>

              </div>

            </div>

          )}

          {/* REVIEWS */}

          {activeTab === 'reviews' && (

            <div className="reviews-content">

              {/* WRITE REVIEW */}

              <div className="review-form">

                <h2>
                  Write a Review
                </h2>

                <p>
                  Share your experience with
                  this product.
                </p>

                <div className="rating-input">

                  <label>
                    Your Rating
                  </label>

                  <div>

                    {[1, 2, 3, 4, 5].map(
                      (star) => (

                        <button
                          key={star}
                          type="button"
                          className={
                            selectedRating >= star
                              ? 'selected'
                              : ''
                          }
                          onClick={() =>
                            setSelectedRating(
                              star
                            )
                          }
                        >
                          <i
                            className={
                              selectedRating >= star
                                ? 'bi bi-star-fill'
                                : 'bi bi-star'
                            }
                          ></i>
                        </button>

                      )
                    )}

                  </div>

                </div>

                <div className="review-field">

                  <label>
                    Your Name
                  </label>

                  <input
                    type="text"
                    value={reviewName}
                    onChange={(e) =>
                      setReviewName(
                        e.target.value
                      )
                    }
                    placeholder="Enter your name"
                  />

                </div>

                <div className="review-field">

                  <label>
                    Your Review
                  </label>

                  <textarea
                    rows={4}
                    value={reviewText}
                    onChange={(e) =>
                      setReviewText(
                        e.target.value
                      )
                    }
                    placeholder="Write your review..."
                  ></textarea>

                </div>

                {reviewMessage && (

                  <p className="review-message">
                    {reviewMessage}
                  </p>

                )}

                <button
                  type="button"
                  className="submit-review"
                  onClick={submitReview}
                >
                  <i className="bi bi-send"></i>
                  Submit Review
                </button>

              </div>

              {/* CUSTOMER REVIEWS */}

              <div className="customer-review-area">

                <div className="review-heading">

                  <h2>
                    Customer Reviews
                  </h2>

                  <span>
                    {reviews.length} review
                    {reviews.length !== 1
                      ? 's'
                      : ''}
                  </span>

                </div>

                {reviews.length > 0 ? (

                  <div className="review-list">

                    {reviews.map(
                      (review) => (

                        <div
                          className="single-review"
                          key={review.id}
                        >

                          <div className="review-name">

                            <div className="review-person-icon">
                              <i className="bi bi-person"></i>
                            </div>

                            <strong>
                              {review.name}
                            </strong>

                          </div>

                          <div className="review-rating">

                            {[1, 2, 3, 4, 5].map(
                              (star) => (

                                <i
                                  key={star}
                                  className={
                                    review.rating >= star
                                      ? 'bi bi-star-fill'
                                      : 'bi bi-star'
                                  }
                                ></i>

                              )
                            )}

                          </div>

                          <p className="review-text">
                            {review.comment}
                          </p>

                          <span className="review-date">
                            {review.date}
                          </span>

                        </div>

                      )
                    )}

                  </div>

                ) : (

                  <div className="empty-reviews">

                    <i className="bi bi-chat-square-text"></i>

                    <h3>
                      No Reviews Yet
                    </h3>

                    <p>
                      Be the first customer to
                      review this product.
                    </p>

                  </div>

                )}

              </div>

            </div>

          )}

        </div>

        {/* KEY FEATURES */}

        <div className="key-features">

          <h2>
            Key Features
          </h2>

          <div className="features-grid">

            <div className="feature-card">

              <div className="feature-icon">
                <i className="bi bi-leaf"></i>
              </div>

              <div>
                <strong>
                  100% Natural Coir
                </strong>

                <span>
                  Made using natural
                  coconut fiber.
                </span>
              </div>

            </div>

            <div className="feature-card">

              <div className="feature-icon">
                <i className="bi bi-shield-check"></i>
              </div>

              <div>
                <strong>
                  Highly Durable
                </strong>

                <span>
                  Designed for long-term
                  everyday use.
                </span>
              </div>

            </div>

            <div className="feature-card">

              <div className="feature-icon">
                <i className="bi bi-rulers"></i>
              </div>

              <div>
                <strong>
                  Multiple Sizes
                </strong>

                <span>
                  Available in different
                  dimensions.
                </span>
              </div>

            </div>

            <div className="feature-card">

              <div className="feature-icon">
                <i className="bi bi-recycle"></i>
              </div>

              <div>
                <strong>
                  Eco Friendly
                </strong>

                <span>
                  Natural and sustainable
                  material.
                </span>
              </div>

            </div>

          </div>

        </div>

      </div>

    </section>
  )
}

export default CoirLinearProduct