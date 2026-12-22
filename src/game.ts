import Phaser from 'phaser';
import { Backdrop, SS, groundTex, waferTex } from './art';
import { FONT, HERO, MOVE, TILE as T, VIEW_H, VIEW_W } from './config';
import * as L from './level';
import { Jumper, stepVx } from './movement';
import { Boss, type BossLike } from './boss';
import { Mallowmaw } from './mallowmaw';
import { Ramen } from './ramen';
import { Bitter } from './bitter';
import { Frostbite } from './frostbite';
import { SnowCone } from './snowcone';
import { Entrance } from './film/entrance';
import { clockText } from './levels';
import { AFTER, THEN, filmsOn, remember, toLevel } from './film/library';
import { Clues, Companion } from './glint';
import { Pals } from './pals';
import { addClue, addPractice, addWin, hasWon, practiceBest, records } from './records';
import { WinScreen } from './win';
import { HUES, lookOf } from './dark';
import { greyTex } from './darkart';
import { HeroRig } from './rigs';
import { type HeroDef, heartsFor, heroById } from './heroes';
import { type Disc, flyOut, pickTarget, steer, throwAt } from './aim';
import { openSettings } from './options';
import { shaking } from './settings';
import { COMBO, Combo, cheer, comboFizz, slideBack } from './combo';
import { defeat } from './defeat';
import { nowPlaying } from './pad';
import { savedHero } from './select';
import { view } from './view';
import { Trail } from './trail';
import { BOSS_BONUS, boosts, earn, wallet } from './wallet';
import { experts, power, weakness } from './weak';
import * as audio from './audio';
import { PULSE, pulseOn } from './beam';
import { clearBonus } from './bonus';
import { type Run, loadRun, loadSave, medal, storeRun, storeSave } from './save';
import { Menu } from './menu';

const { sfx } = audio;
/** How slow slow motion is. */
const SLOW = 0.28;
export interface Foe { img: Phaser.GameObjects.Image; wings: Phaser.GameObjects.Image[]; kind: L.Foe['kind']; x: number; y: number; x0: number; range: number; dir: number; hp: number; t: number; stun: number; mini: boolean; act: number; /** being knocked back at this speed */ push: number }
interface Dart { img: Phaser.GameObjects.Image; vx: number; vy: number; life: number; /** pulled down by this much */ g?: number; /** ice rolling along the ground */ wave?: boolean }
interface Icicle { img: Phaser.GameObjects.Image; x: number; y: number; land: number; t: number; vy: number; state: 'hang' | 'shake' | 'fall' | 'grow' }
interface Target { x: number; y: number; foe: Foe | null }
interface Ball { img: Phaser.GameObjects.Image; vx: number; vy: number; life: number; target: Foe | 'boss' | null }
type Prize = 'petal' | 'star' | 'heart' | 'shield' | 'magnet' | 'cocoa';
interface Pickup { img: Phaser.GameObjects.Image; x: number; y: number; kind: Prize; bonus?: boolean; /** its place in the level's own list, so a saved game remembers it */ id?: number; /** which villager is inside the ice */ who?: number; /** Set while it is flying out of a boss. */ fly?: { vx: number; vy: number; t: number } }
interface Slider { r: Phaser.GameObjects.Rectangle; img: Phaser.GameObjects.Image; lo: number; hi: number; up: boolean }
interface FizzBeam { img: Phaser.GameObjects.Image; arrows: Phaser.GameObjects.Image[]; l: number; r: number; top: number; bottom: number; pulse: boolean; boss: boolean; t: number; power: number; riding: boolean }
interface Geyser { img: Phaser.GameObjects.Image; x: number; y: number; t: number; hot: boolean }
interface Pads { left: boolean; right: boolean; jump: boolean; hit: boolean; pow: boolean }
/** Touch buttons: distance in from the left or right edge, and up from the bottom. */
const BUTTONS = { left: [105, 110, '<'], right: [255, 110, '>'], jump: [-105, 130, 'JUMP'], hit: [-250, 85, 'HIT'], pow: [-200, 235, 'POP'] } as const;
const spot = (k: keyof typeof BUTTONS) => { const [x, y] = BUTTONS[k]; return { x: x > 0 ? view.left + x : view.w - view.right + x, y: view.h - view.bottom * 0.6 - y }; };

/** A bit of the Faded World that gets its colour back when you touch it. */
interface Piece { img: Phaser.GameObjects.Image; l: number; r: number; y: number; on: boolean }
export class GameScene extends Phaser.Scene {
  private bg!: Backdrop; private rig!: HeroRig; private zone!: Phaser.GameObjects.Rectangle; private body!: Phaser.Physics.Arcade.Body;
  private jumper!: Jumper; private keys!: Record<string, Phaser.Input.Keyboard.Key>; private prev!: Pads;
  private foes: Foe[] = []; private pickups: Pickup[] = []; private flags: { img: Phaser.GameObjects.Image; x: number; y: number; on: boolean }[] = [];
  private jellies: Phaser.GameObjects.Image[] = []; private emitters!: Record<string, Phaser.GameObjects.Particles.ParticleEmitter>;
  private lv!: L.Level; private sliders: Slider[] = []; private geysers: Geyser[] = []; private beams: FizzBeam[] = []; private inBeam = false; private seenBeam = false;
  /** The boss switches the arena's beams on when you need to get off the floor. */
  bossBeams = false; private bubble!: Phaser.GameObjects.Image; private shield = false; private magnet = 0;
  private boss: BossLike | null = null; private spawn = { x: 0, y: 0 };
  private face = 1; private attackT = -1; private struck = new Set<object>(); private invuln = 0; private dashT = 0; private flatT = 0; private knock = 0;
  private hero!: HeroDef; private boost = { might: 1, fizz: 1, pull: 0, hearts: 0 }; private trail!: Trail; private balls: Ball[] = []; private disc: { img: Phaser.GameObjects.Image; fly: Disc; back: boolean; target: Foe | 'boss' | null; /** counts down once it has hit something */ turn: number } | null = null; private woke = false; private superT = 0; private reticle!: Phaser.GameObjects.Image; private maxHearts: number = HERO.hearts;
  private lives: number = HERO.hearts; private fizz = 0; private starCount = 0; private clock = 0; private dead = 0; private won = false; private paused = false;
  private hearts: Phaser.GameObjects.Image[] = []; private starIcon!: Phaser.GameObjects.Image; private hud!: Phaser.GameObjects.Graphics; private starText!: Phaser.GameObjects.Text; private popText!: Phaser.GameObjects.Text;
  private bossText!: Phaser.GameObjects.Text; private menu: Menu | WinScreen | null = null; private practice = false; private pauseBtn: Phaser.GameObjects.Graphics | null = null; private flag = -1; private taken: number[] = []; private run: Run | null = null; private touchText: Partial<Record<keyof Pads, Phaser.GameObjects.Text>> = {}; private touchUi: Partial<Record<keyof Pads, Phaser.GameObjects.Image>> = {};
  private combo = new Combo(); private comboText!: Phaser.GameObjects.Text; /** everything stops for this long */ private stopT = 0; /** slow motion for this long */ private slowT = 0; private ahead = 0; private big = false;
  private note: Phaser.GameObjects.Text | null = null;
  /** How hard something is pulling Jett sideways, in pixels a second. */
  wind = 0; private darts: Dart[] = []; private petals = 0; private petalIcons: Phaser.GameObjects.Image[] = []; private seal: Phaser.GameObjects.Image | null = null; private arrow!: Phaser.GameObjects.Image; private lost = 0; private told = 0;
  private icicles: Icicle[] = []; private igloos: { img: Phaser.GameObjects.Image; x: number; y: number; c: number; met: boolean }[] = []; private cone: SnowCone | null = null; private cocoa = 0; private frozenFloor = false; private sheet: Phaser.GameObjects.Image | null = null; private slid = false;
  private intro: Entrance | null = null; private met = false; private movie = false; private hidden: { setVisible(v: boolean): unknown }[] = []; private glint!: Companion; private clues!: Clues; private pals!: Pals; private wasStuck = false;
  constructor() { super('game'); }
  get hx(): number { return this.zone.x; }
  /** How fast you are running, and which way. */
  get running(): number { return this.body.velocity.x; }
  /** Where Jett's feet are. */
  get hy(): number { return this.zone.y + 39; }
  get arena(): number { return this.lv.arena; }

  create(data: { hero?: string; level?: string; /** carry on from the last checkpoint */ resume?: boolean; /** just show the boss arriving */ movie?: boolean; /** films already shown before Restart Level */ met?: boolean; woke?: boolean; /** just the boss, and nothing is saved */ practice?: boolean }): void {
    this.lv = L.levelById(data.level ?? new URLSearchParams(location.search).get('level'));
    const base = heroById(data.hero ?? savedHero()); this.boost = boosts(wallet(), base.id); this.hero = { ...base, extra: base.extra + this.boost.hearts }; this.run = data.resume ? loadRun(this.lv) : null;
    Object.assign(this, { combo: new Combo(), stopT: 0, slowT: 0, ahead: 0, big: false, menu: null, pauseBtn: null, flag: -1, taken: [], icicles: [], reached: false, pieces: [], igloos: [], cone: null, cocoa: 0, frozenFloor: false, sheet: null, slid: false, intro: null, met: !!data.met, woke: !!data.woke, movie: !!data.movie, practice: !!data.practice, hidden: [], wasStuck: false, note: null, wind: 0, darts: [], petals: 0, petalIcons: [], seal: null, lost: 0, told: 0, sliders: [], geysers: [], beams: [], inBeam: false, seenBeam: false, bossBeams: false, shield: false, magnet: 0, balls: [], disc: null, superT: 0, maxHearts: heartsFor(this.hero, this.lv.lives), foes: [], pickups: [], flags: [], jellies: [], hearts: [], touchUi: {}, touchText: {}, boss: null, face: 1, attackT: -1, invuln: 0, dashT: 0, flatT: 0, knock: 0, lives: heartsFor(this.hero, this.lv.lives), fizz: 40, starCount: 0, clock: 0, dead: 0, won: false, paused: false });
    this.prev = { left: false, right: false, jump: false, hit: false, pow: false };
    this.jumper = new Jumper();
    this.bg = new Backdrop(this, this.lv.theme);
    this.physics.world.resume(); this.speed(1);
    this.buildLevel();
    const q = new URLSearchParams(location.search), at = this.movie || this.practice ? this.lv.arena + 5 : q.has('boss') ? this.lv.arena - 7 : Number(q.get('at') ?? 3);
    this.spawn = { x: at * T, y: this.lv.ground.find((g) => at >= g.x && at < g.x + g.w)!.y * T };
    this.zone = this.add.rectangle(this.spawn.x, this.spawn.y - 40, 34, 78).setVisible(false);
    this.physics.add.existing(this.zone);
    this.body = this.zone.body as Phaser.Physics.Arcade.Body;
    this.body.setMaxVelocityY(MOVE.maxFall).setGravityY(MOVE.gravity);
    this.physics.add.collider(this.zone, this.solids);
    this.physics.add.collider(this.zone, this.sliders.map((s) => s.r));
    this.bubble = this.add.image(0, 0, 'bubble').setScale(1 / SS).setDepth(24).setVisible(false);
    this.rig = new HeroRig(this, this.hero); this.rig.place(this.spawn.x, this.spawn.y);
    if (q.has('boss') || this.movie || this.practice) { this.petals = this.lv.petals.length; this.pickups = this.pickups.filter((p) => p.kind !== 'petal' || (p.img.destroy(), false)); if (this.hued) { this.bg.colour(1); this.bloom(() => true, false); } }
    if (this.run) this.carryOn(this.run);
    this.reticle = this.add.image(0, 0, 'aim').setScale(1 / SS).setTint(this.hero.color).setDepth(28).setVisible(false);
    const cam = this.cameras.main.setZoom(1);
    this.setBounds(); const quake = cam.shake.bind(cam); cam.shake = (...a: Parameters<typeof quake>) => (shaking() ? quake(...a) : cam);
    cam.startFollow(this.zone, true, 0.1, 0.1).fadeIn(500, 27, 11, 58);
    this.emitters = {
      dot: this.add.particles(0, 0, 'dot', { speed: { min: 60, max: 340 }, lifespan: 550, scale: { start: 0.9, end: 0 }, tint: [0x7df3ff, 0xff6fc0, 0xffe66b, 0xffffff], blendMode: 'ADD', emitting: false }).setDepth(30),
      crumb: this.add.particles(0, 0, 'crumb', { speed: { min: 80, max: 420 }, angle: { min: 200, max: 340 }, gravityY: 1100, rotate: { min: 0, max: 360 }, lifespan: 800, scale: { start: 1, end: 0.4 }, emitting: false }).setDepth(30),
      ice: this.add.particles(0, 0, 'icechunk', { speed: { min: 80, max: 330 }, angle: { min: 200, max: 340 }, gravityY: 1000, rotate: { min: 0, max: 360 }, lifespan: 650, scale: { start: 0.5, end: 0.15 }, emitting: false }).setDepth(30),
      gold: this.add.particles(0, 0, 'dot', { speed: { min: 5, max: 40 }, lifespan: 600, scale: { start: 0.5, end: 0 }, tint: [0xffe66b, 0xfff6c8], blendMode: 'ADD', emitting: false }).setDepth(22),
    };
    this.trail = new Trail(this, wallet().trail, 18);
    this.glint = new Companion(this, this.spawn.x, this.spawn.y, (x, y) => this.emitters.gold.explode(1, x, y)); this.glint.asleep = !this.folky && !this.hued && this.petals < this.lv.petals.length;
    this.clues = new Clues(this, this.lv.id, this.lv.theme, T);
    this.pals = new Pals(this, this.lv.id, T);
    this.buildHud();
    const refit = () => this.layout();
    this.game.events.on('view', refit); this.events.once('shutdown', () => this.game.events.off('view', refit));
    this.layout();
    const kb = this.input.keyboard!;
    this.keys = kb.addKeys('A,D,W,J,K,X,C,LEFT,RIGHT,UP,SPACE') as Record<string, Phaser.Input.Keyboard.Key>;
    const pause = () => this.setPaused(true), mute = () => { audio.toggleMute(); };
    kb.on('keydown-P', pause); kb.on('keydown-ESC', pause); kb.on('keydown-M', mute);
    kb.on('keydown', () => { audio.unlock(); }); this.input.on('pointerdown', () => audio.unlock());
    this.events.once('shutdown', () => { kb.removeAllListeners(); kb.removeAllKeys(true); });
    audio.unlock(); audio.music(this.lv.theme);
    this.events.once('shutdown', () => { this.intro?.finish(); this.intro = null; });
    // closing the game, or switching to another app, keeps your place
    const keep = () => { if (document.visibilityState !== 'visible') this.keepRun(); }, leave = () => this.keepRun();
    document.addEventListener('visibilitychange', keep); window.addEventListener('pagehide', leave); this.events.once('shutdown', () => { document.removeEventListener('visibilitychange', keep); window.removeEventListener('pagehide', leave); });
    if (this.movie || this.practice) return;
    this.time.delayedCall(3200, () => this.glint.say('start'));
    this.banner((this.lv.training ? 'TRAINING: ' : '') + this.lv.name, '#ffe9a0');
    if (this.lv.petals.length && !this.petals) this.time.delayedCall(2300, () => this.petals < this.lv.petals.length && this.banner(this.hued ? 'BRING BACK 5 LOST COLOURS!' : this.folky ? `FREE ${this.lv.petals.length} FROZEN VILLAGERS!` : `FIND ${this.lv.petals.length} CHERRY BLOSSOM PETALS!`, this.folky ? '#a8f4ff' : '#ffc4dc'));
  }

