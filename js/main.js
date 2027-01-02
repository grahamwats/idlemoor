'use strict';
// ---------------------------------------------------------------------------
// Boot + main loop. Fixed-timestep ticks with a time-budgeted catch-up, so the
// bot keeps working while the tab is hidden (and offline, from the save time).
// Long gaps are worked out from averages (offline.js) rather than played tick by tick.
// ---------------------------------------------------------------------------
(function () {
  const MAX_BACKLOG = 8 * 3600 * 1000;
  const COVER = 20;   // more ticks than this still to catch up on: show the progress screen instead of the world
  let last = performance.now(), acc = 0, snap = null, snapMs = 0, job = null;
  G.backlog = 0;

  function botRunning() { return G.bot.active && !G.bot.paused; }

  function pump() {
    const now = performance.now();
    acc += (now - last) * (G.speed || 1); last = now;   // speed buttons: 1× to 10× game time
    // without an active bot there's nothing worth simulating while away
    if (!botRunning() && acc > 2000 * (G.speed || 1)) acc = 2000 * (G.speed || 1);
    acc = Math.min(acc, MAX_BACKLOG);
    const bulk = acc > G.TICK_MS * 6;
    if (bulk && !snap && acc > 60000) {
      snap = { skills: Object.assign({}, G.player.skills), gained: Object.assign({}, G.bot.stats ? G.bot.stats.gained : {}),
        trips: G.bot.stats ? G.bot.stats.trips : 0, kills: G.bot.stats ? G.bot.stats.kills : 0, log: G.clog.fresh.length, pets: G.pets.fresh.length, tasks: G.tasks.fresh.length, slay: G.player.slay.earned, slayRow: G.player.slay.done };
      snapMs = acc;
    }
    G.fastMode = bulk;
    const t0 = performance.now(), budget = document.hidden ? 250 : acc > G.TICK_MS * COVER ? 120 : 30;
    if (!job && botRunning() && acc > G.TICK_MS * G.offline.FROM) job = G.offline.plan(() => acc / G.TICK_MS);
    while (acc >= G.TICK_MS) {
      const j = job && job.next();
      if (j && !j.done) acc -= j.value * G.TICK_MS;
      else { job = null; if (!botRunning()) acc = Math.min(acc, 2000 * (G.speed || 1)); G.step(); acc -= G.TICK_MS; }   // the bot finished or stopped: nothing left to work out
      if (performance.now() - t0 > budget) break;
    }
    G.fastMode = false;
    G.backlog = acc; G.backlogOf = snap ? snapMs : acc;
    if (snap && acc < G.TICK_MS * 6) {
      if (snapMs > 60000) G.ui.showAwaySummary(snap, snapMs);
      snap = null;
    }
  }

  // schedule the next frame first, so one drawing error can never freeze the whole game
  let lastErr = '';
  function frame() {
    requestAnimationFrame(frame);
    try {
      pump();
      const now = performance.now();
      const alpha = G.backlog >= G.TICK_MS ? 1 : G.backlog / G.TICK_MS;
      if (G.backlog <= G.TICK_MS * COVER) G.R.draw(alpha, now);
      G.ui.update(now);
    } catch (e) {
      if (String(e) !== lastErr) { lastErr = String(e); console.error(e); }
    }
  }

  function boot() {
    G.buildWorld();
    G.addBossSpawns(); G.addHuntTiers(); G.addQuestGivers(); G.addLoreSites(); G.ship.addShipwright();
    const save = G.load();
    setTimeout(() => { for (const r of G.ROUTES) if (r.path === undefined) r.path = G.seaPath(G.DOCKS[r.a].sea, G.DOCKS[r.b].sea); G.ship.finds(); }, 1500);
    if (!save) G.newPlayer();
    G.spawnMonsters();

    if (save && save.bot) {
      const B = G.bot;
      B.queue = Array.isArray(save.bot.queue) ? save.bot.queue.filter(q => q && q.kind) : [];
      B.loop = !!save.bot.loop; B.useLodes = save.bot.useLodes !== false; B.autoGear = save.bot.autoGear !== false;
      B.qi = save.bot.active && typeof save.bot.qi === 'number' && save.bot.qi < B.queue.length ? save.bot.qi : -1;
    }
    if (save && save.bot && save.bot.active && save.bot.task) {
      const B = G.bot;
      B.task = save.bot.task; B.active = true; B.paused = !!save.bot.paused; B.state = 'work';
      B.stats = save.bot.stats || B.newStats(); B.prep = +save.bot.prep || 0;
      B.status = B.paused ? 'Paused — you have control' : 'Resuming…';
      if (B.validate(B.task)) { B.active = false; B.status = 'Idle'; }
    }

    G.R.init(document.getElementById('game'), document.getElementById('minimap'));
    G.ui.init();
    G.map.init();
    document.getElementById('openmap').onclick = () => G.map.show_();

    G.msg('Welcome to Idlemoor!', 'lvl');
    if (!save) {
      G.msg(window.matchMedia('(pointer: coarse)').matches ? 'Tap to walk and interact; hold for more options.' : 'Left-click to walk and interact; right-click for more options.');
      G.msg('Open the 🤖 tab to put your character on autopilot — it will gather, fight and bank on its own.');
      G.msg('Press M (or the 🗺️ button) to open the world map.');
      G.msg('Idlemoor is in the middle of a big world: danger and resource tiers rise the further you travel. Start with the pines, copper and tin near town.');
    } else G.msg('Your progress has been loaded.');
    if (save && save.newSkills) G.msg('New skills have arrived: Ranged, Prayer, Magic, Runecraft, Construction, Agility, Herblore, Thieving, Crafting, Fletching, Slayer, Hunter, Firemaking, Farming and Sailing! A starter kit is waiting in your bank. Board boats at any dock ⚓.', 'lvl');
    if (save && save.loreSkills) G.msg('Three new skills have arrived: Channelling 🔮, Excavation 🏺 and Tinkering ⚙️! Look for glimmers and dig sites outside every town, and a tinker\'s bench inside. A trowel is waiting in your bank.', 'lvl');
    if (save && save.newLog) { const t = G.clog.total(); G.msg(`A collection log has arrived 🏆! ${t.have} of ${t.all} entries were filled in from your quests and what you own. Open it with the 🏆 button or the C key.`, 'lvl'); }
    if (save && save.newMaps) G.msg('Treasure maps have arrived 🗺️! Monsters and gathering sometimes turn up a weathered map. Read it, follow its steps, and dig.', 'lvl');
    if (save && save.newTasks) { const t = G.tasks.total(); G.msg(`Region tasks have arrived 🚩! Every land has a list, with a local perk for each tier. ${t.have} of ${t.all} are done already. Open them with the 🚩 button or the T key.`, 'lvl'); }
    if (save && save.movedWorld) G.msg('The world has grown! You arrive in Idlemoor with your levels, items and bank intact. Open the map (M) to explore.', 'lvl');

    // offline progress
    if (save && botRunning() && G.offlineEnabled !== false && save.savedAt) {
      const away = Math.min(MAX_BACKLOG, Date.now() - save.savedAt);
      if (away > 5000) { acc += away; G.backlog = acc; G.msg(`Your character kept working while you were away (${G.ui.fmtTime(away / G.TICK_MS)}).`, 'bot'); }
    }

    setInterval(() => { if (document.hidden) pump(); }, 1000);
    setInterval(() => { if (!G.resetting) G.save(); }, 10000);   // not over a save that is just being loaded
    document.addEventListener('visibilitychange', () => { if (!G.resetting) G.save(); });
    window.addEventListener('beforeunload', () => { if (!G.resetting) G.save(); });
    requestAnimationFrame(frame);
  }
  window.addEventListener('load', boot);
})();
