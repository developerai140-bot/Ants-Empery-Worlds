ANTS WORLD EMPERY  (Alpha 0.4)
2D top-down ant colony game for phones. Runs in any modern browser.

HOW TO RUN
- Easiest: unzip and open index.html in the browser.
- Or upload the whole folder to any static hosting (for example GitHub Pages)
  and open the link on your phone. Press "Play": the game goes fullscreen and landscape by itself.
- iPhone cannot lock orientation or go fullscreen from a web page: the game then turns itself
  sideways in portrait, and "Add to Home Screen" gives a true fullscreen.

CONTROLS
- Joystick (bottom-left): move. On a computer: WASD / arrows.
- Gather button (bottom-right): appears ONLY while you touch a resource. HOLD it until the bar fills
  (on a computer: hold Space or E). One hold = 1 unit.
- Flag: soldiers follow you / guard the nest. On a computer: R.
- Menu buttons (top-left): Colony, Army, Bestiary, Quests, Settings.
- Minimap (top-right) shows the area around you. Tap it to open the full map (on a computer: M).
- The player cannot attack. Run to the nest or call soldiers when a spider chases you.

GAMEPLAY
- Everything starts from zero (Alpha 0.4 reset all old progress). No workers, no resources, no storage chambers.
- Storage chambers (Colony menu): one per resource, levels 1-10, each level costs resources and build time.
  Build time is real time and keeps running while the game is closed.
  Start: build the Mushroom chamber (free, 1 second), gather a mushroom, then build the others.
- To store loot walk onto the dark hole in the middle of the nest: you enter the anthill. Carry the loot to the chamber of
  its resource. Walk to the bright circle at the top to leave. Only built chambers exist inside.
- Only 4 resources exist at once: 2 leaves, 1 acorn, 1 mushroom, each can be gathered 300-1000 times.
- Army menu -> Worker assignment: send workers to a chosen resource. Free workers pick the nearest one.
  A worker costs 1 mushroom. Workers only gather a resource whose storage chamber is built and not full.
- Only one creature (spider) can be on the map; a new one appears no more often than once per 5 minutes.
- Bestiary: Plants / Creatures. Tap a picture to read the full description.
- Progress is saved automatically. Settings -> Saving: save now, show/copy a save code, load from a code.

WHAT'S NEW IN ALPHA 0.4
- Resources are 3x bigger. Rocks are irregular and more realistic.
- Bestiary: only leaves and the spider, images are clickable and open full info.
- Worker assignment per resource.
- Three storage chambers with levels, costs and build times.
- You can enter the anthill and walk through its tunnels and chambers.
- Minimap shows a small area; tap it for the full map.
- All progress was reset by this update (old saves are ignored; only language/sound settings were kept).

FILES
index.html        page
manifest.json     app manifest (fullscreen, landscape)
css/style.css     styles
js/config.js      numbers, balance, world shape
js/i18n.js        Russian / English texts
js/save.js        saving
js/audio.js       sounds and music
js/display.js     fullscreen, landscape, rotation fallback
js/input.js       joystick and buttons
js/world.js       map shape, obstacles, resources
js/game.js        rules (upgrades, orders, quests)
js/entities.js    player, ants, spiders, AI
js/inside.js      the anthill interior (tunnels, chambers)
js/render.js      drawing and ant models
js/ui.js          menus
js/main.js        start-up and main loop
