// POST /api/upload
// Gives the admin page a short-lived token to upload one file straight to Vercel Blob.
// Only a signed-in admin gets a token.
import { handleUpload } from '@vercel/blob/client';
import { isAdmin, json } from '../lib/auth.js';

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
    return json({ error: e.message }, 400);
  }
}
