import { esc, img } from '../util.js';
import * as api from '../api.js';

export async function render(root) {
  const champs = await api.champions();
  const [c1, c2] = await Promise.all([import('../data/media-c1.js'), import('../data/media-c2.js')]);
  const CHAMP_IMG = { ...c1.CHAMP_IMG, ...c2.CHAMP_IMG };
  const list = (champs || []).filter(c => c.kind !== 'doubles' && c.kind !== 'trio');
  root.innerHTML = `
    <div class="wrap">
      <h2>الأبطال <span class="en">CHAMPIONS</span></h2>
      <div class="chgrid">
        ${list.map(c => {
          const src = CHAMP_IMG[c.photo_path];
          return `<div class="chc">
            <span class="ct">${esc(c.titles)}</span>
            ${src ? img(src, c.name) : '<div style="aspect-ratio:4/5;display:grid;place-items:center;font-size:34px">🏆</div>'}
            <div class="bar"><b>${esc(c.name)}</b><span>${esc(c.titles)} بطولة</span></div>
          </div>`;
        }).join('') || '<div class="empty">لسه مفيش أبطال.</div>'}
      </div>
    </div>`;
}
