// Browser stand-in for admin/blob-client.js during local tests.
// It still asks /api/upload for a token first, so the sign-in check is exercised.
export async function upload(pathname, body, opts) {
  const t = await fetch(opts.handleUploadUrl, { method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ type: 'blob.generate-presigned-url', payload: { pathname, multipart: false, clientPayload: null } }) });
  if (!t.ok) throw new Error((await t.json()).error);
  const name = pathname.replace(/(\.[^.]+)$/, '-' + Math.random().toString(36).slice(2, 8) + '$1');
  const r = await fetch('/_mock/upload?pathname=' + encodeURIComponent(name), { method: 'PUT', body, headers: { 'content-type': body.type } });
  opts.onUploadProgress?.({ loaded: body.size, total: body.size, percentage: 100 });
  return r.json();
}
