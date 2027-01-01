'use strict';
// Small tests for the rules that matter most. Run: node tests/run.js
const assert = require('assert'), load = require('./load.js');
const plain = v => JSON.parse(JSON.stringify(v === undefined ? null : v));
let failed = 0;
const test = (name, fn) => {
  try { fn(); console.log('ok   ' + name); } catch (e) { failed++; process.exitCode = 1; console.log('FAIL ' + name + '\n     ' + String(e.stack).split('\n').slice(0, 12).join('\n     ')); }
};
const game = load(), { G, store } = game;
const max = p => { for (const s of G.SKILLS) p.skills[s] = G.XP_TABLE[99]; p.hp = 99; };
const fresh = () => { delete store[G.SAVE_KEY]; game.start(); return G.player; };

test('a new character can walk and the world keeps ticking', () => {
  const p = fresh(); let moved = false;
  for (let d = 2; d < 8 && !moved; d++) { G.walkTo(p.x + d, p.y); const x = p.x; for (let i = 0; i < 20; i++) G.step(); moved = p.x !== x; }
  assert(moved);
});

test('items are never lost or doubled between pack and bank', () => {
  const p = fresh(); p.inv.fill(null);
  const id = Object.keys(G.ITEMS).find(k => !G.ITEMS[k].stack && G.noteOf(k)); p.bank = { [id]: 40 };
  assert.equal(G.withdraw(id, 99), 28); assert.equal(p.bank[id], 12);
  assert.equal(G.withdraw(id, 5), 0); assert.equal(p.bank[id], 12);
  G.depositAll(); assert.equal(p.bank[id], 40);
  G.withdraw(id, 40, true); assert.equal(G.invFree(), 27);
  G.depositAll(); assert.deepEqual(plain(p.bank), { [id]: 40 });
});

test('banking worn gear keeps every arrow', () => {
  const p = fresh(), arrows = Object.keys(G.ITEMS).find(k => G.ITEMS[k].slot === 'ammo'), sword = p.equip.weapon;
  p.equip.ammo = arrows; p.ammoQty = 250; p.bank = {};
  G.depositWorn(); assert.deepEqual(plain(p.bank), { [sword]: 1, [arrows]: 250 }); assert.equal(p.ammoQty, 0);
});

test('a save loads back the same',() => {
  const p = fresh(); max(p); p.coins = 1234; p.lodestones.push('Haymere'); G.step();
  G.save(); game.start(); G.save();   // twice: settings a new character has not touched get their defaults on loading
  const a = JSON.parse(store[G.SAVE_KEY]).player;
  game.start(); G.save(); const b = JSON.parse(store[G.SAVE_KEY]).player;
  for (const k in a) assert.deepEqual(b[k], a[k], k);
});

test('an old save without the newer parts still loads, and proves what it can', () => {
  const p = fresh(); max(p); p.coins = 77; p.lodestones.push('Haymere'); p.quests = { feast: { s: -1, n: 0 } }; p.clog.c['mob:grimtusk'] = 2;
  G.save(); const d = JSON.parse(store[G.SAVE_KEY]);
  for (const k of ['tasks', 'goals', 'pets', 'tut', 'qtrack', 'offers', 'boxes', 'toolbelt']) delete d.player[k];
  store[G.SAVE_KEY] = JSON.stringify(d);
  const save = game.start(), T = G.tasks;
  assert.equal(G.player.coins, 77); assert.equal(save.newTasks, true);
  for (const id of ['go:Haymere', 'quest:feast', 'kill:grimtusk']) assert(T.isDone(T.BY_ID[id]), id);
  assert(!T.isDone(T.BY_ID['quest:cinders']));
});

test('every region task has a place to do it, in its own land', () => {
  fresh(); const T = G.tasks, bad = [];
  assert.equal(new Set(T.ALL.map(t => t.id)).size, T.ALL.length);
  for (const t of T.ALL) {
    const at = T.where(t); if (!at) { bad.push(t.id + ' nowhere'); continue; }
    const land = T.landAt(at.x, at.y);
    if (t.kind !== 'quest' && land !== t.region) bad.push(`${t.id} in ${land}`);
  }
  assert.deepEqual(bad, []);
});

