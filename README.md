# Kingdom Defense

**Play: https://kingdom-defense-mu.vercel.app**

A funny medieval tower defense for phones, played sideways. Ten stages, six tower families with twelve ultimate forms, fifteen kinds of monsters, three bosses and one gate to protect. Progress is kept in `localStorage`, and once opened the game also runs without a connection.

Plain ES modules and Canvas 2D. No dependencies and no build step. Every picture and every sound is made by code when the game starts.

## Stages

| # | Stage | Roads | Waves | Hearts | Three stars | Start gold | New |
|---|---|---|---|---|---|---|---|
| 1 | Border Meadow | 1 | 6 | 20 | 17 left | 210 | Archers, Barracks, Militia |
| 2 | Toll Bridge | 1 | 8 | 20 | 17 left | 220 | Mages, Meteor Shower |
| 3 | Mill Crossing | 2 | 9 | 18 | 16 left | 270 | Cannons, tier 3 |
| 4 | Whispering Woods | 1 | 10 | 18 | 16 left | 290 | Frost Tower |
| 5 | Goblin King's Camp | 2 | 11 | 20 | 17 left | 370 | Alchemist, ultimate forms, first boss |
| 6 | Frozen Pass | 1 | 12 | 16 | 14 left | 350 | Deep Freeze |
| 7 | Frostbite Lake | 2 | 12 | 18 | 16 left | 480 | Slime King |
| 8 | Knights' Graveyard | 2 | 13 | 15 | 13 left | 370 | |
| 9 | River of Fire | 2 | 14 | 12 | 11 left | 480 | |
| 10 | Dragon's Throne | 3 | 15 | 25 | 22 left | 520 | Fire Dragon |

Two stars need half the hearts, one star needs a pulse. Stars buy permanent upgrades, and there are never enough for all of them.

## What gets through costs hearts

| Hearts | Monsters |
|---|---|
| 1 | Goblin, Skeleton, Wolf, Imp, Bat, Slimelet, Spiderling |
| 2 | Orc, Gargoyle, Shaman, Graveyard Ghost, Slime |
| 3 | Dark Knight, Snow Troll, Spider Mother, Necromancer |
| 4 | Big Slime, however often it has split |
| 5 | Ogre |
| 10, 12, 20 | Goblin King, Slime King, Fire Dragon |

## Towers

| Family | Good at | Cost of tiers 1 to 3 | Tier 4, pick one |
|---|---|---|---|
| Archer Tower | Speed, flyers | 70, 100, 150 | Sniper Nest or Ranger Lodge |
| Barracks | Holding the road | 70, 100, 150 | Holy Knights or Berserkers |
| Mage Tower | Armor | 100, 150, 220 | Beam Spire or Chicken Hex |
| Cannon | Crowds | 120, 180, 260 | Big Mortar or Flame Thrower |
| Frost Tower | Slowing everyone | 90, 130, 190 | Blizzard or Ice Lance |
| Alchemist | Poison on the road | 100, 150, 220 | Acid Brewer or Gold Brewer |

Gold comes from monsters and from calling the next wave early. Selling a tower pays back 70%.

## Run it

Needs Node 20 or newer.

```bash
npm start
```

Then open http://localhost:5173.

| Command | What it does |
|---|---|
| `npm test` | Rules, stages, saving and the offline file list. No browser needed. |
| `npm run e2e` | Plays the game by tapping on pretend phones and a tablet. Needs Playwright with Chromium. |
| `npm run balance` | Three kinds of pretend players play every stage and print how it went. |
| `npm run sw` | Rebuilds the offline file list. Run it after any change in `public/`. |
| `npm run icons` | Repaints the app icons. Needs Playwright. |

## Where things are

```
public/js/data/     every number and every word about towers, monsters, stages, spells
public/js/sim/      the rules, without a single line about drawing
public/js/render/   the brushes, terrain, sprites and effects
public/js/ui/       screens, menus, tutorial
public/js/core/     saving, sound, songs, screen size, random numbers
tools/              local server, balance bots, icon and offline builders
tests/              node --test, plus the browser suite
```

To change the difficulty, edit `public/js/data/`, then compare `npm run balance` with these goals:

| Stages | Random placement wins | Careful player wins |
|---|---|---|
| 1 to 3 | 80% or more | always |
| 4 to 7 | 25 to 70% | nearly always |
| 8 to 10 | 20% or less | 70% or more |

## Put it online

`public/` is a static site and works on any host with https. `vercel.json` has the settings for Vercel. Each deploy rebuilds `sw.js`. The first time a player opens the game after a deploy, the stored version still runs while the new one downloads. The time after that they get the new one, with their save intact.

The live game is the Vercel project `kingdom-defense`. It is not connected to this repository yet: its build clones the repository at one fixed commit, so a push does not change the live game. To make every push go live, give Vercel's GitHub app access to this repository and connect it under the project's Git settings.

On an iPhone, Safari and the installed app keep separate saves, so it is best to add the game to the home screen before the first battle.

## Credits

Fonts: [Skranji](https://fonts.google.com/specimen/Skranji) and [Nunito](https://fonts.google.com/specimen/Nunito), both under the SIL Open Font License, see `public/fonts/OFL.txt`.
