import type { HeroDef } from './heroes';

/** Which picture to draw. The pictures themselves are in comic.ts. */
export type Picture = 'broken' | 'whisper' | 'gingerdread' | 'hot' | 'volcano' | 'mallowmaw' | 'dark' | 'petals' | 'ramen';
export interface Panel { picture: Picture; words: string }

/** The Star Is Calling: one adventure, told before each level. {hero} becomes whoever you picked. */
export const STORIES: Record<string, Panel[]> = {
  world1: [
    { picture: 'broken', words: 'The Shattered Star once held every world together. Then someone in the shadows broke it!' },
    { picture: 'whisper', words: 'A tiny piece landed in {hero}’s hand. “Help me!” it whispered.' },
    { picture: 'gingerdread', words: '“My first big piece is in Candy World. But Lord Gingerdread is guarding it!”' },
  ],
  volcano: [
    { picture: 'hot', words: '{hero} won back the first piece! Then the tiny star began to glow red hot.' },
    { picture: 'volcano', words: '“The next piece is inside that volcano,” it whispered. “Follow me!”' },
    { picture: 'mallowmaw', words: 'But the shadow was watching. “Stop them, King Mallowmaw,” it hissed.' },
  ],
  sakura: [
    { picture: 'dark', words: 'Two pieces were safe. Then the tiny star went dark and fell asleep.' },
    { picture: 'petals', words: 'Only five magic petals from Sakura Valley could wake it up.' },
    { picture: 'ramen', words: 'Shogun Ramen had locked the great gate. And the shadow was getting closer...' },
  ],
};
/** JETT SHERBET becomes Jett. */
export const firstName = (h: HeroDef): string => h.name[0] + h.name.split(' ')[0].slice(1).toLowerCase();
export const storyFor = (level: string, h: HeroDef): Panel[] => (STORIES[level] ?? []).map((p) => ({ ...p, words: p.words.replaceAll('{hero}', firstName(h)) }));
/** Long captions get one sentence on each line, which is easier to read. */
export const twoLines = (s: string): string => (s.length > 60 ? s.replace(/([.!?]”?) (?=[A-Z“])/, '$1\n') : s);