  /** This level's goal is freeing villagers, not finding petals. */
  private pieces: Piece[] = [];
  private get hued(): boolean { return this.lv.goal === 'colour'; }
  /** Colour spreads out from wherever you are. */
  private bloom(near: (p: Piece) => boolean, soft = true): void { for (const p of this.pieces) if (!p.on && near(p)) { p.on = true; if (soft) { this.tweens.add({ targets: p.img, alpha: 1, duration: 520 }); for (let i = 0; i < 5; i++) this.burst('dot', Phaser.Math.Between(p.l, p.r), p.y - 6, 2); } else p.img.setAlpha(1); } }
  private get folky(): boolean { return this.lv.goal === 'folk'; }
  /** Puts everything back the way it was when you left. */
  private carryOn(r: Run): void {
    const gone = new Set(r.taken); this.pickups = this.pickups.filter((p) => !gone.has(p.id!) || (p.img.destroy(), false));
    if (this.hued) this.bg.colour(r.petals / this.lv.petals.length);
    this.taken = [...r.taken]; this.starCount = r.stars; this.petals = r.petals; this.clock = r.time; this.met = r.met; this.flag = r.at;
    const f = this.flags[r.at]; if (f) { f.on = true; f.img.setTexture('check-on'); this.spawn = { x: f.x, y: f.y }; this.zone.setPosition(f.x, f.y - 40); this.body.reset(f.x, f.y - 40); this.rig.place(f.x, f.y); this.bloom((p) => p.r < f.x + 400, false); }
    if (this.seal && this.petals >= this.lv.petals.length) this.seal.alpha = 0;
  }
  /** Saves your place. There is nothing worth saving until you reach a checkpoint or finish a bit of the goal. */
  private keepRun(): void {
    if (this.practice) return;
    if (this.movie || this.won || (this.flag < 0 && !this.petals)) return;
    storeRun(this.lv, { hero: this.hero.id, at: this.flag, taken: this.taken, stars: this.starCount, petals: this.petals, time: this.clock, cone: !!this.lv.mini && !this.cone, met: this.met });
  }
  private solids!: Phaser.Physics.Arcade.StaticGroup;
  private buildLevel(): void {
    this.solids = this.physics.add.staticGroup();
    const solid = (x: number, y: number, w: number, h: number, oneWay: boolean) => {
      const r = this.add.rectangle(x + w / 2, y + h / 2, w, h).setVisible(false);
      this.solids.add(r);
      if (oneWay) { const c = (r.body as Phaser.Physics.Arcade.StaticBody).checkCollision; c.down = c.left = c.right = false; }
    };
    // in the Faded World things start grey, with their colours waiting on top
    const dark = this.lv.theme === 'dark', coat = (x: number, y: number, k: string, s: L.Surface) => { if (dark) this.add.image(x, y, greyTex(this, k)).setOrigin(0); const img = this.add.image(x, y, k).setOrigin(0); if (dark) this.pieces.push({ img: img.setAlpha(0), l: s.x * T, r: (s.x + s.w) * T, y: s.y * T, on: false }); };
    this.lv.ground.forEach((g, i) => { const x = g.x * T, y = g.y * T, w = g.w * T; const k = this.lv.id + '-ground' + i; const deep = g.h ? g.h * T : VIEW_H + 120 - y; groundTex(this, k, w, deep, i * 17 + 5, lookOf(this.lv, g), !!g.h, !!g.ice); coat(x - 8, y - 12, k, g); solid(x, y, w, g.h ? g.h * T : Math.max(400, deep), false); });
    this.lv.platforms.forEach((p) => { const look = lookOf(this.lv, p), k = this.lv.id + '-wafer' + p.w + (dark ? look : ''); waferTex(this, k, p.w * T, look); coat(p.x * T - 6, p.y * T - 8, k, p); solid(p.x * T, p.y * T, p.w * T, 24, true); });
    this.sliders = this.lv.movers.map((m, i) => {
      const snowy = this.lv.theme === 'frost' && !m.ice, k = this.lv.id + '-wafer' + m.w + (snowy ? '-snow' : '') + (dark ? lookOf(this.lv, m) : ''), w = m.w * T; waferTex(this, k, w, lookOf(this.lv, m), snowy);
      const at = L.trip(m, i), r = this.add.rectangle(at.x * T, m.y * T + 12, w, 24).setVisible(false); this.physics.add.existing(r);
      const b = r.body as Phaser.Physics.Arcade.Body, up = at.up, lo = at.lo * T + (up ? 12 : 0), hi = at.hi * T + (up ? 12 : 0);
      b.setImmovable(true); if (up) b.setVelocityY(-110); else b.setVelocityX(r.x === lo ? 105 : -105); b.checkCollision.down = b.checkCollision.left = b.checkCollision.right = false;
      return { r, img: this.add.image(r.x, m.y * T - 8, k).setOrigin(0.5, 0).setDepth(2), lo, hi, up };
    });
    for (const d of this.lv.decor) { const i = this.add.image(d.x * T, d.y * T + 3, 'd-' + d.kind).setOrigin(0.5, 1).setDepth(-2).setScale(d.kind === 'lantern' ? 1 / SS : 1); if (dark) { const g = this.add.image(i.x, i.y, greyTex(this, 'd-' + d.kind)).setOrigin(0.5, 1).setDepth(-3).setScale(i.scale); void g; this.pieces.push({ img: i.setAlpha(0), l: i.x - 90, r: i.x + 90, y: d.y * T, on: false }); } }
    if (this.hued) this.seal = this.add.image((this.lv.arena + 0.6) * T, L.ARENA.floor * T + 4, 'darkgate').setOrigin(0.5, 1).setDepth(25); else if (this.folky) this.seal = this.add.image((this.lv.arena + 0.6) * T, L.ARENA.floor * T + 4, 'icegate').setOrigin(0.5, 1).setDepth(25); else if (this.lv.petals.length) { const x = (this.lv.arena - 1) * T; this.add.image(x, L.ARENA.floor * T + 3, 'd-torii').setOrigin(0.5, 1).setScale(1.7).setDepth(-1); this.seal = this.add.image(x, L.ARENA.floor * T, 'seal').setOrigin(0.5, 1).setDepth(25).setBlendMode('ADD'); }
    this.arrow = this.add.image(0, 0, 'chevron').setDepth(28).setTint(0xff8cc8).setScale(0.9 / SS).setVisible(false);
    this.beams = this.lv.beams.map((m, i) => {
      const x = (m.x + m.w / 2) * T, top = m.y1 * T, bottom = m.y0 * T, h = bottom - top;
      const img = this.add.image(x, bottom, 'beam').setOrigin(0.5, 1).setDisplaySize(m.w * T, h).setBlendMode(this.lv.theme === 'frost' ? 'NORMAL' : 'ADD').setDepth(1).setAlpha(0); if (this.lv.theme === 'frost') img.setTint(0xff8fe0, 0xb48cff, 0xff8fe0, 0x8fb4ff);
      const arrows = Array.from({ length: Math.ceil(h / 110) }, () => this.add.image(x, bottom, 'chevron').setScale(0.7 / SS).setBlendMode('ADD').setDepth(2).setAlpha(0));
      return { img, arrows, l: m.x * T, r: (m.x + m.w) * T, top, bottom, pulse: !!m.pulse, boss: !!m.boss, t: i, power: 0, riding: false };
    });
    this.geysers = this.lv.geysers.map((q, i) => { this.add.image(q.x * T, q.y * T - 2, 'vent').setOrigin(0.5, 1).setScale(1 / SS).setDepth(5); return { img: this.add.image(q.x * T, q.y * T - 8, 'geyser').setOrigin(0.5, 1).setScale(1 / SS, 0).setDepth(4), x: q.x * T, y: q.y * T, t: i * 1.1, hot: false }; });
    this.igloos = (this.lv.igloos ?? []).map((q) => ({ img: this.add.image(q.x * T, q.y * T + 4, 'igloo' + q.c).setOrigin(0.48, 1).setScale(1.28 / SS).setDepth(0), x: q.x * T, y: q.y * T, c: q.c, met: false }));
    this.icicles = (this.lv.icicles ?? []).map((q) => ({ img: this.add.image(q.x * T, (q.y - 1.05) * T, 'icicle').setOrigin(0.5, 0).setScale(0.82 / SS).setDepth(1), x: q.x * T, y: (q.y - 1.05) * T, land: L.landing(this.lv, q.x, q.y) * T, t: 0, vy: 0, state: 'hang' as const }));
    if (this.lv.boss === 'frostbite') this.sheet = this.add.image((this.lv.arena + L.ARENA.w / 2) * T, L.ARENA.floor * T - 12, 'icefloor').setOrigin(0.5, 0).setDepth(3).setAlpha(0);
    this.lv.spikes.forEach((s) => { for (let i = 0; i < s.w; i++) this.add.image((s.x + i + 0.5) * T, s.y * T - 4, 'spike').setOrigin(0.5, 1).setScale(1 / SS).setDepth(4); });
    this.jellies = this.lv.jellies.map((j) => this.add.image(j.x * T, j.y * T, 'jelly').setOrigin(0.5, 1).setScale(1 / SS).setDepth(4));
    this.flags = this.lv.checkpoints.map((c) => ({ img: this.add.image(c.x * T, c.y * T, 'check').setOrigin(0.5, 1).setScale(1 / SS).setDepth(3), x: c.x * T, y: c.y * T, on: false }));
    const pick = (p: L.Spot, kind: Prize, who?: number) => { this.pickups.push({ img: this.add.image(p.x * T, p.y * T, who === undefined ? kind : this.hued ? 'drop' + who : 'frozen' + (who % 4)).setScale(1 / SS).setDepth(6), x: p.x * T, y: p.y * T, kind, id: this.pickups.length, who }); };
    L.stars(this.lv).forEach((p) => pick(p, 'star')); this.lv.hearts.forEach((p) => pick(p, 'heart')); this.lv.powerups.forEach((p) => pick(p, p.kind));
    this.lv.petals.forEach((p, i) => pick(p, 'petal', this.folky || this.hued ? i : undefined));
    this.lv.foes.forEach((f) => this.addFoe(f, false));
    if (this.lv.mini && !this.run?.cone) { const m = this.lv.mini; this.addFoe({ kind: 'cone', x: m.x, y: m.y, range: 0 }, false); this.cone = new SnowCone(this, this.foes[this.foes.length - 1], m); }
  }
  /** Bosses can call for help too: those foes are marked mini, and leave when the fight restarts. */
  addFoe(f: L.Foe, mini: boolean): void {
      const i = this.foes.length;
      const x = f.x * T, y = f.y * T, sour = !L.walks(f.kind);
      const ghost = f.kind === 'samurai', wings = sour && !ghost && f.kind !== 'flake' && f.kind !== 'wisp' ? [-1, 1].map((d) => this.add.image(x, y, 'wing').setOrigin(0.95, 0.8).setScale(-d / SS, 1 / SS).setDepth(9)) : [];
      const img = this.add.image(x, y, f.kind === 'gummy' ? 'gummy-' + ['red', 'green', 'orange'][i % 3] : f.kind === 'cone' ? 'snowcone' : f.kind).setOrigin(0.5, sour ? 0.5 : 1).setScale(1 / SS).setDepth(10);
      this.foes.push({ img, wings, kind: f.kind, x, y, x0: x, range: f.range * T, dir: 1, hp: ghost ? 3 : 2, t: i, stun: 0, push: 0, mini, act: 1 + (i % 3) * 0.4 });
  }

