// Data layer: three public read-only calls, cached on the device so the app
// opens instantly and keeps working with no connection.
const SB = 'https://sfqwvdmorvgjelnjnmvp.supabase.co';
const KEY = 'sb_publishable_RICL7E4k5oALfwYdmYTqLQ_Nd1ktltm';
const NS = 'ee3.';

const mem = new Map();
const inflight = new Map();

function readDisk(k) { try { const r = localStorage.getItem(NS + k); return r ? JSON.parse(r) : null; } catch { return null; } }
function writeDisk(k, v) { try { localStorage.setItem(NS + k, JSON.stringify(v)); } catch {} }

async function post(path, body) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 12000);
  try {
    const r = await fetch(SB + path, {
      method: 'POST',
      signal: ctl.signal,
      headers: { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify(body || {})
    });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return await r.json();
  } finally { clearTimeout(timer); }
}

function refresh(key, load, ttl, onFresh) {
  if (inflight.has(key)) return inflight.get(key);
  const p = load().then(v => {
    const rec = { v, t: Date.now() };
    mem.set(key, rec); writeDisk(key, rec);
    inflight.delete(key);
    if (onFresh) { try { onFresh(v); } catch {} }
    return v;
  }, e => {
    inflight.delete(key);
    const hit = mem.get(key) || readDisk(key);
    if (hit) return hit.v;
    throw e;
  });
  inflight.set(key, p);
  return p;
}

// returns cached value at once when we have one, and refreshes behind the scenes
export function cached(key, ttl, load, onFresh) {
  const now = Date.now();
  const m = mem.get(key);
  if (m && now - m.t < ttl) return Promise.resolve(m.v);
  const disk = readDisk(key);
  if (disk && disk.v !== undefined) {
    mem.set(key, disk);
    if (now - disk.t >= ttl) refresh(key, load, ttl, onFresh);
    return Promise.resolve(disk.v);
  }
  return refresh(key, load, ttl, onFresh);
}

export const MIN = 60 * 1000;

async function get(path) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 12000);
  try {
    const r = await fetch(SB + path, {
      signal: ctl.signal,
      headers: { apikey: KEY, Authorization: 'Bearer ' + KEY }
    });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return await r.json();
  } finally { clearTimeout(timer); }
}

export const tournaments = (onFresh) => cached('tours', 30 * MIN,
  () => get('/rest/v1/tournaments?select=id,name,starts_on,format,prize,registration_open,settings&order=created_at.desc'), onFresh);

export const champions = (onFresh) => cached('champs', 30 * MIN,
  () => get('/rest/v1/champions?select=id,name,titles,photo_path,kind&order=titles.desc'), onFresh);

export const articles = (onFresh) => cached('articles', 60 * MIN,
  () => post('/rest/v1/rpc/fy_boot', {}).then(d => d.a || []), onFresh);

export const boot = (onFresh) => cached('boot', 10 * MIN, () => post('/rest/v1/rpc/fy_boot', {}), onFresh);
export const league = (onFresh) => cached('league', 3 * MIN, () => post('/rest/v1/rpc/fy_league_boot', {}), onFresh);
export const cards = (onFresh) => cached('cards', 10 * MIN, () => post('/rest/v1/rpc/lg_player_cards', {}), onFresh);

export function clear() {
  mem.clear();
  try { for (const k of Object.keys(localStorage)) if (k.startsWith(NS)) localStorage.removeItem(k); } catch {}
}
