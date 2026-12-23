ANTS WORLD EMPERY  (Alpha 0.6)
2D top-down ant colony game for phones. Runs in any modern browser.

HOW TO RUN
- Easiest: unzip and open index.html in the browser.
- Or upload the whole folder to any static hosting (for example GitHub Pages)
  and open the link on your phone. Press "Play": the game goes fullscreen and landscape by itself.
- iPhone cannot lock orientation or go fullscreen from a web page: the game then turns itself
  sideways in portrait, and "Add to Home Screen" gives a true fullscreen.

CONTROLS
- Joystick (bottom-left): move. On a computer: WASD / arrows.
- Gather button (bottom-right): appears ONLY while you touch a resource. HOLD it until the bar fills (Space or E).
- Trash button (or Q): drop what you carry. Flag (R): call up to 10 soldiers.
- Crown button: appears next to the queen inside the anthill; opens the Rooms menu.
- Zoom: +/- buttons, two-finger pinch or the mouse wheel (+/- keys).
- Minimap (top-right) shows the area around you, tap it for the full map (M). Settings are the gear next to it.
- Menu (top-left): Army, Worker assignment, Bestiary, Quests. Tap the ant icon at the top to see all your ants.

GAMEPLAY
- Rooms are built and upgraded next to the QUEEN (walk into the anthill through the dark hole in the nest). Build time is real time.
  Start: build the Mushroom chamber (free, 1 second).
- Workers: bring ANY food to the queen and she lays a worker larva. Soldiers (up to 50, unlocked at Queen chamber level 2)
  are ordered in the Army menu. Larvae can be carried to the Crèche to hatch faster.
- Newborn workers run around the queen room until you assign them. Unassigned after being assigned: they run around the nest.
- Worker assignment: use +/- or type the number. Assigned workers also gather while the game is closed.
- Creatures: one at a time, a new one 12 hours AFTER the last is killed. A hunter notices you ("!"), chases after 3 seconds,
  kills with one bite and rests 1.5 s after a kill. Leave its view and it calms down. The anthill and nest area are safe.
- Red ants hold a leaf and a nut near their nest. Kill their queen (soldiers + rally flag) to free the sources; the colony
  comes back after 24 hours.
- Weather: clear, cloudy, rain, thunderstorm, fog.
- Quests: build or upgrade rooms. Rewards are mushrooms.
- Only ants were reset in 0.5; in 0.6 old quests were removed and the map resources were regenerated.

WHAT'S NEW IN ALPHA 0.6
- Weather, new resource textures, new speeds (player 121.5, worker -10%, soldier -5%).
- Rooms menu replaced by the queen. Workers made by feeding the queen. Soldier cap 50, rally 10.
- New creatures (dwarf spider, soil centipede, enchytraeid worm), creature groups in the Bestiary, new alert/chase behaviour.
- Red ant colony. Room quests. Zoom. Update log with version buttons. New title screen and loading screen.
- Settings moved next to the map, new button and menu style, better animations and shorter antennae.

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
js/entities.js    player, ants, creatures, AI
js/red.js         red ant colony
js/weather.js     weather effects
js/changelog.js   update log data
js/inside.js      the anthill interior (tunnels, chambers)
js/render.js      drawing and ant models
js/ui.js          menus
js/main.js        start-up and main loop
