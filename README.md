# Pixel Survivors

[![Tests](https://github.com/JxlienDEV/Pixel-Survivor/actions/workflows/test.yml/badge.svg)](https://github.com/JxlienDEV/Pixel-Survivor/actions/workflows/test.yml)

A zombie survival game for the browser, written in plain JavaScript.

**[Play the live demo](https://jxliendev.github.io/Pixel-Survivor/)**

The interface of the game is in German, and so are the comments in the game code.

![The player stands in a green acid puddle between several zombies. Two of them have a golden ring, which marks stronger enemies.](docs/gameplay.png)

![The shop after wave 9 with six items, their values and prices.](docs/shop.png)

## Features

- Endless waves with 8 types of enemies that appear step by step
- A boss in every fifth wave, 4 different ones in turn
- 69 items in 4 rarities: 24 weapons, 12 armors, 15 rings, 9 shields and 9 pets
- Two equal items can be fused into a stronger one
- 11 upgrades for single values and 8 talents with special effects
- Works with mouse, touch and keyboard
- Saves the game in the browser
- No dependencies, and the game loads no image or audio files

## Controls

| Input | Action |
|---|---|
| Drag anywhere on the field | Walk |
| WASD or arrow keys | Walk |
| Pause button at the top right | Pause, sound on or off, quit |

Weapons fire on their own at the nearest enemy in range.

## How a run works

1. Survive until all enemies of the wave are defeated.
2. Collect the coins. After 5 seconds the rest is added automatically.
3. Take or sell one random item for every level you gained.
4. Buy, fuse or sell items and upgrades in the shop, then start the next wave.

From wave 6 on, some enemies are elites. They have 2.4 times the health, drop three times the coins and stand in a golden ring. Bosses get faster and attack more often when their health falls below 38 percent.

The game is saved during a run and after every purchase. After a reload the current wave starts again, even if you were already in the shop. Level rewards that you have not taken or sold yet are lost. A save is deleted when you lose, only the best wave is kept.

## Run it locally

```
git clone https://github.com/JxlienDEV/Pixel-Survivor.git
```

Then open `index.html` in a browser. There is nothing to install.

To get the whole game as one HTML file, open `dist/pixel-survivors.html`. After a change in the code, build that file again with [Node.js](https://nodejs.org) 22 or newer:

```
npm run build
```

## How it is built

| File | Job |
|---|---|
| `index.html` | The page with the menus and the shop |
| `style.css` | The look of the menus and the display during the game |
| `game.js` | Game rules, drawing, sound and controls |
| `build.js` | Puts the three files into `dist/pixel-survivors.html` |
| `tests/` | Tests for the rules, the saves and the build |

- **Game loop:** The browser calls `frame()` before it draws the next picture. The function moves everything by the time that has passed and then draws the scene on a canvas. One step is 0.05 seconds at most, so nothing jumps after a delay.
- **Graphics:** The figures are stored as text patterns in `game.js`, one letter per pixel. At the start they are drawn once and then reused. The map is generated anew for every run.
- **Sound:** All sounds and the music are generated with the Web Audio API.
- **Fusion:** Every fusion adds 45 percent of the base value to the damage and the bonuses of an item. Drawbacks stay the same. An item can be fused up to +4.
- **Saves:** The game is stored as JSON in the `localStorage` of the browser. A save that cannot be read or comes from an older version is ignored.

## Tests

```
npm test
```

The tests load `game.js` in Node.js with small stand-ins for the browser features. They also check that the file in `dist/` is up to date. GitHub Actions runs them on every push to `main` and on every pull request.

## License

[MIT](LICENSE)
