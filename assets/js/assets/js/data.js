// Derived views over the league data.
import { norm } from './util.js';

const pair = (r) => norm(r.a_name) + '|' + norm(r.b_name);

export function leagueById(lg, id) { return (lg?.l || []).find(x => x.id === id) || null; }

export function playersOf(lg, leagueId) {
  return (lg?.p || []).filter(p => p.league_id === leagueId).map(p => p.player_name);
}

// standings for one league: every registered player starts at zero, results add up
export function table(lg, leagueId, settings = {}) {
  const W = num(settings.win, 3), D = num(settings.draw, 1), L = num(settings.loss, 0);
  const rows = new Map();
  const row = (name) => {
    const k = norm(name);
    if (!rows.has(k)) rows.set(k, { name, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 });
    return rows.get(k);
  };
  for (const n of playersOf(lg, leagueId)) row(n);
  for (const r of (lg?.a || [])) {
    if (r.league_id !== leagueId) continue;
    const A = row(r.a_name), B = row(r.b_name);
    const sa = num(r.score_a, 0), sb = num(r.score_b, 0);
    A.p++; B.p++; A.gf += sa; A.ga += sb; B.gf += sb; B.ga += sa;
    if (sa > sb) { A.w++; B.l++; }
    else if (sa < sb) { B.w++; A.l++; }
    else { A.d++; B.d++; }
  }
  const list = [...rows.values()];
  for (const r of list) r.pts = r.w * W + r.d * D + r.l * L;
  list.sort((x, y) => y.pts - x.pts || (y.gf - y.ga) - (x.gf - x.ga) || y.gf - x.gf || x.name.localeCompare(y.name, 'ar'));
  return list;
}

// results keyed by unordered pair inside a league
export function resultsMap(lg) {
  const m = new Map();
  for (const r of (lg?.a || [])) m.set(r.league_id + '|' + pair(r), r);
  return m;
}

export function roundsOf(lg, leagueId) {
  const set = new Set();
  for (const f of (lg?.f || [])) if (f.league_id === leagueId) set.add(f.round);
  return [...set].sort((a, b) => a - b);
}

export function fixturesOf(lg, leagueId, round) {
  return (lg?.f || []).filter(f => f.league_id === leagueId && f.round === round);
}

export function releasedRounds(lg, leagueId) {
  return new Set((lg?.d || []).filter(d => d.league_id === leagueId && d.released).map(d => d.round));
}

export function latestResults(lg, limit = 5) {
  const m = resultsMap(lg);
  const out = [];
  for (const f of (lg?.f || [])) {
    const r = m.get(f.league_id + '|' + norm(f.a_name) + '|' + norm(f.b_name));
    if (r) out.push({ ...r, round: f.round, league_id: f.league_id });
  }
  return out.slice(-limit).reverse();
}

export function scoreOf(results, fixture) {
  return results.get(fixture.league_id + '|' + norm(fixture.a_name) + '|' + norm(fixture.b_name)) || null;
}

export const num = (v, d = 0) => (Number.isFinite(Number(v)) ? Number(v) : d);
