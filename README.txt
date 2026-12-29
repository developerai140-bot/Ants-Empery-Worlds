ANTS WORLD EMPERY  (Alpha 0.7)
2D top-down ant colony game for phones. Runs in any modern browser.

HOW TO RUN
- Easiest: unzip and open index.html in the browser.
- Or upload the whole folder to any static hosting (for example GitHub Pages)
  and open the link on your phone. Press "Play": the game goes fullscreen and landscape by itself.
- iPhone cannot lock orientation or go fullscreen from a web page: the game then turns itself
  sideways in portrait, and "Add to Home Screen" gives a true fullscreen.

CONTROLS
- Joystick (bottom-left): move. On a computer: WASD / arrows.
- Gather button (bottom-right): appears ONLY while you touch a resource. HOLD it for 5 seconds (Space or E).
- Flag button next to it: mark the source you touch. Workers only go to marked sources.
- Trash button (or Q): drop what you carry. Rally flag (R): call up to 10 soldiers; double-tap to refill the squad.
- Crown button: next to the queen inside the anthill; opens the Rooms menu. Green arrow button: take food from a storage chamber.
- Under the minimap: Army (with the Bestiary) and Quests. Next to the minimap: Settings, red-ant timer, zoom +/-.
- Left menu: Worker assignment (type the number or use +/-). Tap the ant icon at the top to see all your ants.

GAMEPLAY
- Rooms are built and upgraded next to the QUEEN (walk into the anthill through the dark hole in the nest).
- Workers: bring ANY food to the queen. Food can be taken from a storage chamber inside the anthill.
- Workers gather only from sources YOU marked (flag). Gathering takes 5 s for the player and 10 s for workers.
- Larvae hatch faster only while they lie inside the Crèche room.
- Red ants fight with chances, not health: worker vs worker 50/50; red soldier vs worker 0/100; soldier vs soldier 50/50
  (+1% per soldier level); every extra attacker lowers the chance by 2%. Their nest is alive: workers carry loot from the
  captured sources and the queen refills the colony. Killing the queen kills the colony for 24 hours.
- Ant bodies stay for about 5 seconds after death.
- Speed buffs do not stack: rain -5% > night +5% > fog +5% > day 0. Fog can appear during rain.
- Lightning strikes at random times, the flash lasts 30 ms - 5 s.
- Quests: one for every level of every room.
- Progress saves automatically and loads when you enter the game; Settings has a Save button just in case.

WHAT'S NEW IN ALPHA 0.7
- Fixed: Rooms menu could be opened only once after maxing the queen.
- Marks for sources, chance-based fights, living red nest, rally refill, taking food from storage, corpses,
  weather speed buffs, realistic lightning, new realistic models and textures, quests per room level,
  layout changes (zoom can be turned off), shorter room labels, new creature stat format.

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
