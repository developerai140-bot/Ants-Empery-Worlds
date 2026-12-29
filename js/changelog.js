(function (A) {
  'use strict';

  // Журнал обновлений: показывается в Настройках. Новые версии добавляем сверху.
  A.CHANGELOG = {
    ru: [
      { v: 'Alpha 0.7', date: '24.12.2026', items: [
        'Исправлена ошибка: после прокачки королевы на максимум меню комнат открывалось только один раз',
        'Рабочие ходят только к источникам, которые вы пометили флажком (подойдите к ресурсу, нажмите кнопку флажка)',
        'Бои с красными муравьями на шансах: рабочий против рабочего 50/50, красный солдат против рабочего 0/100, солдат против солдата 50/50 (+1% за уровень), несколько нападающих снижают шанс на 2% за каждого',
        'Красное гнездо живое: рабочие носят добычу с захваченных источников, королева пополняет колонию',
        'Двойное нажатие на флаг пополняет отряд: на место погибших приходят другие солдаты',
        'С склада можно взять еду и отнести королеве',
        'Ясли ускоряют личинку, только когда она в самой комнате',
        'Добыча дольше: 5 секунд у игрока и 10 секунд у рабочих',
        'После смерти остаётся труп примерно на 5 секунд',
        'Скорость: ночью +5%, дождь −5%, туман +5% (не складываются: дождь сильнее ночи, ночь сильнее тумана)',
        'Во время дождя может появиться туман; молнии бьют в случайное время, вспышка держится от 30 мс до 5 секунд, звук грома стал реалистичнее',
        'Задания на каждый уровень каждой комнаты, награды меньше и разнообразнее',
        'Масштаб можно отключить в настройках; кнопки масштаба и настройки рядом с картой',
        'Армия и задания справа под картой; бестиарий внутри «Армии»; таймер существ в «Армии»; рядом с настройками таймер красных муравьёв',
        'Солдаты на картах — крупные чёрные точки',
        'Подписи над комнатами короче: название и уровень',
        'У существ характеристики в новом виде',
        'Новые реалистичные модели ресурсов и существ, новые текстуры земли, воды, песка и камней',
        'Сохранение: убран код сохранения, игра сама загружает данные, добавлена кнопка «Сохранить»'
      ] },
      { v: 'Alpha 0.6', date: '23.12.2026', items: [
        'Погода: ясно, облачно, дождь, гроза и туман',
        'Улучшены текстуры и модели ресурсов; у грибов осталась только шляпка и ножка',
        'Игрок на 10% медленнее, рабочие на 10% медленнее игрока, солдаты на 5% медленнее',
        'Меню «Колония» убрано: комнаты строятся и улучшаются у королевы в муравейнике',
        'Рабочих создаёт королева: принесите ей любую еду. Из Армии рабочие убраны',
        'Существо замечает вас: «!», через 3 секунды погоня, поле зрения шире. Потеряли из виду — перестаёт. После убийства 1,5 секунды отдыхает',
        'Существа теперь появляются раз в 12 часов, таймер идёт после убийства. Волк убран',
        'Новые существа: карликовый паук, почвенная сколопендра, энхитреида',
        'Бестиарий: группы существ (Паукообразные, Многоножки, Ракообразные, Черви, Моллюски, Летуны, Наземные насекомые)',
        'Красные муравьи держат лист и орех. Убейте их королеву: колония гибнет и возрождается через сутки',
        'Солдат до 50, созвать можно до 10 (не зависит от комнат)',
        'Новые задания: постройка и улучшение комнат, старые удалены',
        'Масштаб: кнопки +/−, щипок или колесо мыши',
        'Распределение рабочих: число можно вписать вручную',
        'Журнал обновлений с кнопками версий',
        'Настройки перенесены к карте; новый вид кнопок и меню',
        'Новая заставка с живым превью и экран загрузки',
        'Улучшены анимации; усики муравьёв стали короче и аккуратнее; убраны бесполезные личинки в комнате королевы'
      ] },
      { v: 'Alpha 0.5', date: '22.12.2026', items: [
        'Журнал обновлений в настройках',
        'Кнопка «Выбросить»: если взяли не тот ресурс или не ту личинку',
        'На карте и миникарте теперь модельки ресурсов и существ (муравьи остались точками)',
        'Бестиарий: у растений три раздела — Листья, Грибы, Орехи. Добавлены белый гриб, подосиновик и мухомор',
        'Грибы бывают трёх видов с разным шансом появления и запасом',
        'Комнаты Детская и Казарма удалены. Новые: Камера королевы (5 уровней) и Ясли (10 уровней)',
        'Камера королевы определяет максимум рабочих и открывает солдат и их уровни',
        'Личинки появляются у королевы. Рабочая вылупляется за 1 минуту, солдат за 2 минуты 30 секунд. В Яслях быстрее',
        'Муравьи появляются в комнате королевы. Нераспределённые рабочие остаются там, солдаты сразу выходят охранять гнездо',
        'Если рабочего сняли с ресурса, он бегает у гнезда на поверхности',
        'Рабочие сами заносят добычу в гнездо, в камеру своего ресурса',
        'Отдельное меню «Распределение рабочих» и окно «Муравьи» (нажмите на значок муравья вверху)',
        'Рабочие добывают ресурсы и пока игра закрыта: чем больше рабочих на ресурсе, тем больше добыча',
        'Существа убивают с одного удара и в погоне быстрее игрока на 10%',
        'Все муравьи сброшены из-за обновления, остальной прогресс сохранён'
      ] },
      { v: 'Alpha 0.4', date: '', items: [
        'Ресурсы в 3 раза крупнее, камни неправильной формы',
        'Камеры хранения для листьев, грибов и орехов с уровнями',
        'Можно зайти в муравейник и ходить по туннелям',
        'Миникарта показывает участок вокруг игрока, по нажатию открывается полная карта',
        'Распределение рабочих по ресурсам',
        'Бестиарий с кликабельными картинками'
      ] },
      { v: 'Alpha 0.3', date: '', items: [
        'Всего 4 ресурса на карте, каждый можно добыть 300–1000 раз',
        'Листья трёх видов: сосна, берёза, клён',
        'Остров окружён водой, водоёмы разной формы',
        'Бестиарий, сохранение прогресса, код сохранения',
        'Одно существо раз в 5 минут'
      ] },
      { v: 'Alpha 0.2', date: '', items: [
        'Плавная ходьба, мир неквадратной формы',
        'Анатомические модели рабочего, солдата и королевы',
        'Ручной сбор: зажмите кнопку рядом с ресурсом',
        'Полный экран и горизонтальный режим'
      ] },
      { v: 'Alpha 0.1', date: '', items: ['Первая версия: мир, муравейник, рабочие, солдаты, пауки, задания'] }
    ],
    en: [
      { v: 'Alpha 0.7', date: '24.12.2026', items: [
        'Fixed: after maxing the queen the rooms menu opened only once',
        'Workers only go to sources you marked with a flag (walk up to a resource and press the flag button)',
        'Fights with red ants use chances: worker vs worker 50/50, red soldier vs worker 0/100, soldier vs soldier 50/50 (+1% per level), each extra attacker lowers the chance by 2%',
        'The red nest is alive: workers carry loot from the captured sources, the queen refills the colony',
        'Double-tap the flag to refill the squad: other soldiers replace the dead ones',
        'You can take food from a storage chamber and bring it to the queen',
        'The Crèche speeds up a larva only while it is inside the room',
        'Longer gathering: 5 seconds for the player, 10 for workers',
        'A corpse stays for about 5 seconds after death',
        'Speed: night +5%, rain −5%, fog +5% (they do not stack: rain beats night, night beats fog)',
        'Fog can appear during rain; lightning strikes at random times, the flash lasts from 30 ms to 5 s, thunder sounds more realistic',
        'Quests for every level of every room, smaller and more varied rewards',
        'Zoom can be turned off in settings; zoom buttons and settings are next to the map',
        'Army and quests on the right under the map; the bestiary is inside the Army; creature timer in the Army; red ant timer next to settings',
        'Soldiers on the maps are bigger black dots',
        'Labels above rooms are shorter: name and level',
        'Creatures have stats in the new format',
        'New realistic models of resources and creatures, new textures for ground, water, sand and rocks',
        'Saving: the save code is gone, the game loads your data by itself, a Save button was added'
      ] },
      { v: 'Alpha 0.6', date: '23.12.2026', items: [
        'Weather: clear, cloudy, rain, thunderstorm and fog',
        'Better textures and models of resources; mushrooms keep only a cap and a stem',
        'Player is 10% slower, workers 10% slower than the player, soldiers 5% slower',
        'The Colony menu is gone: build and upgrade rooms next to the queen inside the anthill',
        'The queen makes workers: bring her any food. Workers removed from the Army',
        'A creature notices you: "!", 3 seconds later it gives chase with a wider view. Lose it and it calms down. It rests 1.5 s after a kill',
        'Creatures now appear every 12 hours, the timer runs after a kill. The wolf spider is gone',
        'New creatures: dwarf spider, soil centipede, enchytraeid worm',
        'Bestiary: creature groups (Arachnids, Centipedes, Crustaceans, Worms, Molluscs, Flyers, Ground insects)',
        'Red ants hold a leaf and a nut. Kill their queen: the colony dies and returns in a day',
        'Up to 50 soldiers, up to 10 can be rallied (not changed by rooms)',
        'New quests: build and upgrade rooms, old ones removed',
        'Zoom: +/- buttons, pinch or mouse wheel',
        'Worker assignment: type the number by hand',
        'Update log with version buttons',
        'Settings moved next to the map; new look of buttons and menus',
        'New title screen with a live preview and a loading screen',
        'Better animations; shorter, neater ant antennae; useless larvae in the queen room removed'
      ] },
      { v: 'Alpha 0.5', date: '22.12.2026', items: [
        'Update log in Settings',
        'Drop button: for a wrong resource or a wrong larva',
        'Resource and creature models on the map and minimap (ants stay dots)',
        'Bestiary: plants have three sections: Leaves, Mushrooms, Nuts. Added porcini, birch bolete and fly agaric',
        'Mushrooms come in three kinds with different chances and amounts',
        'Nursery and Barracks rooms removed. New: Queen chamber (5 levels) and Crèche (10 levels)',
        'The Queen chamber sets the worker limit and unlocks soldiers and their levels',
        'Larvae appear at the queen. A worker hatches in 1 minute, a soldier in 2 min 30 s. Faster in the Crèche',
        'Ants appear in the queen room. Unassigned workers stay there, soldiers go out to guard the nest',
        'A worker taken off a resource runs around the nest on the surface',
        'Workers carry loot into the anthill, to the chamber of their resource',
        'Separate Worker assignment menu and an Ants window (tap the ant icon at the top)',
        'Workers keep gathering while the game is closed: more workers on a resource, more loot',
        'Creatures kill in one hit and chase 10% faster than the player',
        'All ants were reset by this update, other progress is kept'
      ] },
      { v: 'Alpha 0.4', date: '', items: [
        'Resources are 3x bigger, rocks are irregular',
        'Storage chambers for leaves, mushrooms and nuts with levels',
        'You can enter the anthill and walk its tunnels',
        'Minimap shows the area around you, tap it for the full map',
        'Worker assignment per resource',
        'Bestiary with clickable pictures'
      ] },
      { v: 'Alpha 0.3', date: '', items: [
        'Only 4 resources on the map, each can be gathered 300–1000 times',
        'Three leaf kinds: pine, birch, maple',
        'The island is surrounded by water, ponds have different shapes',
        'Bestiary, progress saving, save code',
        'One creature every 5 minutes'
      ] },
      { v: 'Alpha 0.2', date: '', items: [
        'Smooth walking, non-square world',
        'Anatomical models of worker, soldier and queen',
        'Manual gathering: hold the button next to a resource',
        'Fullscreen and landscape mode'
      ] },
      { v: 'Alpha 0.1', date: '', items: ['First version: world, anthill, workers, soldiers, spiders, quests'] }
    ]
  };
})(window.AWE);
