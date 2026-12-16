'use strict';
// ---------------------------------------------------------------------------
// Quest rebalance: the regional Master/Grandmaster quests asked for levels close
// to the cross-region sagas. They come down here, usually by 5–15 levels; the sagas
// and each region's last quest keep their high requirements.
// Where a lower level can no longer make an item a quest asks for, the item
// changes to the best one that level can make (each swap is noted).
// ---------------------------------------------------------------------------
(function () {
  const G = window.G;
  // id: { skills to set, swap: { old item: [new item, count] } }
  const R = {
    // Thalvaren and Eldrenn
    eyesofstone:     { skills: { ranged: 62, defence: 58 }, swap: { shark: ['monkfish', 10] } },
    ashenoath:       { skills: { attack: 68, defence: 68 } },
    wraithwatch:     { skills: { magic: 60 } },
    hollowcrown:     { skills: { attack: 78, defence: 78, slayer: 55 }, swap: { solarite_bar: ['umbrite_bar', 5] } },
    // the Sunderlands
    tuskers:         { skills: { attack: 70, strength: 70 }, swap: { shark: ['monkfish', 15] } },
    glasswork:       { skills: { ranged: 70, smithing: 70 }, swap: { starmetal_bar: ['umbrite_bar', 8] } },
    cindertyrant:    { skills: { strength: 80, defence: 80, smithing: 75 }, swap: { solarite_bar: ['umbrite_bar', 10] } },
    paleseer:        { skills: { prayer: 65, firemaking: 70 }, swap: { elder_logs: ['yew_logs', 25] } },
    veiltrade:       { skills: { fishing: 65, cooking: 65, construction: 60 }, swap: { anglerfish: ['monkfish', 20], elder_plank: ['yew_plank', 20] } },
    southharbour:    { skills: { sailing: 62, fishing: 65, construction: 60 }, swap: { elder_plank: ['yew_plank', 15], manta_ray: ['monkfish', 15], umbrite_bar: ['glacite_bar', 6] } },
    gloamfen:        { skills: { magic: 78, slayer: 68 } },
    gloamremedies:   { skills: { herblore: 70, farming: 66 }, swap: { champion_draught: ['sage_draught', 5] } },
    starstags:       { skills: { hunter: 80, ranged: 72 }, swap: { starstag_hide: ['stormhawk_hide', 8] } },
    rimeglass:       { skills: { runecraft: 70, magic: 75, crafting: 65 } },
    smugglersrun:    { skills: { thieving: 70, agility: 70 } },
    // the Rimewild
    valeboars:       { skills: { attack: 62, strength: 62 } },
    oldrimeback:     { skills: { hunter: 60, attack: 70 } },
    pinecrestfires:  { skills: { woodcutting: 62, firemaking: 62, construction: 50 } },
    auroraalpha:     { skills: { ranged: 70, slayer: 55 } },
    coldforge:       { skills: { smithing: 72, mining: 68 } },
    skywatcher:      { skills: { magic: 72, runecraft: 62, agility: 62 } },
    mosscrone:       { skills: { herblore: 68, magic: 70, prayer: 55 } },
    hrimfang:        { skills: { attack: 82, defence: 82, ranged: 75, slayer: 65 } },
    livingkiln:      { skills: { strength: 82, defence: 82, smithing: 80 } },
    northwatchnets:  { skills: { fishing: 62, cooking: 62, construction: 45 }, swap: { shark: ['monkfish', 15] } },
    trapperswinter:  { skills: { hunter: 55, ranged: 58 } },
    auroralights:    { skills: { agility: 60 } },
    lastlamp:        { skills: { firemaking: 70, crafting: 62, magic: 62 }, swap: { elder_logs: ['yew_logs', 15] } },
    deepseam:        { skills: { mining: 72, agility: 62, attack: 72 } },
    bogbrews:        { skills: { herblore: 78, farming: 70 } },
    kilnfire:        { skills: { smithing: 82, firemaking: 72, strength: 80 }, swap: { elder_logs: ['yew_logs', 15] } },
    // the Solmarch
    steppeking:      { skills: { ranged: 60, slayer: 40 } },
    corsairs:        { skills: { attack: 64, defence: 60 } },
    saffronwyrm:     { skills: { magic: 66, ranged: 64 } },
    tidewood:        { skills: { woodcutting: 60 } },
    shadowpelt:      { skills: { attack: 68, slayer: 48 } },
    reedmire:        { skills: { herblore: 60, fishing: 62, defence: 62 } },
    ambertitan:      { skills: { strength: 70, defence: 68, mining: 60 } },
    ashkettle:       { skills: { smithing: 62, firemaking: 60 } },
    dawnpier:        { skills: { cooking: 55 } },
    amberroad:       { skills: { mining: 58, runecraft: 45 } },
    reedremedies:    { skills: { herblore: 68, farming: 66, magic: 62 } },
    dawnhymns:       { skills: { prayer: 65, magic: 65 } },
    ashkettleblades: { skills: { smithing: 70, fletching: 60 } },
    tidesmugglers:   { skills: { thieving: 62, agility: 65, attack: 65 } },
  };
  const name = (id, n) => { const s = G.ITEMS[id].name.toLowerCase(); return n > 1 && !/(s|fish)$/.test(s) ? G.plural(s) : s; };
  for (const [id, r] of Object.entries(R)) {
    const q = G.QUEST_BY_ID[id];
    if (!q) continue;
    q.req = q.req || {};
    q.req.skills = Object.assign({}, q.req.skills, r.skills);
    for (const [from, [to, n]] of Object.entries(r.swap || {})) {
      if (!G.ITEMS[to]) continue;
      for (const s of q.steps) {
        if (!s.items || !(from in s.items)) continue;
        const old = s.items[from];
        delete s.items[from]; s.items[to] = n;
        // keep the step's text in line with what it now asks for
        const re = new RegExp(`\\b${old}\\b([^.;]*?)${G.ITEMS[from].name.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}s?`, 'i');
        s.text = re.test(s.text) ? s.text.replace(re, `${n}$1${name(to, n)}`) : `${s.text} (${n} ${name(to, n)})`;
      }
    }
  }
})();