  private buildHud(): void {
    const top = <O extends Phaser.GameObjects.Image | Phaser.GameObjects.Text | Phaser.GameObjects.Graphics>(o: O, d = 101): O => { o.setScrollFactor(0).setDepth(d); return o; };
    const text = (x: number, y: number, s: string, size: number) => top(this.add.text(x, y, s, { fontFamily: FONT, fontSize: `${size}px`, color: '#fff', stroke: '#2a0a4e', strokeThickness: 5 }));
    this.hud = top(this.add.graphics(), 100);
    for (let i = 0; i < Math.max(this.lv.lives, this.lv.bossLives) + this.hero.extra; i++) this.hearts.push(top(this.add.image(50 + i * 48, 44, 'heart')).setScale(1 / SS));
    this.popText = text(28, 98, 'POP', 15);
    this.comboText = text(28, 134, '', 34).setColor('#ffe04d').setVisible(false);
    this.starIcon = top(this.add.image(1130, 44, 'star')).setScale(0.6); this.starText = text(1156, 29, '0', 27);
    for (let i = 0; i < this.lv.petals.length; i++) this.petalIcons.push(top(this.add.image(0, 0, this.hued ? 'drop' + i : this.folky ? 'folk' + (i % 4) : 'petalbit0')).setScale((this.hued ? 0.5 : this.folky ? 0.42 : 1) / SS).setAngle(this.folky || this.hued ? 0 : -20));
    this.bossText = text(640, 640, '', 20).setOrigin(0.5).setVisible(false);
    if (this.sys.game.device.input.touch) { this.pauseBtn = top(this.add.graphics(), 112); this.pauseBtn.fillStyle(0x1f0b45, 0.8).fillCircle(0, 0, 33).lineStyle(4, 0xffb0dc).strokeCircle(0, 0, 33).fillStyle(0xffffff).fillRoundedRect(-13, -15, 9, 30, 3).fillRoundedRect(4, -15, 9, 30, 3); this.input.on('pointerdown', (p: Phaser.Input.Pointer) => { if (this.onPause(p)) this.setPaused(true); }); }
    if (this.sys.game.device.input.touch) for (const k of Object.keys(BUTTONS) as (keyof Pads)[]) {
      const label = BUTTONS[k][2], { x, y } = spot(k);
      this.touchUi[k] = top(this.add.image(x, y, 'pad'), 110).setScale(1 / SS).setTint(k === 'pow' ? 0x7df3ff : 0xffb0dc).setAlpha(0.9);
      this.touchText[k] = top(this.add.text(x, y, label, { fontFamily: FONT, fontSize: label.length > 1 ? '26px' : '46px', color: '#fff', stroke: '#2a0a4e', strokeThickness: 5 }), 111).setOrigin(0.5);
    }
  }
  /** Shows a bit more of what is coming. It drifts there slowly, so quick turns never jerk the picture. */
  private lookAhead(dt: number): void { if (!dt) return; const v = this.body.velocity.x, to = this.dead > 0 || Math.abs(v) < 60 ? this.ahead * 0.98 : Phaser.Math.Clamp(v / 400, -1, 1) * 130; this.ahead += (to - this.ahead) * (1 - Math.exp(-dt * 1.7)); this.cameras.main.followOffset.x = -this.ahead; }
  /** The camera shows the whole height of the level, and exactly the arena during the boss fight. */
  private setBounds(): void {
    const cam = this.cameras.main;
    if (this.intro) return; // the entrance moves the camera itself
    if (this.boss) cam.setBounds(this.lv.arena * T - (view.w - VIEW_W) / 2, -view.top, view.w, view.h);
    else cam.setBounds(0, this.lv.top * T - view.top, this.lv.len * T, view.h - this.lv.top * T);
  }
  /** Puts everything on the screen's edges in the right place for its shape. */
  private layout(): void {
    const l = view.left, r = view.w - view.right;
    this.bg.fit(); this.setBounds();
    this.hearts.forEach((h, i) => h.setPosition(l + 50 + i * 48, 44));
    this.popText.setPosition(l + 28, 98); this.comboText.setPosition(l + 28, 134); this.starIcon.setPosition(r - 150, 44); this.starText.setPosition(r - 124, 29);
    this.petalIcons.forEach((p, i) => p.setPosition(r - 154 + i * 29, 102));
    this.bossText.setPosition(view.w / 2, view.h - 80);
    this.menu?.place(); this.pauseBtn?.setPosition(r - 226, 47);
    for (const k of Object.keys(this.touchUi) as (keyof Pads)[]) { const p = spot(k); this.touchUi[k]!.setPosition(p.x, p.y); this.touchText[k]!.setPosition(p.x, p.y); }
  }
  /** Is this finger on the pause button? The button is a bit bigger than it looks. */
  private onPause(p: Phaser.Input.Pointer): boolean { return !!this.pauseBtn?.visible && Math.abs(p.x - this.pauseBtn.x) < 50 && Math.abs(p.y - this.pauseBtn.y) < 50; }
  private setPaused(p: boolean): void {
    if (this.won || this.intro || this.movie || p === this.paused) return;
    this.paused = p; this.menu?.close(); this.menu = null; this.time.paused = p; p ? this.tweens.pauseAll() : this.tweens.resumeAll();
    if (!p) { this.physics.world.resume(); this.freshKeys(); return; }
    this.physics.world.pause(); this.keepRun(); audio.sfx.star();
    const n = this.lv.petals.length, about = `Stars ${this.starCount}/${L.stars(this.lv).length}` + (n ? `   ${this.hued ? 'Colours' : this.folky ? 'Villagers' : 'Petals'} ${this.petals}/${n}` : '') + (this.sys.game.device.input.touch ? '' : '\nArrow keys to choose, Space to pick');
    this.menu = new Menu(this, 'PAUSED', about, [
      { text: 'Keep Playing', go: () => this.setPaused(false) },
      { text: 'Change Hero', go: () => this.leaveFor('select', { level: this.lv.id, swap: !this.practice, practice: this.practice }) },
      { text: this.practice ? 'Restart Fight' : 'Restart Level', go: () => { if (!this.practice) storeRun(this.lv, null); this.leaveFor('game', { hero: this.hero.id, level: this.lv.id, met: this.met, woke: this.woke, practice: this.practice }); } },
      { text: 'Settings', go: () => { this.menu?.close(); this.menu = openSettings(this, () => { this.paused = false; this.setPaused(true); }); } },
      { text: 'Back to Levels', go: () => this.leaveFor('levels', { pick: L.LEVELS.indexOf(this.lv) }) },
    ], () => this.setPaused(false));
  }
  private leaveFor(scene: string, data: object): void { this.time.paused = false; this.scene.start(scene, data); }
  banner(s: string, color: string): void {
    if (this.note?.active) { this.tweens.killTweensOf(this.note); this.note.destroy(); } // one message at a time
    const t = this.note = this.add.text(view.w / 2, view.top * 0.6 + 190, s, { fontFamily: FONT, fontSize: '42px', color, stroke: '#2a0a4e', strokeThickness: 9 }).setOrigin(0.5).setScrollFactor(0).setDepth(120).setScale(0.6).setAlpha(0);
    this.tweens.add({ targets: t, scale: 1, alpha: 1, duration: 260, ease: 'Back.out', hold: 1400, yoyo: true, onComplete: () => t.destroy() });
  }
  burst(kind: 'dot' | 'crumb' | 'ice' | 'gold', x: number, y: number, n: number): void { this.emitters[kind].explode(n, x, y); }
  /** A heart bursts out of the boss and bounces towards Jett. */
  dropHeart(x = this.boss!.x, y = Math.min(this.boss!.y, L.ARENA.floor * T) - 170): void {
    this.pickups.push({ img: this.add.image(x, y, 'heart').setScale(1 / SS).setDepth(26), x, y, kind: 'heart', bonus: true, fly: { vx: (Math.sign(this.hx - x) || 1) * Phaser.Math.Between(150, 260), vy: -520, t: 0 } });
    this.burst('dot', x, y, 24); sfx.check();
  }
  /** Does this box overlap Jett? */
  touches(x: number, y: number, w: number, h: number): boolean {
    const z = this.zone;
    return z.x + 14 > x && z.x - 14 < x + w && z.y + 36 > y && z.y - 34 < y + h;
  }

  private read(): Pads {
    const k = this.keys, d = (...n: string[]) => n.some((i) => k[i].isDown);
    const p: Pads = { left: d('A', 'LEFT'), right: d('D', 'RIGHT'), jump: d('SPACE', 'W', 'UP'), hit: d('J', 'X'), pow: d('K', 'C') };
    for (const t of this.input.manager.pointers) if (t.isDown && t.wasTouch && !this.onPause(t)) {
      if (t.x < view.w / 2) p[t.x < view.left + 180 ? 'left' : 'right'] = true;
      else p[(['jump', 'hit', 'pow'] as const).reduce((a, b) => { const m = spot(a), n = spot(b); return Math.hypot(t.x - m.x, t.y - m.y) < Math.hypot(t.x - n.x, t.y - n.y) ? a : b; })] = true;
    }
    return p;
  }

