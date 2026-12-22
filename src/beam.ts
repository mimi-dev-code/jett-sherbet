/** A pulsing Fizz Beam's rhythm, in seconds: it shines, flickers as a warning, then rests. */
export const PULSE = { every: 4.4, flicker: 2.5, off: 3.2 };
/** Is a pulsing beam shining? Once you're riding it, it always carries you to the top. */
export const pulseOn = (t: number, riding: boolean): boolean => riding || t % PULSE.every < PULSE.off;
