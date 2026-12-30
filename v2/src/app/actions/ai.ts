'use server';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { requireUser } from '@/lib/auth';
import { asUser } from '@/lib/db';
export async function deleteChat(f: FormData) {
  const u = await requireUser('/account/ai/'),
    id = z.uuid().safeParse(f.get('id'));
  if (id.success)
    await asUser(u.id, (tx) => tx`delete from ai_sessions where id = ${id.data} and user_id = ${u.id}`);
  revalidatePath('/account/ai');
}
export async function deleteAllChats() {
  const u = await requireUser('/account/ai/');
  await asUser(u.id, (tx) => tx`delete from ai_sessions where user_id = ${u.id}`);
  revalidatePath('/account/ai');
}