  update(time: number, ms: number): void {
    const real = Math.min(ms / 1000, 0.033), now = this.read(), old = this.prev, stopped = this.stopT > 0 && !this.paused && !this.intro;
    if (!stopped) this.prev = now;
    this.bg.update(this.cameras.main.scrollX, time / 1000, this.cameras.main.scrollY);
    if (this.paused) return;
    if (this.intro) { this.playIntro(ms, real); return; }
    if (!this.won) nowPlaying();
    if (stopped) { this.stopT -= real; if (this.stopT <= 0) this.physics.world.resume(); this.draw(0); return; }
    if (this.slowT > 0) { this.slowT -= real; if (this.slowT <= 0) this.speed(1); }
    const dt = this.slowT > 0 ? real * SLOW : real; this.combo.update(dt);
    if (!this.won) this.clock += dt;
    for (const s of this.sliders) { const b = s.r.body as Phaser.Physics.Arcade.Body; if (s.up) { if (s.r.y > s.hi) b.setVelocityY(-110); else if (s.r.y < s.lo) b.setVelocityY(110); s.img.y = s.r.y - 20; } else { if (s.r.x > s.hi) b.setVelocityX(-105); else if (s.r.x < s.lo) b.setVelocityX(105); s.img.x = s.r.x; } }
    if (this.dead > 0) { this.dead -= dt; if (this.dead <= 0) this.respawn(true); this.draw(dt); return; }
    this.moveHero(dt, now, old);
    this.runBeams(dt);
    this.updateFoes(dt);
    this.updateThings(dt, time);
    this.updateIcicles(dt);
    if (!this.boss && !this.won && this.hx > (this.lv.arena + 4) * T) { this.startBoss(); if (this.intro) return; }
    this.boss?.update(dt);
    this.fight();
    this.updateBalls(dt); this.updateDisc(dt); this.superT -= dt;
    this.friend(dt, time);
    this.draw(dt);
  }
  /** 1 is normal speed. */
  private speed(k: number): void { this.time.timeScale = this.tweens.timeScale = k; this.physics.world.timeScale = 1 / k; }
  /** Something was hit: a tiny freeze makes it feel solid, and the combo goes up. */
  private smack(big: boolean): void {
    this.stopT = Math.max(this.stopT, big || this.big ? 0.1 : 0.04); this.physics.world.pause();
    const n = this.combo.hit(), yay = cheer(n); if (n < COMBO.show) return;
    this.comboText.setText(`${n} HITS!${yay ? '  ' + yay : ''}`).setScale(1.35); this.tweens.killTweensOf(this.comboText); this.tweens.add({ targets: this.comboText, scale: 1, duration: 180, ease: 'Back.out' }); if (yay) sfx.star();
  }
  /** Glint, and the glimpses of somebody else. */
  private friend(dt: number, time: number): void {
    const z = this.zone, near = (x: number, y: number, r: number) => Math.hypot(x - z.x, y - z.y) < r, boss = this.boss?.alive ? this.boss : null;
    const danger = this.foes.some((f) => near(f.img.x, f.img.y, 200)) || this.geysers.some((q) => near(q.x, q.y - 60, 150)) || (!!boss && near(boss.x, boss.y - 80, 250)) || this.icicles.some((q) => q.state !== 'hang' && near(q.x, q.y, 260));
    let secret: Pickup | null = null, best = 460; if (!boss) for (const p of this.pickups) if (p.kind !== 'star' && !(p.kind === 'heart' && this.lives >= this.maxHearts)) { const d = Math.hypot(p.x - z.x, p.y - z.y); if (d < best) { best = d; secret = p; } }
    const stuck = boss?.state === 'stun'; if (stuck && !this.wasStuck) this.glint.say('stuck', { mood: 'cheer' }); this.wasStuck = stuck;
    this.glint.update(dt, { x: z.x, y: z.y, face: this.face, moving: Math.abs(this.body.velocity.x) > 20 || this.attackT >= 0, hidden: this.dead > 0 || !!this.boss?.lonely, danger, secret, boss: !!boss });
    if (!boss) { const i = this.clues.update(dt, time / 1000, z.x, z.y); if (i >= 0) { sfx.clue(); this.glint.say('clue', { now: true, once: 'clue' + i, mood: 'scared' }); const n = addClue(this.lv.id, i); if (n) this.banner(n < 3 ? `YOU SPOTTED CLUE ${n} OF 3!` : 'ALL 3 CLUES! SECRET PICTURE UNLOCKED!', n < 3 ? '#c3d2ff' : '#ffe04d'); if (n === 3) sfx.win(); } }
    this.pals.update(dt, time / 1000, z.x, z.y);
  }
  private bossX(): number { return (this.lv.arena + L.ARENA.w / 2) * T; }
  /** Everything stops while the boss makes his entrance: nothing can hurt you, and the clock waits. */
  private startIntro(): void {
    this.met = true; this.stopT = 0; this.combo.end(); this.note?.destroy(); this.note = null; this.glint.hush(); this.physics.world.pause(); this.body.setVelocity(0, 0); this.darts.forEach((d) => d.img.destroy()); this.darts = []; this.balls.forEach((b) => b.img.destroy()); this.balls = []; this.dropDisc(); this.attackT = -1; this.dashT = 0; this.reticle.setVisible(false);
    this.hidden = this.children.list.filter((o) => { const q = o as Phaser.GameObjects.Image; return q.scrollFactorX === 0 && q.depth >= 100 && q.visible; }) as unknown as { setVisible(v: boolean): unknown }[]; this.hidden.forEach((o) => o.setVisible(false));
    this.intro = new Entrance(this.lv.boss, { cam: this.cameras.main, boss: this.boss!, heroX: this.hx, floor: L.ARENA.floor * T, middle: this.bossX(), crumbs: (x, y, n) => this.burst('crumb', x, y, n) }, this.hero.id);
  }
  private playIntro(ms: number, dt: number): void {
    const z = this.zone, floor = L.ARENA.floor * T - 39; z.y = Math.min(floor, z.y + 900 * dt); this.face = 1; this.boss!.update(this.intro!.t > 2.9 ? dt : 0);
    this.rig.c.setAlpha(1); this.rig.update(dt, z.x, z.y + 39, { vx: 0, vy: 0, grounded: z.y >= floor, face: 1, attack: -1, flat: false, dash: false });
    this.glint.update(dt, { x: z.x, y: z.y, face: 1, moving: true, hidden: false, danger: this.intro!.t > 1, secret: null, boss: true }); this.glint.hush();
    this.intro!.update(ms); if (!this.intro!.done) return;
    this.intro!.finish(); this.intro = null; remember(this.lv.boss, this.hero.id); if (this.movie) { this.scene.start('movies'); return; }
    this.hidden.forEach((o) => o.setVisible(true)); this.hidden = []; this.layout(); this.body.reset(z.x, floor); this.physics.world.resume(); this.freshKeys();
    this.cameras.main.startFollow(this.zone, true, 0.1, 0.1); this.invuln = 1; audio.music(this.lv.boss); this.glint.say('boss', { now: true, mood: 'cheer' });
  }
  /** Forgets any keys held down while a movie was playing. */
  private freshKeys(): void { this.input.keyboard!.resetKeys(); this.prev = { left: false, right: false, jump: true, hit: true, pow: true }; }
  /** Pauses the level, plays a film over the top, then carries on. */
  private film(id: string, then: () => void): void { this.scene.pause(); this.scene.launch('film', { ids: THEN[id] ? [id, THEN[id]] : [id], hero: this.hero.id, done: () => { this.scene.resume(); this.freshKeys(); then(); } }); }

  /** The boss can freeze the whole arena floor. */
  freeze(on: boolean): void { this.frozenFloor = on; }
  /** Throws something that hurts. Snowballs fall in an arc, and ice waves roll along the ground. */
  fling(kind: 'snowball' | 'icewave', x: number, y: number, vx: number, vy: number, g: number): void { const wave = kind === 'icewave'; this.darts.push({ img: this.add.image(x, y, kind).setOrigin(0.5, wave ? 1 : 0.5).setScale((wave ? 0.9 : 1) / SS).setDepth(17), vx, vy, life: wave ? 2.4 : 3, g, wave }); }
  /** How well your feet grip right now. Hot cocoa keeps you steady. */
  private grip(grounded: boolean): number {
    if (!grounded || this.cocoa > 0) return 1;
    const x = this.hx / T, y = this.hy / T, slick = (this.frozenFloor && Math.abs(y - L.ARENA.floor) < 0.3) || L.onIce(this.lv, x, y);
    if (!slick) return 1;
    if (!this.slid && !this.frozenFloor) { this.slid = true; this.banner('SLIPPERY ICE! HOLD ON!', '#a8f4ff'); this.glint.say('ice', { now: true, mood: 'cheer' }); }
    if (Math.abs(this.body.velocity.x) > 120 && Math.random() < 0.35) this.burst('gold', this.hx, this.hy - 2, 1);
    return MOVE.iceGrip;
  }
  /** Icicles shake when you walk underneath, then drop. They grow back in the end. */
  private updateIcicles(dt: number): void {
    const z = this.zone;
    for (const q of this.icicles) {
      q.t += dt; const i = q.img;
      if (q.state === 'hang') { if (Math.abs(z.x - q.x) < 74 && z.y > q.y && z.y - q.y < 430 && this.dead <= 0 && !this.won) { q.state = 'shake'; q.t = 0; sfx.warn(); this.glint.say('icicle', { once: 'icicle0', now: true, mood: 'scared' }); } }
      else if (q.state === 'shake') { i.x = q.x + Math.sin(q.t * 70) * 3.5; if (q.t > 0.5) { q.state = 'fall'; q.vy = 60; i.x = q.x; } }
      else if (q.state === 'fall') { q.vy = Math.min(980, q.vy + 1700 * dt); i.y += q.vy * dt; if (this.touches(q.x - 9, i.y + 4, 18, 44)) this.hurt(q.x); if (i.y + 48 >= q.land) { this.shatter(q.x, q.land); q.state = 'grow'; q.t = 0; i.setPosition(q.x, q.y).setScale(0); } }
      else { const k = Phaser.Math.Clamp((q.t - 2.4) / 1.2, 0, 1); i.setScale((0.82 * k) / SS); if (k >= 1) q.state = 'hang'; }
    }
    if (this.sheet) this.sheet.alpha += ((this.frozenFloor ? 1 : 0) - this.sheet.alpha) * Math.min(1, dt * 7);
  }
  private shatter(x: number, y: number): void { sfx.ice(); this.burst('ice', x, y - 8, 9); }

  private moveHero(dt: number, now: Pads, old: Pads): void {
    const b = this.body, grounded = b.blocked.down || b.touching.down;
    this.invuln -= dt; this.knock -= dt;
    if (this.flatT > 0) { this.flatT -= dt; if (this.flatT <= 0) this.burst('dot', this.hx, this.zone.y, 14); }
    const dir = this.won ? 0 : Number(now.right) - Number(now.left), flat = this.flatT > 0;
    if (this.dashT > 0) {
      this.dashT -= dt; b.setVelocity(this.face * HERO.dashSpeed, 0); this.burst('dot', this.hx - this.face * 20, this.zone.y, 5);
      if (this.dashT <= 0) { this.flatT = HERO.flatTime; b.setVelocityX(this.face * MOVE.flatSpeed); }
    } else {
      if (this.knock <= 0) { if (dir) this.face = dir; b.setVelocityX(stepVx(b.velocity.x, dir, flat ? MOVE.flatSpeed : this.hero.speed, grounded, dt, this.grip(grounded))); }
      const j = this.jumper.update(dt, grounded, !this.won && now.jump && !old.jump, !flat);
      if (j === 'jump') { b.setVelocityY(-this.hero.jump); sfx.jump(); this.burst('dot', this.hx, this.zone.y + 38, 5); }
      if (j === 'double') { b.setVelocityY(-this.hero.doubleJump); sfx.double(); this.burst('dot', this.hx, this.zone.y + 38, 16); }
      if (!now.jump && old.jump && b.velocity.y < -200) b.setVelocityY(b.velocity.y * MOVE.jumpCut);
      if (now.pow && !old.pow && this.fizz >= HERO.fizzMax && !flat && !this.won) { this.big = true; this.special(); this.big = false; }
    }
    if (this.attackT >= 0) { this.attackT += dt / this.hero.cooldown; if (this.attackT >= 1) this.attackT = -1; }
    else if (now.hit && !old.hit && this.dashT <= 0 && !this.won && !this.disc) {
      this.attackT = 0; this.struck.clear();
      if (this.hero.wand) { this.hero.wand.freeze ? sfx.ice() : sfx.zap(); this.shoot(0); } else if (this.hero.disc) this.throwDisc(); else this.swoosh();
    }
    const z = this.zone, lo = this.boss ? this.lv.arena * T + 24 : 24, shut = this.petals < this.lv.petals.length, hi = this.boss ? (this.lv.arena + L.ARENA.w) * T - 24 : shut ? (this.lv.arena - 2) * T : this.lv.len * T - 24;
    if (shut && z.x > hi - 30) this.gateShut();
    // the Snow Cone's wall of ice
    const wall = this.cone && this.lv.mini!.r * T - 30; if (wall && z.x > wall && z.x < wall + 90) { b.x = wall - b.halfWidth; z.x = wall; b.velocity.x = Math.min(0, b.velocity.x); }
    if (this.wind && !this.won) z.x += this.wind * dt;
    if (z.x < lo || z.x > hi) { const c = Phaser.Math.Clamp(z.x, lo, hi), vy = b.velocity.y; b.x = c - b.halfWidth; z.x = c; b.velocity.set(0, vy); }
    if (z.y > VIEW_H + 140) { this.lives--; sfx.hurt(); if (this.lives <= 0) this.die(); else this.respawn(false); }
  }

