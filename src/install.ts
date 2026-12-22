import { VERSION } from './config';

/** The full screen button, the bug report link, and the guide for adding the game to a home screen. */
export type Device = 'iphone' | 'ipad' | 'android' | 'computer';
interface InstallPrompt extends Event { prompt(): Promise<unknown> }

export function detect(ua: string, touchPoints: number): Device {
  if (/iPhone|iPod/.test(ua)) return 'iphone';
  // iPads say they are Macs, but Macs have no touchscreen
  if (/iPad/.test(ua) || (/Macintosh/.test(ua) && touchPoints > 1)) return 'ipad';
  return /Android/.test(ua) ? 'android' : 'computer';
}
export function steps(d: Device): string[] {
  if (d === 'android') return ['Open this page in <b>Chrome</b>.', 'Tap the <b>⋮</b> menu at the top right.', 'Tap <b>Add to Home screen</b>, then <b>Install</b> or <b>Add</b>.', 'Tap the <b>Jett Sherbet</b> icon and turn your device sideways.'];
  if (d === 'computer') return ['Click <b>Go full screen now</b>, or press <b>F</b>.', 'Press <b>Esc</b> to leave full screen.'];
  return ['Open this page in <b>Safari</b>.', 'Tap <b>Share</b> (the square with an arrow pointing up). If you can\'t see it, tap <b>•••</b> first.', 'Scroll down and tap <b>Add to Home Screen</b>, then <b>Add</b>.', 'Tap the <b>Jett Sherbet</b> icon and turn your device sideways.'];
}

/** Opens the bug form with the version and kind of device already filled in. */
export function bugLink(d: Device, w: number, h: number): string {
  const name = { iphone: 'iPhone', ipad: 'iPad', android: 'Android', computer: 'Computer' }[d];
  return 'https://github.com/mimi-dev-code/jett-sherbet/issues/new?' + new URLSearchParams({ template: 'bug.yml', version: VERSION, device: `${name}, screen ${w} x ${h}` });
}

let movies: HTMLButtonElement | null = null, openMovies: (() => void) | null = null;
export function onMovies(f: () => void): void { openMovies = f; }
let options: HTMLButtonElement | null = null, openOptions: (() => void) | null = null;
export function onSettings(f: () => void): void { openOptions = f; }
let bug: HTMLAnchorElement | null = null;
let offer: InstallPrompt | null = null;
let button: HTMLButtonElement | null = null;
const standalone = () => matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;
export function toggleFullscreen(): void {
  if (document.fullscreenElement) void document.exitFullscreen();
  else void document.documentElement.requestFullscreen?.().catch(() => undefined);
}
function openGuide(): void {
  const d = detect(navigator.userAgent, navigator.maxTouchPoints), box = document.createElement('dialog');
  box.className = 'guide';
  box.innerHTML = `<h2>Play full screen</h2><ol>${steps(d).map((s) => `<li>${s}</li>`).join('')}</ol><div class="row"></div>`;
  const row = box.querySelector('.row')!;
  const add = (label: string, f: () => void) => { const b = document.createElement('button'); b.textContent = label; b.onclick = () => { box.close(); f(); }; row.append(b); };
  if (offer) add('Add to home screen', () => { void offer?.prompt(); offer = null; });
  if (document.fullscreenEnabled && d !== 'iphone') add('Go full screen now', toggleFullscreen);
  add('Close', () => undefined);
  // keep key presses in the guide from also starting the game
  box.addEventListener('keydown', (e) => e.stopPropagation());
  box.addEventListener('close', () => box.remove());
  document.body.append(box);
  box.showModal();
}
export function setupInstall(): void {
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); offer = e as InstallPrompt; });
  addEventListener('keydown', (e) => { if (e.key.toLowerCase() === 'f' && !e.metaKey && !e.ctrlKey && !e.repeat) toggleFullscreen(); });
  button = document.createElement('button');
  button.className = 'full'; button.textContent = '⛶ Full screen'; button.hidden = true;
  button.onclick = () => { button!.blur(); if (document.fullscreenElement) toggleFullscreen(); else openGuide(); };
  document.body.append(button);
  movies = document.createElement('button'); movies.className = 'movies'; movies.textContent = '🎬 Movies'; movies.hidden = true;
  movies.onclick = () => { movies!.blur(); openMovies?.(); }; movies.addEventListener('keydown', (e) => { if (e.key !== 'Tab') e.stopPropagation(); }); document.body.append(movies);
  options = document.createElement('button'); options.className = 'settings'; options.textContent = '⚙ Settings'; options.hidden = true;
  options.onclick = () => { options!.blur(); openOptions?.(); }; options.addEventListener('keydown', (e) => { if (e.key !== 'Tab') e.stopPropagation(); }); document.body.append(options);
  bug = document.createElement('a');
  bug.className = 'bug'; bug.textContent = '🐞 Found a bug?'; bug.target = '_blank'; bug.rel = 'noopener'; bug.hidden = true;
  const link = () => { bug!.href = bugLink(detect(navigator.userAgent, navigator.maxTouchPoints), innerWidth, innerHeight); };
  link(); bug.addEventListener('pointerdown', link);
  document.body.append(bug);
}
/** Only the title screen shows the buttons, so they never get in the way of playing. */
export function showButton(on: boolean): void { if (button) button.hidden = !on || standalone(); if (bug) bug.hidden = !on; if (movies) movies.hidden = !on; if (options) options.hidden = !on; }
