'use strict';
// ---------------------------------------------------------------------------
// First steps: a short tutorial for a new character. Walk, gather, bank,
// put on gear, fight, then hand over to the autopilot. Each step finishes when you really do it. It can be
// skipped at any time and replayed from Settings. State: player.tut =
// { v: 2, s: step, n: logs cut, b: logs banked when it began, g: 1 once the shield
// was handed over }, or null when over. Saves without v have the older, shorter list.
// ---------------------------------------------------------------------------
(function () {
  const U = G.ui, B = G.bot, R = G.R, T = G.TILE, P = () => G.player;
  const NEED = 3, MOVE = 0, GATHER = 1, BANK = 2, GEAR = 3, FIGHT = 4, AUTO = 5, DONE = 6;
  const OLD = [GATHER, BANK, FIGHT, AUTO, DONE];   // where each step of the older list is now
  const LOGS = Object.values(G.TREES).map(t => t.log);
  const coarse = window.matchMedia('(pointer: coarse)'), small = window.matchMedia('(max-width: 700px)');
  const sum = f => LOGS.reduce((a, id) => a + (f(id) || 0), 0);
  const banked = () => sum(id => P().bank[id]);
  const carried = () => sum(id => G.invCount(id) + (G.boxes().wood[id] || 0));

  const TU = G.tutorial = {
    fresh: () => ({ v: 2, s: MOVE, n: 0, b: 0, g: 0 }),
    // saves from before the tutorial have none: those players already know the game
    load: t => {
      if (!t || typeof t !== 'object') return null;
      const s = t.v === 2 ? t.s : OLD[t.s];
      return s >= 0 && s <= DONE ? { v: 2, s: s | 0, n: Math.max(0, t.n | 0), b: Math.max(0, t.b | 0), g: t.g ? 1 : 0 } : null;
    },
    start: () => { spot = null; P().tut = Object.assign(TU.fresh(), { b: banked() }); draw(); },
    end: () => { P().tut = null; draw(); },
  };
  const go = s => { P().tut.s = s; if (s < DONE) G.msg(`First steps: ${s} of ${DONE} done.`, 'lvl'); draw(); };

  const onGain = G.onGain;
  G.onGain = (id, q) => { onGain(id, q); const t = P().tut; if (t && t.s <= GATHER && LOGS.includes(id)) t.n += q; };
  const killCredit = G.killCredit;
  G.killCredit = type => { killCredit(type); const t = P().tut; if (t && t.s === FIGHT) go(AUTO); };

  // ------------------------------------------------------------ the gear step: a shield to put on
  const isShield = id => G.ITEMS[id].slot === 'shield' && !G.canEquip(G.ITEMS[id]);
  const shieldSlot = () => P().inv.findIndex(x => x && isShield(x.id));
  const shieldBanked = () => Object.keys(P().bank).find(id => P().bank[id] > 0 && isShield(id));
  const handsFull = () => { const e = P().equip; return e.shield || (e.weapon && G.ITEMS[e.weapon].twoHanded); };
  const gearStep = t => {
    if (handsFull()) { go(FIGHT); return; }
    if (shieldSlot() >= 0) { t.g = 1; return; }
    if (!t.g) {
      if (!G.invFree()) return;   // the card asks for a free space
      const id = shieldBanked();
      if (id) G.withdraw(id); else G.invAdd('bronze_shield');
      t.g = 1; G.msg(`A ${G.ITEMS[id || 'bronze_shield'].name.toLowerCase()} has been put in your bag.`);
    } else if (!shieldBanked()) go(FIGHT);   // dropped or sold: carry on without it
  };

  // ------------------------------------------------------------ where to go: a patch of ground, a tree, a bank or an easy monster
  let spot = null;
  const findSpot = () => {   // a few steps away, on the side of the nearest tree. On a phone the world view is wider than it is high, so a spot to the left or right comes first there
    const p = P(), tree = B.nearestObj(o => o.kind === 'tree' && !o.depleted) || p; let best = null, bd = Infinity;
    for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
      const x = p.x + dx, y = p.y + dy;
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== 4 || !G.walkable(x, y)) continue;
      const d = Math.hypot(tree.x - x, tree.y - y) + (small.matches && Math.abs(dy) > 2 ? 1000 : 0); if (d >= bd) continue;
      const path = G.findPath(p.x, p.y, x, y, false);
      if (path && path.length <= 8) { bd = d; best = { x, y, ground: true }; }
    }
    return best;
  };
  const easyFoe = () => {
    const p = P(), max = Math.max(3, G.combatLevel()), comp = G.comp[p.y * G.W + p.x]; let best = null, bd = Infinity;
    for (const m of G.monsters) {
      if (m.dead || m.d.boss || m.d.aggressive || m.d.lvl > max || G.comp[m.y * G.W + m.x] !== comp) continue;
      const d = Math.hypot(m.x - p.x, m.y - p.y); if (d < bd) { bd = d; best = m; }
    }
    return best;
  };
  let target = null, targetStep = -1, targetAt = 0;
  const findTarget = now => {
    const s = P().tut.s;
    if (s === targetStep && now - targetAt < 1000) return;
    targetStep = s; targetAt = now;
    const a = P().action, busy = a && (a.obj || a.mon);   // keep pointing at the one you're already on
    if (s === MOVE) target = spot || (spot = findSpot());
    else if (s === GATHER) target = busy && busy.kind === 'tree' && !busy.depleted ? busy : B.nearestObj(o => o.kind === 'tree' && !o.depleted && G.TREES[o.type].lvl <= G.lvl('woodcutting'));
    else if (s === BANK || (s === GEAR && shieldSlot() < 0)) target = B.nearestObj(o => o.kind === 'bank');
    else if (s === FIGHT) target = a && a.mon && !a.mon.dead ? a.mon : easyFoe();
    else target = null;
  };
  G.tutorialTarget = () => P() && P().tut && P().tut.s < AUTO ? target : null;   // the minimap arrow (questtrack.js) points here too

  // a bobbing arrow over the target in the world
  const overlays = R.drawOverlays;
  R.drawOverlays = ctx => {
    if (overlays) overlays(ctx);
    const t = G.tutorialTarget(); if (!t || t.dead || t.depleted) return;
    const x = (t.rx === undefined ? t.x : t.rx) * T + T / 2, y = (t.ry === undefined ? t.y : t.ry) * T - (t.kind ? 26 : 8) + Math.sin(performance.now() / 200) * 3;
    ctx.save();
    if (t.ground) { ctx.lineWidth = 2; ctx.strokeStyle = '#ffd23a'; ctx.strokeRect(t.x * T + 2, t.y * T + 2, T - 4, T - 4); }
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 8, y - 11); ctx.lineTo(x + 8, y - 11); ctx.closePath();
    ctx.lineJoin = 'round'; ctx.lineWidth = 3; ctx.strokeStyle = '#000'; ctx.stroke(); ctx.fillStyle = '#ffd23a'; ctx.fill();
    ctx.restore();
  };

  // ------------------------------------------------------------ the card: over the game view, or in the side panel on a phone
  const box = document.createElement('div'); box.id = 'tutor'; box.className = 'hidden'; box.setAttribute('aria-live', 'polite');
  let at = '';
  const place = () => {   // on a phone the open bank covers the side panel, so the card moves into its window
    const to = !small.matches ? 'view' : U.mode === 'bank' ? 'bank' : 'side'; if (to === at) return;
    document.getElementById('hpbar').style.marginBottom = to === 'bank' && at === 'side' && box.offsetHeight ? box.offsetHeight + 8 + 'px' : '';   // keep the bag where it was, clear of the bank window
    at = to;
    if (to === 'view') document.getElementById('viewport').appendChild(box);
    else document.querySelector(to === 'bank' ? '#modal .head' : '#hpbar').after(box);
  };
  place(); small.addEventListener('change', place);

  const STEPS = [
    (t, tap) => ['👣 Walk', `${tap} the ground to walk there. Go to the square under the yellow arrow. The small map shows the way too.`, 'Walk there'],
    (t, tap) => ['🪓 Gather', `${tap} a tree to chop it. The yellow arrow shows the nearest one. <b>Logs: ${Math.min(t.n, NEED)}/${NEED}</b>`, 'Chop the nearest tree'],
    (t, tap) => ['🏦 Bank', U.mode === 'bank' ? `Now ${tap.toLowerCase()} the glowing logs in your bag until they are all stored, then close the bank. Keep your tools and food.`
      : `Your bag holds 28 items, so store things often. ${tap} the bank, then ${tap.toLowerCase()} the logs in your bag to store them.`, U.mode === 'bank' ? '' : 'Go to the bank'],
    (t, tap) => ['🛡️ Gear up', U.mode === 'bank' ? 'Close the bank first. While it is open, your bag is for storing things.'
      : shieldSlot() >= 0 ? (U.tab === 'inv' ? `${tap} the glowing shield in your bag to put it on. Worn gear makes you hit harder or get hurt less.` : 'There is a shield in your bag. Open the 🎒 tab to put it on.')
      : t.g ? `Your shield is in the bank. Take it out, then ${tap.toLowerCase()} it in your bag to put it on.`
      : 'Your bag is full. Store or drop something to make room for a shield.',
      U.mode === 'bank' ? 'Close the bank' : shieldSlot() >= 0 ? (U.tab === 'inv' ? '' : 'Open the 🎒 tab') : 'Go to the bank'],
    (t, tap) => ['⚔️ Fight', `${tap} an easy monster to attack it. You keep hitting until it falls. If your health gets low, eat some food from your bag.`, 'Attack the nearest one'],
    () => ['🤖 Autopilot', U.tab === 'auto' ? 'Pick any task, or keep the one shown, and press <b>Start now</b>. Your character gathers, fights and banks alone, even while you are away.'
      : 'Now let your character do all that alone. Open the 🤖 tab.', U.tab === 'auto' ? '' : 'Open the 🤖 tab'],
    (t, tap) => ['🎉 That is the loop!', `Gather, bank, fight, level up, then travel further out. Next, ${tap.toLowerCase()} someone with a gold <b>!</b> for a quest, or set a goal with 🎯.`, ''],
  ];
  const act = () => {
    const s = P().tut.s;
    if (s === AUTO) { U.showTab('auto'); draw(); return; }
    if (s === GEAR && U.mode === 'bank') { U.closeModal(); U.showTab('inv'); draw(); return; }
    if (s === GEAR && shieldSlot() >= 0) { U.showTab('inv'); draw(); return; }
    targetAt = -1e9; findTarget(performance.now());
    if (!target) { G.msg('There is nothing suitable nearby. Head back towards a town and try again.', 'bad'); return; }
    U.manual();
    if (s === BANK || s === GEAR) U.showTab('inv');
    if (s === MOVE) G.walkTo(target.x, target.y); else if (s === FIGHT) G.attack(target); else G.interact(target);
  };
  box.addEventListener('mousedown', e => e.stopPropagation());
  box.addEventListener('click', e => {
    const b = e.target.closest('[data-tu]'); if (!b || !P().tut) return;
    if (b.dataset.tu === 'go') act(); else TU.end();
  });

  let html = '';
  const draw = () => {
    const t = P() && P().tut;
    box.classList.toggle('hidden', !t);
    place();
    const auto = !!t && t.s === AUTO, worn = t && t.s === GEAR && U.mode !== 'bank' ? shieldSlot() : -1;
    const store = !!t && t.s === BANK && U.mode === 'bank', inv = P() ? P().inv : [];
    document.querySelector('#tabs [data-tab="auto"]').classList.toggle('tu-glow', auto && U.tab !== 'auto');
    const st = document.getElementById('a-start'); if (st) st.classList.toggle('tu-glow', auto);
    [...document.getElementById('inv').children].forEach((el, i) => el.classList.toggle('tu-glow', i === worn || (store && !!inv[i] && LOGS.includes(inv[i].id))));
    document.querySelector('#tabs [data-tab="inv"]').classList.toggle('tu-glow', worn >= 0 && U.tab !== 'inv');
    if (!t) return;
    const [title, text, btn] = STEPS[t.s](t, coarse.matches || small.matches ? 'Tap' : 'Click');
    const h = `<div class="tu-head"><b>${title}</b><span>${t.s < DONE ? `${t.s + 1} of ${DONE}` : ''}</span></div><div>${text}</div>
      <div class="tu-btns">${btn ? `<button class="tu-go" data-tu="go">${btn}</button>` : ''}<button data-tu="end">${t.s < DONE ? 'Skip tutorial' : 'Done'}</button></div>`;
    if (h !== html) { html = h; box.innerHTML = h; }   // only when it changed, so a press is never lost
  };

  setInterval(() => {
    const t = P() && P().tut; if (!t || document.hidden || G.backlog > G.TICK_MS * 20) return;
    if (t.s === MOVE && spot) { const d = G.cheb(P(), spot); if (d <= 1 || d >= 10) go(GATHER); }   // there, or off exploring already
    else if (t.s === GATHER && t.n >= NEED) go(BANK);
    else if (t.s === BANK && banked() > t.b && !carried()) go(GEAR);
    else if (t.s === BANK && !carried()) { t.s = GATHER; t.n = 0; t.b = banked(); }   // the logs were dropped or used: cut some more
    else if (t.s === GEAR) gearStep(t);
    else if (t.s === AUTO && B.active && !B.paused) go(DONE);
    findTarget(performance.now()); draw();
  }, 250);

  document.addEventListener('click', e => { if (e.target.closest && e.target.closest('#s-tutorial')) TU.start(); });
})();
