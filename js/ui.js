'use strict';
// ---------------------------------------------------------------------------
// DOM UI: side panels, chat, modals (bank/shop/stations), context menu,
// automation controls and mouse input on the game canvas.
// ---------------------------------------------------------------------------
(function () {
  const U = G.ui = { mode: null, bankQty: 1, hoverTile: null };
  const $ = s => document.querySelector(s);
  const T = G.TILE;
  const fmt = n => Math.floor(n).toLocaleString();
  const fmtQty = n => n < 100000 ? String(n) : n < 10e6 ? Math.floor(n / 1000) + 'K' : Math.floor(n / 1e6) + 'M';
  const fmtTime = ticks => {
    const s = Math.floor(ticks * G.TICK_MS / 1000), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60);
    return h ? `${h}h ${String(m).padStart(2, '0')}m` : `${m}m ${String(s % 60).padStart(2, '0')}s`;
  };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const iconImg = id => `<img src="${G.R.icon(id).url}" alt="">`;
  U.fmtTime = fmtTime;

  // ------------------------------------------------------------ init
  U.init = function () {
    U.chatEl = $('#chat');
    U.ready = true;
    (G._msgq || []).forEach(([t, c]) => U.chat(t, c)); G._msgq = [];

    document.querySelectorAll('#tabs button').forEach(b => b.addEventListener('click', () => U.showTab(b.dataset.tab)));
    U.buildInv(); U.buildAuto(); U.buildSettings(); U.initTips();

    $('#gear').addEventListener('contextmenu', e => {   // right-click worn gear or a belt tool: remove it, or look it up
      const slot = e.target.closest('[data-eq]'), tb = e.target.closest('[data-belt]');
      const id = slot ? G.player.equip[slot.dataset.eq] : tb ? tb.dataset.belt : null; if (!id) return;
      e.preventDefault();
      const nm = `<span class="itm">${esc(G.ITEMS[id].name)}</span>`;
      U.showMenu(e.clientX, e.clientY, [slot ? { html: `Remove ${nm}`, manual: false, fn: () => G.unequip(slot.dataset.eq) } : { html: `Take ${nm} off toolbelt`, manual: false, fn: () => G.beltRemove(id) },
        { html: `Examine ${nm}`, manual: false, fn: () => G.msg(U.itemExamine(id, 1)) }, { html: `📖 Wiki: ${nm}`, manual: false, fn: () => G.wiki.open(id) }]);
    });
    $('#gear').addEventListener('click', e => {
      const slot = e.target.closest('[data-eq]'); if (slot) { G.unequip(slot.dataset.eq); return; }
      const tb = e.target.closest('[data-belt]'); if (tb) { G.beltRemove(tb.dataset.belt); return; }
      if (e.target.closest('#belt-all')) { G.beltAll(); return; }
      const st = e.target.closest('[data-style]'); if (st) { G.player.style = st.dataset.style; G.dirty.gear = true; return; }
    });
    $('#gear').addEventListener('change', e => { if (e.target.id === 'retaliate') G.player.retaliate = e.target.checked; });

    const cv = $('#game');
    cv.addEventListener('mousemove', e => { U.mouse = { x: e.offsetX, y: e.offsetY }; });
    cv.addEventListener('mouseleave', () => { U.mouse = null; U.hoverTile = null; $('#hover').textContent = ''; });
    cv.addEventListener('mousedown', e => {
      if (e.button !== 0) return;
      U.hideMenu();
      const opts = U.optionsAt(e.offsetX, e.offsetY);
      if (opts.length) U.run(opts[0]);
    });
    cv.addEventListener('contextmenu', e => {
      e.preventDefault();
      U.showMenu(e.clientX, e.clientY, U.optionsAt(e.offsetX, e.offsetY));
    });
    cv.addEventListener('wheel', e => {
      e.preventDefault();
      G.R.zoom = Math.max(0.6, Math.min(2.5, G.R.zoom * (e.deltaY < 0 ? 1.1 : 1 / 1.1)));
    }, { passive: false });
    $('#minimap').addEventListener('mousedown', e => {
      const x = G.R.miniOx + Math.floor(e.offsetX / 2), y = G.R.miniOy + Math.floor(e.offsetY / 2);
      U.manual(); G.walkTo(x, y);
    });
    document.addEventListener('mousedown', e => { if (!e.target.closest('#ctxmenu')) U.hideMenu(); });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') { U.hideMenu(); U.closeModal(); }
      if ((e.key === 'l' || e.key === 'L') && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) && !(G.map && G.map.open)) { if (U.mode === 'lodestone' && !$('#modal').classList.contains('hidden')) U.closeModal(); else U.openLodestones(); }
    });
    U.initHold();
    $('#modal-close').addEventListener('click', () => U.closeModal());
    $('#pouch').addEventListener('click', () => { if (U.mode === 'bank') U.depositCoins(U.bankQty); else G.msg(`Your coin pouch holds ${fmt(G.player.coins)} coins.`); });
    $('#pouch').addEventListener('contextmenu', e => {
      e.preventDefault();
      const nm = '<span class="itm">Coins</span>', opts = [];
      if (U.mode === 'bank') for (const q of [1, 10, 100, 1000, Infinity]) opts.push({ html: `Deposit-${q === Infinity ? 'All' : fmt(q)} ${nm}`, manual: false, fn: () => U.depositCoins(q) });
      opts.push({ html: `Examine coin pouch (${fmt(G.player.coins)})`, manual: false, fn: () => G.msg(`Your coin pouch holds ${fmt(G.player.coins)} coins.`) });
      U.showMenu(e.clientX, e.clientY, opts);
    });
    $('#botpill').addEventListener('click', () => U.showTab('auto'));
    $('#skills').addEventListener('click', e => { const s = e.target.closest('[data-skill]'); if (s) U.openSkillGuide(s.dataset.skill); });
    document.addEventListener('mousedown', () => { U.mouseHeld = true; });
    document.addEventListener('mouseup', () => { setTimeout(() => { U.mouseHeld = false; }, 0); });
    $('#xptrack').addEventListener('click', e => {
      const b = e.target.closest('[data-xt]'); if (!b) return;
      if (b.dataset.xt === 'reset') for (const s in U.track) { const t = U.track[s]; t.startTick = G.tickCount; t.gained = 0; }
      else if (b.dataset.xt === 'hide') U.trackHidden = true;
      else U.trackHidden = false;
      U.renderTracker();
    });
    const sp = $('#speed');
    const syncSpeed = () => sp.querySelectorAll('button').forEach(b => b.classList.toggle('on', +b.dataset.s === (G.speed || 1)));
    sp.addEventListener('click', e => { const b = e.target.closest('button[data-s]'); if (!b) return; G.speed = +b.dataset.s; syncSpeed(); G.msg(`Game speed set to ${G.speed}×.`); });
    syncSpeed();
    $('#prayer').addEventListener('click', e => { const b = e.target.closest('[data-pr]'); if (b) G.togglePrayer(b.dataset.pr); });
    $('#magic').addEventListener('click', e => {
      if (e.target.closest('#lode-btn')) { U.openLodestones(); return; }
      const b = e.target.closest('[data-sp]'); if (!b) return;
      const sp2 = G.SPELL_BY_ID[b.dataset.sp];
      if (b.dataset.sp === 'auto') { G.player.spell = 'auto'; G.dirty.magic = G.dirty.gear = true; return; }
      if (sp2.type === 'combat') { G.player.spell = G.player.spell === sp2.id ? 'auto' : sp2.id; G.dirty.magic = G.dirty.gear = true; }
      else if (sp2.type === 'teleport') { U.manual(); G.castTeleport(sp2.id); }
      else G.msg(`Right-click (or hold) an item in your inventory and choose "Cast ${sp2.name}".`);
    });
    U.showTab('inv');
    G.dirty.prayer = G.dirty.magic = true;
  };

  // iPhones send no right-click event for a long press, so holding a finger still sends one here.
  // Browsers that do send their own (Android) cancel this one.
  U.initHold = () => {
    let hold = null;
    const end = () => { if (hold) clearTimeout(hold.timer); hold = null; };
    document.addEventListener('touchstart', e => {
      end();
      if (e.touches.length !== 1 || !e.target.closest('#game, #inv, #gear, #pouch, .bankgrid, .shopgrid')) return;
      const { clientX, clientY } = e.touches[0], h = hold = { x: clientX, y: clientY, fired: false };
      h.timer = setTimeout(() => {
        const el = document.elementFromPoint(clientX, clientY); if (!el) return;
        h.fired = true;
        el.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX, clientY }));
      }, 550);
    }, { passive: true });
    document.addEventListener('touchmove', e => {
      const t = e.touches[0]; if (hold && !hold.fired && Math.hypot(t.clientX - hold.x, t.clientY - hold.y) > 10) end();
    }, { passive: true });
    document.addEventListener('touchend', e => { if (hold && hold.fired) e.preventDefault(); end(); }, { passive: false });   // lifting the finger is not a tap as well
    document.addEventListener('touchcancel', end);
    document.addEventListener('contextmenu', e => { if (e.isTrusted && hold) clearTimeout(hold.timer); }, true);
  };

  U.chat = (t, cls = '') => {
    const d = document.createElement('div');
    d.className = 'line ' + cls; d.textContent = t;
    U.chatEl.appendChild(d);
    while (U.chatEl.childNodes.length > 150) U.chatEl.removeChild(U.chatEl.firstChild);
    U.chatEl.scrollTop = U.chatEl.scrollHeight;
  };
  U.showTab = name => {
    document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === name));
    document.querySelectorAll('.panel').forEach(p => p.classList.toggle('hidden', p.id !== 'panel-' + name));
    U.tab = name;
    if (name === 'auto') U.refreshAuto();
    if (name === 'prayer') U.renderPrayer();
    if (name === 'magic') U.renderMagic();
    if (name === 'quests') U.renderQuests();
  };
  // any manual world interaction hands control back to the player
  U.manual = () => { if (G.bot.active && !G.bot.paused) { G.bot.pause(); U.refreshAuto(); } };

  // ------------------------------------------------------------ context menu
  U.showMenu = (x, y, opts) => {
    const m = $('#ctxmenu');
    m.innerHTML = '<div class="mh">Choose option</div>' + opts.map((o, i) => `<div class="mi" data-i="${i}">${o.html || esc(o.label)}</div>`).join('');
    m.classList.remove('hidden');
    const r = m.getBoundingClientRect();
    m.style.left = Math.max(4, Math.min(x - r.width / 2, innerWidth - r.width - 4)) + 'px';
    m.style.top = Math.max(4, Math.min(y - 8, innerHeight - r.height - 4)) + 'px';
    m.onclick = e => { const it = e.target.closest('.mi'); if (!it) return; U.hideMenu(); U.run(opts[+it.dataset.i]); };
  };
  U.hideMenu = () => $('#ctxmenu').classList.add('hidden');
  U.run = o => { if (o.manual !== false) U.manual(); o.fn(); };

  const VERB = { tree: 'Chop down', rock: 'Mine', bank: 'Bank', shop: 'Trade', furnace: 'Smelt', anvil: 'Smith', range: 'Cook', fire: 'Cook on',
    workbench: 'Use', shrine: 'Pray at', stall: 'Steal from', hunt: 'Set trap at', course: 'Run', altar: 'Craft runes at', patch: 'Tend', dock: 'Sail from', shipwright: 'Talk to', npc: 'Talk to', lodestone: 'Teleport from', tradepost: 'Trade at', glimmer: 'Channel', dig: 'Excavate', tinkerbench: 'Tinker at' };
  const STATION_NAME = { bank: 'Bank booth', shop: 'General store', furnace: 'Furnace', anvil: 'Anvil', range: 'Cooking range', fire: 'Fire', workbench: 'Workbench', shrine: 'Shrine', tinkerbench: "Tinker's bench" };
  const objName = o => {
    switch (o.kind) {
      case 'tree': return G.TREES[o.type].name;
      case 'rock': return o.depleted ? 'Rocks' : G.ROCKS[o.type].name;
      case 'fish': return G.SPOTS[o.type].name;
      case 'stall': return G.STALLS[o.type].name;
      case 'hunt': return G.CREATURES[o.type].name;
      case 'glimmer': return G.GLIMMERS[o.type].name;
      case 'dig': return G.DIGSITES[o.type].name;
      case 'course': return G.COURSES[o.type].name;
      case 'altar': return G.RUNES[o.type].name.replace(' rune', '') + ' altar';
      case 'patch': return o.crop ? `${G.CROPS[o.crop].name} patch` : 'Farm patch';
      case 'dock': return o.dock.name;
      case 'npc': return o.type === 'quest' ? G.QUEST_GIVERS[o.giver].name : G.slayerName ? G.slayerName(o) : 'Slayer master';
      case 'lodestone': return `${o.town} lodestone`;
      case 'tradepost': return 'Trading post';
      case 'shipwright': return 'Shipwright';
      case 'gate': return `${o.guild.name} gate`;
      case 'decor': return G.DECOR[o.type].name;
      case 'home': return G.home.nameOf(o);
      default: return STATION_NAME[o.kind];
    }
  };
  const objExamine = o => {
    switch (o.kind) {
      case 'tree': { const d = G.TREES[o.type]; return o.depleted ? 'A tree stump. It will regrow soon.' : `A ${d.name.toLowerCase()}. Requires Woodcutting ${d.lvl}.`; }
      case 'rock': { const d = G.ROCKS[o.type]; return o.depleted ? 'This rock has been mined out for now.' : `${d.name}. Requires Mining ${d.lvl}.`; }
      case 'fish': { const s = G.SPOTS[o.type]; return `Fish here with a ${G.TOOL_NAMES[s.tool]}: ${s.fish.map(f => `${G.FISH[f].name} (${G.FISH[f].lvl})`).join(', ')}.`; }
      case 'stall': { const d = G.STALLS[o.type]; return d.pick ? `A ${d.who} going about their business, purse at their belt. Pickpocket them with Thieving ${d.lvl}; they may catch you.` : `${d.name}. Requires Thieving ${d.lvl}. Guards may catch you.`; }
      case 'hunt': { const d = G.CREATURES[o.type]; return `${d.name}. Requires Hunter ${d.lvl} and a hunter's trap.`; }
      case 'glimmer': { const d = G.GLIMMERS[o.type]; return o.depleted ? 'A faint shimmer where a glimmer was. It is gathering itself again.' : `${d.name}: drifting light you can draw motes from. Requires Channelling ${d.lvl}. ${d.xp} XP a harvest.`; }
      case 'dig': { const d = G.DIGSITES[o.type]; return o.depleted ? 'This trench has been dug out for now.' : `${d.name}. Requires Excavation ${d.lvl} and a trowel. Relics here: ${d.relics.map(r => G.ITEMS[r].name.toLowerCase()).join(', ')}.`; }
      case 'tinkerbench': return "A bench of vices, cogs and springs. Salvage parts, restore relics and build gizmos here (Tinkering and Excavation).";
      case 'course': { const d = G.COURSES[o.type]; return `${d.name}. Requires Agility ${d.lvl}. ${d.xp} XP per lap.`; }
      case 'altar': { const r = G.RECIPE_BY_ID['rc_' + o.type]; return `Turns aether shards into ${G.ITEMS[r.out].name.toLowerCase()}s. Requires Runecraft ${r.lvl}.`; }
      case 'patch': {
        if (!o.crop) return 'An empty patch of soil. Plant seeds here (Farming).';
        const c = G.CROPS[o.crop];
        return o.growLeft > 0 ? `${c.name} — ${Math.round(100 - o.growLeft / c.grow * 100)}% grown, about ${fmtTime(o.growLeft)} left.` : `${c.name} — ready to harvest!`;
      }
      case 'dock': return `A dock. Boats sail to ${G.routesFrom(o.dock).map(x => x.to.name).join(', ')}.`;
      case 'npc': return o.type === 'quest' ? `${G.QUEST_GIVERS[o.giver].name} of ${G.QUEST_GIVERS[o.giver].town}. ${G.questMarker(o.giver) === '!' ? 'Looks like they could use some help.' : G.questMarker(o.giver) === '?' ? 'They are waiting to hear from you.' : 'They nod at you.'}` : o.west ? 'Huntswoman Bryony, the Farrowmark slayer master. Hands out tasks against the western beasts (combat 20).' : o.east ? 'Sabre-Captain Idra, the Solmarch slayer master. Hands out double-XP tasks against the sunrise lands\' beasts (Slayer 40, combat 60).' : (o.north ? 'Warden Skarde, slayer master of the Rimewild. Hands out northern tasks (double Slayer XP) once you have Slayer 55 and combat 80.' : o.deep ? 'Huntress Vey, slayer master of the Sunderlands. Hands out the hardest tasks in the world (double Slayer XP) once you have Slayer 75 and combat 90.' : o.realm ? 'Marshal Brigid, slayer master of Eldrenn. Hands out realm tasks (double Slayer XP) once you have Slayer 20 and combat 35.' : o.isle ? 'Warden Kestrel, slayer master of Thalvaren. Hands out island tasks (double Slayer XP) once you have Slayer 50 and combat 60.' : 'A grizzled slayer master. Ask for a task, then kill the monsters assigned.');
      case 'shipwright': return `Sells a boat of your own at Sailing ${G.ship.LVL}, mends it and fits it out.`;
      case 'tradepost': return 'Buy and sell items with traders across the kingdom. Offers fill over time.';
      case 'gate': return `The gate of the ${o.guild.name}. Members only: ${G.SKILL_INFO[o.guild.skill].name} ${o.guild.lvl} (${G.guildOpen(o.guild) ? 'you qualify' : `you have ${G.lvl(o.guild.skill)}`}). Inside: a bank and everything a ${G.SKILL_INFO[o.guild.skill].name.toLowerCase()} enthusiast needs.`;
      case 'lodestone': return G.lodeActive(o.town) ? `The ${o.town} lodestone hums with power. Use it (or press L anywhere) to teleport to any lodestone you've attuned.` : `A dormant lodestone. Step close to attune it, then teleport back here from anywhere.`;
      case 'fire': return 'A warm fire. You can cook raw food on it.';
      case 'decor': return G.DECOR[o.type].ex;
      case 'home': return G.home.examine(o);
      case 'workbench': return 'Tan hides, saw planks, build furniture and craft staves here.';
      case 'shrine': return 'Pray here to recharge your prayer points, or offer bones for extra Prayer XP.';
    }
    return { bank: 'Store your items safely here.', shop: 'Buy tools and food, or sell your goods.', furnace: 'Smelt ores into metal bars, or make jewellery.', anvil: 'Hammer bars into weapons, tools, armour, arrowtips and nails.', range: 'Cook raw food here.' }[o.kind];
  };

  U.optionsAt = (mx, my) => {
    const R = G.R, wx = mx / R.zoom + R.cam.x, wy = my / R.zoom + R.cam.y;
    const tx = Math.floor(wx / T), ty = Math.floor(wy / T);
    const out = [];
    const mons = G.monsters.filter(m => !m.dead && m.rx !== undefined && wx >= m.rx * T && wx < m.rx * T + T && wy >= m.ry * T - 10 * m.d.size && wy < m.ry * T + T);
    for (const m of mons) out.push({ label: `Attack ${m.d.name} (level ${m.d.lvl})`, html: `Attack <span class="mon">${esc(m.d.name)}</span> <span class="lv">(level ${m.d.lvl})</span>`, fn: () => G.attack(m) });
    let o = G.objAt[ty * G.W + tx];
    if (!o) { const below = G.objAt[(ty + 1) * G.W + tx]; if (below && below.kind === 'tree' && !below.depleted && wy % T > 8) o = below; }
    if (o) {
      let verb = o.kind === 'fish' ? G.SPOTS[o.type].verb : o.kind === 'stall' && G.STALLS[o.type].pick ? 'Pickpocket' : VERB[o.kind];
      const name = objName(o);
      if (o.kind === 'patch') verb = !o.crop ? 'Plant' : o.growLeft > 0 ? 'Inspect' : 'Harvest';
      if (o.kind === 'home') verb = G.home.verb(o);
      if (o.kind === 'dock' && G.ship.at()) verb = 'Land at';
      if (o.kind === 'npc') verb = o.type === 'quest' ? 'Talk to' : 'Get task from';
      if (o.kind === 'patch' && o.crop && o.growLeft > 0) out.push({ label: `Inspect ${name}`, html: `Inspect <span class="obj">${esc(name)}</span>`, manual: false, fn: () => G.msg(objExamine(o)) });
      else if (!(o.depleted && o.kind === 'tree') && o.kind !== 'decor') out.push({ label: `${verb} ${name}`, html: `${verb} <span class="obj">${esc(name)}</span>`, fn: () => G.interact(o) });
      if (o.kind === 'npc' && o.type !== 'quest') out.push({ label: `Check task ${name}`, html: `Check task <span class="obj">${esc(name)}</span>`, manual: false, fn: () => {
        const t = G.player.slayer; G.msg(t && t.left > 0 ? `Your task: kill ${t.left} more ${G.plural(G.MONSTERS[t.type].name)}.` : 'You have no slayer task.');
      } });
      out.push({ label: `Examine ${name}`, html: `Examine <span class="obj">${esc(name)}</span>`, manual: false, fn: () => G.msg(objExamine(o)) });
    }
    for (const g of G.ground.filter(g => g.x === tx && g.y === ty)) {
      const n = G.ITEMS[g.id].name + (g.qty > 1 ? ` (${fmt(g.qty)})` : '');
      out.push({ label: `Take ${n}`, html: `Take <span class="itm">${esc(n)}</span>`, fn: () => G.pickup(g) });
    }
    out.push(...G.ship.optionsAt(tx, ty));
    if (tx >= 0 && ty >= 0 && tx < G.W && ty < G.H && !G.ship.at()) out.push({ label: 'Walk here', fn: () => G.walkTo(tx, ty) });
    // examine monsters last
    for (const m of mons) out.push({ label: `Examine ${m.d.name}`, html: `Examine <span class="mon">${esc(m.d.name)}</span>`, manual: false,
      fn: () => G.msg(`${m.d.name} — level ${m.d.lvl}, ${m.d.hp} HP, max hit ${m.d.maxHit}${m.d.aggressive ? ', aggressive' : ''}.`) });
    // de-dup ground items with same label
    const seen = new Set();
    return out.filter(o => { if (seen.has(o.label)) return false; seen.add(o.label); return true; });
  };

  // ------------------------------------------------------------ inventory
  U.buildInv = () => {
    const el = $('#inv');
    el.innerHTML = Array.from({ length: 28 }, (_, i) => `<div class="slot" data-i="${i}"></div>`).join('');
    // drag an item onto another slot to move it there (swapping with whatever is in that slot)
    let drag = null;
    el.addEventListener('mousedown', e => {
      if (e.button !== 0) return;
      const s = e.target.closest('.slot'); if (!s || !G.player.inv[+s.dataset.i]) return;
      drag = { from: +s.dataset.i, x: e.clientX, y: e.clientY, ghost: null, src: s };
      e.preventDefault();
    });
    document.addEventListener('mousemove', e => {
      if (!drag) return;
      if (!drag.ghost) {
        if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 5) return;
        const img = drag.src.querySelector('img'); if (!img) return;
        drag.ghost = img.cloneNode(); drag.ghost.className = 'drag-ghost'; document.body.appendChild(drag.ghost);
        drag.src.classList.add('dragging');
      }
      drag.ghost.style.left = e.clientX - 18 + 'px'; drag.ghost.style.top = e.clientY - 18 + 'px';
      el.querySelectorAll('.slot.drop').forEach(x => x.classList.remove('drop'));
      const over = document.elementFromPoint(e.clientX, e.clientY); const t = over && over.closest && over.closest('#inv .slot');
      if (t && +t.dataset.i !== drag.from) t.classList.add('drop');
    });
    document.addEventListener('mouseup', e => {
      if (!drag) return;
      const d = drag; drag = null;
      if (!d.ghost) return;   // it was a plain click
      d.ghost.remove(); d.src.classList.remove('dragging'); el.querySelectorAll('.slot.drop').forEach(x => x.classList.remove('drop'));
      const over = document.elementFromPoint(e.clientX, e.clientY), t = over && over.closest && over.closest('#inv .slot');
      U.dragJustEnded = true; setTimeout(() => { U.dragJustEnded = false; }, 0);
      if (!t) return;
      const to = +t.dataset.i, inv = G.player.inv;
      if (to === d.from) return;
      [inv[d.from], inv[to]] = [inv[to], inv[d.from]];
      G.dirty.inv = true;
    });
    el.addEventListener('click', e => {
      if (U.dragJustEnded) return;
      const s = e.target.closest('.slot'); if (!s) return;
      const i = +s.dataset.i, x = G.player.inv[i]; if (!x) return;
      if (U.mode === 'bank') { G.depositSlot(i, U.bankQty); return; }
      if (U.mode === 'shop') { U.sell(i, e.shiftKey ? Infinity : 1); return; }
      if (e.shiftKey) { G.dropSlot(i); return; }
      U.useItem(i);
    });
    el.addEventListener('contextmenu', e => {
      e.preventDefault();
      const s = e.target.closest('.slot'); if (!s) return;
      const i = +s.dataset.i, x = G.player.inv[i]; if (!x) return;
      const it = G.ITEMS[x.id], nm = `<span class="itm">${esc(it.name)}</span>`, opts = [];
      if (it.courier) opts.push({ html: `${G.player.courierOff ? 'Send' : 'Stop'} couriers ${nm}`, manual: false, fn: () => { G.player.courierOff = !G.player.courierOff; G.msg(G.player.courierOff ? 'Your courier wisps settle down. Gathered items stay in your pack.' : 'Your courier wisps perk up and will carry what you gather to the bank.'); } });
      if (G.canBelt(x.id) && !G.player.toolbelt.includes(x.id)) opts.push({ html: `Add ${nm} to toolbelt`, manual: false, fn: () => G.beltAdd(i) });
      if (it.box) {
        opts.push({ html: `Fill ${nm}`, manual: false, fn: () => G.boxFill(i) });
        if (U.mode === 'bank') opts.push({ html: `Empty ${nm} into bank`, manual: false, fn: () => { const n = G.boxEmpty(it.box, true); G.msg(`You empty ${n} items into your bank.`); } });
        else opts.push({ html: `Empty ${nm}`, manual: false, fn: () => { const n = G.boxEmpty(it.box, false); G.msg(n ? `You take ${n} items out of the box.` : 'There is nothing to take out, or no free space.'); } });
        opts.push({ html: `Check ${nm}`, manual: false, fn: () => G.msg(`Your ${it.name.toLowerCase()} holds up to ${it.cap} of each: ${it.holds.map(h => G.ITEMS[h].name.toLowerCase()).join(', ')}. Inside: ${G.boxText(it.box)}.`) });
      }
      if (U.mode === 'bank') {
        for (const q of [1, 5, 10]) opts.push({ html: `Deposit-${q} ${nm}`, manual: false, fn: () => G.depositSlot(i, q) });
        opts.push({ html: `Deposit-All ${nm}`, manual: false, fn: () => G.depositSlot(i, Infinity) });
      } else if (U.mode === 'shop') {
        opts.push({ html: `Sell 1 ${nm} (${U.sellPrice(x.id)} gp)`, manual: false, fn: () => U.sell(i, 1) });
        opts.push({ html: `Sell all ${nm}`, manual: false, fn: () => U.sell(i, Infinity) });
      } else {
        const use = G.maps.use(x.id); if (use) opts.push({ html: `${use.verb} ${nm}`, manual: false, fn: use.fn });
        if (it.food) opts.push({ html: `Eat ${nm}`, manual: false, fn: () => G.eat(i) });
        if (it.bury) opts.push({ html: `Bury ${nm}`, manual: false, fn: () => G.bury(i) });
        if (it.potion) opts.push({ html: `Drink ${nm}`, manual: false, fn: () => G.drink(i) });
        if (G.FIRE_LOGS[x.id]) opts.push({ html: `Light ${nm}`, fn: () => G.lightFire(x.id) });
        if (it.slot) opts.push({ html: `${it.slot === 'weapon' || it.slot === 'ammo' ? 'Wield' : 'Wear'} ${nm}`, manual: false, fn: () => G.equipSlot(i) });
        if (U.craftRecipesFor(x.id).length) opts.push({ html: `Craft with ${nm}`, manual: false, fn: () => U.openCraft(x.id) });
        if (x.id !== 'coins') for (const sp of G.SPELLS.filter(sp => sp.type === 'transmute')) if (G.lvl('magic') >= sp.lvl)
          opts.push({ html: `Cast ${sp.name} on ${nm} (${Math.max(1, Math.floor(it.value * sp.rate))} gp)`, manual: false, fn: () => G.transmute(i, sp.id) });
        opts.push({ html: `Drop ${nm}`, manual: false, fn: () => G.dropSlot(i) });
      }
      opts.push({ html: `Examine ${nm}`, manual: false, fn: () => G.msg(U.itemExamine(x.id, x.qty)) });
      opts.push({ html: `📖 Wiki: ${nm}`, manual: false, fn: () => G.wiki.open(x.id) });
      U.showMenu(e.clientX, e.clientY, opts);
    });
  };
  U.itemExamine = (id, qty) => {
    const it = G.ITEMS[id], bits = [];
    if (it.noted) return `A banknote for ${fmt(qty)} × ${it.name}. Deposit it at a bank to get the items back.`;
    if (it.stack) bits.push(`${fmt(qty)} × ${it.name}.`); else bits.push(`${it.name}.`);
    if (it.food) bits.push(`Heals ${it.food} HP.`);
    if (it.slot && it.slot !== 'ammo') bits.push(`Worn in the ${it.slot === 'neck' ? 'neck' : it.slot === 'hands' ? 'hands' : it.slot === 'feet' ? 'feet' : it.slot} slot${it.twoHanded ? ' (two-handed: no shield)' : ''}${it.speed && it.slot === 'weapon' ? `, attack speed ${(it.speed * G.TICK_MS / 1000).toFixed(1)}s` : ''}.`);
    if (it.acc || it.str) bits.push(`Accuracy +${it.acc || 0}, Strength +${it.str || 0}.`);
    if (it.mdmg) bits.push(`Magic damage +${it.mdmg}%.`);
    if (it.macc && !it.magic) bits.push(`Magic accuracy +${it.macc}.`);
    if (it.unique) bits.push('A rare boss drop.');
    if (it.about) bits.push(it.about);
    if (it.outfit) bits.push(`Part of the ${G.OUTFITS[it.outfit].name} outfit: boosts ${G.SKILL_INFO[it.outfit].name} success and XP.`);
    if (it.box) bits.push(`Holds up to ${it.cap} each of ${it.holds.map(h => G.ITEMS[h].name.toLowerCase()).join(', ')}. While it's in your inventory, gathered ${it.box === 'wood' ? 'logs' : 'ores'} go straight into it. Banking empties it into your bank.`);
    if (it.def) bits.push(`Defence +${it.def}.`);
    if (it.tool && it.toolReq) bits.push(`Usable at ${it.tool === 'axe' ? 'Woodcutting' : 'Mining'} ${it.toolReq}.`);
    if (it.ranged) bits.push(`Bow: range ${it.range} tiles, ranged accuracy +${it.racc || 0}. Needs arrows in the ammo slot.`);
    else if (it.racc) bits.push(`Ranged accuracy +${it.racc}.`);
    if (it.rstr) bits.push(`Ranged strength +${it.rstr}.`);
    if (it.magic) bits.push(`Staff: lets you autocast combat spells (magic accuracy +${it.macc || 0}).`);
    if (it.bury) bits.push(`Bury for ${it.bury} Prayer XP.`);
    if (it.potion) bits.push('Drink for a temporary boost.');
    if (it.seed) { const c = G.CROPS[it.seed]; bits.push(`Plant in a farm patch (Farming ${c.lvl}).`); }
    if (G.FIRE_LOGS[id]) bits.push(`Light with a tinderbox (Firemaking ${G.FIRE_LOGS[id][0]}).`);
    if (it.req) for (const s in it.req) bits.push(`Requires ${G.SKILL_INFO[s].name} ${it.req[s]} to equip.`);
    bits.push(`Value: ${it.value} gp.`);
    return bits.join(' ');
  };
  // ------------------------------------------------------------ rich hover tooltips: stats, and how an item compares with what you wear now
  const STAT_NAMES = [['acc', 'Accuracy'], ['str', 'Strength'], ['def', 'Defence'], ['racc', 'Ranged acc'], ['rstr', 'Ranged str'], ['macc', 'Magic acc'], ['mdmg', 'Magic dmg', '%']];
  const SLOT_NAME = { weapon: 'Weapon', head: 'Head', body: 'Body', legs: 'Legs', shield: 'Shield', cape: 'Cape', neck: 'Neck', hands: 'Hands', feet: 'Feet', ring: 'Ring', ammo: 'Ammo' };
  const wKind = it => it.ranged ? 'ranged' : it.magic ? 'magic' : 'melee';
  const sgn = (v, suf = '') => (v > 0 ? '+' : v < 0 ? '−' : '±') + fmt(Math.abs(Math.round(v * 10) / 10)) + suf;
  const delta = (v, suf = '', dec) => v ? `<span class="${v > 0 ? 'up' : 'dn'}">${v > 0 ? '▲' : '▼'} ${sgn(v, suf).slice(1)}${dec ? '' : ''}</span>` : '<span class="eqv">=</span>';
  // what your stats would be with `id` in its slot (a two-handed weapon also takes the shield off)
  const withItem = id => {
    const p = G.player, it = G.ITEMS[id], slot = it.slot, eq = p.equip;
    const save = { ...eq };
    const snap = () => {
      const b = G.bonuses(), mh = G.maxHit(), f = p.lastFoe && G.MONSTERS[p.lastFoe.type];
      const hc = f ? G.hitChanceVs(f) : null, sec = b.speed * G.TICK_MS / 1000;
      return { b, mh, hc, sec, dps: hc != null ? hc * mh / 2 / sec : mh / 2 / sec, foe: f };
    };
    const now = snap();
    eq[slot] = id;
    if (slot === 'weapon' && it.twoHanded) eq.shield = null;
    if (slot === 'shield' && eq.weapon && G.ITEMS[eq.weapon].twoHanded) eq.weapon = null;
    const then = snap();
    Object.assign(eq, save);
    return { now, then };
  };
  U.itemTip = (id, qty, where) => {
    const it = G.ITEMS[id], p = G.player, rows = [];
    const L = (h, cls = '') => rows.push(`<div class="tt-row ${cls}">${h}</div>`);
    const kind = it.slot === 'weapon' ? `${G.cap(wKind(it))} weapon${it.twoHanded ? ' · two-handed' : ''}` : it.slot ? SLOT_NAME[it.slot] + (it.slot === 'ammo' ? '' : ' slot') : it.food ? 'Food' : it.potion ? 'Potion' : it.box ? 'Storage' : it.tool ? 'Tool' : '';
    let head = `<div class="tt-name${it.unique ? ' uniq' : ''}">${esc(it.name)}${it.stack && qty > 1 ? ` <span class="tt-q">× ${fmt(qty)}</span>` : ''}</div>`;
    if (it.noted) return head + `<div class="tt-kind">Banknote</div><div class="tt-row">Stands for ${qty > 1 ? fmt(qty) + ' × ' : ''}${esc(it.name)} in one slot.</div><div class="tt-row tt-dim">Deposit it at a bank to get the item back. Notes can't be eaten, worn or used to make things. Shops and the trading post take them like the item.</div><div class="tt-row tt-val">Value ${fmt(it.value)} gp each${qty > 1 ? ` · stack ${fmtQty(it.value * qty)} gp` : ''}</div>`;
    if (kind) head += `<div class="tt-kind">${kind}${it.tierIdx != null ? ` · tier ${[1, 10, 20, 30, 40, 50, 60, 70, 80, 90][it.tierIdx]}` : ''}${it.unique ? ' · boss drop' : ''}${it.legacy ? ' · old pattern' : ''}</div>`;
    const equippable = it.slot && !G.ITEMS[id].noEquip;
    const curId = equippable ? p.equip[it.slot] : null, isWorn = where === 'equip' || curId === id;
    if (equippable) {
      const cur = curId && G.ITEMS[curId];
      const cmp = !isWorn && it.slot !== 'ammo';
      const w = cmp ? withItem(id) : null;
      const shown = STAT_NAMES.filter(([k]) => it[k] || (cmp && cur && cur[k]) || (w && w.then.b[k] !== w.now.b[k]));
      if (shown.length) {
        rows.push('<table class="tt-stats">' + shown.map(([k, n, suf = '']) => {
          const v = it[k] || 0;
          return `<tr><td>${n}</td><td class="v">${v ? '+' + v + suf : '–'}</td>${cmp ? `<td>${delta(w.then.b[k] - w.now.b[k], suf)}</td>` : ''}</tr>`;
        }).join('') + '</table>');
      }
      if (it.slot === 'weapon') {
        const sec = it.magic ? 10 * G.TICK_MS / 1000 : (it.speed || 8) * G.TICK_MS / 1000;
        L(`Attack speed <b>${sec.toFixed(1)}s</b>${it.ranged ? ` · range <b>${it.range}</b>` : ''}${it.tool ? ` · also a ${it.tool}` : ''}`);
      }
      if (cmp && it.slot === 'weapon') {
        const { now, then } = w, sameType = !curId || wKind(G.ITEMS[curId]) === wKind(it);
        const mhNote = it.magic && then.mh === 0 ? ' <span class="dn">(no spell/runes)</span>' : '';
        L(`Max hit <b>${then.mh}</b> ${delta(then.mh - now.mh)}${mhNote}`);
        if (then.foe) L(`Vs ${esc(then.foe.name)}: hit <b>${Math.round(then.hc * 100)}%</b> ${delta(Math.round((then.hc - now.hc) * 100), '%')}`);
        const pct = now.dps > 0 ? (then.dps / now.dps - 1) * 100 : 0;
        L(`Damage/sec <b>${then.dps.toFixed(2)}</b> ${now.dps > 0 ? delta(Math.round(pct), '%') : ''}${then.foe ? '' : ' <span class="tt-dim">(vs no defence)</span>'}`);
        if (!sameType) L(`Switches you from ${wKind(G.ITEMS[curId])} to ${wKind(it)}.`, 'tt-dim');
        if (it.twoHanded && p.equip.shield) L(`Takes off your ${esc(G.ITEMS[p.equip.shield].name)}.`, 'warn');
      }
      if (it.slot === 'ammo' && !isWorn && it.rstr) {
        const ca = p.equip.ammo && G.ITEMS[p.equip.ammo];
        L(`Ranged strength <b>+${it.rstr}</b> ${ca ? delta(it.rstr - (ca.rstr || 0)) : ''}`);
      }
      if (isWorn) L(where === 'equip' ? 'Equipped · click to remove' : 'You are wearing one of these', 'tt-dim');
      else L(cur ? `Compared with your <b>${esc(cur.name)}</b>` : `Nothing in your ${SLOT_NAME[it.slot].toLowerCase()} slot now`, 'tt-dim');
    }
    if (it.outfit) L(G.outfitText(id));
    if (it.about) L(esc(it.about), 'tt-dim');
    if (it.gizmo) L(G.gizmoText(id));
    if (it.courier) L(G.courierText());
    if (it.food) L(`Heals <b>${it.food}</b> HP`);
    if (it.potion) L('Drink for a temporary boost');
    if (it.tool && it.toolReq) L(`Gathering tool: usable at ${it.tool === 'axe' ? 'Woodcutting' : 'Mining'} ${it.toolReq}${G.lvl(it.tool === 'axe' ? 'woodcutting' : 'mining') >= it.toolReq ? '' : ' <span class="dn">✘</span>'}`);
    if (it.box) L(`Holds up to ${it.cap} each · stored: ${esc(G.boxText(it.box) || 'nothing')}`);
    if (it.seed) { const c = G.CROPS[it.seed]; L(`Plant in a farm patch (Farming ${c.lvl})`); }
    if (G.FIRE_LOGS[id]) L(`Burn with a tinderbox (Firemaking ${G.FIRE_LOGS[id][0]})`);
    if (it.bury) L(`Bury for ${it.bury} Prayer XP`);
    if (it.req) rows.push('<div class="tt-req">' + Object.entries(it.req).map(([s, l]) => {
      const ok = G.lvl(s) >= l; return `<span class="${ok ? 'ok' : 'no'}">${ok ? '✔' : '✘'} ${G.SKILL_INFO[s].name} ${l}</span>`;
    }).join('') + '</div>');
    if (!it.slot || it.slot === 'ammo') {
      const uses = [...new Set(G.RECIPES.filter(r => r.inputs && r.inputs[id]).map(r => r.name))];
      if (uses.length) L(`Used to make: ${uses.slice(0, 4).map(esc).join(', ')}${uses.length > 4 ? ` +${uses.length - 4} more` : ''}`, 'tt-dim');
    }
    L(`Value ${fmt(it.value)} gp${it.stack && qty > 1 ? ` · stack ${fmtQty(it.value * qty)} gp` : ''}`, 'tt-val');
    return head + rows.join('');
  };
  // one floating tooltip, shown for inventory, bank, equipment and shop items
  U.initTips = () => {
    const tip = document.createElement('div'); tip.id = 'itip'; document.body.appendChild(tip);
    let curKey = null;
    const hide = () => { tip.style.display = 'none'; curKey = null; };
    document.addEventListener('mousemove', e => {
      if (document.querySelector('.drag-ghost')) return hide();
      const el = e.target.closest && e.target.closest('#inv .slot, .bankgrid .slot[data-id], .eq[data-eq], .sitem[data-id]');
      if (!el) return hide();
      const p = G.player;
      let id, qty = 1, where;
      if (el.matches('#inv .slot')) { const x = p.inv[+el.dataset.i]; if (!x) return hide(); id = x.id; qty = x.qty; where = 'inv'; }
      else if (el.matches('.eq')) { id = p.equip[el.dataset.eq]; if (!id) return hide(); qty = el.dataset.eq === 'ammo' ? p.ammoQty : 1; where = 'equip'; }
      else { id = el.dataset.id; qty = el.matches('.bankgrid .slot') ? (p.bank[id] || 0) : 1; where = 'bank'; }
      if (!G.ITEMS[id]) return hide();
      const key = id + ':' + qty + ':' + where + ':' + JSON.stringify(p.equip) + (p.lastFoe ? p.lastFoe.type : '');
      if (key !== curKey) { curKey = key; tip.innerHTML = U.itemTip(id, qty, where); tip.style.display = 'block'; }
      const w = tip.offsetWidth, h = tip.offsetHeight;
      let x = e.clientX + 16, y = e.clientY + 14;
      if (x + w > innerWidth - 4) x = e.clientX - w - 12;
      if (y + h > innerHeight - 4) y = Math.max(4, innerHeight - h - 4);
      tip.style.left = x + 'px'; tip.style.top = y + 'px';
    });
    document.addEventListener('mousedown', hide);
    document.addEventListener('mouseleave', hide);
  };
  U.useItem = i => {
    const x = G.player.inv[i], it = G.ITEMS[x.id], use = G.maps.use(x.id);
    if (use) use.fn();
    else if (it.food) G.eat(i);
    else if (it.bury) G.bury(i);
    else if (it.potion) G.drink(i);
    else if (it.slot) G.equipSlot(i);
    else if (G.FIRE_LOGS[x.id] && G.bestTool('tinderbox')) { U.manual(); G.lightFire(x.id); }
    else if (U.craftRecipesFor(x.id).length) U.openCraft(x.id);
    else G.msg(U.itemExamine(x.id, x.qty));
  };
  U.renderInv = () => {
    const slots = $('#inv').children, inv = G.player.inv;
    for (let i = 0; i < 28; i++) {
      const x = inv[i], bx = x && G.ITEMS[x.id].box, stored = bx ? G.boxStored(bx) : 0, el = slots[i], key = x ? x.id + ':' + x.qty + ':' + stored : '';
      if (el.dataset.k === key) continue;
      el.dataset.k = key;
      if (!x) { el.innerHTML = ''; el.title = ''; continue; }
      const it = G.ITEMS[x.id];
      el.innerHTML = iconImg(x.id) + (it.stack ? `<span class="q${x.qty >= 1e5 ? ' k' : ''}">${fmtQty(x.qty)}</span>` : '') + (bx ? `<span class="q">${stored}</span>` : '');
      el.title = '';
    }
    $('#inv-free').textContent = `${G.invFree()} free`;
    $('#pouch b').textContent = fmt(G.player.coins);
    $('#pouch').title = `Coin pouch: ${fmt(G.player.coins)} coins` + (U.mode === 'bank' ? ' (click to deposit)' : '');
  };

  // ------------------------------------------------------------ skills & gear
  U.renderSkills = () => {
    const p = G.player; let total = 0;
    const rows = G.SKILLS.map(s => {
      const xp = p.skills[s], L = G.levelForXp(xp); total += L;
      const cur = G.XP_TABLE[L], nxt = L < 99 ? G.XP_TABLE[L + 1] : cur, pct = L < 99 ? (xp - cur) / (nxt - cur) * 100 : 100;
      const tip = `${G.SKILL_INFO[s].name}: ${fmt(xp)} XP` + (L < 99 ? `\nNext level at ${fmt(nxt)} XP (${fmt(nxt - xp)} to go)` : '');
      return `<div class="skill" data-skill="${s}" title="${esc(tip + '\nClick for the skill guide')}"><span class="si">${G.SKILL_INFO[s].icon}</span><span class="sn">${G.SKILL_INFO[s].name}</span>` +
        `<span class="sl">${L}${s === 'hitpoints' ? `<small>/${L}</small>` : ''}</span><div class="sb"><div style="width:${pct.toFixed(1)}%"></div></div></div>`;
    }).join('');
    $('#skills').innerHTML = rows + `<div class="skill-foot"><span>Total level: <b>${total}</b></span><span>Combat level: <b>${G.combatLevel()}</b></span></div>`;
  };
  // ------------------------------------------------------------ skill guide: what each level unlocks
  // Built from the game's own data, so it always matches what's actually in the world.
  U.skillUnlocks = s => {
    const out = [], add = (lvl, icon, text, sub, cat) => out.push({ lvl: Math.max(1, lvl || 1), icon, text, sub: sub || '', cat });
    const it = id => G.ITEMS[id];
    // things you can do (recipes at stations, on fires, with tools…)
    for (const r of G.RECIPES) if (r.skill === s) {
      const icon = r.out || Object.keys(r.inputs)[0];
      const st = r.station ? ({ range: 'range or fire', furnace: 'furnace', anvil: 'anvil', workbench: 'workbench', shrine: 'shrine', altar: 'altar', tinkerbench: "tinker's bench" }[r.station] || r.station) : 'anywhere';
      add(r.lvl, { item: icon }, r.name, `${r.verb} · ${fmt(r.xp)} XP · ${Object.entries(r.inputs).map(([id, q]) => `${q}× ${it(id).name}`).join(', ')} · ${st}`, 'make');
    }
    // gear and tools that need this level
    for (const id in G.ITEMS) {
      const x = it(id);
      if (x.req && x.req[s] && !x.legacy) add(x.req[s], { item: id }, `${x.slot === 'weapon' ? 'Wield' : x.slot === 'ammo' ? 'Use' : 'Wear'} ${x.name}`, U.statLine(x) + (x.unique ? ' · boss drop' : ''), 'gear');
      if (x.tool && x.toolReq && ((x.tool === 'axe' && s === 'woodcutting') || (x.tool === 'pickaxe' && s === 'mining'))) add(x.toolReq, { item: id }, `Use ${x.name}`, 'Faster gathering', 'tool');
    }
    const T = {
      woodcutting: () => { for (const k in G.TREES) { const t = G.TREES[k]; add(t.lvl, { item: t.log }, `Chop ${t.name.toLowerCase()}s`, `${t.xp} XP per log`, 'gather'); } },
      mining: () => { for (const k in G.ROCKS) { const r = G.ROCKS[k]; add(r.lvl, { item: r.ore }, `Mine ${r.name.replace(/ rock$/i, '').toLowerCase()}`, `${r.xp} XP per ore`, 'gather'); } },
      fishing: () => {
        for (const k in G.FISH) {
          const f = G.FISH[k], spot = Object.values(G.SPOTS).find(sp => sp.fish.includes(k));
          add(f.lvl, { item: 'raw_' + k }, `Catch ${f.name.toLowerCase()}`, `${f.xp} XP · ${spot ? spot.name.replace(' fishing spot', '').toLowerCase() + ' spot, ' + G.TOOL_NAMES[spot.tool] + (spot.bait ? ' + bait' : '') : ''}`, 'gather');
        }
      },
      cooking: () => {},
      firemaking: () => { for (const k in G.FIRE_LOGS) add(G.FIRE_LOGS[k][0], { item: k }, `Light ${it(k).name.toLowerCase()}`, `${G.FIRE_LOGS[k][1]} XP`, 'make'); },
      farming: () => { for (const k in G.CROPS) { const c = G.CROPS[k]; add(c.lvl, { item: k + '_seed' }, `Grow ${c.name.toLowerCase()}${c.herb ? ' (herb)' : ''}`, `${c.plantXp} XP to plant, ${c.harvestXp} XP per harvest`, 'gather'); } },
      thieving: () => { for (const k in G.STALLS) { const d = G.STALLS[k]; add(d.lvl, { item: d.loot[0][0] }, d.pick ? `Pickpocket a ${d.who}` : `Steal from the ${d.name.toLowerCase()}`, `${d.xp} XP · ${d.loot.map(l => it(l[0]).name).join(', ')}`, 'gather'); } },
      channelling: () => { for (const k in G.GLIMMERS) { const d = G.GLIMMERS[k]; add(d.lvl, { item: d.mote }, `Channel ${d.name.toLowerCase()}s`, `${d.xp} XP a harvest · ${it(d.mote).name}`, 'gather'); } },
      excavation: () => { for (const k in G.DIGSITES) { const d = G.DIGSITES[k]; add(d.lvl, { item: 'encrusted_' + d.relics[0] }, `Dig at a ${d.name.toLowerCase()}`, `${d.xp} XP · relics: ${d.relics.map(r => it(r).name).join(', ')}`, 'gather'); } },
      tinkering: () => { for (const k of [1, 2, 3]) add(G.GIZMO_MARKS[k - 1].lvl, { item: 'gizmo_mining_' + k }, `Gizmos Mk ${'I'.repeat(k)}`, `+${Math.round(G.GIZMO_MARKS[k - 1].bonusXp * 100)}% XP in a skill (gathering gizmos also +${Math.round(G.GIZMO_MARKS[k - 1].speed * 100)}% success) while on your toolbelt`, 'perk'); },
      hunter: () => { for (const k in G.CREATURES) { const d = G.CREATURES[k]; add(d.lvl, { item: d.loot[0][0] }, `Trap at a ${d.name.toLowerCase()}`, `${d.xp} XP · ${d.loot.map(l => it(l[0]).name).join(', ')}`, 'gather'); } },
      agility: () => {
        for (const k in G.COURSES) { const d = G.COURSES[k]; add(d.lvl, { emoji: '🏃' }, `Run the ${d.name}`, `${d.xp} XP per lap`, 'gather'); }
        for (const l of [25, 50, 75, 99]) add(l, { emoji: '👟' }, `${(l / 4).toFixed(0)}% chance to cover an extra tile each step`, 'Faster walking', 'perk');
      },
      prayer: () => { for (const pr of G.PRAYERS) add(pr.lvl, { emoji: '🙏' }, `Prayer: ${pr.name}`, Object.entries(pr.fx).map(([k, v]) => k === 'regen' ? 'doubles HP regeneration' : k === 'ward' ? 'cuts damage taken by 60%' : `+${Math.round((v - 1) * 100)}% ${{ att: 'Attack', str: 'Strength', def: 'Defence', rng: 'Ranged', mag: 'Magic' }[k]}`).join(', ') + ` · drain ${pr.drain}`, 'perk'); },
      magic: () => { for (const sp of G.SPELLS) add(sp.lvl, { emoji: sp.type === 'combat' ? '✨' : sp.type === 'teleport' ? '🌀' : '🪙' }, `Cast ${sp.name}`, sp.type === 'combat' ? `Max hit ${sp.max} · ${sp.xp} XP` : `${sp.xp} XP`, 'perk'); },
      sailing: () => {
        const seen = new Set();
        for (const r of G.ROUTES) { const a = G.DOCKS[r.a], b = G.DOCKS[r.b], key = r.req + a.name + b.name; if (seen.has(key)) continue; seen.add(key); add(r.req, { emoji: '⛵' }, `Sail ${a.name.replace(/ (docks|landing)$/, '')} ↔ ${b.name.replace(/ (docks|landing)$/, '')}`, `Fare ${r.fare} gp · ${r.xp} XP`, 'travel'); }
        for (const l of [35, 70]) add(l, { emoji: '💨' }, 'Your boat sails faster', `${2 + Math.floor(l / 35)} tiles per tick`, 'perk');
      },
      hitpoints: () => { add(10, { emoji: '❤️' }, 'Every level adds 1 maximum HP', 'Trained by dealing damage in combat', 'perk'); },
      strength: () => {
        // melee max hit at each level with your current weapon and armour (Aggressive style, no boosts)
        const b = G.bonuses(), wep = G.player.equip.weapon ? G.ITEMS[G.player.equip.weapon].name : 'no weapon';
        let last = 0;
        for (let l = 1; l <= 99; l++) {
          const mh = Math.max(1, Math.floor(0.5 + (l + 3 + 8) * (b.str + 64) / 640));
          if (mh > last) { add(l, { emoji: '💪' }, `Melee max hit ${mh}`, `With your current gear (${wep}, Str +${b.str}) on Aggressive`, 'perk'); last = mh; }
        }
      },
      slayer: () => {
        add(1, { emoji: '💀' }, 'Get slayer tasks from a slayer master', 'Found in Idlemoor, Sunhaven and Frosthaven. Choose a short, normal or long task. Which monsters you are offered depends on your combat level, not your Slayer level', 'perk');
        add(50, { emoji: '🏝️' }, 'Island slayer tasks', 'Warden Kestrel in Heartwood, on Thalvaren, gives tasks on the island\'s monsters for double Slayer XP (also needs combat level 60)', 'perk');
        add(1, { emoji: '🎯' }, 'Earn Slayer XP for every assigned kill', 'Plus a bonus when the task is complete: 5× the monster\'s HP for a normal task, half that for a short one and double for a long one', 'perk');
        add(1, { emoji: '🏅' }, 'Earn slayer points for finished tasks', 'Masters in harder lands pay more, and every tenth task in a row pays a bonus. Spend them on the Rewards tab of any slayer master', 'perk');
      },
    };
    if (T[s]) T[s]();
    // drop duplicates, then sort by level
    const seen = new Set();
    return out.filter(e => { const k = e.lvl + '|' + e.text; if (seen.has(k)) return false; seen.add(k); return true; })
      .sort((a, b) => a.lvl - b.lvl || a.text.localeCompare(b.text));
  };
  U.statLine = x => {
    const b = [['acc', 'Acc'], ['str', 'Str'], ['def', 'Def'], ['racc', 'Rng acc'], ['rstr', 'Rng str'], ['macc', 'Mag acc'], ['mdmg', 'Mag dmg']]
      .filter(([k]) => x[k]).map(([k, n]) => `${n} +${x[k]}${k === 'mdmg' ? '%' : ''}`);
    if (x.slot === 'weapon' && x.speed) b.push(`${(x.speed * G.TICK_MS / 1000).toFixed(1)}s`);
    if (x.twoHanded) b.push('two-handed');
    return b.join(', ');
  };
  U.openSkillGuide = s => {
    U.mode = 'skillguide';
    const p = G.player, info = G.SKILL_INFO[s], L = G.lvl(s), xp = p.skills[s];
    U.openModal(`${info.icon} ${info.name} — skill guide`, null);
    const list = U.skillUnlocks(s);
    const nextLvl = (list.find(e => e.lvl > L) || {}).lvl;
    const cur = G.XP_TABLE[L], nxt = L < 99 ? G.XP_TABLE[L + 1] : cur, pct = L < 99 ? (xp - cur) / (nxt - cur) * 100 : 100;
    const cats = [...new Set(list.map(e => e.cat))];
    const CAT = { make: 'Make', gear: 'Gear', tool: 'Tools', gather: 'Gather', perk: 'Perks', travel: 'Routes' };
    $('#modal-body').innerHTML = `<div class="sg-head"><div><b>Level ${L}</b> · ${fmt(xp)} XP${L < 99 ? ` · ${fmt(nxt - xp)} XP to level ${L + 1}` : ' · max level'}</div>
        <div class="sg-bar"><div style="width:${pct.toFixed(1)}%"></div></div>
        <div class="sg-sum">${list.filter(e => e.lvl <= L).length} of ${list.length} unlocked${nextLvl ? ` · next unlock at level <b>${nextLvl}</b>` : ''}</div>
        ${L < 99 ? `<button class="sg-goal" data-goalskill="${s}">🎯 Set a level goal</button>` : ''}
        ${cats.length > 1 ? `<div class="sg-tabs"><button data-cat="" class="on">All</button>${cats.map(c => `<button data-cat="${c}">${CAT[c] || c}</button>`).join('')}</div>` : ''}</div>
      <div class="sg-list">${list.length ? list.map(e => `<div class="sg-row ${e.lvl <= L ? 'got' : ''} ${e.lvl === nextLvl ? 'next' : ''}" data-c="${e.cat}">
          <span class="sg-lv">${e.lvl}</span><span class="sg-ic">${e.icon.item ? iconImg(e.icon.item) : e.icon.emoji}</span>
          <div class="sg-tx"><b>${esc(e.text)}</b>${e.sub ? `<small>${esc(e.sub)}</small>` : ''}</div><span class="sg-st">${e.lvl <= L ? '✔' : '🔒'}</span></div>`).join('') : '<div class="hint">No unlocks listed for this skill.</div>'}</div>`;
    const body = $('#modal-body');
    body.onclick = e => {
      const b = e.target.closest('[data-cat]'); if (!b) return;
      body.querySelectorAll('.sg-tabs button').forEach(x => x.classList.toggle('on', x === b));
      body.querySelectorAll('.sg-row').forEach(r => { r.style.display = !b.dataset.cat || r.dataset.c === b.dataset.cat ? '' : 'none'; });
    };
    body.oninput = null;
    const nx = body.querySelector('.sg-row.next');
    if (nx) nx.scrollIntoView({ block: 'center' });
  };
  U.renderGear = () => {
    const p = G.player, b = G.bonuses();
    const slot = (k, label) => {
      const id = p.equip[k];
      return `<div class="eq ${k}" data-eq="${k}" title="${id ? '' : label}">${id ? iconImg(id) : `<span>${label}</span>`}${k === 'ammo' && id ? `<span class="aq">${fmtQty(p.ammoQty)}</span>` : ''}</div>`;
    };
    const styles = b.type === 'ranged' ? [['accurate', 'Accurate', 'Ranged XP'], ['aggressive', 'Rapid', 'Ranged XP, faster'], ['defensive', 'Longrange', 'Ranged + Defence XP']]
      : b.type === 'magic' ? [['accurate', 'Autocast', 'Magic XP']]
      : [['accurate', 'Accurate', 'Attack XP'], ['aggressive', 'Aggressive', 'Strength XP'], ['defensive', 'Defensive', 'Defence XP']];
    const sp = b.type === 'magic' ? G.currentSpell() : null;
    $('#gear').innerHTML = `
      <div id="foe"></div>
      <div class="eqgrid">
        ${slot('cape', 'Cape')}${slot('head', 'Head')}${slot('neck', 'Neck')}
        ${slot('weapon', 'Weapon')}${slot('body', 'Body')}${slot('shield', 'Shield')}
        ${slot('hands', 'Hands')}${slot('legs', 'Legs')}${slot('ring', 'Ring')}
        ${slot('ammo', 'Ammo')}${slot('feet', 'Feet')}<div></div>
      </div>
      <div class="bon">${b.type === 'ranged' ? `<div>Rng acc <b>+${b.racc}</b></div><div>Rng str <b>+${b.rstr}</b></div>`
        : b.type === 'magic' ? `<div>Mag acc <b>+${b.macc}</b></div><div>Mag dmg <b>+${b.mdmg}%</b></div><div>Spell <b>${sp ? esc(sp.name) : 'none!'}</b></div>`
        : `<div>Accuracy <b>+${b.acc}</b></div><div>Strength <b>+${b.str}</b></div>`}<div>Defence <b>+${b.def}</b></div>
        <div>Max hit <b>${G.maxHit()}</b></div><div>Attack speed <b>${(b.speed * G.TICK_MS / 1000).toFixed(1)}s</b></div><div>Combat lvl <b>${G.combatLevel()}</b></div></div>
      <div class="sect">Combat style</div>
      <div class="styles">${styles.map(([k, n, x]) => `<button data-style="${k}" class="${p.style === k || styles.length === 1 ? 'on' : ''}">${n}<small>${x}</small></button>`).join('')}</div>
      <label class="chk"><input type="checkbox" id="retaliate" ${p.retaliate ? 'checked' : ''}> Auto-retaliate</label>
      ${U.loadoutPanel()}
      <div class="sect">Toolbelt <small>(${p.toolbelt.length})</small></div>
      ${p.toolbelt.length ? `<div class="belt">${p.toolbelt.slice().sort((a, b) => (G.ITEMS[a].tool > G.ITEMS[b].tool ? 1 : -1) || (G.ITEMS[a].toolTier || 1) - (G.ITEMS[b].toolTier || 1)).map(id => `<div class="bslot" data-belt="${id}" title="${esc(G.ITEMS[id].name)} (click to take out)">${iconImg(id)}</div>`).join('')}</div>` : ''}
      <button id="belt-all" class="belt-btn">🧰 Add all tools from inventory</button>
      <div class="hint">Tools on your toolbelt work as if you were carrying them but use no inventory space, and stay with you when you bank or die. Right-click (or hold) a tool in your inventory to add it, or click one here to take it back out.</div>
      ${Object.keys(p.boosts).length ? `<div class="sect">Potion boosts</div><div class="bon">${Object.entries(p.boosts).map(([k, v]) => `<div>${G.SKILL_INFO[k].icon} ${G.SKILL_INFO[k].name} <b>+${v}</b></div>`).join('')}</div>` : ''}
      ${U.slayerPanel()}`;
    U.renderFoe();   // fill the enemy box straight away, so redrawing the tab never makes it blink
  };
  // most recent enemy you attacked: its stats, and how you match up (shown while the fight is recent)
  U.renderFoe = () => {
    const el = $('#foe'); if (!el) return;
    const p = G.player, f = p.lastFoe;
    let html = '';
    if (f) {
      const m = f.m, d = m.d, b = G.bonuses(), sec = t => (t * G.TICK_MS / 1000).toFixed(1);
      const you = G.hitChanceVs(d), them = G.monHitChance(d);
      const sp = b.type === 'magic' ? G.currentSpell() : null, myMax = b.type === 'magic' ? (sp ? sp.max : 0) : G.maxHit();
      const theirMax = p.prayers.includes('warding') ? Math.floor(d.maxHit * 0.4) : d.maxHit;
      const myDps = you * myMax / 2 / (b.speed * G.TICK_MS / 1000), theirDps = them * theirMax / 2 / (d.speed * G.TICK_MS / 1000);
      const hpNow = m.dead ? 0 : m.hp, fullTtk = myDps > 0 ? d.hp / myDps : Infinity;
      const pct = c => Math.round(c * 100) + '%';
      html = `<div class="foe">
        <div class="foe-top"><b>${esc(d.name)}</b> <span class="lv">(level ${d.lvl})</span>${m.dead ? ' <span class="dead">defeated</span>' : ''}${d.aggressive ? ' <span class="aggr" title="Aggressive">⚠</span>' : ''}</div>
        <div class="foe-hp"><div style="width:${(hpNow / d.hp * 100).toFixed(1)}%"></div><span>${hpNow} / ${d.hp}</span></div>
        <div class="bon"><div>Attack <b>${d.att}</b></div><div>Defence <b>${d.def}</b></div><div>Max hit <b>${d.maxHit}</b></div><div>Att speed <b>${sec(d.speed)}s</b></div></div>
        <div class="sect">You vs ${esc(d.name.toLowerCase())} <small>(totals for this monster)</small></div>
        <div class="bon"><div>Hit chance <b>${pct(you)}</b></div><div>Actual <b>${f.swings ? pct(f.hits / f.swings) : '–'}</b> <small>(${f.hits}/${f.swings})</small></div>
          <div>Max hit <b>${myMax}</b></div><div>DPS <b>${myDps.toFixed(2)}</b></div>
          <div>Damage dealt <b>${fmt(f.dealt)}</b></div><div>Time to kill <b>${isFinite(fullTtk) ? '~' + fullTtk.toFixed(0) + 's' : '∞'}</b></div>
          <div>Kills <b>${fmt(f.kills)}</b></div><div>Avg per kill <b>${f.kills ? '~' + ((f.t - f.start) * G.TICK_MS / 1000 / f.kills).toFixed(1) + 's' : '–'}</b></div></div>
        <div class="sect">It vs you</div>
        <div class="bon"><div>Hit chance <b>${pct(them)}</b></div><div>Actual <b>${f.theirSwings ? pct(f.theirHits / f.theirSwings) : '–'}</b> <small>(${f.theirHits}/${f.theirSwings})</small></div>
          <div>Max hit <b>${theirMax}</b></div><div>DPS <b>${theirDps.toFixed(2)}</b></div>
          <div>Damage taken <b>${fmt(f.taken)}</b></div><div>You survive <b>${theirDps > 0 ? '~' + (p.hp / theirDps).toFixed(0) + 's' : '∞'}</b></div></div>
      </div>`;
    }
    if (el._html !== html) { el._html = html; el.innerHTML = html; }
  };

  // ------------------------------------------------------------ xp tracker (top-left of the game view)
  const TRACK_IDLE = 2000;   // ticks (10 min of game time) without XP before a skill drops off the tracker
  U.track = {};
  G.onXp = (s, amt) => {
    const t = U.track[s] || (U.track[s] = { start: G.player.skills[s] - amt, startTick: G.tickCount, gained: 0 });
    t.gained += amt; t.last = G.tickCount;
  };
  U.renderTracker = () => {
    const el = $('#xptrack'); if (!el) return;
    const p = G.player, rows = Object.entries(U.track).filter(([, t]) => G.tickCount - t.last < TRACK_IDLE).sort((a, b) => b[1].last - a[1].last).slice(0, 6);
    let html = '';
    if (rows.length && !U.trackHidden) {
      html = `<div class="xt-head"><span>XP tracker</span><button data-xt="reset" title="Reset rates">↺</button><button data-xt="hide" title="Hide">–</button></div>` + rows.map(([s, t]) => {
        const xp = p.skills[s], L = G.lvl(s), next = L < 99 ? G.XP_TABLE[L + 1] : null, cur = G.XP_TABLE[L];
        const hrs = Math.max(1, G.tickCount - t.startTick) * G.TICK_MS / 3.6e6, rate = t.gained / hrs;
        const tnl = next ? next - xp : 0, prog = next ? (xp - cur) / (next - cur) * 100 : 100;
        const eta = next && rate > 0 ? fmtTime(tnl / rate * 3.6e6 / G.TICK_MS) : '';
        return `<div class="xt-row"><div class="xt-top"><span>${G.SKILL_INFO[s].icon} ${G.SKILL_INFO[s].name} <b>${L}</b></span><span class="xt-rate">${fmt(Math.round(rate))} xp/hr</span></div>
          <div class="xt-bar"><div style="width:${prog.toFixed(1)}%"></div></div>
          <div class="xt-sub"><span>XP <b>${fmt(xp)}</b> (+${fmt(t.gained)})</span><span>${next ? `To ${L + 1}: <b>${fmt(tnl)}</b>${eta ? ' · ' + eta : ''}` : 'Max level'}</span></div></div>`;
      }).join('');
    } else if (rows.length) html = `<div class="xt-head mini"><button data-xt="show">📈 XP tracker</button></div>`;
    if (el._html !== html) { el._html = html; el.innerHTML = html; }
    const tot = $('#xptotal');
    if (tot) { const v = `XP <b>${fmt(G.SKILLS.reduce((a, s) => a + p.skills[s], 0))}</b>`; if (tot._v !== v) { tot._v = v; tot.innerHTML = v; } }
  };

  const prDesc = pr => Object.entries(pr.fx).map(([k, v]) => k === 'regen' ? 'Doubles HP regeneration' : k === 'ward' ? 'Reduces damage taken by 60%'
    : `+${Math.round((v - 1) * 100)}% ${{ att: 'Attack', str: 'Strength', def: 'Defence', rng: 'Ranged', mag: 'Magic' }[k]}`).join(', ') + ` · drain ${pr.drain}`;
  U.renderPrayer = () => {
    const p = G.player, L = G.lvl('prayer');
    $('#pray-pts').textContent = `${Math.ceil(p.prayer)} / ${L}`;
    $('#prayer').innerHTML = `<div class="ppbar"><div style="width:${(p.prayer / L * 100).toFixed(1)}%"></div></div>
      <div class="prayers">${G.PRAYERS.map(pr => `<button data-pr="${pr.id}" class="${p.prayers.includes(pr.id) ? 'on' : ''} ${L < pr.lvl ? 'locked' : ''}" title="${esc(prDesc(pr))}">${esc(pr.name)}<small>Lvl ${pr.lvl}${L < pr.lvl ? ' 🔒' : ''}</small></button>`).join('')}</div>
      <div class="hint">Prayers drain points while active. Recharge at any town shrine. Bury bones (click them) to train Prayer.</div>`;
  };
  U.renderMagic = () => {
    const p = G.player, L = G.lvl('magic'), cur = G.bonuses().type === 'magic' ? G.currentSpell() : null;
    const runeCost = r => Object.entries(r).map(([id, q]) => `${q} ${G.ITEMS[id].name.replace(' rune', '')}`).join(', ');
    const btn = sp => `<button data-sp="${sp.id}" class="${p.spell === sp.id ? 'on' : ''} ${L < sp.lvl ? 'locked' : ''}" title="${esc(runeCost(sp.runes))}">
      <span class="sw" style="background:${sp.c || '#ffe08a'}"></span>${esc(sp.name)}<small>Lvl ${sp.lvl}${sp.max ? ` · max ${sp.max}` : ''}${G.hasRunes(sp.runes) ? '' : ' · no runes'}</small></button>`;
    $('#magic').innerHTML = `<div class="runes">${Object.keys(G.RUNES).map(k => k + '_rune').map(id => `<span title="${esc(G.ITEMS[id].name)}">${iconImg(id)}${fmtQty(G.invCount(id))}</span>`).join('')}</div>
      <div class="sect">Combat spells ${G.bonuses().type === 'magic' ? `<small>(casting: ${cur ? esc(cur.name) : 'none'})</small>` : '<small>(wield a staff)</small>'}</div>
      <div class="spells"><button data-sp="auto" class="${p.spell === 'auto' ? 'on' : ''}">✨ Best available<small>auto-pick strongest</small></button>${G.SPELLS.filter(s => s.type === 'combat').map(btn).join('')}</div>
      <div class="sect">Teleports</div><button id="lode-btn" class="lode-btn">🔷 Lodestone network <small>${G.TOWNS.filter(t => G.lodeActive(t.name)).length}/${G.TOWNS.length} attuned · free · L</small></button><div class="spells">${G.SPELLS.filter(s => s.type === 'teleport').map(btn).join('')}</div>
      <div class="sect">Utility</div><div class="spells">${G.SPELLS.filter(s => s.type === 'transmute').map(btn).join('')}</div>`;
  };

  // ------------------------------------------------------------ modals
  U.openModal = (title, obj) => {
    U.modalObj = obj;
    $('#modal-title').textContent = title;
    $('#modal').classList.remove('hidden');
  };
  U.closeModal = () => { $('#modal').classList.add('hidden'); U.mode = null; U.modalObj = null; $('#modal-body').innerHTML = ''; };

  // ------------------------------------------------------------ quests: dialogue with a quest giver, the journal, and the completion scroll
  const rewardText = q => {
    const r = q.reward, b = [];
    for (const s in r.xp || {}) b.push(`${fmt(r.xp[s])} ${G.SKILL_INFO[s].name} XP`);
    if (r.coins) b.push(`${fmt(r.coins)} coins`);
    for (const [id, n] of Object.entries(r.items || {})) b.push(`${n > 1 ? n + '× ' : ''}<span class="q-item">${esc(G.ITEMS[id].name)}</span>`);
    b.push(`${q.qp} quest point${q.qp > 1 ? 's' : ''}`);
    return b.join(' · ');
  };
  const reqHtml = q => { const r = G.questReqs(q); return r.length ? `<div class="q-req">${r.map(x => `<span class="${x.ok ? 'ok' : 'no'}">${x.ok ? '✔' : '✘'} ${esc(x.text)}</span>`).join('')}</div>` : ''; };
  const stepProgress = (q, step) => {
    const st = G.player.quests[q.id];
    if (step.type === 'kill') return ` <b>${st.n}/${step.n}</b>`;
    if (step.type === 'give') return ' ' + Object.entries(step.items).map(([id, n]) => { const h = Math.min(n, G.invCount(id)); return `<b class="${h >= n ? 'ok' : ''}">${h}/${n}</b>`; }).join(' ');
    return '';
  };
  const whoWhere = gid => `${G.QUEST_GIVERS[gid].name} in ${G.QUEST_GIVERS[gid].town}`;
  U.openQuestGiver = o => { U.mode = 'quest'; U.questGiver = o.giver; U._qgHtml = null; U.openModal(G.QUEST_GIVERS[o.giver].name, o); U.renderQuestGiver(); };
  U.renderQuestGiver = () => {
    const gid = U.questGiver, g = G.QUEST_GIVERS[gid], list = G.questsAt(gid);
    const card = q => {
      const s = G.questState(q.id), step = G.questStep(q), mine = q.giver === gid;
      const head = `<div class="q-head"><b>${esc(q.name)}</b><span class="q-diff">${q.diff} · ${q.qp} QP</span></div>`;
      if (!mine) return `<div class="q-card">${head}<p>${esc(step.text)}</p><button data-qa="talk" data-q="${q.id}">Talk about ${esc(q.name)}</button></div>`;
      if (s === 'done') return `<div class="q-card done">${head}<p class="q-dim">Thank you again for your help. ✔</p></div>`;
      if (s === 'new') return `<div class="q-card">${head}<p>“${esc(q.desc)}”</p>${reqHtml(q)}<p class="q-rew">Reward: ${rewardText(q)}</p>
        <button data-qa="start" data-q="${q.id}" ${G.canStartQuest(q) ? '' : 'disabled'}>${G.canStartQuest(q) ? 'Accept quest' : 'Requirements not met'}</button></div>`;
      if (!step) return `<div class="q-card">${head}<p>“You did it! Here, take this.”</p><p class="q-rew">Reward: ${rewardText(q)}</p><button data-qa="finish" data-q="${q.id}">Claim reward</button></div>`;
      const here = (step.npc || q.giver) === gid;
      let act = '';
      if (step.type === 'give' && here) act = `<button data-qa="give" data-q="${q.id}" ${Object.entries(step.items).every(([id, n]) => G.invCount(id) >= n) ? '' : 'disabled'}>Hand over</button>`;
      else if (step.type === 'talk' && here) act = `<button data-qa="talk" data-q="${q.id}">Continue</button>`;
      else if (step.npc && step.npc !== gid) act = `<p class="q-dim">Go and see ${esc(whoWhere(step.npc))}.</p>`;
      return `<div class="q-card">${head}<p>${esc(step.text)}${stepProgress(q, step)}</p>${act}</div>`;
    };
    const body = $('#modal-body');
    const html = `<div class="q-greet">“Well met, traveller. I'm ${esc(g.name)}.”</div>` + (list.length ? list.map(card).join('') : '<p class="q-dim">They have nothing for you right now.</p>');
    if (U._qgHtml === html && body.firstChild) return;   // only redraw when something changed, so clicks aren't lost
    U._qgHtml = html; body.innerHTML = html;
    body.onclick = e => {
      const b = e.target.closest('button[data-qa]'); if (!b) return;
      const id = b.dataset.q, a = b.dataset.qa;
      if (a === 'start') G.startQuest(id); else if (a === 'give') G.giveQuestItems(id); else if (a === 'talk') G.talkQuest(id); else if (a === 'finish') { G.finishQuest(id); return; }
      if (U.mode === 'quest') U.renderQuestGiver();
    };
  };
  U.questComplete = q => {
    U.mode = 'questdone'; U.openModal('Quest complete!', null);
    $('#modal-body').innerHTML = `<div class="q-done"><div class="q-done-name">${esc(q.name)}</div><div class="q-done-sub">Quest points: ${G.questPoints()} / ${G.QP_TOTAL}</div>
      <div class="q-done-rew">${rewardText(q).split(' · ').map(x => `<div>${x}</div>`).join('')}</div></div>`;
    $('#modal-body').onclick = null;
  };
  U.qOpen = U.qOpen || {};
  U.renderQuests = () => {
    const p = G.player;
    $('#qp-total').textContent = `${G.questPoints()} / ${G.QP_TOTAL} QP`;
    const order = { active: 0, new: 1, done: 2 };
    const list = G.QUESTS.slice().sort((a, b) => order[G.questState(a.id)] - order[G.questState(b.id)]);
    const html = `<button class="qj-bot qj-all" data-botq="all">🤖 Let the bot do every quest it can</button>` + list.map(q => {
      const s = G.questState(q.id), step = G.questStep(q), open = U.qOpen[q.id];
      const cls = s === 'done' ? 'done' : s === 'active' ? 'active' : G.canStartQuest(q) ? 'avail' : 'locked';
      let det = '';
      if (open) {
        det = `<div class="qj-det"><div class="q-dim">${q.diff} · ${q.qp} QP · ${esc(whoWhere(q.giver))}</div>`;
        if (s === 'new') det += `<p>${esc(q.desc)}</p>${reqHtml(q)}`;
        else {
          const at = p.quests[q.id].s;
          det += '<ol class="qj-steps">' + q.steps.map((st, i) => `<li class="${s === 'done' || i < at ? 'did' : i === at ? 'now' : 'later'}">${i <= at || s === 'done' ? esc(st.text) + (i === at && s === 'active' ? stepProgress(q, st) : '') : '???'}</li>`).join('') + '</ol>';
          if (s === 'active' && !step) det += `<p class="ok">Return to ${esc(whoWhere(q.giver))} for your reward.</p>`;
        }
        det += `<p class="q-rew">Reward: ${rewardText(q)}</p>`;
        if (s === 'active' || (s === 'new' && G.canStartQuest(q))) {
          const tr = G.trackedQuest && G.trackedQuest() === q;
          det += `<button class="qj-bot qj-track ${tr ? 'on' : ''}" data-trackq="${tr ? '' : q.id}">${tr ? '📌 Tracking this quest (click to stop)' : '📌 Set as current quest'}</button>`;
          det += `<button class="qj-bot" data-botq="${q.id}">🤖 Let the bot do this quest</button>`;
        }
        if (s !== 'done') det += `<button class="qj-bot" data-goalquest="${q.id}">🎯 Set as goal (works out what you need)</button>`;
        det += '</div>';
      }
      return `<div class="qj ${cls}" data-q="${q.id}"><div class="qj-name">${esc(q.name)}</div>${det}</div>`;
    }).join('') + `<div class="q-dim qj-foot">Yellow ! above someone's head means a quest you can start; green ? means they're waiting for you.</div>`;
    if (U._qjHtml !== html) { U._qjHtml = html; $('#quests').innerHTML = html; }
  };
  document.addEventListener('click', e => {
    const tb = e.target.closest && e.target.closest('#quests [data-trackq]');
    if (tb) { e.stopPropagation(); G.trackQuest(tb.dataset.trackq); U.renderQuests(); return; }
    const b = e.target.closest && e.target.closest('#quests [data-botq]'); if (!b) return;
    e.stopPropagation();
    if (G.bot.start({ kind: 'quest', quest: b.dataset.botq, amount: 0, untilLvl: 0 })) U.showTab('inv');
    if (U.refreshAuto) U.refreshAuto();
  }, true);
  document.addEventListener('click', e => { const el = e.target.closest && e.target.closest('#quests .qj'); if (!el) return; U.qOpen[el.dataset.q] = !U.qOpen[el.dataset.q]; U.renderQuests(); });

  U.openBank = obj => { U.mode = 'bank'; U.openModal('Bank of Idlemoor', obj); $('#modal-body').innerHTML = ''; U.bankView.q = ''; U.renderBank(); };
  U.depositCoins = n => {
    const p = G.player, amt = Math.min(n, p.coins); if (amt <= 0) return;
    p.coins -= amt; p.bank.coins = (p.bank.coins || 0) + amt; G.dirty.inv = G.dirty.bank = true;
  };
  // ---- bank: category tabs, sorting and search
  const BANK_CATS = [
    ['weapons', '⚔️', 'Weapons & ammo'], ['armour', '🛡️', 'Armour'], ['jewellery', '💍', 'Jewellery & gems'], ['tools', '🪓', 'Tools'],
    ['food', '🍖', 'Food & fish'], ['herbs', '🌿', 'Herbs, potions & seeds'], ['ores', '⛏️', 'Ores & bars'], ['wood', '🪵', 'Wood & construction'],
    ['crafting', '🧵', 'Hides & crafting'], ['runes', '🌀', 'Runes & magic'], ['quest', '📜', 'Quest items'], ['other', '📦', 'Other'],
  ];
  const CAT_ORDER = Object.fromEntries(BANK_CATS.map(([k], i) => [k, i]));
  const SHAPE_CAT = {
    ore: 'ores', bar: 'ores', tips: 'ores', nails: 'ores',
    log: 'wood', plank: 'wood', shaft: 'wood', chair: 'wood', table: 'wood', shelf: 'wood', bed: 'wood', rug: 'wood', plant: 'wood', candle: 'wood', chest: 'wood', clock: 'wood',
    hide: 'crafting', cloth: 'crafting', feather: 'crafting',
    herb: 'herbs', potion: 'herbs', seed: 'herbs', vial: 'herbs',
    rune: 'runes', shard: 'runes', gem: 'jewellery',
    fish: 'food', lobster: 'food', meat: 'food', crop: 'food', bread: 'food',
    chisel: 'tools', needle: 'tools', knife: 'tools', hammer: 'tools', trap: 'tools', tinderbox: 'tools', net: 'tools', rod: 'tools', harpoon: 'tools', cage: 'tools', bait: 'tools',
  };
  G.itemCategory = id => {
    const it = G.ITEMS[id]; if (!it) return 'other';
    if (it.slot === 'weapon' || it.slot === 'ammo') return 'weapons';
    if (it.slot === 'neck' || it.slot === 'ring') return 'jewellery';
    if (it.slot) return 'armour';
    if (it.tool || it.box) return 'tools';
    if (it.questItem) return 'quest';
    if (it.food || it.potion || it.seed) return it.food ? 'food' : 'herbs';
    return SHAPE_CAT[it.icon && it.icon.shape] || 'other';
  };
  const BV_KEY = 'idlemoor_bankview';
  U.bankView = (() => { try { return Object.assign({ tab: 'all', sort: 'cat', q: '' }, JSON.parse(localStorage.getItem(BV_KEY) || '{}'), { q: '' }); } catch (e) { return { tab: 'all', sort: 'cat', q: '' }; } })();
  const saveBV = () => { try { localStorage.setItem(BV_KEY, JSON.stringify({ tab: U.bankView.tab, sort: U.bankView.sort })); } catch (e) { /* private mode */ } };
  const SORTS = { cat: 'Category', name: 'Name', qty: 'Quantity', value: 'Total value', order: 'Order deposited' };

  U.renderBank = () => {
    const bank = G.player.bank, body = $('#modal-body');
    if (!body.querySelector('.bankgrid')) {   // build the frame once per opening, so the search box keeps focus
      body.innerHTML = `<div class="loadstrip"></div><div class="bankbar"><span>Withdraw / deposit:</span>${[1, 5, 10, 'All'].map(q => `<button data-q="${q}">${q}</button>`).join('')}
          <span class="bk-as">as <button data-note="0" title="Withdraw the items themselves">Item</button><button data-note="1" title="Withdraw as a banknote: any amount stacks in one inventory slot. Deposit it to get the items back.">📄 Note</button></span><span class="sp"></span>
          <button id="dep-coins">Deposit coins</button><button id="dep-inv">Deposit inventory</button><button id="dep-gear">Deposit worn items</button></div>
        <div class="banktabs"></div>
        <div class="bankctl"><label>Sort <select id="bank-sort">${Object.entries(SORTS).map(([k, n]) => `<option value="${k}">${n}</option>`).join('')}</select></label>
          <input id="bank-search" type="search" placeholder="🔍 Search the bank…" autocomplete="off"><span class="sp"></span><span id="bank-count" class="q-dim"></span></div>
        <div class="bankgrid"></div>
        <div class="bankequip"><span>Equip best gear for</span>${G.EQUIP_FOR.map(([k, n]) => `<button data-eqbest="${k}">${n}</button>`).join('')}</div>
        <div class="hint">Click an item to withdraw. With 📄 Note on, items come out as banknotes that stack in one slot. Click items in your inventory to deposit. Right-click (or hold) for more options. Coins you withdraw go straight into your coin pouch.</div>`;
      body.querySelectorAll('[data-q]').forEach(b => b.onclick = () => { U.bankQty = b.dataset.q === 'All' ? Infinity : +b.dataset.q; U.renderBank(); });
      body.querySelectorAll('[data-note]').forEach(b => b.onclick = () => { U.bankNote = b.dataset.note === '1'; U.renderBank(); });
      body.querySelector('.bankequip').onclick = e => { const b = e.target.closest('[data-eqbest]'); if (!b) return; G.msg(G.equipBest(b.dataset.eqbest).msg); U.renderBank(); };
      $('#dep-inv').onclick = () => G.depositAll();
      $('#dep-coins').onclick = () => U.depositCoins(Infinity);
      $('#dep-gear').onclick = () => G.depositWorn();
      const sort = $('#bank-sort'); sort.value = U.bankView.sort;
      sort.onchange = () => { U.bankView.sort = sort.value; saveBV(); U.renderBank(); };
      const search = $('#bank-search'); search.value = U.bankView.q;
      search.oninput = () => { U.bankView.q = search.value; U.renderBank(); };
      search.onkeydown = e => e.stopPropagation();   // typing here shouldn't trigger game hotkeys
      body.querySelector('.banktabs').onclick = e => { const t = e.target.closest('[data-tab]'); if (!t) return; U.bankView.tab = t.dataset.tab; saveBV(); U.renderBank(); };
      const grid = body.querySelector('.bankgrid');
      grid.onclick = e => {
        const s = e.target.closest('[data-id]'); if (!s) return;
        if (U.bankNote && !G.noteOf(s.dataset.id) && !G.ITEMS[s.dataset.id].stack) G.msg(`${G.ITEMS[s.dataset.id].name} can't be noted.`);
        G.withdraw(s.dataset.id, U.bankQty, U.bankNote);
      };
      grid.oncontextmenu = e => {
        e.preventDefault(); const s = e.target.closest('[data-id]'); if (!s) return;
        const id = s.dataset.id, nm = `<span class="itm">${esc(G.ITEMS[id].name)}</span>`, b = G.player.bank;
        const notes = G.noteOf(id) ? [10, Infinity].map(q => ({ html: `Withdraw-${q === Infinity ? 'All' : q} as note ${nm}`, manual: false, fn: () => G.withdraw(id, q, true) })) : [];
        U.showMenu(e.clientX, e.clientY, [1, 5, 10, Infinity].map(q => ({ html: `Withdraw-${q === Infinity ? 'All' : q} ${nm}`, manual: false, fn: () => G.withdraw(id, q) })).concat(notes)
          .concat([{ html: `Examine ${nm}`, manual: false, fn: () => G.msg(U.itemExamine(id, b[id] || 0)) }, { html: `📖 Wiki: ${nm}`, manual: false, fn: () => G.wiki.open(id) }]));
      };
    }
    body.querySelectorAll('[data-q]').forEach(b => b.classList.toggle('on', String(U.bankQty === Infinity ? 'All' : U.bankQty) === b.dataset.q));
    body.querySelectorAll('[data-note]').forEach(b => b.classList.toggle('on', (b.dataset.note === '1') === !!U.bankNote));

    const all = Object.keys(bank).filter(id => bank[id] > 0 && G.ITEMS[id]);
    const counts = {}; for (const id of all) { const c = G.itemCategory(id); counts[c] = (counts[c] || 0) + 1; }
    const v = U.bankView;
    if (v.tab !== 'all' && !counts[v.tab]) v.tab = 'all';
    const tabs = `<button data-tab="all" class="${v.tab === 'all' ? 'on' : ''}" title="Everything in the bank">🏦 All <small>${all.length}</small></button>` +
      BANK_CATS.filter(([k]) => counts[k]).map(([k, ic, nm]) => `<button data-tab="${k}" class="${v.tab === k ? 'on' : ''}" title="${nm}">${ic} <small>${counts[k]}</small></button>`).join('');
    const tabEl = body.querySelector('.banktabs');
    if (tabEl._html !== tabs) { tabEl._html = tabs; tabEl.innerHTML = tabs; }

    const q = v.q.trim().toLowerCase();
    let ids = all.filter(id => (v.tab === 'all' || G.itemCategory(id) === v.tab) && (!q || G.ITEMS[id].name.toLowerCase().includes(q)));
    const nameCmp = (a, b) => G.ITEMS[a].name.localeCompare(G.ITEMS[b].name);
    const tierCmp = (a, b) => (G.ITEMS[a].tierIdx ?? 99) - (G.ITEMS[b].tierIdx ?? 99);
    const byCat = (a, b) => CAT_ORDER[G.itemCategory(a)] - CAT_ORDER[G.itemCategory(b)] || (G.ITEMS[a].icon.shape || '').localeCompare(G.ITEMS[b].icon.shape || '') || tierCmp(a, b) || nameCmp(a, b);
    if (v.sort === 'cat') ids.sort(byCat);
    else if (v.sort === 'name') ids.sort(nameCmp);
    else if (v.sort === 'qty') ids.sort((a, b) => bank[b] - bank[a] || nameCmp(a, b));
    else if (v.sort === 'value') ids.sort((a, b) => bank[b] * G.ITEMS[b].value - bank[a] * G.ITEMS[a].value || nameCmp(a, b));
    const cell = id => `<div class="slot" data-id="${id}">${iconImg(id)}<span class="q">${fmtQty(bank[id])}</span></div>`;
    let html;
    if (!all.length) html = '<div class="empty">Your bank is empty.</div>';
    else if (!ids.length) html = `<div class="empty">Nothing here${q ? ` matches “${esc(v.q)}”` : ''}.</div>`;
    else if (v.tab === 'all' && v.sort === 'cat') {   // the whole bank, split into labelled sections
      html = ''; let cur = null;
      for (const id of ids) {
        const c = G.itemCategory(id);
        if (c !== cur) { cur = c; const d = BANK_CATS[CAT_ORDER[c]]; html += `<div class="bankhead">${d[1]} ${d[2]}</div>`; }
        html += cell(id);
      }
    } else html = ids.map(cell).join('');
    const grid = body.querySelector('.bankgrid');
    if (grid._html !== html) { grid._html = html; grid.innerHTML = html; }
    const worth = all.reduce((a, id) => a + bank[id] * (G.ITEMS[id].value || 0), 0);
    $('#bank-count').textContent = `${ids.length} of ${all.length} items · worth ${fmt(worth)} gp`;
  };

  U.sellPrice = id => Math.max(1, Math.floor(G.ITEMS[id].value * 0.5));
  U.sell = (slot, n) => {
    const x = G.player.inv[slot]; if (!x) return;
    if (x.id === 'coins') { G.msg("You can't sell coins."); return; }
    const id = x.id, cnt = G.invRemove(id, Math.min(n, G.invCount(id)));
    G.invAdd('coins', cnt * U.sellPrice(id));
    U.renderShop();
  };
  U.buy = (id, n) => {
    const price = G.ITEMS[id].value; let k = 0;
    while (k < n && G.invCount('coins') >= price && (G.canAdd(id) || (G.invCount('coins') === price && G.ITEMS[id].stack))) {
      G.invRemove('coins', price); if (!G.invAdd(id)) { G.invAdd('coins', price); break; } k++;
    }
    if (k < n && G.invCount('coins') < price) G.msg("You don't have enough coins.");
    else if (k < n) G.msg("You don't have enough inventory space.");
    U.renderShop();
  };
  U.openShop = obj => { U.mode = 'shop'; U.openModal('General Store', obj); U.renderShop(); };
  U.renderShop = () => {
    if (U.mode !== 'shop') return;
    const body = $('#modal-body');
    body.innerHTML = `<div class="shopgrid">${G.SHOP.map(id => `<div class="sitem" data-id="${id}">${iconImg(id)}<div><b>${esc(G.ITEMS[id].name)}</b><small>${G.ITEMS[id].value} gp</small></div></div>`).join('')}</div>
      <div class="hint">Click to buy 1 (shift-click or hold: 10, or 100 of stackable items like bait). Click inventory items to sell 1 for ${Math.round(G.tasks.sellRate() * 100)}% of its value (shift-click or hold: sell all). You have <b>${fmt(G.invCount('coins'))}</b> coins.</div>`;
    body.querySelector('.shopgrid').onclick = e => { const s = e.target.closest('[data-id]'); if (s) U.buy(s.dataset.id, e.shiftKey ? (G.ITEMS[s.dataset.id].stack ? 100 : 10) : 1); };
    body.querySelector('.shopgrid').oncontextmenu = e => {   // also the way to buy more by touch, which has no shift key
      const s = e.target.closest('[data-id]'); if (!s) return;
      e.preventDefault();
      const id = s.dataset.id, it = G.ITEMS[id];
      U.showMenu(e.clientX, e.clientY, [1, it.stack ? 100 : 10].map(n => ({ html: `Buy ${n} <span class="itm">${esc(it.name)}</span> (${fmt(it.value * n)} gp)`, manual: false, fn: () => U.buy(id, n) })));
    };
  };

  const recipeList = (recipes, onPick) => {
    const body = $('#modal-body');
    body.innerHTML = `<div class="recipes">${recipes.map(r => {
      const can = Math.min(...Object.entries(r.inputs).map(([id, q]) => Math.floor(G.haveCount(id) / q)));
      const locked = G.lvl(r.skill) < r.lvl, noTool = r.tool && !G.bestTool(r.tool);
      const ins = Object.entries(r.inputs).map(([id, q]) => `${q}× ${esc(G.ITEMS[id].name)} <span class="${G.haveCount(id) >= q ? 'ok' : 'no'}">(${G.haveCount(id)})</span>`).join(', ');
      const ic = r.out ? iconImg(r.out) : iconImg(Object.keys(r.inputs)[0]);
      return `<div class="rec ${locked ? 'locked' : ''} ${can ? '' : 'none'}">${ic}<div class="rd"><b>${esc(r.name)}${r.outQty > 1 ? ` ×${r.outQty}` : ''}</b>
        <small>${G.SKILL_INFO[r.skill].icon} Lvl ${r.lvl} · ${r.xp} XP${r.burn ? ` · burn ${Math.round(G.burnChance(r) * 100)}%` : ''}${r.tool ? ` · needs ${G.TOOL_NAMES[r.tool]}${noTool ? ' ❌' : ''}` : ''}</small><small>${ins}</small></div>
        <div class="rb">${locked ? '🔒' : [1, 5, 'All'].map(n => `<button data-r="${r.id}" data-n="${n}" ${can ? '' : 'disabled'}>${n}</button>`).join('')}</div></div>`;
    }).join('') || '<div class="hint">Nothing to make here.</div>'}</div>`;
    body.querySelector('.recipes').onclick = e => {
      const b = e.target.closest('button[data-r]'); if (!b) return;
      onPick(G.RECIPE_BY_ID[b.dataset.r], b.dataset.n === 'All' ? 300 : +b.dataset.n);
      U.closeModal();
    };
  };
  U.openStation = obj => {
    U.mode = 'station';
    const kind = obj.kind === 'fire' ? 'range' : obj.kind;
    const names = { furnace: 'Furnace — smelt bars & jewellery', anvil: 'Anvil — smith items', range: obj.kind === 'fire' ? 'Fire — cook food' : 'Cooking range', workbench: 'Workbench', shrine: 'Shrine', tinkerbench: "Tinker's bench — salvage parts, restore relics, build gizmos" };
    if (kind === 'shrine') {
      const p = G.player;
      if (p.prayer < G.lvl('prayer')) { p.prayer = G.lvl('prayer'); G.dirty.prayer = true; G.msg('You pray at the shrine and recharge your prayer points.'); }
    }
    U.openModal(names[kind], obj);
    recipeList(G.RECIPES.filter(r => r.station === kind), (r, n) => G.interact(obj, { recipe: r, count: n }));
  };
  U.craftRecipesFor = id => G.RECIPES.filter(r => r.station === null && (r.inputs[id] || (G.ITEMS[id].tool && r.tool === G.ITEMS[id].tool)));
  U.openCraft = id => {
    U.mode = 'craft';
    U.openModal(`Craft with ${G.ITEMS[id].name.toLowerCase()}`, null);
    recipeList(U.craftRecipesFor(id), (r, n) => { U.manual(); G.craft(r, n); });
  };
  U.openDock = dock => {
    U.mode = 'dock';
    const obj = G.objects.find(o => o.kind === 'dock' && o.dock === dock);
    U.openModal(`${dock.name} — set sail`, obj);
    const L = G.lvl('sailing');
    const list = G.routesFrom(dock).sort((a, b) => a.r.req - b.r.req);
    $('#modal-body').innerHTML = `${G.ship.dockRow(dock)}<div class="routes">${list.map(({ r, to }) => `<div class="route ${L < r.req ? 'locked' : ''}">⛵<div class="rd"><b>${esc(to.name)}</b>
      <small>Sailing ${r.req}${L < r.req ? ' 🔒' : ''} · ${r.dist} tiles · fare ${r.fare} gp · ${r.xp} Sailing XP</small></div>
      <button data-to="${to.id}" ${L < r.req ? 'disabled' : ''}>Sail</button></div>`).join('')}</div>
      <div class="hint">Your Sailing level sets which routes you can take and how fast your boat travels. Each voyage gives Sailing XP.</div>`;
    G.ship.dockWire(dock);
    $('#modal-body').querySelector('.routes').onclick = e => {
      const b = e.target.closest('button[data-to]'); if (!b) return;
      const route = list.find(x => x.to.id === +b.dataset.to).r;
      U.closeModal(); U.manual(); G.sail(dock, route);
    };
  };
  // ------------------------------------------------------------ trading post
  U.mkt = { view: 'slots', sel: null, q: '', qty: 1, price: 1 };
  U.openMarket = obj => {
    U.mode = 'market'; U.mkt.view = 'slots'; U.mkt._html = '';
    U.openModal('Trading post', obj);
    const body = $('#modal-body');
    body.onclick = e => {
      const M = G.market, m = U.mkt, b = e.target.closest('[data-m]'); if (!b) return;
      const act = b.dataset.m, p = G.player;
      if (act === 'new-buy' || act === 'new-sell') { m.view = act.slice(4); m.sel = null; m.q = ''; U.renderMarket(true); }
      else if (act === 'back') { m.view = 'slots'; U.renderMarket(true); }
      else if (act === 'pick') { m.sel = b.dataset.id; m.price = M.guide(m.sel); m.qty = m.view === 'sell' ? M.ownedQty(m.sel) : 1; U.renderMarket(true); }
      else if (act === 'pct') { m.price = Math.max(1, Math.round(M.guide(m.sel) * (1 + +b.dataset.v / 100))); U.renderMarket(true); }
      else if (act === 'qty') { m.qty = b.dataset.v === 'max' ? (m.view === 'sell' ? M.ownedQty(m.sel) : Math.floor(M.coinsAvail() / Math.max(1, m.price))) : m.qty + +b.dataset.v; m.qty = Math.max(1, m.qty); U.renderMarket(true); }
      else if (act === 'confirm') {
        const err = M.place(m.view, m.sel, m.qty, m.price);
        if (err) { G.msg(err, 'bad'); const h = body.querySelector('.mkt-err'); if (h) h.textContent = err; }
        else { m.view = 'slots'; U.renderMarket(true); }
      }
      else if (act === 'collect') { M.collect(p.offers[+b.dataset.i]); U.renderMarket(true); }
      else if (act === 'abort') { M.abort(p.offers[+b.dataset.i]); U.renderMarket(true); }
      else if (act === 'collect-all') { M.collectAll(); U.renderMarket(true); }
    };
    body.oninput = e => {
      const m = U.mkt;
      if (e.target.id === 'mkt-q') { m.q = e.target.value; U.renderMarketList(); }
      else if (e.target.id === 'mkt-qty') { m.qty = Math.max(1, Math.floor(+e.target.value || 1)); U.renderMarketTotal(); }
      else if (e.target.id === 'mkt-price') { m.price = Math.max(1, Math.floor(+e.target.value || 1)); U.renderMarketTotal(); }
    };
    U.renderMarket(true);
  };
  const trendIcon = t => t === 'up' ? '<span class="tr up">▲</span>' : t === 'down' ? '<span class="tr down">▼</span>' : '<span class="tr">–</span>';
  U.renderMarket = force => {
    const M = G.market, m = U.mkt, p = G.player, body = $('#modal-body');
    if (m.view !== 'slots') {
      if (!force) return;  // forms only re-render on clicks, so typing isn't interrupted
      const it = m.sel && G.ITEMS[m.sel];
      body.innerHTML = `<div class="mkt-form">
        <div class="mkt-head"><button data-m="back">← Back</button><b>${m.view === 'buy' ? 'New buy offer' : 'New sell offer'}</b><span class="sp"></span><span>🪙 ${fmt(p.coins)} <small>(+${fmt(p.bank.coins || 0)} in bank)</small></span></div>
        ${it ? `<div class="mkt-sel">${iconImg(m.sel)}<div><b>${esc(it.name)}</b><small>Guide price <b>${fmt(M.guide(m.sel))} gp</b> ${trendIcon(M.trend(m.sel))} · you own ${fmt(M.ownedQty(m.sel))}</small></div><button data-m="pick-again" onclick="this.closest('.mkt-form').querySelector('.mkt-pick').classList.toggle('hidden')">Change</button></div>` : ''}
        <div class="mkt-pick ${it ? 'hidden' : ''}">
          ${m.view === 'buy' ? `<input id="mkt-q" placeholder="Search items…" value="${esc(m.q)}" autocomplete="off">` : '<div class="hint">Pick something you own (inventory or bank):</div>'}
          <div class="mkt-list"></div>
        </div>
        ${it ? `<div class="field"><label>Quantity</label><input type="number" id="mkt-qty" min="1" value="${m.qty}"></div>
        <div class="mkt-btns">${['1', '10', '100', '1000'].map(v => `<button data-m="qty" data-v="${v}">+${v}</button>`).join('')}<button data-m="qty" data-v="max">${m.view === 'sell' ? 'All' : 'Max'}</button></div>
        <div class="field"><label>Price each</label><input type="number" id="mkt-price" min="1" value="${m.price}"><span class="unit">gp</span></div>
        <div class="mkt-btns">${[-10, -5, 0, 5, 10].map(v => `<button data-m="pct" data-v="${v}">${v ? (v > 0 ? '+' : '') + v + '%' : 'Guide'}</button>`).join('')}</div>
        <div class="mkt-total"></div><div class="mkt-err"></div>
        <button data-m="confirm" class="go mkt-confirm">Confirm ${m.view} offer</button>
        <div class="hint">${m.view === 'buy' ? 'Coins are taken from your pouch (then bank) now; any you didn\'t need are refunded. Offering above the guide price fills faster.' : 'Items are taken from your inventory (then bank) now. Pricing below the guide price sells faster, and you still get close to market value.'}</div>` : ''}
      </div>`;
      U.renderMarketList(); U.renderMarketTotal();
      return;
    }
    const slots = [];
    for (let i = 0; i < M.SLOTS; i++) {
      const o = p.offers[i];
      if (!o) { slots.push('<div class="mslot empty">Empty slot</div>'); continue; }
      const it = G.ITEMS[o.id], pct = Math.round(o.done / o.qty * 100);
      const coll = o.coins || o.items;
      slots.push(`<div class="mslot ${o.type} ${o.state}">
        <div class="mtop"><span class="mtype">${o.type === 'buy' ? 'Buy' : 'Sell'}</span>${o.state === 'done' ? '<span class="mst">Complete</span>' : o.state === 'aborted' ? '<span class="mst ab">Aborted</span>' : ''}</div>
        <div class="mitem">${iconImg(o.id)}<div><b>${esc(it.name)}</b><small>${fmt(o.done)} / ${fmt(o.qty)} at ${fmt(o.price)} gp</small></div></div>
        <div class="mbar"><div style="width:${pct}%"></div></div>
        <div class="mfoot"><small>${coll ? `To collect: ${o.coins ? '🪙 ' + fmt(o.coins) : ''}${o.coins && o.items ? ' + ' : ''}${o.items ? fmt(o.items) + ' × ' + esc(it.name.toLowerCase()) : ''}` : `Guide ${fmt(M.guide(o.id))} gp`}</small>
          <span>${coll || o.state !== 'active' ? `<button data-m="collect" data-i="${i}">Collect</button>` : ''}${o.state === 'active' ? `<button data-m="abort" data-i="${i}" class="stop">Abort</button>` : ''}</span></div>
      </div>`);
    }
    if (force || !body.querySelector('.mslots')) {
      m._html = '';
      body.innerHTML = `<div class="mkt-head"><button data-m="new-buy" class="go">＋ Buy</button><button data-m="new-sell">＋ Sell</button><span class="sp"></span>
        <button data-m="collect-all">Collect all</button><span class="mkt-coins"></span></div>
      <div class="mslots"></div>
      <div class="hint">Offers fill over time, even while the bot is running or the game is closed. Collected coins go to your coin pouch and items go straight to your bank. Every town has a trading post, and all of them share your offers.</div>`;
    }
    if (U.mouseHeld && !force) return;   // don't swap buttons out from under a click
    const html = slots.join('');
    if (html !== m._html) { m._html = html; body.querySelector('.mslots').innerHTML = html; }
    body.querySelector('.mkt-coins').textContent = `🪙 ${fmt(p.coins)}`;
  };
  U.renderMarketList = () => {
    const M = G.market, m = U.mkt, el = $('#modal-body .mkt-list'); if (!el) return;
    let ids;
    if (m.view === 'sell') ids = [...new Set(G.player.inv.filter(Boolean).map(x => x.id).concat(Object.keys(G.player.bank)))].filter(M.tradable);
    else {
      const q = m.q.trim().toLowerCase();
      ids = M.items().filter(id => !q || G.ITEMS[id].name.toLowerCase().includes(q));
    }
    ids.sort((a, b) => G.ITEMS[a].name.localeCompare(G.ITEMS[b].name));
    const shown = ids.slice(0, 60);
    el.innerHTML = shown.map(id => `<div class="mrow" data-m="pick" data-id="${id}">${iconImg(id)}<span>${esc(G.ITEMS[id].name)}</span><small>${m.view === 'sell' ? fmt(M.ownedQty(id)) + ' owned · ' : ''}${fmt(M.guide(id))} gp ${trendIcon(M.trend(id))}</small></div>`).join('')
      + (ids.length > shown.length ? `<div class="hint">${ids.length - shown.length} more: type to narrow the search.</div>` : '') + (!ids.length ? '<div class="hint">Nothing found.</div>' : '');
  };
  U.renderMarketTotal = () => {
    const m = U.mkt, el = $('#modal-body .mkt-total'); if (!el || !m.sel) return;
    const g = G.market.guide(m.sel), r = m.price / g;
    const speed = m.view === 'buy' ? (r >= 1.05 ? 'fast' : r >= 0.98 ? 'normal' : r >= 0.9 ? 'slow' : 'very slow') : (r <= 0.95 ? 'fast' : r <= 1.02 ? 'normal' : r <= 1.1 ? 'slow' : 'very slow');
    el.innerHTML = `Total: <b>${fmt(m.qty * m.price)} gp</b> · expected to fill: <b>${speed}</b>`;
  };

  // lodestone network: free teleports between every town lodestone you've attuned
  U.openLodestones = () => {
    U.mode = 'lodestone';
    U.openModal('Lodestone network', null);
    const p = G.player, here = G.townAt(p.x, p.y);
    const towns = G.TOWNS.slice().sort((a, b) => a.diff - b.diff);
    const n = towns.filter(t => G.lodeActive(t.name)).length;
    $('#modal-body').innerHTML = `<div class="routes">${towns.map(t => { const on = G.lodeActive(t.name);
      return `<div class="route ${on ? '' : 'locked'}">${on ? '🔷' : '🔒'}<div class="rd"><b>${esc(t.name)}</b>
      <small>${on ? (here === t ? 'You are here' : `${Math.round(Math.hypot(t.cx - p.x, t.cy - p.y))} tiles away`) : 'Not attuned: visit this town\'s lodestone first'}</small></div>
      <button data-town="${esc(t.name)}" ${on && here !== t ? '' : 'disabled'}>Teleport</button></div>`; }).join('')}${G.home.lodeRow()}</div>
      <div class="hint">${n} of ${towns.length} lodestones attuned. Walk into a town square to attune its lodestone. Teleporting is free and takes a few seconds; moving cancels it. Press <b>L</b> to open this anywhere.</div>`;
    $('#modal-body').querySelector('.routes').onclick = e => {
      const b = e.target.closest('button[data-town]'); if (!b) return;
      U.closeModal(); U.manual(); G.lodeTeleport(b.dataset.town);
    };
  };
  U.showAwaySummary = (snap, ms) => {
    const p = G.player, rows = [];
    for (const s of G.SKILLS) {
      const d = p.skills[s] - snap.skills[s];
      if (d > 0) rows.push(`<div class="arow"><span>${G.SKILL_INFO[s].icon} ${G.SKILL_INFO[s].name}</span><b>+${fmt(d)} XP</b>${G.lvl(s) > G.levelForXp(snap.skills[s]) ? `<em>${G.levelForXp(snap.skills[s])} → ${G.lvl(s)}</em>` : ''}</div>`);
    }
    const B = G.bot, gained = [];
    if (B.stats && snap.gained) for (const id in B.stats.gained) {
      const d = B.stats.gained[id] - (snap.gained[id] || 0);
      if (d > 0) gained.push(`<span class="gi">${iconImg(id)}${fmt(d)}</span>`);
    }
    U.mode = 'away';
    U.openModal('While you were away…', null);
    $('#modal-body').innerHTML = `<p>Your character kept working for <b>${fmtTime(ms / G.TICK_MS)}</b>.</p>
      ${rows.join('') || '<p>No experience gained.</p>'}
      ${gained.length ? `<div class="sect">Items collected</div><div class="gains">${gained.join('')}</div>` : ''}
      ${G.clog.freshHtml(snap.log || 0)}
      ${G.pets.freshHtml(snap.pets || 0)}
      ${G.tasks.freshHtml(snap.tasks || 0)}
      ${p.slay.earned > snap.slay ? `<p>💀 Slayer tasks finished: <b>${fmt(p.slay.done - snap.slayRow)}</b> · slayer points: <b>+${fmt(p.slay.earned - snap.slay)}</b></p>` : ''}
      ${B.stats ? `<p class="muted">Bank trips: ${B.stats.trips - (snap.trips || 0)} · Kills: ${B.stats.kills - (snap.kills || 0)}</p>` : ''}
      <p class="muted">Status: ${esc(B.active ? (B.paused ? 'paused' : B.status) : B.status)}</p>`;
  };

  // ------------------------------------------------------------ automation panel
  const TASKS = [
    ['woodcutting', '🪓 Woodcutting'], ['mining', '⛏️ Mining'], ['fishing', '🎣 Fishing'], ['thieving', '🦝 Thieving'], ['hunter', '🪤 Hunter'], ['agility', '🏃 Agility'], ['channelling', '🔮 Channelling'], ['excavation', '🏺 Excavation'], ['sailing', '⛵ Sailing'],
    ['combat', '⚔️ Combat'], ['firemaking', '🔥 Firemaking'], ['farming', '🌱 Farming'],
    ['cooking', '🍳 Cooking'], ['smithing', '🔨 Smithing'], ['crafting', '🧵 Crafting'], ['fletching', '🏹 Fletching'],
    ['herblore', '🧪 Herblore'], ['construction', '🪚 Construction'], ['runecraft', '🌀 Runecraft'], ['couriers', '🔮 Courier wisps'], ['restoring', '🏺 Restoring relics'], ['tinkering', '⚙️ Tinkering'], ['prayer', '🙏 Prayer (shrine)'],
    ['quest', '📜 Quests'],
  ];
  const GATHER_T = ['woodcutting', 'mining', 'fishing', 'thieving', 'hunter', 'agility', 'channelling', 'excavation'];
  const PROC = {
    cooking: r => r.station === 'range', smithing: r => r.skill === 'smithing',
    crafting: r => r.skill === 'crafting', fletching: r => r.skill === 'fletching', herblore: r => r.skill === 'herblore',
    construction: r => r.skill === 'construction', runecraft: r => r.skill === 'runecraft', prayer: r => r.skill === 'prayer',
    couriers: r => r.skill === 'channelling', restoring: r => r.skill === 'excavation', tinkering: r => r.skill === 'tinkering',
  };
  U.buildAuto = () => {
    $('#auto').innerHTML = `
      <div class="acard">
        <div class="acap">New task</div>
        <div class="field" style="display:none"><label>Task</label><select id="a-type">${TASKS.map(([k, n]) => `<option value="${k}">${n}</option>`).join('')}</select></div>
        <div class="field" style="display:none"><label>Target</label><select id="a-target"></select></div>
        <button id="a-pick" class="apick"></button>
        <div id="a-opts"></div>
        <div class="astop">
          <label>Stop after<span class="ain"><input type="number" id="a-amt" min="0" value="0"><span class="unit" id="a-amt-unit">items</span></span></label>
          <label id="a-lvl-row">or at level<span class="ain"><input type="number" id="a-lvl" min="0" max="99" value="0"></span></label>
        </div>
        <div class="anote">0 means no limit</div>
        <div class="field ldpick"><label for="a-load">Loadout</label><select id="a-load"></select></div>
        <div class="hint ldpick-note">Goes to a bank and loads it once, before the task starts. Its gear stays on. Later bank trips pack what the task needs.</div>
        <div class="abtns"><button id="a-start" class="go">▶ Start now</button><button id="a-add">＋ Add to queue</button></div>
      </div>
      <div class="acard">
        <div class="acap">Status</div>
        <div id="a-status"></div>
        <div class="abtns"><button id="a-resume" class="go">▶ Resume</button><button id="a-stop" class="stop">■ Stop</button></div>
      </div>
      <div class="acard">
        <div class="acap">Queue</div>
        <div id="a-queue"></div>
        <div class="abtns"><button id="a-runq" class="go">▶ Run queue</button><button id="a-clearq">Clear</button></div>
      </div>
      <div class="acard">
        <div class="acap">Bot options</div>
        <label class="tog"><input type="checkbox" id="a-loop"><span class="sw"></span><span><b>Loop the queue</b><small>Keep finished tasks and start again from the top</small></span></label>
        <label class="tog"><input type="checkbox" id="a-lodes"><span class="sw"></span><span><b>Use lodestones</b><small>Teleport when it's much quicker than walking or sailing</small></span></label>
        <label class="tog"><input type="checkbox" id="a-gear"><span class="sw"></span><span><b>Auto-equip best gear</b><small>Wear your best armour after banking, and the best weapon for combat targets</small></span></label>
        <div class="field slpref"><label for="a-slay">Slayer tasks</label><select id="a-slay"><option value="short">Prefer short</option><option value="normal">Normal</option><option value="long">Prefer long</option></select></div>
        <div class="hint slpref">The size the bot takes from a slayer master. It never spends slayer points.</div>
      </div>
      <div id="a-stats" class="acard"></div>
      <details class="ahelp"><summary>How automation works</summary>
        <p>Pick a task, set when it should stop, then press <b>Start now</b> or add it to the queue. Queued tasks run in order. When one reaches its goal the bot moves on to the next. A task that can't continue (no materials, no tool…) is skipped.</p>
        <p>The bot plays like you would: it walks, gathers, fights and banks on its own. Click anywhere in the world to take over (the bot pauses), then press Resume to hand control back. It keeps going while the tab is in the background.</p>
      </details>`;
    $('#a-pick').onclick = () => U.openPicker();
    $('#a-type').onchange = () => U.fillAutoTargets();
    $('#a-target').onchange = () => U.fillAutoOpts();
    $('#a-start').onclick = () => { const t = U.readTask(); if (t && G.bot.start(t)) U.showTab('inv'); U.refreshAuto(); };
    $('#a-resume').onclick = () => { G.bot.resume(); U.refreshAuto(); };
    $('#a-stop').onclick = () => { G.bot.stop(); U.refreshAuto(); };
    $('#a-add').onclick = () => {
      const t = U.readTask(); if (!t) return;
      if (!(t.amount > 0) && !(t.untilLvl > 0)) G.msg('Tip: set a "Stop after" amount or level, or this task will run forever and the queue will never move on.', 'bad');
      G.bot.queue.push(t); G.msg(`Queued: ${G.bot.describe(t)}${G.bot.goalText(t) ? ' (until ' + G.bot.goalText(t) + ')' : ''}.`, 'bot'); U.renderQueue();
    };
    $('#a-runq').onclick = () => { if (G.bot.runQueue()) U.showTab('inv'); U.refreshAuto(); };
    $('#a-clearq').onclick = () => { G.bot.queue = []; if (G.bot.qi >= 0) G.bot.qi = -1; U.renderQueue(); };
    $('#a-loop').checked = G.bot.loop; $('#a-loop').onchange = e => { G.bot.loop = e.target.checked; };
    $('#a-gear').checked = G.bot.autoGear; $('#a-gear').onchange = e => { G.bot.autoGear = e.target.checked; };
    $('#a-lodes').checked = G.bot.useLodes; $('#a-lodes').onchange = e => { G.bot.useLodes = e.target.checked; };
    $('#a-slay').value = G.player.slay.pref; $('#a-slay').onchange = e => { G.player.slay.pref = e.target.value; };
    $('#a-queue').onclick = e => {
      const b = e.target.closest('button[data-q]'); if (!b) return;
      const B = G.bot, i = +b.dataset.i, q = B.queue;
      if (b.dataset.q === 'del') { q.splice(i, 1); if (B.qi === i) B.qi = -1; else if (B.qi > i) B.qi--; }
      else if (b.dataset.q === 'up' && i > 0) { [q[i - 1], q[i]] = [q[i], q[i - 1]]; if (B.qi === i) B.qi--; else if (B.qi === i - 1) B.qi++; }
      U.renderQueue();
    };
    U.fillAutoTargets();
  };
  U.fillAutoTargets = () => {
    const type = $('#a-type').value, sel = $('#a-target');
    let opts = [];
    const lock = (lvl, skill) => G.lvl(skill) < lvl ? ' 🔒' : '';
    if (type === 'woodcutting') opts = Object.entries(G.TREES).map(([k, d]) => [k, `${d.name} (lvl ${d.lvl})${lock(d.lvl, 'woodcutting')}`]);
    else if (type === 'mining') opts = Object.entries(G.ROCKS).map(([k, d]) => [k, `${d.name} (lvl ${d.lvl})${lock(d.lvl, 'mining')}`]);
    else if (type === 'fishing') opts = Object.entries(G.SPOTS).map(([k, s]) => {
      const lv = Math.min(...s.fish.map(f => G.FISH[f].lvl));
      return [k, `${s.name.replace(' fishing spot', '')}: ${s.fish.map(f => G.FISH[f].name).join(' / ')} (lvl ${lv})${lock(lv, 'fishing')}`];
    });
    else if (type === 'thieving') opts = Object.entries(G.STALLS).sort((a, b) => a[1].lvl - b[1].lvl).map(([k, d]) => [k, `${d.pick ? 'Pickpocket: ' + d.name : d.name} (lvl ${d.lvl})${lock(d.lvl, 'thieving')}`]);
    else if (type === 'hunter') opts = Object.entries(G.CREATURES).map(([k, d]) => [k, `${d.name} (lvl ${d.lvl})${lock(d.lvl, 'hunter')}`]);
    else if (type === 'channelling') opts = Object.entries(G.GLIMMERS).map(([k, d]) => [k, `${d.name} (lvl ${d.lvl})${lock(d.lvl, 'channelling')}`]);
    else if (type === 'excavation') opts = Object.entries(G.DIGSITES).map(([k, d]) => [k, `${d.name} (lvl ${d.lvl})${lock(d.lvl, 'excavation')}`]);
    else if (type === 'agility') opts = Object.entries(G.COURSES).map(([k, d]) => [k, `${d.name} (lvl ${d.lvl})${lock(d.lvl, 'agility')}`]);
    else if (type === 'combat') opts = [['slayer', '💀 Slayer tasks (auto-assigned)']].concat(Object.entries(G.MONSTERS).sort((a, b) => a[1].lvl - b[1].lvl).map(([k, d]) => [k, `${d.boss ? '👑 ' : ''}${d.name} (level ${d.lvl})${d.aggressive ? ' ⚠' : ''}`]));
    else if (type === 'firemaking') opts = Object.entries(G.FIRE_LOGS).map(([k, [lv]]) => [k, `${G.ITEMS[k].name} (lvl ${lv})${lock(lv, 'firemaking')}`]);
    else if (type === 'quest') opts = [['all', '📜 Every quest it can do']].concat(G.QUESTS.filter(q => G.questState(q.id) !== 'done').map(q => [q.id, `${q.name}${G.questState(q.id) === 'active' ? ' (started)' : G.canStartQuest(q) ? '' : ' 🔒'}`]));
    else if (type === 'sailing') opts = [['best', '⭐ Best route nearby (auto)']].concat(G.ship.ZONES.map((z, i) => ['salvage:' + i, `Salvage: ${z.name} (lvl ${z.lvl})${G.ship.botLock(i) ? ' 🔒' : ''}`]))
      .concat(G.ROUTES.map((r, i) => [r, i]).filter(([r]) => r.path !== null && G.DOCKS[r.a] && G.DOCKS[r.b])
      .sort((a, b) => a[0].req - b[0].req || b[0].xp - a[0].xp).map(([r, i]) => [String(i), `${G.DOCKS[r.a].name} ⇄ ${G.DOCKS[r.b].name} (lvl ${r.req})${lock(r.req, 'sailing')}`]));
    else if (type === 'farming') opts = Object.entries(G.CROPS).map(([k, c]) => [k, `${c.name} (lvl ${c.lvl})${lock(c.lvl, 'farming')}`]);
    else opts = G.RECIPES.filter(PROC[type]).sort((a, b) => type === 'smithing' ? (a.station === 'furnace' ? 0 : 1) - (b.station === 'furnace' ? 0 : 1) || a.lvl - b.lvl : 0).map(r => [r.id, `${type === 'smithing' ? (r.station === 'furnace' ? 'Smelt: ' : 'Smith: ') : ''}${r.name} (lvl ${r.lvl})${lock(r.lvl, r.skill)}`]);
    sel.innerHTML = opts.map(([v, n]) => `<option value="${v}">${esc(n)}</option>`).join('');
    // default to the best unlocked option
    const unlocked = opts.filter(o => !o[1].includes('🔒'));
    if (unlocked.length && type === 'firemaking') { const have = unlocked.filter(o => G.invCount(o[0]) || G.player.bank[o[0]]); sel.value = (have.length ? have : unlocked)[(have.length ? have : unlocked).length - 1][0]; }
    else if (type === 'quest') sel.value = 'all';
    else if (type === 'sailing') sel.value = 'best';
    else if (unlocked.length && type !== 'combat') sel.value = unlocked[unlocked.length - 1][0];
    U.fillAutoOpts();
  };
  // ---- the big task picker: every option of every task as a card with its details
  const nearestOf = (kind, types) => {
    const p = G.player; let best = null, bd = Infinity, n = 0;
    for (const o of G.objects) if (o.kind === kind && types.includes(o.type)) { n++; const d = Math.hypot(o.x - p.x, o.y - p.y); if (d < bd) { bd = d; best = o; } }
    if (!best) return n ? '' : 'Not found in the world';
    const tw = G.TOWNS.slice().sort((a, b) => Math.hypot(a.cx - best.x, a.cy - best.y) - Math.hypot(b.cx - best.x, b.cy - best.y))[0];
    return `${n} spot${n > 1 ? 's' : ''} · nearest ${Math.round(bd)} tiles away, near ${tw.name}`;
  };
  const icons = ids => ids.filter(id => G.ITEMS[id]).map(id => `<span class="pi" title="${esc(G.ITEMS[id].name)}">${iconImg(id)}</span>`).join('');
  const have = id => (G.player.bank[id] || 0) + G.invCount(id);
  U.pickInfo = (type, id) => {
    const L = s => G.lvl(s);
    switch (type) {
      case 'woodcutting': { const d = G.TREES[id]; return { lvl: d.lvl, skill: type, icon: d.log, rows: [`${d.xp} XP per log`], out: [d.log], where: nearestOf('tree', [id]) }; }
      case 'mining': { const d = G.ROCKS[id]; return { lvl: d.lvl, skill: type, icon: d.ore, rows: [`${d.xp} XP per ore`], out: [d.ore], where: nearestOf('rock', [id]) }; }
      case 'fishing': { const s2 = G.SPOTS[id], lv = Math.min(...s2.fish.map(f => G.FISH[f].lvl));
        return { lvl: lv, skill: type, icon: 'raw_' + s2.fish[0], rows: s2.fish.map(f => `${G.FISH[f].name}: level ${G.FISH[f].lvl}, ${G.FISH[f].xp} XP`).concat([`Needs a ${G.TOOL_NAMES[s2.tool]}${s2.bait ? ' and ' + G.ITEMS[s2.bait].name.toLowerCase() : ''}`]), out: s2.fish.map(f => 'raw_' + f), where: nearestOf('fish', [id]) }; }
      case 'thieving': { const d = G.STALLS[id]; return { lvl: d.lvl, skill: type, icon: d.loot[0][0], rows: [`${d.xp} XP per ${d.pick ? 'pocket' : 'theft'}`, `Up to ${d.dmg} damage if caught`], out: d.loot.map(l => l[0]), where: nearestOf('stall', [id]), tag: d.pick ? 'Pickpocket' : 'Stall' }; }
      case 'hunter': { const d = G.CREATURES[id]; return { lvl: d.lvl, skill: type, icon: d.loot[0][0], rows: [`${d.xp} XP per catch`, 'Needs a hunter\'s trap'], out: d.loot.map(l => l[0]), where: nearestOf('hunt', [id]) }; }
      case 'channelling': { const d = G.GLIMMERS[id]; return { lvl: d.lvl, skill: type, icon: d.mote, rows: [`${d.xp} XP a harvest`, 'Motes stack, so it never needs to bank', 'No tool needed'], out: [d.mote], where: nearestOf('glimmer', [id]) }; }
      case 'excavation': { const d = G.DIGSITES[id]; return { lvl: d.lvl, skill: type, icon: 'encrusted_' + d.relics[0], rows: [`${d.xp} XP a dig · a relic about 1 dig in 8`, "Needs a trowel · restore relics at a tinker's bench"], out: d.relics.map(r => 'encrusted_' + r).concat(d.finds.map(f => f[0])), where: nearestOf('dig', [id]) }; }
      case 'agility': { const d = G.COURSES[id]; return { lvl: d.lvl, skill: type, rows: [`${d.xp} XP per lap`, `About ${Math.round(d.lap * G.TICK_MS / 1000)}s a lap`, `Falls hurt up to ${d.dmg}`], where: nearestOf('course', [id]) }; }
      case 'sailing': { if (id.startsWith('salvage:')) return G.ship.pickInfo(+id.slice(8));
        if (id === 'best') return { skill: 'sailing', rows: ['Picks the route with the most XP per minute near you', 'Switches to a better route as you level up', 'Fetches fare money from the bank'] };
        const r = G.ROUTES[+id], A = G.DOCKS[r.a], Bd = G.DOCKS[r.b], near = d => G.TOWNS.slice().sort((a, b) => Math.hypot(a.cx - d.x, a.cy - d.y) - Math.hypot(b.cx - d.x, b.cy - d.y))[0];
        return { lvl: r.req, skill: 'sailing', rows: [`${r.xp} Sailing XP a voyage · ${r.dist} tiles`, `Fare ${r.fare} gp each way`, `About ${Math.round(G.bot.sailRate(r) * 60000 / G.TICK_MS)} XP a minute at your level`], where: `${A.name} (${near(A).name}) and ${Bd.name} (${near(Bd).name})` }; }
      case 'firemaking': { const [lv, xp] = G.FIRE_LOGS[id]; return { lvl: lv, skill: type, icon: id, rows: [`${xp} XP per log`, `You own ${fmt(have(id))}`] }; }
      case 'farming': { const c = G.CROPS[id]; return { lvl: c.lvl, skill: type, icon: id, rows: [`Grows in ${fmtTime(c.grow)}`, `${c.plantXp} XP to plant, ${c.harvestXp} XP per harvest`, `Yield ${c.yield[0]}–${c.yield[1]} · ${fmt(have(id + '_seed'))} seeds owned`] }; }
      case 'combat': { if (id === 'slayer') return { rows: ['The bot picks a task from a slayer master', 'Bonus Slayer XP and slayer points per task'] };
        const d = G.MONSTERS[id], n = G.SPAWNS.filter(z => z.type === id).length;
        return { lvl: d.lvl, combat: true, rows: [`${d.hp} HP · max hit ${d.maxHit}${d.aggressive ? ' · aggressive' : ''}${d.boss ? ' · boss' : ''}`], out: (d.drops || []).filter(x => x.id !== 'coins').slice(0, 6).map(x => x.id), where: n ? `${n} area${n > 1 ? 's' : ''} in the world` : 'Not found in the world' }; }
      case 'quest': { if (id === 'all') return { rows: ['Works through every quest it can do'] };
        const q = G.QUEST_BY_ID[id], g = G.QUEST_GIVERS[q.giver];
        return { rows: [`${q.diff} · ${q.qp} quest point${q.qp > 1 ? 's' : ''} · ${q.steps.length} steps`, `Start: ${g.name}, ${g.town}`, Object.entries((q.req && q.req.skills) || {}).map(([k, v]) => `${G.SKILL_INFO[k].name} ${v}${L(k) < v ? ' ✗' : ' ✓'}`).join(' · ') || 'No skill requirements'], out: Object.keys((q.reward && q.reward.items) || {}), desc: q.desc }; }
      default: { const r = G.RECIPE_BY_ID[id]; if (!r) return { rows: [] };
        const can = Math.min(...Object.entries(r.inputs).map(([k, q]) => Math.floor(have(k) / q)));
        return { lvl: r.lvl, skill: r.skill, icon: r.out, rows: [`${r.xp} XP each${r.station ? ' · at a ' + (r.station === 'tinkerbench' ? "tinker's bench" : r.station) : ''}`, `Needs ${Object.entries(r.inputs).map(([k, q]) => `${q}× ${G.ITEMS[k].name} (have ${fmt(have(k))})`).join(', ')}`, `You can make ${fmt(can)} now`], out: r.out ? [r.out] : [] }; }
    }
  };
  U.openPicker = () => {
    let el = $('#picker');
    if (!el) { el = document.createElement('div'); el.id = 'picker'; document.body.appendChild(el); }
    let type = $('#a-type').value, query = '', hideLocked = false;
    const draw = () => {
      $('#a-type').value = type; U.fillAutoTargets();
      const opts = [...$('#a-target').options].map(o => ({ id: o.value, label: o.textContent }));
      const cards = opts.filter(o => !query || o.label.toLowerCase().includes(query)).map(o => {
        const info = U.pickInfo(type, o.id), locked = o.label.includes('🔒');
        if (hideLocked && locked) return '';
        const name = o.label.replace(/ \((lvl|level) \d+\)/, '').replace(' 🔒', '').replace(' (started)', '');
        return `<button class="pcard ${locked ? 'locked' : ''} ${o.id === $('#a-target').dataset.sel ? 'sel' : ''}" data-id="${esc(o.id)}">
          <div class="ph">${info.icon && G.ITEMS[info.icon] ? `<span class="pbig">${iconImg(info.icon)}</span>` : ''}<div><b>${esc(name)}</b>
          <small>${info.lvl ? `Level ${info.lvl}${info.skill ? ' ' + G.SKILL_INFO[info.skill].name : ''}` : ''}${info.tag ? ' · ' + info.tag : ''}${locked ? ' · 🔒 locked' : ''}${o.label.includes('(started)') ? ' · started' : ''}</small></div></div>
          ${info.desc ? `<p class="pdesc">${esc(info.desc)}</p>` : ''}
          ${info.rows.map(r => `<div class="prow">${esc(r)}</div>`).join('')}
          ${info.out && info.out.length ? `<div class="pouts">${icons(info.out)}</div>` : ''}
          ${info.where ? `<div class="pwhere">📍 ${esc(info.where)}</div>` : ''}</button>`;
      }).join('');
      el.innerHTML = `<div class="pbox"><div class="phead"><b>Choose a task</b><input id="p-q" placeholder="Search…" value="${esc(query)}"><label class="chk"><input type="checkbox" id="p-lock" ${hideLocked ? 'checked' : ''}> Hide locked</label><button id="p-x">✕</button></div>
        <div class="pmain"><nav class="pcats">${TASKS.map(([k, n]) => `<button data-t="${k}" class="${k === type ? 'on' : ''}">${n}${G.SKILL_INFO[k] ? `<small>lvl ${G.lvl(k)}</small>` : ''}</button>`).join('')}</nav>
        <div class="pgrid">${cards || '<div class="hint">Nothing matches.</div>'}</div></div></div>`;
      $('#p-x').onclick = () => el.remove();
      $('#p-q').oninput = e => { query = e.target.value.toLowerCase(); const pos = e.target.selectionStart; draw(); const q2 = $('#p-q'); q2.focus(); q2.setSelectionRange(pos, pos); };
      $('#p-lock').onchange = e => { hideLocked = e.target.checked; draw(); };
      el.querySelectorAll('.pcats button').forEach(b => b.onclick = () => { type = b.dataset.t; query = ''; draw(); });
      el.querySelectorAll('.pcard').forEach(b => b.onclick = () => { $('#a-type').value = type; U.fillAutoTargets(); $('#a-target').value = b.dataset.id; U.fillAutoOpts(); el.remove(); });
      el.onclick = e => { if (e.target === el) el.remove(); };
    };
    draw();
  };
  U.renderQueue = () => {
    const B = G.bot, el = $('#a-queue'); if (!el) return;
    $('#a-runq').disabled = $('#a-clearq').disabled = !B.queue.length;
    const html = B.queue.length ? `<div class="queue">${B.queue.map((t, i) => {
      const cur = B.qi === i && B.active;
      return `<div class="qrow ${cur ? 'cur' : ''}"><span class="qn">${i + 1}</span><div class="qd"><b>${esc(B.describe(t))}</b><small>${cur ? `${fmt(B.progress(t))}${t.amount > 0 ? ' / ' + fmt(t.amount) : ''} ${B.unit(t)}` + (t.untilLvl > 0 ? ` · until level ${t.untilLvl}` : '') : (B.goalText(t) ? 'until ' + esc(B.goalText(t)) : 'no limit')}</small></div>
        <button data-q="up" data-i="${i}" title="Move up" ${i ? '' : 'disabled'}>↑</button><button data-q="del" data-i="${i}" title="Remove">✕</button></div>`; }).join('')}</div>`
      : '<div class="aempty">No tasks queued. Use <b>＋ Add to queue</b> to line several up.</div>';
    if (el._html !== html) { el._html = html; el.innerHTML = html; }  // only rebuild on change, so clicks aren't lost
  };
  U.fillAutoOpts = () => {
    const type = $('#a-type').value, el = $('#a-opts');
    { const sel = $('#a-target'), o = sel.options[sel.selectedIndex], info = o ? U.pickInfo(type, o.value) : null;
      sel.dataset.sel = sel.value;
      $('#a-pick').innerHTML = `<span class="pk">${(TASKS.find(t => t[0] === type) || [, type])[1]}</span>${info && info.icon && G.ITEMS[info.icon] ? iconImg(info.icon) : ''}<b>${o ? esc(o.textContent) : 'Choose…'}</b><small>${info ? esc(info.rows[0] || '') : ''}</small><em>Change ▸</em>`; }
    const hauls = type === 'sailing' && $('#a-target').value.startsWith('salvage:');
    const unit = type === 'quest' ? 'quests' : hauls ? 'hauls' : type === 'sailing' ? 'voyages' : type === 'combat' ? 'kills' : type === 'agility' ? 'laps' : type === 'firemaking' ? 'logs burned' : 'items';
    $('#a-amt-unit').textContent = unit;
    $('#a-lvl-row').style.display = type === 'combat' || type === 'quest' ? 'none' : '';
    if (type === 'quest') el.innerHTML = '<div class="hint">Starts the quest, then gets everything each step asks for on its own: buys it, gathers it, crafts it from parts or takes it from monsters. Then it travels to the right person, hands it over and claims the reward. "Every quest" moves on to the next quest it can do, and skips any it can\'t manage yet (level too low, monsters too strong).</div>';
    else if (hauls) el.innerHTML = '<div class="hint">Takes your own boat out from the nearest dock, hauls salvage from the wrecks in this zone, and lands to unload and repair when the hold is full or the hull is low. You must have sailed into the zone yourself first.</div>';
    else if (type === 'sailing') el.innerHTML = '<div class="hint">Sails the route back and forth, paying the fare each way, and gets Sailing XP each time it lands. If the route is on another land mass, it travels there first. It takes fare money from the bank when it runs out.</div>';
    else if (type === 'agility') el.innerHTML = '<div class="hint">Runs laps forever. Eats food from your inventory if a fall hurts you.</div>';
    else if (type === 'firemaking') el.innerHTML = '<div class="hint">Withdraws logs from the bank and lights them in a line nearby, banking for more when you run out.</div>';
    else if (type === 'farming') el.innerHTML = '<div class="hint">Plants seeds in the 4 nearest patches, waits for them to grow, harvests and banks the crops.</div>';
    else if (GATHER_T.includes(type)) {
      el.innerHTML = `<div class="field"><label>When full</label><select id="a-full"><option value="bank">Bank everything</option><option value="drop">Drop it (faster XP)</option></select></div>`;
    } else if (type === 'combat') {
      el.innerHTML = `<div class="field"><label>Food</label><select id="a-food"><option value="any">Best available</option>${G.FOOD_IDS.map(id => `<option value="${id}">${esc(G.ITEMS[id].name)} (+${G.ITEMS[id].food})</option>`).join('')}</select></div>
        <div class="field"><label>Withdraw</label><input type="number" id="a-foodn" min="0" max="27" value="10"><span class="unit">food per trip</span></div>
        <div class="field"><label>Eat at</label><input type="number" id="a-eat" min="10" max="90" value="50"><span class="unit">% HP</span></div>
        <label class="chk"><input type="checkbox" id="a-loot" checked> Pick up loot</label>
        <label class="chk"><input type="checkbox" id="a-bury"> Bury bones (Prayer XP)</label>`;
    } else {
      const r = G.RECIPE_BY_ID[$('#a-target').value];
      const ins = r ? Object.entries(r.inputs).map(([id, q]) => `${q}× ${G.ITEMS[id].name} (bank: ${fmt(G.player.bank[id] || 0)}, inv: ${G.invCount(id)})`).join('<br>') : '';
      el.innerHTML = r ? `<div class="hint">Uses ${ins}<br>Withdraws a full load from the bank each trip until materials run out.</div>` : '';
    }
  };
  U.readTask = () => {
    const t = U.readTaskBase(); if (!t) return t;
    t.amount = Math.max(0, Math.floor(+$('#a-amt').value || 0));
    t.untilLvl = t.kind === 'combat' || t.kind === 'quest' ? 0 : Math.max(0, Math.min(99, Math.floor(+$('#a-lvl').value || 0)));
    if (+$('#a-load').value) t.loadout = +$('#a-load').value;
    return t;
  };
  U.readTaskBase = () => {
    const type = $('#a-type').value, target = $('#a-target').value;
    if (type === 'agility') return { kind: 'gather', skill: type, target, full: 'bank' };
    if (type === 'sailing' && target.startsWith('salvage:')) return { kind: 'salvage', target: +target.slice(8) };
    if (type === 'sailing') return { kind: 'sail', target };
    if (GATHER_T.includes(type)) return { kind: 'gather', skill: type, target, full: $('#a-full').value };
    if (type === 'firemaking') return { kind: 'firemake', log: target };
    if (type === 'farming') return { kind: 'farm', seed: target };
    if (type === 'quest') return { kind: 'quest', quest: target };
    if (type === 'combat') return {
      kind: 'combat', target, food: $('#a-food').value,
      foodCount: Math.max(0, Math.min(27, +$('#a-foodn').value || 0)), eatAt: Math.max(10, Math.min(90, +$('#a-eat').value || 50)), loot: $('#a-loot').checked, bury: $('#a-bury').checked,
    };
    return { kind: 'process', recipe: target };
  };
  U.refreshAuto = () => {
    const B = G.bot;
    $('#a-start').textContent = B.active ? '▶ Start instead' : '▶ Start now';
    $('#a-resume').style.display = B.active && B.paused ? '' : 'none';
    $('#a-stop').style.display = B.active ? '' : 'none';
    U.renderAutoStatus(); U.renderQueue();
  };
  U.renderAutoStatus = () => {
    const B = G.bot;
    $('#a-status').innerHTML = B.active
      ? `<div class="cur"><span class="dot ${B.paused ? 'paused' : 'run'}"></span><b>${esc(B.describe(B.task))}</b>${B.qi >= 0 ? ` <small>(queue ${B.qi + 1}/${B.queue.length})</small>` : ''}</div><div class="st">${esc(B.status)}</div>${B.goalText(B.task) ? `<div class="st">Progress: <b>${fmt(B.progress(B.task))}${B.task.amount > 0 ? ' / ' + fmt(B.task.amount) : ''}</b> ${B.unit(B.task)}${B.task.untilLvl > 0 ? ` · stops at level ${B.task.untilLvl}` : ''}</div>` : ''}`
      : `<div class="cur"><span class="dot"></span><b>Idle</b></div><div class="st">${esc(B.status === 'Idle' ? 'Choose a task above and press Start now.' : B.status)}</div>`;
    const s = B.stats;
    $('#a-stats').style.display = s ? '' : 'none';
    if (!s) { $('#a-stats').innerHTML = ''; return; }
    const hrs = Math.max(1e-6, s.ticks * G.TICK_MS / 3.6e6);
    const xp = G.SKILLS.map(k => [k, G.player.skills[k] - (s.xpStart[k] || 0)]).filter(([, d]) => d > 0)
      .map(([k, d]) => `<div class="arow"><span>${G.SKILL_INFO[k].icon} ${G.SKILL_INFO[k].name}</span><b>+${fmt(d)}</b><em>${fmt(d / hrs)}/hr</em></div>`).join('');
    const items = Object.entries(s.gained).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([id, n]) => `<span class="gi" title="${esc(G.ITEMS[id].name)}">${iconImg(id)}${fmt(n)}</span>`).join('');
    $('#a-stats').innerHTML = `<div class="acap">This session</div>
      <div class="kv"><span>Runtime</span><b>${fmtTime(s.ticks)}</b></div>
      <div class="kv"><span>Bank trips</span><b>${s.trips}</b></div>
      ${s.kills ? `<div class="kv"><span>Kills</span><b>${s.kills} <em>(${fmt(s.kills / hrs)}/hr)</em></b></div>` : ''}
      ${xp}${items ? `<div class="gains">${items}</div>` : ''}`;
  };

  // ------------------------------------------------------------ settings
  U.buildSettings = () => {
    $('#settings').innerHTML = `
      <label class="chk"><input type="checkbox" id="s-offline" ${G.offlineEnabled !== false ? 'checked' : ''}> Offline progress (bot keeps working while the game is closed, up to 8h)</label>
      <div class="sect">Sound</div>
      <label class="chk snd"><input type="checkbox" class="s-snd" data-k="mute" ${G.sound.opts.mute ? 'checked' : ''}> Mute all sound (also the 🔊 button by the minimap)</label>
      <label class="chk snd"><input type="checkbox" class="s-snd" data-k="sfx" ${G.sound.opts.sfx ? 'checked' : ''}> Sound effects</label>
      <label class="field snd"><span>Volume</span><input type="range" min="0" max="100" step="5" class="s-snd" data-k="sfxVol" value="${G.sound.opts.sfxVol}" aria-label="Sound effects volume"></label>
      <label class="chk snd"><input type="checkbox" class="s-snd" data-k="music" ${G.sound.opts.music ? 'checked' : ''}> Music (a quiet tune that changes from land to land)</label>
      <label class="field snd"><span>Volume</span><input type="range" min="0" max="100" step="5" class="s-snd" data-k="musicVol" value="${G.sound.opts.musicVol}" aria-label="Music volume"></label>
      <div class="sect">Graphics</div>
      <label class="chk"><input type="checkbox" class="s-gfx" data-k="daynight" ${G.gfx.daynight ? 'checked' : ''}> Day and night (a full day every 24 minutes; fires and furnaces glow after dark)</label>
      <label class="chk"><input type="checkbox" class="s-gfx" data-k="clouds" ${G.gfx.clouds ? 'checked' : ''}> Drifting cloud shadows</label>
      <label class="chk"><input type="checkbox" class="s-gfx" data-k="weather" ${G.gfx.weather ? 'checked' : ''}> Weather (snow, embers, spores, sand and fireflies, depending on where you are)</label>
      <label class="chk"><input type="checkbox" class="s-gfx" data-k="vignette" ${G.gfx.vignette ? 'checked' : ''}> Soft dark edges around the view</label>
      <div class="abtns"><button id="s-save">💾 Save now</button><button id="s-reset" class="stop">Reset character</button></div>
      <div class="sect">Move your save</div>
      <div class="hint">Saves live inside the browser you play in. To play in another browser or on another computer, export here and import there.</div>
      <div class="abtns"><button id="s-export">⬇ Download save file</button><button id="s-import">⬆ Load save file</button></div>
      <div class="abtns"><button id="s-copy">📋 Copy save code</button><button id="s-paste">📥 Paste save code</button></div>
      <input type="file" id="s-file" accept=".json,application/json,text/plain" style="display:none">
      <div class="sect">Controls</div>
      <div class="abtns"><button id="s-tutorial">🎓 Replay the tutorial</button></div>
      <div class="help">
        <div><b>Left-click</b> — walk / default action</div>
        <div><b>Right-click</b> (or hold a finger) — all options</div>
        <div><b>Shift-click</b> inventory item — drop</div>
        <div><b>Mouse wheel</b> — zoom</div>
        <div><b>Minimap</b> — click to walk</div>
        <div><b>M</b> — world map (drag, zoom, search, click a tile to walk there)</div>
        <div><b>Esc</b> — close window</div>
      </div>
      <div class="sect">World guide</div>
      <div class="help">
        <div>🏦 Every town has a bank, store, furnace, anvils and ranges — the bot banks at the nearest one</div>
        <div>🧭 Idlemoor sits in the middle of its kingdom; the further you travel, the higher the level of trees, rocks, fish and monsters</div>
        <div>❄️ Frostmark (north) · ☠️ Blightlands (north-east, very dangerous) · 🐸 Mirefen (east) · 🌾 Westreach (west)</div>
        <div>🏜️ Sunscar Desert (south-east) · 🌋 Emberfall Isles (south-west) · 🌴 Verdant Isles (south)</div>
        <div>⚓ Docks in every coastal town and on remote islands — boats need a Sailing level and a fare</div>
        <div>🌀 Runecraft altars sit in the wilds with aether rocks beside them; 🏃 agility courses, 🪤 hunting grounds and 🌱 farm patches are on the world map</div>
        <div>⏩ Use the 1× to 10× buttons at the bottom-right of the game view to speed everything up. Press L for the lodestone network</div>
      </div>`;
    $('#s-offline').onchange = e => { G.offlineEnabled = e.target.checked; G.save(); };
    document.querySelectorAll('.s-gfx').forEach(el => el.onchange = () => { G.gfx[el.dataset.k] = el.checked; G.saveGfx(); });
    document.querySelectorAll('.s-snd').forEach(el => el.onchange = () => G.sound.set(el.dataset.k, el.type === 'checkbox' ? el.checked : +el.value));
    $('#s-save').onclick = () => { G.save(); G.msg('Game saved.'); };
    // ---- export / import: the save is the same JSON the game keeps in localStorage
    const saveText = () => { G.save(); return localStorage.getItem(G.SAVE_KEY) || ''; };
    const importText = (text, from) => {
      let data; try { data = JSON.parse(String(text).trim()); } catch (e) { data = null; }
      if (!data || !data.player || !data.player.skills) { alert(`That ${from} isn't an Idlemoor save.`); return; }
      const when = data.savedAt ? new Date(data.savedAt).toLocaleString() : 'an unknown time';
      if (!confirm(`Load this save (from ${when})? It replaces your current character in this browser.`)) return;
      G.resetting = true;   // stop the unload handler from saving over it
      localStorage.setItem(G.SAVE_KEY, JSON.stringify(data)); location.reload();
    };
    $('#s-export').onclick = () => {
      const blob = new Blob([saveText()], { type: 'application/json' }), a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = `idlemoor-save-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      G.msg('Save file downloaded.');
    };
    $('#s-import').onclick = () => $('#s-file').click();
    $('#s-file').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) f.text().then(t => importText(t, 'file')); };
    $('#s-copy').onclick = () => {
      const t = saveText();
      (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => G.msg('Save code copied. Paste it into the other browser with "Paste save code".'),
        () => prompt('Copy this save code:', t));
    };
    $('#s-paste').onclick = () => { const t = prompt('Paste your save code:'); if (t) importText(t, 'code'); };
    $('#s-reset').onclick = () => {
      if (!confirm('Delete your character and start over? This cannot be undone.')) return;
      G.resetting = true; localStorage.removeItem(G.SAVE_KEY); location.reload();
    };
  };

  // ------------------------------------------------------------ per-frame update
  let lastStat = 0;
  U.update = now => {
    const p = G.player, d = G.dirty;
    if (d.inv) { U.renderInv(); d.inv = false; d.magic = true; if (U.mode === 'bank') d.bank = true; if (U.mode === 'shop') U.renderShop(); if (U.mode === 'quest' || U.tab === 'quests') d.quests = true; }
    if (d.skills) { U.renderSkills(); d.skills = false; d.gear = true; }
    if (d.gear) { U.renderGear(); d.gear = false; }
    if (d.bank) { if (U.mode === 'bank') U.renderBank(); d.bank = false; }
    if (d.prayer && U.tab === 'prayer' && now - (U._lastPray || 0) > 250) { U._lastPray = now; U.renderPrayer(); d.prayer = false; }
    if (d.magic && U.tab === 'magic') { U.renderMagic(); d.magic = false; }
    if (d.quests) { if (U.tab === 'quests') U.renderQuests(); if (U.mode === 'quest') U.renderQuestGiver(); d.quests = false; }

    const max = G.maxHp();
    $('#hpfill').style.width = (p.hp / max * 100) + '%';
    $('#hptext').textContent = `${p.hp} / ${max} HP`;

    // close interfaces when walking away
    if (U.modalObj && G.cheb(p, U.modalObj) > 1) U.closeModal();

    // hover text
    if (U.mouse) {
      const R = G.R, tx = Math.floor((U.mouse.x / R.zoom + R.cam.x) / T), ty = Math.floor((U.mouse.y / R.zoom + R.cam.y) / T);
      U.hoverTile = { x: tx, y: ty };
      if (now - (U._lastHover || 0) > 80) {
        U._lastHover = now;
        const opts = U.optionsAt(U.mouse.x, U.mouse.y);
        $('#hover').innerHTML = opts.length ? (opts[0].html || esc(opts[0].label)) + (opts.length > 1 ? ` <span class="more">/ ${opts.length - 1} more option${opts.length > 2 ? 's' : ''}</span>` : '') : '';
      }
    }

    // events → xp drops
    const drops = $('#xpdrops');
    const merged = {};
    for (const ev of G.events) if (ev.type === 'xp') merged[ev.skill] = (merged[ev.skill] || 0) + ev.amt;
    if (G.events.some(ev => ev.type === 'xp')) {
      const el = document.createElement('div'); el.className = 'drop';
      el.innerHTML = Object.entries(merged).map(([s, a]) => `<span class="dk"><i>${G.SKILL_INFO[s].icon}</i>+${fmt(a)}</span>`).join('');
      drops.appendChild(el); setTimeout(() => el.remove(), 2000);
    }
    for (const ev of G.events) {
      if (ev.type === 'xp') continue;
      else if (ev.type === 'levelup') {
        const el = document.createElement('div'); el.className = 'lvlup';
        el.innerHTML = `${G.SKILL_INFO[ev.skill].icon} ${G.SKILL_INFO[ev.skill].name} level ${ev.level}!`;
        $('#viewport').appendChild(el); setTimeout(() => el.remove(), 2600);
      }
    }
    G.events.length = 0;
    while (drops.childNodes.length > 8) drops.removeChild(drops.firstChild);

    // bot pill + panel stats (throttled)
    if (now - lastStat > 400) {
      lastStat = now;
      const B = G.bot, pill = $('#botpill');
      pill.className = B.active ? (B.paused ? 'paused' : 'run') : '';
      pill.innerHTML = B.active
        ? `<span class="dot ${B.paused ? 'paused' : 'run'}"></span>${B.paused ? 'AUTO PAUSED' : 'AUTO'} · ${esc(B.describe(B.task))}<small>${esc(B.status)}</small>`
        : '<span class="dot"></span>Manual control <small>Open 🤖 to automate</small>';
      if (U.tab === 'auto') U.refreshAuto();
      if (U.mode === 'market') U.renderMarket();
      if (U.tab === 'gear') U.renderFoe();
      U.renderTracker();
      const cu = $('#catchup');
      if (G.backlog > G.TICK_MS * 20) { const pc = Math.max(0, Math.min(100, Math.round(100 - G.backlog / (G.backlogOf || G.backlog) * 100))); cu.classList.remove('hidden'); cu.innerHTML = `<b>Working out what you did while away…</b><i><u style="width:${pc}%"></u></i><span>${pc}% of ${fmtTime((G.backlogOf || G.backlog) / G.TICK_MS)}</span>`; }
      else cu.classList.add('hidden');
    }
  };
})();
