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
