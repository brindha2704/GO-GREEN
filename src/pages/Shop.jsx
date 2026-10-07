import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

import CoirMat from './CoirMat'
import CoirPots from './CoirPots'
import CoirRoll from './CoirRoll'
import CoirLinear from './CoirLinear'

import '../styles/shop.css'


const categories = [
  {
    name: 'Coir Mat',
    description: 'Natural and durable coir mats',
    icon: '🌿',
  },
  {
    name: 'Coir Pots',
    description: 'Eco-friendly pots for your plants',
    icon: '🪴',
  },
  {
    name: 'Coir Roll',
    description: 'Flexible coir rolls for multiple uses',
    icon: '🌱',
  },
  {
    name: 'Coir Linear',
    description: 'Strong and versatile coir products',
    icon: '🍃',
  },
]


function Shop() {

  const [selectedCategory] = useState(null)

  const navigate = useNavigate()


  if (selectedCategory === 'Coir Mat') {
    return <CoirMat />
  }

  if (selectedCategory === 'Coir Pots') {
    return <CoirPots />
  }

  if (selectedCategory === 'Coir Roll') {
    return <CoirRoll />
  }

  if (selectedCategory === 'Coir Linear') {
    return <CoirLinear />
  }


  return (
    <section className="shop-page py-5">

      <div className="container">

        {/* Account */}
        <div className="shop-account-row">

          <button
            className="shop-account-btn"
            onClick={() => navigate('/shop/account')}
          >
            <i className="bi bi-person-circle"></i>

            <span>Account</span>
          </button>

        </div>


        {/* Heading */}
        <div className="shop-heading text-center mb-5">

          <span className="shop-label">
            GO GREEN COLLECTION
          </span>

          <h1>
            Shop Our Categories
          </h1>

          <p>
            Explore our range of natural and sustainable coir products.
          </p>

        </div>


        {/* Categories */}
        <div className="row g-4">

          {categories.map((category) => (

            <div
              className="col-6 col-lg-3"
              key={category.name}
            >

              <div
                className="category-card h-100"
                onClick={() => {

                  if (category.name === 'Coir Mat') {
                    navigate('/shop/coir-mat')
                  }

                  if (category.name === 'Coir Pots') {
                    navigate('/shop/coir-pots')
                  }

                  if (category.name === 'Coir Roll') {
                    navigate('/shop/coir-roll')
                  }

                  if (category.name === 'Coir Linear') {
                    navigate('/shop/coir-linear')
                  }

                }}
              >

                <div className="category-icon">
                  {category.icon}
                </div>


                <h3>
                  {category.name}
                </h3>


                <p>
                  {category.description}
                </p>


                <button
                  className="category-btn"
                  onClick={(e) => {
                    e.stopPropagation()

                    if (category.name === 'Coir Mat') {
                      navigate('/shop/coir-mat')
                    }

                    if (category.name === 'Coir Pots') {
                      navigate('/shop/coir-pots')
                    }

                    if (category.name === 'Coir Roll') {
                      navigate('/shop/coir-roll')
                    }

                    if (category.name === 'Coir Linear') {
                      navigate('/shop/coir-linear')
                    }
                  }}
                >
                  Explore

                  <span>
                    →
                  </span>

                </button>

              </div>

            </div>

          ))}

        </div>

      </div>

    </section>
  )
}


export default Shop