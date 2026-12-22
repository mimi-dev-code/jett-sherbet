/** Everyone you can play as. Each hero is great at something and bad at something else. */
export type HeroId = 'jett' | 'luna' | 'pip' | 'bruno';
export interface HeroDef {
  id: HeroId; name: string; title: string; color: number; css: string; scarf: [number, number, number];
  speed: number; jump: number; doubleJump: number;
  /** Seconds between attacks, and the damage of each one. */
  cooldown: number; damage: number;
  /** Melee heroes have a reach. Wand heroes shoot balls instead. */
  reach: number; wand: null | { ball: 'orb-luna' | 'orb-pip'; speed: number; turn: number; freeze: number };
  special: string; pros: [string, string]; cons: [string, string];
}
export const HEROES: HeroDef[] = [
  { id: 'jett', name: 'JETT SHERBET', title: 'Popping-candy ninja', color: 0x4df3ff, css: '#7df3ff', scarf: [0xa80f52, 0xff3f86, 0xff9cc4], speed: 400, jump: 860, doubleJump: 760, cooldown: 0.3, damage: 1, reach: 92, wand: null, special: 'POP DASH', pros: ['Fastest hero', 'Dashes through enemies'], cons: ['Has to get up close', 'Short blade'] },
  { id: 'luna', name: 'LUNA FLOSS', title: 'Candyfloss wizard', color: 0xff8fe0, css: '#ff9fe4', scarf: [0x5a2aa8, 0x9a62f0, 0xd9c0ff], speed: 355, jump: 850, doubleJump: 780, cooldown: 0.5, damage: 1, reach: 0, wand: { ball: 'orb-luna', speed: 720, turn: 6, freeze: 0 }, special: 'FLOSS STORM', pros: ['Wand with aim assist', 'Attacks from far away'], cons: ['Slower attacks', 'Not very quick'] },
  { id: 'pip', name: 'PIP POPSICLE', title: 'Ice-lolly wizard', color: 0x8ff0ff, css: '#a8f4ff', scarf: [0x1a5a9a, 0x3fb4f0, 0xd0f6ff], speed: 370, jump: 850, doubleJump: 760, cooldown: 0.48, damage: 1, reach: 0, wand: { ball: 'orb-pip', speed: 690, turn: 6, freeze: 1.8 }, special: 'BLIZZARD', pros: ['Wand with aim assist', 'Freezes enemies'], cons: ['Weak up close', 'Snowballs fly a bit slower'] },
  { id: 'bruno', name: 'BRUNO BRITTLE', title: 'Toffee heavyweight', color: 0xffb84d, css: '#ffc968', scarf: [0x1a6a4a, 0x35c98a, 0xb8ffdc], speed: 335, jump: 825, doubleJump: 760, cooldown: 0.5, damage: 2, reach: 104, wand: null, special: 'TOFFEE QUAKE', pros: ['Double damage hammer', 'Quake hits all around'], cons: ['Slowest runner', 'Lowest jump'] },
];
export const heroById = (id: string | null | undefined): HeroDef => HEROES.find((h) => h.id === id) ?? HEROES[0];
