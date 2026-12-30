import 'server-only';
import { asUser } from './db';
import { getUser } from './auth';
export async function isSaved(kind: 'product' | 'article' | 'course', id: string) {
  const u = await getUser();
  if (!u) return false;
  return (
    (
      await asUser(
        u.id,
        (tx) => tx`select 1 from saved_items where user_id = ${u.id} and kind = ${kind} and item_id = ${id}`,
      )
    ).length > 0
  );
}
export async function owns(productId: string) {
  const u = await getUser();
  if (!u) return false;
  return (
    (
      await asUser(
        u.id,
        (tx) =>
          tx`select 1 from entitlements where user_id = ${u.id} and product_id = ${productId} and revoked_at is null`,
      )
    ).length > 0
  );
}
