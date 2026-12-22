import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { App } from 'antd';
import { api, extractErrorMessage } from '../services/api';
import { useAuth } from './AuthContext';

const WishlistContext = createContext(null);

export function WishlistProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const { message } = App.useApp();
  const [wishlistIds, setWishlistIds] = useState([]);
  const [wishlistItems, setWishlistItems] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchWishlist = useCallback(async () => {
    if (!isAuthenticated) {
      setWishlistIds([]);
      setWishlistItems([]);
      return;
    }
    setLoading(true);
    try {
      const { data } = await api.get('/wishlist');
      setWishlistItems(data.items || []);
      setWishlistIds(data.propertyIds || []);
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    fetchWishlist();
  }, [fetchWishlist]);

  const isWishlisted = useCallback(
    (propertyId) => wishlistIds.includes(String(propertyId)),
    [wishlistIds]
  );

  const toggleWishlist = async (propertyId) => {
    if (!isAuthenticated) {
      message.info('Please log in to save properties to your wishlist.');
      return false;
    }
    const idStr = String(propertyId);
    const exists = wishlistIds.includes(idStr);
    try {
      if (exists) {
        await api.delete(`/wishlist/${idStr}`);
        setWishlistIds((prev) => prev.filter((id) => id !== idStr));
        setWishlistItems((prev) => prev.filter((i) => i.property?._id !== idStr));
        message.success('Removed from wishlist');
      } else {
        await api.post(`/wishlist/${idStr}`);
        setWishlistIds((prev) => [...prev, idStr]);
        message.success('Saved to wishlist');
        fetchWishlist();
      }
      return true;
    } catch (err) {
      message.error(extractErrorMessage(err));
      return false;
    }
  };

  return (
    <WishlistContext.Provider
      value={{ wishlistIds, wishlistItems, loading, isWishlisted, toggleWishlist, fetchWishlist }}
    >
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist() {
  return useContext(WishlistContext);
}
