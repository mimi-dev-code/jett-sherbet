import type { HeroId } from './heroes';
import { type Level, stars } from './level';

/** Best scores, kept on the player's own device. */
export interface Save { stars: number; time: number }
export function loadSave(id: string): Save | null { try { return JSON.parse(localStorage.getItem('jett-' + id) ?? 'null'); } catch { return null; } }
export function storeSave(id: string, s: Save): void { try { localStorage.setItem('jett-' + id, JSON.stringify(s)); } catch { /* private browsing: play on without saving */ } }

export interface Medal { name: 'Gold' | 'Silver' | 'Bronze'; css: string }
export function medal(l: Level, got: number): Medal | null {
  const f = got / stars(l).length;
  return f >= 0.9 ? { name: 'Gold', css: '#ffe04d' } : f >= 0.65 ? { name: 'Silver', css: '#e4ecff' } : f >= 0.35 ? { name: 'Bronze', css: '#ffb27a' } : null;
}

const get = (k: string): string | null => { try { return localStorage.getItem(k); } catch { return null; } };
const put = (k: string, v: string | null): void => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { /* private browsing */ } };

/** A level you have started but not finished, so you can carry on after closing the game. */
export interface Run { hero: HeroId; /** which checkpoint, or -1 for the start */ at: number; /** which stars, petals and other things you have picked up */ taken: number[]; stars: number; petals: number; time: number; /** the Snow Cone is beaten */ cone: boolean; /** the boss has made his entrance */ met: boolean }
/** Changes when a level's map does, so an old save never puts you somewhere strange. */
export const mapOf = (l: Level): string => [l.len, stars(l).length, l.petals.length, l.hearts.length, l.powerups.length, ...l.checkpoints.map((c) => `${c.x},${c.y}`)].join('/');
export function readRun(l: Level, saved: string | null): Run | null {
  try {
    const r = JSON.parse(saved ?? 'null') as (Run & { map: string }) | null;
    if (!r || r.map !== mapOf(l) || !Array.isArray(r.taken) || !(r.at >= -1 && r.at < l.checkpoints.length)) return null;
    return [r.stars, r.petals, r.time].every((n) => Number.isFinite(n) && n >= 0) ? r : null;
  } catch { return null; }
}
export const writeRun = (l: Level, r: Run): string => JSON.stringify({ ...r, map: mapOf(l) });
export const loadRun = (l: Level): Run | null => readRun(l, get('jett-run-' + l.id));
export const storeRun = (l: Level, r: Run | null): void => put('jett-run-' + l.id, r && writeRun(l, r));

/** Levels open one at a time. Beating a level keeps everything up to the next one open. */
export const isOpen = (i: number, beaten: boolean[], any: boolean): boolean => any || i <= beaten.lastIndexOf(true) + 1;
export const anyLevel = (): boolean => get('jett-any') === '1';
export const setAnyLevel = (on: boolean): void => put('jett-any', on ? '1' : null);
