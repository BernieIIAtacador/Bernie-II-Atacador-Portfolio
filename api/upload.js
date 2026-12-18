// POST /api/upload
// Gives the admin page a short-lived token to upload one file straight to Vercel Blob.
// Only a signed-in admin gets a token.
import { handleUpload } from '@vercel/blob/client';
import { list } from '@vercel/blob';
import { isAdmin, json } from '../lib/auth.js';

// GET /api/upload (admin only): checks that the storage is connected, for troubleshooting.
export async function GET(request) {
  if (!isAdmin(request)) return json({ error: 'Not signed in' }, 401);
  const token = process.env.BLOB_READ_WRITE_TOKEN || '';
  const blobVars = Object.keys(process.env).filter((k) => k.includes('BLOB'));
  if (!token) return json({ ok: false, problem: 'missing-token', blobVars });
  try {
    await list({ limit: 1 });
    return json({ ok: true, blobVars });
  } catch (e) {
    return json({ ok: false, problem: 'storage-error', message: e.message, blobVars });
  }
}

const TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'video/mp4', 'video/webm', 'video/quicktime'];

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Bad request' }, 400);
  }
  if (body?.type === 'blob.generate-client-token' && !isAdmin(request)) {
    return json({ error: 'Not signed in' }, 401);
  }
  try {
    const result = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname) => {
        if (!pathname.startsWith('media/')) throw new Error('Uploads must go in media/');
        return {
          allowedContentTypes: TYPES,
          maximumSizeInBytes: 500 * 1024 * 1024,
          addRandomSuffix: true,
        };
      },
      onUploadCompleted: async () => {},
    });
    return json(result);
  } catch (e) {
    console.error('upload token error:', e.message);
    return json({ error: e.message }, 400);
  }
}
