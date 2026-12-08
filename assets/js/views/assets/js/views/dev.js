import { esc, norm, q } from '../util.js';
import * as api from '../api.js';

const POS = [['all', 'الكل'], ['gk', 'حراسة'], ['def', 'دفاع'], ['mid', 'وسط'], ['att', 'هجوم']];
const AR = { gk: 'حراسة', def: 'دفاع', mid: 'وسط', att: 'هجوم', cb: 'قلب دفاع', lb: 'ظهير أيسر', rb: 'ظهير أيمن', dmf: 'ارتكاز', cmf: 'وسط', amf: 'صانع لعب', lwf: 'جناح أيسر', rwf: 'جناح أيمن', ss: 'مهاجم ثاني', cf: 'مهاجم' };

const statRow = (name, v) => {
  const val = Array.isArray(v) ? v[0] : v;
  const boost = Array.isArray(v) ? v[1] : 0;
  return `<tr><td class="nm">${esc(name)}</td><td>${esc(val)}</td><td class="pts">${boost ? '+' + esc(boost) : ''}</td></tr>`;
};

export async function render(root) {
  root.innerHTML = '<div class="wrap"><h2>التطويرات <span class="en">BUILDS</span></h2><div class="sk" style="height:80px"></div></div>';
  const arts = await api.articles();
  const list = (arts || []).filter(a => a.data && a.data.builds && a.data.builds.length)
    .sort((a, b) => (b.data.builds[0].rating || b.data.rating || 0) - (a.data.builds[0].rating || a.data.rating || 0));
  let pos = 'all', term = '';

  const card = (a, open) => {
    const d = a.data, b = d.builds[0];
    return `<div class="card" data-id="${esc(a.id)}" style="cursor:pointer">
      <div class="spread">
        <div style="min-width:0">
          <b>${esc(d.name || a.title || '')}</b>
          <div><small>${esc(b.role || d.role || '')} · ${esc(AR[b.pos || d.pos] || '')}</small></div>
        </div>
        <span class="rating">${esc(b.rating || d.rating || '')}</span>
      </div>
      <div class="detail${open ? '' : ' hidden'}" style="margin-top:10px">
        <div class="chips">${(b.slots || []).map(s => `<span class="chip">${esc(s.k)} ${esc(s.v)}</span>`).join('')}</div>
        <div class="chips">${(b.skills || []).map(s => `<span class="chip${s.gold ? ' gold' : ''}">${esc(s.name)}</span>`).join('')}</div>
        <table class="tbl" style="margin-top:8px">
          <thead><tr><th style="text-align:start">الإحصائية</th><th>القيمة</th><th>+</th></tr></thead>
          <tbody>${Object.entries(b.stats || {}).map(([k, v]) => statRow(k, v)).join('')}</tbody>
        </table>
      </div>
    </div>`;
  };

  const draw = () => {
    const t = norm(term);
    const rows = list.filter(a => (pos === 'all' || a.data.pos === pos) && (!t || norm(a.data.name || a.title).includes(t)));
    q('#dev-list', root).innerHTML = rows.length
      ? rows.map((a, i) => card(a, i === 0 && !t && pos === 'all')).join('')
      : '<div class="empty">مفيش لاعب بالاسم ده.</div>';
  };

  root.innerHTML = `
    <div class="wrap">
      <h2>التطويرات <span class="en">BUILDS</span></h2>
      <input class="search" id="dev-s" type="search" placeholder="ابحث باسم اللاعب" autocomplete="off">
      <div class="chips" style="margin-top:10px">
        ${POS.map(([k, t]) => `<button class="chip${k === 'all' ? ' on' : ''}" data-p="${k}" type="button">${t}</button>`).join('')}
      </div>
      <div id="dev-list" class="stack"></div>
    </div>`;

  q('#dev-s', root).addEventListener('input', (e) => { term = e.target.value; draw(); });
  for (const b of root.querySelectorAll('[data-p]')) {
    b.onclick = () => {
      pos = b.dataset.p;
      for (const x of root.querySelectorAll('[data-p]')) x.classList.toggle('on', x === b);
      draw();
    };
  }
  root.addEventListener('click', (e) => {
    const c = e.target.closest('[data-id]');
    if (!c || e.target.closest('.detail')) return;
    c.querySelector('.detail').classList.toggle('hidden');
  });
  draw();
}
