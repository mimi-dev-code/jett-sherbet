import Phaser from 'phaser';
import { view, watchScreen } from './view';
import { paintAll } from './art';
import { GameScene } from './game';
import { LevelScene } from './levels';
import { SelectScene } from './select';
import { ShopScene } from './shop';
import { FilmScene } from './film/scene';
import { EXTRA_IDS, MOVIES, filmsOn } from './film/library';
import { MoviesScene, PosterScene } from './movies';
import { TitleScene } from './title';
import { setupInstall } from './install';
import { setupPads } from './pad';

class Boot extends Phaser.Scene {
  constructor() { super('boot'); }
  create(): void {
    paintAll(this);
    const q = new URLSearchParams(location.search), id = q.get('movie');
    if (id && [...MOVIES, ...EXTRA_IDS].includes(id)) this.scene.start('poster', { id });
    // the story starts every time the game is opened
    else if (!q.has('play') && filmsOn()) this.scene.start('poster', { id: 'opening', first: true }); else this.scene.start(q.has('play') ? 'game' : 'title', {});
  }
}
setupInstall(); setupPads();
const screen = watchScreen(document.getElementById('game')!);
const game = new Phaser.Game({
  type: Phaser.AUTO, parent: 'game', width: view.w, height: view.h, backgroundColor: '#1b0b3a',
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  physics: { default: 'arcade', arcade: { gravity: { x: 0, y: 0 } } },
  input: { activePointers: 4 }, scene: [Boot, TitleScene, LevelScene, SelectScene, ShopScene, FilmScene, MoviesScene, PosterScene, GameScene],
});
screen.attach(game);
if (import.meta.env.DEV) (window as unknown as { game: Phaser.Game }).game = game;
