import type Phaser from 'phaser';
import type { Boss } from '../level';
import { HEROES, type HeroId } from '../heroes';
import { secretOf } from './crew';

/** Every movie, in story order. The boss entrances happen in the real arena. */
export const MOVIES = ['opening', 'peaks-in', 'gingerdread', 'peaks-out', 'volcano-in', 'mallowmaw', 'volcano-out', 'sakura-in', 'wake', 'ramen', 'finale', 'frost-in', 'frostbite', 'frost-out', 'dark-in', 'bitter', 'ending', 'credits'] as const;
export const ENTRANCES: Record<Boss, { level: string; name: string }> = { gingerdread: { level: 'world1', name: 'Lord Gingerdread Arrives' }, mallowmaw: { level: 'volcano', name: 'King Mallowmaw Arrives' }, ramen: { level: 'sakura', name: 'Shogun Ramen Arrives' }, frostbite: { level: 'frost', name: 'Queen Frostbite Arrives' }, bitter: { level: 'dark', name: 'Bitter Arrives' } };
/** Extra scenes: one for each hero, and one picture for finding all three clues in a level. */
export const EXTRA_IDS: string[] = [...HEROES.map((h) => secretOf(h.id)), ...['world1', 'volcano', 'sakura', 'frost', 'dark'].map((l) => 'pic-' + l)];
/** The film before each level, and the one after its boss. */
export const BEFORE: Record<string, string> = { world1: 'peaks-in', volcano: 'volcano-in', sakura: 'sakura-in', frost: 'frost-in', dark: 'dark-in' };
export const AFTER: Record<string, string> = { world1: 'peaks-out', volcano: 'volcano-out', sakura: 'finale', frost: 'frost-out', dark: 'ending' };
/** The big ending is followed by the credits. */
export const THEN: Record<string, string> = { ending: 'credits' };

const KEY = 'jett-films';
let list: string[] | null = null;
const seenList = (): string[] => { if (!list) { try { const v: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]'); list = Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []; } catch { list = []; } } return list; };
/** With a hero, asks if that hero has seen it: each hero says different things. */
export const seen = (id: string, hero?: HeroId): boolean => seenList().includes(hero ? `${id}:${hero}` : id);
export function remember(id: string, hero: HeroId): void { const l = seenList(); for (const k of [id, `${id}:${hero}`]) if (!l.includes(k)) l.push(k); try { localStorage.setItem(KEY, JSON.stringify(l)); } catch { /* private browsing */ } }
/** Robots test the levels with ?nofilm. */
export const filmsOn = (): boolean => !new URLSearchParams(location.search).has('nofilm');
/** Shows the level's film, then plays. */
export function toLevel(s: Phaser.Scene, hero: HeroId, level: string): void {
  const ids = [BEFORE[level]];
  if (filmsOn()) s.scene.start('film', { ids, hero, next: { scene: 'game', data: { hero, level } } }); else s.scene.start('game', { hero, level });
}
