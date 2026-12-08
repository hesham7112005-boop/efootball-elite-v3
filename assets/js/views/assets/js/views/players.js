import { esc, img, norm, q } from '../util.js';
import * as api from '../api.js';

export async function render(root) {
  const cards = await api.cards();
  const { PHOTO_IMG } = await import('../data/media-p.js');
  root.innerHTML = `
    <div class="wrap">
      <h2>سجل اللاعب <span class="en">PLAYERS</span></h2>
      <input class="search" id="ps" type="search" placeholder="ابحث باسم اللاعب" autocomplete="off">
      <div id="pl" style="margin-top:12px"></div>
    </div>`;

  const box = q('#pl', root);
  const draw = (term) => {
    const t = norm(term);
    const list = (cards || []).filter(p => !t || norm(p.name).includes(t));
    box.innerHTML = list.length ? `<div class="plgrid">${list.map(p => `
      <div class="plc${p.rnk <= 3 ? ' top' : ''}">
        <span class="rk">${esc(p.rnk)}</span>
        ${PHOTO_IMG[p.photo]
          ? img(PHOTO_IMG[p.photo], p.name)
          : `<span class="ph" style="width:72px;height:72px;border-radius:50%;display:grid;place-items:center;background:#221a14;border:2px solid rgba(255,179,0,.35);font-weight:800;color:var(--gold2)">${esc((p.name || '?').slice(0, 1))}</span>`}
        <span class="nm">${esc(p.name)}</span>
        <span class="ms">${esc(p.matches)} ماتش</span>
      </div>`).join('')}</div>` : '<div class="empty">مفيش لاعب بالاسم ده.</div>';
  };
  draw('');
  q('#ps', root).addEventListener('input', (e) => draw(e.target.value));
}
