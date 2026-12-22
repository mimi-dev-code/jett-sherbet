import Phaser from 'phaser';
import { VIEW_H, VIEW_W } from './config';
import { paintAll } from './art';
import { GameScene } from './game';
import { SelectScene } from './select';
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
const game = new Phaser.Game({
  type: Phaser.AUTO, parent: 'game', width: VIEW_W, height: VIEW_H, backgroundColor: '#1b0b3a',
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  physics: { default: 'arcade', arcade: { gravity: { x: 0, y: 0 } } },
  input: { activePointers: 4 }, scene: [Boot, TitleScene, SelectScene, GameScene],
});
if (import.meta.env.DEV) (window as unknown as { game: Phaser.Game }).game = game;
