<div align="center">

# 🍭 Jett Sherbet and the Shattered Worlds ⚡

### One popping-candy ninja. A broken star. A whole lot of worlds to save.

### [▶️ PLAY IT NOW IN YOUR BROWSER](https://mimi-dev-code.github.io/jett-sherbet/)

![World 1](https://img.shields.io/badge/World_1-Candy_World-ff4fa8?style=for-the-badge)
![Phaser 3](https://img.shields.io/badge/Phaser-3-8a5cff?style=for-the-badge)
![TypeScript](https://img.shields.io/badge/TypeScript-5-35c6ff?style=for-the-badge)
![Image files in the game: 0](https://img.shields.io/badge/image_files_in_the_game-0-ffb52e?style=for-the-badge)

<img src="docs/screenshots/title.jpg" alt="Title screen: Jett Sherbet faces Lord Gingerdread under a doughnut moon" width="100%">

</div>

## 🌟 The story

The **Shattered Star** once held every world together. Then it broke, and its pieces fell into the hands of the
worst villains in the universe.

Now somebody fast, fearless and slightly fizzy has to get them back.

The first piece is in **Candy World**, where the rivers are strawberry syrup, the moon is a doughnut, and the
ruler is a very angry biscuit.

## 🥷 Meet Jett Sherbet

A popping-candy ninja with glowing fizz hair, a strawberry-lace scarf and a razor-sharp **lollipop blade**.

| 💪 Pros | 😬 Cons |
|---|---|
| Lightning fast | Only **3 hearts** |
| Double jump | The lollipop blade has a short reach |
| **Pop Dash**: explode forwards, straight through enemies | Goes **flat** afterwards: 2 seconds of being slow, with no double jump |

Collect stars and land hits to fill the **fizz bar**. When it's full, it's time to pop.

<div align="center"><img src="docs/screenshots/pop-dash.jpg" alt="Jett using Pop Dash" width="85%"></div>

## 🍬 World 1: Candy World

Race across the **Sugar Peaks**, over cake cliffs, wafer platforms and bouncy jellies.

- 🐻 **Gummies**: grumpy bears on patrol. Slash them, or jump on their heads.
- 🍋 **Sours**: spiky flying sweets with a terrible attitude.
- 🔮 **Sugar crystals**: pretty, purple and very sharp.
- 🍭 **Lollipop checkpoints**: touch one to save your place.
- ❤️ **Hidden hearts**: look up high!

<div align="center"><img src="docs/screenshots/sugar-peaks.jpg" alt="Jett leaping through the Sugar Peaks" width="85%"></div>

## 🍪 The boss: Lord Gingerdread

> *He was baked to rule. He was left in the oven too long.*

His crown is burnt sugar, and his weapon is a **candy cane sharpened into a spear**.

<div align="center"><img src="docs/screenshots/boss.jpg" alt="Lord Gingerdread raising his sharpened candy cane" width="85%"></div>

<details>
<summary><b>🤫 Stuck? Open this for his secrets</b></summary>

| Attack | The warning | What to do |
|---|---|---|
| **Cane Slash** | He raises his cane | Run away from him |
| **Cane Charge** | He crouches down | Get up on a platform. When his cane sticks, hits do **double damage** |
| **Gumdrop Bombs** | He swings his arm right back | Keep moving, and stand between the bombs |
| **Biscuit Slam** (only when furious) | He squashes down low | Move, then jump over the icing waves |

At half health he gets **furious** and faster, but a heart appears too.

</details>

## 🎮 Controls

| Action | Keyboard | Touchscreen |
|---|---|---|
| Move | `A` `D` or `←` `→` | `<` `>` |
| Jump (press again in the air to double jump) | `Space`, `W` or `↑` | JUMP |
| Attack | `J` or `X` | HIT |
| Pop Dash | `K` or `C` | POP |
| Pause | `P` or `Esc` | |
| Mute | `M` | |
| Full screen | `F` | Full screen button on the title screen |

## 📱 Put it on your home screen

Add the game to your home screen and it opens **full screen**, just like an app. It's free, with no app store needed.
First, open **[the game](https://mimi-dev-code.github.io/jett-sherbet/)** on your phone or tablet.

| 🍎 iPhone and iPad | 🤖 Android |
|---|---|
| 1. Open the game in **Safari** | 1. Open the game in **Chrome** |
| 2. Tap **Share** (the square with an arrow pointing up). Can't see it? Tap **•••** first | 2. Tap the **⋮** menu at the top right |
| 3. Scroll down and tap **Add to Home Screen**, then **Add** | 3. Tap **Add to Home screen**, then **Install** or **Add** |
| 4. Tap the **Jett Sherbet** icon | 4. Tap the **Jett Sherbet** icon |

Then **turn your device sideways** and play! 🍭

**Opened the link inside another app**, like Instagram or TikTok? Open it in Safari or Chrome first.
**On a computer?** Just press `F` for full screen.

## 🚀 Run the code on your computer

You need [Node.js](https://nodejs.org) 22 or newer. Download the code, open a terminal in its folder, then:

```bash
npm install
npm run dev
```

Open the link it shows you. Add `?play&boss` to the end to jump straight to Lord Gingerdread.

## 🗺️ The quest so far

- [x] Jett Sherbet, with the lollipop blade and Pop Dash
- [x] World 1: Candy World
- [x] Lord Gingerdread boss fight
- [x] Checkpoints, best times and touch controls
- [ ] World 2: **???**
- [ ] A map for choosing worlds
- [ ] More heroes, more villains, more pieces of the star

## 🛠️ How it's made

There are **no image or sound files** in the game. Every character, castle and sprinkle is painted with code, and
the music and sound effects are made live while you play.

| File | What it does |
|---|---|
| `src/config.ts` | Speeds, jump heights, hearts and boss health. Great for experimenting! |
| `src/level.ts` | The level map |
| `src/art.ts` | Paints all the pictures |
| `src/rigs.ts` | Makes Jett and Gingerdread move |
| `src/boss.ts` | The boss's brain |
| `src/game.ts` | Runs the game |
| `src/audio.ts` | Music and sound effects |
| `tests/` | Checks the movement, and that every platform can be reached |

`npm test` runs the checks, and `npm run build` makes a version ready for the web.

## 💜 Thanks

Inspired by [**The Six Heroes**](https://github.com/brooklynkray/the-six-heroes). Go and play it!
Built with [Phaser](https://phaser.io), [TypeScript](https://www.typescriptlang.org) and [Vite](https://vite.dev), with help from Claude.

## 🔒 Licence

Copyright (c) 2026 mimi-dev-code. **All rights reserved.** Play it and share the link as much as you like, but please
don't copy, re-upload, sell or reuse the game, its characters, art, music or code. See [LICENSE](LICENSE).

<div align="center">

**Stay fizzy.** ⚡🍭

</div>
