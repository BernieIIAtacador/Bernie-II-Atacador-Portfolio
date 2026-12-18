// Shared helpers for the admin API: password check, signed session cookie, JSON responses.
// Secrets come only from Vercel environment variables, never from this code.
import crypto from 'node:crypto';

const COOKIE = 'bp_admin';
const WEEK = 7 * 24 * 60 * 60;

// The cookie is signed with SESSION_SECRET (or the password itself if that isn't set).
const secret = () => process.env.SESSION_SECRET || process.env.ADMIN_PASSWORD || '';
const sign = (value) => crypto.createHmac('sha256', secret()).update(value).digest('base64url');
const sha = (s) => crypto.createHash('sha256').update(String(s)).digest();

export const SECTIONS = ['salinaw', 'lupad', 'bnw', 'pubmats', 'ads', 'ai', 'video', 'more'];

export function checkPassword(password) {
  const real = process.env.ADMIN_PASSWORD || '';
  if (!real || typeof password !== 'string' || !password) return false;
  return crypto.timingSafeEqual(sha(password), sha(real));
}

export function sessionCookie() {
  const exp = String(Date.now() + WEEK * 1000);
  return `${COOKIE}=${exp}.${sign(exp)}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${WEEK}`;
}

export const clearCookie = `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0`;

export function isAdmin(request) {
  if (!secret()) return false;
  const cookies = request.headers.get('cookie') || '';
  const match = cookies.match(/(?:^|;\s*)bp_admin=([^;]+)/);
  if (!match) return false;
  const [exp, sig] = match[1].split('.');
  if (!exp || !sig || Number(exp) < Date.now()) return false;
  const good = sign(exp);
  return sig.length === good.length && crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(good));
}

// Uploaded files must live in this site's Vercel Blob store.
export function isMediaUrl(url) {
  if (typeof url !== 'string') return false;
  const prefix = process.env.ALLOWED_MEDIA_PREFIX; // only set by the local test server
  if (prefix) return url.startsWith(prefix);
  try {
    const u = new URL(url);
    return u.protocol === 'https:' && u.hostname.endsWith('.blob.vercel-storage.com');
  } catch {
    return false;
  }
}

export function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...headers },
  });
}