test('doing a region task counts it', () => {
  const p = fresh(), T = G.tasks, bad = []; max(p);
  for (const id in G.ITEMS) if (G.canBelt(id) && !p.toolbelt.includes(id)) p.toolbelt.push(id);
  const supplies = () => {
    p.inv.fill(null); p.hp = 99;
    for (const s of Object.values(G.SPOTS)) if (s.bait && !G.invCount(s.bait)) G.invAdd(s.bait, 50);
  };
  for (const t of T.ALL) {
    if (['quest', 'go', 'kill', 'sail'].includes(t.kind)) continue;
    const o = T.where(t); let spot = null, last = '';
    for (const [dx, dy] of [[0, 1], [1, 0], [0, -1], [-1, 0], [1, 1], [-1, 1], [1, -1], [-1, -1]]) if (!spot && G.walkable(o.x + dx, o.y + dy)) spot = { x: o.x + dx, y: o.y + dy };
    if (!spot) { bad.push(t.id + ' out of reach'); continue; }
    Object.assign(p, { path: [], action: null, teleporting: null, stunUntil: 0 });
    const msg = G.msg; G.msg = m => { last = m; };
    let ok = false;
    for (let i = 0; i < 800 && !ok; i++) {
      if (i % 20 === 0) { supplies(); if (t.kind === 'altar') for (const [id, q] of Object.entries(G.RECIPE_BY_ID['rc_' + o.type].inputs)) G.invAdd(id, q * 5); p.x = p.px = spot.x; p.y = p.py = spot.y; }
      if (!p.action) { o.depleted = false; G.interact(o); }
      G.step(); ok = T.isDone(t) || p.tasks.c[t.id] > 0;
    }
    G.msg = msg;
    if (!ok) bad.push(`${t.id} (${last})`);
  }
  assert.deepEqual(bad, []);
});

test('kills and boat trips count, and each finished tier gives its perk', () => {
  const p = fresh(), T = G.tasks; max(p);
  G.killCredit('grimtusk'); G.step(); assert(T.isDone(T.BY_ID['kill:grimtusk']));
  p.coins = 1e6;
  const r = G.ROUTES.find(r => [r.a, r.b].some(i => T.kingdomAt(G.DOCKS[i].land.x, G.DOCKS[i].land.y).id === 'kelp'));
  const kelpA = T.kingdomAt(G.DOCKS[r.a].land.x, G.DOCKS[r.a].land.y).id === 'kelp';
  assert(G.sail(G.DOCKS[kelpA ? r.b : r.a], r)); G.step(); assert(T.isDone(T.BY_ID['sail:any@kelp']));
  for (let i = 0; i < 2000 && p.sailing; i++) G.step(); assert(!p.sailing);

  Object.assign(p, { x: G.SPAWN.x, y: G.SPAWN.y }); const old = T.LAND_BY_ID.old;
  const rate = T.sellRate(), speed = G.outfitSpeed('mining'), xp = G.outfitXp('cooking');
  const finish = i => old.tiers[i].forEach(t => { p.tasks.d[t.id] = 1; });
  finish(0); assert(T.sellRate() > rate);
  finish(1); assert(G.outfitSpeed('mining') > speed);
  finish(2); const better = G.outfitXp('cooking'); assert(better > xp);
  finish(3); assert(G.outfitXp('cooking') > better);
  const away = G.TOWNS.find(t => t.name === 'Haymere').spawn; p.x = away.x; p.y = away.y;
  assert.equal(T.sellRate(), rate); assert.equal(G.outfitSpeed('mining'), speed); assert.equal(G.outfitXp('cooking'), xp);
});

test('selling swaps one item for its price', () => {
  const p = fresh(); p.coins = 500; const inv = plain(p.inv);
  const price = G.ui.sellPrice('bread'), slot = p.inv.findIndex(x => x && x.id === 'bread');
  G.ui.sell(slot, 1); assert.equal(p.coins, 500 + price); assert.equal(G.invCount('bread'), inv.filter(x => x && x.id === 'bread').length - 1);
});

test('sound waits for the first tap, obeys mute, and stays out of the save', () => {
  const heard = [], node = () => ({ gain: param(), frequency: param(), Q: param(), connect() {}, start() { heard.push(1); }, stop() {} });
  const param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {} });
  let made = 0;
  game.window.AudioContext = function () {
    made++;
    Object.assign(this, { state: 'suspended', currentTime: 0, sampleRate: 8, resume() { this.state = 'running'; return Promise.resolve(); }, suspend() { this.state = 'suspended'; return Promise.resolve(); },
      createBuffer: () => ({ getChannelData: () => new Float32Array(8) }), createGain: node, createOscillator: node, createBiquadFilter: node, createBufferSource: node, createDynamicsCompressor: node });
  };
  assert.equal(G.sound.play('chop'), false); assert.equal(made, 0);
  game.document.listeners.touchend.forEach(fn => fn({})); assert.equal(made, 1);
  for (const name of ['tap', 'chop', 'eat']) assert.equal(G.sound.play(name), true, name);
  assert(heard.length > 0);
  G.sound.set('mute', true); assert.equal(G.sound.play('mine'), false); assert.equal(JSON.parse(store.idlemoor_sound).mute, true);
  G.sound.set('mute', false); assert.equal(G.sound.play('mine'), true);
});

console.log(failed ? `${failed} failed` : 'All passed');
