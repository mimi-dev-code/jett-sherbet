import { seen } from './film/library';
import { HEROES, type HeroId } from './heroes';
import { LEVELS } from './level';

/** Which heroes have beaten each level, and their best times. 0 means beaten before times were kept for each hero. */
export type Records = Record<string, Partial<Record<HeroId, number>>>;
export function readRecords(saved: string | null): Records {
  const out: Records = {};
  try { const r = JSON.parse(saved ?? 'null') as Records | null; if (r && typeof r === 'object') for (const l of LEVELS) for (const h of HEROES) { const t = r[l.id]?.[h.id]; if (typeof t === 'number' && Number.isFinite(t) && t >= 0) (out[l.id] ??= {})[h.id] = t; } } catch { /* start again */ }
  return out;
}
/** Adds a win, and says if it is that hero's fastest. */
export function withWin(r: Records, level: string, hero: HeroId, time: number): { records: Records; best: boolean } {
  const old = r[level]?.[hero], best = !old || time < old; return { records: best ? { ...r, [level]: { ...r[level], [hero]: time } } : r, best };
}
export const winners = (r: Records, level: string): HeroId[] => HEROES.map((h) => h.id).filter((h) => r[level]?.[h] !== undefined);
export const hasWon = (r: Records, hero: HeroId): boolean => Object.values(r).some((l) => l[hero] !== undefined);

/** Which of the three glimpses in each level you have found. They add up over as many goes as you like. */
export type Found = Record<string, number[]>;
export function readFound(saved: string | null): Found { const out: Found = {}; try { const r = JSON.parse(saved ?? 'null') as Found | null; if (r && typeof r === 'object') for (const l of LEVELS) if (Array.isArray(r[l.id])) out[l.id] = [...new Set(r[l.id].filter((n) => n === 0 || n === 1 || n === 2))]; } catch { /* start again */ } return out; }
export const withClue = (f: Found, level: string, i: number): Found => ((f[level] ?? []).includes(i) ? f : { ...f, [level]: [...(f[level] ?? []), i] });

const get = (k: string): string | null => { try { return localStorage.getItem(k); } catch { return null; } };
const put = (k: string, v: object): void => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private browsing */ } };
let mine: Records | null = null, clues: Found | null = null;
export function records(): Records {
  if (mine) return mine; const saved = get('jett-heroes'); mine = readRecords(saved);
  // before this was kept, the film after each boss remembered which hero had watched it
  if (saved === null) { for (const l of LEVELS) for (const h of HEROES) if (get('jett-' + l.id) !== null && seen(AFTER_OLD[l.id] ?? '-', h.id)) (mine[l.id] ??= {})[h.id] = 0; put('jett-heroes', mine); }
  return mine;
}
const AFTER_OLD: Record<string, string> = { world1: 'peaks-out', volcano: 'volcano-out', sakura: 'finale', frost: 'frost-out' };
export function addWin(level: string, hero: HeroId, time: number): boolean { const r = withWin(records(), level, hero, time); mine = r.records; put('jett-heroes', mine); return r.best; }
export const found = (level: string): number => ((clues ??= readFound(get('jett-clues')))[level] ?? []).length;
/** Gives back how many you have now, or 0 if you had already found this one. */
export function addClue(level: string, i: number): number { const was = found(level); clues = withClue(clues!, level, i); const now = found(level); if (now === was) return 0; put('jett-clues', clues); return now; }

/** Boss practice: your fastest win against each boss. Nothing you do there changes your real scores. */
export function practiceBest(level: string): number { try { const n = (JSON.parse(get('jett-practice') ?? '{}') as Record<string, number>)[level]; return typeof n === 'number' && n > 0 ? n : 0; } catch { return 0; } }
export function addPractice(level: string, time: number): boolean { const old = practiceBest(level); if (old && old <= time) return false; let all: object = {}; try { all = JSON.parse(get('jett-practice') ?? '{}') as object; } catch { /* start again */ } put('jett-practice', { ...all, [level]: time }); return true; }