  /** The gate only opens for all the petals, so point the way back to the nearest one. */
  private gateShut(): void {
    this.lost = 1;
    if (this.clock < this.told) return;
    const n = this.lv.petals.length - this.petals; this.told = this.clock + 5; sfx.warn();
    if (this.hued) { this.banner(n === 1 ? 'ONE COLOUR IS STILL MISSING! FOLLOW THE ARROW' : `${n} COLOURS ARE STILL MISSING! FOLLOW THE ARROW`, '#d8c8ff'); this.glint.say('dull', { now: true, mood: 'look' }); }
    else if (this.folky) { this.banner(`THE GATE IS FROZEN! ${n} VILLAGER${n === 1 ? '' : 'S'} LEFT TO FREE`, '#a8f4ff'); this.glint.say('gate', { now: true, mood: 'look' }); } else this.banner(n === 1 ? '1 PETAL LEFT! FOLLOW THE ARROW' : n + ' PETALS LEFT! FOLLOW THE ARROW', '#ffc4dc');
  }
  /** The ice cracks open, and out hops somebody very grateful. */
  private setFree(p: Pickup): void {
    this.shatter(p.x, p.y + 20); this.burst('ice', p.x, p.y, 16); this.charge(25);
    const f = this.add.image(p.x, p.y + 44, 'folk' + (p.who! % 4)).setOrigin(0.5, 1).setScale(1 / SS).setDepth(6); this.tweens.add({ targets: f, y: f.y - 20, duration: 200, yoyo: true, repeat: -1, repeatDelay: 260, ease: 'Quad.out' });
  }
  private swoosh(): void {
    sfx.swing();
    const s = this.add.image(this.hx + this.face * 34, this.zone.y - 6, 'slash').setBlendMode('ADD').setDepth(26).setTint(this.hero.color).setScale(this.face * 0.8, 0.8);
    this.tweens.add({ targets: s, alpha: 0, x: s.x + this.face * 26, duration: 210, onComplete: () => s.destroy() });
  }
  /** Everything aim assist could lock on to. */
  private targets(): Target[] {
    const cam = this.cameras.main.scrollX;
    const t: Target[] = this.foes.filter((f) => f.img.x > cam - 20 && f.img.x < cam + view.w + 20 && Math.abs(f.img.y - this.zone.y) < 520).map((f) => ({ x: f.img.x, y: f.img.y - (f.kind === 'cone' ? 96 : L.walks(f.kind) ? 30 : 0), foe: f }));
    if (this.boss?.alive && this.boss.state !== 'drop' && !this.boss.lonely) t.push({ x: this.boss.x, y: this.boss.y - 105, foe: null });
    return t;
  }
  /** Fires one ball. Aim assist points it at the best target; a spread fans several out. */
  private shoot(spread: number): void {
    const w = this.hero.wand!, from = { x: this.hx + this.face * 40, y: this.zone.y - 10 }, t = pickTarget({ x: this.hx, y: this.zone.y - 10 }, this.face, this.targets());
    let a = t ? Math.atan2(t.y - from.y, t.x - from.x) : this.face > 0 ? 0 : Math.PI;
    a = t && (t.x - from.x) * this.face < 20 ? (this.face > 0 ? 0 : Math.PI) : a;
    const img = this.add.image(from.x, from.y, w.ball).setScale(1 / SS).setDepth(27).setBlendMode('NORMAL');
    this.balls.push({ img, vx: Math.cos(a + spread) * w.speed, vy: Math.sin(a + spread) * w.speed, life: 1.15, target: t ? t.foe ?? 'boss' : null });
    this.burst('dot', from.x, from.y, 4);
  }
  private throwDisc(): void {
    const w = this.hero.disc!, from = { x: this.hx + this.face * 30, y: this.zone.y - 8 }, t = pickTarget({ x: this.hx, y: from.y }, this.face, this.targets(), w.range); sfx.swing(); this.rig.holding(false);
    this.disc = { img: this.add.image(from.x, from.y, 'lemon').setScale(1 / SS).setDepth(27), fly: throwAt(from, this.face, t, w), back: false, target: t ? t.foe ?? 'boss' : null, turn: -1 };
  }
  private dropDisc(): void { this.disc?.img.destroy(); this.disc = null; this.rig.holding(true); }
  /** Out, round and home again, hitting everything on the way there and everything on the way back. */
  private updateDisc(dt: number): void {
    const d = this.disc, w = this.hero.disc; if (!d || !w) return;
    if (this.dead > 0) { this.dropDisc(); return; }
    const i = d.img; i.rotation += (Math.sign(d.fly.vx) || 1) * 22 * dt; if (Math.random() < 0.5) this.burst('dot', i.x, i.y, 1);
    if (!d.back) {
      const t = d.turn < 0 && d.target ? this.targets().find((o) => (o.foe ?? 'boss') === d.target) ?? null : null, on = flyOut(d.fly, t, w, dt); i.setPosition(d.fly.x, d.fly.y);
      // after a hit it flies a tiny bit further, so it can hit again on the way back
      if (d.turn >= 0) d.turn -= dt; else if (this.struck.size) d.turn = 0.06;
      if (!on || (d.turn < 0 && this.struck.size) || L.insideGround(this.lv, i.x / T, (i.y - 4) / T)) { d.back = true; this.struck.clear(); }
    } else {
      const dx = this.hx - i.x, dy = this.zone.y - 8 - i.y, far = Math.hypot(dx, dy), go = w.home * dt; if (far < go + 26) { this.dropDisc(); return; }
      d.fly.vx = dx; i.x += (dx / far) * go; i.y += (dy / far) * go;
    }
    this.strike(new Phaser.Geom.Rectangle(i.x - 26, i.y - 26, 52, 52), this.hero.damage, 9);
  }
  /** Hurts the boss, and hurts them more if they are weak to this hero. */
  private hitBoss(n: number): void {
    const b = this.boss!; if (weakness(this.lv.boss, this.hero.id) && this.superT <= 0 && b.state !== 'drop') {
      this.superT = 0.45; this.burst('gold', b.x, b.y - 120, 10);
      const t = this.add.text(b.x + Phaser.Math.Between(-50, 50), b.y - 215, 'SUPER!', { fontFamily: FONT, fontSize: '34px', color: '#ffe04d', stroke: '#5a1a6e', strokeThickness: 8 }).setOrigin(0.5).setDepth(60).setScale(0.5);
      this.tweens.add({ targets: t, scale: 1, duration: 160, ease: 'Back.out' }); this.tweens.add({ targets: t, y: t.y - 50, alpha: 0, delay: 260, duration: 380, onComplete: () => t.destroy() });
    }
    const was = b.hp; b.hurt(power(this.lv.boss, this.hero.id, n * this.boost.might)); if (b.hp < was) this.smack(!b.alive);
  }
  /** Fills the fizz bar. */
  private charge(n: number): void { this.fizz = Math.min(HERO.fizzMax, this.fizz + n * this.boost.fizz); }
  private updateBalls(dt: number): void {
    const w = this.hero.wand;
    if (!w && !this.hero.disc) return;
    const all = this.targets(), aim = this.won || this.dead > 0 ? null : pickTarget({ x: this.hx, y: this.zone.y - 10 }, this.face, all, this.hero.disc?.range);
    this.reticle.setVisible(!!aim);
    if (aim) { this.reticle.setPosition(aim.x, aim.y).setScale((aim.foe ? 1 : 1.7) / SS); this.reticle.rotation += dt * 2; }
    if (!w) return;
    this.balls = this.balls.filter((b) => {
      let t = b.target ? all.find((o) => (o.foe ?? 'boss') === b.target) : undefined;
      // lost its target, or never had one: look for another on the way
      if (!t) { t = pickTarget(b.img, Math.sign(b.vx) || 1, all) ?? undefined; b.target = t ? t.foe ?? 'boss' : null; }
      if (t) { const v = steer(b.vx, b.vy, { x: t.x - b.img.x, y: t.y - b.img.y }, w.turn, dt); b.vx = v.vx; b.vy = v.vy; }
      b.img.x += b.vx * dt; b.img.y += b.vy * dt; b.img.rotation += 9 * dt; b.life -= dt;
      if (Math.random() < 0.5) this.burst('dot', b.img.x, b.img.y, 1);
      const r = new Phaser.Geom.Rectangle(b.img.x - 13, b.img.y - 13, 26, 26), hit = Phaser.Geom.Intersects.RectangleToRectangle;
      let gone = b.life <= 0 || L.insideGround(this.lv, b.img.x / T, (b.img.y - 4) / T);
      let landed = false;
      const foe = gone ? undefined : this.foes.find((f) => hit(r, this.foeRect(f)));
      if (foe) { gone = true; foe.stun = Math.max(foe.stun, w.freeze); landed = this.hitFoe(foe, this.hero.damage); }
      else if (!gone && this.boss?.alive && hit(r, this.boss.rect())) { gone = landed = true; this.hitBoss(this.hero.damage); if (w.freeze) this.boss.chill = 1.2; }
      if (gone) { if (landed) this.charge(9 * comboFizz(this.combo.n)); this.burst('dot', b.img.x, b.img.y, 10); b.img.destroy(); }
      return !gone;
    });
  }
  /** Each hero's big move. Everyone goes flat afterwards. */
  private special(): void {
    const cam = this.cameras.main, y = this.zone.y;
    this.fizz = 0; this.attackT = -1; this.struck.clear(); sfx.pop(); this.burst('dot', this.hx, y, 40);
    if (this.hero.id === 'jett') { this.dashT = HERO.dashTime; cam.shake(160, 0.006); return; }
    this.flatT = HERO.flatTime; this.attackT = 0; this.invuln = Math.max(this.invuln, 0.5);
    if (this.hero.id === 'luna') { for (let i = 0; i < 7; i++) this.shoot((i - 3) * 0.42); return; }
    if (this.hero.id === 'ziggy') { this.lightning(); return; }
    const cocoa = this.hero.id === 'coco'; if (cocoa) { this.shield = true; sfx.power(); }
    const ice = this.hero.id === 'pip', range = ice ? VIEW_W : 290;
    const ring = this.add.image(this.hx, y, 'ring').setTint(this.hero.color).setBlendMode('ADD').setDepth(29).setScale(0.1);
    this.tweens.add({ targets: ring, scale: ice ? 6 : 2, alpha: 0, duration: ice ? 650 : 380, onComplete: () => ring.destroy() });
    cam.shake(260, ice ? 0.005 : 0.014); if (!ice) sfx.slam();
    for (const t of this.targets()) if (Math.hypot(t.x - this.hx, t.y - y) < range) {
      if (t.foe) { if (ice) t.foe.stun = 3; this.hitFoe(t.foe, ice ? 1 : cocoa ? 2 : HERO.dashDamage); }
      else { this.hitBoss(ice ? 3 : cocoa ? 2 : 5); if (ice) this.boss!.chill = 4; }
    }
  }

