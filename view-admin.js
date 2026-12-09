import { esc, q } from './util.js';
import * as auth from './auth.js';

// The panel talks to the same live Supabase project as the current site, so
// every write is behind this switch. While it is false the buttons only say
// what they would have sent and nothing leaves the browser. It gets flipped
// only after the owner approves a real change.
const WRITES_ENABLED = false;

const SB = 'https://sfqwvdmorvgjelnjnmvp.supabase.co';
const KEY = 'sb_publishable_RICL7E4k5oALfwYdmYTqLQ_Nd1ktltm';

async function rest(path, token, opts = {}) {
  const r = await fetch(SB + path, {
    method: opts.method || 'GET',
    headers: {
      apikey: KEY,
      Authorization: 'Bearer ' + token,
      ...(opts.body ? { 'Content-Type': 'application/json' } : {})
    },
    body: opts.body ? JSON.stringify(opts.body) : undefined
  });
  const text = await r.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = null; }
  if (!r.ok) throw new Error('HTTP ' + r.status + (data && data.message ? ' · ' + data.message : ''));
  return data;
}

const regs = (token) => rest('/rest/v1/registrations?select=*&order=created_at.desc', token);
const adminPlayers = (token) => auth.rpc('fy_admin_players', {}, token);

function toast(root, text, bad) {
  const box = q('#adm-msg', root);
  if (!box) return;
  box.className = bad ? 'err' : 'ok';
  box.textContent = text;
  clearTimeout(box._t);
  box._t = setTimeout(() => { box.textContent = ''; }, 6000);
}

function gate(root, title, body, action) {
  root.innerHTML = `
    <div class="wrap">
      <h2>لوحة الإدارة <span class="en">ADMIN</span></h2>
      <div class="card">
        <b>${esc(title)}</b>
        <p><small>${esc(body)}</small></p>
        ${action ? `<a class="btn" href="#/account" style="display:block;text-align:center">${esc(action)}</a>` : ''}
      </div>
    </div>`;
}

function regCard(r) {
  const when = r.created_at ? new Date(r.created_at).toLocaleDateString('ar-EG') : '';
  const who = r.player_name || r.name || '—';
  const phone = r.whatsapp || r.phone || '';
  const tour = r.tournament || '';
  const pending = r.status === 'pending';
  return `
    <div class="card" style="padding:10px 12px">
      <div class="spread">
        <div><b>${esc(who)}</b><br><small dir="ltr">${esc(phone)}</small></div>
        <small>${esc(when)}</small>
      </div>
      <div style="margin-top:4px"><small>${esc(tour)}${r.notified_at ? '' : ' · إشعار تليجرام مش متبعت'}</small></div>
      <div style="display:flex;gap:8px;margin-top:10px">
        <button class="btn small" type="button" data-act="accept" data-id="${esc(r.id)}" ${pending ? '' : 'disabled'}>قبول</button>
        <button class="btn ghost small" type="button" data-act="reject" data-id="${esc(r.id)}" ${r.status === 'rejected' ? 'disabled' : ''}>رفض</button>
      </div>
    </div>`;
}

function playerRow(p) {
  const name = p.name || p.player_name || ('#' + (p.id || ''));
  const matches = p.matches ?? p.played ?? '';
  const hidden = p.vis === false;
  const core = p.orig === true;
  return `
    <div class="card" style="padding:10px 12px">
      <div class="spread">
        <div><b>${esc(name)}</b>${matches !== '' ? `<br><small>${esc(matches)} ماتش</small>` : ''}</div>
        <small>${core ? 'أساسي' : hidden ? 'مخفي من السجل' : 'ظاهر'}</small>
      </div>
      ${core
        ? '<small>اللاعب الأساسي — الحذف ممنوع.</small>'
        : `<button class="btn ghost small" type="button" data-vis="${esc(p.id)}" data-v="${hidden ? '0' : '1'}" style="margin-top:8px">${hidden ? 'إظهار في السجل' : 'إخفاء من السجل'}</button>`}
    </div>`;
}

