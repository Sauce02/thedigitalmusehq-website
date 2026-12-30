'use server';
import { cookies } from 'next/headers';
import { revalidatePath } from 'next/cache';
export async function clearCart() {
  const c = await cookies();
  if (c.get('muse_cart')) {
    c.delete('muse_cart');
    revalidatePath('/', 'layout');
  }
}