  /** A bolt of sour lightning jumps from Ziggy to everybody on screen. */
  private lightning(): void {
    const g = this.add.graphics().setDepth(40).setBlendMode('ADD'), y = this.zone.y - 20; sfx.bolt(); this.cameras.main.shake(200, 0.007);
    for (const t of this.targets().filter((o) => Math.hypot(o.x - this.hx, o.y - y) < 640)) {
      const pts = Array.from({ length: 9 }, (_, i) => new Phaser.Math.Vector2(Phaser.Math.Linear(this.hx, t.x, i / 8) + (i % 8 ? Phaser.Math.Between(-16, 16) : 0), Phaser.Math.Linear(y, t.y, i / 8) + (i % 8 ? Phaser.Math.Between(-26, 26) : 0)));
      for (const [w, c, a] of [[16, 0x9cff2a, 0.3], [7, 0xe8ff5a, 0.8], [3, 0xffffff, 1]]) g.lineStyle(w, c, a).strokePoints(pts);
      this.burst('gold', t.x, t.y, 12); if (t.foe) { t.foe.stun = Math.max(t.foe.stun, 1); this.hitFoe(t.foe, 2); } else this.hitBoss(4);
    }
    this.tweens.add({ targets: g, alpha: 0, duration: 420, onComplete: () => g.destroy() });
  }

  /** Igloo roofs are bouncy. The first time you pass one, somebody pops out to help. */
  private visitIgloos(): void {
    const z = this.zone;
    for (const q of this.igloos) {
      const dx = Math.abs(z.x - q.x), feet = z.y + 39;
      if (dx < 84 && feet > q.y - 154 && feet < q.y - 92 && this.body.velocity.y > 60) { this.body.setVelocityY(-1180); this.jumper.refresh(); sfx.boing(); this.burst('dot', z.x, feet, 12); q.img.setScale(1.44 / SS, 0.92 / SS); this.tweens.add({ targets: q.img, scaleX: 1.28 / SS, scaleY: 1.28 / SS, duration: 650, ease: 'Elastic.out' }); }
      if (q.met || dx > 105 || Math.abs(feet - q.y) > 130 || this.dead > 0) continue;
      q.met = true; const mend = q.c === 0 && this.lives < this.maxHearts, x = q.x + 44, y = q.y + 2;
      if (mend) this.lives++; this.charge(30); sfx.check(); this.glint.say('igloo', { mood: 'cheer' });
      const f = this.add.image(x, y, 'folk' + q.c).setOrigin(0.5, 1).setScale(0).setDepth(7), gift = this.add.image(x, y - 80, mend ? 'heart' : 'star').setScale(0.9 / SS).setDepth(8);
      this.tweens.add({ targets: f, scale: 1 / SS, x: x + 54, duration: 420, ease: 'Back.out' }); this.tweens.add({ targets: f, y: y - 16, duration: 190, delay: 450, yoyo: true, repeat: -1, repeatDelay: 500, ease: 'Quad.out' });
      this.tweens.add({ targets: gift, y: y - 150, alpha: 0, duration: 1000, ease: 'Quad.out', onComplete: () => gift.destroy() }); this.burst('dot', x, y - 40, 16);
    }
  }

  /** Fizz Beams: float upwards while you're inside, and get your double jump back. */
  private runBeams(dt: number): void {
    const z = this.zone, b = this.body, was = this.inBeam;
    this.inBeam = false;
    for (const q of this.beams) {
      q.t += dt;
      const inside = z.x >= q.l - 8 && z.x <= q.r + 8 && z.y + 38 >= q.top && z.y - 20 <= q.bottom;
      q.riding &&= inside && this.dead <= 0;
      const c = q.t % PULSE.every, on = q.boss ? this.bossBeams : !q.pulse || pulseOn(q.t, q.riding), h = q.bottom - q.top;
      q.power = Phaser.Math.Clamp(q.power + (on ? dt * 5 : -dt * 5), 0, 1);
      // a pulsing beam flickers just before it switches off
      const flicker = q.pulse && !q.riding && c > PULSE.flicker && c < PULSE.off ? 0.45 + Math.sin(q.t * 45) * 0.3 : 1;
      q.img.setAlpha(q.power * flicker * (0.62 + Math.sin(q.t * 6) * 0.08));
      q.arrows.forEach((a, i) => { const k = (((q.t * 190 + i * 110) % h) + h) % h; a.y = q.bottom - k; a.alpha = q.power * flicker * 0.85 * Math.min(1, k / 90, (h - k) / 90); });
      if (q.power > 0.3 && Math.random() < 0.35 && Math.abs((q.l + q.r) / 2 - z.x) < 900) this.burst('dot', Phaser.Math.Between(q.l, q.r), Phaser.Math.Clamp(z.y + Phaser.Math.Between(-200, 300), q.top, q.bottom), 1);
      if (q.power < 0.5 || this.dashT > 0 || !inside) continue;
      this.inBeam = q.riding = true; this.jumper.refresh();
      b.setVelocityY(Math.max(-480, Math.min(b.velocity.y, 300) - 5600 * dt));
      if (!was) { sfx.beam(); if (!this.seenBeam) { this.seenBeam = true; this.banner('FIZZ BEAM! FLOAT UP!', '#ffb0ec'); } }
    }
  }

  /** Works out what a blade or dash is hitting. */
  private fight(): void {
    const dash = this.dashT > 0, swing = !this.hero.wand && !this.hero.disc && this.attackT >= 0 && this.attackT < 0.65;
    if (!dash && !swing) return;
    const r = dash ? new Phaser.Geom.Rectangle(this.hx - 55, this.zone.y - 50, 110, 95) : new Phaser.Geom.Rectangle(this.face > 0 ? this.hx - 12 : this.hx + 12 - this.hero.reach, this.zone.y - 58, this.hero.reach, 100);
    this.big = dash; this.strike(r, dash ? HERO.dashDamage : this.hero.damage, dash ? 0 : HERO.fizzPerHit); this.big = false;
  }
  /** Hits everything inside a box, once each. */
  private strike(r: Phaser.Geom.Rectangle, dmg: number, fizz: number): void {
    const hit = Phaser.Geom.Intersects.RectangleToRectangle, gain = () => { this.charge(fizz * comboFizz(this.combo.n)); };
    this.darts = this.darts.filter((d) => { if (d.wave || !r.contains(d.img.x, d.img.y)) return true; sfx.hit(); this.burst('dot', d.img.x, d.img.y, 8); d.img.destroy(); return false; });
    for (const f of [...this.foes]) if (!this.struck.has(f) && hit(r, this.foeRect(f))) { this.struck.add(f); if (this.hitFoe(f, dmg)) gain(); }
    if (this.boss?.alive && !this.struck.has(this.boss) && hit(r, this.boss.rect())) { this.struck.add(this.boss); this.hitBoss(dmg); gain(); }
  }
  private foeRect(f: Foe): Phaser.Geom.Rectangle { if (f.kind === 'cone' && this.cone) return this.cone.rect(); if (f.kind === 'samurai') return new Phaser.Geom.Rectangle(f.img.x - 28, f.img.y - 40, 56, 82); return L.walks(f.kind) ? new Phaser.Geom.Rectangle(f.x - 25, f.img.y - 58, 50, 58) : new Phaser.Geom.Rectangle(f.img.x - 24, f.img.y - 22, 48, 44); }
  private hitFoe(f: Foe, n: number): boolean {
    if (f.kind === 'cone' && this.cone) { if (!this.cone.hit()) return false; this.smack(this.cone.hits <= 0); if (this.cone.hits <= 0) this.coneDown(f); return true; }
    f.hp -= n * this.boost.might; f.stun = Math.max(f.stun, 0.35); f.push = (Math.sign(f.x - this.hx) || this.face) * 330; this.smack(false); sfx.hit(); this.burst('dot', f.img.x, f.img.y - 20, 12);
    f.img.setTintFill(0xffffff); if (f.hp > 0) this.time.delayedCall(70, () => f.img.active && (f.stun > 0.4 ? f.img.setTint(0x8fdcff) : f.img.clearTint()));
    if (f.hp <= 0) { this.burst('dot', f.img.x, f.img.y - 20, 26); if (Math.random() < 0.35) this.glint.say('hit', { mood: 'cheer' }); defeat(this, f, Math.sign(f.push), (k, x, y, n) => this.burst(k, x, y, n)); this.foes = this.foes.filter((o) => o !== f); this.cameras.main.shake(80, 0.003); }
    return true;
  }
  private coneDown(f: Foe): void {
    const y = f.img.y - 90; this.cone!.destroy(); this.cone = null; f.img.destroy(); this.foes = this.foes.filter((o) => o !== f); this.darts.forEach((d) => d.img.destroy()); this.darts = [];
    for (let i = 0; i < 4; i++) this.time.delayedCall(i * 140, () => { this.burst('ice', f.x + Phaser.Math.Between(-60, 60), y + Phaser.Math.Between(-60, 60), 22); this.burst('dot', f.x, y, 20); sfx.slam(); this.cameras.main.shake(160, 0.008); });
    this.banner('SNOW CONE SMASHED!', '#ffe04d'); sfx.win(); this.glint.say('hit', { now: true, mood: 'cheer' });
    for (const [d, kind] of [[-50, 'heart'], [50, 'cocoa']] as const) this.pickups.push({ img: this.add.image(f.x + d, f.y - 60, kind).setScale(1 / SS).setDepth(6), x: f.x + d, y: f.y - 60, kind });
  }
  /** Scoop Troopers stamp their feet, then charge. They never run off their platform. */
  private trooper(f: Foe, dt: number): boolean {
    const dx = this.hx - f.x, near = Math.abs(dx) < 340 && Math.abs(this.hy - f.y) < 90;
    if (f.act > 0.5 || near || f.act < 0) f.act -= dt;
    if (f.act > 0.5) return false;
    if (f.act > 0) { f.dir = Math.sign(dx) || 1; f.img.setTint(0xffb0a0).setAngle(Math.sin(f.act * 60) * 5); return true; }
    if (f.act > -0.75) { f.img.setAngle(f.dir * 14); const to = f.x + f.dir * 430 * dt; if (Math.abs(to - f.x0) > f.range) f.act = -0.75; else { f.x = to; if (Math.random() < 0.5) this.burst('ice', f.x - f.dir * 20, f.y, 1); } return true; }
    f.act = 1.9; f.img.clearTint().setAngle(0);
    return false;
  }
  /** Ninjas stop to throw stars. */
  private ninja(f: Foe, dt: number): boolean {
    const dx = this.hx - f.x, near = Math.abs(dx) < 470 && Math.abs(this.hy - f.y) < 230;
    if (f.act > 0.45 || near) f.act -= dt;
    if (f.act > 0.45) return false;
    f.dir = Math.sign(dx) || 1;
    if (f.act > 0) { f.img.setAngle(-f.dir * 11).setTint(0xffe0a0); return true; }
    f.act = 2.5; f.img.setAngle(0).clearTint(); sfx.swing();
    const a = Math.atan2(this.zone.y - (f.y - 38), dx); this.darts.push({ img: this.add.image(f.x, f.y - 38, 'shuriken').setScale(1 / SS).setDepth(17), vx: Math.cos(a) * 340, vy: Math.sin(a) * 340, life: 2 });
    return true;
  }
  /** Samurai ghosts glow, then rush at you. */
  private ghost(f: Foe, dt: number): boolean {
    const dx = this.hx - f.x, near = Math.abs(dx) < 330 && Math.abs(this.zone.y - f.img.y) < 110;
    if (f.act > 0.6 || near || f.act < 0) f.act -= dt;
    if (f.act > 0.6) return false;
    if (f.act > 0) { f.dir = Math.sign(dx) || 1; f.img.setTint(0xff9ab0).setAlpha(1); return true; }
    if (f.act > -0.5) { f.x += f.dir * 560 * dt; this.burst('dot', f.img.x - f.dir * 24, f.img.y + 10, 1); return true; }
    f.act = 2.6; f.img.clearTint();
    return false;
  }
  private updateDarts(dt: number): void {
    this.darts = this.darts.filter((d) => {
      const i = d.img; d.life -= dt; d.vy += (d.g ?? 0) * dt; i.x += d.vx * dt; i.y += d.vy * dt; if (d.wave) i.scaleY = (0.9 + Math.sin(d.life * 24) * 0.08) / SS; else i.rotation += 16 * dt;
      if (d.wave && this.lv.mini && (i.x < this.lv.mini.l * T + 10 || i.x > this.lv.mini.r * T - 20)) d.life = 0;
      const hit = d.wave ? this.touches(i.x - 24, i.y - 46, 48, 46) : this.touches(i.x - 9, i.y - 9, 18, 18); if (hit) this.hurt(i.x);
      const gone = (hit && !d.wave) || d.life <= 0 || (!d.wave && L.insideGround(this.lv, i.x / T, i.y / T));
      if (gone) { this.burst('dot', i.x, i.y, 6); i.destroy(); }
      return !gone;
    });
  }
  private updateFoes(dt: number): void {
    this.updateDarts(dt);
    for (const f of [...this.foes]) {
      const was = f.stun; f.stun -= dt;
      if (f.push && f.kind !== 'cone') { f.x = slideBack(f.x, f.push * dt, f.x0, f.range); f.push = Math.abs(f.push) < 25 ? 0 : f.push * Math.exp(-dt * 8); }
      if (f.kind === 'cone') { this.cone?.update(dt); }
      else if (f.kind === 'wisp') f.img.setPosition(f.x, f.y).setScale((1 + Math.sin(f.t * 9) * 0.08) / SS); // the boss tells them where to go
      else {
      if (was > 0 && f.stun <= 0) f.img.clearTint();
      if (f.stun <= 0.3) f.t += dt; // frozen foes hang still
      const busy = f.stun <= 0 && (f.kind === 'ninja' ? this.ninja(f, dt) : f.kind === 'scoop' ? this.trooper(f, dt) : f.kind === 'samurai' && this.ghost(f, dt));
      if (f.stun <= 0 && !busy) { f.x += f.dir * (L.walks(f.kind) ? 75 : 110) * dt; if (Math.abs(f.x - f.x0) > f.range) { const out = f.x - f.x0; if (f.kind === 'samurai') f.dir = -Math.sign(out); else { f.x = f.x0 + Math.sign(out) * f.range; f.dir *= -1; } } }
      if (L.walks(f.kind)) { const h = Math.abs(Math.sin(f.t * (f.kind === 'mallow' ? 3.6 : 6))); f.img.setPosition(f.x, f.y - h * (f.kind === 'mallow' ? 42 : 7)).setScale((f.dir * (1.06 - h * 0.1)) / SS, (0.94 + h * 0.12) / SS); }
      else if (f.kind === 'samurai') { f.img.setPosition(f.x, f.y + Math.sin(f.t * 2) * 12).setScale(f.dir / SS, 1 / SS); if (!busy) f.img.setAlpha(0.72 + Math.sin(f.t * 3) * 0.12); }
      else { f.img.setPosition(f.x, f.y + Math.sin(f.t * 2.4) * 55); f.wings.forEach((w, i) => w.setPosition(f.img.x + (i ? 13 : -13), f.img.y - 6).setRotation(Math.sin(f.t * 24) * 0.55 * (i ? -1 : 1))); }
      if (f.kind === 'flake') f.img.rotation = Math.sin(f.t * 2) * 0.5;
      }
      const r = this.foeRect(f), z = this.zone;
      if (this.dashT > 0 || !this.touches(r.x, r.y, r.width, r.height)) continue;
      if (this.body.velocity.y > 60 && z.y + 38 < r.centerY + 10) { this.body.setVelocityY(-620); this.jumper.refresh(); this.hitFoe(f, 1); }
      else if (f.stun <= 0 || f.kind === 'cone') this.hurt(r.centerX);
    }
  }

