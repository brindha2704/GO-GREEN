import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  fetchCart as fetchCartApi,
  addToCartApi,
  updateCartItemApi,
  removeCartItemApi,
  ensureAuthToken,
} from '../services/api';

const CartContext = createContext();

export function CartProvider({ children }) {
  const [items, setItems] = useState([]);
  const [itemCount, setItemCount] = useState(0);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState(null);
  const [notification, setNotification] = useState(null);

  const showNotification = useCallback((message, type = 'success') => {
    setNotification({ message, type });
    setTimeout(() => {
      setNotification(null);
    }, 3500);
  }, []);

  const refreshCart = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      await ensureAuthToken();
      const data = await fetchCartApi();
      setItems(data.items || []);
      setItemCount(data.itemCount || 0);
      setTotal(data.total || 0);
    } catch (err) {
      console.error('Failed to load cart from backend:', err);
      setError(err.message || 'Unable to connect to cart service.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshCart();
  }, [refreshCart]);

  const addToCart = async (productId, quantity = 1, size = 'Standard', variantId = null) => {
    try {
      setActionLoading(true);
      setError(null);
      await ensureAuthToken();
      const res = await addToCartApi(productId, quantity, size, variantId);
      await refreshCart();
      showNotification(`Added ${quantity} × ${res.item?.name || 'item'} to your cart!`, 'success');
      return { success: true, item: res.item };
    } catch (err) {
      console.error('Add to cart failed:', err);
      showNotification(err.message || 'Failed to add item to cart.', 'danger');
      return { success: false, error: err.message };
    } finally {
      setActionLoading(false);
    }
  };

  const updateQuantity = async (cartItemId, newQuantity) => {
    if (newQuantity < 1) return;
    try {
      setActionLoading(true);
      setError(null);
      await updateCartItemApi(cartItemId, { quantity: newQuantity });
      await refreshCart();
    } catch (err) {
      console.error('Update quantity failed:', err);
      showNotification(err.message || 'Could not update item quantity.', 'danger');
    } finally {
      setActionLoading(false);
    }
  };

  const updateSize = async (cartItemId, newSize, variantId = null) => {
    try {
      setActionLoading(true);
      setError(null);
      await updateCartItemApi(cartItemId, { size: newSize, variantId });
      await refreshCart();
    } catch (err) {
      console.error('Update size failed:', err);
      showNotification(err.message || 'Could not update size.', 'danger');
    } finally {
      setActionLoading(false);
    }
  };

  const removeFromCart = async (cartItemId) => {
    try {
      setActionLoading(true);
      setError(null);
      await removeCartItemApi(cartItemId);
      await refreshCart();
      showNotification('Item removed from cart.', 'info');
    } catch (err) {
      console.error('Remove from cart failed:', err);
      showNotification(err.message || 'Could not remove item.', 'danger');
    } finally {
      setActionLoading(false);
    }
  };

  const clearCartState = () => {
    setItems([]);
    setItemCount(0);
    setTotal(0);
  };

  return (
    <CartContext.Provider
      value={{
        items,
        itemCount,
        total,
        loading,
        actionLoading,
        error,
        notification,
        refreshCart,
        addToCart,
        updateQuantity,
        updateSize,
        removeFromCart,
        clearCartState,
        showNotification,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}
