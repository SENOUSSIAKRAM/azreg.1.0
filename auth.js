import { getUserByEmail, addUser } from './_db.js';
import { hashPw, checkPw, sign, authUser, pub } from './_auth.js';
export default async function handler(req, res) {
  try {
    const action = req.query.action;
    if (action === 'me') {
      const u = await authUser(req);
      return u ? res.status(200).json({ user: pub(u) }) : res.status(401).json({ error: 'auth required' });
    }
    if (req.method !== 'POST') return res.status(405).json({ error: 'method not allowed' });
    const { name = '', email = '', password = '' } = req.body || {};
    const em = String(email).trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) return res.status(400).json({ error: 'invalid email' });
    if (String(password).length < 6) return res.status(400).json({ error: 'password too short' });
    if (action === 'register') {
      const nm = String(name).trim().slice(0, 40);
      if (!nm) return res.status(400).json({ error: 'name required' });
      if (await getUserByEmail(em)) return res.status(409).json({ error: 'email already used' });
      const u = await addUser(em, nm, hashPw(String(password)));
      return res.status(201).json({ token: sign(u.id), user: pub(u) });
    }
    if (action === 'login') {
      const u = await getUserByEmail(em);
      if (!u || !checkPw(String(password), u.pw)) return res.status(401).json({ error: 'wrong email or password' });
      return res.status(200).json({ token: sign(u.id), user: pub(u) });
    }
    res.status(400).json({ error: 'unknown action' });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'server error' });
  }
}
