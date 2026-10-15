import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  fetchWishlist as fetchWishlistApi,
  addToWishlistApi,
  removeFromWishlistApi,
  ensureAuthToken,
} from '../services/api';

const WishlistContext = createContext();

export function WishlistProvider({ children }) {
  const [wishlistItems, setWishlistItems] = useState([]);
  const [wishlistIds, setWishlistIds] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  const [wishlistNotification, setWishlistNotification] = useState(null);

  const showWishlistNotification = useCallback((message, type = 'success') => {
    setWishlistNotification({ message, type });
    setTimeout(() => {
      setWishlistNotification(null);
    }, 3500);
  }, []);

  const refreshWishlist = useCallback(async () => {
    try {
      setLoading(true);
      await ensureAuthToken();
      const items = await fetchWishlistApi();
      setWishlistItems(items || []);
      const idSet = new Set((items || []).map((it) => Number(it.id)));
      setWishlistIds(idSet);
    } catch (err) {
      console.error('Failed to load wishlist:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshWishlist();
  }, [refreshWishlist]);

  const isWishlisted = useCallback(
    (productId) => wishlistIds.has(Number(productId)),
    [wishlistIds]
  );

  const toggleWishlist = async (productId) => {
    const numId = Number(productId);
    if (!numId) return;

    try {
      setActionLoading(true);
      await ensureAuthToken();
      if (wishlistIds.has(numId)) {
        await removeFromWishlistApi(numId);
        showWishlistNotification('Item removed from your wishlist.', 'info');
      } else {
        await addToWishlistApi(numId);
        showWishlistNotification('Item saved to your wishlist!', 'success');
      }
      await refreshWishlist();
    } catch (err) {
      console.error('Failed to toggle wishlist:', err);
      showWishlistNotification(err.message || 'Could not update wishlist.', 'danger');
    } finally {
      setActionLoading(false);
    }
  };

  const removeFromWishlist = async (productId) => {
    try {
      setActionLoading(true);
      await ensureAuthToken();
      await removeFromWishlistApi(productId);
      showWishlistNotification('Item removed from your wishlist.', 'info');
      await refreshWishlist();
    } catch (err) {
      console.error('Failed to remove from wishlist:', err);
      showWishlistNotification(err.message || 'Could not remove item.', 'danger');
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <WishlistContext.Provider
      value={{
        wishlistItems,
        wishlistIds,
        wishlistCount: wishlistItems.length,
        loading,
        actionLoading,
        isWishlisted,
        toggleWishlist,
        removeFromWishlist,
        refreshWishlist,
        wishlistNotification,
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist() {
  const context = useContext(WishlistContext);
  if (!context) {
    throw new Error('useWishlist must be used within a WishlistProvider');
  }
  return context;
}
