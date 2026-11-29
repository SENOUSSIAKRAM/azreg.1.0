import { addMission, listMissions, deleteMission, getMission } from './_db.js';
import { authUser } from './_auth.js';
export default async function handler(req, res) {
  try {
    const u = await authUser(req);
    if (!u) return res.status(401).json({ error: 'auth required' });
    if (req.method === 'GET') {
      if (req.query.id) {
        const m = await getMission(u.id, Number(req.query.id));
        return m ? res.status(200).json({ mission: m }) : res.status(404).json({ error: 'not found' });
      }
      return res.status(200).json({ missions: await listMissions(u.id) });
    }
    if (req.method === 'POST') {
      const b = req.body || {};
      const mode = ['adapt', 'fixed', 'manual'].includes(b.mode) ? b.mode : null;
      const n = v => Math.max(0, Math.min(1e6, Math.round(Number(v) || 0)));
      if (!mode) return res.status(400).json({ error: 'invalid mode' });
      const data = Array.isArray(b.data) ? b.data.slice(0, 600) : [];
      const m = await addMission(u.id, { mode, samples: n(b.samples), unusual: n(b.unusual), path: n(b.path), data });
      return res.status(201).json({ mission: m });
    }
    if (req.method === 'DELETE') {
      await deleteMission(u.id, Number(req.query.id));
      return res.status(200).json({ ok: true });
    }
    res.status(405).json({ error: 'method not allowed' });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'server error' });
  }
}
