'use strict';
// ------------------------------------------------------------------
// Idlemoor – region tasks. Each of the seven lands has easy, medium, hard
// and expert tasks that lead you to what is special there. Finishing a tier
// earns a perk that works in that land only.
// A task is [what, how many, text]. "what" is one of:
//   go:Town            that town's lodestone is attuned
//   quest:id           the quest is finished
//   kill:monster       (each monster lives in one land, so old kills count)
//   kind:type@place    done at an object of that kind and type ("any" for all),
//                      where place is a kingdom id or a land id below
//   sail:any@place     a boat taken to a dock there
// ------------------------------------------------------------------
(() => {
  const T = G.tasks = { fresh: [], unseen: new Set(), changed: false };
  T.TIERS = ['Easy', 'Medium', 'Hard', 'Expert'];

  T.REGIONS = [
    { id: 'old', name: 'The Old Kingdoms', icon: '🏰', about: 'Home: eight kingdoms round Idlemoor and a ring of small isles.',
      speed: ['fishing', 'woodcutting', 'mining'], xp: ['cooking', 'smithing', 'crafting', 'runecraft'], tiers: [
        [['quest:feast', 1], ['glimmer:pale@old', 10, 'Channel pale glimmers, which shine in no other land'], ['dig:mound@old', 3, 'Dig out barrow mounds'], ['course:meadow@heart', 5, 'Run laps of the Meadow Run at home'],
          ['altar:any@heart', 20, 'Bind runes at the altars near Idlemoor'], ['sail:any@kelp', 1, 'Sail to the isle of Kelpmoor']],
        [['go:Palmreach', 1, 'Attune the lodestone at Palmreach in the Verdant Isles'], ['quest:mirewhispers', 1], ['stall:fish@old', 10, 'Steal from fish stalls, found in no other land'], ['altar:any@mire', 50, 'Bind runes in the Sanctum at Mirefen, the one hall with all nine altars'],
          ['course:frost@frost', 10, 'Run laps of the Frostmark Climb'], ['kill:grimtusk', 1, 'Bring down Grimtusk']],
        [['quest:cinders', 1], ['kill:matriarch', 3, 'Defeat the frost wolves\' matriarch'], ['kill:cindergolem', 15, 'Defeat cinder golems on the isle of Driftwick'], ['course:ember@ember', 15, 'Run laps of the Ember Crags'],
          ['dig:tomb@old', 10, 'Dig in drowned tombs'], ['hunt:voidmoth@blight', 10, 'Lure void moths in the Blightlands']],
        [['quest:blightbelow', 1], ['kill:warlord', 3, 'Defeat the warlord of the Blightlands'], ['kill:ashwyrm', 3, 'Defeat the ash wyrm of the Emberfall Isles'], ['course:blight@blight', 20, 'Run laps of the Blight Gauntlet'],
          ['hunt:starstag@old', 10, 'Track star stags'], ['rock:starmetal@old', 10, 'Mine starmetal']] ] },
    { id: 'farrow', name: 'The Farrowmark', icon: '🌾', about: 'Farms, fens and barrows over the Westering Sea, with a crowned beast in every corner.',
      speed: ['hunter', 'thieving'], xp: ['farming', 'agility', 'herblore'], tiers: [
        [['quest:westeringsea', 1], ['go:Haymere', 1, 'Attune the lodestone at Haymere'], ['hunt:quail@wvale', 10, 'Snare quail in the farm country'], ['course:any@wvale', 5, 'Run laps in the Farrowmark, which has two courses'], ['kill:hedgeboar', 10, 'Turn hedge boars out of the fields'], ['kill:strawman', 5, 'Defeat the scarecrows that walk']],
        [['quest:strawmen', 1], ['quest:hogking', 1], ['go:Tangleholt', 1, 'Attune the lodestone at Tangleholt in the Tanglewood'], ['altar:any@wfen', 40, 'Bind runes in the Sallowfens, where two altars stand'], ['course:frost@whigh', 10, 'Run laps in the Greyhallow Highlands'], ['kill:brinewalker', 15, 'Defeat brine golems on the salt flats']],
        [['quest:barrowking', 1], ['quest:tanglequeen', 1], ['hunt:salamander@wwood', 10, 'Catch salamanders in the Tanglewood'], ['kill:fenwyrm', 3, 'Defeat the fen wyrm'], ['kill:brinecolossus', 3, 'Defeat the brine colossus'], ['rock:emberite@wash', 20, 'Mine emberite in the Smoulder']],
        [['quest:farrowcrown', 1], ['quest:ashandiron', 1], ['kill:greyrider', 5, 'Defeat the grey rider of Greyhallow'], ['kill:ashendrake', 5, 'Defeat the ashen drake of the Smoulder'], ['course:ember@wash', 20, 'Run laps in the Smoulder'], ['dig:tomb@wash', 15, 'Dig in the Smoulder\'s drowned tombs']] ] },
    { id: 'eldrenn', name: 'Eldrenn', icon: '👑', about: 'A queen\'s realm of river farms, cairns, copper canyons and a town among the leaves.',
      speed: ['woodcutting', 'thieving', 'mining'], xp: ['fletching', 'crafting', 'construction'], tiers: [
        [['quest:farshore', 1], ['go:Larkspur', 1, 'Attune the lodestone at Larkspur in the Emberleaf Canopy'], ['course:river@rheart', 5, 'Run laps of the riverside course in the Heartlands'], ['hunt:fox@rheart', 5, 'Catch foxes in the Heartlands'], ['altar:stone@rhigh', 20, 'Bind stone runes among the cairns'], ['kill:thornboar', 10, 'Turn back thorn boars']],
        [['quest:undercanopy', 1], ['quest:coldseam', 1], ['rock:gold@rcopper', 20, 'Mine gold in the Copperwold'], ['altar:storm@rbrine', 40, 'Bind storm runes in Brineholt Marsh'], ['course:dune@rcopper', 10, 'Leap the canyon course in the Copperwold'], ['kill:bogwight', 15, 'Lay bog wights to rest']],
        [['quest:brasswyrm', 1], ['quest:drownedreeve', 1], ['hunt:salamander@rcanopy', 10, 'Catch salamanders under the canopy'], ['glimmer:silver@rcopper', 20, 'Channel silver glimmers in the Copperwold'], ['kill:thornmother', 3, 'Defeat the Thornmother'], ['kill:copperdrake', 20, 'Defeat copper drakes']],
        [['quest:cairncolossus', 1], ['quest:fivehunts', 1], ['tree:elder@rcanopy', 30, 'Cut elder logs in the Emberleaf Canopy, thick with elder trees'], ['kill:greymaw', 5, 'Defeat Greymaw'], ['kill:raiderking', 5, 'Defeat the raider king'], ['dig:tomb@rcopper', 15, 'Dig in the Copperwold\'s drowned tombs']] ] },
    { id: 'thalvaren', name: 'Thalvaren', icon: '🌌', about: 'An isle of master guild halls, strange glimmers and the Voidspire.',
      speed: ['channelling', 'excavation'], xp: ['runecraft', 'cooking', 'smithing'], tiers: [
        [['quest:landfall', 1], ['go:Glimmerhold', 1, 'Attune the lodestone at Glimmerhold in the peaks'], ['glimmer:azure@tsable', 10, 'Channel azure glimmers in Sablewood Fen'], ['hunt:sandlizard@tshard', 10, 'Catch sand lizards in the Shardwaste'], ['dig:garrison@tsable', 5, 'Dig at the fallen garrisons of Sablewood'], ['kill:mosstroll', 10, 'Defeat moss trolls']],
        [['quest:trolltoll', 1], ['quest:glimmerlight', 1], ['hunt:salamander@tdusk', 10, 'Catch salamanders in Duskroot Jungle'], ['tree:yew@tvale', 25, 'Cut yew logs in the Vale, home of the Elderwood Lodge'], ['altar:storm@tvoid', 50, 'Bind storm runes in the Voidbinders\' Spire, a hall for Runecraft 60 and up'], ['dig:dome@tshard', 8, 'Dig out the starwatch domes of the Shardwaste']],
        [['quest:eyesofstone', 1], ['quest:wraithwatch', 1], ['hunt:stormhawk@tpeaks', 10, 'Catch storm hawks on the Glimmerpeaks'], ['stall:curio@thalvaren', 10, 'Steal from curio stalls'], ['altar:void@tvoid', 80, 'Bind void runes in the Voidbinders\' Spire'], ['kill:crystalgolem', 15, 'Defeat crystal golems']],
        [['quest:hollowcrown', 1], ['quest:ashenoath', 1], ['glimmer:dawnfire@tvoid', 20, 'Channel dawnfire glimmers, the brightest there are'], ['dig:throne@tvoid', 10, 'Dig in the Hall of the First Kings'], ['rock:starmetal@tashen', 20, 'Mine starmetal in the Ashen Reach'], ['kill:stormwyrm', 5, 'Defeat the storm wyrm']] ] },
    { id: 'solmarch', name: 'The Solmarch', icon: '☀️', about: 'The sunrise coast: golden steppe, saffron dunes, jungle tides and the Sunspire.',
      speed: ['excavation', 'fishing', 'hunter'], xp: ['herblore', 'farming', 'crafting'], tiers: [
        [['quest:solmarch', 1], ['go:Saffra', 1, 'Attune the lodestone at Saffra in the dunes'], ['course:meadow@egold', 10, 'Run laps on the open steppe'], ['altar:tide@ejungle', 30, 'Bind tide runes in the Tidewood'], ['hunt:fox@emarsh', 10, 'Catch foxes in the Reedmire'], ['kill:steppestalker', 10, 'Defeat steppe stalkers']],
        [['quest:steppeherds', 1], ['quest:saffronglass', 1], ['altar:growth@emarsh', 50, 'Bind growth runes in the Reedmire'], ['dig:tomb@egold', 10, 'Dig in the steppe\'s drowned tombs'], ['course:dune@edune', 10, 'Run laps of the dune course'], ['kill:corsair', 15, 'Defeat corsairs on the dune coast']],
        [['quest:saffronwyrm', 1], ['quest:shadowpelt', 1], ['tree:elder@ejungle', 25, 'Cut elder logs in the Tidewood'], ['fish:shark@emarsh', 20, 'Land catches at the Reedmire\'s shark waters'], ['hunt:stormhawk@edune', 10, 'Catch storm hawks over the dunes'], ['kill:ambergolem', 20, 'Defeat amber golems']],
        [['quest:sunspire', 1], ['quest:solmarchcharter', 1], ['dig:vault@epeak', 12, 'Open sealed vaults in the Sunspire Peaks'], ['course:ember@eash', 25, 'Run laps under the Cinderhorn'], ['kill:cindermatriarch', 5, 'Defeat the cinder matriarch'], ['kill:dawnlessking', 3, 'Defeat the Dawnless King']] ] },
    { id: 'rimewild', name: 'The Rimewild', icon: '❄️', about: 'The frozen north, where lights dance over the vale and a caldera burns under the ice.',
      speed: ['fishing', 'hunter', 'mining'], xp: ['firemaking', 'agility', 'construction'], tiers: [
        [['quest:rimewild', 1], ['go:Lumenfall', 1, 'Attune the lodestone at Lumenfall in Aurora Vale'], ['sail:any@nvale', 1, 'Sail in to Aurora Vale'], ['course:frost@nshelf', 10, 'Run laps on the Hoarfrost Shelf'], ['hunt:frostowl@nfjord', 10, 'Catch frost owls in the Shiverfjords'], ['kill:rimeboar', 10, 'Turn back rime boars']],
        [['quest:northwatchnets', 1], ['quest:trapperswinter', 1], ['glimmer:umbral@nvale', 15, 'Channel umbral glimmers under the aurora'], ['rock:titanite@nvale', 25, 'Mine titanite in Aurora Vale'], ['altar:growth@nbog', 60, 'Bind growth runes in Mossmere Bog'], ['kill:aurorawolf', 15, 'Defeat aurora wolves']],
        [['quest:auroraalpha', 1], ['quest:skywatcher', 1], ['course:ember@ncald', 20, 'Run laps round the Kilnspire Caldera'], ['altar:way@nfjord', 80, 'Bind way runes in the Shiverfjords'], ['hunt:stormhawk@ncald', 15, 'Catch storm hawks over the caldera'], ['kill:mossmerecrone', 3, 'Defeat the Mossmere crone']],
        [['quest:hrimfang', 1], ['quest:livingkiln', 1], ['course:blight@nwither', 25, 'Run laps through the Witherwold'], ['hunt:starstag@nwither', 15, 'Track star stags in the Witherwold'], ['dig:throne@rimewild', 12, 'Dig in the north\'s Halls of the First Kings'], ['kill:skarnwyrm', 3, 'Defeat the skarn wyrm']] ] },
    { id: 'sunder', name: 'The Sunderlands', icon: '🌠', about: 'The broken south: fallen stars, plains of glass and the throne of the Sundered King.',
      speed: ['mining', 'channelling', 'fishing'], xp: ['attack', 'strength', 'defence', 'ranged', 'magic'], tiers: [
        [['quest:southward', 1], ['go:Starfall', 1, 'Attune the lodestone at Starfall'], ['rock:umbrite@sbasin', 15, 'Mine umbrite where the stars came down'], ['dig:dome@sbasin', 8, 'Dig out the basin\'s starwatch domes'], ['course:dune@sglass', 10, 'Run laps over the Glass Expanse'], ['kill:tusker', 10, 'Turn back Starfall tuskers']],
        [['quest:tuskers', 1], ['quest:glasswork', 1], ['glimmer:umbral@sbasin', 20, 'Channel umbral glimmers in Starfall Basin'], ['hunt:salamander@sveil', 15, 'Catch salamanders in the Thornveil'], ['altar:growth@sfen', 60, 'Bind growth runes in Gloamfen'], ['kill:gloamstalker', 15, 'Defeat gloam stalkers']],
        [['quest:paleseer', 1], ['quest:veiltrade', 1], ['rock:solarite@sglass', 25, 'Mine solarite from the Glass Expanse'], ['altar:void@scrown', 100, 'Bind void runes at the Kingsfall'], ['fish:angler@sfen', 25, 'Land catches at Gloamfen\'s angler waters'], ['kill:grandsiretusk', 3, 'Defeat the tuskers\' grandsire']],
        [['quest:sunderedking', 1], ['quest:southernthrones', 1], ['glimmer:dawnfire@scrown', 25, 'Channel dawnfire glimmers in the Kingsfall'], ['course:blight@scrown', 25, 'Run laps of the Kingsfall course'], ['kill:prismwyrm', 5, 'Defeat the prism wyrm'], ['kill:riftwarden', 5, 'Defeat the rift warden']] ] },
  ];

  const LAND = k => k.west ? 'farrow' : k.realm ? 'eldrenn' : k.isle ? 'thalvaren' : k.east ? 'solmarch' : k.north ? 'rimewild' : k.deep ? 'sunder' : 'old';
  const BY_ID = T.BY_ID = {}, COUNTED = new Set(), ALL = T.ALL = [];
  T.LAND_BY_ID = {};
  for (const r of T.REGIONS) {
    T.LAND_BY_ID[r.id] = r;
    r.tiers = r.tiers.map((list, tier) => list.map(([what, n, text]) => {
      const [kind, rest] = what.split(':'), [type, place] = rest.split('@');
      const t = { id: what, kind, type, place, n, tier, region: r.id, text: kind === 'quest' ? `Finish the quest “${G.QUEST_BY_ID[type].name}”` : text };
      if (kind !== 'quest' && kind !== 'go') COUNTED.add(what);
      ALL.push(t); BY_ID[t.id] = t;
      return t;
    }));
  }

  // ------------------------------------------------------------ where things are
  const near = new Map();   // shore tiles and fishing spots belong to the closest land
  const kingdomAt = T.kingdomAt = (x, y) => {
    const key = y * G.W + x;
    if (G.owner[key]) return G.KINGDOMS[G.owner[key] - 1];
    if (near.has(key)) return near.get(key);
    let k = null;
    for (let r = 1; r < 12 && !k; r++) for (let dy = -r; dy <= r && !k; dy++) for (let dx = -r; dx <= r && !k; dx += Math.abs(dy) === r ? 1 : 2 * r) {
      const X = x + dx, Y = y + dy, o = X >= 0 && Y >= 0 && X < G.W && Y < G.H && G.owner[Y * G.W + X];
      if (o) k = G.KINGDOMS[o - 1];
    }
    if (near.size > 5000) near.clear();
    near.set(key, k);
    return k;
  };
  T.landAt = (x, y) => { const k = kingdomAt(x, y); return k ? LAND(k) : null; };
  T.here = () => G.player && !G.player.sailing ? T.landAt(G.player.x, G.player.y) : null;

  // ------------------------------------------------------------ what you have done: c = counts, d = finished tasks
  const P = () => G.player.tasks || (G.player.tasks = { c: {}, d: {} });
  const add = (key, n) => { if (!COUNTED.has(key) || !(n > 0)) return; const c = P().c; c[key] = (c[key] || 0) + n; T.changed = T.due = true; };
  const count = (kind, type, x, y, n = 1) => {
    const k = kingdomAt(x, y); if (!k) return;
    for (const place of new Set([k.id, LAND(k)])) for (const ty of new Set([type, 'any'])) add(`${kind}:${ty}@${place}`, n);
  };
  T.have = t => {
    if (P().d[t.id]) return t.n;
    const v = t.kind === 'go' ? +G.player.lodestones.includes(t.type) : t.kind === 'quest' ? +(G.questState(t.type) === 'done') : P().c[t.id] || 0;
    return Math.min(t.n, v);
  };
  T.isDone = t => !!P().d[t.id];
  T.tierCount = (land, tier) => { const l = T.LAND_BY_ID[land].tiers[tier]; return { have: l.filter(T.isDone).length, all: l.length }; };
  T.tierDone = (land, tier) => !!land && T.LAND_BY_ID[land].tiers[tier].every(T.isDone);
  T.total = land => { const l = ALL.filter(t => !land || t.region === land); return { have: l.filter(T.isDone).length, all: l.length }; };

  const check = quiet => {
    T.due = false;
    for (const t of ALL) {
      if (P().d[t.id] || T.have(t) < t.n) continue;
      P().d[t.id] = 1; T.changed = true;
      if (quiet) continue;
      const r = T.LAND_BY_ID[t.region], full = T.tierDone(t.region, t.tier), tier = T.TIERS[t.tier].toLowerCase(), c = T.tierCount(t.region, t.tier);
      T.fresh.push(t.id); T.unseen.add(t.id);
      G.msg(`Region task done: ${t.text} (${r.name}, ${tier} ${c.have} of ${c.all}).`, 'lvl');
      if (full) G.msg(`All ${tier} tasks in ${r.name} are done! Your perk: ${T.perkText(r, t.tier)}`, 'lvl');
      if (T.toast && !G.fastMode) T.toast(t, full);
      if (T.badge) T.badge();
    }
  };

  // kills that the collection log or your quests can vouch for
  const provenKills = type => {
    let n = (G.player.clog && G.player.clog.c['mob:' + type]) || 0;
    for (const q of G.QUESTS) {
      const st = (G.player.quests || {})[q.id]; if (!st) continue;
      q.steps.forEach((s, i) => { if (s.type === 'kill' && s.mon === type) n = Math.max(n, st.s === -1 || st.s > i ? s.n : st.s === i ? st.n : 0); });
    }
    return n;
  };
  // older saves have no tasks: what they can prove is filled in. Call it once the rest of the player is loaded
  T.load = (s, data) => {
    const own = (o, k) => o && typeof o === 'object' && Object.prototype.hasOwnProperty.call(o, k) ? o[k] : 0, out = { c: {}, d: {} };
    for (const key of COUNTED) { const n = Math.floor(own(s && s.c, key)); if (n > 0 && Number.isFinite(n)) out.c[key] = n; }
    for (const t of ALL) if (own(s && s.d, t.id)) out.d[t.id] = 1;
    G.player.tasks = out;
    for (const t of ALL) if (t.kind === 'kill') { const n = provenKills(t.type); if (n > (out.c[t.id] || 0)) out.c[t.id] = n; }
    check(true);
    if (!s) data.newTasks = true;
    return out;
  };

  // ------------------------------------------------------------ counting
  const KIND = { 'skill:woodcutting': 'tree', 'skill:mining': 'rock', 'skill:fishing': 'fish', 'skill:hunter': 'hunt', 'skill:channelling': 'glimmer', 'skill:excavation': 'dig', 'act:stalls': 'stall' };
  const act = G.clog.act;
  G.clog.act = pid => {
    act(pid);
    const a = G.player.action, o = a && a.obj;
    if (KIND[pid] && o && o.kind === KIND[pid]) count(o.kind, o.type, o.x, o.y);
  };
  const botDone = G.botDone;   // called for each finished lap and each thing made
  G.botDone = n => {
    botDone(n);
    const a = G.player.action, o = a && a.obj;
    if (o && (o.kind === 'course' || o.kind === 'altar')) count(o.kind, o.type, o.x, o.y, n);
  };
  const killCredit = G.killCredit;
  G.killCredit = type => { killCredit(type); add('kill:' + type, 1); };
  const sail = G.sail;
  G.sail = (from, route, opts) => {
    if (!sail(from, route, opts)) return false;
    const to = G.DOCKS[G.player.sailing.to], lands = [from, to].map(d => T.landAt(d.land.x, d.land.y));
    count('sail', 'any', to.land.x, to.land.y);
    const back = lands.some(l => T.tierDone(l, 3)) ? Math.floor(route.fare / 2) : 0;
    if (back) { G.invAdd('coins', back); if (!G.fastMode) G.msg(`The captain knows you, and hands back ${back} coins of your fare.`); }
    return true;
  };
  const step = G.step;
  G.step = function () { step.apply(this, arguments); if (T.due || G.tickCount % 10 === 0) check(); };
  // for offline.js: what a stretch of play added, and adding its average for the time skipped
  T.snap = () => Object.assign({}, P().c);
  T.fill = (diff, k) => {
    for (const key in diff) {
      if (key.startsWith('kill:') && G.clog.pages()['mob:' + key.slice(5)]) continue;   // credited one by one already
      const n = diff[key] * k; add(key, Math.floor(n) + (Math.random() < n % 1 ? 1 : 0));
    }
  };

  // ------------------------------------------------------------ perks: only in their own land
  const SPEED = 0.06, XP = 0.08, XP_ALL = 0.05, SELL = 0.65, LODE = 0.5;
  const names = l => l.map(s => G.SKILL_INFO[s].name).join(', ').replace(/, ([^,]*)$/, ' and $1');
  T.perkText = (r, tier) => [
    `general stores here pay ${SELL * 100}% of an item's value instead of half, and lodestone travel to this land takes half the time.`,
    `+${SPEED * 100}% success here at ${names(r.speed)}.`,
    `+${XP * 100}% XP here in ${names(r.xp)}.`,
    `+${XP_ALL * 100}% XP here in every skill, and half of every boat fare to or from this land is handed back.`][tier];
  const bonus = skill => { const l = T.here(); return l && T.LAND_BY_ID[l].speed.includes(skill) && T.tierDone(l, 1) ? SPEED : 0; };
  const xpBonus = skill => { const l = T.here(); return l ? (T.LAND_BY_ID[l].xp.includes(skill) && T.tierDone(l, 2) ? XP : 0) + (T.tierDone(l, 3) ? XP_ALL : 0) : 0; };
  const oSpeed = G.outfitSpeed, oXp = G.outfitXp;
  G.outfitSpeed = skill => oSpeed(skill) + bonus(skill);
  G.outfitXp = skill => oXp(skill) + xpBonus(skill);
  const teleport = G.lodeTeleport;
  G.lodeTeleport = (name, opts) => {
    if (!teleport(name, opts)) return false;
    const tw = G.TOWNS.find(t => t.name === name) || G.home.lode(name), tp = G.player.teleporting;
    if (T.tierDone(T.landAt(tw.spawn.x, tw.spawn.y), 0)) tp.left = tp.total = Math.ceil(tp.total * LODE);
    return true;
  };
  const U = G.ui;
  T.sellRate = () => T.tierDone(T.here(), 0) ? SELL : 0.5;
  U.sellPrice = id => Math.max(1, Math.floor(G.ITEMS[id].value * T.sellRate()));

  // ------------------------------------------------------------ the window
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const V = T.view = { page: null };
  const el = () => document.getElementById('rtasks');
  // the nearest place to do a task
  T.where = t => {
    const p = G.player, mid = b => ({ x: (b[0] + b[2]) >> 1, y: (b[1] + b[3]) >> 1 });
    let l;
    if (t.kind === 'go') l = [G.TOWNS.find(w => w.name === t.type).spawn];
    else if (t.kind === 'quest') l = [G.QUEST_GIVERS[G.QUEST_BY_ID[t.type].giver].obj];
    else if (t.kind === 'kill') l = G.SPAWNS.filter(s => s.type === t.type).map(s => mid(s.box));
    else {
      const inPlace = o => { const k = kingdomAt(o.x, o.y); return k && (k.id === t.place || LAND(k) === t.place); };
      l = t.kind === 'sail' ? G.DOCKS.map(d => d.land).filter(inPlace) : G.objects.filter(o => o.kind === t.kind && (t.type === 'any' || o.type === t.type) && inPlace(o));
    }
    return l.filter(Boolean).sort((a, b) => G.cheb(p, a) - G.cheb(p, b))[0];
  };
  const pageHtml = r => `<h3>${r.icon} ${esc(r.name)}</h3><div class="rt-sub">${esc(r.about)}</div>` + r.tiers.map((list, i) => {
    const c = T.tierCount(r.id, i), full = c.have === c.all;
    return `<section class="${full ? 'full' : ''}"><h4>${T.TIERS[i]}<span>${full ? '✔ ' : ''}${c.have}/${c.all}</span></h4>
      <div class="rt-perk"><b>${full ? 'Perk active' : 'Perk'}:</b> ${esc(T.perkText(r, i))}</div>` + list.map(t => {
        const done = T.isDone(t), have = T.have(t);
        return `<div class="rt-task ${done ? 'got' : ''}"><i>${done ? '✔' : ''}</i><div><span>${esc(t.text)}${T.unseen.has(t.id) ? ' <em>New</em>' : ''}</span>${t.n > 1 ? `<small>${have} of ${t.n}</small>` : ''}</div>${done ? '' : `<button data-map="${esc(t.id)}" title="Show on the map" aria-label="Show on the map: ${esc(t.text)}">🗺️</button>`}</div>`;
      }).join('') + '</section>';
  }).join('');
  const draw = keep => {
    const w = el(); if (!w) return;
    const t = T.total(), here = T.here(), cur = T.LAND_BY_ID[V.page || here || 'old'], lp = w.querySelector('.rt-list'), pp = w.querySelector('.rt-page'), ls = lp.scrollTop, ps = pp.scrollTop;
    w.querySelector('.rt-total').innerHTML = `<span>Total: <b>${t.have}</b> of ${t.all} done</span><i><u style="width:${t.have / t.all * 100}%"></u></i>`;
    lp.innerHTML = T.REGIONS.map(r => { const n = T.total(r.id); return `<button data-page="${r.id}" class="${r === cur ? 'cur' : ''} ${n.have === n.all ? 'full' : ''}"><span>${r.icon} ${esc(r.name)}${r.id === here ? '<small>You are here</small>' : ''}</span>
        <b>${n.have}/${n.all}<small>${r.tiers.map((_, i) => T.tierDone(r.id, i) ? '★' : '☆').join('')}</small></b></button>`; }).join('') +
      '<p>Each finished tier earns a perk that works in that land. Quests, lodestones and recorded kills from before this list count. Everything else counts from when the list arrived.</p>';
    pp.innerHTML = pageHtml(cur);
    w.classList.toggle('paged', !!V.page);   // on a phone the list and the page take turns
    w.querySelector('.rt-back').disabled = !V.page;
    lp.scrollTop = keep ? ls : 0; pp.scrollTop = keep ? ps : 0;
    T.changed = false;
  };
  T.isOpen = () => !!el();
  T.open = land => {
    V.page = T.LAND_BY_ID[land] ? land : null;
    for (const o of [G.wiki, G.clog, G.goals, G.pets]) if (o && o.close) o.close();
    if (!el()) {
      const w = document.createElement('div'); w.id = 'rtasks';
      w.innerHTML = `<div class="rt-box" role="dialog" aria-label="Region tasks"><div class="rt-head"><button class="rt-back" title="Back to the list">◀</button><b>🚩 Region tasks</b><button class="rt-x" title="Close (Esc)">✕</button></div>
        <div class="rt-total"></div><div class="rt-main"><div class="rt-list"></div><div class="rt-page"></div></div></div>`;
      document.body.appendChild(w);
      w.addEventListener('pointerdown', () => { V.down = true; });
      w.addEventListener('scroll', () => { V.touched = performance.now(); }, true);
      w.onclick = e => {
        if (e.target === w || e.target.closest('.rt-x')) { T.close(); return; }
        const b = e.target.closest('button'); if (!b) return;
        if (b.dataset.page) { V.page = b.dataset.page; const s = w.querySelector('.rt-list').scrollTop; draw(); w.querySelector('.rt-list').scrollTop = s; }
        else if (b.dataset.map) { const at = T.where(BY_ID[b.dataset.map]); if (at) { T.close(); G.map.showAt(at.x, at.y); } }
        else if (b.classList.contains('rt-back')) { V.page = null; draw(true); }
      };
    }
    draw();
  };
  T.close = () => { const w = el(); if (!w) return; w.remove(); V.down = false; T.unseen.clear(); T.badge(); };
  setInterval(() => { if (T.changed && T.isOpen() && !V.down && performance.now() - (V.touched || 0) > 1500) draw(true); }, 1000);
  for (const ev of ['pointerup', 'pointercancel']) document.addEventListener(ev, () => { V.down = false; V.touched = performance.now(); });

  // a banner you can tap, in the same stack as the collection log's
  T.toast = (t, full) => {
    let box = document.getElementById('cltoasts');
    if (!box) { box = document.createElement('div'); box.id = 'cltoasts'; box.setAttribute('aria-live', 'polite'); document.body.appendChild(box); }
    const r = T.LAND_BY_ID[t.region], b = document.createElement('button');
    b.innerHTML = `<span class="rt-ic">${r.icon}</span><span><small>${full ? `${esc(r.name)}: ${T.TIERS[t.tier]} tier finished, perk earned!` : `Region task done: ${esc(r.name)}`}</small><b>${esc(t.text)}</b></span>`;
    b.onclick = () => { b.remove(); T.open(t.region); };
    box.appendChild(b); while (box.childNodes.length > 3) box.firstChild.remove();
    setTimeout(() => b.remove(), 5000);
  };
  T.freshHtml = since => { const n = T.fresh.slice(since); return n.length ? `<div class="sect">Region tasks done</div><div class="gains">${n.map(id => `<span class="gi">${T.LAND_BY_ID[BY_ID[id].region].icon} ${esc(BY_ID[id].text)}</span>`).join('')}</div>` : ''; };

  // the 🚩 button by the map, and the T key
  const btn = document.createElement('button');
  btn.id = 'opentasks'; btn.title = 'Region tasks (T)'; btn.innerHTML = '🚩<i class="hidden"></i>';
  btn.onclick = () => T.isOpen() ? T.close() : T.open();
  T.badge = () => { const i = btn.querySelector('i'); i.textContent = T.unseen.size; i.classList.toggle('hidden', !T.unseen.size); };
  const mw = document.getElementById('miniwrap'); if (mw) mw.appendChild(btn);
  document.addEventListener('keydown', e => {
    if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return;
    if (e.key === 'Escape' && T.isOpen()) T.close();
    else if ((e.key === 't' || e.key === 'T') && !e.ctrlKey && !e.metaKey && !(G.map && G.map.open)) T.isOpen() ? T.close() : T.open();
  });
})();
