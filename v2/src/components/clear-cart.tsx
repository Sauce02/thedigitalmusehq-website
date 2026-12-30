'use client';
import { useEffect } from 'react';
import { clearCart } from '@/app/actions/clear-cart';
export function ClearCart() {
  useEffect(() => {
    void clearCart();
  }, []);
  return null;
}