export async function render(root) {
  const s = await auth.current();
  if (!s) {
    gate(root, 'محتاج تسجيل دخول', 'لوحة الإدارة للمنظّمين بس. سجّل دخول بحساب المنظّم وبعدين ارجع هنا.', 'دخول المنظّم');
    return;
  }

  let role = null, roleErr = '';
  try {
    role = await auth.rpc('my_role', {}, s.access_token);
  } catch (e) { roleErr = e.message || 'تعذر التحقق'; }
  role = typeof role === 'string' ? role.trim() : (role && role.role) || null;

  if (!role) {
    gate(root, 'الحساب ده مش منظّم', roleErr
      ? 'السيرفر مردّش على التحقق من الصلاحية (' + roleErr + ').'
      : 'دخلت بنجاح، لكن الحساب ده مالوش صلاحية إدارة على البطولة.', null);
    return;
  }

  root.innerHTML = `
    <div class="wrap">
      <h2>لوحة الإدارة <span class="en">ADMIN</span></h2>
      <div class="card">
        <div class="spread">
          <div><b>${esc(role === 'owner' ? 'صاحب البطولة' : 'منظّم')}</b><br><small>${esc(s.email || '')}</small></div>
          <a class="btn ghost small" href="#/account">حسابي</a>
        </div>
        ${WRITES_ENABLED ? '' : '<p style="margin:10px 0 0"><small>وضع المعاينة: الأزرار بتوريك اللي هيحصل من غير ما تكتب أي حاجة في بيانات البطولة.</small></p>'}
      </div>

      <h3 style="margin:16px 0 6px;font-size:16px">طلبات التسجيل</h3>
      <div id="adm-regs"><div class="card"><small>بنجيب الطلبات…</small></div></div>

      <h3 style="margin:16px 0 6px;font-size:16px">اللاعبين</h3>
      <div id="adm-players"><div class="card"><small>بنجيب اللاعبين…</small></div></div>

      <p id="adm-msg" style="min-height:18px;margin:12px 0 0"><small></small></p>
    </div>`;

  const regBox = q('#adm-regs', root), plBox = q('#adm-players', root);

  try {
    const rows = (await regs(s.access_token)) || [];
    const by = (st) => rows.filter(r => (r.status || '') === st);
    const pending = by('pending'), accepted = by('accepted'), rejected = by('rejected');
    regBox.innerHTML = `
      <div class="card"><small>${pending.length} في الانتظار · ${accepted.length} مقبول · ${rejected.length} مرفوض</small></div>
      ${pending.length ? pending.map(regCard).join('') : '<div class="card"><small>مفيش طلبات في الانتظار.</small></div>'}
      ${accepted.length ? `<details><summary style="cursor:pointer;margin:10px 0"><small>المقبول (${accepted.length})</small></summary>${accepted.map(regCard).join('')}</details>` : ''}
      ${rejected.length ? `<details><summary style="cursor:pointer;margin:10px 0"><small>المرفوض (${rejected.length})</small></summary>${rejected.map(regCard).join('')}</details>` : ''}`;
  } catch (e) {
    regBox.innerHTML = `<div class="card"><p class="err">تعذر جلب الطلبات.</p><small>${esc(e.message || '')}</small></div>`;
  }

  try {
    const out = await adminPlayers(s.access_token);
    const items = (out && out.items) || [];
    plBox.innerHTML = items.length
      ? `<div class="card"><small>${items.length} لاعب في السجل</small></div>` + items.map(playerRow).join('')
      : '<div class="card"><small>مفيش لاعبين في السجل.</small></div>';
  } catch (e) {
    plBox.innerHTML = `<div class="card"><p class="err">تعذر جلب اللاعبين.</p><small>${esc(e.message || '')}</small></div>`;
  }

  root.addEventListener('click', async (ev) => {
    const btn = ev.target.closest('button[data-act],button[data-vis]');
    if (!btn) return;

    if (btn.dataset.act) {
      const accept = btn.dataset.act === 'accept';
      const id = btn.dataset.id;
      if (!WRITES_ENABLED) {
        toast(root, 'وضع المعاينة: ' + (accept ? 'قبول' : 'رفض') + ' الطلب ' + id + ' — مفيش أي كتابة اتبعتت.');
        return;
      }
      if (!confirm((accept ? 'قبول' : 'رفض') + ' الطلب ده؟ ده هيغيّر بيانات البطولة الحقيقية.')) return;
      btn.disabled = true;
      try {
        if (accept) await auth.rpc('fy_admin_decide', { p_kind: 'registration', p_id: id, p_accept: true }, s.access_token);
        else await auth.rpc('fy_admin_reject_purge', { p_kind: 'registration', p_id: id }, s.access_token);
        toast(root, 'تم.');
        render(root);
      } catch (e) {
        btn.disabled = false;
        toast(root, 'فشل: ' + (e.message || ''), true);
      }
      return;
    }

    if (btn.dataset.vis) {
      const id = btn.dataset.vis, show = btn.dataset.v === '0';
      if (!WRITES_ENABLED) {
        toast(root, 'وضع المعاينة: ' + (show ? 'إظهار' : 'إخفاء') + ' اللاعب ' + id + ' — مفيش أي كتابة اتبعتت.');
        return;
      }
      if (!confirm((show ? 'إظهار' : 'إخفاء') + ' اللاعب ده في السجل العام؟')) return;
      btn.disabled = true;
      try {
        await rest('/rest/v1/rating_players?id=eq.' + encodeURIComponent(id), s.access_token,
          { method: 'PATCH', body: { vis: show } });
        toast(root, 'تم.');
        render(root);
      } catch (e) {
        btn.disabled = false;
        toast(root, 'فشل: ' + (e.message || ''), true);
      }
    }
  });
}
