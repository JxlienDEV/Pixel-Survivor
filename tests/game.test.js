const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadGame } = require('./load-game.js');

const SAVE_KEY = 'pixelSurvivors.save.v3';
const BEST_KEY = 'pixelSurvivors.best.v2';

function startGame(storage) {
  const game = loadGame(storage);
  game.click('primaryBtn');
  return game;
}

test('a new game starts in wave 1 with a pistol', () => {
  const { run, phase } = startGame().api;
  assert.equal(phase, 'wave');
  assert.equal(run.wave, 1);
  assert.equal(run.coins, 0);
  assert.equal(run.equipped.weapon.length, 1);
  assert.equal(run.equipped.weapon[0].defId, 'pistol');
});

test('a finished wave leads to the shop and then to the next wave', () => {
  const { api, click, playFrames } = startGame();
  api.godMode();
  api.skipToShop();
  playFrames(1);
  assert.equal(api.phase, 'collect');
  // The time to collect coins is 5 seconds.
  playFrames(5 * 60 + 5);
  while (api.phase === 'reward') click('rewardSellBtn');
  assert.equal(api.phase, 'shop');
  click('nextWaveBtn');
  assert.equal(api.phase, 'wave');
  assert.equal(api.run.wave, 2);
});

test('fusion turns two equal items into one of the next level', () => {
  const { api, rules } = startGame();
  api.give('pistol');
  const [pair] = rules.fusablePairs();
  rules.fuseItems(pair.slot, pair.a.uid, pair.b.uid);
  assert.equal(api.run.equipped.weapon.length, 1);
  assert.equal(api.run.equipped.weapon[0].lvl, 2);
  assert.equal(rules.fusablePairs().length, 0);
});

test('items of different or maximum level cannot be fused', () => {
  const { api, rules } = startGame();
  api.give('pistol', 2);
  api.give('uzi', rules.MAX_FUSE);
  api.give('uzi', rules.MAX_FUSE);
  assert.equal(rules.fusablePairs().length, 0);
});

test('armor blocks 75 percent of the damage at most', () => {
  const { api } = startGame();
  api.give('titan', 5);
  assert.equal(api.stats.armorRed, 0.75);
});

test('a saved game is the same after a page reload', () => {
  const first = startGame();
  first.api.run.wave = 7;
  first.api.run.level = 4;
  first.api.run.xp = 12;
  first.api.run.upgrades.damage = 3;
  first.api.coins(250);
  first.api.give('tesla', 3);
  first.api.give('goldring'); // give() also saves the game

  const { run } = startGame(first.storage).api;
  assert.equal(run.wave, 7);
  assert.equal(run.level, 4);
  assert.equal(run.xp, 12);
  assert.equal(run.coins, 250);
  assert.equal(run.upgrades.damage, 3);
  assert.deepEqual(Array.from(run.equipped.weapon, (item) => [item.defId, item.lvl]), [['pistol', 1], ['tesla', 3]]);
  assert.equal(run.equipped.ring[0].defId, 'goldring');
});

test('a broken or outdated save starts a new game', () => {
  const saves = ['not json', 'null', '{"v":2,"wave":9}', '{"v":3}',
    '{"v":3,"wave":5,"items":{}}', '{"v":3,"wave":5,"items":[null]}'];
  for (const save of saves) {
    const { run } = startGame(new Map([[SAVE_KEY, save]])).api;
    assert.equal(run.wave, 1, save);
  }
});

test('losing deletes the save and keeps the best wave', () => {
  const { api, storage, playFrames } = startGame();
  api.run.wave = 6;
  api.give('goldring');
  assert.ok(storage.has(SAVE_KEY));
  api.player.hp = 0;
  playFrames(1);
  assert.equal(api.phase, 'gameover');
  assert.ok(!storage.has(SAVE_KEY));
  assert.equal(storage.get(BEST_KEY), '6');
});

test('a chain reaction can kill many enemies in one frame', () => {
  const { api, playFrames } = startGame();
  api.godMode();
  api.run.upgrades.chainReaction = 3;
  api.spawn('walker', 10);
  for (const zombie of api.zombies) {
    zombie.x = api.player.x + 300;
    zombie.y = api.player.y;
    zombie.spawnT = 0;
    zombie.hp = 1;
  }
  // The last enemy burns to death first, and its explosion kills others.
  api.zombies[9].burn = { dps: 100, t: 1, tick: 0 };
  playFrames(1);
  assert.ok(api.zombies.length < 9);
});

test('the player stops when the window loses focus', () => {
  const { api, window, playFrames } = startGame();
  const start = api.player.y;
  window.send('keydown', { key: 'w', preventDefault() {} });
  playFrames(10);
  const moved = api.player.y;
  assert.ok(moved < start);
  // The browser does not report the release of a key in another window.
  window.send('blur');
  playFrames(10);
  assert.equal(api.player.y, moved);
});
