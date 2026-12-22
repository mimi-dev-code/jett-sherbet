import Phaser from 'phaser';
import { view, watchScreen } from './view';
import { paintAll } from './art';
import { GameScene } from './game';
import { LevelScene } from './levels';
import { SelectScene } from './select';
import { StoryScene } from './comic';
import { TitleScene } from './title';
import { setupInstall } from './install';

class Boot extends Phaser.Scene {
  constructor() { super('boot'); }
  create(): void {
    paintAll(this);
    this.scene.start(new URLSearchParams(location.search).has('play') ? 'game' : 'title', {});
  }
}
setupInstall();
const screen = watchScreen(document.getElementById('game')!);
const game = new Phaser.Game({
  type: Phaser.AUTO, parent: 'game', width: view.w, height: view.h, backgroundColor: '#1b0b3a',
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  physics: { default: 'arcade', arcade: { gravity: { x: 0, y: 0 } } },
  input: { activePointers: 4 }, scene: [Boot, TitleScene, LevelScene, SelectScene, StoryScene, GameScene],
});
screen.attach(game);
if (import.meta.env.DEV) (window as unknown as { game: Phaser.Game }).game = game;
