// Organiser session. Kept on the device so the panel does not ask every time.
const SB = 'https://sfqwvdmorvgjelnjnmvp.supabase.co';
const KEY = 'sb_publishable_RICL7E4k5oALfwYdmYTqLQ_Nd1ktltm';
const SK = 'ee3.session';

export function session() {
  try { return JSON.parse(localStorage.getItem(SK) || 'null'); } catch { return null; }
}

function save(s) {
  const rec = {
    access_token: s.access_token,
    refresh_token: s.refresh_token,
    email: (s.user && s.user.email) || '',
    exp: Date.now() + ((s.expires_in || 3600) - 60) * 1000
  };
  try { localStorage.setItem(SK, JSON.stringify(rec)); } catch {}
  return rec;
}

export function signOut() { try { localStorage.removeItem(SK); } catch {} }

async function post(path, body, bearer) {
  const r = await fetch(SB + path, {
    method: 'POST',
    headers: { apikey: KEY, 'Content-Type': 'application/json', ...(bearer ? { Authorization: 'Bearer ' + bearer } : {}) },
    body: JSON.stringify(body)
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error_code || data.error || ('HTTP ' + r.status));
  return data;
}

export async function signIn(email, password) {
  try {
    return save(await post('/auth/v1/token?grant_type=password', { email, password }));
  } catch (e) {
    const m = String(e.message);
    if (m.includes('invalid_credentials')) throw new Error('الإيميل أو الباسورد غلط.');
    if (m.includes('email_not_confirmed')) throw new Error('الإيميل مش متأكد.');
    throw new Error('تعذر الدخول، جرّب تاني.');
  }
}

// a session that is still good, refreshed quietly when it is close to expiry
export async function current() {
  const s = session();
  if (!s) return null;
  if (s.exp > Date.now()) return s;
  if (!s.refresh_token) { signOut(); return null; }
  try {
    return save(await post('/auth/v1/token?grant_type=refresh_token', { refresh_token: s.refresh_token }));
  } catch {
    signOut();
    return null;
  }
}

export async function rpc(name, body, token) {
  const r = await fetch(SB + '/rest/v1/rpc/' + name, {
    method: 'POST',
    headers: { apikey: KEY, Authorization: 'Bearer ' + (token || KEY), 'Content-Type': 'application/json' },
    body: JSON.stringify(body || {})
  });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r.json();
}
