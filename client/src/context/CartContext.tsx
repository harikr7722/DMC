import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { apiRequest } from '../lib/api';
import type { Cart, ProductCategory } from '../types';
import { useCurrency } from './CurrencyContext';

export interface AddCartPayload {
  category: ProductCategory;
  rateOrOptionId: string;
  travelDate: string;
  endDate?: string;
  quantity?: number;
  details?: Record<string, unknown>;
}

interface CartContextValue {
  cart: Cart | null;
  loading: boolean;
  toast: string | null;
  showToast: (msg: string) => void;
  refreshCart: () => Promise<void>;
  addToCart: (payload: AddCartPayload) => Promise<Cart>;
  updateItem: (itemId: string, patch: Record<string, unknown>) => Promise<Cart>;
  removeItem: (itemId: string) => Promise<Cart>;
  applyPromo: (code: string | null) => Promise<{ valid: boolean; message: string }>;
  revalidate: () => Promise<{ valid: boolean; issues: Array<{ itemId: string; productName: string; issue: string; severity: string }> }>;
  setCartDirect: (cart: Cart | null) => void;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const { currency } = useCurrency();
  const [cart, setCart] = useState<Cart | null>(null);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3600);
  }, []);

  const refreshCart = useCallback(async () => {
    try {
      setLoading(true);
      const res = await apiRequest<{ cart: Cart }>('/cart', { currencyOverride: currency });
      setCart(res.cart);
    } catch {
      // ignore initial offline error
    } finally {
      setLoading(false);
    }
  }, [currency]);

  useEffect(() => {
    refreshCart();
  }, [refreshCart]);

  const addToCart = async (payload: AddCartPayload) => {
    const res = await apiRequest<{ cart: Cart }>('/cart/items', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setCart(res.cart);
    showToast(`Added to your trip cart (${res.cart.itemCount} item${res.cart.itemCount === 1 ? '' : 's'})`);
    return res.cart;
  };

  const updateItem = async (itemId: string, patch: Record<string, unknown>) => {
    const res = await apiRequest<{ cart: Cart }>(`/cart/items/${itemId}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    setCart(res.cart);
    return res.cart;
  };

  const removeItem = async (itemId: string) => {
    const res = await apiRequest<{ cart: Cart }>(`/cart/items/${itemId}`, {
      method: 'DELETE',
    });
    setCart(res.cart);
    showToast('Item removed from cart');
    return res.cart;
  };

  const applyPromo = async (code: string | null) => {
    const res = await apiRequest<{ cart: Cart; validation: { valid: boolean; message: string } }>('/cart/promo', {
      method: 'POST',
      body: JSON.stringify({ code }),
    });
    setCart(res.cart);
    return res.validation;
  };

  const revalidate = async () => {
    const res = await apiRequest<{
      valid: boolean;
      issues: Array<{ itemId: string; productName: string; issue: string; severity: string }>;
      cart: Cart;
    }>('/cart/revalidate', { method: 'POST' });
    setCart(res.cart);
    return { valid: res.valid, issues: res.issues };
  };

  return (
    <CartContext.Provider
      value={{
        cart,
        loading,
        toast,
        showToast,
        refreshCart,
        addToCart,
        updateItem,
        removeItem,
        applyPromo,
        revalidate,
        setCartDirect: setCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
}
