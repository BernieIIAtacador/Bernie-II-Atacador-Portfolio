// POST /api/upload
// Gives the signed-in admin a short-lived, presigned link to upload one file straight to Vercel Blob.
// Works with both kinds of Blob connection: the newer OIDC one (BLOB_STORE_ID, no stored key)
// and the older BLOB_READ_WRITE_TOKEN.
import { handleUploadPresigned } from '@vercel/blob/client';
import { issueSignedToken, list } from '@vercel/blob';
import { isAdmin, json } from '../lib/auth.js';

const TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'video/mp4', 'video/webm', 'video/quicktime'];
const MAX = 500 * 1024 * 1024;

// GET /api/upload (admin only): checks that the storage is connected, for troubleshooting.
export async function GET(request) {
  if (!isAdmin(request)) return json({ error: 'Not signed in' }, 401);
  const blobVars = Object.keys(process.env).filter((k) => k.includes('BLOB'));
  try {
    await list({ limit: 1 });
    return json({ ok: true, blobVars });
  } catch (e) {
    return json({ ok: false, problem: 'storage-error', message: e.message, blobVars });
  }
}

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Bad request' }, 400);
  }
  // Every request except Vercel's own signed "upload finished" callback needs the admin cookie.
  if (body?.type !== 'blob.upload-completed' && !isAdmin(request)) {
    return json({ error: 'Not signed in' }, 401);
  }
  try {
    const result = await handleUploadPresigned({
      body,
      request,
      getSignedToken: async (pathname) => {
        if (!pathname.startsWith('media/')) throw new Error('Uploads must go in media/');
        const token = await issueSignedToken({
          pathname,
          operations: ['put'],
          allowedContentTypes: TYPES,
          maximumSizeInBytes: MAX,
          validUntil: Date.now() + 60 * 60 * 1000,
        });
        return { token, urlOptions: { addRandomSuffix: true, allowedContentTypes: TYPES, maximumSizeInBytes: MAX } };
      },
    });
    return json(result);
  } catch (e) {
    console.error('upload link error:', e.message);
    return json({ error: e.message }, 400);
  }
}