  private updateThings(dt: number, time: number): void {
    const z = this.zone;
    this.pickups = this.pickups.filter((p) => {
      if (p.fly) {
        const f = p.fly, floor = L.ARENA.floor * T - 28, lo = this.lv.arena * T + 40, hi = (this.lv.arena + L.ARENA.w) * T - 40;
        f.t += dt; f.vy += 1300 * dt; p.x += f.vx * dt; p.y += f.vy * dt;
        if (p.x < lo || p.x > hi) { p.x = Phaser.Math.Clamp(p.x, lo, hi); f.vx *= -1; }
        if (p.y > floor) { p.y = floor; f.vy *= -0.55; f.vx *= 0.6; if (f.vy > -90) p.fly = undefined; }
        p.img.setPosition(p.x, p.y);
        if (f.t < 0.4) return true;
      } else p.img.y = p.y + Math.sin(time / 300 + p.x) * 4;
      if (p.who !== undefined && this.hued) p.img.setScale((1 + Math.sin(time / 220) * 0.06) / SS); else if (p.who !== undefined) p.img.setY(p.y).setRotation(Math.sin(time / 90) * 0.05 * Math.max(0, Math.sin(time / 600 + p.x))); else if (p.kind === 'petal') p.img.setRotation(Math.sin(time / 700 + p.x) * 0.4).setScale((1.02 + Math.cos(time / 520 + p.x) * 0.26) / SS, 1.3 / SS);
      if (p.kind === 'star') p.img.scaleX = Math.cos(time / 380 + p.x * 0.01) / SS;
      const reach = this.magnet > 0 ? 300 : this.boost.pull; if (p.kind === 'star' && reach) { const d = Math.hypot(z.x - p.x, z.y - p.y); if (d < reach) { const k = Math.min(1, (900 * dt) / (d || 1)); p.x += (z.x - p.x) * k; p.y += (z.y - p.y) * k; p.img.x = p.x; } }
      if (Math.abs(z.x - p.x) > 36 || Math.abs(z.y - p.y) > 56 || (p.kind === 'heart' && this.lives >= this.maxHearts)) return true;
      if (p.kind === 'petal') {
        const all = this.lv.petals.length; this.petals++; this.lost = 0; sfx.petal(); this.burst('dot', p.x, p.y, 40); if (p.who !== undefined && this.folky) this.setFree(p);
        if (this.hued) { const h = HUES[p.who!]; this.banner(this.petals < all ? `${h.name} IS BACK! ${this.petals} OF ${all}` : 'EVERY COLOUR IS BACK! THE GATE IS OPEN!', h.css); if (this.petals === all) sfx.win(); this.glint.say('hue', { now: true, mood: 'cheer' }); this.bloom((q) => Math.abs((q.l + q.r) / 2 - z.x) < 1300); const wave = this.add.image(p.x, p.y, 'ring').setTint(h.hex).setBlendMode('ADD').setDepth(27).setScale(0.2); this.tweens.add({ targets: wave, scale: 9, alpha: 0, duration: 1100, ease: 'Quad.out', onComplete: () => wave.destroy() }); }
        else if (this.folky) { if (this.petals < all) this.banner(`VILLAGER ${this.petals} OF ${all} IS FREE!`, '#a8f4ff'); else { this.banner('ALL FREE! THE ICE GATE IS MELTING!', '#ffe04d'); sfx.win(); } this.glint.say('free', { now: true, mood: 'cheer' }); }
        else if (this.petals < all) { this.banner(`PETAL ${this.petals} OF ${all}!`, '#ffc4dc'); this.glint.dream(); }
        else { const woken = () => { this.woke = true; this.glint.asleep = false; this.invuln = 1.5; audio.music(this.lv.theme); this.banner('ALL PETALS FOUND! THE GATE IS OPEN!', '#ffc4dc'); this.glint.say('awake', { now: true, mood: 'cheer' }); }; if (filmsOn() && !this.woke) this.time.delayedCall(250, () => this.film('wake', woken)); else woken(); }
      }
      else if (p.kind === 'heart') { this.lives++; sfx.check(); }
      else if (p.kind === 'shield') { this.shield = true; sfx.power(); this.banner('BUBBLE SHIELD!', '#a8f4ff'); this.glint.say('power'); }
      else if (p.kind === 'magnet') { this.magnet = 12; sfx.power(); this.banner('STAR MAGNET!', '#ffe04d'); this.glint.say('power'); }
      else if (p.kind === 'cocoa') { this.cocoa = 14; sfx.power(); this.banner('HOT COCOA! NO MORE SLIPPING!', '#ffd0a0'); this.glint.say('power'); }
      else { this.starCount++; earn(1); this.charge(HERO.fizzPerStar); sfx.star(); }
      this.burst('dot', p.x, p.y, 8); p.img.destroy(); if (p.id !== undefined) this.taken.push(p.id); if (p.kind === 'petal') this.keepRun();
      return false;
    });
    this.flags.forEach((f, i) => { if (Math.abs(z.x - f.x) > 40 || Math.abs(z.y - f.y) > 160 || i === this.flag || this.dead > 0) return; const lit = f.on; this.flag = i; this.spawn = { x: f.x, y: f.y }; this.keepRun(); if (lit) return; /* going back for something still counts */ f.on = true; f.img.setTexture('check-on'); sfx.check(); this.burst('dot', f.x, f.y - 100, 30); this.banner('CHECKPOINT!  SAVED', '#a8ffd8'); this.glint.say('check', { mood: 'cheer' }); });
    for (const j of this.jellies) if (Math.abs(z.x - j.x) < 50 && z.y + 39 > j.y - 38 && z.y < j.y && this.body.velocity.y >= 0) {
      this.body.setVelocityY(-1180); this.jumper.refresh(); sfx.boing(); j.setScale(1.25 / SS, 0.5 / SS); this.tweens.add({ targets: j, scaleX: 1 / SS, scaleY: 1 / SS, duration: 600, ease: 'Elastic.out' });
    }
    this.visitIgloos();
    for (const s of this.lv.spikes) if (this.touches(s.x * T + 8, s.y * T - 26, s.w * T - 16, 26)) this.hurt(z.x + this.face * 10);
    if (this.hued) { const goal = this.petals / this.lv.petals.length, k = this.bg.colourful; if (Math.abs(goal - k) > 0.002) this.bg.colour(k + Math.sign(goal - k) * Math.min(Math.abs(goal - k), dt * 0.25)); if (this.body.blocked.down || this.body.touching.down) this.bloom((p) => z.x > p.l - 12 && z.x < p.r + 12 && Math.abs(z.y + 39 - p.y) < 16); }
    if (this.seal && (this.folky || this.hued)) { if (this.petals >= this.lv.petals.length && this.seal.alpha > 0 && Math.abs(this.seal.x - z.x) < 900) { this.seal.alpha = Math.max(0, this.seal.alpha - dt * 0.6); this.seal.scaleY = 0.35 + this.seal.alpha * 0.65; this.burst(this.hued ? 'dot' : 'ice', this.seal.x, this.seal.y - 40, 1); } }
    else if (this.seal) { this.seal.alpha = this.petals < this.lv.petals.length ? 0.72 + Math.sin(time / 260) * 0.15 : Math.max(0, this.seal.alpha - dt); }
    const next = this.lost ? this.pickups.filter((p) => p.kind === 'petal').sort((a, b) => Math.abs(a.x - z.x) - Math.abs(b.x - z.x))[0] : undefined;
    this.arrow.setVisible(!!next); if (next) this.arrow.setPosition(z.x, z.y - 84 + Math.sin(time / 120) * 5).setRotation(Math.atan2(next.y - z.y, next.x - z.x) + Math.PI / 2);
    this.magnet -= dt; this.cocoa -= dt; if (this.cocoa > 0 && Math.random() < 0.25) this.burst('gold', z.x + Phaser.Math.Between(-16, 16), z.y + 30, 1);
    for (const q of this.geysers) {
      q.t += dt; const c = q.t % 3.4, near = Math.abs(q.x - z.x) < 700 && Math.abs(q.y - z.y) < 500;
      // quiet, then a bubbling warning, then the eruption
      if (c > 1.2 && c < 1.9 && near && Math.random() < 0.4) this.burst('dot', q.x, q.y - 22, 2);
      const hot = c >= 1.9 && c < 3; if (hot && !q.hot && near) sfx.geyser(); q.hot = hot;
      const k = hot ? Math.min(1, (c - 1.9) * 7, (3 - c) * 7) : 0; q.img.setScale((1 + Math.sin(q.t * 30) * 0.07) / SS, (k * (1 + Math.sin(q.t * 22) * 0.04)) / SS);
      if (k > 0.5 && this.touches(q.x - 17, q.y - 215 * k, 34, 215 * k)) this.hurt(q.x + this.face * 10);
    }
  }

