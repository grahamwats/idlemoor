'use strict';
// ---------------------------------------------------------------------------
// First steps: a short tutorial for a new character. Gather, bank, fight, then
// hand over to the autopilot. Each step finishes when you really do it. It can be
// skipped at any time and replayed from Settings. State: player.tut =
// { s: step, n: logs cut, b: logs banked when it began }, or null when over.
// ---------------------------------------------------------------------------
(function () {
  const U = G.ui, B = G.bot, R = G.R, T = G.TILE, P = () => G.player;
  const NEED = 3, DONE = 4;
  const LOGS = Object.values(G.TREES).map(t => t.log);
  const coarse = window.matchMedia('(pointer: coarse)'), small = window.matchMedia('(max-width: 700px)');
  const sum = f => LOGS.reduce((a, id) => a + (f(id) || 0), 0);
  const banked = () => sum(id => P().bank[id]);
  const carried = () => sum(id => G.invCount(id) + (G.boxes().wood[id] || 0));

  const TU = G.tutorial = {
    fresh: () => ({ s: 0, n: 0, b: 0 }),
    // saves from before the tutorial have none: those players already know the game
    load: t => t && typeof t === 'object' && t.s >= 0 && t.s <= DONE ? { s: t.s | 0, n: Math.max(0, t.n | 0), b: Math.max(0, t.b | 0) } : null,
    start: () => { P().tut = { s: 0, n: 0, b: banked() }; draw(); },
    end: () => { P().tut = null; draw(); },
  };
  const go = s => { P().tut.s = s; if (s < DONE) G.msg(`First steps: ${s} of ${DONE} done.`, 'lvl'); draw(); };

  const onGain = G.onGain;
  G.onGain = (id, q) => { onGain(id, q); const t = P().tut; if (t && t.s === 0 && LOGS.includes(id)) t.n += q; };
  const killCredit = G.killCredit;
  G.killCredit = type => { killCredit(type); const t = P().tut; if (t && t.s === 2) go(3); };

  // ------------------------------------------------------------ where to go: a tree, a bank or an easy monster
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
    if (s === 0) target = busy && busy.kind === 'tree' && !busy.depleted ? busy : B.nearestObj(o => o.kind === 'tree' && !o.depleted && G.TREES[o.type].lvl <= G.lvl('woodcutting'));
    else if (s === 1) target = B.nearestObj(o => o.kind === 'bank');
    else if (s === 2) target = a && a.mon && !a.mon.dead ? a.mon : easyFoe();
    else target = null;
  };
  G.tutorialTarget = () => P() && P().tut && P().tut.s < 3 ? target : null;   // the minimap arrow (questtrack.js) points here too

  // a bobbing arrow over the target in the world
  const overlays = R.drawOverlays;
  R.drawOverlays = ctx => {
    if (overlays) overlays(ctx);
    const t = G.tutorialTarget(); if (!t || t.dead || t.depleted) return;
    const x = (t.rx === undefined ? t.x : t.rx) * T + T / 2, y = (t.ry === undefined ? t.y : t.ry) * T - (t.kind ? 26 : 8) + Math.sin(performance.now() / 200) * 3;
    ctx.save();
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 8, y - 11); ctx.lineTo(x + 8, y - 11); ctx.closePath();
    ctx.lineJoin = 'round'; ctx.lineWidth = 3; ctx.strokeStyle = '#000'; ctx.stroke(); ctx.fillStyle = '#ffd23a'; ctx.fill();
    ctx.restore();
  };

  // ------------------------------------------------------------ the card: over the game view, or in the side panel on a phone
  const box = document.createElement('div'); box.id = 'tutor'; box.className = 'hidden'; box.setAttribute('aria-live', 'polite');
  const place = () => { if (small.matches) document.getElementById('hpbar').after(box); else document.getElementById('viewport').appendChild(box); };
  place(); small.addEventListener('change', place);

  const STEPS = [
    (t, tap) => ['🪓 Gather', `${tap} a tree to chop it. The yellow arrow shows the nearest one. <b>Logs: ${Math.min(t.n, NEED)}/${NEED}</b>`, 'Chop the nearest tree'],
    (t, tap) => ['🏦 Bank', U.mode === 'bank' ? `Now ${tap.toLowerCase()} the logs in your bag 🎒 until they are all stored, then close the bank. Keep your tools and food.`
      : `Your bag holds 28 items, so store things often. ${tap} the bank, then ${tap.toLowerCase()} the logs in your bag to store them.`, U.mode === 'bank' ? '' : 'Go to the bank'],
    (t, tap) => ['⚔️ Fight', `${tap} an easy monster to attack it. You keep hitting until it falls. If your health gets low, eat some food from your bag.`, 'Attack the nearest one'],
    () => ['🤖 Autopilot', U.tab === 'auto' ? 'Pick any task, or keep the one shown, and press <b>Start now</b>. Your character gathers, fights and banks alone, even while you are away.'
      : 'Now let your character do all that alone. Open the 🤖 tab.', U.tab === 'auto' ? '' : 'Open the 🤖 tab'],
    (t, tap) => ['🎉 That is the loop!', `Gather, bank, fight, level up, then travel further out. Next, ${tap.toLowerCase()} someone with a gold <b>!</b> for a quest, or set a goal with 🎯.`, ''],
  ];
  const act = () => {
    const s = P().tut.s;
    if (s === 3) { U.showTab('auto'); draw(); return; }
    targetAt = -1e9; findTarget(performance.now());
    if (!target) { G.msg('There is nothing suitable nearby. Head back towards a town and try again.', 'bad'); return; }
    U.manual();
    if (s === 1) U.showTab('inv');
    if (s === 2) G.attack(target); else G.interact(target);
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
    const auto = !!t && t.s === 3;
    document.querySelector('#tabs [data-tab="auto"]').classList.toggle('tu-glow', auto && U.tab !== 'auto');
    const st = document.getElementById('a-start'); if (st) st.classList.toggle('tu-glow', auto);
    if (!t) return;
    const [title, text, btn] = STEPS[t.s](t, coarse.matches || small.matches ? 'Tap' : 'Click');
    const h = `<div class="tu-head"><b>${title}</b><span>${t.s < DONE ? `${t.s + 1} of ${DONE}` : ''}</span></div><div>${text}</div>
      <div class="tu-btns">${btn ? `<button class="tu-go" data-tu="go">${btn}</button>` : ''}<button data-tu="end">${t.s < DONE ? 'Skip tutorial' : 'Done'}</button></div>`;
    if (h !== html) { html = h; box.innerHTML = h; }   // only when it changed, so a press is never lost
  };

  setInterval(() => {
    const t = P() && P().tut; if (!t || document.hidden || G.backlog > G.TICK_MS * 20) return;
    if (t.s === 0 && t.n >= NEED) go(1);
    else if (t.s === 1 && banked() > t.b && !carried()) go(2);
    else if (t.s === 1 && !carried()) { t.s = 0; t.n = 0; t.b = banked(); }   // the logs were dropped or used: cut some more
    else if (t.s === 3 && B.active && !B.paused) go(DONE);
    findTarget(performance.now()); draw();
  }, 250);

  document.addEventListener('click', e => { if (e.target.closest && e.target.closest('#s-tutorial')) TU.start(); });
})();
