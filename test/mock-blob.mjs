// Stand-in for @vercel/blob used only by the local test server. Files live in memory.
const store = (globalThis.__mockStore ||= new Map());
const base = () => process.env.ALLOWED_MEDIA_PREFIX;
export async function put(pathname, body, opts = {}) {
  if (store.has(pathname) && !opts.allowOverwrite) throw new Error('exists');
  const buf = Buffer.from(typeof body === 'string' ? body : await new Response(body).arrayBuffer());
  store.set(pathname, { buf, type: opts.contentType || 'application/octet-stream', uploadedAt: new Date() });
  return { url: base() + pathname, pathname };
}
export async function list({ prefix = '' } = {}) {
  const blobs = [...store.entries()].filter(([p]) => p.startsWith(prefix))
    .map(([p, v]) => ({ url: base() + p, pathname: p, size: v.buf.length, uploadedAt: v.uploadedAt }));
  return { blobs, hasMore: false };
}
export async function del(urls) {
  for (const u of [].concat(urls)) store.delete(u.replace(base(), ''));
}
export async function handleUpload({ body, onBeforeGenerateToken }) {
  if (body.type === 'blob.generate-client-token') {
    await onBeforeGenerateToken(body.payload.pathname, body.payload.clientPayload, body.payload.multipart);
    return { type: body.type, clientToken: 'mock-token' };
  }
  return { type: 'blob.upload-completed', response: 'ok' };
}
export async function issueSignedToken(o) { return { clientSigningToken: 'mock', delegationToken: 'mock', scope: o }; }
export async function handleUploadPresigned({ body, getSignedToken }) {
  if (body.type === 'blob.generate-presigned-url') {
    await getSignedToken(body.payload.pathname, body.payload.clientPayload, body.payload.multipart);
    return { type: body.type, presignedUrlPayload: { delegationToken: 'mock', signature: 'mock', params: {} } };
  }
  return { type: 'blob.upload-completed', response: 'ok' };
}
