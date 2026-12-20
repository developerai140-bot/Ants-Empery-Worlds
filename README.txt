ANTS WORLD EMPERY  (Alpha 0.3)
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
- The player cannot attack. Run to the nest or call soldiers when a spider chases you.

GAMEPLAY
- You start with no workers and no resources.
- Only 4 resources exist at once: 2 leaves, 1 acorn, 1 mushroom. One resource can be gathered 300-1000 times,
  then it is used up and a new one grows somewhere near the nest.
- Leaves have shapes and chances: pine needle (50%, 300-450 times), birch (35%, 450-700), maple (15%, 700-1000).
- A worker costs 1 mushroom. Workers carry food by themselves, soldiers fight spiders.
- Only one creature (spider) can be on the map; a new one appears no more often than once per 5 minutes.
- The island is surrounded by water. Small ponds have different shapes.
- Bestiary has two groups: Plants and Creatures.
- Progress is saved automatically (every few seconds, on every important action and when you leave).
  Settings -> Saving: save now, show/copy a save code, load from a code (moves progress between devices).

WHAT'S NEW IN ALPHA 0.3
- Resource limits, 300-1000 gathers per resource, three leaf shapes, no circles around player/resources.
- Water around the island, irregular ponds, a bit bigger map.
- Bestiary menu (Plants / Creatures). Player is worker-sized. Player and worker 10% slower.
- One creature per 5 minutes. Worker costs 1 mushroom. Smaller resource panel. Smaller ant abdomens.
- Gather button only on touching a resource. Full progress saving (world, resources, player, spider timer) with backup and export code.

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
js/render.js      drawing and ant models
js/ui.js          menus
js/main.js        start-up and main loop
