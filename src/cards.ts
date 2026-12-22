/** Where the level cards go. They sit in the middle if they all fit, and slide along if they do not. */
export const CARD = { w: 298, gap: 14 } as const;
export const fits = (n: number, room: number): boolean => n * (CARD.w + CARD.gap) - CARD.gap <= room;
/** The middle of card i, measured from the middle of the screen, before any sliding. */
export const cardX = (i: number, n: number): number => (i - (n - 1) / 2) * (CARD.w + CARD.gap);
/** How far the row can slide each way. */
export const slack = (n: number, room: number): number => Math.max(0, (n * (CARD.w + CARD.gap) - CARD.gap - room) / 2);
export const clampSlide = (s: number, n: number, room: number): number => Math.max(-slack(n, room), Math.min(slack(n, room), s));
/** The slide that brings card i closest to the middle. */
export const slideTo = (i: number, n: number, room: number): number => clampSlide(-cardX(i, n), n, room);
