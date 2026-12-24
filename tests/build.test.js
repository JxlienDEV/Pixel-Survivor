const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { buildPage, outFile } = require('../build.js');

test('the file in dist/ matches a fresh build', () => {
  // Not assert.equal, because it would print both pages when they differ.
  assert.ok(fs.readFileSync(outFile, 'utf8') === buildPage(), 'dist/ is outdated, run: npm run build');
});

test('the built page needs no other files', () => {
  const page = buildPage();
  assert.ok(!page.includes('href="style.css"'));
  assert.ok(!page.includes('src="game.js"'));
});
