'use strict';
// Loads the whole game in Node, with a stand-in for the page, so its rules can be tested without a browser.
// The scripts and their order come from index.html.
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..');

const context2d = () => new Proxy({}, {
  get: (o, k) => {
    if (k in o) return o[k];
    if (k === 'getImageData' || k === 'createImageData') return (a, b, w, h) => ({ data: new Uint8ClampedArray(4 * (w || a) * (h || b)) });
    if (k === 'measureText') return () => ({ width: 10 });
    return () => ({ addColorStop() {} });
  },
  set: (o, k, v) => { o[k] = v; return true; },
});

function element(tag = 'div') {
  const kids = [], cls = new Set(), listeners = {};
  const own = {
    tagName: tag.toUpperCase(), style: {}, dataset: {}, childNodes: kids, children: kids, innerHTML: '', textContent: '', value: '', width: 300, height: 150, listeners,
    classList: {
      add: c => cls.add(c), remove: c => cls.delete(c), contains: c => cls.has(c),
      toggle: (c, on = !cls.has(c)) => { if (on) cls.add(c); else cls.delete(c); return on; },
    },
    addEventListener: (ev, fn) => { (listeners[ev] = listeners[ev] || []).push(fn); },
    appendChild: k => { kids.push(k); k.remove = () => own.removeChild(k); return k; },
    removeChild: k => { const i = kids.indexOf(k); if (i >= 0) kids.splice(i, 1); return k; },
    querySelector: () => element(), querySelectorAll: () => [], closest: () => null, matches: () => false, getAttribute: () => null,
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 300, height: 150, right: 300, bottom: 150 }),
    getContext: context2d,
  };
  return new Proxy(own, {
    get: (o, k) => k in o ? o[k] : k === 'firstChild' ? kids[0] || null : typeof k === 'symbol' ? undefined : () => {},
    set: (o, k, v) => { o[k] = v; return true; },
  });
}

// store: what localStorage holds. main.js (the loop) is left out: tests call G.step() themselves.
module.exports = (store = {}) => {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const byId = {}, document = element('document'), win = element('window'), none = () => {};
  for (const [, id] of html.matchAll(/ id="([^"]+)/g)) byId[id] = element();   // what index.html holds from the start
  Object.assign(document, {
    hidden: false, body: element('body'), head: element('head'), documentElement: element('html'), activeElement: element('body'), createElement: element,
    getElementById: id => byId[id] || null,
    querySelector: s => /^#[\w-]+$/.test(s) ? byId[s.slice(1)] || (byId[s.slice(1)] = element()) : element(),
  });
  const window = {
    document, console, performance, innerWidth: 390, innerHeight: 844, devicePixelRatio: 1, listeners: win.listeners,
    location: { hash: '', reload: none }, navigator: {}, addEventListener: win.addEventListener,
    requestAnimationFrame: none, setInterval: none, setTimeout: none, clearTimeout: none, clearInterval: none,
    matchMedia: () => ({ matches: false, addEventListener: none }), Image: function () { return element('img'); },
    alert: none, confirm: () => true, prompt: () => null,
    localStorage: { getItem: k => k in store ? store[k] : null, setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } },
  };
  window.window = window;
  // All scripts run as one function that gets the stand-ins by name. A separate vm context would look up every
  // Math and Array through a slow path, and building the world would take minutes.
  const files = [...html.matchAll(/<script src="([^"?]+)/g)].map(m => m[1]).filter(f => f !== 'js/main.js'), names = Object.keys(window);
  const code = files.map(f => `\n// ${f}\n` + fs.readFileSync(path.join(root, f), 'utf8')).join('\n;').replace('window.G =', 'var G = window.G =');
  vm.compileFunction(code, names, { filename: 'game.js' })(...names.map(k => window[k]));
  const G = window.G;
  G.buildWorld(); G.addBossSpawns(); G.addHuntTiers(); G.addQuestGivers(); G.addLoreSites(); G.ship.addShipwright();   // the same order as boot() in main.js
  return { G, store, document, window, start: () => { const save = G.load(); if (!save) G.newPlayer(); G.spawnMonsters(); return save; } };
};
