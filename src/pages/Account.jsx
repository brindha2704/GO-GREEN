import { useNavigate } from 'react-router-dom'

import '../styles/account.css'


function Account() {

  const navigate = useNavigate()

  return (
    <section className="account-page">

      <div className="container">

        {/* Back */}
        <button
          className="account-back-btn"
          onClick={() => navigate('/shop')}
        >
          <i className="bi bi-arrow-left"></i>
          <span>Back to Shop</span>
        </button>


        {/* Account Heading */}
        <div className="account-heading">

          <div className="account-icon">
            <i className="bi bi-person"></i>
          </div>

          <div>
            <h1>My Account</h1>

            <p>
              Manage your profile, orders and wishlist
            </p>
          </div>

        </div>


        {/* Customer Details */}
        <div className="customer-details">

          <h2>Customer Details</h2>

          <div className="customer-info-grid">

            <div className="customer-info">
              <span>Name</span>
              <strong>Customer Name</strong>
            </div>

            <div className="customer-info">
              <span>Phone Number</span>
              <strong>+91 XXXXX XXXXX</strong>
            </div>

            <div className="customer-info">
              <span>Email</span>
              <strong>customer@email.com</strong>
            </div>

            <div className="customer-info">
              <span>Delivery Address</span>
              <strong>
                Customer Delivery Address
              </strong>
            </div>

          </div>

        </div>


        {/* Account Options */}
        <div className="account-options">

          <button
            className="account-option-btn"
            onClick={() => navigate('/shop/account/orders')}
          >

            <i className="bi bi-bag-check"></i>

            <div>
              <strong>Ordered</strong>

              <span>
                View your orders
              </span>
            </div>

            <i className="bi bi-chevron-right"></i>

          </button>


          <button
            className="account-option-btn"
            onClick={() => navigate('/shop/account/wishlist')}
          >

            <i className="bi bi-heart"></i>

            <div>
              <strong>Wishlist</strong>

              <span>
                View your saved products
              </span>
            </div>

            <i className="bi bi-chevron-right"></i>

          </button>

        </div>

      </div>

    </section>
  )
}


export default Account