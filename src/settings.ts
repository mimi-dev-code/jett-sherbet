/** Choices about sound and shaking, kept on the player's own device. */
export interface Settings { /** 0 to 10 */ music: number; /** 0 to 10 */ sound: number; mute: boolean; shake: boolean }
export const USUAL: Settings = { music: 10, sound: 10, mute: false, shake: true };
const level = (v: unknown, or: number): number => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(10, Math.round(v))) : or);
/** Opens saved settings, and ignores anything that makes no sense. */
export function readSettings(saved: string | null): Settings {
  try {
    const s = JSON.parse(saved ?? 'null') as Partial<Settings> | null; if (!s || typeof s !== 'object') return { ...USUAL };
    return { music: level(s.music, USUAL.music), sound: level(s.sound, USUAL.sound), mute: s.mute === true, shake: s.shake !== false };
  } catch { return { ...USUAL }; }
}
let mine: Settings | null = null; const listeners: (() => void)[] = [];
export function settings(): Settings { if (!mine) { let s: string | null = null; try { s = localStorage.getItem('jett-settings'); } catch { /* private browsing */ } mine = readSettings(s); } return mine; }
export function change(p: Partial<Settings>): void { mine = readSettings(JSON.stringify({ ...settings(), ...p })); try { localStorage.setItem('jett-settings', JSON.stringify(mine)); } catch { /* private browsing */ } listeners.forEach((f) => f()); }
export const onChange = (f: () => void): void => { listeners.push(f); };
/** 1 normally, or 0 for people who do not like the screen shaking. */
export const shaking = (): number => (settings().shake ? 1 : 0);
