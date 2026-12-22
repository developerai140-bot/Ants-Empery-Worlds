ANTS WORLD EMPERY  (Alpha 0.5)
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
- Colony menu: storage chambers (leaf, mushroom, nut), Queen chamber (5 levels) and Crèche (10 levels). Build time is real time
  and keeps running while the game is closed. Start: build the Mushroom chamber (free, 1 second).
- To store loot walk onto the dark hole in the middle of the nest: you enter the anthill. Carry the loot to the chamber of its
  resource. Walk to the bright circle at the top to leave. Use the trash button (or Q) to drop a wrong resource or larva.
- Ants: Army menu orders an ant (worker 1 mushroom; soldier 20 nuts + 10 mushrooms). A LARVA appears at the queen.
  It hatches by itself (worker 1 min, soldier 2 min 30 s). Inside the anthill walk up to a larva and hold the button to pick it up,
  carry it to the Crèche: there it hatches faster (+1% ... +45%).
- The Queen chamber sets the worker limit (5/10/20/40/50) and unlocks soldiers (level 2+). Soldier limit = half of the worker limit.
- Newborn workers run around the queen room until you assign them (menu with the compass icon: Worker assignment).
  Assigned workers go out, gather the chosen resource and carry it into the anthill to the right chamber.
  A worker taken off a resource runs around the nest on the surface. Soldiers go out at once and guard the nest.
- Tap the ant icon at the top to see how many ants you have (workers, soldiers, larvae).
- Assigned workers keep gathering while the game is closed or minimised (about 1 item per 30 s per worker, max 12 h).
- Only 4 resources exist at once: 2 leaves, 1 nut, 1 mushroom (3 leaf kinds, 3 mushroom kinds). Each can be gathered 300-1000 times.
- The creature (spider) kills any ant or you with one bite and chases 10% faster than the player. Only one creature at a time,
  a new one no more often than once per 5 minutes. The anthill and the area around the nest are safe.
- Bestiary: Plants (Leaves, Mushrooms, Nuts) and Creatures. Tap a picture to read the full description.
- Settings: Update log (a red dot shows an unread new version), saving, save code.

WHAT'S NEW IN ALPHA 0.5
- Update log, Drop button, resource and creature models on the map and minimap.
- Bestiary sections Leaves / Mushrooms / Nuts; porcini, birch bolete, fly agaric.
- Nursery and Barracks removed; Queen chamber and Crèche added.
- Larvae, ants born in the queen room, workers carry loot inside, assignment menu, Ants window.
- AFK gathering, one-hit creature, creature 10% faster than the player.
- Only ants were reset by this update; resources, chambers and quests are kept.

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
