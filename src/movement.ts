import { MOVE } from './config';

/** Moves the horizontal speed towards where the player is steering. */
export function stepVx(vx: number, dir: number, speed: number, grounded: boolean, dt: number, /** 1 grips; smaller slides, like ice */ grip = 1): number {
  const target = dir * speed;
  const rate = dir !== 0 ? (grounded ? MOVE.groundAccel : MOVE.airAccel) : grounded ? MOVE.groundDecel : MOVE.airDecel;
  const d = target - vx, step = rate * dt * (grounded ? grip : 1);
  return Math.abs(d) <= step ? target : vx + Math.sign(d) * step;
}

/** Decides when a jump happens, forgiving slightly early and slightly late presses. */
export class Jumper {
  private coyote = 0;
  private buffer = 0;
  private airJumps = 0;
  update(dt: number, grounded: boolean, pressed: boolean, canDouble: boolean): 'none' | 'jump' | 'double' {
    this.coyote = grounded ? MOVE.coyote : Math.max(0, this.coyote - dt);
    this.buffer = pressed ? MOVE.buffer : Math.max(0, this.buffer - dt);
    if (grounded) this.airJumps = 1;
    if (this.buffer > 0 && this.coyote > 0) {
      this.buffer = this.coyote = 0;
      return 'jump';
    }
    if (pressed && this.airJumps > 0 && canDouble) {
      this.airJumps = 0;
      this.buffer = 0;
      return 'double';
    }
    return 'none';
  }
  /** Bouncing on something gives the double jump back. */
  refresh(): void { this.airJumps = 1; this.coyote = 0; }
}
