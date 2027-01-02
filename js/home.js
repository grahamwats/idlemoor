// ---------------------------------------------------------------------------
// The player's own home, on the plot west of Idlemoor (G.HOME_PLOT, set out at the end of G.buildWorld).
// The house is real land: walls and floors are written into G.tiles and the furniture stands in G.objects, so
// walking, tapping, the range, the workbench and the farm patch all work the way they do everywhere else.
// Saved on the player as home: { deed, rooms: [id], put: { spot: furniture item } }.
// ---------------------------------------------------------------------------
(function () {
  const U = G.ui, R = G.R, T = R.T || 32, PLOT = G.HOME_PLOT, MAX_LODGERS = 5, NAME = 'Home';
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fmt = n => n.toLocaleString();

  // ------------------------------------------------------------ data (all positions count from the plot's top left corner)
  const H = G.home = { NAME, DEED: 1000 };
  // what can stand on each kind of spot
  const SPOT = {
    seat: ['Seat', ['wooden_chair', 'oak_chair', 'yew_throne', 'elder_throne']],
    table: ['Table', ['wooden_table', 'oak_table', 'yew_desk']],
    bed: ['Bed', ['plank_bed', 'oak_bed', 'maple_bed', 'yew_bed']],
    store: ['Storage', ['oak_wardrobe', 'oak_chest', 'maple_cabinet']],
    shelf: ['Shelf', ['bookcase', 'maple_cabinet']],
    rug: ['Rug', ['hide_rug', 'gilded_rug']],
    light: ['Light', ['candle_stand', 'maple_lantern']],
    plant: ['Plant', ['potted_fern', 'maple_planter']],
    show: ['Showpiece', ['elder_clock', 'elder_harp', 'yew_throne', 'elder_throne']],
  };
  // box: [x0, y0, x1, y1] with the walls. fix: what comes with the room. spots: [kind, x, y]
  const ROOMS = H.ROOMS = {
    hall: { name: 'Hall', icon: '🚪', lvl: 1, cost: {}, box: [6, 5, 12, 10], text: 'Fill every spot here and a lodestone appears, so you can teleport home.',
      spots: [['light', 7, 6], ['shelf', 8, 6], ['plant', 11, 6], ['rug', 9, 7], ['seat', 7, 8], ['table', 8, 8]] },
    kitchen: { name: 'Kitchen', icon: '🍳', lvl: 5, cost: { plank: 12, coins: 750 }, box: [0, 5, 6, 10], text: 'Comes with a cooking range.', fix: [['range', 1, 6]],
      spots: [['shelf', 2, 6], ['light', 5, 6], ['seat', 2, 8], ['table', 3, 8], ['plant', 5, 9]] },
    bedroom: { name: 'Bedroom', icon: '🛏️', lvl: 10, cost: { plank: 16, coins: 1200 }, box: [12, 5, 18, 10], text: 'Rest in any bed here to get your health back.',
      spots: [['bed', 17, 7], ['store', 13, 6], ['light', 17, 6], ['rug', 15, 8], ['seat', 13, 9], ['plant', 17, 9]] },
    garden: { name: 'Garden', icon: '🌱', lvl: 15, cost: { oak_plank: 8, coins: 1500 }, box: [0, 11, 7, 14], open: true, text: 'Comes with a farm patch.', fix: [['patch', 2, 12]],
      spots: [['seat', 5, 12], ['table', 6, 12], ['plant', 4, 14], ['plant', 7, 14], ['light', 7, 11]] },
    workshop: { name: 'Workshop', icon: '🪚', lvl: 20, cost: { oak_plank: 16, coins: 2500 }, box: [12, 0, 18, 5], text: 'Comes with a workbench.', fix: [['workbench', 17, 1]],
      spots: [['light', 13, 1], ['store', 14, 1], ['shelf', 15, 1], ['table', 17, 4], ['seat', 16, 4]] },
    study: { name: 'Study', icon: '📚', lvl: 30, cost: { oak_plank: 24, coins: 4000 }, box: [6, 0, 12, 5], text: 'A quiet room for books and fine pieces.',
      spots: [['shelf', 7, 1], ['shelf', 8, 1], ['seat', 9, 1], ['table', 9, 2], ['show', 11, 1], ['rug', 9, 3], ['light', 11, 4], ['plant', 7, 4]] },
    trophy: { name: 'Trophy room', icon: '🏆', lvl: 45, cost: { maple_plank: 24, coins: 8000 }, box: [0, 0, 6, 5], text: 'Shows the bosses you have beaten and the collection log pages you have finished.',
      fix: [['plinth', 1, 1], ['plinth', 2, 1], ['plinth', 3, 1], ['plinth', 4, 1], ['ledger', 5, 1]],
      spots: [['rug', 3, 3], ['light', 1, 4], ['seat', 2, 4], ['show', 5, 4]] },
  };
  // doorways between rooms, each open once both rooms stand. Rooms joined by a doorway are neighbours
  const DOORS = [['hall', 'kitchen', 6, 7], ['hall', 'bedroom', 12, 7], ['hall', 'study', 9, 5], ['kitchen', 'trophy', 3, 5], ['bedroom', 'workshop', 15, 5], ['study', 'trophy', 6, 2], ['study', 'workshop', 12, 2]];
  const FRONT = [9, 10], MID = [9, 8], LODE = [11, 9];
  const SPOTS = H.SPOTS = {};   // id -> { id, room, kind, x, y }. The id is saved: add new spots at the end of a room's list
  for (const room in ROOMS) ROOMS[room].spots.forEach(([kind, x, y], i) => { const id = `${room}_${i}`; SPOTS[id] = { id, room, kind, x: PLOT.x + x, y: PLOT.y + y }; });
  const fits = (spot, id) => SPOT[spot.kind][1].includes(id);
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

  // ------------------------------------------------------------ state
  const me = () => G.player, st = () => me().home || (me().home = H.empty());
  H.empty = () => ({ deed: false, rooms: [], put: {} });
  H.has = room => st().rooms.includes(room);
  H.near = () => { const p = me(); return !G.afloat() && p.x >= PLOT.x - 4 && p.x < PLOT.x + PLOT.w + 4 && p.y >= PLOT.y - 4 && p.y < PLOT.y + PLOT.h + 4; };
  const joined = (room, rooms) => room === 'garden' ? rooms.includes('hall') : DOORS.some(([a, b]) => (a === room && rooms.includes(b)) || (b === room && rooms.includes(a)));
  const spotsOf = room => Object.values(SPOTS).filter(s => s.room === room);
  H.filled = room => spotsOf(room).filter(s => st().put[s.id]).length;
  H.finished = room => H.has(room) && H.filled(room) === spotsOf(room).length;
  // a saved home, checked. Pieces that no longer have a place go to the bank, so nothing is lost
  H.load = (s, p) => {
    const o = H.empty(); if (!s || typeof s !== 'object' || !s.deed) return o;
    o.deed = true; o.rooms.push('hall');
    const want = (Array.isArray(s.rooms) ? s.rooms : []).filter(r => own(ROOMS, r));
    for (let more = true; more;) { more = false; for (const r of want) if (!o.rooms.includes(r) && joined(r, o.rooms)) { o.rooms.push(r); more = true; } }
    const put = s.put && typeof s.put === 'object' ? s.put : {};
    for (const k of Object.keys(put)) {
      const id = put[k]; if (typeof id !== 'string' || !G.FURNITURE.includes(id)) continue;
      if (own(SPOTS, k) && o.rooms.includes(SPOTS[k].room) && fits(SPOTS[k], id)) o.put[k] = id; else p.bank[id] = (p.bank[id] || 0) + 1;
    }
    return o;
  };

  // ------------------------------------------------------------ writing the house into the world
  let base = null, mine = [], patch = null;
  const at = (x, y) => (PLOT.y + y) * G.W + PLOT.x + x;
  const chunkOf = o => G.chunkObjs[((o.y / G.CH) | 0) * G.CWc + ((o.x / G.CH) | 0)];
  const drop = (list, o) => { const i = list.indexOf(o); if (i >= 0) list.splice(i, 1); };
  const add = o => { G.objects.push(o); G.objAt[o.y * G.W + o.x] = o; chunkOf(o).push(o); mine.push(o); return o; };
  const make = (kind, type, x, y, more) => add(Object.assign({ id: 1e6 + mine.length, kind, type, x: PLOT.x + x, y: PLOT.y + y, depleted: false, respawnAt: 0, block: true, seed: (x * 7 + y * 3) % 10 / 10, comp: G.comp[at(x, y)] }, more));
  H.apply = () => {
    const s = st(), W = G.W, tiles = G.tiles;
    if (!base) { base = []; for (let y = 0; y < PLOT.h; y++) for (let x = 0; x < PLOT.w; x++) base.push(tiles[at(x, y)]); }
    for (const o of mine) { drop(G.objects, o); drop(chunkOf(o), o); if (G.objAt[o.y * W + o.x] === o) G.objAt[o.y * W + o.x] = null; }
    mine = [];
    for (const f of G.fires.slice()) if (inPlot(f.x, f.y)) G.removeFire(f);
    for (let y = 0; y < PLOT.h; y++) for (let x = 0; x < PLOT.w; x++) tiles[at(x, y)] = base[y * PLOT.w + x];
    if (s.deed) {
      const boxes = s.rooms.map(r => ROOMS[r]).filter(r => !r.open).map(r => r.box);
      for (const [x0, y0, x1, y1] of boxes) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) tiles[at(x, y)] = G.T.WALL;
      for (const [x0, y0, x1, y1] of boxes) for (let y = y0 + 1; y < y1; y++) for (let x = x0 + 1; x < x1; x++) tiles[at(x, y)] = G.T.FLOOR;
      for (const [a, b, x, y] of DOORS) if (H.has(a) && H.has(b)) tiles[at(x, y)] = G.T.FLOOR;
      tiles[at(...FRONT)] = G.T.FLOOR;
      for (let y = FRONT[1] + 1; y < PLOT.h; y++) tiles[at(FRONT[0], y)] = G.T.PATH;
      for (const r of s.rooms) for (const [kind, x, y] of ROOMS[r].fix || []) {
        if (kind !== 'patch') { const own = kind === 'plinth' || kind === 'ledger'; make(own ? 'home' : kind, kind, x, y, kind === 'plinth' ? { n: x - 1 } : null); continue; }
        if (patch) add(patch); else { patch = make('patch', 'patch', x, y); G.PATCHES.push(patch); }   // always the last patch, so saves keep the others in order
      }
      for (const k in s.put) { const q = SPOTS[k]; make('home', 'piece', q.x - PLOT.x, q.y - PLOT.y, { item: s.put[k], spot: q, block: q.kind !== 'rug' }); }
      if (H.finished('hall')) make('lodestone', 'lodestone', ...LODE, { town: NAME });
    }
    if (patch && !H.has('garden')) { drop(G.PATCHES, patch); patch = null; }
    // nobody and nothing stays shut inside a wall or a wardrobe
    const mx = PLOT.x + MID[0], my = PLOT.y + MID[1], p = me();
    for (const g of G.ground) if (inPlot(g.x, g.y) && !G.walkable(g.x, g.y)) { g.x = mx; g.y = my; }
    if (inPlot(p.x, p.y) && !G.walkable(p.x, p.y)) { p.x = p.px = mx; p.y = p.py = my; p.path = []; }
    for (const m of G.monsters) if (inPlot(m.x, m.y) && !G.walkable(m.x, m.y)) { m.x = m.px = PLOT.x + FRONT[0]; m.y = m.py = PLOT.y + PLOT.h - 1; }
    p.path = p.path.every(q => G.walkable(q.x, q.y)) ? p.path : [];
    R.refreshArea(PLOT.x, PLOT.y, PLOT.x + PLOT.w - 1, PLOT.y + PLOT.h - 1);
  };
  const inPlot = (x, y) => x >= PLOT.x && y >= PLOT.y && x < PLOT.x + PLOT.w && y < PLOT.y + PLOT.h;
  const indoors = (x, y) => inPlot(x, y) && G.tiles[y * G.W + x] === G.T.FLOOR;

  // the hall's lodestone: a stand-in for a town, for G.lodeTeleport
  H.lode = name => name === NAME && H.finished('hall') ? { name: NAME, spawn: { x: PLOT.x + MID[0], y: PLOT.y + MID[1] } } : undefined;
  H.lodeRow = () => !H.lode(NAME) ? '' : `<div class="route">🏠<div class="rd"><b>${NAME}</b><small>${H.near() ? 'You are here' : 'The lodestone in your hall'}</small></div><button data-town="${NAME}" ${H.near() ? 'disabled' : ''}>Teleport</button></div>`;

  // ------------------------------------------------------------ buying, building and furnishing. Materials come from the pack first, then the bank
  const have = id => G.invCount(id) + (me().bank[id] || 0);
  const fromBank = (id, n) => { const b = me().bank; if (!(b[id] > 0)) return 0; const k = Math.min(n, b[id]); b[id] -= k; if (!b[id]) delete b[id]; G.dirty.bank = true; return k; };
  const take = (id, n) => { const k = G.invRemove(id, n); if (k < n) fromBank(id, n - k); };
  const give = id => { if (G.canAdd(id) && G.invAdd(id)) return 'pack'; const b = me().bank; b[id] = (b[id] || 0) + 1; G.dirty.bank = true; return 'bank'; };
  const name = id => G.ITEMS[id].name, low = id => name(id).toLowerCase();
  const costText = c => Object.entries(c).map(([id, n]) => id === 'coins' ? `${fmt(n)} coins` : `${n} ${n === 1 ? low(id) : G.plural(name(id))}`).join(' and ');
  const no = t => { G.msg(t, 'bad'); return false; };
  const changed = () => { H.apply(); G.save(); redraw(); };
  H.buy = () => {
    const s = st(); if (s.deed) return false;
    if (!H.near()) return no('Visit the plot west of Idlemoor to buy it.');
    if (have('coins') < H.DEED) return no(`The deed costs ${fmt(H.DEED)} coins.`);
    take('coins', H.DEED); s.deed = true; s.rooms = ['hall'];
    G.msg('The plot is yours! Your hall is standing. Step inside and start furnishing.', 'lvl');
    changed(); return true;
  };
  // why a room can't be built yet, or '' when it can
  H.blocked = room => {
    const r = ROOMS[room];
    if (!st().deed) return 'Buy the deed first';
    if (!joined(room, st().rooms)) return `Build next to a room you have: ${DOORS.filter(d => d.includes(room)).map(d => ROOMS[d[0] === room ? d[1] : d[0]].name.toLowerCase()).join(' or ')}`;
    if (G.lvl('construction') < r.lvl) return `Needs Construction ${r.lvl}`;
    const short = Object.keys(r.cost).filter(id => have(id) < r.cost[id]);
    return short.length ? `You still need ${costText(Object.fromEntries(short.map(id => [id, r.cost[id] - have(id)])))}` : '';
  };
  H.buildRoom = room => {
    const s = st(); if (!own(ROOMS, room) || H.has(room)) return false;
    const why = H.blocked(room); if (why) return no(why + '.');
    if (!H.near()) return no('Go to your home to build there.');
    for (const id in ROOMS[room].cost) take(id, ROOMS[room].cost[id]);
    s.rooms.push(room); G.msg(`You build the ${ROOMS[room].name.toLowerCase()}.`, 'lvl');
    changed(); return true;
  };
  H.place = (k, id) => {
    const s = st(), q = own(SPOTS, k) && SPOTS[k];
    if (!q || !H.has(q.room) || !fits(q, id) || s.put[k] === id) return false;
    if (!H.near()) return no('Go to your home to furnish it.');
    if (!have(id)) return no(`You don't have a ${low(id)}.`);
    const old = s.put[k], full = H.finished('hall');
    take(id, 1); s.put[k] = id;
    const to = old && give(old);
    G.msg(`You set up the ${low(id)}.${old ? ` The ${low(old)} goes back to your ${to}.` : ''}`);
    if (!full && H.finished('hall')) G.msg('Your hall is finished! A lodestone hums into life: you can teleport home from the lodestone list.', 'lvl');
    changed(); return true;
  };
  H.takeBack = k => {
    const s = st(), id = own(s.put, k) && s.put[k]; if (!id) return false;
    if (!H.near()) return no('Go to your home to change the furniture.');
    delete s.put[k]; G.msg(`The ${low(id)} goes back to your ${give(id)}.`);
    changed(); return true;
  };
  // making a piece on the spot is the normal workbench recipe (same level, hammer, materials, time and XP). It is set up when done
  let job = null;
  const recipeOf = id => G.RECIPES.find(r => r.out === id && r.skill === 'construction');
  H.cantMake = id => {
    const r = recipeOf(id);
    if (G.lvl(r.skill) < r.lvl) return `Needs Construction ${r.lvl}`;
    if (r.tool && !G.bestTool(r.tool)) return `Needs a ${G.TOOL_NAMES[r.tool]} in your pack`;
    const short = Object.keys(r.inputs).filter(i => have(i) < r.inputs[i]);
    return short.length ? `Needs ${costText(Object.fromEntries(short.map(i => [i, r.inputs[i] - have(i)])))} more` : '';
  };
  H.make = (k, id) => {
    const q = own(SPOTS, k) && SPOTS[k]; if (!q || !H.has(q.room) || !fits(q, id) || me().teleporting) return false;
    if (!H.near()) return no('Go to your home to build there.');
    const why = H.cantMake(id), r = recipeOf(id); if (why) return no(why + '.');
    // how many free slots fetching the missing materials from the bank takes
    const miss = Object.keys(r.inputs).map(i => [i, r.inputs[i] - G.invCount(i)]).filter(e => e[1] > 0);
    const slots = miss.reduce((a, [i, n]) => a + (G.ITEMS[i].stack ? (G.invCount(i) ? 0 : 1) : n), 0);
    if (slots > G.invFree()) return no(`Your pack is too full. Free ${slots} slots for the materials.`);
    for (const [i, n] of miss) G.invAdd(i, fromBank(i, n));
    if (!G.craft(r, 1)) return false;
    job = { k, id, act: me().action, p: me() };
    redraw(); return true;
  };
  H.tick = () => {
    if (!job) return;
    if (job.p === me() && me().action === job.act) return;
    const j = job; job = null;
    if (j.p === me() && j.act.done && have(j.id)) H.place(j.k, j.id);
    redraw();
  };

  // ------------------------------------------------------------ using what stands in the house
  const catOf = o => o.spot.kind === 'show' ? G.ITEMS[o.item].icon.shape : o.spot.kind;
  H.nameOf = o => o.type === 'sign' ? 'Home signpost' : o.type === 'plinth' ? 'Trophy plinth' : o.type === 'ledger' ? 'Record book' : name(o.item);
  H.verb = o => o.type === 'sign' ? 'Read' : o.type !== 'piece' ? 'View' : { bed: 'Rest in', seat: 'Sit by', chair: 'Sit by', clock: 'Check', shelf: 'Look at' }[catOf(o)] || 'Look at';
  H.examine = o => o.type === 'sign' ? (st().deed ? 'Your name is painted on it, slightly crooked. Home sweet home.' : `A plot for sale: ${fmt(H.DEED)} coins, hall included.`)
    : o.type === 'plinth' ? 'A stone plinth for a worthy foe.' : o.type === 'ledger' ? 'Every collection log page you finish is copied in here.' : `Your own ${low(o.item)}.`;
  H.use = o => {
    const p = me();
    if (o.type === 'sign') { H.open(); return; }
    if (o.type === 'plinth' || o.type === 'ledger') { H.openTrophies(); return; }
    if (catOf(o) === 'bed') {
      if (G.monsters.some(m => !m.dead && m.target === p)) { G.msg("You can't rest while something is attacking you."); return; }
      if (p.hp >= G.maxHp()) { G.msg('You plump the pillow. You feel rested already.'); return; }
      p.hp = G.maxHp(); G.dirty.skills = true; G.msg('You rest for a while and wake with full health.'); return;
    }
    G.msg({ seat: 'You take the weight off your feet for a moment.', chair: 'You sit up straight and feel rather grand.', clock: `The clock says ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}.`,
      light: 'The flame gives off a warm, steady light.', plant: 'You give it a little water. It seems pleased.', rug: 'Soft underfoot.', table: 'You wipe the table down.' }[catOf(o)]
      || (o.item === 'elder_harp' ? 'You pluck a few strings. The notes hang in the air.' : `You admire your ${low(o.item)}.`));
  };
  H.bosses = () => { const c = (me().clog || {}).c || {}; return Object.keys(G.MONSTERS).filter(k => G.MONSTERS[k].boss && c['mob:' + k] > 0).sort((a, b) => G.MONSTERS[b].lvl - G.MONSTERS[a].lvl).map(k => ({ k, d: G.MONSTERS[k], n: c['mob:' + k] })); };
  H.pages = () => Object.values(G.clog.pages()).filter(pg => { const n = G.clog.pageCount(pg); return n.all > 0 && n.have === n.all; });
  let shown = null;   // the plinths are drawn every frame: look the bosses up once a second
  const trophies = now => { if (!shown || shown.p !== me() || now - shown.at > 1000 || now < shown.at) shown = { p: me(), at: now, b: H.bosses(), n: H.pages().length }; return shown; };
  H.lit = o => o.type === 'piece' && G.ITEMS[o.item].icon.shape === 'candle';

  // ------------------------------------------------------------ art
  const sh = R.shade, GOLD = '#d8b040';
  const dot = (c, x, y, rx, ry, col) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); c.fill(); };
  const shadow = (c, x, y, rx, ry) => dot(c, x, y, rx, ry, 'rgba(0,0,0,0.25)');
  const flame = (c, x, y, now) => { const f = Math.sin(now / 90 + x) * 0.5; dot(c, x, y - 2, 4.5, 4.5, 'rgba(255,190,80,0.25)'); dot(c, x, y - 2, 1.3, 2.6 + f, '#ffb03a'); dot(c, x, y - 1.4, 0.7, 1.3, '#fff0b0'); };
  const ART = {
    chair(c, P, x, y, w, dk, id) {
      const big = id.endsWith('throne'), top = big ? y - 9 : y;
      P.rect(x + 8, top, 16, big ? 27 : 18, dk, big ? 3 : 1.5); P.rect(x + 7, y + 20, 3, 8, dk); P.rect(x + 22, y + 20, 3, 8, dk); P.rect(x + 6, y + 15, 20, 7, w, 1.5);
      P.detail(() => {
        c.fillStyle = sh(w, 0.2); c.fillRect(x + 7, y + 15.5, 18, 1);
        if (!big) { c.fillStyle = sh(w, -0.05); for (const k of [10, 15, 20]) c.fillRect(x + k, top + 3, 2, 11); return; }
        c.fillStyle = id === 'elder_throne' ? '#4a7a9a' : '#8a2a3a'; c.fillRect(x + 11, top + 4, 10, 16); c.fillRect(x + 9, y + 16, 14, 3);
        dot(c, x + 16, top + 1, 2.2, 2.2, GOLD); dot(c, x + 9, top + 1, 1.4, 1.4, GOLD); dot(c, x + 23, top + 1, 1.4, 1.4, GOLD);
      });
    },
    table(c, P, x, y, w, dk, id) {
      P.rect(x + 5, y + 15, 3, 13, dk); P.rect(x + 24, y + 15, 3, 13, dk); P.rect(x + 2, y + 6, 28, 11, w, 2);
      P.detail(() => {
        c.fillStyle = sh(w, 0.2); c.fillRect(x + 3, y + 6.5, 26, 1); c.fillStyle = sh(w, -0.18); for (const k of [9.5, 13]) c.fillRect(x + 3, y + k, 26, 0.6);
        if (id === 'yew_desk') { c.fillStyle = '#f4f0e0'; c.fillRect(x + 7, y + 8, 11, 7); c.fillStyle = '#8a8a90'; for (let k = 0; k < 3; k++) c.fillRect(x + 8.5, y + 9.6 + k * 1.7, 7, 0.5); dot(c, x + 24, y + 11, 1.9, 1.9, '#1a1a2a'); }
        else if (id === 'oak_table') { dot(c, x + 16, y + 11, 6, 3, '#e8e4dc'); for (const [a, b, q] of [[14, 10, '#c83a2a'], [18, 10, '#d8a030'], [16, 9, '#6aa83a']]) dot(c, x + a, y + b, 2, 1.8, q); }
        else { dot(c, x + 11, y + 11, 4, 2.5, '#d8d0c0'); dot(c, x + 22, y + 11, 2, 1.5, '#8a9098'); }
      });
    },
    bed(c, P, x, y, w, dk, id) {
      const q = { plank_bed: '#8a7a5a', oak_bed: '#4a7a4a', maple_bed: '#3a6a9a', yew_bed: '#7a3a6a' }[id] || '#5a7aa8';
      P.rect(x + 3, y - 4, 26, 11, dk, 3); P.rect(x + 4, y + 2, 24, 26, w, 2); P.rect(x + 6, y + 4, 20, 8, '#f2eee4', 2.5); P.rect(x + 5, y + 11, 22, 15, q, 2);
      P.detail(() => {
        c.fillStyle = sh(w, 0.2); c.fillRect(x + 5, y - 3, 22, 1); c.fillStyle = '#f2eee4'; c.fillRect(x + 5, y + 11, 22, 2); dot(c, x + 16, y + 7.5, 7, 2, '#fff');
        c.fillStyle = sh(q, 0.18); for (let r = 0; r < 2; r++) for (let k = 0; k < 4; k++) if ((r + k) % 2) c.fillRect(x + 5.5 + k * 5.3, y + 14 + r * 5.5, 5.3, 5.5);
        if (id === 'yew_bed') { dot(c, x + 5, y - 4, 1.8, 1.8, GOLD); dot(c, x + 27, y - 4, 1.8, 1.8, GOLD); }
      });
    },
    chest(c, P, x, y, w, dk) {
      P.rect(x + 5, y + 13, 22, 14, dk, 1.5); P.rect(x + 4.5, y + 8, 23, 7, w, 3);
      P.detail(() => { c.fillStyle = '#5a5a62'; c.fillRect(x + 9, y + 8, 2.2, 19); c.fillRect(x + 21, y + 8, 2.2, 19); c.fillStyle = GOLD; c.fillRect(x + 14, y + 13, 4, 5); c.fillStyle = sh(w, 0.25); c.fillRect(x + 6, y + 9, 20, 1); });
    },
    shelf(c, P, x, y, w, dk, id) {
      if (id === 'elder_harp') {
        P.poly([x + 7, y + 26, x + 9, y - 6, x + 12, y - 6, x + 12, y + 22, x + 25, y + 22, x + 25, y + 27, x + 7, y + 27], dk); P.curve(x + 10, y - 5, x + 18, y - 9, x + 25, y + 3, w, 3.4); P.line(x + 25, y + 3, x + 23, y + 23, w, 2.6);
        P.detail(() => { c.strokeStyle = '#f0e4b8'; c.lineWidth = 0.6; for (let k = 0; k < 5; k++) { c.beginPath(); c.moveTo(x + 13.5 + k * 2.2, y - 4 + k * 1.4); c.lineTo(x + 13.5 + k * 1.9, y + 22); c.stroke(); } dot(c, x + 10, y - 7, 2, 2, GOLD); });
        return;
      }
      P.rect(x + 4, y - 9, 24, 36, w, 1.5); P.rect(x + 3, y - 11, 26, 3.5, dk, 1);
      P.detail(() => {
        if (id === 'bookcase') {
          c.fillStyle = '#3a2412'; c.fillRect(x + 6, y - 6, 20, 31);
          for (let r = 0; r < 4; r++) { c.fillStyle = w; c.fillRect(x + 5, y + 1 + r * 8, 22, 1.5); for (let k = 0; k < 8; k++) { const h = 4.6 + (k + r) % 3 * 0.8; c.fillStyle = ['#a83a3a', '#3a6aa8', '#4a8a3a', '#c8a040', '#7a4a9a'][(k * 3 + r * 2) % 5]; c.fillRect(x + 6.8 + k * 2.35, y + 1 + r * 8 - h, 1.9, h); } }
          return;
        }
        const glass = id === 'maple_cabinet';
        for (const a of [6, 16.5]) { c.fillStyle = glass ? '#2e4450' : sh(w, -0.14); c.fillRect(x + a, y - 6, 9.5, glass ? 19 : 30); c.strokeStyle = dk; c.lineWidth = 0.8; c.strokeRect(x + a, y - 6, 9.5, glass ? 19 : 30); }
        if (glass) { for (const b of [0, 7]) for (const [a, q] of [[9, '#e8e4dc'], [13, '#c87448'], [19, '#6a9ac8'], [23, '#e8e4dc']]) dot(c, x + a, y + b + 2, 1.7, 2, q); c.fillStyle = dk; c.fillRect(x + 6, y + 4, 20, 1); c.fillRect(x + 6, y + 15, 20, 0.8); c.fillRect(x + 15.6, y + 15, 0.8, 11); }
        dot(c, x + 14.3, y + (glass ? 20 : 10), 1, 1, GOLD); dot(c, x + 17.8, y + (glass ? 20 : 10), 1, 1, GOLD);
      });
    },
    rug(c, P, x, y, w, dk, id) {
      const gilt = id === 'gilded_rug', edge = gilt ? GOLD : '#e0c898';
      dot(c, x + 16, y + 17, 21, 13, dk); dot(c, x + 16, y + 17, 19, 11.4, w);
      c.strokeStyle = edge; c.lineWidth = gilt ? 1.4 : 0.8; c.beginPath(); c.ellipse(x + 16, y + 17, 15, 8.6, 0, 0, Math.PI * 2); c.stroke();
      if (gilt) { c.beginPath(); c.ellipse(x + 16, y + 17, 9, 5, 0, 0, Math.PI * 2); c.stroke(); for (let k = 0; k < 8; k++) dot(c, x + 16 + Math.cos(k * Math.PI / 4) * 12, y + 17 + Math.sin(k * Math.PI / 4) * 6.8, 1.1, 0.9, edge); dot(c, x + 16, y + 17, 3, 1.8, edge); }
      else for (const [a, b, q] of [[9, 14, 4], [20, 20, 5], [22, 13, 3]]) dot(c, x + a, y + b, q, q * 0.55, sh(w, -0.15));
    },
    candle(c, P, x, y, w, dk, id, now) {
      if (id === 'maple_lantern') {
        P.rect(x + 9, y + 24, 14, 3.5, dk, 1); P.rect(x + 14.5, y + 8, 3, 17, w); P.rect(x + 10, y - 7, 12, 15, dk, 2); P.poly([x + 8, y - 6, x + 16, y - 13, x + 24, y - 6], w);
        P.detail(() => { c.fillStyle = '#ffe2a0'; c.fillRect(x + 12, y - 5, 8, 11); flame(c, x + 16, y + 3, now); c.fillStyle = dk; c.fillRect(x + 15.6, y - 5, 0.8, 4); });
        return;
      }
      P.rect(x + 10, y + 24, 12, 3.5, dk, 1); P.rect(x + 14.5, y + 5, 3, 20, w); P.rect(x + 7, y + 3, 18, 3, w, 1);
      for (const a of [8, 14.5, 21]) P.rect(x + a, y - 3, 3, 6, '#f0e8d0');
      P.detail(() => { for (const a of [9.5, 16, 22.5]) flame(c, x + a, y - 4, now); });
    },
    plant(c, P, x, y, w, dk, id) {
      if (id === 'maple_planter') {
        for (const [a, b, r] of [[7, 9, 5], [25, 9, 5], [16, 4, 6.5], [11, 12, 5], [21, 12, 5]]) P.circ(x + a, y + b, r, '#4a8a3e');
        P.rect(x + 3, y + 15, 26, 12, w, 1.5);
        P.detail(() => { for (const [a, b, q] of [[7, 7, '#e86a8a'], [14, 2, '#f0d050'], [20, 6, '#e86a8a'], [25, 9, '#f0f0f0'], [12, 11, '#f0f0f0'], [18, 11, '#f0d050']]) { dot(c, x + a, y + b, 1.8, 1.8, q); dot(c, x + a, y + b, 0.7, 0.7, '#a86a20'); } c.fillStyle = dk; c.fillRect(x + 4, y + 20.5, 24, 0.9); c.fillStyle = sh(w, 0.2); c.fillRect(x + 4, y + 15.5, 24, 1); });
        return;
      }
      for (const [a, b] of [[3, 7], [8, -1], [16, -5], [24, -1], [29, 7]]) P.curve(x + 16, y + 17, x + 16 + (a - 16) * 0.35, y + b - 1, x + a, y + b + 3, '#3e8a3a', 3);
      P.poly([x + 9, y + 16, x + 23, y + 16, x + 21, y + 27, x + 11, y + 27], w); P.rect(x + 8, y + 15, 16, 3, sh(w, 0.1), 1);
      P.detail(() => { c.strokeStyle = '#7ac85a'; c.lineWidth = 0.8; for (const [a, b] of [[8, -1], [16, -5], [24, -1]]) { c.beginPath(); c.moveTo(x + 16, y + 14); c.quadraticCurveTo(x + 16 + (a - 16) * 0.35, y + b, x + a, y + b + 3); c.stroke(); } });
    },
    clock(c, P, x, y, w, dk, id, now) {
      P.rect(x + 8, y + 22, 16, 6, dk, 1); P.rect(x + 9.5, y - 8, 13, 31, w, 1); P.rect(x + 7.5, y - 17, 17, 14, dk, 3);
      P.detail(() => {
        dot(c, x + 16, y - 10, 5, 5, '#f2ead0'); const t = new Date(), h = (t.getHours() % 12 + t.getMinutes() / 60) * Math.PI / 6, m = t.getMinutes() * Math.PI / 30;
        c.strokeStyle = '#1a1410'; for (const [a, l, k] of [[h, 2.6, 1], [m, 4, 0.7]]) { c.lineWidth = k; c.beginPath(); c.moveTo(x + 16, y - 10); c.lineTo(x + 16 + Math.sin(a) * l, y - 10 - Math.cos(a) * l); c.stroke(); }
        c.fillStyle = '#241a2e'; c.fillRect(x + 12, y - 1, 8, 20); const s = Math.sin(now / 480) * 2; c.strokeStyle = GOLD; c.lineWidth = 0.8; c.beginPath(); c.moveTo(x + 16, y); c.lineTo(x + 16 + s, y + 13); c.stroke(); dot(c, x + 16 + s, y + 14, 2, 2, GOLD);
      });
    },
  };
  H.draw = (c, o, x, y, now) => {
    if (o.type === 'piece') {
      const ic = G.ITEMS[o.item].icon, art = ART[ic.shape] || ART.table, dk = sh(ic.c, -0.3), rug = ic.shape === 'rug';
      if (rug) { art(c, null, x, y, ic.c, dk, o.item, now); return; }
      shadow(c, x + 16, y + 28, 13, 3.5); R.sprite(c, P => art(c, P, x, y, ic.c, dk, o.item === 'maple_bed' ? 'maple_bed' : o.item, now)); return;
    }
    shadow(c, x + 16, y + 28, 12, 3.5);
    if (o.type === 'sign') {
      const mine = st().deed;
      R.sprite(c, P => { P.rect(x + 14, y + 2, 4, 26, '#5a3d22'); P.rect(x + 2, y - 4, 28, 14, mine ? '#a8783a' : '#c8a46a', 2);
        P.detail(() => { c.fillStyle = '#3a2412'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = 'bold 7px system-ui'; c.fillText(mine ? 'HOME' : 'FOR SALE', x + 16, y + 3.4, 25); }); });
    } else if (o.type === 'plinth') {
      const b = trophies(now).b[o.n];
      R.sprite(c, P => { P.rect(x + 5, y + 22, 22, 6, '#8a857c', 1); P.rect(x + 7, y + 12, 18, 11, '#a8a298', 1); P.rect(x + 5, y + 9, 22, 4, '#bab4aa', 1); P.detail(() => { c.fillStyle = b ? GOLD : '#8a857c'; c.fillRect(x + 11, y + 15.5, 10, 4.5); }); });
      if (b) { const k = b.d.boss ? 0.42 : 0.55; c.save(); c.translate(x + 16, y + 11); c.scale(k, k); R.drawMonster(c, { d: b.d, x: 0, y: 0, px: 0, py: 0, dir: 'down', swingAt: -1e9, type: b.k, splats: [], lastHit: -1e9 }, 0, 0, 0); c.restore(); }
    } else {
      const n = trophies(now).n;
      R.sprite(c, P => { P.rect(x + 14, y + 12, 4, 13, '#5a3d22'); P.rect(x + 9, y + 24, 14, 4, '#5a3d22', 1); P.poly([x + 3, y + 13, x + 5, y + 2, x + 27, y + 2, x + 29, y + 13], '#8a3a2a');
        P.detail(() => { c.fillStyle = '#f4eeda'; c.beginPath(); c.moveTo(x + 5, y + 11.5); c.lineTo(x + 7, y + 3); c.lineTo(x + 25, y + 3); c.lineTo(x + 27, y + 11.5); c.fill(); c.fillStyle = '#3a2412'; c.fillRect(x + 15.7, y + 3, 0.6, 8.5); c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = 'bold 6px system-ui'; c.fillText(String(n), x + 11, y + 7.5); c.fillText('★', x + 21, y + 7.5); }); });
    }
  };

  // ------------------------------------------------------------ companions you have found but left at home potter about the house (only for show)
  let lodgers = [], lodgerKey = '';
  const free = () => { const out = []; for (let y = PLOT.y; y < PLOT.y + 11; y++) for (let x = PLOT.x; x < PLOT.x + PLOT.w; x++) if (indoors(x, y) && G.walkable(x, y)) out.push([x, y]); return out; };
  const potter = now => {
    const P = G.pets, home = P.list.filter(e => P.has(e.id) && P.out() !== e), key = home.map(e => e.id).join();
    if (key !== lodgerKey) {
      lodgerKey = key; const tiles = free();
      lodgers = home.map(e => [Math.random(), e]).sort((a, b) => a[0] - b[0]).slice(0, MAX_LODGERS).map(([, e]) => { const [x, y] = tiles[Math.random() * tiles.length | 0]; return { e, x, y, ox: x, oy: y, at: now, next: now + Math.random() * 3000, left: false, say: null }; });
    }
    for (const w of lodgers) {
      if (!indoors(w.x, w.y) || !G.walkable(w.x, w.y)) { w.x = w.ox = PLOT.x + MID[0]; w.y = w.oy = PLOT.y + MID[1]; }
      if (now > w.next) {
        const go = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => [w.x + a, w.y + b]).filter(([x, y]) => indoors(x, y) && y < PLOT.y + FRONT[1] && G.walkable(x, y)), to = go[Math.random() * go.length | 0];
        w.ox = w.x; w.oy = w.y; w.at = now;
        if (to && Math.random() < 0.7) { w.left = to[0] === w.x ? w.left : to[0] < w.x; [w.x, w.y] = to; }
        w.next = now + 700 + (Math.random() < 0.3 ? 2500 * Math.random() : 0);
      }
      const k = Math.min(1, (now - w.at) / 650);
      w.fx = w.ox + (w.x - w.ox) * k; w.fy = w.oy + (w.y - w.oy) * k; w.moving = k < 1 && (w.x !== w.ox || w.y !== w.oy);
      if (w.say && now > w.until) w.say = null;
    }
  };
  const inView = () => { const z = R.zoom, x0 = R.cam.x / T, y0 = R.cam.y / T; return x0 < PLOT.x + PLOT.w + 2 && y0 < PLOT.y + PLOT.h + 2 && x0 + R.vw / z / T > PLOT.x - 2 && y0 + R.vh / z / T > PLOT.y - 2; };
  const drawables = R.addDrawables;
  R.addDrawables = (list, x0, y0, x1, y1, now) => {
    if (drawables) drawables(list, x0, y0, x1, y1, now);
    if (!st().deed || !inView()) return;
    // a rug lies flat: anything on its tile or behind it is drawn over it
    for (const d of list) if (d.o && d.o.kind === 'home' && d.o.item && d.o.spot.kind === 'rug') d.y = PLOT.y - 20;
    potter(now);
    for (const w of lodgers) list.push({ y: w.fy + 0.15, fn: c => G.pets.draw(c, w.e, w.fx * T + 16, w.fy * T + 29, { left: w.left, walking: w.moving, now, scale: 0.85 }) });
  };

  // ------------------------------------------------------------ build mode: spots and room outlines are drawn over the world, and a tap picks one
  H.build = false;
  const building = () => H.build && st().deed && H.near();
  const openRooms = () => Object.keys(ROOMS).filter(r => !H.has(r) && joined(r, st().rooms));
  const overlays = R.drawOverlays;
  R.drawOverlays = c => {
    if (overlays) overlays(c);
    if (!st().deed || !inView()) return;
    for (const w of lodgers) if (w.say) R.bubble(c, w.fx * T + 16, w.fy * T + 5, w.say, Math.min(160, R.vw / R.zoom - 16));
    if (!building()) return;
    c.save(); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 1.5;
    for (const r of openRooms()) {
      const [x0, y0, x1, y1] = ROOMS[r].box, x = (PLOT.x + x0) * T, y = (PLOT.y + y0) * T, w = (x1 - x0 + 1) * T, h = (y1 - y0 + 1) * T, ok = !H.blocked(r);
      c.fillStyle = 'rgba(20,16,10,0.35)'; c.fillRect(x + 3, y + 3, w - 6, h - 6); c.setLineDash([7, 5]); c.strokeStyle = ok ? '#8ae06a' : '#d8c8a0'; c.strokeRect(x + 3, y + 3, w - 6, h - 6);
      c.fillStyle = '#ffe7a8'; c.font = 'bold 15px system-ui'; c.fillText('＋ ' + ROOMS[r].name, x + w / 2, y + h / 2 - 7); c.font = '11px system-ui'; c.fillText(ok ? 'Tap to build' : 'Tap to see what it needs', x + w / 2, y + h / 2 + 11);
    }
    for (const k in SPOTS) {
      const q = SPOTS[k]; if (!H.has(q.room)) continue;
      const x = q.x * T, y = q.y * T, on = st().put[k]; c.setLineDash([4, 3]); c.strokeStyle = on ? '#ffd23a' : '#8ae06a'; c.fillStyle = on ? 'rgba(255,210,58,0.14)' : 'rgba(110,220,90,0.28)';
      c.fillRect(x + 2, y + 2, T - 4, T - 4); c.strokeRect(x + 2, y + 2, T - 4, T - 4);
      if (!on) { c.fillStyle = '#fff'; c.font = 'bold 18px system-ui'; c.fillText('+', x + 16, y + 12); c.font = 'bold 8px system-ui'; c.fillText(SPOT[q.kind][0], x + 16, y + 25, T - 5); }
    }
    c.restore();
  };
  const optionsAt = U.optionsAt;
  U.optionsAt = (mx, my) => {
    const out = optionsAt(mx, my); if (!st().deed || !inView()) return out;
    const wx = mx / R.zoom + R.cam.x, wy = my / R.zoom + R.cam.y, tx = Math.floor(wx / T), ty = Math.floor(wy / T);
    if (building() && inPlot(tx, ty)) {
      const q = Object.values(SPOTS).find(s => s.x === tx && s.y === ty && H.has(s.room));
      if (q) { const l = `Furnish ${SPOT[q.kind][0].toLowerCase()}`; out.unshift({ label: l, html: `Furnish <span class="obj">${SPOT[q.kind][0].toLowerCase()}</span>`, manual: false, fn: () => H.open({ spot: q.id }) }); return out; }
      const r = openRooms().find(k => { const [x0, y0, x1, y1] = ROOMS[k].box, x = tx - PLOT.x, y = ty - PLOT.y; return x >= x0 && x <= x1 && y >= y0 && y <= y1 && !(G.tiles[ty * G.W + tx] === G.T.FLOOR); });
      if (r) { out.unshift({ label: `Build ${ROOMS[r].name}`, html: `Build <span class="obj">${ROOMS[r].name}</span>`, manual: false, fn: () => H.open({ room: r }) }); return out; }
    }
    const w = lodgers.find(v => v.fx !== undefined && Math.abs(wx - v.fx * T - 16) < 12 && wy > v.fy * T + 4 && wy < v.fy * T + 31);
    if (w) {
      const walk = out.findIndex(o => o.label === 'Walk here'), nm = `<span class="obj">${esc(w.e.name)}</span>`;
      out.splice(walk < 0 ? out.length : walk, 0, { label: `Talk-to ${w.e.name}`, html: `Talk-to ${nm}`, manual: false, fn: () => { w.say = w.e.lines[Math.random() < 0.5 ? 0 : 1]; w.until = performance.now() + 4200; G.msg(`${w.e.name}: "${w.say}"`); } });
    }
    return out;
  };

  // ------------------------------------------------------------ the home window
  let view = {};
  const body = () => document.getElementById('modal-body');
  const isOpen = () => U.mode === 'home';
  const pic = id => `<img src="${R.icon(id).url}" alt="">`;
  const btn = (act, arg, text, off) => `<button data-act="${act}" data-arg="${esc(arg)}" ${off ? 'disabled' : ''}>${text}</button>`;
  const row = (icon, title, sub, buttons, cls = '') => `<div class="route ${cls}">${icon}<div class="rd"><b>${title}</b><small>${sub}</small></div>${buttons}</div>`;
  const goalBtn = (id, n) => G.goals.valid({ kind: 'item', id, n }) ? btn('goal', `${id}:${n}`, '🎯 Goal') : '';
  const travel = () => H.near() ? '' : row('🧭', 'You are away from home', 'You can look around here, but building and furnishing is done at the plot.', (H.lode(NAME) ? btn('lode', '', 'Teleport') : '') + btn('walk', '', 'Walk there'));
  const spotPage = q => {
    const on = st().put[q.id], ids = SPOT[q.kind][1].slice().sort((a, b) => recipeOf(a).lvl - recipeOf(b).lvl), away = !H.near();
    const rows = ids.map(id => {
      const n = have(id), r = recipeOf(id), why = H.cantMake(id), busy = job && job.id === id && job.k === q.id;
      if (on === id) return row(pic(id), name(id), 'Standing here now', btn('back', q.id, 'Take back', away));
      const sub = busy ? 'Building it now…' : n ? `You have ${n}` : why || `Uses ${costText(r.inputs)}`;
      return row(pic(id), `${name(id)} <i>lvl ${r.lvl}</i>`, sub, n ? btn('place', `${q.id}:${id}`, on ? 'Swap' : 'Place', away || job) : why ? goalBtn(id, 1) : btn('make', `${q.id}:${id}`, 'Make', away || job), n || !why ? '' : 'dim');
    });
    return `<div class="hm-top">${btn('room', q.room, '‹ ' + ROOMS[q.room].name)}<b>${SPOT[q.kind][0]}</b></div>${travel()}<div class="routes">${rows.join('')}</div><div class="hint">Materials come from your pack, then your bank. Pieces you swap or take back are returned to you.</div>`;
  };
  const roomPage = k => {
    const r = ROOMS[k], head = `<div class="hm-top">${btn('home', '', '‹ Home')}<b>${r.icon} ${r.name}</b></div>${travel()}<p class="hm-p">${r.text}</p>`;
    if (!H.has(k)) {
      const why = H.blocked(k), cost = Object.entries(r.cost).map(([id, n]) => `<div class="route">${pic(id)}<div class="rd"><b>${id === 'coins' ? fmt(n) + ' coins' : `${n} ${esc(n === 1 ? low(id) : G.plural(name(id)))}`}</b><small>You have ${fmt(have(id))}</small></div>${id !== 'coins' && have(id) < n ? goalBtn(id, n) : ''}</div>`).join('');
      return `${head}<div class="routes">${cost}</div><p class="hm-p">${why ? esc(why) + '.' : `Construction ${r.lvl}: ready to build.`}</p>${btn('build', k, `Build the ${r.name.toLowerCase()}`, why || !H.near())}`;
    }
    return `${head}<div class="routes">${spotsOf(k).map(q => { const on = st().put[q.id]; return row(on ? pic(on) : '<span class="hm-e">＋</span>', SPOT[q.kind][0], on ? esc(name(on)) : 'Empty', btn('spot', q.id, on ? 'Change' : 'Furnish')); }).join('')}</div>`;
  };
  const mainPage = () => {
    const s = st();
    if (!s.deed) return `<p class="hm-p">A plot of open grass west of Idlemoor, waiting for someone to settle down. The deed comes with a hall. Add rooms and furniture with your Construction skill.</p>
      ${travel()}<div class="routes">${row(pic('coins'), `Deed: ${fmt(H.DEED)} coins`, `You have ${fmt(have('coins'))}`, btn('buy', '', 'Buy the deed', !H.near() || have('coins') < H.DEED))}</div>`;
    return `${travel()}<div class="hm-top">${btn('mode', '', H.build ? '✔ Leave build mode' : '🔨 Build mode', !H.near())}<small>${s.rooms.length} of ${Object.keys(ROOMS).length} rooms</small></div>
      <div class="routes">${Object.keys(ROOMS).map(k => { const r = ROOMS[k], on = H.has(k); return row(`<span class="hm-e">${r.icon}</span>`, r.name, on ? `${H.filled(k)} of ${spotsOf(k).length} spots furnished${k === 'hall' ? H.finished(k) ? ' · lodestone ready' : ' · fill them all for a lodestone' : ''}` : `${costText(r.cost)} · Construction ${r.lvl}`, btn('room', k, on ? 'Furnish' : 'Details'), on ? '' : 'dim'); }).join('')}</div>`;
  };
  const redraw = () => {
    bar(); if (!isOpen()) return;
    const el = body(), top = el.scrollTop;
    el.innerHTML = `<div class="hm">${view.trophies ? trophyPage() : view.spot ? spotPage(SPOTS[view.spot]) : view.room ? roomPage(view.room) : mainPage()}</div>`;
    el.firstElementChild.onclick = e => { const b = e.target.closest('button[data-act]'); if (b && !b.disabled) act(b.dataset.act, b.dataset.arg); };
    el.scrollTop = top;
  };
  const show = v => { view = v; redraw(); body().scrollTop = 0; };
  const act = (a, arg) => {
    const [x, y] = arg.split(':');
    if (a === 'home') show({});
    else if (a === 'room') show({ room: arg });
    else if (a === 'spot') show({ spot: arg });
    else if (a === 'buy') { U.manual(); H.buy(); }
    else if (a === 'build') { if (H.buildRoom(arg)) show({ room: arg }); }
    else if (a === 'place') H.place(x, y);
    else if (a === 'make') { U.manual(); H.make(x, y); }
    else if (a === 'back') H.takeBack(arg);
    else if (a === 'goal') { G.goals.add({ kind: 'item', id: x, n: +y }); if (G.goals.refresh) G.goals.refresh(); }
    else if (a === 'mode') { H.build = !H.build; if (H.build) U.closeModal(); redraw(); }
    else if (a === 'walk') { U.closeModal(); U.manual(); H.walk(); }
    else if (a === 'lode') { U.closeModal(); U.manual(); G.lodeTeleport(NAME); }
  };
  H.walk = () => { const sign = G.objAt[at(...PLOT.sign)]; if (sign) G.interact(sign); };
  H.open = (v = {}) => { U.hideMenu(); U.openModal('🏠 Your home', null); U.mode = 'home'; show(v); };
  const trophyPage = () => {
    const b = H.bosses(), pg = H.pages();
    return `<div class="sect">Bosses beaten (${b.length})</div>${b.length ? `<div class="routes">${b.map(e => row('<span class="hm-e">👑</span>', esc(e.d.name), `Level ${e.d.lvl} · beaten ${fmt(e.n)} ${e.n === 1 ? 'time' : 'times'}`, '')).join('')}</div>` : '<p class="hm-p">None yet. The plinths are waiting.</p>'}
      <div class="sect">Finished collection log pages (${pg.length})</div>${pg.length ? `<div class="routes">${pg.map(p => row('<span class="hm-e">★</span>', esc(p.name), `All ${Object.keys(p.items).length} found`, '')).join('')}</div>` : '<p class="hm-p">None yet. Find everything on a page and it is copied in here.</p>'}`;
  };
  H.openTrophies = () => { U.openModal('🏆 Trophy room', null); U.mode = 'home'; show({ trophies: true }); };

  // the 🏠 button by the minimap, and a bar over the world while build mode is on
  const open = document.createElement('button');
  open.id = 'openhome'; open.title = 'Your home'; open.textContent = '🏠'; open.onclick = () => isOpen() ? U.closeModal() : H.open();
  const mw = document.getElementById('miniwrap'); if (mw) mw.appendChild(open);
  const strip = document.createElement('div');
  strip.id = 'homebar'; strip.className = 'hidden'; strip.innerHTML = '<span>🔨 Tap a spot to furnish it</span><button>Done</button>';
  strip.querySelector('button').onclick = () => { H.build = false; redraw(); };
  const vp = document.getElementById('viewport'); if (vp) vp.appendChild(strip);
  let barOn = false;
  const bar = () => { const on = building() && document.getElementById('modal').classList.contains('hidden'); if (on !== barOn) { barOn = on; strip.classList.toggle('hidden', !on); } };
  setInterval(() => { if (H.build && !H.near()) { H.build = false; redraw(); } else bar(); }, 500);

  // ------------------------------------------------------------ the wiki
  H.usesOf = id => {
    const kinds = Object.keys(SPOT).filter(k => SPOT[k][1].includes(id)), rooms = Object.values(ROOMS);
    if (kinds.length) return [`Stands in your home: ${[...new Set(rooms.filter(r => r.spots.some(s => kinds.includes(s[0]))).map(r => r.name.toLowerCase()))].join(', ')}`, G.wiki.link('home')];
    const r = rooms.filter(r => r.cost[id]); return id !== 'coins' && r.length ? [`Builds rooms in your home: ${r.map(r => `${r.name.toLowerCase()} (${r.cost[id]})`).join(', ')}`, G.wiki.link('home')] : null;
  };
  G.wiki.extra.home = { name: '🏠 Your home', pin: true, find: 'home house plot deed room furniture construction build', pic: () => R.icon('wooden_chair').url,
    page: (W, self) => `<div class="wk-top"><img src="${self.pic()}" alt=""><div><h3>Your home</h3><small>A plot west of Idlemoor · deed ${fmt(H.DEED)} coins</small></div></div>
      <div class="wk-ex">A house of your own. Open it with the 🏠 button by the minimap, or read the signpost on the plot.</div>
      <div class="wk-sec">Rooms</div>${W.rows(Object.values(ROOMS).map(r => ({ tag: `${r.icon} ${r.name}`, html: Object.keys(r.cost).length ? Object.entries(r.cost).map(([id, n]) => id === 'coins' ? `${fmt(n)} coins` : W.link(id, n)).join(' + ') + ` · Construction ${r.lvl}` : 'Comes with the deed', sub: esc(r.text) })))}
      <div class="wk-sec">Furniture</div>${W.rows(Object.values(SPOT).map(([n, ids]) => ({ tag: n, html: ids.map(id => W.link(id)).join(' '), sub: '' })))}` };
})();
