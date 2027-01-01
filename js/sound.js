'use strict';
// ---------------------------------------------------------------------------
// Sound effects and optional music, all made in the browser: there are no audio files.
// It only listens: nothing here changes game state. Options live in localStorage, so saves are unaffected.
// Phones refuse sound until the player taps, so the audio engine is not even created before the first tap, click or key.
// ---------------------------------------------------------------------------
(() => {
  const U = G.ui, KEY = 'idlemoor_sound', P = () => G.player;
  const O = { mute: false, sfx: true, music: false, sfxVol: 60, musicVol: 40 };
  try {
    const s = JSON.parse(localStorage.getItem(KEY)) || {};
    for (const k in O) if (typeof s[k] === typeof O[k]) O[k] = s[k];
  } catch (e) { /* nothing stored, or storage blocked */ }
  for (const k of ['sfxVol', 'musicVol']) O[k] = Math.max(0, Math.min(100, O[k] || 0));
  const S = G.sound = { opts: O, ctx: null, played: {} };   // played: how often each effect has sounded

  // ------------------------------------------------------------ the audio engine
  let ctx = null, sfxBus, musicBus, hiss, broken = false;
  const running = () => !!ctx && ctx.state === 'running';
  const wanted = () => !O.mute && (O.sfx || O.music);
  const gain = v => 2.2 * (v / 100) ** 2;   // the ear hears loudness on a curve
  function create() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) { broken = true; return; }
    try { ctx = S.ctx = new AC(); } catch (e) { broken = true; return; }
    const out = ctx.createDynamicsCompressor(); out.connect(ctx.destination);   // keeps many sounds at once from crackling
    sfxBus = ctx.createGain(); musicBus = ctx.createGain(); sfxBus.connect(out); musicBus.connect(out);
    hiss = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    levels(true);
  }
  function levels(now) {
    if (!ctx) return;
    const set = (bus, v) => now ? (bus.gain.value = v) : bus.gain.setTargetAtTime(v, ctx.currentTime, 0.04);
    set(sfxBus, O.mute || !O.sfx ? 0 : gain(O.sfxVol)); set(musicBus, O.mute || !O.music ? 0 : gain(O.musicVol));
  }
  // must be called from a tap, click or key press
  function wake() {
    if (broken || !wanted() || document.hidden) return Promise.resolve(false);
    if (!ctx) create();
    if (!ctx) return Promise.resolve(false);
    if (running()) return Promise.resolve(true);
    return Promise.resolve(ctx.resume()).then(running, () => false);
  }
  // kept for good, not just for the first tap: a phone call or the lock screen can stop the sound again
  for (const ev of ['touchend', 'pointerup', 'click', 'keydown']) document.addEventListener(ev, () => { if (!running()) wake(); }, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend().catch(() => {}); else wake();
  });

  // ------------------------------------------------------------ building blocks
  // a note that starts at f and can slide to `to`; a = attack, d = length, lp = low-pass filter
  function tone(bus, t, { f, to, type = 'sine', d = 0.2, v = 0.2, a = 0.005, lp }) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(d, a + 0.02));
    if (lp) { const q = ctx.createBiquadFilter(); q.type = 'lowpass'; q.frequency.value = lp; o.connect(q); q.connect(g); } else o.connect(g);
    g.connect(bus); o.start(t); o.stop(t + Math.max(d, a + 0.02) + 0.03);
  }
  function noise(bus, t, { f = 1000, to, q = 1, type = 'bandpass', d = 0.1, v = 0.2, a = 0.003 }) {
    const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = hiss; s.loop = true;
    b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(d, a + 0.02));
    s.connect(b); b.connect(g); g.connect(bus); s.start(t, Math.random() * 0.8); s.stop(t + Math.max(d, a + 0.02) + 0.03);
  }
  const hz = midi => 440 * 2 ** ((midi - 69) / 12);

  // ------------------------------------------------------------ effects: T plays a tone and N a burst of noise, `at` seconds from now; r is a small random pitch change
  const run = (T, notes, step, o) => notes.forEach((m, i) => T(i * step, Object.assign({ f: hz(m) }, o)));
  const FX = {
    tap: T => T(0, { f: 620, to: 480, type: 'triangle', d: 0.05, v: 0.12 }),
    chop: (T, N, r) => { N(0, { f: 900 * r, to: 350, q: 1.2, d: 0.09, v: 0.3 }); T(0, { f: 170 * r, to: 85, type: 'triangle', d: 0.11, v: 0.28 }); },
    mine: (T, N, r) => { N(0, { f: 3200 * r, q: 2, d: 0.05, v: 0.22 }); T(0, { f: 1240 * r, type: 'triangle', d: 0.13, v: 0.07 }); T(0, { f: 1890 * r, d: 0.09, v: 0.04 }); },
    anvil: (T, N, r) => { N(0, { f: 4200, q: 1, d: 0.03, v: 0.14 }); for (const [f, v] of [[830, 0.09], [1390, 0.07], [2270, 0.04]]) T(0, { f: f * r, d: 0.35, v }); },
    splash: (T, N, r) => { N(0, { f: 700 * r, to: 1900, q: 0.8, d: 0.28, v: 0.2, a: 0.03 }); T(0.07, { f: 420 * r, to: 880, d: 0.09, v: 0.09 }); },
    sizzle: (T, N, r) => N(0, { f: 5200 * r, to: 3200, q: 0.7, d: 0.5, v: 0.1, a: 0.04 }),
    fire: (T, N, r) => { N(0, { f: 400, to: 1600, q: 0.7, d: 0.5, v: 0.2, a: 0.08 }); for (let i = 0; i < 4; i++) N(0.12 + i * 0.09 * r, { f: 2600, q: 3, d: 0.02, v: 0.16 }); },
    craft: (T, N, r) => { for (const at of [0, 0.11]) { N(at, { f: 1500 * r, q: 2, d: 0.04, v: 0.16 }); T(at, { f: 320 * r, to: 210, type: 'triangle', d: 0.06, v: 0.14 }); } },
    gain: (T, N, r) => { T(0, { f: 520 * r, to: 780 * r, type: 'triangle', d: 0.09, v: 0.13 }); T(0.06, { f: 1040 * r, d: 0.1, v: 0.06 }); },
    rustle: (T, N, r) => { N(0, { f: 2400 * r, q: 0.8, d: 0.12, v: 0.12, a: 0.03 }); N(0.13, { f: 1800 * r, q: 0.8, d: 0.14, v: 0.1, a: 0.03 }); },
    dig: (T, N, r) => { N(0, { f: 420 * r, to: 900, q: 0.8, d: 0.2, v: 0.28, a: 0.03 }); T(0.02, { f: 110 * r, to: 70, type: 'triangle', d: 0.12, v: 0.2 }); },
    shimmer: (T, N, r) => [76, 83, 88].forEach((m, i) => T(i * 0.05, { f: hz(m) * r, d: 0.4, v: 0.05, a: 0.02 })),
    whoosh: (T, N, r) => N(0, { f: 500 * r, to: 1700, q: 1.2, d: 0.22, v: 0.16, a: 0.07 }),
    hit: (T, N, r) => { N(0, { f: 1700 * r, to: 500, q: 1, d: 0.07, v: 0.28 }); T(0, { f: 210 * r, to: 95, type: 'triangle', d: 0.1, v: 0.26 }); },
    miss: (T, N, r) => N(0, { f: 1300 * r, to: 2300, q: 2, d: 0.1, v: 0.09, a: 0.03 }),
    arrow: (T, N, r) => { T(0, { f: 300 * r, to: 140, type: 'triangle', d: 0.09, v: 0.2 }); N(0.02, { f: 2800 * r, to: 1200, q: 2, d: 0.14, v: 0.12 }); },
    spell: (T, N, r) => { T(0, { f: 380 * r, to: 1150 * r, type: 'triangle', d: 0.22, v: 0.12 }); N(0.04, { f: 1200, to: 3600, q: 2, d: 0.22, v: 0.08, a: 0.04 }); },
    hurt: (T, N, r) => { T(0, { f: 150 * r, to: 70, type: 'sawtooth', d: 0.13, v: 0.18, lp: 700 }); N(0, { f: 500 * r, q: 1, d: 0.06, v: 0.2 }); },
    kill: (T, N, r) => { T(0, { f: 260 * r, to: 60, type: 'triangle', d: 0.32, v: 0.24 }); N(0.05, { f: 600, to: 200, q: 0.8, d: 0.22, v: 0.16 }); },
    eat: (T, N, r) => { for (const at of [0, 0.13, 0.25]) N(at, { f: 1100 * r, q: 1.5, d: 0.05, v: 0.2 }); },
    drink: (T, N, r) => { for (let i = 0; i < 3; i++) T(i * 0.12, { f: (260 + i * 50) * r, to: (430 + i * 60) * r, d: 0.08, v: 0.16 }); },
    coins: (T, N, r) => { for (const [at, f] of [[0, 2350], [0.06, 2960], [0.11, 2630]]) T(at, { f: f * r, type: 'triangle', d: 0.13, v: 0.06 }); },
    teleport: (T, N) => { T(0, { f: 220, to: 1320, d: 0.6, v: 0.12, a: 0.1 }); T(0.05, { f: 330, to: 1980, type: 'triangle', d: 0.6, v: 0.05, a: 0.1 }); N(0, { f: 600, to: 4200, q: 1.5, d: 0.65, v: 0.08, a: 0.2 }); },
    chime: T => run(T, [79, 86], 0.1, { type: 'triangle', d: 0.35, v: 0.1 }),
    warn: T => run(T, [57, 52], 0.16, { type: 'triangle', d: 0.3, v: 0.16 }),
    level: T => { run(T, [62, 66, 69, 74], 0.1, { type: 'triangle', d: 0.4, v: 0.15 }); for (const m of [66, 69, 74]) T(0.42, { f: hz(m), d: 0.8, v: 0.07, a: 0.02 }); },
    quest: T => { run(T, [55, 62, 67, 71, 69, 74], 0.14, { type: 'triangle', d: 0.45, v: 0.15 }); for (const m of [55, 67, 71, 74, 79]) T(0.86, { f: hz(m), type: 'triangle', d: 1.5, v: 0.06, a: 0.03 }); },
    death: T => run(T, [62, 58, 55, 50], 0.24, { type: 'triangle', d: 0.6, v: 0.17 }),
  };
  const LONG = { level: 900, quest: 1800, death: 1100 };   // milestones: small sounds keep quiet under them (ms)
  const GAP = { tap: 40, coins: 120, chime: 700, warn: 700 }, lastAt = {};
  let hushUntil = 0;
  const play = S.play = name => {
    if (!O.sfx || O.mute || G.fastMode || !running()) return false;   // fastMode: catching up on time away
    const now = performance.now();
    if (now - (lastAt[name] || -1e9) < (GAP[name] || LONG[name] || 90)) return false;
    if (LONG[name]) hushUntil = now + LONG[name]; else if (now < hushUntil) return false;
    lastAt[name] = now; S.played[name] = (S.played[name] || 0) + 1;
    const t0 = ctx.currentTime + 0.005;
    FX[name]((at, o) => tone(sfxBus, t0 + at, o), (at, o) => noise(sfxBus, t0 + at, o), 0.94 + Math.random() * 0.12);
    return true;
  };

  // ------------------------------------------------------------ listening to the game
  const SKILL_FX = { woodcutting: 'gain', mining: 'gain', fishing: 'splash', cooking: 'sizzle', smithing: 'anvil', firemaking: 'fire', farming: 'rustle', hunter: 'rustle', thieving: 'coins', agility: 'whoosh',
    excavation: 'dig', channelling: 'shimmer', runecraft: 'shimmer', prayer: 'shimmer', sailing: 'splash', crafting: 'craft', fletching: 'craft', construction: 'craft', herblore: 'craft', tinkering: 'craft' };
  let seen = 0, beat = 0;
  function watch(now) {
    const p = P(), m = p.lastFoe && p.lastFoe.m;
    if (G.events.some(e => e.type === 'levelup')) play('level');
    for (const e of G.events) if (e.type === 'xp' && SKILL_FX[e.skill]) play(SKILL_FX[e.skill]);
    // combat: the number that pops up over a fighter is the blow landing
    let newest = seen;
    for (const s of (m && m.splats) || []) if (s.t > seen) { newest = Math.max(newest, s.t); const w = G.bonuses().type; play(w === 'ranged' ? 'arrow' : w === 'magic' ? 'spell' : s.hit && s.amt ? 'hit' : 'miss'); }
    for (const s of p.splats) if (s.t > seen) { newest = Math.max(newest, s.t); play(s.hit && s.amt ? 'hurt' : 'miss'); }
    seen = newest;
    // axe, pickaxe and hammer: every second swing, in time with the drawing (playerLook in render.js)
    const a = p.action, o = a && a.obj;
    const tool = !o || !a.started || p.path.length || G.cheb(p, o) !== 1 ? null : a.type === 'gather' ? { tree: 'chop', rock: 'mine' }[o.kind] : a.type === 'station' && a.recipe && a.recipe.station === 'anvil' ? 'anvil' : null;
    if (tool) { const b = Math.floor((now / (tool === 'anvil' ? 110 : 130) - Math.PI / 2) / (4 * Math.PI)); if (b !== beat) { beat = b; play(tool); } }
  }
  const update = U.update;
  let failed = false;
  U.update = now => {   // before the original, which empties G.events
    if (running() && !failed) try { watch(now); } catch (e) { failed = true; console.error(e); }
    update(now);
  };
  const after = (obj, fn, name) => { const was = obj[fn]; obj[fn] = (...args) => { const r = was(...args); if (r !== false) play(name); return r; }; };
  after(G, 'eat', 'eat'); after(G, 'drink', 'drink'); after(G, 'killCredit', 'kill'); after(G, 'castTeleport', 'teleport'); after(G, 'lodeTeleport', 'teleport'); after(U, 'questComplete', 'quest');
  for (const fn of ['buy', 'sell']) { const was = U[fn]; U[fn] = (...args) => { const c = P().coins, r = was(...args); if (P().coins !== c) play('coins'); return r; }; }
  const msg = G.msg;
  G.msg = (t, cls) => {
    msg(t, cls);
    if (cls === 'bad') play(/you are dead/.test(t) ? 'death' : 'warn');
    else if (cls === 'lvl' && !/^(Congratulations|Quest complete)/.test(t)) play('chime');   // those two have their own tunes
  };
  document.addEventListener('click', e => { if (e.target.closest && e.target.closest('button, .mi, .chk')) play('tap'); }, true);

  // ------------------------------------------------------------ music: a slow, endless tune made up as it goes, with its own key and pace in each land
  // root = MIDI note, scale = steps above it, chords = scale degrees, beat = seconds
  const MAJ = [0, 2, 4, 5, 7, 9, 11], MIN = [0, 2, 3, 5, 7, 8, 10], DOR = [0, 2, 3, 5, 7, 9, 10], LYD = [0, 2, 4, 6, 7, 9, 11], MIX = [0, 2, 4, 5, 7, 9, 10];
  const MOODS = {
    old: { root: 50, scale: MAJ, chords: [0, 5, 3, 4], beat: 0.62 }, farrow: { root: 55, scale: MIX, chords: [0, 6, 3, 0], beat: 0.56 },
    eldrenn: { root: 53, scale: LYD, chords: [0, 1, 5, 4], beat: 0.66 }, thalvaren: { root: 52, scale: DOR, chords: [0, 3, 6, 0], beat: 0.72 },
    solmarch: { root: 57, scale: MIX, chords: [0, 4, 6, 3], beat: 0.58 }, rimewild: { root: 48, scale: MIN, chords: [0, 5, 2, 6], beat: 0.84 },
    sunder: { root: 47, scale: MIN, chords: [0, 3, 5, 0], beat: 0.8 }, sea: { root: 50, scale: DOR, chords: [0, 6, 3, 4], beat: 0.76 },
  };
  let nextAt = 0, step = 0, mood = null, mel = 4;
  function bar8(t) {   // one beat of an eight-beat bar
    const i = step % 8, bar = Math.floor(step / 8);
    if (i === 0) { const land = G.tasks.here(); mood = MOODS[land] || MOODS.sea; S.mood = MOODS[land] ? land : 'sea'; }   // change key only between bars
    const M = mood, deg = d => hz(M.root + M.scale[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7));
    const c = M.chords[bar % 4], h = G.dayPhase(), night = h < 0.22 || h > 0.8;
    if (i === 0) {
      tone(musicBus, t, { f: deg(c - 7), type: 'triangle', d: M.beat * 7, v: 0.2, a: 0.08, lp: 500 });
      for (const k of [0, 2, 4]) tone(musicBus, t, { f: deg(c + k), type: 'triangle', d: M.beat * 9, v: 0.075, a: M.beat * 1.5, lp: 900 });
    }
    if (i % 2 === 0 || Math.random() < 0.3) tone(musicBus, t, { f: deg(c + [0, 4, 2, 7][(i >> 1) % 4] + 7), d: M.beat * 1.8, v: 0.06, a: 0.01 });   // plucked chord
    if (bar % 4 !== 3 && Math.random() < (night ? 0.28 : 0.46)) {   // the tune wanders in small steps, and lands on the chord at the start of a bar
      mel = Math.max(1, Math.min(11, mel + [-2, -1, -1, 1, 1, 2][Math.floor(Math.random() * 6)]));
      if (i === 0) mel = c + [2, 4][Math.floor(Math.random() * 2)];
      const f = deg(mel + (night ? 0 : 7));
      tone(musicBus, t, { f, type: 'triangle', d: M.beat * 2.4, v: 0.12, a: 0.02, lp: 2200 });
      tone(musicBus, t + M.beat * 0.75, { f, d: M.beat * 2, v: 0.03, a: 0.02 });   // a soft echo
    }
    step++;
    return M.beat;
  }
  setInterval(() => {
    if (!O.music || O.mute || !running() || !P()) return;
    const t = ctx.currentTime;
    if (nextAt < t) nextAt = t + 0.1;
    while (nextAt < t + 0.8) { nextAt += bar8(nextAt); S.beats = step; }
  }, 200);

  // ------------------------------------------------------------ options: the Settings tab (ui.js) and the 🔊 button by the minimap
  const btn = document.createElement('button');
  btn.id = 'opensound';
  const sync = () => {
    btn.textContent = O.mute ? '🔇' : '🔊'; btn.title = O.mute ? 'Turn sound on' : 'Mute all sound'; btn.setAttribute('aria-label', btn.title); btn.setAttribute('aria-pressed', O.mute);
    document.querySelectorAll('.s-snd').forEach(el => { const v = O[el.dataset.k]; if (el.type === 'checkbox') el.checked = v; else el.value = v; });
  };
  S.set = (k, v) => {
    O[k] = v; sync(); levels();
    try { localStorage.setItem(KEY, JSON.stringify(O)); } catch (e) { /* storage full or blocked */ }
    wake().then(ok => { if (ok && k !== 'music' && k !== 'musicVol') play(k === 'mute' ? 'tap' : 'gain'); });   // let the player hear the change
  };
  btn.onclick = () => S.set('mute', !O.mute);
  const mw = document.getElementById('miniwrap'); if (mw) mw.appendChild(btn);
  sync();
})();
