const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadGame } = require('./load-game.js');

const { rules } = loadGame();
const item = (id) => rules.ITEM_LIST.find((entry) => entry.id === id);

// 0.1 + 0.2 is not exactly 0.3 in JavaScript, so decimals are compared with a small tolerance.
function assertClose(actual, expected) {
  assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} should be ${expected}`);
}

test('every fusion level adds 45 percent of the base value', () => {
  [1, 1.45, 1.9, 2.35, 2.8].forEach((expected, i) => assertClose(rules.fuseMul(i + 1), expected));
  assert.equal(rules.fuseMul(undefined), 1);
  assert.equal(rules.MAX_FUSE, 5);
});

test('fusion raises weapon damage but not the fire rate', () => {
  const pistol = rules.weaponStats(item('pistol'), 3);
  assertClose(pistol.damage, 11 * 1.9);
  assert.equal(pistol.rate, 2.3);
  assert.equal(pistol.fx, null);
});

test('fusion also raises weapon effects', () => {
  const launcher = rules.weaponStats(item('launcher'), 2);
  assertClose(launcher.fx.explode.damage, 58 * 1.45);
  assertClose(launcher.fx.explode.radius, 48 * 1.12);
  // Lightning weapons get one more jump from the third level on.
  assert.equal(rules.weaponStats(item('tesla'), 2).fx.chain.jumps, 2);
  assert.equal(rules.weaponStats(item('tesla'), 3).fx.chain.jumps, 3);
});

test('fusion raises bonuses and leaves drawbacks unchanged', () => {
  const plate = rules.itemMods(item('plate'), 2);
  assertClose(plate.armor, 20 * 1.45);
  assert.equal(plate.moveSpeed, -7);
});

test('upgrades start at their base price and get more expensive', () => {
  const damage = rules.UPGRADES.find((upgrade) => upgrade.key === 'damage');
  assert.deepEqual([0, 1, 2].map((level) => rules.upgradeCost(damage, level)), [16, 20, 25]);
  const thorns = rules.TALENTS.find((talent) => talent.key === 'thorns');
  assert.deepEqual([0, 1, 2].map((level) => rules.talentCost(thorns, level)), [55, 110, 220]);
});

test('every level needs more XP than the one before', () => {
  assert.equal(rules.xpForLevel(1), 18);
  assert.equal(rules.xpForLevel(10), 165);
  for (let level = 1; level < 100; level++) {
    assert.ok(rules.xpForLevel(level + 1) > rules.xpForLevel(level), `level ${level}`);
  }
});

test('every fifth wave is a boss wave', () => {
  for (let wave = 1; wave <= 20; wave++) {
    assert.equal(rules.waveConfig(wave).isBoss, [5, 10, 15, 20].includes(wave), `wave ${wave}`);
  }
});

test('waves get harder but stay inside their limits', () => {
  assert.equal(rules.waveConfig(1).totalToSpawn, 14);
  assert.equal(rules.waveConfig(5).eliteChance, 0);
  assert.equal(rules.waveConfig(6).eliteChance, 0.05);
  for (let wave = 1; wave < 100; wave++) {
    const now = rules.waveConfig(wave);
    const next = rules.waveConfig(wave + 1);
    assert.ok(next.totalToSpawn > now.totalToSpawn && next.hpBase > now.hpBase, `wave ${wave}`);
    assert.ok(now.spawnInterval >= 0.14 && now.eliteChance <= 0.2, `wave ${wave}`);
  }
});

test('all item definitions are valid', () => {
  const ids = new Set();
  for (const entry of rules.ITEM_LIST) {
    assert.ok(!ids.has(entry.id), `${entry.id} exists twice`);
    ids.add(entry.id);
    assert.ok(entry.name && entry.icon, entry.id);
    assert.ok(entry.slot in rules.SLOT_CAPS, `${entry.id} has an unknown slot`);
    assert.ok(entry.rarity in rules.RARITY_NAMES, `${entry.id} has an unknown rarity`);
    assert.ok(entry.price > 0, `${entry.id} has no price`);
    for (const stat of Object.keys(entry.mods)) {
      assert.ok(stat in rules.STAT_INFO, `${entry.id} changes the unknown stat ${stat}`);
    }
    // Only weapons and pets can shoot.
    assert.equal(Boolean(entry.weapon), entry.slot === 'weapon', entry.id);
    assert.equal(Boolean(entry.pet), entry.slot === 'pet', entry.id);
    if (entry.weapon) assert.ok(entry.weapon.sfx in rules.WEAPON_SFX, `${entry.id} has no sound`);
  }
});

test('the numbers in the README are correct', () => {
  const count = (slot) => rules.ITEM_LIST.filter((entry) => entry.slot === slot).length;
  assert.equal(rules.ITEM_LIST.length, 69);
  assert.deepEqual(['weapon', 'armor', 'ring', 'shield', 'pet'].map(count), [24, 12, 15, 9, 9]);
  assert.equal(Object.keys(rules.Z_TYPES).length, 8);
  assert.equal(rules.BOSSES.length, 4);
  assert.equal(rules.UPGRADES.length, 11);
  assert.equal(rules.TALENTS.length, 8);
});
