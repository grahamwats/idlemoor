'use strict';
// ---------------------------------------------------------------------------
// Core engine: tick loop, pathfinding, inventory/bank, skilling, combat.
// ---------------------------------------------------------------------------
(function () {
  const W = G.W, H = G.H;
  G.tickCount = 0;
  G.events = [];
  G.dirty = { inv: true, skills: true, gear: true, bank: true };
  G.ground = [];
  G.monsters = [];
  G.depleted = [];
  G.fastMode = false;

  G.plural = n => { const s = n.toLowerCase(); return /[^aeiou]y$/.test(s) ? s.slice(0, -1) + 'ies' : /(wolf|elf)$/.test(s) ? s.slice(0, -1) + 'ves' : /(s|x|ch|sh)$/.test(s) ? s + 'es' : s + 's'; };
  G.cheb = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
  G.randInt = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  G.walkable = (x, y) => {
    if (x < 0 || y < 0 || x >= W || y >= H) return false;
    const i = y * W + x;
    if (G.BLOCK_TILE[G.tiles[i]]) return false;
    const o = G.objAt[i];
    return !(o && o.block);
  };
  G.msg = (t, cls) => {
    if (G.ui && G.ui.ready) G.ui.chat(t, cls);
    else (G._msgq = G._msgq || []).push([t, cls]);
  };
  G.lvl = s => G.levelForXp(G.player.skills[s]);
  G.maxHp = () => G.lvl('hitpoints');
  G.combatLevel = () => Math.floor((G.lvl('attack') + G.lvl('strength') + G.lvl('defence') + G.lvl('hitpoints')) / 4);
  G.setDir = (e, dx, dy) => {
    if (!dx && !dy) return;
    e.dir = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
  };
  G.face = (e, t) => G.setDir(e, t.x - e.x, t.y - e.y);
  const splat = (ent, amt, hit) => { if (!G.fastMode) ent.splats.push({ amt, hit, t: performance.now() }); };

  // ------------------------------------------------------------ A* pathfinding
  function Heap() { this.a = []; }
  Heap.prototype.push = function (f, v) {
    const a = this.a; a.push([f, v]); let i = a.length - 1;
    while (i > 0) { const p = (i - 1) >> 1; if (a[p][0] <= a[i][0]) break; [a[p], a[i]] = [a[i], a[p]]; i = p; }
  };
  Heap.prototype.pop = function () {
    const a = this.a, top = a[0], last = a.pop();
    if (a.length) {
      a[0] = last; let i = 0;
      for (;;) {
        const l = 2 * i + 1, r = l + 1; let m = i;
        if (l < a.length && a[l][0] < a[m][0]) m = l;
        if (r < a.length && a[r][0] < a[m][0]) m = r;
        if (m === i) break;
        [a[m], a[i]] = [a[i], a[m]]; i = m;
      }
    }
    return top;
  };
  const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  const gScore = new Float64Array(W * H), from = new Int32Array(W * H), seen = new Uint32Array(W * H), closed = new Uint32Array(W * H);
  let stamp = 0;
  // adj=true: goal is any tile exactly one step (8-dir) from the target
  G.findPath = function (sx, sy, tx, ty, adj) {
    const goal = adj ? (x, y) => Math.max(Math.abs(x - tx), Math.abs(y - ty)) === 1 : (x, y) => x === tx && y === ty;
    if (goal(sx, sy)) return [];
    if (!adj && !G.walkable(tx, ty)) return null;
    stamp++;
    const h = (x, y) => { const dx = Math.abs(x - tx), dy = Math.abs(y - ty); return (Math.max(dx, dy) + 0.41 * Math.min(dx, dy) - (adj ? 1 : 0)) * 1.15; };   // slightly greedy: fast on a big map
    const s = sy * W + sx;
    seen[s] = stamp; gScore[s] = 0; from[s] = -1;
    const open = new Heap(); open.push(h(sx, sy), s);
    let iter = 0;
    while (open.a.length && iter++ < 160000) {
      const cur = open.pop()[1];
      if (closed[cur] === stamp) continue;
      closed[cur] = stamp;
      const cx = cur % W, cy = (cur / W) | 0;
      if (goal(cx, cy)) {
        const path = []; let n = cur;
        while (n !== s) { path.push({ x: n % W, y: (n / W) | 0 }); n = from[n]; }
        return path.reverse();
      }
      for (const [dx, dy] of DIRS) {
        const nx = cx + dx, ny = cy + dy;
        if (!G.walkable(nx, ny)) continue;
        if (dx && dy && (!G.walkable(cx + dx, cy) || !G.walkable(cx, cy + dy))) continue;
        const ni = ny * W + nx;
        if (closed[ni] === stamp) continue;
        const ng = gScore[cur] + (dx && dy ? 1.41 : 1);
        if (seen[ni] !== stamp || ng < gScore[ni]) { seen[ni] = stamp; gScore[ni] = ng; from[ni] = cur; open.push(ng + h(nx, ny), ni); }
      }
    }
    return null;
  };

  // ------------------------------------------------------------ player
  G.newPlayer = function () {
    const skills = {};
    for (const s of G.SKILLS) skills[s] = s === 'hitpoints' ? G.XP_TABLE[10] : 0;
    const p = {
      x: G.SPAWN.x, y: G.SPAWN.y, px: G.SPAWN.x, py: G.SPAWN.y, dir: 'down', hp: 10, skills,
      inv: new Array(28).fill(null), equip: { weapon: 'bronze_sword', head: null, body: null, legs: null, shield: null, ammo: null, cape: null, neck: null, hands: null, feet: null, ring: null }, ammoQty: 0, coins: 0,
      prayer: 1, prayers: [], boosts: {}, slayer: null, slay: G.slayer.fresh(), spell: 'auto', clog: { c: {}, f: {} }, tasks: { c: {}, d: {} }, maps: G.maps.empty(), ship: G.ship.empty(), loadouts: G.loadouts.empty(), pets: { have: {}, out: null }, stunUntil: 0, sailing: null, lodestones: [], teleporting: null, toolbelt: [], offers: [], lastFoe: null, tut: G.tutorial.fresh(),
      bank: { bread: 10, coins: 100 }, path: [], action: null, actionTimer: 0, attackTimer: 0, eatCd: 0,
      style: 'accurate', retaliate: true, splats: [], lastHit: -999, swingAt: 0,
    };
    G.player = p;
    ['bronze_axe', 'bronze_pickaxe', 'fishing_net', 'hammer'].forEach(id => G.invAdd(id));
    G.invAdd('bread', 4); G.invAdd('coins', 50);
    const X = G.STARTER_EXTRAS;
    if (X) { for (const [id, q] of X.inv) G.invAdd(id, q); for (const id in X.bank) p.bank[id] = (p.bank[id] || 0) + X.bank[id]; }
    p.home = G.home.empty(); G.home.apply();   // clears any house an earlier character built
    return p;
  };

  G.addXp = function (s, amt) {
    const p = G.player, before = G.lvl(s);
    if (G.outfitXp && amt > 0) { const m = G.outfitXp(s); if (m > 1) amt = Math.round(amt * m * 10) / 10; }   // skilling outfit (and gizmo) bonus
    p.skills[s] = Math.min(200e6, p.skills[s] + amt);
    const after = G.lvl(s);
    if (!G.fastMode) G.events.push({ type: 'xp', skill: s, amt });
    if (G.onXp) G.onXp(s, amt);
    if (after > before) {
      G.msg(`Congratulations, your ${G.SKILL_INFO[s].name} level is now ${after}!`, 'lvl');
      if (!G.fastMode) G.events.push({ type: 'levelup', skill: s, level: after });
      if (s === 'hitpoints') p.hp += after - before;
    }
    G.dirty.skills = true;
  };

  // ------------------------------------------------------------ inventory & bank
  // coins live in the coin pouch on your character, never in an inventory slot
  G.canAdd = id => {
    if (id === 'coins') return true;
    const inv = G.player.inv;
    if (G.ITEMS[id].stack && inv.some(x => x && x.id === id)) return true;
    return inv.indexOf(null) >= 0;
  };
  G.invAdd = (id, qty = 1) => {
    if (id === 'coins') { G.player.coins += qty; G.dirty.inv = true; return qty; }
    const it = G.ITEMS[id], inv = G.player.inv; let added = 0;
    if (it.stack) {
      let s = inv.findIndex(x => x && x.id === id);
      if (s < 0) s = inv.indexOf(null);
      if (s < 0) return 0;
      if (!inv[s]) inv[s] = { id, qty: 0 };
      inv[s].qty += qty; added = qty;
    } else {
      for (let i = 0; i < qty; i++) { const s = inv.indexOf(null); if (s < 0) break; inv[s] = { id, qty: 1 }; added++; }
    }
    G.dirty.inv = true;
    return added;
  };
  G.invCount = id => id === 'coins' ? G.player.coins : G.player.inv.reduce((a, x) => a + (x && x.id === id ? x.qty : 0), 0);
  G.invFree = () => G.player.inv.reduce((a, x) => a + (x ? 0 : 1), 0);
  G.invRemove = (id, qty = 1) => {
    if (id === 'coins') { const n = Math.min(qty, G.player.coins); G.player.coins -= n; G.dirty.inv = true; return n; }
    const inv = G.player.inv; let left = qty;
    for (let i = inv.length - 1; i >= 0 && left > 0; i--) {
      const x = inv[i]; if (!x || x.id !== id) continue;
      const take = Math.min(x.qty, left); x.qty -= take; left -= take;
      if (x.qty <= 0) inv[i] = null;
    }
    G.dirty.inv = true;
    return qty - left;
  };
  G.depositId = (id, qty = Infinity) => {
    if (G.ITEMS[id] && G.ITEMS[id].box) G.boxEmpty(G.ITEMS[id].box, true);
    const n = G.invRemove(id, Math.min(qty, G.invCount(id))), key = G.unnote(id);   // notes turn back into the item
    if (n > 0) { G.player.bank[key] = (G.player.bank[key] || 0) + n; G.dirty.bank = true; }
    return n;
  };
  G.depositSlot = (slot, qty) => { const x = G.player.inv[slot]; if (x) G.depositId(x.id, qty); };
  // ---- wood / ore boxes: the contents live on the player (p.boxes[kind][itemId]), the box item is just the way to use them
  G.boxes = () => { const p = G.player; if (!p.boxes) p.boxes = { wood: {}, ore: {} }; return p.boxes; };
  G.boxStored = kind => Object.values(G.boxes()[kind]).reduce((a, n) => a + n, 0);
  G.invBox = id => {   // the best box in the inventory that can take this item
    let best = null;
    for (const x of G.player.inv) { const it = x && G.ITEMS[x.id]; if (it && it.box && it.holds.includes(id) && (!best || it.cap > best.cap)) best = it; }
    return best;
  };
  G.boxRoom = id => { const b = G.invBox(id); return b ? Math.max(0, b.cap - (G.boxes()[b.box][id] || 0)) : 0; };
  G.boxAdd = (id, n = 1) => {
    const b = G.invBox(id); if (!b) return 0;
    const st = G.boxes()[b.box], k = Math.min(n, b.cap - (st[id] || 0)); if (k <= 0) return 0;
    st[id] = (st[id] || 0) + k; G.dirty.inv = true; return k;
  };
  // gathered items go in a box first (when you carry one with room), then the inventory
  G.gainItem = id => G.boxAdd(id, 1) || G.invAdd(id, 1);
  G.canGain = id => G.boxRoom(id) > 0 || G.canAdd(id);
  G.boxFill = slot => {
    const p = G.player, b = G.ITEMS[p.inv[slot].id]; let n = 0;
    for (const id of b.holds) { const k = Math.min(G.invCount(id), b.cap - (G.boxes()[b.box][id] || 0)); if (k > 0) { G.invRemove(id, k); G.boxes()[b.box][id] = (G.boxes()[b.box][id] || 0) + k; n += k; } }
    G.msg(n ? `You put ${n} item${n > 1 ? 's' : ''} into the ${b.name.toLowerCase()}.` : `You have nothing the ${b.name.toLowerCase()} can hold.`); G.dirty.inv = true;
  };
  G.boxEmpty = (kind, toBank) => {
    const p = G.player, st = G.boxes()[kind]; let n = 0;
    for (const id in st) {
      const k = toBank ? st[id] : G.invAdd(id, Math.min(st[id], G.invFree()));
      if (toBank) { p.bank[id] = (p.bank[id] || 0) + k; G.dirty.bank = true; }
      st[id] -= k; n += k; if (st[id] <= 0) delete st[id];
    }
    G.dirty.inv = true; return n;
  };
  G.boxText = kind => { const st = G.boxes()[kind], e = Object.entries(st); return e.length ? e.map(([id, n]) => `${n} × ${G.ITEMS[id].name}`).join(', ') : 'nothing'; };
  G.depositAll = (keep = () => false) => {
    const p = G.player;
    for (const k of ['wood', 'ore']) G.boxEmpty(k, true);   // banking always empties your boxes into the bank
    p.inv.forEach((x, i) => {
      if (!x || keep(x.id)) return;
      const key = G.unnote(x.id); p.bank[key] = (p.bank[key] || 0) + x.qty; p.inv[i] = null;
    });
    G.dirty.inv = G.dirty.bank = true;
  };
  G.depositWorn = () => {
    const p = G.player;
    for (const k in p.equip) {
      const id = p.equip[k]; if (!id) continue;
      p.bank[id] = (p.bank[id] || 0) + (k === 'ammo' ? p.ammoQty : 1); p.equip[k] = null;   // the whole quiver, not one arrow
    }
    p.ammoQty = 0; G.dirty.bank = G.dirty.gear = true;
  };
  G.withdraw = (id, qty = 1, asNote = false) => {
    const bank = G.player.bank, have = bank[id] || 0;
    const amt = Math.min(qty, have);
    if (amt <= 0) return 0;
    const added = G.invAdd(asNote && G.noteOf(id) || id, amt);
    bank[id] -= added;
    if (bank[id] <= 0) delete bank[id];
    G.dirty.bank = true;
    if (!added && !G.fastMode) G.msg("You don't have enough inventory space.");
    return added;
  };
  G.spawnGround = (id, qty, x, y, loot) => {
    if (G.ITEMS[id].stack) {
      const g = G.ground.find(g => g.id === id && g.x === x && g.y === y);
      if (g) { g.qty += qty; g.expire = G.tickCount + 1000; return; }
      G.ground.push({ id, qty, x, y, loot, expire: G.tickCount + 1000 });
    } else for (let i = 0; i < qty; i++) G.ground.push({ id, qty: 1, x, y, loot, expire: G.tickCount + 1000 });
  };
  G.dropSlot = slot => {
    const p = G.player, x = p.inv[slot]; if (!x) return;
    if (G.afloat()) return G.msg('It would only sink. Drop it once you are ashore.');
    p.inv[slot] = null; G.dirty.inv = true;
    G.spawnGround(x.id, x.qty, p.x, p.y, false);
  };

  // ------------------------------------------------------------ equipment
  G.canEquip = it => {
    if (!it.req) return null;
    for (const s in it.req) if (G.lvl(s) < it.req[s]) return `You need a ${G.SKILL_INFO[s].name} level of ${it.req[s]} to ${it.slot === 'weapon' ? 'wield' : 'wear'} this.`;
    return null;
  };
  G.equipSlot = slot => {
    const p = G.player, x = p.inv[slot]; if (!x) return;
    const it = G.ITEMS[x.id]; if (!it.slot) return;
    const err = G.canEquip(it); if (err) { G.msg(err); return; }
    if (it.slot === 'ammo') {
      if (p.equip.ammo === x.id) { p.ammoQty += x.qty; p.inv[slot] = null; }
      else { const old = p.equip.ammo, oq = p.ammoQty; p.equip.ammo = x.id; p.ammoQty = x.qty; p.inv[slot] = null; if (old) G.invAdd(old, oq); }
      G.dirty.inv = G.dirty.gear = true; return;
    }
    // two-handed weapons and shields don't mix: take the other one off (needs a free slot)
    const clash = it.twoHanded && p.equip.shield ? 'shield' : it.slot === 'shield' && p.equip.weapon && G.ITEMS[p.equip.weapon].twoHanded ? 'weapon' : null;
    const old = p.equip[it.slot];
    if (clash && old && !p.inv.some((y, i) => !y && i !== slot)) { G.msg('You need a free inventory space to take that off first.'); return; }
    p.equip[it.slot] = x.id;
    p.inv[slot] = old ? { id: old, qty: 1 } : null;
    if (clash) { G.invAdd(p.equip[clash], 1); p.equip[clash] = null; G.msg(clash === 'shield' ? 'You need both hands for that, so you take off your shield.' : 'You take off your two-handed weapon to hold the shield.'); }
    G.dirty.inv = G.dirty.gear = true;
  };
  G.unequip = slotName => {
    const p = G.player, id = p.equip[slotName]; if (!id) return;
    if (!G.canAdd(id)) { G.msg('You have no free inventory space.'); return; }
    G.invAdd(id, slotName === 'ammo' ? p.ammoQty : 1); p.equip[slotName] = null;
    if (slotName === 'ammo') p.ammoQty = 0;
    G.dirty.gear = true;
  };
  G.bonuses = () => {
    const p = G.player, eq = p.equip, b = { acc: 0, str: 0, def: 0, racc: 0, rstr: 0, macc: 0, mdmg: 0, speed: 8, type: 'melee', range: 1 };
    for (const k in eq) {
      const id = eq[k]; if (!id) continue;
      const it = G.ITEMS[id];
      b.acc += it.acc || 0; b.str += it.str || 0; b.def += it.def || 0; b.racc += it.racc || 0; b.macc += it.macc || 0;
      b.rstr += it.rstr || 0; b.mdmg += it.mdmg || 0;
      if (k === 'weapon') {
        b.speed = it.speed || 8;
        if (it.ranged) { b.type = 'ranged'; b.range = it.range; } else if (it.magic) { b.type = 'magic'; b.range = 8; }
      }
    }
    if (b.type === 'ranged' && p.style === 'aggressive') b.speed = Math.max(3, b.speed - 1);
    if (b.type === 'magic') b.speed = 10;
    return b;
  };
  // effective level: base level + potion boost, scaled by active prayers
  const PSTAT = { attack: 'att', strength: 'str', defence: 'def', ranged: 'rng', magic: 'mag' };
  G.prayerMult = stat => { let m = 1; for (const id of G.player.prayers) { const f = G.PRAYER_BY_ID[id].fx[stat]; if (f) m = Math.max(m, f); } return m; };
  G.eff = skill => Math.floor((G.lvl(skill) + (G.player.boosts[skill] || 0)) * G.prayerMult(PSTAT[skill]));
  G.maxHit = () => {
    const p = G.player, b = G.bonuses();
    if (b.type === 'ranged') return Math.max(1, Math.floor(0.5 + (G.eff('ranged') + 8) * (b.rstr + 64) / 640));
    if (b.type === 'magic') { const sp = G.currentSpell(); return sp ? Math.floor(sp.max * (1 + b.mdmg / 100)) : 0; }
    const effS = G.eff('strength') + (p.style === 'aggressive' ? 3 : 0) + 8;
    return Math.max(1, Math.floor(0.5 + effS * (b.str + 64) / 640));
  };
  G.hasRunes = runes => Object.entries(runes).every(([id, q]) => G.invCount(id) >= q);
  G.takeRunes = runes => { for (const [id, q] of Object.entries(runes)) G.invRemove(id, q); };
  G.currentSpell = () => {
    const p = G.player, L = G.lvl('magic');
    if (p.spell && p.spell !== 'auto') { const sp = G.SPELL_BY_ID[p.spell]; return sp && L >= sp.lvl && G.hasRunes(sp.runes) ? sp : null; }
    let best = null;
    for (const sp of G.SPELLS) if (sp.type === 'combat' && L >= sp.lvl && G.hasRunes(sp.runes) && (!best || sp.max > best.max)) best = sp;
    return best;
  };
  const toolSkill = { axe: 'woodcutting', pickaxe: 'mining' };
  const usableTool = (it, kind) => it && it.tool === kind && (!toolSkill[kind] || G.lvl(toolSkill[kind]) >= it.toolReq);
  G.bestTool = kind => {
    const p = G.player; let best = null;
    const ids = p.inv.filter(Boolean).map(x => x.id).concat(p.toolbelt); if (p.equip.weapon) ids.push(p.equip.weapon);
    for (const id of ids) { const it = G.ITEMS[id]; if (usableTool(it, kind) && (!best || (it.toolTier || 1) > (best.toolTier || 1))) best = it; }
    return best;
  };
  G.bestBankTool = kind => {
    let best = null;
    for (const id in G.player.bank) { const it = G.ITEMS[id]; if (usableTool(it, kind) && (!best || (it.toolTier || 1) > (best.toolTier || 1))) best = it; }
    return best;
  };
  // ---- toolbelt: tools stored here work as if carried, but take no inventory space (and are never lost)
  G.canBelt = id => { const it = G.ITEMS[id]; return !!(it && it.tool && !it.stack); };
  G.beltAdd = (slot, opts = {}) => {
    const p = G.player, x = p.inv[slot]; if (!x) return false;
    const it = G.ITEMS[x.id];
    if (!G.canBelt(x.id)) { if (!opts.silent) G.msg("That doesn't go on your toolbelt."); return false; }
    if (p.toolbelt.includes(x.id)) { if (!opts.silent) G.msg(`Your toolbelt already has a ${it.name.toLowerCase()}.`); return false; }
    p.inv[slot] = null; p.toolbelt.push(x.id);
    G.dirty.inv = G.dirty.gear = true;
    if (!opts.silent) G.msg(`You add the ${it.name.toLowerCase()} to your toolbelt.`);
    return true;
  };
  G.beltAll = () => {
    const p = G.player; let n = 0;
    p.inv.forEach((x, i) => { if (x && G.canBelt(x.id) && G.beltAdd(i, { silent: true })) n++; });
    G.msg(n ? `You add ${n} tool${n > 1 ? 's' : ''} to your toolbelt.` : 'You have no new tools to add to your toolbelt.');
    return n;
  };
  G.beltRemove = id => {
    const p = G.player, i = p.toolbelt.indexOf(id); if (i < 0) return false;
    if (!G.canAdd(id)) { G.msg('You need a free inventory slot to take that out.'); return false; }
    p.toolbelt.splice(i, 1); G.invAdd(id);
    G.dirty.inv = G.dirty.gear = true;
    G.msg(`You take the ${G.ITEMS[id].name.toLowerCase()} off your toolbelt.`);
    return true;
  };
  // materials count what's in your inventory plus what's in a wood/ore box you're carrying
  G.boxCount = id => { const b = G.invBox(id); return b ? G.boxes()[b.box][id] || 0 : 0; };
  G.haveCount = id => G.invCount(id) + G.boxCount(id);
  G.takeInput = (id, q) => {   // inventory first (frees slots for the product), then the box
    const left = q - G.invRemove(id, q);
    if (left > 0) { const b = G.invBox(id), st = G.boxes()[b.box]; st[id] -= left; if (st[id] <= 0) delete st[id]; G.dirty.inv = true; }
  };
  G.hasInputs = (r, n = 1) => Object.entries(r.inputs).every(([id, q]) => G.haveCount(id) >= q * n);

  // ------------------------------------------------------------ actions
  G.eat = slot => {
    const p = G.player, x = p.inv[slot]; if (!x) return false;
    const it = G.ITEMS[x.id]; if (!it.food || p.eatCd > 0) return false;
    p.inv[slot] = null; G.dirty.inv = true;
    p.hp = Math.min(G.maxHp(), p.hp + it.food);
    p.eatCd = 3; p.attackTimer = Math.max(p.attackTimer, 2);
    if (!G.fastMode) G.msg(`You eat the ${it.name.toLowerCase()}.`);
    return true;
  };
  G.bury = slot => {
    const p = G.player, x = p.inv[slot]; if (!x) return false;
    const it = G.ITEMS[x.id]; if (!it.bury || p.eatCd > 0) return false;
    p.inv[slot] = null; G.dirty.inv = true; p.eatCd = 2;
    G.addXp('prayer', it.bury);
    if (!G.fastMode) G.msg(`You bury the ${it.name.toLowerCase()}.`);
    return true;
  };
  G.drink = slot => {
    const p = G.player, x = p.inv[slot]; if (!x) return false;
    const it = G.ITEMS[x.id]; if (!it.potion || p.eatCd > 0) return false;
    p.inv[slot] = null; G.dirty.inv = G.dirty.skills = true; p.eatCd = 3;
    for (const [sk, v] of Object.entries(it.potion)) {
      if (v === 'restore') p.prayer = Math.min(G.lvl('prayer'), p.prayer + 7 + Math.floor(G.lvl('prayer') / 4));
      else p.boosts[sk] = Math.max(p.boosts[sk] || 0, v[0] + Math.floor(G.lvl(sk) * v[1]));
    }
    if (!G.fastMode) G.msg(`You drink the ${it.name.toLowerCase()}.`);
    return true;
  };
  G.togglePrayer = id => {
    const pr = G.PRAYER_BY_ID[id], p = G.player;
    if (p.prayers.includes(id)) p.prayers = p.prayers.filter(x => x !== id);
    else {
      if (G.lvl('prayer') < pr.lvl) { G.msg(`You need a Prayer level of ${pr.lvl} for ${pr.name}.`); return; }
      if (p.prayer < 1) { G.msg('You have no prayer points. Pray at a shrine to recharge.'); return; }
      const keys = Object.keys(pr.fx);
      p.prayers = p.prayers.filter(x => !Object.keys(G.PRAYER_BY_ID[x].fx).some(k => keys.includes(k)));
      p.prayers.push(id);
    }
    G.dirty.prayer = true;
  };
  G.craft = (r, count, opts = {}) => {
    const p = G.player;
    if (atSea(opts)) return false;
    if (G.lvl(r.skill) < r.lvl) { if (!opts.silent) G.msg(`You need a ${G.SKILL_INFO[r.skill].name} level of ${r.lvl}.`); return false; }
    if (r.tool && !G.bestTool(r.tool)) { if (!opts.silent) G.msg(`You need a ${G.TOOL_NAMES[r.tool]}.`); return false; }
    if (!G.hasInputs(r)) { if (!opts.silent) G.msg("You don't have the materials for that."); return false; }
    p.path = []; p.action = { type: 'craft', recipe: r, count: count || 28, silent: opts.silent };
    return true;
  };
  // ---- firemaking
  G.fires = [];
  const fireOkTile = (x, y) => { const t = G.tiles[y * W + x]; return G.walkable(x, y) && !G.objAt[y * W + x] && t !== G.T.FLOOR && t !== G.T.BRIDGE; };
  G.fireOkTile = fireOkTile;
  G.addFire = (x, y) => {
    const o = { id: -1, kind: 'fire', type: 'fire', x, y, block: false, expire: G.tickCount + G.randInt(90, 150), seed: Math.random() };
    G.fires.push(o); G.objAt[y * W + x] = o; G.chunkObjs[((y / G.CH) | 0) * G.CWc + ((x / G.CH) | 0)].push(o);
    return o;
  };
  G.removeFire = f => {
    G.fires.splice(G.fires.indexOf(f), 1);
    if (G.objAt[f.y * W + f.x] === f) G.objAt[f.y * W + f.x] = null;
    const list = G.chunkObjs[((f.y / G.CH) | 0) * G.CWc + ((f.x / G.CH) | 0)]; list.splice(list.indexOf(f), 1);
    const a = G.player.action; if (a && a.obj === f) G.player.action = null;
  };
  G.lightFire = (logId, opts = {}) => {
    const p = G.player, fl = G.FIRE_LOGS[logId], say = t => { if (!opts.silent) G.msg(t); };
    if (!fl || atSea(opts)) return false;
    if (!G.bestTool('tinderbox')) { say('You need a tinderbox to light a fire.'); return false; }
    if (G.lvl('firemaking') < fl[0]) { say(`You need a Firemaking level of ${fl[0]} to burn those.`); return false; }
    if (!fireOkTile(p.x, p.y)) { say("You can't light a fire here."); return false; }
    p.path = []; p.action = { type: 'firemake', log: logId, silent: opts.silent };
    return true;
  };
  // ---- lodestones: visit a town's lodestone once to attune it, then teleport there for free
  const LODE_TICKS = 6;
  // a town's lodestone, or the one in the player's own hall (home.js)
  const lodeTown = name => G.TOWNS.find(t => t.name === name) || G.home.lode(name);
  G.lodeActive = name => !!G.home.lode(name) || G.player.lodestones.includes(name) || (G.TOWNS.find(t => t.start) || G.TOWNS[0]).name === name;  // home is always attuned
  G.activateLode = (o, opts = {}) => {
    const p = G.player;
    if (G.lodeActive(o.town)) return false;
    p.lodestones.push(o.town);
    if (!opts.silent) G.msg(`You attune to the ${o.town} lodestone. You can now teleport here from anywhere.`, 'lvl');
    G.dirty.magic = true;
    return true;
  };
  G.lodeTeleport = (name, opts = {}) => {
    const p = G.player, tw = lodeTown(name);
    if (!tw || !G.lodeActive(name)) { G.msg(`You haven't attuned to the ${name} lodestone yet. Visit it first.`); return false; }
    if (G.afloat()) { G.msg("You can't teleport while at sea."); return false; }
    p.action = null; p.path = [];
    p.teleporting = { to: name, left: LODE_TICKS, total: LODE_TICKS };
    if (!opts.silent && !G.fastMode) G.msg(`You channel the lodestone network towards ${name}…`);
    return true;
  };
  function teleportTick() {
    const p = G.player, t = p.teleporting;
    if (p.path.length || p.action) { p.teleporting = null; if (!G.fastMode) G.msg('Your teleport was interrupted.'); return false; }
    if (--t.left > 0) return true;
    const tw = lodeTown(t.to);
    p.teleporting = null;
    if (!tw) return true;
    p.x = p.px = tw.spawn.x; p.y = p.py = tw.spawn.y;
    for (const m of G.monsters) if (m.target === p) m.target = null;
    if (!G.fastMode) G.msg(`You arrive at the ${tw.name} lodestone.`);
    return true;
  }
  // attune automatically when you walk into a town square
  function lodeCheck() {
    const p = G.player, tw = G.townAt(p.x, p.y);
    if (tw && tw.lode && !G.lodeActive(tw.name) && G.cheb(p, tw.lode) <= 6) G.activateLode(tw.lode);
  }

  // ---- magic
  G.castTeleport = id => {
    const sp = G.SPELL_BY_ID[id], p = G.player;
    if (G.afloat()) { G.msg("You can't teleport while at sea."); return false; }
    if (G.lvl('magic') < sp.lvl) { G.msg(`You need a Magic level of ${sp.lvl} to cast ${sp.name}.`); return false; }
    if (!G.hasRunes(sp.runes)) { G.msg(`You don't have the runes to cast ${sp.name}.`); return false; }
    const tw = G.TOWNS.find(t => t.name === sp.town);
    G.takeRunes(sp.runes); G.addXp('magic', sp.xp);
    p.x = p.px = tw.spawn.x; p.y = p.py = tw.spawn.y; p.path = []; p.action = null;
    for (const m of G.monsters) if (m.target === p) m.target = null;
    if (!G.fastMode) G.msg(`You teleport to ${tw.name}.`);
    return true;
  };
  G.transmute = (slot, id) => {
    const sp = G.SPELL_BY_ID[id], p = G.player, x = p.inv[slot]; if (!x) return false;
    if (x.id === 'coins') { G.msg("You can't transmute coins."); return false; }
    if (G.lvl('magic') < sp.lvl) { G.msg(`You need a Magic level of ${sp.lvl}.`); return false; }
    if (!G.hasRunes(sp.runes)) { G.msg(`You don't have the runes to cast ${sp.name}.`); return false; }
    const it = G.ITEMS[x.id];
    G.takeRunes(sp.runes); G.invRemove(x.id, 1); G.invAdd('coins', Math.max(1, Math.floor(it.value * sp.rate)));
    G.addXp('magic', sp.xp); if (!G.fastMode) G.msg(`The ${it.name.toLowerCase()} turns into ${Math.max(1, Math.floor(it.value * sp.rate))} coins.`);
    return true;
  };
  // ---- sailing
  const seaG = new Float32Array(W * H), seaFrom = new Int32Array(W * H), seaSeen = new Uint32Array(W * H), seaClosed = new Uint32Array(W * H);
  let seaStamp = 0;
  // A search that can be done a bit at a time (ship.js): step(n) gives undefined while unfinished, then the path or null.
  // `ok(tile)` can close off more water. All searches share the arrays above, so one that was interrupted by another starts again.
  G.seaSearch = (a, b, ok) => {
    const sea = i => { const t = G.tiles[i]; return (t === G.T.WATER || t === G.T.BRIDGE) && (!ok || ok(i)); };
    const s = a.y * W + a.x, goal = b.y * W + b.x;
    const h = (x, y) => Math.hypot(x - b.x, y - b.y) * 1.2;
    let open, it, stamp = -1;
    const begin = () => { stamp = ++seaStamp; open = new Heap(); it = 0; seaSeen[s] = stamp; seaG[s] = 0; seaFrom[s] = -1; open.push(h(a.x, a.y), s); };
    const step = n => {
      if (stamp !== seaStamp) begin();
      while (open.a.length && it++ < 400000) {
        if (n-- <= 0) return undefined;
        const cur = open.pop()[1];
        if (seaClosed[cur] === stamp) continue; seaClosed[cur] = stamp;
        if (cur === goal) { const out = []; for (let n = cur; n !== -1; n = seaFrom[n]) out.push({ x: n % W, y: (n / W) | 0 }); return out.reverse(); }
        const cx = cur % W, cy = (cur / W) | 0;
        for (const [dx, dy] of DIRS) {
          const nx = cx + dx, ny = cy + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
          const ni = ny * W + nx; if (!sea(ni) || seaClosed[ni] === stamp) continue;
          const ng = seaG[cur] + (dx && dy ? 1.41 : 1);
          if (seaSeen[ni] !== stamp || ng < seaG[ni]) { seaSeen[ni] = stamp; seaG[ni] = ng; seaFrom[ni] = cur; open.push(ng + h(nx, ny), ni); }
        }
      }
      return null;
    };
    return { step };
  };
  G.seaPath = (a, b) => G.seaSearch(a, b).step(Infinity);
  G.routesFrom = dock => G.ROUTES.filter(r => r.a === dock.id || r.b === dock.id).map(r => ({ r, to: G.DOCKS[r.a === dock.id ? r.b : r.a] }));
  G.sail = (from, route, opts = {}) => {
    const p = G.player, to = G.DOCKS[route.a === from.id ? route.b : route.a];
    if (G.lvl('sailing') < route.req) { G.msg(`You need a Sailing level of ${route.req} to sail to ${to.name}.`); return false; }
    if (G.invCount('coins') < route.fare) { G.msg(`The fare to ${to.name} is ${route.fare} coins.`); return false; }
    if (route.path === undefined) route.path = G.seaPath(G.DOCKS[route.a].sea, G.DOCKS[route.b].sea);
    if (!route.path) { G.msg('That sea route is blocked.'); return false; }
    G.invRemove('coins', route.fare);
    const path = route.a === from.id ? route.path : route.path.slice().reverse();
    p.sailing = { path, i: 0, to: to.id, xp: route.xp };
    p.action = null; p.path = [];
    p.x = p.px = path[0].x; p.y = p.py = path[0].y;
    for (const m of G.monsters) if (m.target === p) m.target = null;
    if (!opts.silent && !G.fastMode) G.msg(`You pay ${route.fare} coins and set sail for ${to.name}.`);
    return true;
  };
  function sailTick() {
    const p = G.player, s = p.sailing, steps = 2 + Math.floor(G.lvl('sailing') / 35);
    for (let k = 0; k < steps; k++) {
      s.i++;
      if (s.i >= s.path.length) {
        const to = G.DOCKS[s.to];
        p.x = to.land.x; p.y = to.land.y; p.sailing = null;
        G.addXp('sailing', s.xp);
        if (!G.fastMode) G.msg(`You arrive at ${to.name}.`);
        return;
      }
      const n = s.path[s.i]; G.setDir(p, n.x - p.x, n.y - p.y); p.x = n.x; p.y = n.y;
    }
  }
  const atSea = opts => { if (!G.player.ship.sea) return false; if (!opts.silent) G.msg("You can't do that from the boat. Land at a dock first."); return true; };
  G.walkTo = (x, y, opts = {}) => {
    const p = G.player;
    if (p.ship.sea) return G.ship.sailTo(x, y, opts);
    let path = G.findPath(p.x, p.y, x, y, false);
    if (!path) path = G.findPath(p.x, p.y, x, y, true);
    if (!path) { if (!opts.silent) G.msg("I can't reach that."); return false; }
    p.action = null; p.path = path;
    return true;
  };
  G.attack = (m, opts = {}) => {
    if (m.dead || atSea(opts)) return false;
    const p = G.player;
    p.action = { type: 'attack', mon: m, silent: opts.silent };
    p.path = [];
    return true;
  };
  G.pickup = (gi, opts = {}) => {
    const p = G.player;
    if (atSea(opts)) return false;
    const path = G.findPath(p.x, p.y, gi.x, gi.y, false);
    if (!path) { if (!opts.silent) G.msg("I can't reach that."); gi.bad = true; return false; }
    p.action = { type: 'pickup', item: gi, silent: opts.silent }; p.path = path;
    return true;
  };
  G.interact = (o, opts = {}) => {
    const p = G.player, silent = opts.silent;
    const say = t => { if (!silent) G.msg(t); };
    let action;
    if (o.kind === 'decor') { say(G.DECOR[o.type].ex); return false; }
    if (p.ship.sea && o.kind === 'dock') return G.ship.goDock(o.dock, opts);
    if (atSea(opts)) return false;
    if (o.kind === 'gate') {
      const g = o.guild, sk = G.SKILL_INFO[g.skill].name;
      say(G.guildOpen(g) ? `The ${g.name}: open to anyone with ${sk} ${g.lvl}. Walk on in.` : `The gate of the ${g.name} stays shut. You need a ${sk} level of ${g.lvl} to enter.`);
      return false;
    }
    if (o.guild && !G.guildOpen(o.guild)) { say(`That's inside the ${o.guild.name}. You need a ${G.SKILL_INFO[o.guild.skill].name} level of ${o.guild.lvl} to enter.`); return false; }
    switch (o.kind) {
      case 'tree': {
        const d = G.TREES[o.type];
        if (o.depleted) { say('This tree has been cut down.'); return false; }
        if (G.lvl('woodcutting') < d.lvl) { say(`You need a Woodcutting level of ${d.lvl} to chop this tree.`); return false; }
        if (!G.bestTool('axe')) { say('You need an axe you can use to chop this tree.'); return false; }
        action = { type: 'gather', obj: o }; break;
      }
      case 'rock': {
        const d = G.ROCKS[o.type];
        if (o.depleted) { say('There is currently no ore available in this rock.'); return false; }
        if (G.lvl('mining') < d.lvl) { say(`You need a Mining level of ${d.lvl} to mine this rock.`); return false; }
        if (!G.bestTool('pickaxe')) { say('You need a pickaxe you can use to mine this rock.'); return false; }
        action = { type: 'gather', obj: o }; break;
      }
      case 'fish': {
        const s = G.SPOTS[o.type], minL = Math.min(...s.fish.map(f => G.FISH[f].lvl));
        if (G.lvl('fishing') < minL) { say(`You need a Fishing level of ${minL} to fish here.`); return false; }
        if (!G.bestTool(s.tool)) { say(`You need a ${G.TOOL_NAMES[s.tool]} to fish here.`); return false; }
        if (s.bait && !G.invCount(s.bait)) { say(`You need some ${G.ITEMS[s.bait].name.toLowerCase()} to fish here.`); return false; }
        action = { type: 'gather', obj: o }; break;
      }
      case 'stall': {
        const d = G.STALLS[o.type];
        if (o.depleted) { say(d.pick ? `The ${d.who} is keeping a close eye on you. Give it a moment.` : 'The stall is empty right now.'); return false; }
        if (G.lvl('thieving') < d.lvl) { say(`You need a Thieving level of ${d.lvl} to ${d.pick ? `pickpocket the ${d.who}` : 'steal from this stall'}.`); return false; }
        action = { type: 'gather', obj: o }; break;
      }
      case 'hunt': {
        const d = G.CREATURES[o.type];
        if (o.depleted) { say('Nothing seems to be here right now.'); return false; }
        if (G.lvl('hunter') < d.lvl) { say(`You need a Hunter level of ${d.lvl} to hunt here.`); return false; }
        if (!G.bestTool('trap')) { say("You need a hunter's trap."); return false; }
        action = { type: 'gather', obj: o }; break;
      }
      case 'course': {
        const d = G.COURSES[o.type];
        if (G.lvl('agility') < d.lvl) { say(`You need an Agility level of ${d.lvl} for this course.`); return false; }
        action = { type: 'gather', obj: o }; break;
      }
      case 'altar': {
        const r = G.RECIPE_BY_ID['rc_' + o.type];
        if (G.lvl('runecraft') < r.lvl) { say(`You need a Runecraft level of ${r.lvl} to use this altar.`); return false; }
        action = { type: 'station', obj: o, recipe: r, count: 28 }; break;
      }
      case 'patch': action = { type: 'farm', obj: o, seed: opts.seed }; break;
      case 'dock': action = { type: 'dock', obj: o, cb: opts.cb }; break;
      case 'npc': action = { type: 'npc', obj: o, cb: opts.cb }; break;
      case 'lodestone': action = { type: 'lodestone', obj: o }; break;
      case 'tradepost': action = { type: 'tradepost', obj: o }; break;
      case 'shipwright': action = { type: 'shipwright', obj: o }; break;
      case 'glimmer': case 'dig': {   // Channelling and Excavation (lore.js)
        const X = G.GATHER_EXT[o.kind], err = X.check(o);
        if (err) { say(err); return false; }
        action = { type: 'gather', obj: o }; break;
      }
      case 'home': action = { type: 'home', obj: o }; break;
      case 'bank': action = { type: 'bank', obj: o, cb: opts.cb }; break;
      case 'shop': action = { type: 'shop', obj: o, cb: opts.cb }; break;
      default: action = { type: 'station', obj: o, recipe: opts.recipe || null, count: opts.count || 0 };
    }
    const path = G.findPath(p.x, p.y, o.x, o.y, true);
    if (!path) { say("I can't reach that."); o.badUntil = G.tickCount + 100; return false; }
    action.silent = silent;
    p.action = action; p.path = path;
    return true;
  };

  // one theft attempt: from a stall, a standing mark (d.pick), or a wandering villager (o = null). true = success
  G.thieve = (d, o, say = t => { if (!G.fastMode) G.msg(t); }) => {
    const p = G.player, L = G.lvl('thieving');
    if (G.invFree() === 0 && !d.loot.every(l => l[0] === 'coins' || G.canAdd(l[0]))) { say('Your inventory is too full.'); p.action = null; return false; }
    const base = d.pick ? 0.55 : 0.6;
    if (Math.random() < Math.min(0.97, (base + (L - d.lvl) * 0.02) * G.outfitSpeed('thieving'))) {
      const tot = d.loot.reduce((a, l) => a + (l[3] || 1), 0); let r = Math.random() * tot, pick = d.loot[0];
      for (const l of d.loot) { r -= l[3] || 1; if (r <= 0) { pick = l; break; } }
      const q = G.randInt(pick[1], pick[2]), got = G.invAdd(pick[0], q), lp = d.pick ? 'act:pockets' : 'act:stalls'; G.onGain(pick[0], q);
      G.clog.act('skill:thieving'); G.clog.act(lp); G.clog.find(lp, pick[0], got);
      G.addXp('thieving', d.xp); G.outfitRoll('thieving');
      const what = pick[0] === 'coins' ? `${q} coin${q > 1 ? 's' : ''}` : `${q > 1 ? q + ' × ' : ''}${G.ITEMS[pick[0]].name.toLowerCase()}`;
      say(d.pick ? `You pick the ${d.who}'s pocket: ${what}.` : `You steal ${what}.`);
      if (o) deplete(o, d.respawn);
      if (d.pick && G.botDone) G.botDone(1);
      p.action = null;
      return true;
    }
    const dmg = Math.min(p.hp, G.randInt(1, d.dmg));
    p.hp -= dmg; p.lastHit = G.tickCount; splat(p, dmg, true);
    p.stunUntil = G.tickCount + (d.pick ? 8 : 6); p.action = null;
    say(d.pick ? `The ${d.who} catches you: "Hey! Hands off!" You're stunned for a moment.` : 'A guard catches you and gives you a clout!');
    if (p.hp <= 0) playerDie();
    return false;
  };

  G.deplete = (o, ticks) => deplete(o, ticks);
  function deplete(o, ticks) {
    o.depleted = true;
    o.respawnAt = G.tickCount + Math.round(ticks * (0.8 + Math.random() * 0.4));
    G.depleted.push(o);
  }

  function gatherAttempt(a) {
    const p = G.player, o = a.obj, say = t => { if (!a.silent && !G.fastMode) G.msg(t); };
    if (o.kind === 'tree' || o.kind === 'rock') {
      const isTree = o.kind === 'tree', d = isTree ? G.TREES[o.type] : G.ROCKS[o.type];
      const skill = isTree ? 'woodcutting' : 'mining', prod = isTree ? d.log : d.ore;
      const tool = G.bestTool(isTree ? 'axe' : 'pickaxe');
      if (!tool) { say(`You need ${isTree ? 'an axe' : 'a pickaxe'}.`); p.action = null; return; }
      if (!G.canGain(prod)) { say(G.invBox(prod) ? `Your inventory and ${G.invBox(prod).name.toLowerCase()} are full.` : 'Your inventory is too full to hold any more.'); p.action = null; return; }
      const L = G.lvl(skill);
      const pr = Math.min(0.95, d.rate * (1 + (L - d.lvl) * 0.03) * (0.7 + 0.15 * tool.toolTier) * G.outfitSpeed(skill));
      if (Math.random() < pr) {
        G.gainItem(prod); G.addXp(skill, d.xp); G.onGain(prod, 1); G.clog.act('skill:' + skill); G.clog.find('skill:' + skill, prod); G.outfitRoll(skill); G.maps.gather(skill, d.lvl);
        say(isTree ? `You get some ${G.ITEMS[prod].name.toLowerCase()}.` : `You manage to mine some ${G.ITEMS[prod].name.toLowerCase()}.`);
        if (!isTree && Math.random() < G.GEM_CHANCE && G.invFree() > 0) {
          let r = Math.random(), gem = G.GEM_TABLE[0][0];
          for (const [id, w] of G.GEM_TABLE) { if (r < w) { gem = id; break; } r -= w; }
          G.invAdd(gem); G.onGain(gem, 1); G.clog.find('skill:mining', gem); if (!G.fastMode) G.msg(`You just found an ${G.ITEMS[gem].name.toLowerCase()}!`, 'lvl');
        }
        if ((!isTree && !d.infinite) || (isTree && Math.random() < d.deplete)) { deplete(o, d.respawn); p.action = null; }
      }
    } else if (o.kind === 'fish') {
      const s = G.SPOTS[o.type], L = G.lvl('fishing');
      if (!G.bestTool(s.tool)) { say(`You need a ${G.TOOL_NAMES[s.tool]}.`); p.action = null; return; }
      if (G.invFree() === 0) { say('Your inventory is too full to hold any more fish.'); p.action = null; return; }
      if (s.bait && !G.invCount(s.bait)) { say(`You have run out of ${G.ITEMS[s.bait].name.toLowerCase()}.`); p.action = null; return; }
      const avail = s.fish.filter(f => G.FISH[f].lvl <= L).reverse();
      for (const k of avail) {
        const f = G.FISH[k];
        if (Math.random() < Math.min(0.9, f.rate * (1 + (L - f.lvl) * 0.02) * G.outfitSpeed('fishing'))) {
          if (s.bait) G.invRemove(s.bait, 1);
          G.invAdd('raw_' + k); G.addXp('fishing', f.xp); G.onGain('raw_' + k, 1); G.clog.act('skill:fishing'); G.clog.find('skill:fishing', 'raw_' + k); G.outfitRoll('fishing'); G.maps.gather('fishing', f.lvl);
          say(`You catch some ${f.name.toLowerCase()}.`);
          break;
        }
      }
    } else if (o.kind === 'stall') {
      G.thieve(G.STALLS[o.type], o, say);
    } else if (o.kind === 'hunt') {
      const d = G.CREATURES[o.type], L = G.lvl('hunter');
      if (G.invFree() === 0) { say('Your inventory is too full.'); p.action = null; return; }
      if (Math.random() < Math.min(0.95, (0.35 + (L - d.lvl) * 0.02) * G.outfitSpeed('hunter'))) {
        G.clog.act('skill:hunter');
        for (const [id, mn, mx] of d.loot) { if (!G.canAdd(id)) continue; const q = G.randInt(mn, mx); G.clog.find('skill:hunter', id, G.invAdd(id, q)); G.onGain(id, q); }
        G.addXp('hunter', d.xp); G.outfitRoll('hunter'); G.maps.gather('hunter', d.lvl); say('You catch something in your trap!');
        deplete(o, d.respawn); p.action = null;
      } else say('Your trap comes up empty. You reset it.');
    } else if (G.GATHER_EXT && G.GATHER_EXT[o.kind]) {
      G.GATHER_EXT[o.kind].attempt(a, say);
    } else if (o.kind === 'course') {
      const d = G.COURSES[o.type], L = G.lvl('agility');
      if (Math.random() < Math.max(0.03, 0.3 - (L - d.lvl) * 0.015)) {
        const dmg = Math.min(p.hp, G.randInt(1, d.dmg)); p.hp -= dmg; p.lastHit = G.tickCount; splat(p, dmg, true);
        G.addXp('agility', Math.round(d.xp / 4)); say('You slip and hurt yourself!');
        if (p.hp <= 0) playerDie();
      } else { G.addXp('agility', d.xp); G.botDone(1); say(`You complete a lap of the ${d.name}.`); }
    }
  }

  function stationStep(a) {
    const p = G.player, r = a.recipe, say = t => { if (!a.silent && !G.fastMode) G.msg(t); };
    if (G.lvl(r.skill) < r.lvl) { say(`You need a ${G.SKILL_INFO[r.skill].name} level of ${r.lvl}.`); p.action = null; return; }
    if (r.tool && !G.bestTool(r.tool)) { say(`You need a ${G.TOOL_NAMES[r.tool]}.`); p.action = null; return; }
    if (!G.hasInputs(r)) { if (!a.done) say("You don't have the materials for that."); p.action = null; return; }
    if (r.out && !G.canAdd(r.out) && !Object.entries(r.inputs).some(([id, q]) => { const c = G.invCount(id); return c > 0 && (!G.ITEMS[id].stack || c <= q); })) { say('Your inventory is too full.'); p.action = null; return; }
    for (const [id, q] of Object.entries(r.inputs)) G.takeInput(id, q);
    if (r.burn && Math.random() < G.burnChance(r) + (a.obj && a.obj.kind === 'fire' ? 0.05 : 0)) {
      G.invAdd('burnt_food'); say(`You accidentally burn the ${G.ITEMS[r.out].name.toLowerCase()}.`);
    } else {
      let q = r.outQty || 1;
      if (r.multi) q = Math.min(8, 1 + Math.floor((G.lvl(r.skill) - r.lvl) / 12));
      if (r.out) { G.invAdd(r.out, q); G.onGain(r.out, q); }
      if (r.id.startsWith('restore_')) { G.clog.act('act:relics'); G.clog.find('act:relics', r.out, q); }
      G.addXp(r.skill, r.xp); G.botDone(q);
      if (!a.silent && !G.fastMode && r.station !== 'range' && !r.multi && r.out) G.msg(`You make ${q > 1 ? q + ' × ' : ''}${G.ITEMS[r.out].name.toLowerCase()}.`);
    }
    a.done = (a.done || 0) + 1;
    p.swingAt = performance.now();
    if (--a.count <= 0) p.action = null;
  }

  // ------------------------------------------------------------ combat
  G.projectiles = [];
  // chance that roll A beats roll B when each is uniform in [0, roll]
  const beat = (a, b) => a > b ? 1 - (b + 2) / (2 * (a + 1)) : a / (2 * (b + 1));
  G.playerAttRoll = () => {
    const p = G.player, b = G.bonuses();
    if (b.type === 'ranged') return (G.eff('ranged') + (p.style === 'accurate' ? 3 : 0) + 8) * (b.racc + 64);
    if (b.type === 'magic') return (G.eff('magic') + 8) * (b.macc + 64);
    return (G.eff('attack') + (p.style === 'accurate' ? 3 : 0) + 8) * (b.acc + 64);
  };
  G.playerDefRoll = () => (G.eff('defence') + (G.player.style === 'defensive' ? 3 : 0) + 8) * (G.bonuses().def + 64);
  G.monAttRoll = d => (d.att + 8) * ((d.attBonus || 0) + 64);
  G.monDefRoll = d => (d.def + 8) * ((d.defBonus || 0) + 64);
  // your chance to land a hit on a monster, and its chance to hit you
  G.hitChanceVs = d => beat(G.playerAttRoll(), G.monDefRoll(d));
  G.monHitChance = d => beat(G.monAttRoll(d), G.playerDefRoll());
  const trackFoe = m => {
    const p = G.player;
    // stats add up across every kill of the same monster type, and reset when you fight something else
    if (!p.lastFoe || p.lastFoe.type !== m.type) p.lastFoe = { m, type: m.type, swings: 0, hits: 0, dealt: 0, taken: 0, theirSwings: 0, theirHits: 0, kills: 0, start: G.tickCount };
    p.lastFoe.m = m; p.lastFoe.t = G.tickCount;
    return p.lastFoe;
  };
  function playerHit(m) {
    const p = G.player, b = G.bonuses(), d = m.d;
    let aRoll, max, spell = null;
    if (b.type === 'ranged') {
      if (!p.equip.ammo || p.ammoQty <= 0) { if (!p.action || !p.action.silent) G.msg('You have no arrows equipped!'); p.action = null; return; }
      p.ammoQty--; if (p.ammoQty <= 0) { p.equip.ammo = null; p.ammoQty = 0; }
      G.dirty.gear = true;
      aRoll = (G.eff('ranged') + (p.style === 'accurate' ? 3 : 0) + 8) * (b.racc + 64); max = G.maxHit();
    } else if (b.type === 'magic') {
      spell = G.currentSpell();
      if (!spell) { if (!p.action || !p.action.silent) G.msg("You don't have the runes or level for a combat spell."); p.action = null; return; }
      G.takeRunes(spell.runes);
      aRoll = (G.eff('magic') + 8) * (b.macc + 64); max = spell.max;
    } else {
      aRoll = (G.eff('attack') + (p.style === 'accurate' ? 3 : 0) + 8) * (b.acc + 64); max = G.maxHit();
    }
    const dRoll = (d.def + 8) * ((d.defBonus || 0) + 64);
    const hit = Math.random() * aRoll > Math.random() * dRoll;
    let dmg = hit ? G.randInt(0, max) : 0;
    dmg = Math.min(dmg, m.hp);
    const lf = trackFoe(m); lf.swings++; if (hit) lf.hits++; lf.dealt += dmg;
    m.hp -= dmg; m.lastHit = G.tickCount; p.lastHit = G.tickCount; p.swingAt = performance.now();
    splat(m, dmg, hit);
    if (b.type !== 'melee' && !G.fastMode) G.projectiles.push({ fx: p.x, fy: p.y, m, t: performance.now(), kind: b.type, c: spell ? spell.c : '#e8d8b0' });
    if (b.type === 'magic') { G.addXp('magic', spell.xp + dmg * 2); if (dmg) G.addXp('hitpoints', Math.round(dmg * 1.33)); }
    else if (dmg > 0) {
      if (b.type === 'ranged') { if (p.style === 'defensive') { G.addXp('ranged', dmg * 2); G.addXp('defence', dmg * 2); } else G.addXp('ranged', dmg * 4); }
      else G.addXp({ accurate: 'attack', aggressive: 'strength', defensive: 'defence' }[p.style], dmg * 4);
      G.addXp('hitpoints', Math.round(dmg * 1.33));
    }
    if (!m.target) m.target = p;
    if (m.hp <= 0) killMonster(m);
  }
  function killMonster(m) {
    m.dead = true; m.target = null;
    m.respawnAt = G.tickCount + m.d.respawn;
    G.clog.act('mob:' + m.type);
    for (const dr of m.d.drops) {
      if (Math.random() >= G.slayer.dropChance(m.type, dr)) continue;
      // big monsters drop piles of ordinary items as banknotes (one stack instead of a pile)
      const n = G.randInt(dr.min || 1, dr.max || 1), note = (dr.noted || (n > 1 && m.d.lvl >= 60)) && G.noteOf(dr.id);
      G.spawnGround(note || dr.id, n, m.x, m.y, true); G.clog.find('mob:' + m.type, dr.id, n);
    }
    if (G.bot.active && !G.bot.paused) G.bot.stats.kills++;
    if (G.player.lastFoe && G.player.lastFoe.m === m) G.player.lastFoe.kills++;
    G.killCredit(m.type);
    G.maps.drop(m);
    const p = G.player;
    if (p.action && p.action.mon === m) p.action = null;
  }
  // what a kill counts towards: quests and the slayer task
  G.killCredit = type => {
    if (G.questKill) G.questKill(type);
    G.slayer.kill(type);
  };
  function monsterHit(m) {
    const p = G.player, d = m.d;
    const aRoll = (d.att + 8) * ((d.attBonus || 0) + 64);
    const dRoll = (G.eff('defence') + (p.style === 'defensive' ? 3 : 0) + 8) * (G.bonuses().def + 64);
    const hit = Math.random() * aRoll > Math.random() * dRoll;
    let dmg = hit ? G.randInt(0, d.maxHit) : 0;
    if (p.prayers.includes('warding')) dmg = Math.floor(dmg * 0.4);
    dmg = Math.min(p.hp, dmg);
    if (p.lastFoe && p.lastFoe.type === m.type) { p.lastFoe.theirSwings++; if (hit) p.lastFoe.theirHits++; p.lastFoe.taken += dmg; p.lastFoe.t = G.tickCount; }
    p.hp -= dmg; p.lastHit = G.tickCount; m.swingAt = performance.now();
    splat(p, dmg, hit);
    if (p.hp <= 0) { playerDie(); return; }
    if (p.retaliate && !p.action && !p.path.length) p.action = { type: 'attack', mon: m };
  }
  function playerDie() {
    const p = G.player;
    const tw = G.nearestTown(p.x, p.y);
    G.msg(`Oh dear, you are dead! You wake up in ${tw.name}.`, 'bad');
    p.x = p.px = tw.spawn.x; p.y = p.py = tw.spawn.y;
    p.hp = G.maxHp(); p.path = []; p.action = null;
    for (const m of G.monsters) if (m.target === p) m.target = null;
    if (G.bot.active) G.bot.onDeath();
  }

  // ------------------------------------------------------------ monsters
  const inBox = (b, x, y, pad = 0) => x >= b[0] - pad && x <= b[2] + pad && y >= b[1] - pad && y <= b[3] + pad;
  const monsterAt = (x, y, self) => G.monsters.some(m => m !== self && !m.dead && m.x === x && m.y === y);
  function randomFree(box) {
    for (let i = 0; i < 200; i++) {
      const x = G.randInt(box[0], box[2]), y = G.randInt(box[1], box[3]);
      if (G.walkable(x, y)) return { x, y };
    }
    return { x: box[0], y: box[1] };
  }
  G.spawnMonsters = () => {
    G.monsters = []; let id = 0;
    for (const s of G.SPAWNS) {
      const d = G.MONSTERS[s.type];
      for (let k = 0; k < s.n; k++) {
        const pos = randomFree(s.box);
        G.monsters.push({ id: id++, type: s.type, d, box: s.box, x: pos.x, y: pos.y, px: pos.x, py: pos.y, hp: d.hp,
          target: null, attackTimer: 0, dead: false, respawnAt: 0, splats: [], lastHit: -999, dir: 'right', swingAt: 0 });
      }
    }
  };
  function stepToward(m, tx, ty) {
    const p = G.player;
    const dx = Math.sign(tx - m.x), dy = Math.sign(ty - m.y);
    const cands = [[dx, dy], [dx, 0], [0, dy]].filter(([a, b]) => a || b);
    for (const [ax, ay] of cands) {
      const nx = m.x + ax, ny = m.y + ay;
      if (!G.walkable(nx, ny) || (nx === p.x && ny === p.y) || monsterAt(nx, ny, m)) continue;
      if (ax && ay && (!G.walkable(m.x + ax, m.y) || !G.walkable(m.x, m.y + ay))) continue;
      G.setDir(m, ax, ay); m.x = nx; m.y = ny; return;
    }
  }
  function monstersTick() {
    const p = G.player, tick = G.tickCount, cb = G.combatLevel();
    for (const m of G.monsters) {
      m.px = m.x; m.py = m.y;
      if (m.dead) {
        if (tick >= m.respawnAt) {
          const pos = randomFree(m.box);
          Object.assign(m, { x: pos.x, y: pos.y, px: pos.x, py: pos.y, hp: m.d.hp, dead: false, target: null });
        }
        continue;
      }
      // monsters far from the player idle (saves work on a big map); they still respawn
      if (!m.target && (Math.abs(m.x - p.x) > 40 || Math.abs(m.y - p.y) > 32)) continue;
      if (m.attackTimer > 0) m.attackTimer--;
      const d = m.d;
      if (m.target) {
        if (!inBox(m.box, p.x, p.y, 8)) { m.target = null; continue; }
        const dist = G.cheb(m, p);
        if (dist === 1) {
          G.face(m, p);
          if (m.attackTimer <= 0) { monsterHit(m); m.attackTimer = d.speed; }
        } else stepToward(m, p.x, p.y);
      } else {
        if (m.hp < d.hp && tick % 20 === 0) m.hp++;
        if (d.aggressive && cb <= d.lvl * 2 && G.cheb(m, p) <= 3 && inBox(m.box, p.x, p.y, 2)) { m.target = p; m.attackTimer = 2; }
        else if (Math.random() < 0.08) {
          const nx = m.x + G.randInt(-1, 1), ny = m.y + G.randInt(-1, 1);
          if ((nx !== m.x || ny !== m.y) && inBox(m.box, nx, ny) && G.walkable(nx, ny) && !(nx === p.x && ny === p.y) && !monsterAt(nx, ny, m)) {
            G.setDir(m, nx - m.x, ny - m.y); m.x = nx; m.y = ny;
          }
        }
      }
    }
  }

  // ------------------------------------------------------------ player tick
  function ensurePath(a, tx, ty) {
    const p = G.player;
    if (p.path.length) return;
    const path = G.findPath(p.x, p.y, tx, ty, true);
    if (!path) { if (!a.silent) G.msg("I can't reach that."); if (a.obj) a.obj.badUntil = G.tickCount + 100; p.action = null; return; }
    p.path = path;
  }
  G.bestSeed = () => {
    let best = null;
    for (const x of G.player.inv) if (x && G.ITEMS[x.id].seed) { const c = G.CROPS[G.ITEMS[x.id].seed]; if (G.lvl('farming') >= c.lvl && (!best || c.lvl > G.CROPS[G.ITEMS[best].seed].lvl)) best = x.id; }
    return best;
  };
  function farmStep(a) {
    const p = G.player, o = a.obj, say = t => { if (!a.silent && !G.fastMode) G.msg(t); };
    if (!o.crop) {
      const seedId = a.seed && G.invCount(a.seed) ? a.seed : G.bestSeed();
      if (!seedId) { say('You have no seeds you can plant here.'); p.action = null; return; }
      const c = G.CROPS[G.ITEMS[seedId].seed];
      if (G.lvl('farming') < c.lvl) { say(`You need a Farming level of ${c.lvl} to plant that.`); p.action = null; return; }
      if (!a.started) { a.started = true; p.actionTimer = 3; return; }
      if (p.actionTimer > 0) return;
      G.invRemove(seedId, 1); o.crop = G.ITEMS[seedId].seed; o.growLeft = c.grow; o.left = G.randInt(c.yield[0], c.yield[1]);
      G.addXp('farming', c.plantXp); say(`You plant some ${c.name.toLowerCase()} seeds.`); p.action = null;
      return;
    }
    const c = G.CROPS[o.crop];
    if (o.growLeft > 0) { say(`The ${c.name.toLowerCase()} is still growing (${Math.round(100 - o.growLeft / c.grow * 100)}%).`); p.action = null; return; }
    if (!G.canAdd(o.crop)) { say('Your inventory is too full.'); p.action = null; return; }
    if (!a.started) { a.started = true; p.actionTimer = 2; return; }
    if (p.actionTimer > 0) return;
    p.actionTimer = 3;
    G.invAdd(o.crop); G.onGain(o.crop, 1); G.clog.act('skill:farming'); G.clog.find('skill:farming', o.crop); G.addXp('farming', c.harvestXp); G.maps.gather('farming', c.lvl);
    if (--o.left <= 0) { o.crop = null; o.growLeft = 0; say('You harvest the last of the crop.'); p.action = null; }
  }
  function playerTick() {
    const p = G.player;
    p.px = p.x; p.py = p.y;
    if (p.sailing) { sailTick(); return; }
    if (p.ship.sea) { G.ship.tick(); return; }
    if (p.stunUntil > G.tickCount) { p.path = []; return; }
    if (p.teleporting && teleportTick()) return;
    if (p.path.length) {
      const n = p.path[0];
      if (G.walkable(n.x, n.y)) { p.path.shift(); G.setDir(p, n.x - p.x, n.y - p.y); p.x = n.x; p.y = n.y; }
      else p.path = [];
      // Agility: a chance to cover an extra tile each step
      if (p.path.length && Math.random() < G.lvl('agility') / 400) {
        const n2 = p.path[0];
        if (G.walkable(n2.x, n2.y)) { p.path.shift(); G.setDir(p, n2.x - p.x, n2.y - p.y); p.x = n2.x; p.y = n2.y; }
      }
    }
    if (p.attackTimer > 0) p.attackTimer--;
    if (p.actionTimer > 0) p.actionTimer--;
    if (p.eatCd > 0) p.eatCd--;
    const a = p.action; if (!a) return;

    if (a.type === 'attack') {
      const m = a.mon;
      if (m.dead) { p.action = null; return; }
      const dist = G.cheb(p, m), rng = G.bonuses().range;
      if (dist >= 1 && dist <= rng) {
        p.path = []; G.face(p, m);
        if (p.attackTimer <= 0) { playerHit(m); p.attackTimer = G.bonuses().speed; }
      } else {
        const last = p.path[p.path.length - 1];
        if (!last || Math.max(Math.abs(last.x - m.x), Math.abs(last.y - m.y)) !== 1) {
          const path = G.findPath(p.x, p.y, m.x, m.y, true);
          if (!path) { if (!a.silent) G.msg("I can't reach that."); p.action = null; return; }
          p.path = path;
        }
      }
      return;
    }
    if (a.type === 'pickup') {
      const gi = a.item;
      if (!G.ground.includes(gi)) { p.action = null; return; }
      if (p.x === gi.x && p.y === gi.y) {
        if (G.canAdd(gi.id)) {
          const n = G.invAdd(gi.id, gi.qty);
          gi.qty -= n; if (gi.qty <= 0) G.ground.splice(G.ground.indexOf(gi), 1);
          G.onGain(gi.id, n); G.maps.taken(gi);
        } else if (!a.silent) G.msg("You don't have enough inventory space.");
        p.action = null;
      } else if (!p.path.length) {
        const path = G.findPath(p.x, p.y, gi.x, gi.y, false);
        if (!path) { p.action = null; gi.bad = true; } else p.path = path;
      }
      return;
    }

    if (a.type === 'craft') {
      if (!a.started) { a.started = true; p.actionTimer = Math.max(p.actionTimer, 1); }
      if (p.actionTimer > 0) return;
      p.actionTimer = a.recipe.ticks || 4;
      stationStep(a);
      return;
    }
    if (a.type === 'firemake') {
      if (!a.started) { a.started = true; p.actionTimer = Math.max(p.actionTimer, 2); if (!a.silent && !G.fastMode) G.msg('You attempt to light the logs.'); }
      if (p.actionTimer > 0) return;
      p.actionTimer = 4;
      if (!G.invCount(a.log) || !fireOkTile(p.x, p.y)) { p.action = null; return; }
      const [lvl, xp] = G.FIRE_LOGS[a.log];
      if (Math.random() < Math.min(0.95, 0.45 + (G.lvl('firemaking') - lvl) * 0.03)) {
        G.invRemove(a.log, 1); G.addFire(p.x, p.y); G.addXp('firemaking', xp); G.botDone(1);
        if (!a.silent && !G.fastMode) G.msg('The fire catches and the logs begin to burn.');
        p.action = null;
        for (const [dx, dy] of [[-1, 0], [1, 0], [0, 1], [0, -1]]) if (fireOkTile(p.x + dx, p.y + dy)) { p.path = [{ x: p.x + dx, y: p.y + dy }]; break; }
      }
      return;
    }
    const o = a.obj;
    if (G.cheb(p, o) !== 1 || p.path.length) { if (!p.path.length) ensurePath(a, o.x, o.y); return; }
    G.face(p, o);
    switch (a.type) {
      case 'bank': p.action = null; if (a.cb) a.cb(); else G.ui.openBank(o); return;
      case 'shop': p.action = null; if (a.cb) a.cb(); else G.ui.openShop(o); return;
      case 'shipwright': p.action = null; G.ship.openYard(); return;
      case 'dock': p.action = null; if (a.cb) a.cb(); else G.ui.openDock(o.dock); return;
      case 'npc': p.action = null; if (a.cb) a.cb(); else if (o.type === 'quest') G.ui.openQuestGiver(o); else G.ui.openSlayer(o); return;
      case 'lodestone': p.action = null; G.activateLode(o); G.ui.openLodestones(); return;
      case 'tradepost': p.action = null; G.ui.openMarket(o); return;
      case 'home': p.action = null; G.home.use(o); return;
      case 'farm': G.inGather = true; try { farmStep(a); } finally { G.inGather = false; } return;
      case 'gather':
        if (o.depleted) { p.action = null; return; }
        if (!a.started) {
          a.started = true; p.actionTimer = Math.max(p.actionTimer, 2);
          if (!a.silent) G.msg({ tree: 'You swing your axe at the tree.', rock: 'You swing your pickaxe at the rock.', fish: 'You attempt to catch some fish.',
            stall: 'You reach for the stall…', hunt: 'You set your trap and wait.', course: 'You start a lap of the course.' }[o.kind] || (G.GATHER_EXT[o.kind] || {}).start);
        }
        if (p.actionTimer > 0) return;
        p.actionTimer = o.kind === 'course' ? G.COURSES[o.type].lap : o.kind === 'stall' ? 5 : G.GATHER_EXT[o.kind] ? G.GATHER_EXT[o.kind].ticks : 8;
        G.inGather = true; try { gatherAttempt(a); } finally { G.inGather = false; }   // couriers (lore.js) only bank gathered items
        return;
      case 'station':
        if (!a.recipe) { p.action = null; G.ui.openStation(o); return; }
        if (!a.started) { a.started = true; p.actionTimer = Math.max(p.actionTimer, 1); }
        if (p.actionTimer > 0) return;
        p.actionTimer = a.recipe.ticks || 8;
        stationStep(a);
        return;
    }
  }

  // ------------------------------------------------------------ world tick
  G.step = function () {
    G.tickCount++;
    G.botTick();
    playerTick(); lodeCheck(); G.home.tick();
    if (G.marketTick) G.marketTick();
    monstersTick();
    for (let i = G.depleted.length - 1; i >= 0; i--) {
      const o = G.depleted[i];
      if (G.tickCount >= o.respawnAt) { o.depleted = false; G.depleted.splice(i, 1); }
    }
    if (G.tickCount % 10 === 0) G.ground = G.ground.filter(g => g.expire > G.tickCount);
    const p = G.player;
    if (G.tickCount % (p.prayers.includes('rejuvenate') ? 15 : 30) === 0 && p.hp < G.maxHp()) p.hp++;
    if (p.prayers.length) {
      let dr = 0; for (const id of p.prayers) dr += G.PRAYER_BY_ID[id].drain;
      p.prayer -= dr / 100;
      if (p.prayer <= 0) { p.prayer = 0; p.prayers = []; G.msg('You have run out of prayer points.', 'bad'); }
      G.dirty.prayer = true;
    }
    if (G.tickCount % 100 === 0) for (const k in p.boosts) { if (--p.boosts[k] <= 0) delete p.boosts[k]; G.dirty.skills = true; }
    for (let i = G.fires.length - 1; i >= 0; i--) if (G.tickCount >= G.fires[i].expire) G.removeFire(G.fires[i]);
    for (const o of G.PATCHES) if (o.crop && o.growLeft > 0) o.growLeft--;
    if (G.bot.active && !G.bot.paused) G.bot.stats.ticks++;
  };

  // ------------------------------------------------------------ save / load
  G.save = () => {
    const p = G.player, B = G.bot, at = p.sailing ? G.DOCKS[p.sailing.to].land : p.ship.sea ? G.DOCKS[p.ship.sea.from].land : p;   // at sea: the dock, where any version can load it
    const data = {
      v: 1, world: G.WORLD_VERSION, savedAt: Date.now() - (B.active && !B.paused ? G.backlog || 0 : 0),   /* time not caught up on yet still counts next time */ offline: G.offlineEnabled !== false,
      player: { x: at.x, y: at.y, hp: p.hp, skills: p.skills, inv: p.inv, equip: p.equip, ammoQty: p.ammoQty, coins: p.coins, bank: p.bank,
        style: p.style, retaliate: p.retaliate, prayer: p.prayer, slayer: p.slayer, slay: p.slay, maps: p.maps, ship: G.ship.save(p), spell: p.spell, lodestones: p.lodestones, home: p.home, toolbelt: p.toolbelt, offers: p.offers, boxes: G.boxes(), quests: p.quests || {}, qtrack: p.qtrack || null, courierOff: !!p.courierOff, clog: p.clog, goals: p.goals, pets: p.pets, tasks: p.tasks, tut: p.tut, loadouts: p.loadouts },
      patches: G.PATCHES.map(o => o.crop ? [o.crop, o.growLeft, o.left] : 0), speed: G.speed || 1, skills24: true, skills27: true,
      bot: { active: B.active, paused: B.paused, task: B.task, stats: B.stats, queue: B.queue, qi: B.qi, loop: B.loop, useLodes: B.useLodes, autoGear: B.autoGear, prep: B.prep },
    };
    try { localStorage.setItem(G.SAVE_KEY, JSON.stringify(data)); } catch (e) { /* storage full or blocked */ }
  };
  G.load = () => {
    let data;
    try { data = JSON.parse(localStorage.getItem(G.SAVE_KEY)); } catch (e) { data = null; }
    if (!data || !data.player) return null;
    const p = G.newPlayer(), s = data.player;
    for (const k of G.SKILLS) if (typeof s.skills[k] === 'number') p.skills[k] = s.skills[k];
    p.coins = Math.max(0, Math.floor(s.coins || 0));
    p.inv = (s.inv || []).slice(0, 28).map(x => (x && G.ITEMS[x.id] ? { id: x.id, qty: x.qty } : null));
    p.inv = p.inv.map(x => { if (x && x.id === 'coins') { p.coins += x.qty; return null; } return x; });  // older saves kept coins in a slot
    while (p.inv.length < 28) p.inv.push(null);
    p.equip = { weapon: null, head: null, body: null, legs: null, shield: null, ammo: null, cape: null, neck: null, hands: null, feet: null, ring: null };
    for (const k in p.equip) if (s.equip && G.ITEMS[s.equip[k]]) p.equip[k] = s.equip[k];
    p.bank = {};
    for (const id in s.bank || {}) if (G.ITEMS[id] && s.bank[id] > 0) p.bank[id] = s.bank[id];
    p.home = G.home.load(s.home, p); G.home.apply();   // older saves have none. Before the position, which may be indoors, and the patches, which may include the garden's
    if (data.world === G.WORLD_VERSION && G.walkable(s.x, s.y)) { p.x = p.px = s.x; p.y = p.py = s.y; }
    else data.movedWorld = true;
    p.hp = Math.max(1, Math.min(G.maxHp(), s.hp || G.maxHp()));
    p.style = s.style || 'accurate'; p.retaliate = s.retaliate !== false;
    p.ammoQty = p.equip.ammo ? Math.max(0, s.ammoQty | 0) : 0; if (!p.ammoQty) p.equip.ammo = null;
    p.prayer = Math.min(G.lvl('prayer'), typeof s.prayer === 'number' ? s.prayer : G.lvl('prayer'));
    p.slayer = s.slayer && G.MONSTERS[s.slayer.type] ? s.slayer : null;
    p.slay = G.slayer.load(s.slay);   // older saves have none: points start at 0
    p.spell = s.spell && (s.spell === 'auto' || G.SPELL_BY_ID[s.spell]) ? s.spell : 'auto';
    p.lodestones = (s.lodestones || []).filter(n => G.TOWNS.some(t => t.name === n));
    p.boxes = { wood: {}, ore: {} };
    for (const k of ['wood', 'ore']) for (const id in (s.boxes && s.boxes[k]) || {}) if (G.ITEMS[id] && s.boxes[k][id] > 0) p.boxes[k][id] = s.boxes[k][id] | 0;
    p.toolbelt = [...new Set((s.toolbelt || []).filter(id => G.canBelt(id)))];
    p.quests = {};
    for (const id in s.quests || {}) if (G.QUEST_BY_ID && G.QUEST_BY_ID[id]) p.quests[id] = { s: s.quests[id].s | 0, n: s.quests[id].n | 0 };
    p.courierOff = !!s.courierOff;
    const qt = s.qtrack && typeof s.qtrack === 'object' ? s.qtrack : {};
    p.qtrack = { id: G.QUEST_BY_ID && G.QUEST_BY_ID[qt.id] ? qt.id : null, arrow: qt.arrow !== false, min: !!qt.min, none: !!qt.none };
    p.goals = G.goals.load(s.goals);   // older saves have none: the planner starts empty
    p.offers = G.market ? G.market.load(s.offers) : [];
    p.clog = G.clog.load(s.clog, data);   // older saves have none: it is filled in from what you own and your quests
    p.pets = G.pets.load(s.pets);   // older saves have none: no companion has joined you yet
    p.tasks = G.tasks.load(s.tasks, data);   // older saves have none: quests, lodestones and recorded kills are filled in. Needs p.clog and p.quests
    p.tut = G.tutorial.load(s.tut);   // older saves have none: no tutorial for players who already know the game
    p.maps = G.maps.load(s.maps, data);   // older saves have none
    p.loadouts = G.loadouts.load(s.loadouts);   // older saves have none: all ten slots are free
    p.ship = G.ship.load(s.ship, data); G.ship.restore(p);   // older saves have none: no boat yet. Needs the position, which it changes if they were at sea
    (data.patches || []).forEach((v, i) => { const o = G.PATCHES[i]; if (o && v && G.CROPS[v[0]]) { o.crop = v[0]; o.growLeft = v[1]; o.left = v[2]; } });
    G.speed = [1, 2, 3, 4, 5, 10].includes(data.speed) ? data.speed : 1;
    if (!data.skills24 && G.STARTER_EXTRAS) { for (const [id, q] of G.STARTER_EXTRAS.inv) p.bank[id] = (p.bank[id] || 0) + q; for (const id in G.STARTER_EXTRAS.bank) p.bank[id] = (p.bank[id] || 0) + G.STARTER_EXTRAS.bank[id]; data.newSkills = true; }
    else if (!data.skills27) { p.bank.trowel = (p.bank.trowel || 0) + 1; data.loreSkills = true; }   // Channelling, Excavation and Tinkering arrive
    G.offlineEnabled = data.offline !== false;
    return data;
  };
})();
