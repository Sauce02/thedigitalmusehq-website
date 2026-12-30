import 'server-only';
import { randomUUID } from 'node:crypto';
import { sha256 } from './crypto';
import { storage } from './storage';
const MAX = 28 * 1024 * 1024;
const FILES: Record<string, string> = {
  pdf: 'application/pdf',
  zip: 'application/zip',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  csv: 'text/csv',
  txt: 'text/plain',
  epub: 'application/epub+zip',
  mp3: 'audio/mpeg',
  png: 'image/png',
  jpg: 'image/jpeg',
};
const MAGIC: Record<string, (b: Uint8Array) => boolean> = {
  pdf: (b) => txt(b, 0, 4) === '%PDF',
  zip: zip,
  xlsx: zip,
  docx: zip,
  pptx: zip,
  epub: zip,
  png: (b) => b[0] === 0x89 && txt(b, 1, 4) === 'PNG',
  jpg: (b) => b[0] === 0xff && b[1] === 0xd8,
  webp: (b) => txt(b, 0, 4) === 'RIFF' && txt(b, 8, 12) === 'WEBP',
};
function txt(b: Uint8Array, a: number, z: number) {
  return String.fromCharCode(...b.slice(a, z));
}
function zip(b: Uint8Array) {
  return b[0] === 0x50 && b[1] === 0x4b;
}
const ext = (n: string) => (n.toLowerCase().split('.').pop() ?? '').replace('jpeg', 'jpg');
/** Private product file. The name, size and real contents are checked before anything is stored. */
export async function putFile(slug: string, f: File) {
  const e = ext(f.name);
  if (!FILES[e]) throw new Error(`Files ending in .${e} are not accepted.`);
  if (f.size > MAX) throw new Error('Files can be up to 28 MB.');
  const b = new Uint8Array(await f.arrayBuffer());
  if (MAGIC[e] && !MAGIC[e](b)) throw new Error(`${f.name} is not really a .${e} file.`);
  const filename = f.name.replace(/[^\w.\- ]/g, '_').slice(-120),
    key = `products/${slug}/${randomUUID()}.${e}`;
  await storage.put(key, b, FILES[e]);
  return { key, filename, type: FILES[e], size: b.length, sha: sha256(b) };
}
/** Public picture, served from /media/. SVG is refused because it can carry scripts. */
export async function putImage(f: File) {
  const e = ext(f.name);
  if (!['png', 'jpg', 'webp'].includes(e)) throw new Error('Pictures must be PNG, JPG or WebP.');
  if (f.size > 4 * 1024 * 1024) throw new Error('Pictures can be up to 4 MB.');
  const b = new Uint8Array(await f.arrayBuffer());
  if (!MAGIC[e](b)) throw new Error(`${f.name} is not really a .${e} picture.`);
  const name = `${randomUUID()}.${e}`;
  await storage.put(`media/${name}`, b, `image/${e === 'jpg' ? 'jpeg' : e}`);
  return `/media/${name}`;
}