  hurt(fromX: number): void {
    if (this.invuln > 0 || this.dashT > 0 || this.dead > 0 || this.won) return;
    if (this.shield) { this.shield = false; this.invuln = HERO.invuln; sfx.pop(); this.burst('dot', this.hx, this.zone.y, 36); return; }
    this.combo.end(); this.lives--; this.invuln = HERO.invuln; this.knock = 0.22; this.attackT = -1; sfx.hurt();
    this.body.setVelocity(this.hx < fromX ? -330 : 330, -420);
    this.cameras.main.shake(180, 0.009); this.cameras.main.flash(120, 255, 90, 140);
    if (this.lives <= 0) this.die(); else this.glint.say(this.lives === 1 ? 'low' : 'hurt', { mood: 'scared' });
  }
  private die(): void { this.lives = 0; this.shield = false; this.dead = 1.1; this.rig.c.setVisible(false); this.body.setVelocity(0, 0); this.body.enable = false; this.burst('dot', this.hx, Math.min(this.zone.y, 690), 60); sfx.pop(); }
  private respawn(full: boolean): void {
    this.wind = 0; this.frozenFloor = false; this.cone?.reset(); this.darts.forEach((d) => d.img.destroy()); this.darts = [];
    const again = full && !!this.boss; this.dropDisc();
    if (full) {
      this.maxHearts = this.lives = heartsFor(this.hero, this.lv.lives);
      this.pickups = clearBonus(this.pickups, (p) => p.img.destroy());
      if (this.boss) { this.boss.destroy(); this.boss = null; this.bossBeams = false; this.dropMinis(); }
    }
    // losing to a boss puts you straight back into the fight
    const at = again || this.boss ? { x: (this.lv.arena + 5) * T, y: L.ARENA.floor * T } : this.spawn;
    this.body.enable = true; this.body.reset(at.x, at.y - 40); this.rig.place(at.x, at.y); this.rig.c.setVisible(true); if (again) { this.startBoss(); if (!weakness(this.lv.boss, this.hero.id)) this.glint.say('boss', { now: true, mood: 'look', text: `Psst! Try ${experts(this.lv.boss).map((h) => h.name[0] + h.name.split(' ')[0].slice(1).toLowerCase()).join(' or ')} here!` }); }
    this.invuln = 1.5; this.flatT = this.dashT = 0; this.attackT = -1;
    this.cameras.main.fadeIn(300, 27, 11, 58);
  }

  minis(): Foe[] { return this.foes.filter((f) => f.mini); }
  /** Gone in a puff, without anybody hitting it. */
  puff(f: Foe): void { this.burst('dot', f.img.x, f.img.y, 14); f.img.destroy(); this.foes = this.foes.filter((o) => o !== f); }
  /** You have got as far as the last stage, so losing puts you back there. */ reached = false;
  private dropMinis(): void { for (const f of this.foes.filter((o) => o.mini)) { f.img.destroy(); this.foes.splice(this.foes.indexOf(f), 1); } }
  private startBoss(): void { this.boss = this.lv.boss === 'frostbite' ? new Frostbite(this) : this.lv.boss === 'bitter' ? new Bitter(this) : this.lv.boss === 'ramen' ? new Ramen(this) : this.lv.boss === 'mallowmaw' ? new Mallowmaw(this) : new Boss(this); this.bossText.setText(this.boss.name + (weakness(this.lv.boss, this.hero.id) ? '  ★  WEAK TO ' + this.hero.name.split(' ')[0] + '!' : '')); this.maxHearts = this.lives = heartsFor(this.hero, this.lv.bossLives); this.burst('dot', this.hx, this.zone.y - 30, 24); if (!this.movie && (this.met || !filmsOn())) { this.met = true; this.boss.ready(); this.setBounds(); audio.music(this.lv.boss); } else this.startIntro(); }
  bossDown(): void {
    const b = this.boss!; this.won = true; this.slowT = 0.85; this.speed(SLOW); audio.furious(false); this.invuln = 99; this.bossBeams = false; this.wind = 0; this.frozenFloor = false; this.dropMinis();
    if (b.lonely) for (let i = 0; i < 9; i++) this.time.delayedCall(i * 150, () => { this.burst(i % 2 ? 'gold' : 'dot', b.x - 90 + Phaser.Math.Between(-140, 100), b.y - Phaser.Math.Between(60, 260), 30); if (i % 3 === 0) sfx.petal(); });
    else for (let i = 0; i < 6; i++) this.time.delayedCall(i * 230, () => { this.burst('crumb', b.x + Phaser.Math.Between(-60, 60), b.y - Phaser.Math.Between(20, 200), 24); sfx.slam(); this.cameras.main.shake(200, 0.01); });
    if (!b.lonely) this.tweens.add({ targets: b.rig.c, angle: 80, alpha: 0, y: b.y + 30, duration: 1500, ease: 'Quad.in' });
    this.glint.say('hit', { now: true, mood: 'cheer' }); const after = AFTER[this.lv.id];
    if (!filmsOn() || this.practice) { this.time.delayedCall(1900, () => this.showWin()); return; }
    this.time.delayedCall(1250, () => { audio.hush(); this.cameras.main.fadeOut(500, 5, 1, 12); });
    this.time.delayedCall(1850, () => this.film(after, () => { this.cameras.main.fadeIn(400, 5, 1, 12); this.showWin(); }));
  }
  private showWin(): void {
    audio.music('menu'); sfx.win(); this.pauseBtn?.setVisible(false); this.menu?.close();
    const lv = this.lv, me = this.hero, time = this.clock, here = L.LEVELS.indexOf(lv), levels = () => this.scene.start('levels', { pick: here });
    if (this.practice) {
      const best = addPractice(lv.id, time);
      this.menu = new WinScreen(this, { title: lv.won, about: 'Boss practice', hero: me, stars: 0, total: 0, time: 'Time ' + clockText(time, true), medal: null, best: { stars: false, time: best }, notes: ['Your best is ' + clockText(practiceBest(lv.id), true)], practice: true }, [
        { text: 'Fight Again', go: () => this.scene.start('game', { hero: me.id, level: lv.id, practice: true, met: true }) }, { text: 'Change Hero', go: () => this.scene.start('select', { level: lv.id, practice: true }) }, { text: 'Back to Levels', go: levels }]);
      return;
    }
    const old = loadSave(lv.id), first = !hasWon(records(), me.id); storeRun(lv, null);
    storeSave(lv.id, { stars: Math.max(old?.stars ?? 0, this.starCount), time: Math.min(old?.time ?? Infinity, time) });
    const mine = addWin(lv.id, me.id, time), name = me.name.split(' ')[0], next = L.LEVELS[here + 1], to = next ?? lv; earn(BOSS_BONUS);
    const notes = [`Boss bonus +${BOSS_BONUS}   Star jar: ${wallet().stars}`, first ? `SECRET SCENE UNLOCKED! Find ${name} in Movies` : mine ? `${name}'s fastest time here!` : `${name}'s best here is ${clockText(records()[lv.id]?.[me.id] ?? time, true)}`];
    const start = (l: L.Level) => () => (loadRun(l) ? this.scene.start('levels', { ask: l.id }) : toLevel(this, me.id, l.id));
    this.menu = new WinScreen(this, { title: lv.won, about: `You won the ${lv.piece} piece of the Shattered Star`, hero: me, stars: this.starCount, total: L.stars(lv).length, time: 'Time ' + clockText(time, true), medal: medal(lv, this.starCount), best: { stars: !!old && this.starCount > old.stars, time: !old || time < old.time }, notes, practice: false }, [
      ...(next ? [{ text: 'Next Level', go: start(next) }] : []), { text: 'Play Again', go: start(lv) }, { text: 'Back to Levels', go: () => this.scene.start('levels', { pick: L.LEVELS.indexOf(to) }) }, ...(next ? [] : [{ text: 'Movies', go: () => this.scene.start('movies') }]),
      { text: 'Change Hero', go: () => this.scene.start('select', { level: to.id, swap: true }) }, { text: 'Star Shop', go: () => this.scene.start('shop', { back: 'select', data: { level: to.id, swap: true } }) }]);
  }

  private draw(dt: number): void {
    this.lookAhead(dt); audio.furious(!!this.boss?.alive && this.boss.angry);
    const n = this.combo.n; this.comboText.setVisible(n >= COMBO.show && !this.won).setAlpha(Math.min(1, this.combo.fuse * 3));
    const b = this.body, flat = this.flatT > 0;
    if (this.dead <= 0) {
      this.rig.c.setAlpha(this.invuln > 0 && !this.won && Math.floor(this.invuln * 14) % 2 ? 0.35 : 1);
      this.rig.update(dt, this.hx, this.zone.y + 39, { vx: b.velocity.x, vy: b.velocity.y, grounded: b.blocked.down || b.touching.down, face: this.face, attack: this.attackT, flat, dash: this.dashT > 0 });
      this.trail.update(dt, this.hx - this.face * 12, this.zone.y + 39, !this.won && (Math.abs(b.velocity.x) > 150 || Math.abs(b.velocity.y) > 150));
    }
    this.bubble.setVisible(this.shield && this.dead <= 0).setPosition(this.hx, this.zone.y - 6);
    this.hearts.forEach((h, i) => h.setTexture(i < this.lives ? 'heart' : 'heart-off').setVisible(i < this.maxHearts));
    this.starText.setText(String(this.starCount)); this.petalIcons.forEach((p, i) => p.setAlpha(i < this.petals ? 1 : 0.28));
    const full = this.fizz >= HERO.fizzMax, g = this.hud.clear(), l = view.left, bx = view.w / 2 - 640, by = view.h - 720;
    g.fillStyle(0x1f0b45, 0.72).fillRoundedRect(l + 16, 14, 32 + this.maxHearts * 48, 112, 20).fillRoundedRect(view.w - view.right - 176, 14, 160, this.petalIcons.length ? 112 : 60, 20);
    g.fillStyle(0x12042c).fillRoundedRect(l + 28, 76, 152, 16, 8).fillStyle(flat ? 0x8a7a9a : full ? 0x7df3ff : 0xff5fb4).fillRoundedRect(l + 28, 76, Math.max(16, 152 * (flat ? this.flatT / HERO.flatTime : this.fizz / HERO.fizzMax)), 16, 8).fillStyle(0xffffff, 0.45).fillRoundedRect(l + 34, 79, 140, 4, 2);
    this.popText.setText(this.magnet > 0 ? `MAGNET ${Math.ceil(this.magnet)}` : this.cocoa > 0 ? `COCOA ${Math.ceil(this.cocoa)}` : flat ? 'FLAT...' : full ? this.hero.special + ' READY!' : 'FIZZ').setColor(full ? '#7df3ff' : '#ffc2ea').setScale(1); this.popText.setScale(Math.min(1, 152 / this.popText.width));
    this.touchUi.pow?.setAlpha(full ? 1 : 0.5);
    const boss = this.boss?.alive ? this.boss : null; this.bossText.setVisible(!!boss); if (boss?.label && this.bossText.text !== boss.label) this.bossText.setText(boss.label);
    if (boss) g.fillStyle(0x12042c, 0.85).fillRoundedRect(bx + 336, by + 658, 608, 26, 13).fillStyle(boss.angry ? 0xff3a2e : 0xff9a3d).fillRoundedRect(bx + 340, by + 662, Math.max(18, (600 * boss.hp) / boss.maxHp), 18, 9).fillStyle(0xffffff, 0.35).fillRoundedRect(bx + 350, by + 665, 580, 4, 2);
  }
}
