export type Moment = 'start' | 'hit' | 'hurt' | 'check' | 'secret' | 'danger' | 'clue' | 'boss' | 'stuck' | 'low' | 'bored' | 'petal' | 'awake' | 'power' | 'ice' | 'icicle' | 'mini' | 'igloo' | 'free' | 'gate' | 'hue' | 'dull';
/** Short, funny things she says. She never says the same one twice in a row. */
export const CHAT: Record<Moment, string[]> = {
  start: ['Ooh, where are we?', 'Adventure time!', 'I call the front!'], hit: ['Nice one!', 'Bonk!', 'He started it!', 'Do that again!'], hurt: ['Ouch! You okay?', 'Hey! That\'s MY friend!', 'Rude!'], check: ['Safe! Phew.', 'Ooh, a lollipop!', 'Snack break?'], secret: ['Psst! Over there!', 'I see something shiny!', 'Secret alert!'], danger: ['I\'ll be... behind you.', 'You go first!', 'Eek!'],
  hue: ['Ooh! I remember that one!', 'So THAT\'S what was missing!', 'Pretty! More, more!'], dull: ['We missed a colour!', 'Something is still grey...'],
  clue: ['Did that... blink?', 'Is somebody watching us?', 'That shadow is going the WRONG way.'], boss: ['You can do it!', 'That\'s a BIG one!', 'I\'m helping! With shouting!'], stuck: ['Now! ATTACK!', 'Quick! Go go go!'], low: ['Careful! Last heart!'], bored: ['Are we having a nap?', 'La la laaa...', 'Do stars need shoes?'], petal: ['mmf... pretty...', 'zzz... five more minutes...', 'zzz... stop tickling...', 'zzz... is it morning...'], awake: ['I\'m up! I\'m UP!'], power: ['Ooh, sparkly!', 'Can I have one?'], ice: ['Wheeee! It\'s SLIPPERY!'], icicle: ['Look UP! Icicles!'], free: ['You\'re free! Go get cosy!', 'Brrr! Poor little scoop!', 'Who wants a hug?'], gate: ['Somebody is still frozen!'], igloo: ['Somebody LIVES in there!', 'Hello, tiny person!'], mini: ['That snow cone is ENORMOUS!'],
};
/** Three glimpses of Bitter in every level. x and y are in tiles. */
export interface Clue { kind: 'window' | 'shadow' | 'smoke'; x: number; y: number }
export const CLUES: Record<string, Clue[]> = {
  world1: [{ kind: 'window', x: 27.5, y: 11 }, { kind: 'smoke', x: 68.5, y: 10 }, { kind: 'shadow', x: 135, y: 12 }],
  volcano: [{ kind: 'window', x: 23, y: 11 }, { kind: 'smoke', x: 80, y: -20 }, { kind: 'shadow', x: 118, y: -9 }],
  sakura: [{ kind: 'window', x: 59.5, y: 12 }, { kind: 'smoke', x: 151, y: 12 }, { kind: 'shadow', x: 307, y: 12 }],
  frost: [{ kind: 'window', x: 72.4, y: 10 }, { kind: 'smoke', x: 141, y: -11 }, { kind: 'shadow', x: 281, y: 12 }],
  dark: [{ kind: 'window', x: 54.2, y: 12 }, { kind: 'smoke', x: 141.5, y: 12 }, { kind: 'shadow', x: 345, y: 11 }],
};
