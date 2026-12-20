ANTS WORLD EMPERY  (Alpha 0.2)
2D top-down ant colony game for phones. Runs in any modern browser.

HOW TO RUN
- Easiest: unzip and open index.html in the browser.
- Or upload the whole folder to any static hosting (for example GitHub Pages)
  and open the link on your phone. Press "Play": the game goes fullscreen and landscape by itself.
- iPhone cannot lock orientation or go fullscreen from a web page: the game then turns itself
  sideways in portrait, and "Add to Home Screen" gives a true fullscreen.

CONTROLS
- Joystick (bottom-left): move. On a computer: WASD / arrows.
- Gather button (bottom-right): stand next to food and HOLD it until the circle fills. On a computer: hold Space or E.
- Flag: soldiers follow you / guard the nest. On a computer: R.
- Menu buttons (top-left): Colony, Army, Quests, Settings.
- The player cannot attack. Run to the nest or call soldiers when a spider chases you.

GAMEPLAY
- You start with no workers and no resources. Collect 15 leaves by hand, then create a worker in the Army menu.
- Workers carry food by themselves, soldiers fight spiders. Upgrade Storage, Nursery and Barracks in the Colony menu.
- Spiders never come close to the nest (the safe zone is invisible).
- If a spider eats you, you respawn in the nest and lose 10% of mushrooms.
- Progress is saved automatically in the browser (Alpha 0.2 uses a new save slot).

WHAT'S NEW IN ALPHA 0.2
- Smooth walking: camera locked to the player, smoothed frame time, pixel-snapped camera, only the visible ground is painted.
- Bigger world with an irregular (non-square) shape and a rim at the edge.
- New anatomical models: worker (= player), soldier (huge heart-shaped head, toothed mandibles), queen (Lasius niger style).
  Previews are in the Army menu.
- Invisible nest safe zone, bigger resources, manual gathering (hold the button), no bite button.
- Automatic fullscreen + landscape, manifest.json for installing as an app.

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
