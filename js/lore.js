'use strict';
// ---------------------------------------------------------------------------
// Three new skills, all Idlemoor originals:
//  • Channelling: draw drifting motes of light out of glimmers that hang in the air
//    outside every town. Motes stack, so it is a calm, long-session skill.
//  • Excavation: dig at old sites with a trowel. You turn up odds and ends, and now
//    and then an encrusted relic, which you restore at a tinker's bench.
//  • Tinkering: salvage bars, planks, gems, motes and relics into parts, then build
//    gizmos from them. A gizmo on your toolbelt (or in your pack) boosts one skill.
// Loaded after outfits.js (wraps its bonus functions) and before bankplus.js.
// ---------------------------------------------------------------------------
(function () {
  const G = window.G, item = G.item, recipe = G.recipe;
  G.SKILLS.push('channelling', 'excavation', 'tinkering');
  Object.assign(G.SKILL_INFO, {
    channelling: { name: 'Channelling', icon: '🔮' },
    excavation: { name: 'Excavation', icon: '🏺' },
    tinkering: { name: 'Tinkering', icon: '⚙️' },
  });
  G.GATHER_EXT = G.GATHER_EXT || {};

  // ------------------------------------------------------------ Channelling: glimmers and their motes
  // [id, name, level, xp per harvest, colour, mote value]
  const GL = [
    ['pale', 'Pale', 1, 10, '#e8ecf4', 2], ['amber', 'Amber', 10, 18, '#f0b040', 5], ['verdant', 'Verdant', 20, 30, '#58d070', 9],
    ['azure', 'Azure', 32, 46, '#4aa0f0', 15], ['crimson', 'Crimson', 45, 66, '#e84a5a', 24], ['silver', 'Silver', 58, 90, '#c8d4e8', 36],
    ['umbral', 'Umbral', 70, 120, '#9a6ae8', 52], ['starlit', 'Starlit', 82, 158, '#fff2a8', 75], ['dawnfire', 'Dawnfire', 92, 200, '#ff8a3a', 100],
  ];
  G.GLIMMERS = {};
  GL.forEach(([id, nm, lvl, xp, c, v], i) => {
    const mote = id + '_motes';
    item(mote, { name: `${nm} motes`, stack: true, value: v, icon: { shape: 'mote', c } });
    G.GLIMMERS[id] = { name: `${nm} glimmer`, lvl, xp, c, mote, tier: i, respawn: 24 };
  });
  G.GATHER_EXT.glimmer = {
    start: 'You reach into the glimmer and begin to draw out its light.', ticks: 6,
    check: o => {
      const d = G.GLIMMERS[o.type];
      if (o.depleted) return 'The glimmer has faded. It will gather again soon.';
      if (G.lvl('channelling') < d.lvl) return `You need a Channelling level of ${d.lvl} to draw from this glimmer.`;
      return null;
    },
    attempt: (a, say) => {
      const p = G.player, o = a.obj, d = G.GLIMMERS[o.type], L = G.lvl('channelling');
      if (!G.canAdd(d.mote)) { say('Your inventory is too full to hold any motes.'); p.action = null; return; }
      if (Math.random() < Math.min(0.95, (0.5 + (L - d.lvl) * 0.02) * G.outfitSpeed('channelling'))) {
        const q = 1 + Math.floor((L - d.lvl) / 15);
        G.invAdd(d.mote, q); G.onGain(d.mote, q); G.clog.act('skill:channelling'); G.clog.find('skill:channelling', d.mote, q); G.addXp('channelling', d.xp); G.maps.gather('channelling', d.lvl);
        say(`You draw ${q > 1 ? q + ' ' : 'some '}${G.ITEMS[d.mote].name.toLowerCase()} out of the glimmer.`);
        if (Math.random() < 1 / 14) { G.deplete(o, d.respawn); p.action = null; say('The glimmer flickers and fades.'); }
      }
    },
  };

  // ------------------------------------------------------------ Channelling: courier wisps
  // Bind motes into courier wisps. While you carry some, each item you gather (chopping, mining,
  // fishing, hunting, thieving, channelling, digging, farming) is whisked straight to your bank,
  // one wisp per item. Higher motes bind more wisps at a time.
  item('courier_wisp', { name: 'Courier wisp', stack: true, value: 4, courier: true, icon: { shape: 'mote', c: '#ffe0a0', c2: 'wisp' } });
  const WISPS = [5, 8, 12, 17, 23, 30, 38, 48, 60];
  GL.forEach(([id, nm, lvl, xp], i) => recipe({ id: 'bind_' + id, name: `Courier wisps (${WISPS[i]}) from ${nm.toLowerCase()} motes`, station: null, skill: 'channelling', verb: 'Binding',
    lvl: Math.max(1, lvl), xp: xp * 3, inputs: { [id + '_motes']: 20 }, out: 'courier_wisp', outQty: WISPS[i], ticks: 3 }));
  G.courierText = () => {
    const n = G.invCount('courier_wisp');
    return G.player.courierOff ? `Couriers are switched off. Right-click (or hold) a wisp to send them again.`
      : `While carried, each item you gather goes straight to your bank and uses up one wisp. You carry ${n}. Right-click (or hold) to switch couriers off.`;
  };
  const onGain = G.onGain;
  G.onGain = (id, q) => {
    onGain(id, q);
    const p = G.player;
    if (!G.inGather || id === 'coins' || p.courierOff || q <= 0) return;
    const it = G.ITEMS[id]; if (!it || it.courier || it.gizmo) return;
    const w = G.invCount('courier_wisp'), n = Math.min(q, w, G.invCount(id)); if (n <= 0) return;
    G.invRemove(id, n); G.invRemove('courier_wisp', n);
    p.bank[id] = (p.bank[id] || 0) + n; G.dirty.bank = G.dirty.inv = true;
    G.courierSent = (G.courierSent || 0) + n;
    if (w - n <= 0 && !G.fastMode) G.msg('Your last courier wisp flits off to the bank. Bind more from motes.', 'bad');
  };


  item('trowel', { name: 'Trowel', tool: 'trowel', value: 12, icon: { shape: 'trowel', c: '#9aa4ad' } });
  G.TOOL_NAMES.trowel = 'trowel';
  // [id, site name, level, xp, soil colour, [two relics: id, name, colour], finds: [item, min, max]]
  const DS = [
    ['mound', 'Barrow mound', 1, 12, '#8a6a42', [['clay_bowl', 'Clay bowl', '#b0704a'], ['bone_comb', 'Bone comb', '#e8dcc0']],
      [['bones', 1, 1], ['coins', 3, 12], ['copper_ore', 1, 1]]],
    ['hearth', 'Buried hearth', 12, 24, '#7a5a3a', [['iron_kettle', 'Iron kettle', '#6a6e74'], ['hearth_idol', 'Hearth idol', '#c8784a']],
      [['coins', 8, 25], ['iron_ore', 1, 2], ['uncut_sapphire', 1, 1]]],
    ['shrine', 'Sunken shrine', 25, 40, '#6a6a5a', [['votive_bell', 'Votive bell', '#d8b048'], ['prayer_beads', 'Prayer beads', '#8a4ad0']],
      [['big_bones', 1, 1], ['coins', 15, 45], ['uncut_emerald', 1, 1]]],
    ['garrison', 'Fallen garrison', 38, 60, '#7a6448', [['legion_helm', 'Legion helm', '#a0a8b0'], ['signal_horn', 'Signal horn', '#e8d8b0']],
      [['steel_bar', 1, 1], ['coins', 30, 80], ['iron_arrows', 5, 15]]],
    ['tomb', 'Drowned tomb', 50, 85, '#4a5a52', [['funeral_mask', 'Funeral mask', '#e8c14a'], ['jade_scarab', 'Jade scarab', '#3aa870']],
      [['uncut_ruby', 1, 1], ['coins', 50, 140], ['gold_bar', 1, 1]]],
    ['dome', 'Starwatch dome', 63, 115, '#5a5a6a', [['brass_astrolabe', 'Brass astrolabe', '#d8a040'], ['star_chart', 'Star chart', '#4a6ad8']],
      [['coins', 80, 220], ['uncut_diamond', 1, 1], ['cobalt_bar', 1, 1]]],
    ['vault', 'Sealed vault', 76, 150, '#5a4a3a', [['reed_crown', 'Crown of reeds', '#e8d070'], ['ledger_tablet', 'Ledger tablet', '#a89a80']],
      [['coins', 140, 360], ['titanite_bar', 1, 1], ['uncut_diamond', 1, 1]]],
    ['throne', 'Hall of the First Kings', 88, 195, '#4a3a3a', [['ashen_sceptre', 'Ashen sceptre', '#d84a2a'], ['oath_stone', 'Oath stone', '#c8d0e8']],
      [['coins', 220, 600], ['emberite_bar', 1, 1], ['uncut_diamond', 1, 2]]],
  ];
  const RELIC_VAL = [40, 110, 240, 450, 760, 1200, 1900, 2900];
  G.DIGSITES = {}; G.RELICS = [];
  DS.forEach(([id, name, lvl, xp, soil, relics, finds], i) => {
    const rel = relics.map(([rid, rname, c]) => {
      item('encrusted_' + rid, { name: `Encrusted ${rname.toLowerCase()}`, value: Math.round(RELIC_VAL[i] / 4), icon: { shape: 'relic', c, c2: soil } });
      item(rid, { name: rname, value: RELIC_VAL[i], relic: true, icon: { shape: 'relic', c } });
      recipe({ id: 'restore_' + rid, name: rname, station: 'tinkerbench', skill: 'excavation', verb: 'Restoring', lvl, xp: xp * 5,
        inputs: { ['encrusted_' + rid]: 1 }, out: rid, ticks: 6 });
      G.RELICS.push({ id: rid, site: id, tier: i });
      return rid;
    });
    G.DIGSITES[id] = { name, lvl, xp, soil, tier: i, relics: rel, finds: finds.filter(f => G.ITEMS[f[0]]), respawn: 30 };
  });
  G.GATHER_EXT.dig = {
    start: 'You kneel and start scraping at the soil with your trowel.', ticks: 6,
    check: o => {
      const d = G.DIGSITES[o.type];
      if (o.depleted) return 'This patch has been dug out. Give the site a little while.';
      if (G.lvl('excavation') < d.lvl) return `You need an Excavation level of ${d.lvl} to dig here.`;
      if (!G.bestTool('trowel')) return 'You need a trowel to dig here. The general store sells them.';
      return null;
    },
    attempt: (a, say) => {
      const p = G.player, o = a.obj, d = G.DIGSITES[o.type], L = G.lvl('excavation');
      if (!G.bestTool('trowel')) { say('You need a trowel.'); p.action = null; return; }
      if (G.invFree() === 0) { say('Your inventory is too full to carry any finds.'); p.action = null; return; }
      if (Math.random() >= Math.min(0.92, (0.42 + (L - d.lvl) * 0.02) * G.outfitSpeed('excavation'))) return;
      G.addXp('excavation', d.xp); G.clog.act('skill:excavation'); G.maps.gather('excavation', d.lvl);
      if (Math.random() < 1 / 8) {
        const rid = 'encrusted_' + d.relics[Math.random() < 0.5 ? 0 : 1];
        G.invAdd(rid); G.onGain(rid, 1); G.clog.find('skill:excavation', rid);
        if (!G.fastMode) G.msg(`You unearth an ${G.ITEMS[rid].name.toLowerCase()}! Restore it at a tinker's bench.`, 'lvl');
      } else if (d.finds.length && Math.random() < 0.35) {
        const [id, mn, mx] = d.finds[Math.floor(Math.random() * d.finds.length)], q = G.randInt(mn, mx);
        if (G.canAdd(id)) { G.invAdd(id, q); G.onGain(id, q); say(`You find ${id === 'coins' ? q + ' old coins' : (q > 1 ? q + ' × ' : 'some ') + G.ITEMS[id].name.toLowerCase()} in the dirt.`); }
      } else say('You sift through the soil but turn up nothing of note.');
      if (Math.random() < 1 / 10) { G.deplete(o, d.respawn); p.action = null; }
    },
  };

  // ------------------------------------------------------------ Tinkering: parts
  item('cogs', { name: 'Cogs', stack: true, value: 6, icon: { shape: 'cog', c: '#c8a050' } });
  item('struts', { name: 'Struts', stack: true, value: 4, icon: { shape: 'strut', c: '#b08a58' } });
  item('lenses', { name: 'Lenses', stack: true, value: 40, icon: { shape: 'lens', c: '#9ad8f0' } });
  item('charge', { name: 'Glimmer charge', stack: true, value: 8, icon: { shape: 'mote', c: '#b8e8ff', c2: 'charge' } });
  item('relic_parts', { name: 'Relic parts', stack: true, value: 60, icon: { shape: 'cog', c: '#d8a040', c2: 'old' } });
  const SALV = { station: 'tinkerbench', skill: 'tinkering', verb: 'Salvaging', ticks: 3 };
  const BAR_LVL = [1, 8, 16, 26, 36, 46, 56, 66, 76, 86];
  G.TIERS.forEach((t, i) => {
    if (!G.ITEMS[t.key + '_bar']) return;
    recipe(Object.assign({ id: 'salvage_' + t.key + '_bar', name: `Cogs (${2 + i * 2}) from ${t.name.toLowerCase()} bar`, lvl: BAR_LVL[i], xp: Math.round(8 + t.barXp * 0.5),
      inputs: { [t.key + '_bar']: 1 }, out: 'cogs', outQty: 2 + i * 2 }, SALV));
  });
  [['plank', 1, 2, 6], ['oak_plank', 12, 4, 14], ['maple_plank', 30, 7, 26], ['yew_plank', 50, 10, 40], ['elder_plank', 70, 14, 58]].forEach(([id, lvl, q, xp]) => {
    if (G.ITEMS[id]) recipe(Object.assign({ id: 'salvage_' + id, name: `Struts (${q}) from ${G.ITEMS[id].name.toLowerCase()}`, lvl, xp, inputs: { [id]: 1 }, out: 'struts', outQty: q }, SALV));
  });
  [['sapphire', 20, 1, 20], ['emerald', 30, 2, 32], ['ruby', 42, 3, 48], ['diamond', 55, 5, 70]].forEach(([id, lvl, q, xp]) => {
    if (G.ITEMS[id]) recipe(Object.assign({ id: 'salvage_' + id, name: `Lenses (${q}) from ${id}`, lvl, xp, inputs: { [id]: 1 }, out: 'lenses', outQty: q }, SALV));
  });
  GL.forEach(([id, nm, lvl, xp], i) => recipe(Object.assign({ id: 'condense_' + id, name: `Glimmer charge (${i + 1}) from ${nm.toLowerCase()} motes`, lvl: Math.max(1, lvl),
    xp: xp * 2, inputs: { [id + '_motes']: 10 }, out: 'charge', outQty: i + 1 }, SALV, { verb: 'Condensing' })));
  for (const r of G.RELICS) {
    const d = G.DIGSITES[r.site];
    recipe(Object.assign({ id: 'salvage_' + r.id, name: `Relic parts (${(r.tier + 1) * 2}) from ${G.ITEMS[r.id].name.toLowerCase()}`, lvl: d.lvl, xp: d.xp * 2,
      inputs: { [r.id]: 1 }, out: 'relic_parts', outQty: (r.tier + 1) * 2 }, SALV));
  }

  // ------------------------------------------------------------ Tinkering: gizmos
  // A gizmo is a tool for the toolbelt. The best mark you carry for a skill gives its bonus.
  const MARKS = [
    { n: 'Mk I', lvl: 10, xp: 120, speed: 0.04, bonusXp: 0.03, inputs: { cogs: 20, struts: 10, charge: 5 } },
    { n: 'Mk II', lvl: 40, xp: 650, speed: 0.08, bonusXp: 0.06, inputs: { cogs: 60, struts: 30, lenses: 6, charge: 25, relic_parts: 6 } },
    { n: 'Mk III', lvl: 75, xp: 2200, speed: 0.12, bonusXp: 0.10, inputs: { cogs: 150, struts: 80, lenses: 15, charge: 80, relic_parts: 30 } },
  ];
  // gathering gizmos make you faster and give more XP; the rest give more XP
  const GIZ = [
    ['woodcutting', 'Sawtooth governor', '#5a8a3a', 1], ['mining', 'Rock-ticker', '#8a6a3a', 1], ['fishing', 'Tidecoil', '#3a7aa8', 1],
    ['hunter', 'Snarespring', '#7a6a3a', 1], ['thieving', 'Tumbler pick', '#4a4a5a', 1], ['channelling', 'Mote lens', '#8a9ae8', 1],
    ['excavation', 'Sifting engine', '#a8784a', 1], ['cooking', 'Heat regulator', '#c85a2a', 0], ['smithing', 'Bellows engine', '#6a6e74', 0],
    ['crafting', "Jeweller's loupe", '#c86aa8', 0], ['fletching', 'Fletching jig', '#a8783a', 0], ['herblore', 'Alembic coil', '#3a9a7a', 0],
    ['construction', 'Spirit level', '#c8a46a', 0], ['runecraft', 'Rune resonator', '#7a5ad8', 0], ['firemaking', 'Spark wheel', '#e8702a', 0],
    ['farming', 'Seed drill', '#6ab04a', 0], ['agility', 'Spring heels', '#4a9ab8', 0], ['tinkering', 'Self-winding spanner', '#c8a050', 0],
  ];
  G.GIZMOS = {};
  for (const [skill, name, c, gather] of GIZ) {
    G.GIZMOS[skill] = { name, gather: !!gather, ids: [] };
    MARKS.forEach((m, i) => {
      const id = `gizmo_${skill}_${i + 1}`;
      item(id, { name: `${name} ${m.n}`, tool: 'gizmo_' + skill, toolTier: i + 1, gizmo: skill, value: Math.round(400 * Math.pow(6, i)), icon: { shape: 'gizmo', c, c2: i + 1 } });
      G.TOOL_NAMES['gizmo_' + skill] = name.toLowerCase();
      recipe({ id: 'build_' + id, name: `${name} ${m.n}`, station: 'tinkerbench', skill: 'tinkering', verb: 'Building', lvl: m.lvl, xp: m.xp, inputs: m.inputs, out: id, ticks: 10 });
      G.GIZMOS[skill].ids.push(id);
    });
  }
  G.GIZMO_MARKS = MARKS;
  G.gizmoTier = skill => { const t = G.GIZMOS[skill] && G.bestTool('gizmo_' + skill); return t ? t.toolTier : 0; };
  G.gizmoSpeed = skill => { const t = G.gizmoTier(skill); return t && G.GIZMOS[skill].gather ? MARKS[t - 1].speed : 0; };
  G.gizmoXp = skill => { const t = G.gizmoTier(skill); return t ? MARKS[t - 1].bonusXp : 0; };
  const oSpeed = G.outfitSpeed, oXp = G.outfitXp;
  G.outfitSpeed = skill => oSpeed(skill) + G.gizmoSpeed(skill);
  G.outfitXp = skill => oXp(skill) + G.gizmoXp(skill);
  G.gizmoText = id => {
    const it = G.ITEMS[id], m = MARKS[it.toolTier - 1], sk = G.SKILL_INFO[it.gizmo].name, cur = G.gizmoTier(it.gizmo);
    return `Gizmo: +${Math.round(m.bonusXp * 100)}% ${sk} XP${G.GIZMOS[it.gizmo].gather ? ` and +${Math.round(m.speed * 100)}% ${sk} success` : ''} while it is on your toolbelt or in your pack. Only your best ${G.GIZMOS[it.gizmo].name.toLowerCase()} counts${cur ? ` (now: Mk ${'I'.repeat(cur)})` : ''}.`;
  };
  // banking never puts a gizmo or your courier wisps away
  const dep = G.depositAll;
  G.depositAll = (keep = () => false) => dep(id => keep(id) || !!G.ITEMS[id].gizmo || !!G.ITEMS[id].courier);

  // the general store stocks trowels; new characters get one in the bank
  G.SHOP.push('trowel');
  if (G.STARTER_EXTRAS) G.STARTER_EXTRAS.bank.trowel = 1;

  // ------------------------------------------------------------ placing the sites in the world
  // Every town gets a tinker's bench, a cluster of glimmers and a dig site. Their levels follow
  // the monsters around the town, so harder towns have higher-level sites.
  G.townDanger = tw => {
    const ds = G.SPAWNS.map(s => [Math.hypot((s.box[0] + s.box[2]) / 2 - tw.cx, (s.box[1] + s.box[3]) / 2 - tw.cy), G.MONSTERS[s.type].lvl]).sort((a, b) => a[0] - b[0]).slice(0, 4);
    return ds.length ? ds.reduce((a, b) => a + b[1], 0) / ds.length : 1;
  };
  const tierFor = (defs, danger) => {
    const list = Object.entries(defs).sort((a, b) => a[1].lvl - b[1].lvl);
    let best = 0; list.forEach(([, d], i) => { if (d.lvl <= Math.max(1, danger * 0.85)) best = i; });
    return list.map(e => e[0]).slice(Math.max(0, best - 1), best + 1);   // the best two tiers that fit
  };
  G.addLoreSites = () => {
    const W = G.W, rnd = G.mulberry(90210);
    const add = (kind, type, x, y) => {
      const o = { id: G.objects.length, kind, type, x, y, depleted: false, respawnAt: 0, block: true, seed: rnd(), comp: G.comp[y * W + x] };
      G.objects.push(o); G.objAt[y * W + x] = o;
      G.chunkObjs[((y / G.CH) | 0) * G.CWc + ((x / G.CH) | 0)].push(o);
      return o;
    };
    const clear = (x, y) => { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (G.objAt[(y + dy) * W + x + dx]) return false; return true; };
    const inSpawn = (x, y) => G.SPAWNS.some(s => x >= s.box[0] - 3 && x <= s.box[2] + 3 && y >= s.box[1] - 3 && y <= s.box[3] + 3);
    // open ground: walkable, nothing next to it, not a narrow path, reachable from the town
    const open = (x, y, comp) => {
      if (!G.walkable(x, y) || G.comp[y * W + x] !== comp || !clear(x, y)) return false;
      let n = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && G.walkable(x + dx, y + dy)) n++;
      return n === 8;
    };
    const townComp = tw => {
      for (let r = 0; r < 12; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
        const x = tw.cx + dx, y = tw.cy + dy; if (G.walkable(x, y) && G.comp[y * W + x] >= 0) return G.comp[y * W + x];
      }
      return -1;
    };
    // a patch of open ground outside the town with room for n spaced-out objects
    const findPatch = (tw, comp, n, minR, maxR) => {
      for (let tries = 0; tries < 300; tries++) {
        const a = rnd() * Math.PI * 2, r = minR + rnd() * (maxR - minR) + tries * 0.05;
        const cx = Math.round(tw.cx + Math.cos(a) * r), cy = Math.round(tw.cy + Math.sin(a) * r);
        if (G.townAt(cx, cy, 3) || inSpawn(cx, cy) || !open(cx, cy, comp)) continue;
        const spots = [];
        for (const [dx, dy] of [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2], [2, 2], [-2, -2], [2, -2], [-2, 2], [4, 0], [-4, 0], [0, 4]]) {
          const x = cx + dx, y = cy + dy;
          if (!G.townAt(x, y, 2) && !inSpawn(x, y) && open(x, y, comp)) spots.push([x, y]);
          if (spots.length >= n) break;
        }
        if (spots.length >= n) return spots;
      }
      return null;
    };
    G.LORE_SITES = [];
    for (const tw of G.TOWNS) {
      const comp = townComp(tw); if (comp < 0) continue;
      const danger = G.townDanger(tw);
      // a tinker's bench beside the town's workbench
      const wb = tw.slots && tw.slots.workbench;
      if (wb) {
        let done = false;
        for (let r = 1; r <= 5 && !done; r++) for (let dy = -r; dy <= r && !done; dy++) for (let dx = -r; dx <= r && !done; dx++) {
          const x = wb[0] + dx, y = wb[1] + dy;
          if (G.walkable(x, y) && G.comp[y * W + x] === comp && clear(x, y)) {
            let n = 0; for (const [ax, ay] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (G.walkable(x + ax, y + ay)) n++;
            if (n >= 3) { add('tinkerbench', 'bench', x, y); done = true; }
          }
        }
      }
      const [g1, g2] = tierFor(G.GLIMMERS, danger), gs = findPatch(tw, comp, 5, 10, 24);
      if (gs) { gs.forEach(([x, y], i) => add('glimmer', i < 3 ? (g2 || g1) : g1, x, y)); G.LORE_SITES.push({ kind: 'glimmer', town: tw.name, x: gs[0][0], y: gs[0][1] }); }
      const [d1, d2] = tierFor(G.DIGSITES, danger), ds = findPatch(tw, comp, 4, 12, 26);
      if (ds) { ds.forEach(([x, y], i) => add('dig', i < 3 ? (d2 || d1) : d1, x, y)); G.LORE_SITES.push({ kind: 'dig', town: tw.name, x: ds[0][0], y: ds[0][1] }); }
    }
  };
})();
