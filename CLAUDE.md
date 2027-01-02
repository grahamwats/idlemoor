# Idlemoor: notes for Claude

A single-player 2D adventure game in plain JavaScript and canvas. No build step, no dependencies. All names and art are original.
Run: `python3 -m http.server 8123`, then http://localhost:8123.

## Keep token use low
- Find the place first with `grep -n`, then read only those lines. Don't read a file over about 40 KB whole.
- Check with the commands below before opening a browser. Take a screenshot only when the change is about looks.
- `js/world.js`, `js/render.js` and `js/ui.js` are over 120 KB each.

## How it fits together
- Classic scripts that share one global, `G`. Load order is in `index.html` and matters: data, content, world, engine, regions, render, ui, main.
- Script links end in `?v=N`. When you change a file, raise N on all of them so browsers load the new version.
- The save is `idlemoor_save_v1` in localStorage, written and read in `js/engine.js`. Old saves must keep loading.

## Where things are (all in `js/`)
- Rules: `engine.js` (ticks, paths, inventory, skills, combat, saving), `main.js` (start, loop), `offline.js` (time away, worked out from averages), `market.js` (trading post), `slayer.js` (masters, task choices, points, rewards; window in `slayerui.js`), `loadouts.js` (saved setups: worked out on copies first, then moved; windows in `loadoutui.js`).
- Data: `data.js` (skills, items, recipes, monsters), `content.js` (the wider skill set), `gear.js`, `tiers.js`, `outfits.js`, `lore.js` (three original skills), `rebalance.js` (quest levels).
- World: `world.js` builds all land from a fixed seed (`G.buildWorld`). Region content: `isle.js` Thalvaren, `realm.js` Eldrenn, `sunder.js` Sunderlands, `north.js` Rimewild, `east.js` Solmarch, `west.js` Farrowmark.
- Quests: `quests.js`, `quests2.js` (early ones), `sagas.js` (cross-region), `questtrack.js` (tracker panel), `regiontasks.js` (task lists and perks per land), `home.js` (the player's house on `G.HOME_PLOT`: rooms, furniture spots, build mode, its window), `ship.js` (the player's own boat: sea zones, wrecks, charting, upgrades, hull, autopilot salvage; art and windows in `shipui.js`), `maps.js` (treasure maps: grades, steps, digging, chests, cosmetics and their windows), `tutorial.js` (first steps for a new character: walk, gather, bank, gear, fight, autopilot).
- Automation: `bot.js`, `questbot.js`, `goals.js` (planner), `goalui.js` (its window).
- Screen: `render.js` (all art), `fx.js` (light, weather), `sound.js` (effects and music, made in code; options in `idlemoor_sound`), `ui.js` (panels, bank, menus), `wiki.js`, `worldmap.js`, `collog.js`, `bankplus.js`, `companions.js`, `townsfolk.js`, `nametags.js`. `phone.js` is the upright phone layout (world on top, tabs and panel below; its CSS is at the end of `style.css`).

## Check
- `node --check js/<file>.js` for each file you changed.
- `node tests/run.js` (about 10 seconds) tests the rules: home, bank, saves, old saves, region tasks, selling, sound, treasure maps, loadouts. `tests/load.js` loads the game in Node without a browser.
