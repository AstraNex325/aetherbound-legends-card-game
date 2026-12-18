[![competition](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/AstraNex325/aetherbound-legends-card-game/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/AstraNex325/aetherbound-legends-card-game/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

# Aetherbound Legends — 9 modes · 16 rivals · 4 bosses · 128 cards · 10 relics · 10 terrain · 21 keywords

A complete card-duelling odyssey that plays offline in desktop Chrome with
keyboard and mouse: **9 modes · 16 rivals · 4 bosses · 128 cards
(88 creatures, 20 spells, 10 relics, 10 terrain) · 8 factions · 21 keywords
· 10 lethal puzzles · 15 achievements**, with shifting weather, living
terrain, relics, combo and resonance chains:
reduce the rival hero to 0 life before yours falls. Everything is procedural
— DOM/CSS art and WebAudio oscillator sound, no network requests, no
external assets.

Open `game/index.html` in a browser (or serve `game/` with any static
server) and play. `MAKEFUN_OUTPUT_DIR=out node main.ts` copies `game/` and
`screenshots/` to `out/` and writes `out/dossier.json`.

## Nine modes

- **Campaign Odyssey** — 4 acts (Ember Wastes, Drowned Court, Verdant
  Wilds, Shattered Sky), 16 named rivals, 4 bosses with real mechanics:
  the Cinder Tyrant scorches you and summons imps, the Drowned Queen heals
  behind her guard, the Verdant Colossus grows his whole board, and the
  Sky Warden bends the weather every round and enrages below half health.
  Earn up to 3 stars per rival and unlock the road onward.
- **Draft Arena** — a roguelike run: pick 1 of 3 eighteen times (mana curve
  and faction mix shown while you pick), attune a relic, then brave battle /
  rest / shop nodes with health carrying between fights. Three losses end
  the run; nine wins crown you Arena Champion.
- **Sealed Vault** — crack 6 packs, inspect your 30-card pool, claim one of
  three legendaries, forge the deck and duel a rival vault.
- **Daily Duel** — a date-seeded rival, weather and deck, identical for
  every legend on a given day.
- **Endless Waves** — escalating rivals under a running score; surviving a
  wave mends you into the next.
- **Lethal Puzzles** — 10 set boards with a set hand and one turn to find
  the exact kill (Guard walls, Pierce, Combo, Resonance, Venom, Blizzard…).
- **Tournament of Legends** — an 8-name bracket: quarter-final, semi-final,
  and a weather-bent final on the Legion Forge. One Grand Champion.
- **Survival** — your health carries between rounds; choose a boon (mend,
  relic, or a new epic for your deck) after every victory and go deep.
- **Two-Player Hotseat** — pass-and-play on one keyboard, with a privacy
  screen hiding each hand between turns.

## The card pool

128 cards across 8 factions (Ember, Tide, Verdant, Storm, Umbral, Radiant,
Frost, Iron) plus Neutral: 88 creatures, 20 spells, 10 relics and 10
terrain cards, in 4 rarities with gold-foil legendaries. 21 keywords —
Guard, Rush, Swift, Shield, Venom, Lifesteal, Pierce, Ward, Echo, Surge,
Fury, Stealth, Thorns, Regenerate, Frostbite, Inspire, Combo, Resonance,
Aegis, Relic, Terrain — plus 8 hero powers, 6 weathers that shift as rounds
pass, and a codex/collection that fills as you meet cards in battle.
Achievements, lifetime stats and all progression persist in localStorage.

## Controls

Click a glowing card to play it (targeted cards then ask for a target),
click a glowing creature then its victim to attack, click your hero power
to use it, and End Turn when spent. Keys: `1`–`9` play hand cards, `E` end
turn, `Esc` cancel, `H` help. Sound is WebAudio oscillators with a mute
toggle; the game makes no network requests and needs no build step.

## Layout

- `game/` — the static game (`index.html`, `styles.css`, `src/` ES modules:
  data, engine, AI, render, audio, main).
- `main.ts` + `vendor/makefun-game.ts` — the kit hand-in program; writes
  `dossier.json` beside the copied game and screenshots.
- `screenshots/` — four real renders: the Sky Warden boss battle, the
  nine-mode lobby, the Tournament final, and a Verdant victory.
