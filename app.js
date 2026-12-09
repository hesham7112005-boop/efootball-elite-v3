import { esc, q } from './util.js';
import * as auth from './auth.js';

const ROUTES = {
  home: () => import('./view-home.js'),
  league: () => import('./view-league.js'),
  players: () => import('./view-players.js'),
  champions: () => import('./view-champions.js'),
  dev: () => import('./view-dev.js'),
  rules: () => import('./view-rules.js'),
  account: () => import('./view-account.js'),
  admin: () => import('./view-admin.js')
};

const NAV = [
  ['home', 'الرئيسية'],
  ['league', 'الدوري'],
  ['players', 'اللاعبين'],
  ['champions', 'الأبطال'],
  ['dev', 'التطويرات'],
  ['rules', 'القوانين']
];

const nav = q('#nav');
nav.innerHTML = NAV.map(([k, t]) => `<a href="#/${k}" data-k="${k}">${esc(t)}</a>`).join('');

let seq = 0;

function paint(key) {
  for (const a of nav.children) a.classList.toggle('on', a.dataset.k === key);
}

async function route() {
  const raw = location.hash.replace(/^#\/?/, '');
  const [name, ...rest] = raw.split('/');
  const key = ROUTES[name] ? name : 'home';
  const mine = ++seq;
  paint(key);
  const view = q('#view');
  try {
    const mod = await ROUTES[key]();
    if (mine !== seq) return;
    await mod.render(view, rest);
  } catch (e) {
    if (mine !== seq) return;
    view.innerHTML = `<div class="wrap"><div class="card"><p class="err">تعذر التحميل.</p><p><small>${esc(e && e.message || '')}</small></p><button class="btn" id="retry" type="button">جرّب تاني</button></div></div>`;
    q('#retry', view).onclick = () => route();
  }
  if (mine === seq) window.scrollTo(0, 0);
}

window.addEventListener('hashchange', route);
route();

// ---- install as an app ----
let deferred = null;
const installBtn = q('#install');
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferred = e;
  installBtn.classList.remove('hidden');
});
installBtn.addEventListener('click', async () => {
  if (!deferred) return;
  deferred.prompt();
  await deferred.userChoice.catch(() => {});
  deferred = null;
  installBtn.classList.add('hidden');
});
window.addEventListener('appinstalled', () => installBtn.classList.add('hidden'));
if (matchMedia('(display-mode: standalone)').matches) installBtn.classList.add('hidden');

q('#acct').addEventListener('click', () => { location.hash = '#/account'; });
auth.current().then(s => { if (s) q('#acct').textContent = 'حسابي'; }).catch(() => {});

// ---- offline shell ----
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then(() => {
      // images ship inside the app, so there is nothing to warm up
    }).catch(() => {});
  });
}
