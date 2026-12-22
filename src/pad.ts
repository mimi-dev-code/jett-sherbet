/** Game controllers press keys for you, so they work everywhere the keyboard does. */
type Btn = 'left' | 'right' | 'up' | 'down' | 'a' | 'b' | 'x' | 'y' | 'start';
const KEY: Record<string, [string, string, number]> = { left: ['ArrowLeft', 'ArrowLeft', 37], right: ['ArrowRight', 'ArrowRight', 39], up: ['ArrowUp', 'ArrowUp', 38], down: ['ArrowDown', 'ArrowDown', 40], space: [' ', 'Space', 32], esc: ['Escape', 'Escape', 27], j: ['j', 'KeyJ', 74], k: ['k', 'KeyK', 75], p: ['p', 'KeyP', 80], v: ['v', 'KeyV', 86], o: ['o', 'KeyO', 79] };
/** Which key each button presses. In a level the stick only runs, and jumping has its own button. */
export function keyFor(b: Btn, playing: boolean): string | null {
  if (playing) return { left: 'left', right: 'right', up: null, down: null, a: 'space', b: 'k', x: 'j', y: 'k', start: 'p' }[b];
  return { left: 'left', right: 'right', up: 'up', down: 'down', a: 'space', b: 'esc', x: 'v', y: 'o', start: 'space' }[b];
}
interface PadLike { buttons: readonly { pressed: boolean }[]; axes: readonly number[] }
export function pressed(p: PadLike, was: Partial<Record<Btn, unknown>> = {}): Record<Btn, boolean> {
  const b = (...i: number[]) => i.some((n) => p.buttons[n]?.pressed), [x = 0, y = 0] = p.axes, edge = (k: Btn) => (was[k] ? 0.25 : 0.45);
  return { left: b(14) || x < -edge('left'), right: b(15) || x > edge('right'), up: b(12) || y < -edge('up') - 0.1, down: b(13) || y > edge('down') + 0.1, a: b(0), b: b(1, 5, 7), x: b(2), y: b(3), start: b(9) };
}
const held: Partial<Record<Btn, string>> = {}; let lastPlay = -1e9;
/** The level calls this every frame while you are really playing. */
export const nowPlaying = (): void => { lastPlay = performance.now(); };
function send(type: 'keydown' | 'keyup', name: string): void {
  const [key, code, n] = KEY[name], e = new KeyboardEvent(type, { key, code, bubbles: true, cancelable: true });
  for (const k of ['keyCode', 'which']) Object.defineProperty(e, k, { get: () => n }); document.body.dispatchEvent(e);
}
function poll(): void {
  const pads = [...(navigator.getGamepads?.() ?? [])].filter((p): p is Gamepad => !!p?.connected), all = pads.map((p) => pressed(p, held)), playing = performance.now() - lastPlay < 120;
  for (const b of ['left', 'right', 'up', 'down', 'a', 'b', 'x', 'y', 'start'] as Btn[]) {
    const on = all.some((q) => q[b]), k = held[b];
    if (on && k === undefined) { const n = keyFor(b, playing); held[b] = n ?? ''; if (n) send('keydown', n); } else if (!on && k !== undefined) { delete held[b]; if (k) send('keyup', k); }
  }
  requestAnimationFrame(poll);
}
export function setupPads(): void { let on = false; const go = () => { if (!on) { on = true; poll(); } }; addEventListener('gamepadconnected', go); if ([...(navigator.getGamepads?.() ?? [])].some(Boolean)) go(); }
