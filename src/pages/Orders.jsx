import { useNavigate } from 'react-router-dom'

import '../styles/orders.css'


function Orders() {

  const navigate = useNavigate()

  return (
    <section className="orders-page">

      <div className="container">

        {/* Back */}
        <button
          className="orders-back-btn"
          onClick={() => navigate('/shop/account')}
        >
          <i className="bi bi-arrow-left"></i>
          <span>Back to Account</span>
        </button>


        {/* Heading */}
        <div className="orders-heading">

          <h1>My Orders</h1>

          <p>
            View your previous and current orders
          </p>

        </div>


        {/* Empty Orders */}
        <div className="orders-empty">

          <div className="orders-empty-icon">
            <i className="bi bi-bag"></i>
          </div>

          <h2>No Orders Yet</h2>

          <p>
            Your ordered products will appear here.
          </p>

          <button
            className="orders-shop-btn"
            onClick={() => navigate('/shop')}
          >
            <i className="bi bi-shop me-2"></i>
            Continue Shopping
          </button>

        </div>

      </div>

    </section>
  )
}


export default Orders