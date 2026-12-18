// GET    /api/items         -> every uploaded piece (public, used by the portfolio page)
// POST   /api/items         -> add a piece after its file is uploaded (admin only)
// DELETE /api/items?id=...  -> remove a piece and its file (admin only)
//
// Each piece is saved as its own small JSON file under items/ in Vercel Blob,
// so nothing is ever overwritten and no database is needed.
import { put, list, del } from '@vercel/blob';
import crypto from 'node:crypto';
import { isAdmin, isMediaUrl, json, SECTIONS } from '../lib/auth.js';

async function allEntries() {
  const blobs = [];
  let cursor;
  do {
    const page = await list({ prefix: 'items/', cursor, limit: 1000 });
    blobs.push(...page.blobs);
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);
  return blobs;
}

async function readItems() {
  const blobs = await allEntries();
  const items = await Promise.all(
    blobs.map(async (b) => {
      try {
        const res = await fetch(b.url);
        return res.ok ? { ...(await res.json()), entryUrl: b.url } : null;
      } catch {
        return null;
      }
    })
  );
  return items.filter(Boolean).sort((a, b) => a.createdAt - b.createdAt);
}

export async function GET() {
  try {
    const items = (await readItems()).map(({ entryUrl, ...item }) => item);
    return json({ items }, 200, { 'cache-control': 'public, s-maxage=10, stale-while-revalidate=60' });
  } catch (e) {
    console.error('list items error:', e.message);
    return json({ items: [], error: 'Could not load uploads' }, 200);
  }
}

export async function POST(request) {
  if (!isAdmin(request)) return json({ error: 'Not signed in' }, 401);
  let b;
  try {
    b = await request.json();
  } catch {
    return json({ error: 'Bad request' }, 400);
  }
  if (!SECTIONS.includes(b.section)) return json({ error: 'Unknown section' }, 400);
  if (!['image', 'video'].includes(b.type)) return json({ error: 'Unknown type' }, 400);
  if (!isMediaUrl(b.url)) return json({ error: 'File must be in this site\'s storage' }, 400);
  const w = Math.round(Number(b.w)) || 0;
  const h = Math.round(Number(b.h)) || 0;
  const item = {
    id: crypto.randomUUID(),
    section: b.section,
    type: b.type,
    url: b.url,
    caption: String(b.caption || '').slice(0, 200),
    w: w > 0 && w < 20000 ? w : 1,
    h: h > 0 && h < 20000 ? h : 1,
    createdAt: Date.now(),
  };
  await put(`items/${item.createdAt}-${item.id}.json`, JSON.stringify(item), {
    access: 'public',
    contentType: 'application/json',
    addRandomSuffix: false,
  });
  return json({ item });
}

export async function DELETE(request) {
  if (!isAdmin(request)) return json({ error: 'Not signed in' }, 401);
  const id = new URL(request.url).searchParams.get('id');
  if (!id) return json({ error: 'Missing id' }, 400);
  const item = (await readItems()).find((i) => i.id === id);
  if (!item) return json({ error: 'Not found' }, 404);
  await del([item.entryUrl, item.url]);
  return json({ ok: true });
}
