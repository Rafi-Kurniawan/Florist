'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import type { PlacedCanvasItem } from '@/components/VisualBouquetCanvas';

export interface CartComponent {
  componentId: string;
  name: string;
  kind: 'ISI' | 'TAMBAHAN';
  unitPrice: number;
  qty: number;
  unitSize: number;
}

export interface CartItem {
  id: string; // unique ID in cart
  type: 'READY' | 'CUSTOM';
  productId?: string;
  productName?: string;
  variantId?: string;
  variantName?: string;
  boxTypeName?: string;
  wrappingId?: string;
  wrappingName?: string;
  unitPrice: number;
  qty: number;
  lineTotal: number;
  image?: string;
  components?: CartComponent[];
  canvasItems?: PlacedCanvasItem[];
  cardMessage?: string;
}

interface CartContextType {
  items: CartItem[];
  addToCart: (item: Omit<CartItem, 'id'>) => void;
  updateCartItem: (cartItemId: string, updatedItem: Omit<CartItem, 'id'>) => void;
  removeFromCart: (cartItemId: string) => void;
  updateQty: (cartItemId: string, qty: number) => void;
  clearCart: () => void;
  subtotal: number;
  itemCount: number;
  loaded: boolean;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem('florist_cart');
      if (saved) {
        setItems(JSON.parse(saved));
      }
    } catch (e) {
      console.error('Failed to load cart from storage', e);
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (loaded) {
      try {
        localStorage.setItem('florist_cart', JSON.stringify(items));
      } catch (e) {
        console.error('Failed to save cart to storage', e);
      }
    }
  }, [items, loaded]);

  const addToCart = (newItem: Omit<CartItem, 'id'>) => {
    const id = `cart-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setItems((prev) => {
      // Jika produk siap beli sama sudah ada, tambahkan qty
      if (newItem.type === 'READY' && newItem.productId) {
        const existingIdx = prev.findIndex((i) => i.productId === newItem.productId);
        if (existingIdx > -1) {
          const updated = [...prev];
          const cur = updated[existingIdx];
          const newQty = cur.qty + newItem.qty;
          updated[existingIdx] = {
            ...cur,
            qty: newQty,
            lineTotal: cur.unitPrice * newQty,
          };
          return updated;
        }
      }
      return [...prev, { ...newItem, id }];
    });
  };

  const updateCartItem = (cartItemId: string, updatedItem: Omit<CartItem, 'id'>) => {
    setItems((prev) =>
      prev.map((item) => (item.id === cartItemId ? { ...updatedItem, id: cartItemId } : item))
    );
  };

  const removeFromCart = (cartItemId: string) => {
    setItems((prev) => prev.filter((i) => i.id !== cartItemId));
  };

  const updateQty = (cartItemId: string, qty: number) => {
    if (qty <= 0) {
      removeFromCart(cartItemId);
      return;
    }
    setItems((prev) =>
      prev.map((i) => {
        if (i.id === cartItemId) {
          return {
            ...i,
            qty,
            lineTotal: i.unitPrice * qty,
          };
        }
        return i;
      })
    );
  };

  const clearCart = () => {
    setItems([]);
  };

  const subtotal = items.reduce((sum, item) => sum + item.lineTotal, 0);
  const itemCount = items.reduce((sum, item) => sum + item.qty, 0);

  return (
    <CartContext.Provider
      value={{
        items,
        addToCart,
        updateCartItem,
        removeFromCart,
        updateQty,
        clearCart,
        subtotal,
        itemCount,
        loaded,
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
