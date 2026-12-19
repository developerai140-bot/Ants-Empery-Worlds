ANTS WORLD EMPERY  (Alpha 0.1)
2D top-down ant colony game for phones. Runs in any modern browser.

HOW TO RUN
- Easiest: unzip and open index.html in the browser.
- Or upload the whole folder to any static hosting (for example GitHub Pages)
  and open the link on your phone.

CONTROLS
- Joystick (bottom-left): move. On a computer: WASD / arrows.
- Red button: bite (hold). On a computer: Space.
- Flag: soldiers follow you / guard the nest. On a computer: R.
- Menu buttons (left): Colony, Army, Quests, Settings.

GAMEPLAY
- Stand next to food for a moment to pick it up, carry it into the nest in the middle of the map.
- Create workers (they carry food by themselves) and soldiers (they fight spiders) in the Army menu.
- Upgrade Storage, Nursery and Barracks in the Colony menu.
- Spiders do not enter the dashed safe zone around the nest.
- If a spider eats you, you respawn in the nest and lose 10% of mushrooms.
- Progress is saved automatically in the browser.

FILES
index.html        page
css/style.css     styles
js/config.js      numbers and balance
js/i18n.js        Russian / English texts
js/save.js        saving
js/audio.js       sounds and music
js/input.js       joystick and buttons
js/world.js       map, obstacles, resources
js/game.js        rules (upgrades, orders, quests)
js/entities.js    player, ants, spiders, AI
js/render.js      drawing
js/ui.js          menus
js/main.js        start-up and main loop
