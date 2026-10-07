import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'

import Shop from './pages/Shop'
import CoirMat from './pages/CoirMat'
import CoirPots from './pages/CoirPots'
import CoirRoll from './pages/CoirRoll'
import CoirLinear from './pages/CoirLinear'
import CoirMatProduct from './pages/CoirMatProduct'
import Account from './pages/Account'
import Orders from './pages/Orders'
import Wishlist from './pages/Wishlist'
import CoirPotsProduct from './pages/CoirPotsProduct'
import CoirRollProduct from './pages/CoirRollProduct'
import CoirLinearProduct from './pages/CoirLinearProduct'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/shop" replace />} />

        {/* Shop Categories */}
        <Route path="/shop" element={<Shop />} />

        {/* Category Pages */}
        <Route path="/shop/coir-mat" element={<CoirMat />} />
        <Route path="/shop/coir-pots" element={<CoirPots />} />
        <Route path="/shop/coir-pots/:productId" element={<CoirPotsProduct />} />
        <Route path="/shop/coir-roll" element={<CoirRoll />} />
        <Route path="/shop/coir-roll/:productId" element={<CoirRollProduct />} />
        <Route path="/shop/coir-linear" element={<CoirLinear />} />
        <Route path="/shop/coir-linear/:productId" element={<CoirLinearProduct />} />
        <Route path="/shop/coir-mat/product" element={<CoirMatProduct />} />
        <Route path="/shop/account" element={<Account />} />
        <Route path="/shop/account/orders" element={<Orders />} />
        <Route path="/shop/account/wishlist" element={<Wishlist />} />
        
        

      </Routes>
    </BrowserRouter>
  )
}

export default App