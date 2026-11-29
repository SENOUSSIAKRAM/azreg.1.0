// Data layer. Uses Postgres (Neon) when DATABASE_URL is set, otherwise an in-memory store
// so the site still works in demo mode (memory resets when the serverless function restarts).
const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
export const mode = url ? 'postgres' : 'memory';
const sql = url ? (await import('@neondatabase/serverless')).neon(url) : null;
const mem = (globalThis.__azmem ||= { users: [], missions: [], uid: 1, mid: 1 });
let ready;
async function init() {
  if (!sql) return;
  ready ||= (async () => {
    await sql`CREATE TABLE IF NOT EXISTS users (id SERIAL PRIMARY KEY, email TEXT UNIQUE NOT NULL, name TEXT NOT NULL, pw TEXT NOT NULL, created_at TIMESTAMPTZ DEFAULT now())`;
    await sql`CREATE TABLE IF NOT EXISTS missions (id SERIAL PRIMARY KEY, user_id INT REFERENCES users(id) ON DELETE CASCADE, mode TEXT NOT NULL, samples INT NOT NULL, unusual INT NOT NULL, path INT NOT NULL, data JSONB, created_at TIMESTAMPTZ DEFAULT now())`;
  })();
  return ready;
}
export async function getUserByEmail(email) {
  await init();
  if (sql) return (await sql`SELECT * FROM users WHERE email=${email}`)[0];
  return mem.users.find(u => u.email === email);
}
export async function getUserById(id) {
  await init();
  if (sql) return (await sql`SELECT * FROM users WHERE id=${id}`)[0];
  return mem.users.find(u => u.id === id);
}
export async function addUser(email, name, pw) {
  await init();
  if (sql) return (await sql`INSERT INTO users (email,name,pw) VALUES (${email},${name},${pw}) RETURNING *`)[0];
  const u = { id: mem.uid++, email, name, pw, created_at: new Date().toISOString() };
  mem.users.push(u);
  return u;
}
export async function addMission(uid, m) {
  await init();
  if (sql) return (await sql`INSERT INTO missions (user_id,mode,samples,unusual,path,data) VALUES (${uid},${m.mode},${m.samples},${m.unusual},${m.path},${JSON.stringify(m.data)}::jsonb) RETURNING id,mode,samples,unusual,path,created_at`)[0];
  const r = { id: mem.mid++, user_id: uid, ...m, created_at: new Date().toISOString() };
  mem.missions.push(r);
  const { data, user_id, ...pub } = r;
  return pub;
}
export async function listMissions(uid) {
  await init();
  if (sql) return await sql`SELECT id,mode,samples,unusual,path,created_at FROM missions WHERE user_id=${uid} ORDER BY created_at DESC LIMIT 50`;
  return mem.missions.filter(m => m.user_id === uid).reverse().slice(0, 50).map(({ data, user_id, ...p }) => p);
}
export async function getMission(uid, id) {
  await init();
  if (sql) return (await sql`SELECT * FROM missions WHERE id=${id} AND user_id=${uid}`)[0];
  return mem.missions.find(m => m.id === id && m.user_id === uid);
}
export async function deleteMission(uid, id) {
  await init();
  if (sql) { await sql`DELETE FROM missions WHERE id=${id} AND user_id=${uid}`; return; }
  mem.missions = mem.missions.filter(m => !(m.id === id && m.user_id === uid));
}
