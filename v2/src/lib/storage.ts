import 'server-only';
import { getCloudflareContext } from '@opennextjs/cloudflare';
/** Private product files. Cloudflare R2 when deployed, a local folder in development. Never publicly addressable. */
interface Store {
  put(key: string, data: Uint8Array, type: string): Promise<void>;
  get(key: string): Promise<ReadableStream | null>;
  del(key: string): Promise<void>;
}
type R2 = {
  put(k: string, d: Uint8Array, o: object): Promise<unknown>;
  get(k: string): Promise<{ body: ReadableStream } | null>;
  delete(k: string): Promise<void>;
};
function r2(): R2 | null {
  try {
    return (getCloudflareContext().env as { FILES?: R2 }).FILES ?? null;
  } catch {
    return null;
  }
}
const KEY = /^[a-z0-9][a-z0-9\-/]*\/[A-Za-z0-9._-]+$/;
async function local(key: string) {
  const path = await import('node:path');
  return path.join(process.cwd(), '.storage', key);
}
export const storage: Store = {
  async put(key, data, type) {
    if (!KEY.test(key) || key.includes('..')) throw new Error('bad storage key');
    const b = r2();
    if (b) {
      await b.put(key, data, { httpMetadata: { contentType: type } });
      return;
    }
    const fs = await import('node:fs/promises'),
      path = await import('node:path'),
      f = await local(key);
    await fs.mkdir(path.dirname(f), { recursive: true });
    await fs.writeFile(f, data);
  },
  async get(key) {
    const b = r2();
    if (b) return (await b.get(key))?.body ?? null;
    const fs = await import('node:fs'),
      s = await import('node:stream'),
      f = await local(key);
    return fs.existsSync(f) ? (s.Readable.toWeb(fs.createReadStream(f)) as ReadableStream) : null;
  },
  async del(key) {
    const b = r2();
    if (b) return b.delete(key);
    const fs = await import('node:fs/promises');
    await fs.rm(await local(key), { force: true });
  },
};
