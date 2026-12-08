import { esc, img, q, on } from '../util.js';
import * as api from '../api.js';
import * as D from '../data.js';
import { CORE } from '../data/media-core.js';

const TILES = [
  ['#/league', 'الدوري', CORE.covers.division],
  ['#/players', 'سجل اللاعب', CORE.covers.players],
  ['#/champions', 'الأبطال', CORE.covers.champions],
  ['#/dev', 'التطويرات', CORE.covers.development],
  ['#/rules', 'القوانين', ''],
  ['#/account', 'حسابي', CORE.covers.account]
];

const skeleton = () => `
  <section class="card"><div class="sk" style="width:55%;height:20px"></div>
    <div class="sk" style="width:80%;margin-top:10px"></div>
    <div class="sk" style="width:100%;height:38px;margin-top:14px;border-radius:10px"></div></section>
  <h2>الأقسام</h2><div class="tiles">${TILES.map(() => '<div class="sk" style="aspect-ratio:1/.92;border-radius:12px"></div>').join('')}</div>`;

export async function render(root) {
  root.innerHTML = `<div class="wrap">${skeleton()}</div>`;
  const [tours, champs, lg, cards] = await Promise.all([
    api.tournaments().catch(() => []),
    api.champions().catch(() => []),
    api.league().catch(() => null),
    api.cards().catch(() => [])
  ]);

  const tour = (tours || []).find(t => t.settings && t.settings.elite) || (tours || [])[0] || null;
  const st = (tour && tour.settings) || {};
  const leagues = lg ? (lg.l || []) : [];
  const numOf = (id) => (leagues.find(l => l.id === id) || {}).number || '';

  const status = st.finished ? 'انتهت' : st.started ? 'شغالة دلوقتي' : 'التسجيل مفتوح';
  const meta = [
    st.leagues ? `${st.leagues} دوريات` : '',
    st.participants ? `${st.participants} لاعب` : '',
    status
  ].filter(Boolean).join(' · ');

  const roundOf = new Map((lg ? lg.f || [] : []).map(f => [f.league_id + '|' + f.a_name + '|' + f.b_name, f.round]));
  const results = lg ? (lg.a || [])
    .map(r => ({ ...r, number: numOf(r.league_id), round: roundOf.get(r.league_id + '|' + r.a_name + '|' + r.b_name) || 0 }))
    .sort((x, y) => y.round - x.round)
    .slice(0, 5) : [];

  const top = (cards || []).slice(0, 5);

  root.innerHTML = `
  <div class="wrap">
    <section class="card">
      <div class="spread">
        <div>
          <b style="font-size:17px;color:var(--gold2)">${esc(tour ? tour.name : 'Efootball Elite')}</b>
          <div><small>${esc(meta)}</small></div>
        </div>
        <img src="${CORE.crest.en}" alt="" width="46" height="46" style="object-fit:contain">
      </div>
      <a class="btn" href="#/league" style="display:block;text-align:center;margin-top:12px">افتح الدوري</a>
    </section>

    <h2>الأقسام</h2>
    <div class="tiles">
      ${TILES.map(([href, label, src]) => `
        <a class="tile${src ? '' : ' plain'}" href="${href}">${src ? img(src, label, '', true) : '<span class="ic"><svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="#ffd54a" stroke-width="1.6" stroke-linejoin="round"><path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4"/><path d="M9 12h6M9 16h6"/></svg></span>'}<span class="lb">${esc(label)}</span></a>`).join('')}
    </div>

    <h2>آخر النتائج <span class="en">RESULTS</span></h2>
    <div class="stack">
      ${results.length ? results.map(r => `
        <div class="fx" style="flex-wrap:wrap">
          <span class="side">${esc(r.a_name)}</span>
          <span class="sc">${esc(r.score_a)} - ${esc(r.score_b)}</span>
          <span class="side l">${esc(r.b_name)}</span>
          <small style="flex-basis:100%;text-align:center;font-size:10.5px">الدوري ${esc(r.number)} · الجولة ${esc(r.round)}</small>
        </div>`).join('') : '<div class="card"><small>مفيش نتايج معتمدة لسه.</small></div>'}
    </div>

    <h2>أفضل اللاعبين <span class="en">TOP PLAYERS</span></h2>
    <div class="card" style="padding:6px 10px">
      <table class="tbl">
        <thead><tr><th>#</th><th style="text-align:start">اللاعب</th><th>مباريات</th><th>نقاط</th></tr></thead>
        <tbody>
          ${top.length ? top.map(p => `
            <tr>
              <td>${esc(p.rnk)}</td>
              <td class="nm"><span class="row" style="gap:7px">
                <img class="av" alt="${esc(p.name)}" data-ph="${esc(p.photo || '')}" src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7" decoding="async">
                <span>${esc(p.name)}</span></span></td>
              <td>${esc(p.matches)}</td>
              <td class="pts">${esc(p.points)}</td>
            </tr>`).join('') : '<tr><td colspan="4"><small>لسه مفيش لاعبين.</small></td></tr>'}
        </tbody>
      </table>
    </div>
  </div>`;

  // player thumbnails are a separate module so the home screen stays light
  const avs = root.querySelectorAll('img[data-ph]');
  if (avs.length) {
    import('../data/media-p.js').then(({ PHOTO_IMG }) => {
      avs.forEach(el => { const s = PHOTO_IMG[el.dataset.ph]; if (s) el.src = s; });
    }).catch(() => {});
  }
}
