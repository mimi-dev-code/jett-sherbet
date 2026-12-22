import type Phaser from 'phaser';
import { Menu } from './menu';
import { change, settings } from './settings';

const bar = (n: number): string => '●'.repeat(Math.ceil(n / 2)) + '○'.repeat(5 - Math.ceil(n / 2));
/** The Settings page, from the title screen or the pause menu. */
export function openSettings(s: Phaser.Scene, back: () => void): Menu {
  const touch = s.sys.game.device.input.touch, vol = (k: 'music' | 'sound', name: string) => ({ text: () => `${name}  - ${bar(settings()[k])} +`, go: () => change({ [k]: settings()[k] >= 10 ? 0 : settings()[k] + 2 }), adjust: (d: number) => change({ [k]: settings()[k] + d * 2 }) });
  const flip = (k: 'mute' | 'shake', name: string) => { const f = () => change({ [k]: !settings()[k] }); return { text: () => `${name}: ${settings()[k] ? 'ON' : 'OFF'}`, go: f, adjust: f }; };
  return new Menu(s, 'SETTINGS', touch ? 'Tap - or + to change the volume' : 'Left and right change things', [vol('music', 'Music'), vol('sound', 'Sounds'), flip('mute', 'Mute everything'), flip('shake', 'Screen shake'), { text: 'Done', go: back }], back);
}
