'use strict';
// ---------------------------------------------------------------------------
// Companions: one rare little friend for each boss and each gathering skill. The one you
// choose walks behind you and says a line now and then. They are only company: they are
// not items, give no bonus, never block or fight, and can't be lost, sold or traded.
// Each boss kill, or each success in a gathering skill, has one flat chance (see CHANCE).
// Saved on the player as p.pets = { have: { id: count when found }, out: id or null }.
// ---------------------------------------------------------------------------
(function () {
  const G = window.G, R = G.R, U = G.ui, C = G.clog, T = G.TILE, PI = Math.PI;
  const BOSS_CHANCE = 1 / 150;
  // slower skills have fewer successes an hour, so their chance is higher
  const SKILL_CHANCE = { woodcutting: 1 / 5000, mining: 1 / 5000, fishing: 1 / 5000, channelling: 1 / 4000, excavation: 1 / 3000, hunter: 1 / 2000, thieving: 1 / 2000, farming: 1 / 2000 };

  // from (a skill or a boss): [name, what it is, body, colour, second colour, extra, extra's colour, two lines]
  const SKILLS = {
    woodcutting: ['Twigget', 'a walking bundle of kindling', 'sprout', '#8a5a2e', '#6aa83a', 'leaf', '#8ad04a', 'I was a branch once. This is better.', 'Not that one, please. I know that tree.'],
    mining: ['Dibbin', 'a mole with a lamp', 'mole', '#5a4a52', '#e8a8a0', 'lamp', '#ffe060', 'Is it dark, or are my eyes shut?', 'I can smell copper. Or it might be you.'],
    fishing: ['Plip', 'a fish who brought its own pond', 'bubble', '#f08a4a', '#8ad8f0', 'fin', '#ffd080', 'Lovely weather in here.', 'I am not a snack. I checked.'],
    hunter: ['Snaggle', 'a hare who undoes traps', 'hare', '#b08a5a', '#f0e0c0', 'scarf', '#c84a3a', 'I let the last one go. Sorry.', 'Tread softly. No, softer than that.'],
    farming: ['Mudkin', 'a turnip who climbed out', 'turnip', '#e8d8e8', '#a04a8a', 'leaf', '#5aa83a', 'The soil here is delicious.', 'I will not be going back in the ground.'],
    thieving: ['Filch', 'a mouse with a mask', 'mouse', '#6a6a7a', '#e8b0b0', 'mask', '#1e1e28', 'I found this. It was in a pocket.', 'Act natural. More natural than that.'],
    channelling: ['Lumelle', 'a moth made of glimmer light', 'moth', '#fff0b0', '#9ad0ff', 'antennae', '#ffffff', 'I followed the light. The light was me.', 'Hush. The air is humming.'],
    excavation: ['Potsherd', 'a snail living in an old bowl', 'snail', '#c8b088', '#b0704a', 'crack', '#5a3420', 'This house is nine hundred years old.', 'Mind the walls. They are mostly glue.'],
  };
  const BOSSES = {
    grimtusk: ['Trufflekin', 'a mushroom Grimtusk never found', 'shroom', '#e8d8b8', '#8a3a2a', 'spots', '#f8e8d0', 'He walked right past me. Twice.', 'Everything smells of boar out here.'],
    hogking: ['Squire Acorn', 'an acorn in royal service', 'nut', '#b07a3a', '#6a4422', 'crown', '#f0c040', 'I was next in line, you know.', 'Bow if you like. I will not mind.'],
    greyfang: ['Burrkin', 'a thistle burr from an old grey coat', 'spiky', '#8a7a9a', '#b8d070', 'flower', '#c070d0', 'I held on for eleven winters.', 'You have a very good sleeve.'],
    strawlord: ['Wisket', 'a straw doll with a big hat', 'doll', '#e8c860', '#8a5a2a', 'hat', '#6a4a2a', 'The crows and I have an agreement.', 'Please keep me away from candles.'],
    thornmother: ['Brambly', 'a caterpillar in a bramble coat', 'grub', '#7ab04a', '#8a2a4a', 'spikes', '#5a1a2a', 'Hugs are possible. Be careful.', 'I am saving up for wings.'],
    fenwyrm: ['Bogbutton', 'a round frog with opinions', 'frog', '#5a9a4a', '#d8e090', 'lily', '#f0a0c0', 'Damp. Good. Carry on.', 'Croak. That was a joke in Frog.'],
    brinecolossus: ['Saltlick', 'a hermit crab in a salt block', 'crab', '#e88a6a', '#eef4f8', 'crystal', '#bfe8f8', 'I have a corner room. All four, in fact.', 'Do not let it rain on my house.'],
    saltbaron: ['Pennywhistle', 'a gecko in a fine waistcoat', 'newt', '#d8a85a', '#8a2a3a', 'hat', '#2a2a3a', 'The Baron still owes me wages.', 'A gentleman never sheds in public.'],
    matriarch: ['Flurrin', 'a snowball that kept rolling', 'puff', '#f4faff', '#a8d0f0', 'scarf', '#4a8ad0', 'I was smaller this morning.', 'Is it warm? Tell me if it gets warm.'],
    sallowmother: ['Cauldrip', 'a small pot of something', 'pot', '#3a3a42', '#7ad04a', 'steam', '#a0f070', 'Do not stir me. I am thinking.', 'Needs more newt. No offence to newts.'],
    tanglequeen: ['Vinnet', 'a snake made of ivy', 'serpent', '#4a8a3a', '#a0d060', 'leaf', '#7ac04a', 'I am only a little bit tangled.', 'Wait. Which end is mine?'],
    drownedreeve: ['Tidewick', 'a candle that burns under water', 'candle', '#a8d8c8', '#4ad0d0', 'flame', '#7affe0', 'Still lit. Do not ask me how.', 'The Reeve kept very careful books.'],
    greymaw: ['Pebblepaw', 'a cub-shaped river stone', 'cub', '#9aa0a8', '#c8ced6', 'bow', '#d05a5a', 'I sat very still. Then I did not.', 'Skip me across a pond and we are done.'],
    barrowking: ['Mumblewick', 'a very small, very old ghost', 'ghost', '#d8e4f8', '#8aa0d0', 'crown', '#a0a8b8', 'Boo. Sorry, force of habit.', 'It was cosy in there. Bit quiet.'],
    colossus: ['Duneling', 'a sandcastle with legs', 'castle', '#e0c080', '#b89050', 'flag', '#e05a3a', 'I have one guard. He is a pebble.', 'High tide is a myth. Say it is a myth.'],
    greyrider: ['Clopkin', 'a horseshoe with somewhere to be', 'shoe', '#8a94a4', '#d8dee8', 'sparks', '#ffe08a', 'I am the lucky one of the four.', 'The horse was the clever one.'],
    raiderking: ['Dustwhistle', 'a tumbleweed on the run', 'tumble', '#b8894a', '#7a5428', 'scarf', '#d84a2a', 'I go where the wind goes. And you.', 'Nobody ever suspects the weed.'],
    smoulderlord: ['Embit', 'a coal with a warm heart', 'coal', '#3a2a2a', '#ff7a2a', 'flame', '#ffb040', 'You look cold. Stand closer.', 'I am trying to cut down on smoke.'],
    cairncolossus: ['Tumblestack', 'three stones who get along', 'stack', '#8a8a80', '#6a6a60', 'moss', '#6a9a4a', 'We voted. We like you. Two to one.', 'Nobody sneeze.'],
    ashendrake: ['Sootwing', 'a bat who naps in chimneys', 'bat', '#4a4248', '#8a7078', 'soot', '#1e1a1c', 'Someone lit the fire. Rude.', 'I used to be a white bat, you know.'],
    warlord: ['Dented Dan', 'a helmet with feet', 'helm', '#7a6a8a', '#b04a6a', 'plume', '#d84a6a', 'I have retired from the hitting business.', 'There was a head in here. It left.'],
    brasswyrm: ['Tocktick', 'a wind-up beetle', 'beetle', '#d8a840', '#8a5a1a', 'key', '#f0e0a0', 'Tick. Sorry. Tock.', 'Could you do my key? Two turns.'],
    goldmane: ['Sunnit', 'a sunflower out for a walk', 'flower', '#f0b830', '#6a3a1a', 'leaf', '#5a9a3a', 'I keep turning round. It is the sun.', 'The Steppe King had lovely hair.'],
    admiralsallow: ['Bilgewater Bo', 'a duck who made captain', 'duck', '#f0f0e8', '#f0a030', 'tricorn', '#2a3a6a', 'Steady as she goes. She is me.', 'I have never once been seasick. Twice.'],
    ironhide: ['Rivetta', 'an armoured woodlouse', 'louse', '#7a8088', '#b8c0c8', 'rivets', '#e0e4e8', 'When in doubt, be a ball.', 'Fourteen feet, and all of them are cold.'],
    shadowpelt: ['Umber', 'the shadow of a cat with no cat', 'cat', '#221e2c', '#4a4460', 'none', '#a0ff40', 'I was yours at noon. Now I am mine.', 'Do not turn on the lights.'],
    grandbasilisk: ['Blinkers', 'a newt in dark glasses', 'newt', '#6aa84a', '#e8e060', 'glasses', '#16161e', 'The glasses are for your safety.', 'I won one staring contest. Only one.'],
    saffronwyrm: ['Pinch', 'a spice jar with a temper', 'jar', '#e89a2a', '#c8481a', 'cork', '#a87848', 'A little of me goes a long way.', 'Everything here is under-seasoned.'],
    sandreaver: ['Scuttlebutt', 'a crab who hears things', 'crab', '#d8703a', '#e8c878', 'patch', '#2a2028', 'You did not hear it from me.', 'I walk sideways. Harder to follow.'],
    oldrimeback: ['Icklepick', 'a hedgehog with icicle quills', 'spiky', '#8ab8d8', '#f0f8ff', 'frost', '#c8f0ff', 'Pat me in summer.', 'Old Rimeback snores. I kept time.'],
    ambertitan: ['Resina', 'a gnat in a drop of amber', 'drop', '#f0a030', '#ffd880', 'gnat', '#4a2a10', 'I only stopped for a moment.', 'What year is it? No, do not tell me.'],
    cindermatriarch: ['Matchkin', 'a matchstick with big plans', 'match', '#d8b888', '#e04a2a', 'flame', '#ffa030', 'I could light up any room. Once.', 'Careful with the sudden moves.'],
    ashwyrm: ['Clinker', 'a dragon the size of a kettle', 'dragon', '#6a5048', '#ffc040', 'horns', '#f0e0c0', 'Fear me. Or carry me. Either is fine.', 'That was a roar. You heard a roar.'],
    auroraalpha: ['Shimmerling', 'a scrap of northern sky', 'ribbon', '#7affc0', '#8a9aff', 'stars', '#ffffff', 'I look better after dark.', 'The sky will not miss me. It is big.'],
    sunwarden: ['Dialo', 'a sundial with little legs', 'dial', '#e8d8a0', '#c89030', 'rays', '#ffe070', 'It is now o\'clock.', 'I am useless at night. Aren\'t we all.'],
    mossmerecrone: ['Toadstool Tess', 'a stool that is mostly toad', 'frog', '#8a7a4a', '#c8b070', 'cap', '#c03a4a', 'No, you may not sit.', 'The Crone had a chair as well. He left.'],
    grandsiretusk: ['Woolly Bit', 'a tuft of very old wool', 'puff', '#8a6a4a', '#b8946a', 'tusks', '#f8f0dc', 'There was a great deal more of me.', 'I remember ice. Proper ice.'],
    stormwyrm: ['Nimble', 'a storm cloud, trainee', 'cloud', '#8a98b0', '#c8d4e8', 'bolt', '#ffe84a', 'Rumble. How was that?', 'I rained a bit. I got excited.'],
    raidlord: ['Oarsley', 'a walrus pup with a tiny helmet', 'seal', '#8a6a5a', '#d8c0a8', 'horned', '#a0a8b0', 'Row! Oh, we are walking. Walk!', 'I am told these grow into tusks.'],
    obsidianwarden: ['Glint', 'a splinter of night glass', 'shard', '#2a1e3a', '#a06aff', 'gleam', '#e8d0ff', 'Sharp? Thank you. I try.', 'I can see my reflection in me.'],
    gloammatriarch: ['Duskmote', 'a fluffy moth from the gloam', 'moth', '#6a4a9a', '#d06ae8', 'antennae', '#f0b0ff', 'Is that your lamp? Asking for me.', 'Evening suits you.'],
    dawnlessking: ['Snuffer', 'a candle that never got lit', 'candle', '#4a4458', '#2a2434', 'smoke', '#9a94a8', 'I prefer the wick unlit.', 'He never saw a morning. I hear they are nice.'],
    hrimfang: ['Fjordling', 'a tiny iceberg, mostly below', 'berg', '#c8ecfc', '#7ab8dc', 'flag', '#3a5aa0', 'You should see the rest of me.', 'Ships are so jumpy.'],
    hollowking: ['Echo-in-a-Boot', 'a boot with a voice in it', 'boot', '#7a5a3a', '#e8d8a8', 'glow', '#c0f0ff', 'Hello? Hello. Oh, it is me.', 'Mind the lace. It is structural.'],
    veilqueen: ['Lacewick', 'a spider who knits', 'spider', '#6a8a3a', '#e8e890', 'yarn', '#e06aa0', 'I am making you a scarf. Eight arms, is it?', 'It is not a web. It is lace.'],
    paleshepherd: ['Lost Lambkin', 'the one that wandered off', 'sheep', '#f8f8f4', '#3a3a44', 'bell', '#e8c040', 'He counted us every night. I hid.', 'Baa, as they say.'],
    livingkiln: ['Glazey', 'a teapot fired a bit too long', 'teapot', '#4a8ab0', '#e8f0f0', 'steam', '#ffffff', 'Short. Stout. Heard it.', 'One lump of coal or two?'],
    packlord: ['Knucklebone', 'a bone who fetches itself', 'bone', '#f0e8d0', '#c8bca0', 'collar', '#5aa040', 'Throw me. I will come back.', 'The pack never did find me.'],
    cindertyrant: ['Little Anvil', 'an anvil that skips leg day', 'anvil', '#5a5a64', '#ff7a2a', 'sparks', '#ffd060', 'Hit me with your best idea.', 'I am not heavy. I am dense.'],
    prismwyrm: ['Facet', 'a hummingbird cut from glass', 'bird', '#a0e8ff', '#ffa0e0', 'gleam', '#ffffff', 'Hold still, I am making a rainbow.', 'Fragile. This way up. Thank you.'],
    witheredjarl: ['Rustlebark', 'a book of sagas on the move', 'book', '#6a3a2a', '#f0e4c0', 'ribbon', '#c84040', 'Chapter one: you.', 'I skip the sad bits.'],
    riftwarden: ['Askew', 'a cube from somewhere else', 'cube', '#3a6a9a', '#7ad0ff', 'orbit', '#e0f8ff', 'I left before I arrived. Nice trip.', 'Your corners are all on the outside.'],
    skarnwyrm: ['Drifter', 'a jellyfish who took up flying', 'jelly', '#a8d8f8', '#f0b0e0', 'none', '#ffffff', 'Up is only another kind of deep.', 'I broke nothing. That was Skarn.'],
    sunderedking: ['Half-Crown', 'the other half of a crown', 'crownlet', '#e8b840', '#8a5ad8', 'gem', '#d04aff', 'The good half, I should say.', 'If you see my left side, wave.'],
  };

  // ------------------------------------------------------------ the list, and the chance of each
  const P = G.pets = { list: [], byId: {}, fresh: [], unseen: new Set() };
  const put = (from, boss, d, chance) => {
    const [name, what, body, c, c2, extra, c3, a, b] = d;
    const id = (boss ? 'boss_' : 'skill_') + from, e = { id, from, boss, page: (boss ? 'mob:' : 'skill:') + from, chance, name, what, body, c, c2, extra, c3, lines: [a, b] };
    P.list.push(e); P.byId[id] = e;
  };
  for (const k in SKILLS) put(k, false, SKILLS[k], SKILL_CHANCE[k]);
  for (const k of Object.keys(BOSSES).filter(k => G.MONSTERS[k]).sort((a, b) => G.MONSTERS[a].lvl - G.MONSTERS[b].lvl)) put(k, true, BOSSES[k], BOSS_CHANCE);
  const byPage = Object.fromEntries(P.list.map(e => [e.page, e]));
  // what one roll is, for one and for many
  const UNIT = { woodcutting: ['log', 'logs'], mining: ['ore', 'ores'], fishing: ['catch', 'catches'], hunter: ['catch', 'catches'], thieving: ['theft', 'thefts'], farming: ['crop harvested', 'crops'], channelling: ['harvest', 'harvests'], excavation: ['successful dig', 'digs'] };
  const unit = (e, n) => (e.boss ? ['kill', 'kills'] : UNIT[e.from])[n === 1 ? 0 : 1];
  const fmt = n => n.toLocaleString();
  const cap = s => s[0].toUpperCase() + s.slice(1);
  P.source = e => e.boss ? G.MONSTERS[e.from].name : G.SKILL_INFO[e.from].name;
  P.odds = e => `1 in ${fmt(Math.round(1 / e.chance))} per ${unit(e, 1)}`;

  // ------------------------------------------------------------ finding and choosing
  P.empty = () => ({ have: {}, out: null });
  const st = () => G.player.pets || (G.player.pets = P.empty());
  P.has = id => Object.prototype.hasOwnProperty.call(st().have, id);
  P.out = () => P.byId[st().out] || null;
  P.count = () => P.list.filter(e => P.has(e.id)).length;
  P.load = s => {   // older saves have none: nobody has joined you yet
    const o = P.empty(); if (!s || typeof s !== 'object') return o;
    for (const e of P.list) { const n = s.have && s.have[e.id]; if (Number.isFinite(n) && n >= 0) o.have[e.id] = Math.floor(n); }
    if (typeof s.out === 'string' && Object.keys(o.have).includes(s.out)) o.out = s.out;
    return o;
  };
  const tries = e => (G.player.clog && G.player.clog.c[e.page]) || 0;
  P.choose = id => { const s = st(); s.out = P.has(id) ? id : null; walker = null; if (P.isOpen()) draw(); };
  P.find = (id, at) => {
    const e = P.byId[id], s = st(); if (!e || P.has(id)) return;
    s.have[id] = at || tries(e); P.fresh.push(id); P.unseen.add(id);
    const first = !P.out(); if (first) { s.out = id; walker = null; }
    G.msg(`A companion has joined you: ${e.name}, ${e.what}! ${first ? 'It follows you now.' : 'It is waiting in your companions (🐾).'}`, 'lvl');
    if (!G.fastMode) toast(e);
    badge(); if (P.isOpen()) draw();
  };
  // the collection log already hears about every kill and every success, so the roll sits right behind it
  const act = C.act;
  C.act = pid => { act(pid); const e = byPage[pid]; if (e && !P.has(e.id) && Math.random() < e.chance) P.find(e.id); };
  const actMany = C.actMany;   // time away: the same roll, once for each of the n kills or successes
  C.actMany = (pid, n) => {
    const e = byPage[pid], before = e ? tries(e) : 0; actMany(pid, n);
    if (e && !P.has(e.id)) for (let i = 1; i <= n; i++) if (Math.random() < e.chance) { P.find(e.id, before + i); break; }
  };

  // ------------------------------------------------------------ the art: drawn facing right, feet at 0,0, about 24 wide and tall
  const sh = R.shade;
  const dot = (ctx, x, y, r, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r, 0, PI * 2); ctx.fill(); };
  const FLOAT = ['bubble', 'moth', 'bat', 'ghost', 'ribbon', 'cloud', 'cube', 'jelly', 'bird', 'shard'];
  // each body returns where its eyes are and where the top of its head is: [eyeX, eyeY, gap between eyes, headX, headY]
  const feet = (p, x, s, c, w = 2.4) => { p.line(-x, -4, -x + s * 2, -1, c, w); p.line(x, -4, x - s * 2, -1, c, w); };
  const BODY = {
    sprout(p, c, d, s) { feet(p, 3, s, c); p.line(-6, -10, 0, -8, c, 2.2); p.line(6, -11, 0, -8, c, 2.2); for (const x of [-4, 0, 4]) p.rect(x - 2, -17 + Math.abs(x) / 2, 4, 14, x ? sh(c, -0.12) : c, 1.5); p.rect(-6.5, -7, 13, 2.4, d, 1); return [0, -12, 4, 0, -17]; },
    mole(p, c, d, s) { feet(p, 5, s, d, 3); p.ell(0, -9, 9, 8, c); p.ell(8, -7, 4, 3, c); p.circ(11.5, -7.5, 1.8, d); p.line(3, -4, 7 + s, -2, d, 3); return [4, -11, 4, 1, -16.5]; },
    bubble(p, c, d, s) { p.poly([-5, -12, -10, -17, -9, -7], c); p.ell(0, -12, 6.5, 5, c); p.detail(() => 0); return [3, -13, 0, 0, -16]; },
    hare(p, c, d, s) { feet(p, 5, s, c, 3); p.circ(-9, -8, 3, d); p.ell(-1, -8, 8, 6, c); p.ell(5, -23, 1.8, 6, c); p.ell(9, -22, 1.8, 6, sh(c, -0.12)); p.circ(6, -14, 5, c); p.circ(10.5, -12.8, 1, '#5a2a2a', false); return [7.5, -15, 0, 6, -19]; },
    turnip(p, c, d, s) { feet(p, 3, s, c, 2); p.ell(0, -10, 8, 7.5, c); p.half(0, -11, 7.6, d); return [1, -9, 5, 0, -18]; },
    mouse(p, c, d, s) { p.curve(-7, -4, -15, -2, -13, -12, d, 1.6); feet(p, 4, s, d, 2); p.ell(-1, -7, 7.5, 5.5, c); p.circ(3, -15, 3.6, c); p.circ(3, -15, 1.8, d, false); p.ell(7, -9, 5, 4, c); p.circ(12, -8.5, 1.2, d); return [7.5, -10.5, 3.5, 6, -13]; },
    moth(p, c, d, s, f) { const w = 5 + f * 4; p.ell(-6, -15 - f * 2, w, 7, d); p.ell(6, -15 - f * 2, w, 7, d); p.ell(-5, -7, w * 0.7, 4, sh(d, -0.15)); p.ell(5, -7, w * 0.7, 4, sh(d, -0.15)); p.ell(0, -10, 3.6, 7, c); p.circ(0, -17, 4, c); return [0, -17, 3.4, 0, -20.5]; },
    snail(p, c, d, s) { p.ell(1, -2.5, 11 + s, 2.8, c); p.line(9, -4, 10, -12, c, 3.4); p.line(10, -12, 13, -16, c, 1.4); p.line(9, -12, 8, -17, c, 1.4); p.circ(-2, -9, 7.5, d); p.rect(-10, -11, 16, 3, sh(d, 0.15), 1); return [10.5, -16.5, 5, -2, -16]; },
    shroom(p, c, d, s) { feet(p, 3, s, c); p.rect(-5, -12, 10, 10, c, 4); p.half(0, -11, 11, d); return [1, -7.5, 5, 0, -21]; },
    nut(p, c, d, s) { feet(p, 3, s, d); p.ell(0, -9, 7, 7.5, c); p.half(0, -11, 8, d); return [1, -8, 5, 0, -18.5]; },
    spiky(p, c, d, s) { feet(p, 4, s, d, 2.2); for (let i = 0; i < 9; i++) { const a = PI * (0.92 + i * 0.1); p.line(-2, -7, -2 + Math.cos(a) * 12.5, -7 + Math.sin(a) * 12.5, c, 2.2); } p.ell(-1, -8, 8.5, 7, c); p.ell(6, -6, 5, 4, d); p.circ(11, -6.5, 1.3, '#2a2020'); return [6.5, -8, 0, 0, -19]; },
    doll(p, c, d, s) { feet(p, 3, s, c, 3); p.line(-8, -9 + s, 0, -10, c, 2.6); p.line(8, -9 - s, 0, -10, c, 2.6); p.poly([-5, -3, 5, -3, 3, -12, -3, -12], c); p.rect(-4, -8, 8, 2, d); p.circ(0, -16, 4.8, c); return [0.5, -16, 4, 0, -19.5]; },
    grub(p, c, d, s) { for (let i = 0; i < 4; i++) p.circ(-10 + i * 5, -5 - Math.max(0, Math.sin(i * 1.7 + s * 2)) * 2, 4.2, i % 2 ? sh(c, -0.15) : c); p.circ(9, -8, 5.2, c); return [9.5, -9, 4, 9, -13]; },
    frog(p, c, d, s) { p.ell(-7, -3.5, 4, 3, sh(c, -0.12)); p.ell(7, -3.5, 4, 3, sh(c, -0.12)); p.ell(0, -8, 9.5, 7.5, c); p.ell(0, -5.5, 6, 4.2, d); p.circ(-5, -15, 3, c); p.circ(5, -15, 3, c); return [0, -15.5, 10, 0, -15]; },
    crab(p, c, d, s) { for (const x of [-8, -4, 4, 8]) p.line(x * 0.7, -4, x * 1.2 + s, 0, c, 1.8); p.rect(-7, -18, 12, 12, d, 2); p.ell(0, -5, 8, 4, c); p.circ(11, -8 + s, 3.4, c); p.circ(-11, -6 - s, 2.6, c); return [4, -7, 4, -1, -18]; },
    newt(p, c, d, s) { p.curve(-6, -5, -13, -2, -14, -10, c, 3); for (const x of [-5, 4]) p.line(x, -4, x + s * 2, -1, c, 2.4); p.ell(-1, -6, 8, 4, c); p.ell(-1, -6.5, 5, 3, d); p.ell(8, -10, 5.5, 4, c); return [9, -11.5, 4, 7, -13.5]; },
    puff(p, c, d, s) { feet(p, 3, s, d); for (let i = 0; i < 8; i++) { const a = i * PI / 4; p.circ(Math.cos(a) * 6, -10 + Math.sin(a) * 5.5, 4, i % 2 ? c : sh(c, -0.06), false); } p.circ(0, -10, 7, c); return [1.5, -10.5, 5.5, 0, -19]; },
    pot(p, c, d, s) { feet(p, 5, s, c, 3); p.ell(0, -9, 9, 7.5, c); p.ell(0, -15.5, 8, 2.8, sh(c, 0.12)); p.ell(0, -15.7, 6, 1.7, d, false); return [1, -9, 6, 0, -17]; },
    serpent(p, c, d, s) { p.curve(-12, -2, -8, -9, -3, -3, c, 4); p.curve(-3, -3, 2, 2, 5, -6, c, 4); p.curve(5, -6, 7, -12, 5, -15, c, 4); p.ell(7, -17, 5.5, 3.8, c); return [8, -18, 4, 5, -20]; },
    candle(p, c, d, s) { p.ell(0, -2.5, 9, 2.5, sh(c, -0.25)); p.circ(-10, -4, 2, sh(c, -0.25)); p.rect(-4.5, -16, 9, 14, c, 2); p.line(-3, -15, -3, -10 + s, sh(c, 0.18), 2.6); p.line(0, -16, 0, -19, '#2a2020', 1); return [1, -9.5, 4, 0, -19]; },
    cub(p, c, d, s) { for (const x of [-5, 4]) p.line(x, -5, x + s * 2, -1, c, 4); p.circ(-9, -10, 2.6, d); p.ell(-1, -8, 8, 5.5, c); p.circ(3, -18, 2.4, c); p.circ(11, -18, 2.4, c); p.circ(7, -13, 5.8, c); p.ell(9, -11, 3, 2.2, d); return [7.5, -14.5, 4.5, 5, -19]; },
    ghost(p, c, d, s) { p.poly([-7, -13, 7, -13, 8, -2 + s, 4, -4, 1, -1 - s, -3, -4, -8, -2 + s], c); p.half(0, -12.5, 7.2, c); return [1.5, -13, 5, 0, -19.5]; },
    castle(p, c, d, s) { feet(p, 5, s, d, 3); p.rect(-10, -11, 20, 9, c, 1); p.rect(-10, -17, 5, 8, c); p.rect(5, -17, 5, 8, c); p.rect(-3.5, -20, 7, 11, sh(c, 0.06)); p.rect(-2, -6, 4, 4, d, 1); return [0, -13, 3.4, 0, -20]; },
    shoe(p, c, d, s) { const k = s * 1.5; p.line(-7, -3 + k, -7, -11, c, 4.4); p.line(7, -3 - k, 7, -11, c, 4.4); p.curve(-7, -11, 0, -23, 7, -11, c, 4.4); p.detail(() => 0); for (const [x, y] of [[-7, -6], [7, -6], [-5, -13], [5, -13]]) p.circ(x, y, 0.8, d, false); return [0.5, -16.4, 3.6, 0, -19]; },
    tumble(p, c, d, s, f, now) { p.circ(0, -10, 9.5, c); const a = s * 0.8; for (let i = 0; i < 5; i++) { const b = a + i * 1.25; p.curve(Math.cos(b) * 10, -10 + Math.sin(b) * 10, Math.sin(b) * 5, -10, -Math.sin(b) * 10, -10 + Math.cos(b) * 10, d, 1.2); } return [2, -11, 5.5, 0, -19]; },
    coal(p, c, d, s) { feet(p, 4, s, d); p.poly([-9, -5, -7, -13, 0, -16, 7, -13, 9, -6, 5, -2, -5, -2], c); p.line(-6, -6, -2, -9, d, 1.4); p.line(-2, -9, -4, -12, d, 1.4); p.line(5, -4, 7, -8, d, 1.4); return [2, -10, 5, 0, -16]; },
    stack(p, c, d, s) { p.ell(0, -4, 9.5, 4, d); p.ell(s, -11, 7.5, 4, c); p.ell(-s, -17.5, 5.2, 3.6, sh(c, 0.1)); return [1 - s, -17.5, 4, -s, -21]; },
    bat(p, c, d, s, f) { const y = -10 - f * 7; for (const k of [-1, 1]) p.poly([k * 3, -14, k * 9, y - 4, k * 15, y + 2, k * 11, y + 3, k * 8, y + 6, k * 3, -8], d); p.poly([-5, -15, -4, -22, 0, -17], c); p.poly([5, -15, 4, -22, 0, -17], c); p.ell(0, -12, 5.5, 6.5, c); return [0.5, -13.5, 4.4, 0, -18]; },
    helm(p, c, d, s) { feet(p, 4, s, '#6a4a32', 3.4); p.rect(-8, -13, 16, 10, c, 2); p.half(0, -12, 8, c); p.rect(-6, -11, 13, 4, '#16121c', 1); p.line(0, -20, 0, -4, d, 1.8); return [2, -9, 7, 0, -20]; },
    beetle(p, c, d, s) { for (const x of [-6, 0, 6]) p.line(x, -4, x + s * 1.5, 0, d, 1.6); p.half(-1, -4, 9.5, c); p.line(-1, -13, -1, -4, d, 1.2); p.circ(9, -6, 4, d); return [10, -7, 3.6, -2, -13.5]; },
    flower(p, c, d, s) { p.line(0, -10, s, -1, '#4a8a3a', 2.6); feet(p, 3, s, '#4a8a3a', 1.8); for (let i = 0; i < 9; i++) { const a = i * PI * 2 / 9; p.ell(Math.cos(a) * 7, -15 + Math.sin(a) * 7, 3, 3, i % 2 ? c : sh(c, 0.12), false); } p.circ(0, -15, 5.4, d); return [0.8, -15.5, 4.6, 0, -8]; },
    duck(p, c, d, s) { feet(p, 3, s, d, 2.2); p.poly([-8, -9, -13, -13, -6, -4], c); p.ell(-1, -7.5, 8.5, 5.5, c); p.ell(-3, -8, 5, 3, sh(c, -0.12)); p.line(5, -9, 6, -15, c, 5); p.circ(6, -17, 4.6, c); p.ell(11.5, -16, 3, 1.5, d); return [7.5, -18, 0, 5.5, -20.5]; },
    louse(p, c, d, s) { for (let x = -7; x <= 7; x += 3.5) p.line(x, -3, x + s, 0, d, 1.3); for (let i = 0; i < 5; i++) p.ell(-7 + i * 3.6, -6.5 - (i === 2 ? 1.2 : i % 4 ? 0.7 : 0), 3.6, 5.5 + (i % 4 ? 1 : 0), i % 2 ? d : c); p.circ(10, -5.5, 3.4, c); return [11, -6.5, 3, 0, -14]; },
    cat(p, c, d, s) { p.curve(-7, -7, -15, -8, -12, -18, c, 2.8); for (const x of [-5, 4]) p.line(x, -6, x + s * 2, -1, c, 2.8); p.ell(-1, -8, 7.5, 4.6, c); p.poly([2, -15, 2, -22, 7, -18], c); p.poly([12, -15, 12, -22, 7, -18], c); p.ell(7, -14, 5.6, 4.8, c); return [7.5, -14.5, 5, 7, -18]; },
    jar(p, c, d, s) { feet(p, 3.5, s, '#6a4a32'); p.rect(-7, -15, 14, 13, '#dceaea', 3); p.rect(-6, -11, 12, 8, c, 2); p.rect(-6, -11, 12, 2, d); p.rect(-5, -17, 10, 3, '#dceaea', 1); return [1, -7, 5, 0, -17]; },
    drop(p, c, d, s) { feet(p, 3, s, sh(c, -0.25)); p.poly([-7, -11, 0, -23, 7, -11], c); p.circ(0, -10, 7.8, c); p.ell(-3, -13, 2, 3.4, d, false); return [2, -7, 5, 0, -22]; },
    match(p, c, d, s) { feet(p, 1.6, s, c, 1.8); p.rect(-2, -15, 4, 12, c); p.line(-7, -9 + s, 0, -10, c, 1.5); p.line(7, -9 - s, 0, -10, c, 1.5); p.ell(0, -17, 4.6, 5, d); return [0.6, -17, 3.8, 0, -21.5]; },
    dragon(p, c, d, s, f) { p.curve(-6, -6, -14, -3, -14, -11, c, 3); p.poly([-14, -14, -17, -10, -11, -10], d); for (const x of [-4, 4]) p.line(x, -5, x + s * 2, -1, c, 3.4); p.poly([-2, -11, -11, -17 - f * 4, -8, -8], d); p.ell(-1, -8, 7, 5.5, c); p.ell(1, -6, 4, 3.2, d); p.ell(8, -14, 5.6, 4.6, c); p.ell(12, -12.5, 2.8, 2, c); return [8.5, -15.5, 4, 6, -18]; },
    ribbon(p, c, d, s, f, now) { for (let i = 0; i < 5; i++) { const x = -11 + i * 5, y = -10 + Math.sin(now / 380 + i * 0.9) * 2.4; p.poly([x, y - 8, x + 5.4, -10 + Math.sin(now / 380 + (i + 1) * 0.9) * 2.4 - 8, x + 5.4, -4 + f, x, -4 - f], i % 2 ? d : c); } return [6, -11, 5, 6, -19]; },
    dial(p, c, d, s) { feet(p, 4, s, d, 2.6); p.circ(0, -11, 9, d); p.circ(0, -11, 7.2, c); p.poly([0, -11, 0, -17, 5, -10], d); return [0, -8.2, 6, 0, -20]; },
    cloud(p, c, d, s) { p.circ(-7, -9, 5, c); p.circ(7, -9, 5, c); p.circ(-2, -14, 6.4, d); p.circ(5, -13, 5, d); p.rect(-9, -10, 18, 6, c, 3); return [2, -9, 6, 1, -19]; },
    seal(p, c, d, s) { p.poly([-10, -5, -16, -9 + s, -15, -1], c); p.ell(-2, -6, 10, 5.4, c); p.line(1, -4, 4 + s, -1, sh(c, -0.2), 3.4); p.circ(7, -12, 6, c); p.ell(10, -9.5, 4, 2.8, d); p.poly([9, -8, 11, -8, 10, -3], '#fff8e8'); return [7.5, -13.5, 5, 6, -17]; },
    shard(p, c, d, s) { p.poly([-6, -5, -7, -15, -1, -24, 6, -17, 7, -6, 1, -1], c); p.poly([-1, -24, 6, -17, 1, -13], d); p.poly([-6, -5, -2, -9, 1, -1], sh(c, 0.12)); return [0, -10.5, 5, 0, -24]; },
    berg(p, c, d, s) { p.poly([-12, -4, -8, -13, -4, -11, 1, -22, 6, -13, 9, -14, 12, -4], c); p.poly([1, -22, 6, -13, 2, -8, 0, -14], d); p.rect(-13, -4, 26, 3.4, d, 1.5); return [0, -7.5, 6, 1, -21]; },
    boot(p, c, d, s) { p.rect(-6, -19, 9, 15, c, 2); p.ell(5, -5, 7, 4, c); p.rect(-7, -3, 19, 2.6, '#2a1f18', 1); p.rect(-7, -20, 11, 3.4, d, 1.5); for (const y of [-14, -11]) p.line(0, y, 4, y + 1, d, 1.2); return [-1.5, -8, 4, -1.5, -20]; },
    spider(p, c, d, s) { for (const k of [-1, 1]) for (let i = 0; i < 4; i++) { const x = k * (6 + i * 2.6); p.line(k * 3, -8, x, -13 + i * 2 + s * k, c, 1.3); p.line(x, -13 + i * 2 + s * k, x + k * 2, -0.6, c, 1.3); } p.circ(-3, -9, 6.6, c); p.ell(-4, -10, 3, 2.6, d); p.circ(5, -7.5, 4.4, c); return [6, -8.5, 3.6, 4, -12]; },
    sheep(p, c, d, s) { for (const x of [-5, 4]) p.line(x, -5, x + s * 2, -1, d, 2.6); for (const [x, y] of [[-7, -8], [-3, -12], [3, -12], [5, -7], [-2, -6]]) p.circ(x, y, 4.6, c, false); p.ell(9, -12, 4, 4.8, d); p.circ(8, -16.5, 3, c, false); return [10, -12.5, 3.4, 8, -18]; },
    teapot(p, c, d, s) { feet(p, 4, s, sh(c, -0.2)); p.curve(-7, -13, -16, -12, -8, -5, c, 2.2); p.line(7, -8, 13, -15, c, 3); p.ell(0, -9, 8.6, 7, c); p.rect(-8, -10, 16, 2.4, d); p.ell(0, -15.6, 4.6, 1.8, d); p.circ(0, -18, 1.7, c); return [2, -6.5, 5, 0, -18]; },
    bone(p, c, d, s) { feet(p, 3, s, d, 2.2); p.rect(-6, -12, 12, 5.4, c, 1); for (const [x, y] of [[-7, -13], [-7, -6.4], [7, -13], [7, -6.4]]) p.circ(x, y, 3.6, c, false); return [7, -10, 4.4, 0, -13]; },
    anvil(p, c, d, s) { feet(p, 4, s, d, 2.6); p.poly([-6, -4, 6, -4, 3, -9, -3, -9], c); p.poly([-9, -16, 6, -16, 14, -14, 6, -9, -6, -9, -9, -12], c); p.rect(-9, -16.5, 15, 2, sh(c, 0.25)); return [1, -12, 5, -1, -17]; },
    bird(p, c, d, s, f) { p.poly([-5, -10, -14, -7, -12, -13], d); p.ell(0, -11, 6.5, 4.6, c); p.poly([-2, -13, -8, -20 - f * 4, 3, -15], d); p.circ(6, -15, 4, c); p.line(9, -15, 16, -14, '#5a6a7a', 1.2); return [7, -16, 0, 5, -18.5]; },
    book(p, c, d, s) { feet(p, 4, s, c, 2.6); p.rect(-8, -19, 16, 16, c, 1.5); p.rect(-5.5, -18, 14.5, 14, d); p.rect(-8, -19.5, 14, 16, c, 1.5); p.rect(-6, -17.5, 10, 2, d); return [0, -11, 5, 0, -19]; },
    cube(p, c, d, s) { p.poly([-8, -15, 0, -19, 8, -15, 0, -11], sh(c, 0.25)); p.poly([-8, -15, 0, -11, 0, -2, -8, -6], sh(c, -0.12)); p.poly([8, -15, 0, -11, 0, -2, 8, -6], c); return [3.8, -9, 3.6, 0, -19]; },
    jelly(p, c, d, s, f, now) { for (let i = -2; i <= 2; i++) p.curve(i * 3, -10, i * 3 + Math.sin(now / 300 + i) * 3, -6, i * 3 + Math.sin(now / 300 + i + 1) * 2, -1, d, 1.8); p.half(0, -9.5, 9.5, c); p.ell(0, -9.5, 9.5, 2.2, sh(c, -0.12), false); return [2, -13.5, 6, 0, -19]; },
    crownlet(p, c, d, s) { feet(p, 4, s, c, 2.2); p.poly([-8, -4, -8, -17, -4, -11, 0, -20, 3, -12, 6, -14, 4, -9, 7, -4], c); p.rect(-8.5, -6.5, 15, 3.4, sh(c, -0.18), 1); return [-1, -9, 4.4, 0, -20]; },
  };
  const petal = (p, x, y, c) => { for (let i = 0; i < 5; i++) p.circ(x + Math.cos(i * 1.26) * 2.4, y + Math.sin(i * 1.26) * 2.4, 1.7, c, false); p.circ(x, y, 1.3, '#ffe080', false); };
  // the finishing touch, placed on the head (hx, hy) or by the eyes (ex, ey)
  const EXTRA = {
    leaf(p, c, hx, hy) { p.line(hx, hy, hx, hy - 4, sh(c, -0.25), 1.4); p.ell(hx - 3, hy - 5, 3.4, 1.8, c); p.ell(hx + 3, hy - 6, 3.4, 1.8, sh(c, 0.12)); },
    lamp(p, c, hx, hy) { p.half(hx, hy + 3, 6, '#c8882a'); p.circ(hx + 5, hy, 2.2, c); },
    scarf(p, c, hx, hy, ex, ey) { p.line(ex - 6, ey + 6, ex + 4, ey + 6, c, 2.8); p.line(ex - 5, ey + 6, ex - 9, ey + 10, c, 2.4); },
    fin(p, c, hx, hy) { p.poly([hx - 3, hy + 1, hx - 2, hy - 3, hx + 3, hy + 1], c); },
    mask(p, c, hx, hy, ex, ey) { p.line(ex - 4, ey, ex + 3.4, ey, c, 4); },
    antennae(p, c, hx, hy) { p.curve(hx - 1, hy + 1, hx - 3, hy - 4, hx - 6, hy - 4, c, 1); p.curve(hx + 1, hy + 1, hx + 3, hy - 4, hx + 6, hy - 4, c, 1); },
    crack(p, c, hx, hy) { p.line(hx - 2, hy + 6, hx + 1, hy + 9, c, 0.9); p.line(hx + 1, hy + 9, hx - 1, hy + 12, c, 0.9); },
    spots(p, c, hx, hy) { p.circ(hx - 5, hy + 5, 2, c, false); p.circ(hx + 1, hy + 3, 2.4, c, false); p.circ(hx + 6, hy + 7, 1.7, c, false); },
    crown(p, c, hx, hy) { p.poly([hx - 5, hy + 2, hx - 5.5, hy - 4, hx - 2.5, hy - 1, hx, hy - 5, hx + 2.5, hy - 1, hx + 5.5, hy - 4, hx + 5, hy + 2], c); },
    flower(p, c, hx, hy) { petal(p, hx, hy + 1, c); },
    lily(p, c, hx, hy) { p.ell(hx, hy - 1, 6, 2, '#3a7a3a'); petal(p, hx + 1, hy - 3, c); },
    hat(p, c, hx, hy) { p.ell(hx, hy + 1, 8, 2, c); p.rect(hx - 4, hy - 6, 8, 7, c, 1.5); p.rect(hx - 4, hy - 1.6, 8, 1.8, '#d8b050'); },
    tricorn(p, c, hx, hy) { p.poly([hx - 8, hy - 1, hx, hy - 6, hx + 8, hy - 1, hx + 5, hy + 2, hx - 5, hy + 2], c); p.circ(hx, hy - 1.5, 1.2, '#f0d060', false); },
    cap(p, c, hx, hy) { p.half(hx, hy + 1, 9, c); for (const x of [-4, 0.5, 5]) p.circ(hx + x, hy - 3.4 + Math.abs(x) / 2, 1.4, '#fff4e4', false); },
    spikes(p, c) { for (let i = 0; i < 4; i++) p.poly([-12 + i * 5, -9, -10 + i * 5, -14, -8 + i * 5, -9], c); },
    crystal(p, c, hx, hy) { p.poly([hx - 4, hy + 1, hx - 3, hy - 5, hx, hy + 1], c); p.poly([hx, hy + 1, hx + 3, hy - 3, hx + 5, hy + 1], c); },
    steam(p, c, hx, hy, ex, ey, now) { p.detail(ctx => { for (let i = 0; i < 3; i++) { const k = (now / 1600 + i / 3) % 1; ctx.globalAlpha = (1 - k) * 0.75; dot(ctx, hx + Math.sin(k * 6 + i) * 3, hy - k * 10, 1.4 + k * 1.8, c); } ctx.globalAlpha = 1; }); },
    flame(p, c, hx, hy, ex, ey, now) { const k = Math.sin(now / 90) * 0.8; p.poly([hx - 3, hy, hx - 2.4, hy - 4, hx + k, hy - 8.5, hx + 2.6, hy - 4, hx + 3, hy], c); p.detail(ctx => dot(ctx, hx, hy - 1.8, 1.6, '#fff8d0')); },
    bow(p, c, hx, hy) { p.poly([hx, hy, hx - 5, hy - 3, hx - 5, hy + 3], c); p.poly([hx, hy, hx + 5, hy - 3, hx + 5, hy + 3], c); p.circ(hx, hy, 1.4, sh(c, 0.2)); },
    flag(p, c, hx, hy, ex, ey, now) { p.line(hx, hy + 1, hx, hy - 8, '#5a4030', 1.1); p.poly([hx, hy - 8, hx + 7, hy - 6 + Math.sin(now / 200), hx, hy - 3.6], c); },
    sparks(p, c, hx, hy, ex, ey, now) { p.detail(ctx => { for (let i = 0; i < 4; i++) { const k = (now / 700 + i / 4) % 1; ctx.globalAlpha = 1 - k; dot(ctx, hx + (i - 1.5) * 4 * (0.4 + k), hy - 1 - k * 7, 1.1, c); } ctx.globalAlpha = 1; }); },
    moss(p, c, hx, hy) { p.ell(hx - 1, hy + 0.4, 4.4, 1.8, c); p.ell(-5, -13, 3, 1.4, c); },
    soot(p, c, hx, hy) { p.detail(ctx => { for (const [x, y] of [[-3, 8], [2, 10], [0, 5]]) dot(ctx, hx + x, hy + y, 1.2, c); }); },
    plume(p, c, hx, hy) { p.curve(hx, hy, hx - 2, hy - 8, hx - 10, hy - 2, c, 3.6); },
    key(p, c, hx, hy, ex, ey, now) { const w = Math.abs(Math.cos(now / 500)) * 3 + 0.6; p.line(hx, hy + 1, hx, hy - 3, c, 1.6); p.ell(hx - w, hy - 5, w, 2.4, c); p.ell(hx + w, hy - 5, w, 2.4, c); },
    rivets(p, c) { for (let i = 0; i < 5; i++) p.detail(ctx => dot(ctx, -7 + i * 3.6, -8, 0.9, c)); },
    glasses(p, c, hx, hy, ex, ey) { p.line(ex - 6, ey, ex + 4, ey, c, 1); p.circ(ex - 2, ey, 2.4, c); p.circ(ex + 2.8, ey, 2.4, c); },
    cork(p, c, hx, hy) { p.rect(hx - 4, hy - 3, 8, 4, c, 1); },
    patch(p, c, hx, hy, ex, ey) { p.line(ex - 5, ey - 2.5, ex + 5, ey - 1.5, c, 0.9); p.circ(ex + 2, ey, 2, c); },
    frost(p, c) { for (const [x, y] of [[-11, -14], [-4, -20], [4, -18]]) p.poly([x - 1.6, y + 2, x, y - 3, x + 1.6, y + 2], c); },
    gnat(p, c, hx, hy) { p.detail(ctx => { dot(ctx, 0, -14, 1.5, c); dot(ctx, 1.8, -14.6, 1, c); ctx.strokeStyle = c; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(-0.5, -15); ctx.lineTo(-3, -17.5); ctx.moveTo(0, -13); ctx.lineTo(-1.5, -11); ctx.moveTo(1, -13); ctx.lineTo(2, -11); ctx.stroke(); }); },
    horns(p, c, hx, hy) { p.poly([hx - 3, hy + 2, hx - 6, hy - 4, hx, hy + 1], c); p.poly([hx + 1, hy + 1, hx + 1, hy - 5, hx + 4, hy + 1], c); },
    stars(p, c, hx, hy, ex, ey, now) { p.detail(ctx => { for (const [x, y, i] of [[-8, -15, 0], [-3, -8, 2], [2, -15, 4]]) { ctx.globalAlpha = 0.5 + Math.sin(now / 300 + i) * 0.5; dot(ctx, x, y, 1.1, c); } ctx.globalAlpha = 1; }); },
    rays(p, c, hx, hy) { for (let i = 0; i < 5; i++) { const a = PI * (1.1 + i * 0.2); p.line(Math.cos(a) * 11, -11 + Math.sin(a) * 11, Math.cos(a) * 13.5, -11 + Math.sin(a) * 13.5, c, 1.8); } },
    tusks(p, c, hx, hy, ex, ey) { p.curve(ex - 3, ey + 4, ex - 5, ey + 9, ex, ey + 8, c, 1.8); p.curve(ex + 4, ey + 4, ex + 5, ey + 9, ex + 9, ey + 6, c, 1.8); },
    bolt(p, c) { p.poly([1, -5, -3, 2, 0, 2, -2, 7, 5, 0, 2, 0, 4, -5], c); },
    horned(p, c, hx, hy) { p.half(hx, hy + 2, 5.4, c); p.poly([hx - 5, hy, hx - 9, hy - 5, hx - 3, hy - 2], '#f0e8d0'); p.poly([hx + 5, hy, hx + 9, hy - 5, hx + 3, hy - 2], '#f0e8d0'); },
    gleam(p, c, hx, hy, ex, ey, now) { p.detail(ctx => { const r = 2 + Math.sin(now / 350) * 1.4; ctx.strokeStyle = c; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(hx + 3 - r, hy + 5); ctx.lineTo(hx + 3 + r, hy + 5); ctx.moveTo(hx + 3, hy + 5 - r); ctx.lineTo(hx + 3, hy + 5 + r); ctx.stroke(); }); },
    glow(p, c, hx, hy, ex, ey, now) { p.detail(ctx => { ctx.globalAlpha = 0.45 + Math.sin(now / 300) * 0.2; dot(ctx, hx, hy - 1, 4, c); ctx.globalAlpha = 1; dot(ctx, hx, hy - 1, 1.8, '#fff'); }); },
    yarn(p, c, hx, hy) { p.line(hx + 4, -4, 13, -3, c, 1); p.circ(14, -3.4, 3.4, c); p.detail(ctx => { ctx.strokeStyle = sh(c, -0.25); ctx.lineWidth = 0.7; ctx.beginPath(); ctx.arc(14, -3.4, 2, 0, 4); ctx.stroke(); }); },
    bell(p, c, hx, hy, ex, ey) { p.line(ex - 4, ey + 5, ex + 2, ey + 5.4, '#c03a3a', 1.6); p.circ(ex - 1, ey + 7.4, 2, c); },
    collar(p, c) { p.rect(-2, -13, 4, 7.4, c); p.circ(0, -5, 1.6, '#f0d060'); },
    ribbon(p, c) { p.poly([4, -4, 7, -4, 7, 1, 5.5, -1, 4, 1], c); },
    orbit(p, c, hx, hy, ex, ey, now) { const a = now / 600; p.circ(Math.cos(a) * 13, -10 + Math.sin(a) * 4, 1.8, c); p.circ(-Math.cos(a) * 13, -10 - Math.sin(a) * 4, 1.4, c); },
    gem(p, c) { p.poly([-1, -7, 1.4, -4.8, -1, -2.6, -3.4, -4.8], c); },
  };
  EXTRA.smoke = EXTRA.steam;
  const LIT = { cat: '#a0ff40', helm: '#ffe080', coal: '#ffd060', shard: '#e8d0ff', boot: '#c0f0ff' };   // bodies too dark for dark eyes
  // draw a companion with its feet at x, y. o: { left, walking, now, scale }
  P.draw = (ctx, e, x, y, o) => {
    const now = o.now, fly = FLOAT.includes(e.body), s = o.walking && !fly ? Math.sin(now / 90) : 0, f = (Math.sin(now / (e.body === 'bird' ? 45 : 110)) + 1) / 2;
    const lift = fly ? 4 + Math.sin(now / 420) * 1.6 : o.walking ? Math.abs(Math.sin(now / 90)) * 1.6 : 0, k = o.scale || 1;
    ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
    if (!o.icon) { ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(0, 0, 9, 3, 0, 0, PI * 2); ctx.fill(); }
    if (o.left) ctx.scale(-1, 1);
    ctx.translate(0, -lift - (o.walking || fly ? 0 : Math.sin(now / 600) * 0.3));
    R.sprite(ctx, p => {
      const detail = p.detail; p.detail = fn => detail(() => fn(ctx));
      const [ex, ey, gap, hx, hy] = BODY[e.body](p, e.c, e.c2, s, f, now);
      if (e.extra === 'mask') EXTRA.mask(p, e.c3, hx, hy, ex, ey);
      const blink = now % 4200 < 130;
      p.detail(() => {
        for (const d of gap ? [-gap / 2, gap / 2] : [0]) {
          if (blink) { ctx.fillStyle = LIT[e.body] || '#1a1414'; ctx.fillRect(ex + d - 1.3, ey - 0.3, 2.6, 0.8); }
          else { dot(ctx, ex + d, ey, 1.5, LIT[e.body] || (e.extra === 'mask' ? '#fff' : '#1a1414')); if (!LIT[e.body]) dot(ctx, ex + d + 0.45, ey - 0.5, 0.6, e.extra === 'mask' ? '#1a1414' : '#fff'); }
        }
      });
      if (e.extra !== 'mask' && EXTRA[e.extra]) EXTRA[e.extra](p, e.c3, hx, hy, ex, ey, now);
    });
    if (e.body === 'bubble') { ctx.fillStyle = 'rgba(170,225,245,0.3)'; ctx.strokeStyle = 'rgba(230,250,255,0.9)'; ctx.lineWidth = 1.1; ctx.beginPath(); ctx.arc(-1, -12, 12, 0, PI * 2); ctx.fill(); ctx.stroke(); dot(ctx, -6, -18, 1.6, 'rgba(255,255,255,0.9)'); }
    ctx.restore();
  };
  const pics = {};
  P.pic = id => {
    if (pics[id]) return pics[id];
    const c = document.createElement('canvas'); c.width = c.height = 96;
    P.draw(c.getContext('2d'), P.byId[id], 48, 82, { now: 1000, scale: 2.2, icon: true });
    return (pics[id] = c.toDataURL());
  };

  // ------------------------------------------------------------ walking behind you (only for show: it never blocks a tile or an attack)
  let walker = null, last = 0;
  const free = (x, y) => G.walkable(x, y);
  const place = p => {   // above or below first: upright phones show only a narrow strip of the world
    const spot = [[0, 1], [0, -1], [-1, 0], [1, 0]].map(d => [p.x + d[0], p.y + d[1]]).find(t => free(t[0], t[1])) || [p.x, p.y];
    return { fx: spot[0], fy: spot[1], left: spot[0] > p.x, trail: [], px: p.x, py: p.y, nextSay: performance.now() + 15000 + Math.random() * 30000 };
  };
  const follow = now => {
    const dt = Math.min(0.1, (now - (last || now)) / 1000), p = G.player; last = now;
    if (!P.out()) { walker = null; return; }
    if (!walker || Math.max(Math.abs(walker.px - p.x), Math.abs(walker.py - p.y)) > 8) { const old = walker; walker = place(p); if (old) walker.nextSay = old.nextSay; }   // it catches up after a teleport or a voyage
    const w = walker;
    if (w.px !== p.x || w.py !== p.y) { w.trail.push([w.px, w.py]); w.px = p.x; w.py = p.y; }   // it steps where you stepped, so it never cuts through walls
    if (w.trail.length > 12) { [w.fx, w.fy] = w.trail[w.trail.length - 4]; w.trail = w.trail.slice(-3); }
    let step = (2.6 + w.trail.length * 2.2) * dt; w.moving = w.trail.length > 0;
    while (step > 0 && w.trail.length) {
      const [tx, ty] = w.trail[0], dx = tx - w.fx, dy = ty - w.fy, d = Math.hypot(dx, dy);
      if (Math.abs(dx) > 0.05) w.left = dx < 0;
      if (d <= step) { w.fx = tx; w.fy = ty; w.trail.shift(); step -= d; } else { w.fx += dx / d * step; w.fy += dy / d * step; step = 0; }
    }
    if (!w.moving && p.x !== Math.round(w.fx)) w.left = p.x < w.fx;
    if (w.say && now > w.sayUntil) w.say = null;
    if (!w.say && now > w.nextSay) talk(false);
  };
  let turn = 0;
  const talk = toPlayer => {
    const e = P.out(); if (!e || !walker) return;
    const now = performance.now(), w = walker;
    w.say = e.lines[turn++ % 2]; w.sayUntil = now + 4200; w.nextSay = now + 60000 + Math.random() * 90000;
    if (toPlayer) G.msg(`${e.name}: "${w.say}"`);
  };
  const at = () => { const p = G.player; return G.afloat() ? [p.rx * T + (p.dir === 'left' ? 4 : 28), p.ry * T + 17] : [walker.fx * T + 16, walker.fy * T + 29]; };
  const drawables = R.addDrawables;
  R.addDrawables = (list, x0, y0, x1, y1, now) => {
    if (drawables) drawables(list, x0, y0, x1, y1, now);
    follow(now); if (!walker) return;
    const p = G.player, e = P.out(), sea = G.afloat();
    list.push({ y: sea ? p.ry + 0.21 : walker.fy + 0.16, fn: ctx => { const [x, y] = at(); P.draw(ctx, e, x, y, { left: sea ? p.dir === 'left' : walker.left, walking: walker.moving && !sea, now, scale: 0.85 }); } });
  };
  const overlays = R.drawOverlays;
  R.drawOverlays = ctx => { if (overlays) overlays(ctx); if (walker && walker.say) { const [x, y] = at(); R.bubble(ctx, x, y - 24, walker.say, Math.min(160, R.vw / R.zoom - 16)); } };

  // tap it to talk. When something else is under the finger (a monster, a tree, an item), that always comes first
  const optionsAt = U.optionsAt;
  U.optionsAt = (mx, my) => {
    const out = optionsAt(mx, my), e = P.out(); if (!e || !walker) return out;
    const [x, y] = at(), wx = mx / R.zoom + R.cam.x, wy = my / R.zoom + R.cam.y;
    if (Math.abs(wx - x) > 11 || wy < y - 24 || wy > y + 2) return out;
    const nm = `<span class="obj">${esc(e.name)}</span>`, walk = out.findIndex(o => o.label === 'Walk here');
    out.splice(walk < 0 ? out.length : walk, 0, { label: `Talk-to ${e.name}`, html: `Talk-to ${nm}`, manual: false, fn: () => talk(true) });
    out.push({ label: `Examine ${e.name}`, html: `Examine ${nm}`, manual: false, fn: () => G.msg(`${e.name}, ${e.what}. It is only here for the company.`) },
      { label: `Put away ${e.name}`, html: `Put away ${nm}`, manual: false, fn: () => P.choose(null) });
    return out;
  };

  // ------------------------------------------------------------ the window: where they live, and where you choose one
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const el = () => document.getElementById('pets');
  const V = { said: null };
  const triesText = e => { const n = tries(e), pg = C.pages()[e.page]; return pg ? `${n ? C.countText(pg, n) : 'no'} ${unit(e, n)} so far` : ''; };
  const card = e => {
    const got = P.has(e.id), out = st().out === e.id, n = st().have[e.id], src = `${e.boss ? '👑' : G.SKILL_INFO[e.from].icon} ${esc(P.source(e))}`;
    return `<div class="pt-card ${got ? 'got' : ''} ${out ? 'out' : ''}"><img src="${P.pic(e.id)}" alt=""><div class="pt-t"><b>${got ? esc(e.name) : 'Not found yet'}${P.unseen.has(e.id) ? ' <em>New</em>' : ''}</b>
      <small>${got ? esc(cap(e.what)) + ' · ' : ''}${src}</small><small>${got ? (n ? `Joined you after ${fmt(n)} ${unit(e, n)}` : 'Joined you') : `${P.odds(e)}${triesText(e) ? ' · ' + triesText(e) : ''}`}</small>
      ${V.said && V.said.id === e.id ? `<q>${esc(V.said.line)}</q>` : ''}</div>
      ${got ? `<div class="pt-b"><button data-pet="${e.id}" class="${out ? 'on' : ''}">${out ? 'Put away' : 'Follow me'}</button><button data-say="${e.id}">Talk</button></div>` : ''}</div>`;
  };
  const draw = () => {
    const w = el(); if (!w) return;
    const m = w.querySelector('.pt-main'), top = m.scrollTop, e = P.out(), got = P.list.filter(x => P.has(x.id)), sect = (t, l) => l.length ? `<h3>${t}</h3><div class="pt-grid">${l.map(card).join('')}</div>` : '';
    const left = P.list.filter(x => !P.has(x.id));
    m.innerHTML = `<p>${e ? `<b>${esc(e.name)}</b> is following you.` : 'Nobody is following you.'} ${got.length} of ${P.list.length} found. Companions are only for company: they give no bonus of any kind. <button data-wiki="1">📖 How to find them</button></p>` +
      sect('Your companions', got) + sect('From gathering skills', left.filter(x => !x.boss)) + sect('From bosses', left.filter(x => x.boss));
    m.scrollTop = top;
  };
  P.isOpen = () => !!el();
  P.open = () => {
    if (G.wiki) G.wiki.close(); if (C.isOpen()) C.close(); if (G.goals && G.goals.isOpen && G.goals.isOpen()) G.goals.close();
    U.hideMenu();
    if (!el()) {
      const w = document.createElement('div'); w.id = 'pets';
      w.innerHTML = '<div class="pt-box" role="dialog" aria-label="Companions"><div class="pt-head"><b>🐾 Companions</b><button class="pt-x" title="Close (Esc)">✕</button></div><div class="pt-main"></div></div>';
      document.body.appendChild(w);
      w.onclick = ev => {
        if (ev.target === w || ev.target.closest('.pt-x')) { P.close(); return; }
        const b = ev.target.closest('button'); if (!b) return;
        if (b.dataset.pet) P.choose(st().out === b.dataset.pet ? null : b.dataset.pet);
        else if (b.dataset.say) { const x = P.byId[b.dataset.say]; V.said = { id: x.id, line: x.lines[V.said && V.said.id === x.id && V.said.line === x.lines[0] ? 1 : 0] }; draw(); }
        else if (b.dataset.wiki) { P.close(); G.wiki.open('pets'); }
      };
    }
    draw();
  };
  P.close = () => { const w = el(); if (!w) return; w.remove(); V.said = null; P.unseen.clear(); badge(); };

  const toast = e => {   // shares the collection log's banner spot
    let box = document.getElementById('cltoasts');
    if (!box) { box = document.createElement('div'); box.id = 'cltoasts'; box.setAttribute('aria-live', 'polite'); document.body.appendChild(box); }
    const b = document.createElement('button');
    b.innerHTML = `<img src="${P.pic(e.id)}" alt=""><span><small>A companion has joined you</small><b>${esc(e.name)}</b></span>`;
    b.onclick = () => { b.remove(); P.open(); };
    box.appendChild(b); while (box.childNodes.length > 3) box.firstChild.remove();
    setTimeout(() => b.remove(), 8000);
  };
  P.freshHtml = since => { const n = P.fresh.slice(since); return n.length ? `<div class="sect">New companions</div><div class="gains">${n.map(id => `<span class="gi"><img src="${P.pic(id)}" alt="">${esc(P.byId[id].name)}</span>`).join('')}</div>` : ''; };

  // the 🐾 button beside the goals, log, wiki and map buttons, and the P key
  const btn = document.createElement('button');
  btn.id = 'openpets'; btn.title = 'Companions (P)'; btn.innerHTML = '<span>🐾</span><i class="hidden"></i>';
  btn.onclick = () => P.isOpen() ? P.close() : P.open();
  const badge = () => { const i = btn.querySelector('i'); i.textContent = P.unseen.size; i.classList.toggle('hidden', !P.unseen.size); };
  const mw = document.getElementById('miniwrap'); if (mw) mw.appendChild(btn);
  document.addEventListener('keydown', e => {
    if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return;
    if (e.key === 'Escape' && P.isOpen()) P.close();
    else if ((e.key === 'p' || e.key === 'P') && !e.ctrlKey && !e.metaKey && !(G.map && G.map.open)) P.isOpen() ? P.close() : P.open();
  });

  // ------------------------------------------------------------ the wiki: an overview with every chance, and a page for each companion
  const X = G.wiki.extra, tag = (t, html, sub) => ({ tag: t, html, sub: sub || '' });
  const RULES = 'Every companion you don\'t have yet gets one roll per kill or success, always at the same chance. Your level, gear, luck so far and game speed never change it, and the bot\'s work counts too.';
  const half = e => fmt(Math.ceil(Math.log(0.5) / Math.log(1 - e.chance)));
  const line = e => tag(e.boss ? '👑 Boss' : G.SKILL_INFO[e.from].icon + ' Skill', `${G.wiki.link(e.id)}${P.has(e.id) ? '✔ found' : ''}`, `${esc(P.source(e))}${e.boss ? ` (level ${G.MONSTERS[e.from].lvl})` : ''} · <b>${P.odds(e)}</b>`);
  X.pets = { name: '🐾 Companions: all chances', pic: () => P.pic('skill_farming'), pin: true, find: 'pets companions followers chances rare', page: (W, me) => `<div class="wk-top"><img src="${me.pic()}" alt=""><div><h3>Companions</h3><small>${P.count()} of ${P.list.length} found</small></div></div>
    <div class="wk-ex">Little friends who walk behind you. They give no bonus of any kind. Keep them and choose one with the 🐾 button by the minimap.</div><p>${RULES}</p>
    <div class="wk-sec">From gathering skills</div>${W.rows(P.list.filter(e => !e.boss).map(line))}
    <div class="wk-sec">From bosses (each ${P.odds(P.list.find(e => e.boss))})</div>${W.rows(P.list.filter(e => e.boss).map(line))}` };
  for (const e of P.list) X[e.id] = { name: e.name, pic: () => P.pic(e.id), find: `companion pet ${P.source(e)}`, page: W => `<div class="wk-top"><img src="${P.pic(e.id)}" alt=""><div><h3>${esc(e.name)}</h3><small>Companion · ${P.has(e.id) ? 'found' : 'not found yet'}</small></div></div>
    <div class="wk-ex">${esc(cap(e.what))}.</div>
    <div class="wk-sec">Where to get it</div>${W.rows([tag(e.boss ? '👑 Boss' : G.SKILL_INFO[e.from].icon + ' Skill', `${e.boss ? `Defeat ${esc(P.source(e))} (level ${G.MONSTERS[e.from].lvl})` : `Train ${esc(P.source(e))}`}: <b>${P.odds(e)}</b>`, `An even chance by ${half(e)} ${unit(e, 2)}${triesText(e) ? ` · you have ${triesText(e)}` : ''}${e.boss && W.spawnWhere(e.from) ? ' · ' + W.spawnWhere(e.from) : ''}`)])}
    <p>${RULES}</p><div class="wk-sec">What it's used for</div>${W.rows([tag('🐾 Company', 'Follows you and says a line now and then', 'No bonus of any kind. It can\'t be lost, sold or traded.')])}<p>${W.link('pets')}</p>` };
})();
