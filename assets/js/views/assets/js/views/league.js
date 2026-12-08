import { esc, q, on } from '../util.js';
import * as api from '../api.js';
import * as D from '../data.js';
import { CORE } from '../data/media-core.js';

const NAMES = ['الدوري الإنجليزي الممتاز', 'الدوري الإسباني', 'الدوري الهولندي', 'الدوري الإيطالي',
  'الدوري التركي', 'الدوري الألماني', 'الدوري الفرنسي', 'الدوري البرتغالي'];
const CODES = ['en', 'es', 'nl', 'it', 'tr', 'de', 'fr', 'pt'];

const crest = (n) => CORE.crest[CODES[(Number(n) || 1) - 1] || 'en'] || CORE.crest.en;
const nameOf = (n) => NAMES[(Number(n) || 1) - 1] || `الدوري ${n}`;

export async function render(root, params) {
  const [lg, tours] = await Promise.all([api.league(), api.tournaments().catch(() => [])]);
  const tour = (tours || []).find(t => t.settings && t.settings.elite) || (tours || [])[0] || null;
  const settings = (tour && tour.settings) || {};
  const leagues = (lg.l || []).slice().sort((a, b) => a.number - b.number);

  if (!params || !params[0]) {
    root.innerHTML = `
      <div class="wrap">
        <h2>الدوريات <span class="en">DIVISION</span></h2>
        <div class="stack">
          ${leagues.map(l => `
            <a class="card spread" href="#/league/${l.number}" style="color:inherit">
              <span class="row" style="gap:12px">
                <img src="${crest(l.number)}" alt="" width="42" height="42" style="object-fit:contain">
                <span><b>${esc(nameOf(l.number))}</b><br><small>${D.playersOf(lg, l.id).length} لاعب</small></span>
              </span>
              <span style="color:var(--or)">›</span>
            </a>`).join('') || '<div class="card"><small>مفيش دوريات.</small></div>'}
        </div>
      </div>`;
    return;
  }

  const n = Number(params[0]);
  const league = leagues.find(l => l.number === n);
  if (!league) { location.hash = '#/league'; return; }

  const rows = D.table(lg, league.id, settings);
  const rounds = D.roundsOf(lg, league.id);
  const released = D.releasedRounds(lg, league.id);
  const results = D.resultsMap(lg);
  let round = rounds.filter(r => released.has(r)).pop() || rounds[rounds.length - 1] || 1;

  const paint = () => {
    const fixtures = D.fixturesOf(lg, league.id, round);
    root.innerHTML = `
      <div class="wrap">
        <div class="lgh">
          <img src="${crest(n)}" alt="">
          <div><b>${esc(nameOf(n))}</b><small>${rows.length} لاعب · ${rounds.length} جولة</small></div>
        </div>

        <h2>الترتيب <span class="en">TABLE</span></h2>
        <div class="card" style="padding:6px 10px;overflow-x:auto">
          <table class="tbl">
            <thead><tr><th>#</th><th style="text-align:start">اللاعب</th><th>لعب</th><th>ف</th><th>ت</th><th>خ</th><th>له</th><th>عليه</th><th>نقاط</th></tr></thead>
            <tbody>
              ${rows.map((r, i) => `
                <tr>
                  <td${i < (settings.qualify || 2) ? ' class="q"' : ''}>${i + 1}</td>
                  <td class="nm">${esc(r.name)}</td>
                  <td>${r.p}</td><td>${r.w}</td><td>${r.d}</td><td>${r.l}</td>
                  <td>${r.gf}</td><td>${r.ga}</td><td class="pts">${r.pts}</td>
                </tr>`).join('')}
            </tbody>
          </table>
        </div>

        <h2>الجولات <span class="en">ROUNDS</span></h2>
        <div class="chips">
          ${rounds.map(r => `<button class="chip${r === round ? ' on' : ''}" data-r="${r}" type="button">الجولة ${r}${released.has(r) ? '' : ' 🔒'}</button>`).join('')}
        </div>
        <div class="stack">
          ${fixtures.length ? fixtures.map(f => {
            const res = D.scoreOf(results, f);
            return `<div class="fx">
              <span class="side">${esc(f.a_name)}</span>
              <span class="sc${res ? '' : ' vs'}">${res ? `${esc(res.score_a)} - ${esc(res.score_b)}` : 'vs'}</span>
              <span class="side l">${esc(f.b_name)}</span>
            </div>`;
          }).join('') : '<div class="card"><small>مفيش مباريات في الجولة دي.</small></div>'}
        </div>
      </div>`;
    for (const b of root.querySelectorAll('[data-r]')) {
      b.onclick = () => { round = Number(b.dataset.r); paint(); };
    }
    const on = root.querySelector('.chip.on');
    if (on) on.scrollIntoView({ block: 'nearest', inline: 'center' });
  };
  paint();
}
