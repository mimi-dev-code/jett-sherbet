import type Phaser from 'phaser';
import { VIEW_H, VIEW_W } from './config';

/**
 * How much of the world is on screen. The middle 1280x720 is always visible; wide phones see more at
 * the sides, and tall screens such as iPads see more sky and ground, so there are no empty bars.
 */
export const view = { w: VIEW_W, h: VIEW_H, /** extra sky above the level */ top: 0, /** space to leave for notches and rounded corners */ left: 0, right: 0, bottom: 0 };
export interface Insets { left: number; right: number; bottom: number }

export function fitView(cssW: number, cssH: number, inset: Insets = { left: 0, right: 0, bottom: 0 }): typeof view {
  const a = cssW / cssH, wide = a >= VIEW_W / VIEW_H;
  const w = wide ? Math.min(1690, Math.round(VIEW_H * a)) : VIEW_W, h = wide ? VIEW_H : Math.min(960, Math.round(VIEW_W / a));
  const k = w / cssW;
  return { w, h, top: Math.round((h - VIEW_H) * 0.6), left: inset.left * k, right: inset.right * k, bottom: inset.bottom * k };
}

/** Keeps the game exactly as big as the visible screen, including after turning the device. */
export function watchScreen(el: HTMLElement): { attach: (g: Phaser.Game) => void } {
  let game: Phaser.Game | null = null;
  const probe = document.createElement('div');
  probe.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;padding:0 env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)';
  document.body.append(probe);
  const measure = () => {
    const vv = window.visualViewport, w = window.innerWidth, h = vv && Math.abs(vv.scale - 1) < 0.01 ? vv.height : window.innerHeight;
    if (!w || !h) return;
    el.style.width = `${w}px`; el.style.height = `${h}px`;
    window.scrollTo(0, 0);
    const c = getComputedStyle(probe), next = fitView(w, h, { left: parseFloat(c.paddingLeft) || 0, right: parseFloat(c.paddingRight) || 0, bottom: parseFloat(c.paddingBottom) || 0 });
    const changed = (Object.keys(next) as (keyof typeof view)[]).some((k) => next[k] !== view[k]);
    Object.assign(view, next);
    if (!game) return;
    if (changed) { game.scale.setGameSize(view.w, view.h); game.events.emit('view'); }
    game.scale.refresh();
  };
  // iPhones report the old size for a moment after turning, so check again shortly afterwards
  const soon = () => { measure(); for (const ms of [120, 400, 1000]) setTimeout(measure, ms); };
  for (const e of ['resize', 'orientationchange', 'pageshow']) window.addEventListener(e, soon);
  window.visualViewport?.addEventListener('resize', soon);
  document.addEventListener('fullscreenchange', soon);
  measure();
  return { attach: (g) => { game = g; g.events.once('ready', soon); } };
}
