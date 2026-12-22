import { HEROES, type HeroDef, type HeroId } from './heroes';
import { LEVELS } from './level';
import { loadSave } from './save';

/** What you can buy to make one hero better. Each number in cost is the price of the next step. */
export type UpId = 'might' | 'fizz' | 'pull' | 'heart';
export interface Upgrade { id: UpId; name: string; about: string; cost: number[] }
export const UPGRADES: Upgrade[] = [
  { id: 'might', name: 'POWER', about: 'Hits do 10% more each time', cost: [60, 120, 200] },
  { id: 'fizz', name: 'FAST FIZZ', about: 'Special move fills up quicker', cost: [50, 100, 160] },
  { id: 'pull', name: 'STAR PULL', about: 'Nearby stars fly to you', cost: [40, 90] },
  { id: 'heart', name: 'EXTRA HEART', about: 'One more heart in every level', cost: [250] },
];
/** Just for fun. Any hero can wear these. Colours go dark, main, shine. */
export interface Style { id: string; name: string; cost: number; colors?: [number, number, number]; stripes?: number[]; tex?: string; tint?: number[]; size?: number; glow?: boolean }
const RAINBOW = [0xff5a6e, 0xff9a3d, 0xffe04d, 0x5fe06a, 0x3fc4f0, 0x9a6cff];
export const SCARVES: Style[] = [
  { id: 'classic', name: 'CLASSIC', cost: 0 },
  { id: 'mint', name: 'MINT CHIP', cost: 60, colors: [0x14705a, 0x5fe8b8, 0xe0fff2] },
  { id: 'lava', name: 'HOT LAVA', cost: 100, colors: [0x8a1a0a, 0xff6a1e, 0xffe08a] },
  { id: 'galaxy', name: 'GALAXY', cost: 140, colors: [0x1a1050, 0x6a42e8, 0xb8f0ff] },
  { id: 'gold', name: 'SOLID GOLD', cost: 200, colors: [0x8a5a12, 0xffc53d, 0xfff6c8] },
  { id: 'rainbow', name: 'RAINBOW', cost: 300, colors: [0x5a2a86, 0xff5a6e, 0xffffff], stripes: RAINBOW },
];
export const TRAILS: Style[] = [
  { id: 'none', name: 'NO TRAIL', cost: 0 },
  { id: 'stars', name: 'STARS', cost: 80, tex: 'star', size: 0.3 },
  { id: 'petals', name: 'PETALS', cost: 120, tex: 'petalbit0', size: 0.6 },
  { id: 'hearts', name: 'HEARTS', cost: 150, tex: 'heart', size: 0.26 },
  { id: 'ice', name: 'ICE CUBES', cost: 180, tex: 'icechunk', size: 0.32 },
  { id: 'glitter', name: 'RAINBOW GLITTER', cost: 300, tex: 'dot', size: 1.1, tint: RAINBOW, glow: true },
];
/** Extra stars for beating a boss. */
export const BOSS_BONUS = 25;

export interface Wallet { stars: number; up: Partial<Record<HeroId, Partial<Record<UpId, number>>>>; own: string[]; scarf: string; trail: string; /** stars put in the jar for levels beaten before the shop opened */ gift?: number }
export const step = (w: Wallet, h: HeroId, id: UpId): number => w.up[h]?.[id] ?? 0;
const find = (id: string): Style | undefined => [...SCARVES, ...TRAILS].find((s) => s.id === id);
export const owns = (w: Wallet, id: string): boolean => find(id)?.cost === 0 || w.own.includes(id);

/** Opens a saved jar, and throws away anything that makes no sense. */
export function readWallet(saved: string | null, gift = 0): Wallet {
  const w: Wallet = { stars: gift, up: {}, own: [], scarf: 'classic', trail: 'none', ...(gift ? { gift } : {}) };
  try {
    const s = JSON.parse(saved ?? 'null') as Partial<Wallet> | null; if (!s || typeof s !== 'object') return w;
    const out: Wallet = { stars: Number.isFinite(s.stars) ? Math.max(0, Math.floor(s.stars!)) : 0, up: {}, own: Array.isArray(s.own) ? s.own.filter((q) => !!find(q)) : [], scarf: 'classic', trail: 'none', ...(s.gift ? { gift: s.gift } : {}) };
    for (const h of HEROES) for (const u of UPGRADES) { const n = Math.floor(Number(s.up?.[h.id]?.[u.id] ?? 0)); if (n > 0) (out.up[h.id] ??= {})[u.id] = Math.min(n, u.cost.length); }
    if (SCARVES.some((q) => q.id === s.scarf) && owns(out, s.scarf!)) out.scarf = s.scarf!;
    if (TRAILS.some((q) => q.id === s.trail) && owns(out, s.trail!)) out.trail = s.trail!;
    return out;
  } catch { return w; }
}
/** The price of the next step, or null when it is as good as it gets. */
export const nextCost = (w: Wallet, h: HeroId, id: UpId): number | null => UPGRADES.find((u) => u.id === id)!.cost[step(w, h, id)] ?? null;
/** Each of these gives back a new jar, or null if you cannot afford it. */
export function buyUpgrade(w: Wallet, h: HeroId, id: UpId): Wallet | null {
  const c = nextCost(w, h, id); if (c === null || c > w.stars) return null;
  return { ...w, stars: w.stars - c, up: { ...w.up, [h]: { ...w.up[h], [id]: step(w, h, id) + 1 } } };
}
/** Buys a scarf or trail if you do not have it yet, and puts it on. */
export function wear(w: Wallet, id: string): Wallet | null {
  const s = find(id); if (!s) return null; const has = owns(w, id); if (!has && s.cost > w.stars) return null;
  return { ...w, ...(has ? {} : { stars: w.stars - s.cost, own: [...w.own, id] }), ...(SCARVES.includes(s) ? { scarf: id } : { trail: id }) };
}
/** What a hero's upgrades add up to. */
export function boosts(w: Wallet, h: HeroId): { might: number; fizz: number; pull: number; hearts: number } {
  return { might: 1 + step(w, h, 'might') * 0.1, fizz: 1 + step(w, h, 'fizz') * 0.15, pull: [0, 120, 180][step(w, h, 'pull')], hearts: step(w, h, 'heart') };
}

let jar: Wallet | null = null;
/** The player's jar of stars, kept on their own device. */
export function wallet(): Wallet {
  if (jar) return jar; let saved: string | null = null; try { saved = localStorage.getItem('jett-shop'); } catch { /* private browsing */ }
  jar = readWallet(saved, saved ? 0 : LEVELS.reduce((n, l) => n + (loadSave(l.id)?.stars ?? 0), 0)); if (!saved && jar.stars) keep(jar); return jar;
}
export function keep(w: Wallet): void { jar = w; try { localStorage.setItem('jett-shop', JSON.stringify(w)); } catch { /* private browsing: play on without saving */ } }
export const earn = (n: number): void => { const w = wallet(); keep({ ...w, stars: w.stars + n }); };
export const wornScarf = (): Style => SCARVES.find((s) => s.id === wallet().scarf)!;
export const scarfColors = (h: HeroDef): [number, number, number] => wornScarf().colors ?? h.scarf;
