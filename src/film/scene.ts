import Phaser from 'phaser';
import { type HeroDef, heroById } from '../heroes';
import * as audio from '../audio';
import { filmById } from './films';
import { darkBackdrop } from '../darkart';
import { remember } from './library';
import { Projector, screen } from './player';
import { useArt } from './sets';

export interface FilmData { ids: string[]; hero: string; next?: { scene: string; data?: object }; /** or something to do afterwards */ done?: () => void }
const NEEDS_GREY = ['dark-in', 'ending', 'credits'];
/** Plays films one after another, then carries on with the game. */
export class FilmScene extends Phaser.Scene {
  private ids: string[] = []; private hero!: HeroDef; private info!: FilmData; projector: Projector | null = null;
  constructor() { super('film'); }
  create(data: FilmData): void {
    this.info = data; this.ids = [...data.ids]; this.hero = heroById(data.hero); this.projector = null;
    useArt((k) => this.textures.get(k).getSourceImage() as HTMLCanvasElement);
    if (this.ids.some((i) => NEEDS_GREY.includes(i))) darkBackdrop(this);
    audio.unlock(); audio.openFilm(); screen().open(() => this.finish(), () => this.projector?.hurry());
    this.events.once('shutdown', () => { if (this.projector) { this.projector = null; screen().close(); audio.closeFilm(); } });
    this.load1();
  }
  private load1(): void { this.projector = new Projector(filmById(this.ids[0])!, this.hero); }
  private finish(): void {
    remember(this.ids.shift()!, this.hero.id); audio.closeFilm();
    if (this.ids.length) { audio.openFilm(); this.load1(); return; }
    this.projector = null; screen().close(); const { next, done } = this.info;
    if (next) this.scene.start(next.scene, next.data); else { this.scene.stop(); done?.(); }
  }
  update(_: number, ms: number): void { const p = this.projector; if (!p) return; const c = screen().begin(ms); p.draw(c); p.step(Math.min(ms / 1000, 0.05)); if (p.done) this.finish(); }
}
