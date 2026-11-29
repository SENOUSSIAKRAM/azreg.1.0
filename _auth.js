import crypto from 'node:crypto';
import { getUserById } from './_db.js';
const SECRET = process.env.AUTH_SECRET || 'dev-only-change-me';
const b64 = b => Buffer.from(b).toString('base64url');
export function hashPw(pw) {
  const salt = crypto.randomBytes(16).toString('hex');
  return salt + ':' + crypto.scryptSync(pw, salt, 64).toString('hex');
}
export function checkPw(pw, stored) {
  const [salt, h] = stored.split(':');
  const a = Buffer.from(h, 'hex'), b = crypto.scryptSync(pw, salt, 64);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
export function sign(uid) {
  const p = b64(JSON.stringify({ uid, exp: Date.now() + 7 * 864e5 }));
  return p + '.' + crypto.createHmac('sha256', SECRET).update(p).digest('base64url');
}
export async function authUser(req) {
  const h = req.headers.authorization || '';
  const [p, sig] = h.replace('Bearer ', '').split('.');
  if (!p || !sig) return null;
  const ok = crypto.createHmac('sha256', SECRET).update(p).digest('base64url');
  if (sig.length !== ok.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(ok))) return null;
  try {
    const { uid, exp } = JSON.parse(Buffer.from(p, 'base64url').toString());
    if (exp < Date.now()) return null;
    return (await getUserById(uid)) || null;
  } catch { return null; }
}
export const pub = u => ({ id: u.id, name: u.name, email: u.email });
