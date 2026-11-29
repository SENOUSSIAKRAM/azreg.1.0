import { mode } from './_db.js';
export default function handler(req, res) {
  res.status(200).json({ ok: true, db: mode, time: new Date().toISOString() });
}
