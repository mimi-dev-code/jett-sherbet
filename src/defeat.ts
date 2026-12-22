import Phaser from 'phaser';
import { SS } from './art';
import type { Foe } from './game';
import * as audio from './audio';

type Burst = (kind: 'dot' | 'crumb' | 'ice' | 'gold', x: number, y: number, n: number) => void;
const { tone, noise } = audio;
/** Everybody has their own silly way of being beaten. The picture waves goodbye, then tidies itself away. */
export function defeat(s: Phaser.Scene, f: Foe, dir: number, burst: Burst): void {
  const i = f.img, x = i.x, y = i.y, k = 1 / SS, go = (o: object) => s.tweens.add({ targets: i, onComplete: () => i.destroy(), ...o }); i.setDepth(31).clearTint();
  f.wings.forEach((w, n) => s.tweens.add({ targets: w, y: y + 110, x: w.x + (n ? 46 : -46), angle: n ? 200 : -200, alpha: 0, duration: 850, ease: 'Sine.in', onComplete: () => w.destroy() }));
  switch (f.kind) {
    // springs away, end over end
    case 'gummy': i.setScale(1.5 * k, 0.45 * k); tone(150, 0.4, 'sine', 0.3, 3.4); go({ scaleX: 0.95 * k, scaleY: 1.1 * k, angle: dir * 540, x: x + dir * 190, duration: 800 }); s.tweens.add({ targets: i, y: y - 170, duration: 340, ease: 'Quad.out', yoyo: true, hold: 0 }); s.tweens.add({ targets: i, alpha: 0, delay: 600, duration: 200 }); break;
    // lets all his air out and whizzes off
    case 'sour': { const p = { t: 0 }; tone(900, 0.75, 'sawtooth', 0.09, 0.2); s.tweens.add({ targets: p, t: 1, duration: 800, onUpdate: () => { const a = p.t * 15; i.setPosition(x + dir * p.t * 190 + Math.cos(a) * 46 * (1 - p.t), y - p.t * 120 + Math.sin(a) * 46).setRotation(a).setScale((1 - p.t * 0.9) * k); if (Math.random() < 0.5) burst('dot', i.x, i.y, 1); }, onComplete: () => i.destroy() }); break; }
    // puffs up like a marshmallow in a microwave, then pops
    case 'mallow': tone(170, 0.36, 'sine', 0.3, 2.2); go({ scaleX: 2 * k * Math.sign(i.scaleX || 1), scaleY: 1.9 * k, duration: 360, ease: 'Back.in', onComplete: () => { burst('dot', x, i.y - 40, 34); noise(0.14, 0.5, 1200); i.destroy(); } }); break;
    // goes out like a birthday candle
    case 'cinder': i.setTint(0x6a5a70); noise(0.6, 0.35, 4200); go({ y: y - 95, x: x + dir * 26, scaleX: 0.5 * k, scaleY: 1.7 * k, alpha: 0, duration: 750, ease: 'Sine.out' }); break;
    // a puff of smoke, and only his spin is left
    case 'ninja': burst('dot', x, y - 30, 30); noise(0.25, 0.4, 900); s.tweens.add({ targets: i, scaleX: -i.scaleX, duration: 70, yoyo: true, repeat: 4 }); s.tweens.add({ targets: i, y: y - 260, alpha: 0, duration: 420, delay: 160, ease: 'Quad.in', onComplete: () => i.destroy() }); break;
    // bows politely, then floats up to have a rest
    case 'samurai': tone(660, 0.9, 'sine', 0.14, 1.6); i.setAlpha(0.9); s.tweens.add({ targets: i, angle: 28 * Math.sign(i.scaleX || 1), duration: 260, yoyo: true, hold: 160 }); go({ y: y - 170, alpha: 0, delay: 680, duration: 700, ease: 'Sine.in' }); break;
    // tips upside down: splat
    case 'scoop': tone(420, 0.3, 'triangle', 0.25, 0.35); s.tweens.add({ targets: i, y: y - 105, angle: dir * 180, duration: 300, ease: 'Quad.out' }); s.tweens.add({ targets: i, y: y - 34, duration: 190, delay: 300, ease: 'Quad.in', onComplete: () => { burst('ice', x, y - 6, 16); noise(0.18, 0.5, 500); i.scaleY *= 0.55; s.tweens.add({ targets: i, alpha: 0, delay: 260, duration: 260, onComplete: () => i.destroy() }); } }); break;
    // spins faster and faster until it flies apart
    case 'flake': tone(1300, 0.4, 'sine', 0.16, 1.9); go({ angle: '+=1080', scaleX: 1.35 * k, scaleY: 1.35 * k, duration: 420, ease: 'Quad.in', onComplete: () => { burst('ice', i.x, i.y, 20); noise(0.12, 0.3, 7000); i.destroy(); } }); break;
    default: go({ alpha: 0, y: y - 60, duration: 400 });
  }
}
