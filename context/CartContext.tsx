"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { Product, ColorSwatch, CartItem } from "@/types";
import { INITIAL_SETTINGS, StoreSettings } from "@/lib/services/adminData";
import { settingsService } from "@/lib/services/settingsService";

interface CartContextType {
  cart: CartItem[];
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  addToCart: (product: Product, color: ColorSwatch, size: string, quantity?: number) => void;
  updateQuantity: (itemId: string, delta: number) => void;
  removeFromCart: (itemId: string) => void;
  clearCart: () => void;
  totalCount: number;
  subtotal: number;
  toastMessage: string | null;
  clearToast: () => void;
  storeSettings: StoreSettings;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [storeSettings, setStoreSettings] = useState<StoreSettings>(INITIAL_SETTINGS);

  const [isCartOpen, setIsCartOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    settingsService
      .getStorefrontSettings()
      .then((live) => {
        if (active && live) {
          setStoreSettings(live);
        }
      })
      .catch(() => {
        // Retain defaults if public settings fetch fails offline
      });
    return () => {
      active = false;
    };
  }, []);

  const addToCart = (product: Product, color: ColorSwatch, size: string, quantity = 1) => {
    // Inventory enforcement: check stock availability
    if (!product.inStock || (product.stock !== undefined && product.stock <= 0)) {
      setToastMessage(`Sorry, "${product.name}" is currently out of stock.`);
      return;
    }

    const itemKey = `${product.id}-${color.name}-${size}`;
    setCart((prev) => {
      const existing = prev.find((item) => item.id === itemKey);
      if (existing) {
        const nextQty = existing.quantity + quantity;
        if (product.stock !== undefined && nextQty > product.stock) {
          setToastMessage(`Cannot add more. Only ${product.stock} available in stock.`);
          return prev;
        }
        return prev.map((item) =>
          item.id === itemKey ? { ...item, quantity: nextQty } : item
        );
      }

      if (product.stock !== undefined && quantity > product.stock) {
        setToastMessage(`Cannot add ${quantity}. Only ${product.stock} available in stock.`);
        return prev;
      }

      return [
        ...prev,
        {
          id: itemKey,
          product,
          selectedColor: color,
          selectedSize: size,
          quantity,
        },
      ];
    });

    setToastMessage(`Added "${product.name}" to bag!`);
    setIsCartOpen(true);
  };

  const updateQuantity = (itemId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.id === itemId) {
            const newQty = item.quantity + delta;
            if (delta > 0 && item.product.stock !== undefined && newQty > item.product.stock) {
              setToastMessage(`Only ${item.product.stock} units available in stock.`);
              return item;
            }
            return newQty > 0 ? { ...item, quantity: newQty } : null;
          }
          return item;
        })
        .filter(Boolean) as CartItem[]
    );
  };

  const removeFromCart = (itemId: string) => {
    setCart((prev) => prev.filter((item) => item.id !== itemId));
  };

  const clearCart = () => {
    setCart([]);
  };

  const totalCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0);

  useEffect(() => {
    if (toastMessage) {
      const timer = setTimeout(() => setToastMessage(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toastMessage]);

  const clearToast = () => setToastMessage(null);

  return (
    <CartContext.Provider
      value={{
        cart,
        isCartOpen,
        setIsCartOpen,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
        totalCount,
        subtotal,
        toastMessage,
        clearToast,
        storeSettings,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
};

