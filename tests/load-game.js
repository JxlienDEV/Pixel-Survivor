/* Runs game.js in Node. The game only needs a few browser features to start,
   so they are replaced with small stand-ins that draw and play nothing. */
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const file = path.join(__dirname, '..', 'game.js');
const code = fs.readFileSync(file, 'utf8');
const doNothing = () => {};

function fakeDrawing() {
  const drawing = { createRadialGradient: () => ({ addColorStop: doNothing }) };
  const methods = ['arc', 'beginPath', 'clearRect', 'drawImage', 'ellipse', 'fill', 'fillRect', 'fillText',
    'lineTo', 'moveTo', 'restore', 'rotate', 'save', 'scale', 'setTransform', 'stroke', 'strokeRect', 'translate'];
  for (const method of methods) drawing[method] = doNothing;
  return drawing;
}

// Remembers event handlers, so a test can call them like the browser would.
function fakeEvents() {
  const handlers = {};
  return {
    addEventListener(type, handler) {
      (handlers[type] = handlers[type] || []).push(handler);
    },
    send(type, event = {}) {
      for (const handler of handlers[type] || []) handler(event);
    },
  };
}

function fakeElement() {
  return {
    ...fakeEvents(),
    style: {},
    classList: { add: doNothing, remove: doNothing, toggle: doNothing },
    getContext: fakeDrawing,
    appendChild: doNothing,
    querySelector: fakeElement,
    querySelectorAll: () => [],
  };
}

/* Pass the storage of an earlier game to test what a page reload does. */
function loadGame(storage = new Map()) {
  const elements = {};
  const window = fakeEvents();
  let time = 0;
  let nextFrame = null;

  function getElement(id) {
    elements[id] = elements[id] || fakeElement();
    return elements[id];
  }

  vm.runInNewContext(code, {
    window,
    document: {
      ...fakeEvents(),
      getElementById: getElement,
      createElement: fakeElement,
      querySelectorAll: () => [],
    },
    localStorage: {
      getItem: (key) => (storage.has(key) ? storage.get(key) : null),
      setItem: (key, value) => storage.set(key, value),
      removeItem: (key) => storage.delete(key),
    },
    performance: { now: () => time },
    requestAnimationFrame: (callback) => { nextFrame = callback; },
  }, { filename: file });

  return {
    api: window.__ps,
    rules: window.__ps.rules,
    window,
    storage,
    click: (id) => getElement(id).send('click'),
    // The test decides when time passes: 60 frames are one second in the game.
    playFrames(count) {
      for (let i = 0; i < count; i++) {
        time += 1000 / 60;
        nextFrame(time);
      }
    },
  };
}

module.exports = { loadGame };
