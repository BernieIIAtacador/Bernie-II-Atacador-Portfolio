// POST   /api/login  {password}  -> sets the admin cookie
// GET    /api/login              -> {admin: true|false}
// DELETE /api/login              -> signs out
import { checkPassword, sessionCookie, clearCookie, isAdmin, json } from '../lib/auth.js';

export async function POST(request) {
  let password;
  try {
    ({ password } = await request.json());
  } catch {}
  if (!checkPassword(password)) {
    await new Promise((r) => setTimeout(r, 800)); // slows down password guessing
    return json({ error: 'Wrong password' }, 401);
  }
  return json({ ok: true }, 200, { 'set-cookie': sessionCookie() });
}

export function GET(request) {
  return json({ admin: isAdmin(request) });
}

export function DELETE() {
  return json({ ok: true }, 200, { 'set-cookie': clearCookie });
}
