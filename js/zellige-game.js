/* Zellige game: ten works of Fez and Tetouan, each one in five steps, alone or with the family, and free creation.
   Everything runs in the browser. Texts: _data/zellige_game.yml, names in Darija: _data/zellige_names.yml, shapes and panels: js/zellige-game-shapes.js, drawings: js/zellige-game-art.js,
   designs of Marrakech: js/zellige-game-designs.js, moods and surprises: js/zellige-game-colors.js, rooms: js/zellige-game-riad.js, gates of Fez and Meknes: js/zellige-game-gates.js, steps: js/zellige-game-engine.js and js/zellige-game-steps.js, sounds: js/zellige-game-sound.js, music: js/zellige-game-music.js, people: js/ramadan-game-people.js */
(function () {
    'use strict';

    const root = document.getElementById('zellige-game'), art = window.ZelligeArt, shapes = window.ZelligeShapes, people = window.RamadanGamePeople, engine = window.ZelligeGame, designs = window.ZelligeDesigns, riad = window.ZelligeRiad, tint = window.ZelligeColors;
    if (!root || !art || !shapes || !people || !engine || !designs || !riad || !tint) return;
    const lang = document.documentElement.lang;
    // French: no line break before ? ! :
    const read = JSON.parse(document.getElementById('zellige-game-data').textContent, function (name, value) { return typeof value === 'string' && lang === 'fr' ? value.replace(/ ([?!:%])/g, '\u00a0$1') : value; }), data = read.texts, ui = data.ui;
    const names = { colors: read.names.colors, shapes: Object.assign({}, read.names.shapes.fes, read.names.shapes.tetouan) };
    const KEY = 'zellige-game', MODES = ['learn', 'family', 'free'], WHO = ['boy', 'girl'], WORKS = shapes.PANELS, FREE = designs.DESIGNS.concat(shapes.PANELS.slice(0, 5), shapes.MORE, shapes.PANELS.slice(5));
    const STEPS = { fes: ['knead', 'fire', 'glaze', 'cut', 'lay'], tetouan: ['knead', 'trace', 'paint', 'fire', 'lay'] };
    const ICONS = { knead: 'droplet-half', fire: 'fire', glaze: 'palette-fill', cut: 'hammer', trace: 'scissors', paint: 'brush-fill', lay: 'grid-3x3-gap-fill' };
    const COLORS = ['#1a2a86', '#1f7a5a', '#f0c040', '#8f1f1c', '#3fb3ab'], MOST = 5;
    const calm = !!window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* ---------- Small tools ---------- */
    function el(tag, attributes, children) {
        const node = document.createElement(tag);
        Object.keys(attributes || {}).forEach(function (name) {
            const value = attributes[name];
            if (name === 'html') node.innerHTML = value;
            else if (name === 'text') node.textContent = value;
            else if (name.slice(0, 2) === 'on') node.addEventListener(name.slice(2), value);
            else if (value !== false && value !== undefined) node.setAttribute(name, value === true ? '' : value);
        });
        (children || []).forEach(function (child) { if (child) node.append(child); });
        return node;
    }
    const fill = function (text, values) { return Object.keys(values).reduce(function (result, name) { return result.split(name).join(values[name]); }, text); };
    const icon = function (name) { return '<i class="bi bi-' + name + '" aria-hidden="true"></i>'; };
    // In Arabic the game does not speak to a girl as to a boy
    const own = function () { return who() === 'girl' && data.girl || {}; };
    const textOf = function (name) { return own()[name] || ui[name]; };
    const tip = function (name) { return own().tips && own().tips[name] || ui.tips[name]; };
    const howTo = function (name) { return own().steps && own().steps[name] || ui.steps[name][1]; };
    const sayOf = function (name) { return own().say && own().say[name] || ui.say[name]; };
    const cityOf = function (id) { return shapes.panel(id).city; };
    const pairOf = function (kind, id) { return kind === 'color' ? names.colors[id] : names.shapes[id]; };
    // Name in Arabic letters, and in Latin letters outside the Arabic page
    const nameNode = function (kind, id) { const pair = pairOf(kind, id); return el('b', { class: 'zl-name' }, [el('span', { lang: 'ar', dir: 'rtl', text: pair[0] }), lang === 'ar' ? null : ' ', lang === 'ar' ? null : el('span', { class: 'zl-latin', text: pair[1] })]); };
    const meaning = function (kind, id) { return kind === 'color' ? data.colors[id] : data.shapes[id][0]; };
    function track(name, values) { if (window.gtag) window.gtag('event', name, values || {}); }

    /* ---------- Full screen: at once on phones and tablets, with a button on computers ---------- */
    // The iPhone has no full screen for web pages: there the game fills the page and the button is not shown
    const page = document.documentElement, touch = !!window.matchMedia && window.matchMedia('(hover: none) and (pointer: coarse)').matches;
    const enterFull = page.requestFullscreen || page.webkitRequestFullscreen, leaveFull = document.exitFullscreen || document.webkitExitFullscreen;
    const canFull = !!enterFull && !!leaveFull && (document.fullscreenEnabled || document.webkitFullscreenEnabled) === true;
    const isFull = function () { return !!(document.fullscreenElement || document.webkitFullscreenElement); };
    let leftFull = 0;
    function fullScreen(wanted) {
        if (!canFull || wanted === isFull()) return;
        // Some browsers refuse or answer without a promise: the game goes on in the page
        try {
            const answer = wanted ? enterFull.call(page, { navigationUI: 'hide' }) : leaveFull.call(document);
            if (answer && answer.catch) answer.catch(function () { return null; });
        } catch (error) { return; }
    }
    ['fullscreenchange', 'webkitfullscreenchange'].forEach(function (name) {
        document.addEventListener(name, function () {
            if (!isFull()) leftFull = Date.now();
            if (view) view.paintSwitches();
        });
    });

    /* ---------- What the browser keeps ---------- */
    let store = {};
    try { store = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (error) { store = {}; }
    function save() { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (error) { return; } }
    if (MODES.indexOf(store.mode) < 0) store.mode = 'learn';
    if (WHO.indexOf(store.who) < 0) store.who = '';
    // The pieces of the patterns are grouped in another way since version 2: older colours would fall on the wrong pieces
    if (store.v !== 2) { store.v = 2; store.free = store.open = store.way = null; }
    // works: { id: { stars, colors chosen by the child } }, cut: shapes already cut, free: colours of each pattern, open: angle of each star pattern, way: how its pieces are divided, mood: the mood it wears
    ['works', 'cut', 'free', 'open', 'way', 'mood'].forEach(function (name) { if (!store[name] || typeof store[name] !== 'object') store[name] = {}; });
    if (!Array.isArray(store.players) || store.players.length < 2 || store.players.length > MOST || !store.players.every(function (player) { return player && typeof player.name === 'string'; })) store.players = [{ name: '' }, { name: '' }];
    const doneOf = function (index) { return store.works[WORKS[index].id]; };
    const missing = function (from) { for (let i = 0; i < WORKS.length; i++) { const index = (from + i) % WORKS.length; if (!doneOf(index)) return index; } return -1; };
    const count = function () { return WORKS.filter(function (work, i) { return doneOf(i); }).length; };
    const rank = function () { const n = count(); return n >= WORKS.length ? 2 : n > 2 ? 1 : 0; };
    let work = Math.max(0, missing(0));

    /* ---------- Sounds ---------- */
    let audio = null, sounds = null, music = null;
    function startAudio() {
        if (store.mute || !window.ZelligeGameSound) return;
        try {
            if (!audio) { audio = new (window.AudioContext || window.webkitAudioContext)(); sounds = window.ZelligeGameSound(audio); music = window.ZelligeGameMusic ? window.ZelligeGameMusic(audio) : null; }
            if (audio.state === 'suspended') audio.resume();
        } catch (error) { audio = sounds = music = null; }
        tune();
    }
    function tune(level) { if (music) music.set({ on: !store.mute && store.music !== false && page.classList.contains('ag-open'), level: level || 1 }); }
    // The engine calls the sounds by name; nothing is heard when the player has switched them off
    const speaker = {}, LASTING = ['roar', 'water'];
    ['stomp', 'blub', 'bubble', 'stone', 'clap', 'thud', 'scoop', 'blaze', 'hiss', 'roar', 'water', 'call', 'wrong', 'clack', 'dip', 'brush', 'tak', 'slice', 'crack', 'crumble', 'pull', 'pickup', 'place', 'dust', 'scrub', 'pour', 'flip', 'reveal', 'youyou', 'stamp', 'gift', 'party', 'quiet'].forEach(function (name) {
        speaker[name] = function (value) { if (!sounds || audio.state !== 'running') return; if (LASTING.indexOf(name) >= 0) sounds[name](store.mute ? 0 : value); else if (!store.mute || name === 'quiet') sounds[name](value); };
    });
    document.addEventListener('visibilitychange', function () {
        if (audio) { if (document.hidden) audio.suspend(); else audio.resume(); }
        if (view && view.game) view.game.pause(document.hidden || !!openCard);
        playDemo();
    });

    /* ---------- Before the game ---------- */
    const player = function () { return run && run.mode === 'family' ? store.players[run.turn] : store; };
    const who = function () { return player().who; };
    const nameOf = function (player, index) { return player.name.trim() || fill(ui.player, { COUNT: index + 1 }); };
    // Inside an Arabic sentence, a name in Latin letters keeps its own direction
    // Everybody is in the last scene and in the picture
    const family = function () { return run.mode === 'family' ? store.players.map(function (one, i) { return { who: one.who, look: i }; }) : null; };
    const inText = function (index) { const name = nameOf(store.players[index], index); return lang === 'ar' ? '\u2068' + name + '\u2069' : name; };
    const starsText = function (count) { return '★★★'.slice(0, count) + '☆☆☆'.slice(0, 3 - count); };
    const demo = el('canvas', { class: 'zl-demo', 'aria-hidden': 'true' }), form = el('div', { class: 'ag-form' });
    root.append(el('div', { class: 'ag-setup' }, [demo, form]));
    const pictures = {};
    // The panel of a work, with the colours of the child when it is finished
    // Drawings that take time are made one after the other, one for each frame
    const jobs = [], nextJob = function () { const job = jobs.shift(); if (job) job(); if (jobs.length) requestAnimationFrame(nextJob); };
    const later = function (job) { jobs.push(job); if (jobs.length === 1) requestAnimationFrame(nextJob); };
    // Free creation: the last pattern, and what it wears: the colours of the player, or its first mood
    const pattern = function () { return FREE.some(function (one) { return one.id === store.pattern; }) ? store.pattern : FREE[0].id; }, looks = {};
    const moodOf = function (id, name) { const open = store.open[id], key = [id, open || '', name].join(' '); return looks[key] || (looks[key] = tint.mood(function (way) { return shapes.panel(id, open, way); }, name)); };
    const look = function (id) { const first = !store.free[id] && shapes.panel(id).mood, found = first ? moodOf(id, first) : { sets: store.free[id], way: store.way[id] }; return { sets: Object.assign({}, found.sets), way: found.way || '', mood: first || store.mood[id] || '' }; };
    function designPicture(id, size) {
        const canvas = el('canvas', { width: size, height: size, 'aria-hidden': 'true' });
        later(function () {
            const key = id + JSON.stringify(store.free[id] || '') + (store.open[id] || '') + (store.way[id] || ''), one = look(id);
            if (!pictures[key]) pictures[key] = art.panelPicture(shapes.panel(id, store.open[id], one.way), size * 0.96, 1, { sets: one.sets }).canvas;
            canvas.getContext('2d').drawImage(pictures[key], 0, 0, size, size);
        });
        return canvas;
    }
    function panelPicture(index, size) {
        const id = WORKS[index].id, colors = doneOf(index) && doneOf(index).colors, key = id + size + JSON.stringify(colors || 0);
        if (!pictures[key]) pictures[key] = art.panelPicture(shapes.panel(id), size * 0.96, 1, { colors: colors }).canvas;
        const canvas = el('canvas', { width: size, height: size, 'aria-hidden': 'true' }), from = pictures[key], c = canvas.getContext('2d');
        c.drawImage(from, 0, 0, from.width, from.height, 0, 0, size, size);
        return canvas;
    }
    const rankNode = function () { const one = (own().ranks || ui.ranks)[rank()]; return el('span', {}, [ui.rank + ' : ', el('b', { lang: 'ar', dir: 'rtl', text: one[0] }), one[1] ? ' ' + one[1] + ' (' + one[2] + ')' : '']); };
    function drawSetup(focus) {
        const parts = [
            el('h2', { class: 'ag-title', text: ui.how }),
            el('div', { class: 'ag-segments', role: 'radiogroup', 'aria-label': ui.how }, MODES.map(function (mode) {
                return el('label', {}, [el('input', { type: 'radio', name: 'zl-mode', value: mode, checked: mode === store.mode, onchange: function () { store.mode = mode; save(); drawSetup('input[value="' + mode + '"]'); playDemo(true); } }), el('span', { text: ui.modes[mode] })]);
            })),
            el('p', { text: ui.mode_text[store.mode] })
        ];
        if (store.mode === 'family') {
            const list = store.players;
            parts.push(el('ol', { class: 'ag-players' }, list.map(function (player, i) {
                return el('li', {}, [
                    el('span', { class: 'zl-dot', style: '--c:' + COLORS[i] }),
                    el('input', { type: 'text', class: 'ag-name', maxlength: 12, value: player.name, placeholder: fill(ui.player, { COUNT: i + 1 }), 'aria-label': ui.first_name + ' (' + fill(ui.player, { COUNT: i + 1 }) + ')', autocomplete: 'off', oninput: function () { player.name = this.value; save(); } }),
                    list.length > 2 ? el('button', { type: 'button', class: 'ag-remove', 'aria-label': fill(ui.remove, { NAME: nameOf(player, i) }), text: '×', onclick: function () { list.splice(i, 1); save(); drawSetup('.ag-name'); } }) : null,
                    el('label', { class: 'zl-check' }, [el('input', { type: 'checkbox', checked: !!player.small, onchange: function () { player.small = this.checked; save(); } }), ui.small])
                ]);
            })));
            if (list.length < MOST) parts.push(el('button', { type: 'button', class: 'ag-add', text: '+ ' + ui.add, onclick: function () { list.push({ name: '' }); save(); drawSetup('li:last-child .ag-name'); } }));
        }
        if (store.mode !== 'free') {
            const start = el('button', { type: 'button', class: 'ag-button is-main', onclick: open }), paintStart = function () { start.textContent = fill(ui.start_at, { NAME: data.works[WORKS[work].id][0] }); };
            paintStart();
            // The two schools, one under the other
            ['fes', 'tetouan'].forEach(function (city) {
                parts.push(el('div', { class: 'zl-town is-' + city }, [el('h3', { text: ui.towns[city] }), el('p', { text: ui.town_text[city] }), el('div', { class: 'zl-shelf', role: 'radiogroup', 'aria-label': ui.towns[city] }, WORKS.map(function (item, i) {
                    if (item.city !== city) return null;
                    const won = doneOf(i), text = data.works[item.id];
                    return el('label', { title: text[1] }, [
                        el('input', { type: 'radio', name: 'zl-work', value: item.id, checked: i === work, 'aria-label': text[0] + (won ? ', ' + fill(ui.stars, { COUNT: won.stars }) : ''), onchange: function () { work = i; paintStart(); playDemo(true); } }),
                        el('span', {}, [panelPicture(i, 168), el('b', { text: text[0] }), el('small', { 'aria-hidden': 'true', text: won ? starsText(won.stars) : '' })])
                    ]);
                }))]));
            });
            if (store.mode === 'learn') parts.push(el('label', { class: 'zl-check' }, [el('input', { type: 'checkbox', checked: !!store.little, onchange: function () { store.little = this.checked; save(); } }), textOf('little')]));
            parts.push(el('div', { class: 'ag-actions' }, [start]));
            const total = Object.keys(names.shapes).length;
            parts.push(el('p', { class: 'zl-rank' }, [rankNode(), el('span', { text: fill(ui.cut, { COUNT: Object.keys(store.cut).length, TOTAL: total }) }), el('a', { href: '#zellige-shapes', text: ui.all_shapes })]));
        } else {
            const start = el('button', { type: 'button', class: 'ag-button is-main', onclick: open }), paintStart = function () { start.textContent = data.designs[pattern()] ? fill(ui.start_at, { NAME: data.designs[pattern()][0] }) : ui.start; };
            paintStart();
            parts.push(el('div', { class: 'zl-town is-riad' }, [el('h3', { text: ui.manner }), el('p', { text: ui.manner_text }), el('div', { class: 'zl-shelf is-designs', role: 'radiogroup', 'aria-label': ui.manner }, designs.DESIGNS.map(function (item) {
                const text = data.designs[item.id];
                return el('label', { title: text[1] }, [el('input', { type: 'radio', name: 'zl-design', value: item.id, checked: item.id === pattern(), 'aria-label': text[0], onchange: function () { store.pattern = item.id; save(); paintStart(); playDemo(true); } }), el('span', {}, [designPicture(item.id, 190), el('b', { text: text[0] })])]);
            }))]), el('div', { class: 'ag-actions' }, [start]));
        }
        parts.push(el('p', { class: 'zl-origin', html: icon('patch-check-fill') + ' ' }, [ui.origin]), el('p', { class: 'ag-small', text: ui.private }));
        form.replaceChildren.apply(form, parts);
        const wanted = focus && form.querySelector(focus);
        if (wanted) wanted.focus({ preventScroll: true });
        // The list of shapes on the page shows what the child has already cut
        document.querySelectorAll('[data-shape]').forEach(function (node) { node.classList.toggle('is-cut', !!store.cut[node.dataset.shape]); });
    }
    // The panel is laid alone above the form while the visitor can see it. fresh: another work was chosen
    let show = null, seen = false;
    const demoGame = function () {
        // Free creation: the pattern in the rooms of a riad
        if (store.mode === 'free') { const id = pattern(), one = look(id); show.play('free', { panel: id, open: store.open[id], way: one.way, sets: one.sets, room: designs.find(id) ? designs.find(id).room : 'patio', who: 'girl', demo: true }); return; }
        show.play('lay', { panel: WORKS[work].id, who: store.who || (Math.random() < 0.5 ? 'boy' : 'girl'), demo: true }); show.bot(1);
    };
    function playDemo(fresh) {
        const on = seen && !page.classList.contains('ag-open') && !document.hidden;
        if (on && (!show || fresh)) {
            if (!show) show = engine(demo, { calm: calm, names: names, stamp: data.stamp, top: function () { return 6; }, on: function (name) { if (name === 'end') setTimeout(function () { if (show && !page.classList.contains('ag-open')) demoGame(); }, 1200); } });
            show.pause(false);
            demoGame();
            if (calm) { show.run(6); setTimeout(function () { if (show) show.pause(true); }, 120); }
        } else if (show && !calm) show.pause(!on);
    }
    if (window.IntersectionObserver) new IntersectionObserver(function (list) { seen = list[list.length - 1].isIntersecting; playDemo(); }).observe(demo.parentNode);
    else { seen = true; playDemo(); }

    /* ---------- The screen of the game ---------- */
    let view = null, run = null, openCard = null;
    const low = function () { return window.innerHeight <= 460; };
    function buildScreen() {
        // Two switches: the music alone, or all the sounds
        const toggle = function (label, icons, isOn, change) {
            const button = el('button', { type: 'button', class: 'ag-icon', 'aria-label': label, title: label, onclick: function () { change(); save(); startAudio(); tune(); paintSwitches(); button.blur(); } }, [el('i')]);
            return { node: button, paint: function () { button.setAttribute('aria-pressed', isOn() ? 'true' : 'false'); button.firstChild.className = 'bi ' + icons[isOn() ? 0 : 1]; button.classList.toggle('is-off', !isOn()); } };
        };
        const switches = [
            toggle(ui.music, ['bi-music-note-beamed', 'bi-music-note-beamed'], function () { return !store.mute && store.music !== false; }, function () { if (store.mute) { store.mute = false; store.music = true; } else store.music = store.music === false; }),
            toggle(ui.sound, ['bi-volume-up', 'bi-volume-mute'], function () { return !store.mute; }, function () { store.mute = !store.mute; })
        ];
        const full = canFull ? el('button', { type: 'button', class: 'ag-icon ag-full', onclick: function () { fullScreen(!isFull()); full.blur(); } }, [el('i')]) : null;
        const paintSwitches = function () {
            switches.forEach(function (item) { item.paint(); });
            if (!full) return;
            const label = isFull() ? ui.full_leave : ui.full;
            full.title = label;
            full.setAttribute('aria-label', label);
            full.firstChild.className = 'bi ' + (isFull() ? 'bi-fullscreen-exit' : 'bi-fullscreen');
            // On a phone the button comes back only when the player has left the full screen
            full.hidden = touch && isFull();
        };
        paintSwitches();
        const canvas = el('canvas', { class: 'zl-canvas' });
        view = { canvas: canvas, paintSwitches: paintSwitches, title: el('strong', { class: 'zl-title' }), steps: el('span', { class: 'zl-steps', role: 'img' }, STEPS.fes.map(function () { return el('i', {}, [el('b')]); })), call: el('div', { class: 'zl-call', role: 'status' }), lesson: el('div', { class: 'zl-lesson', role: 'status', hidden: true }), ready: el('button', { type: 'button', class: 'ag-button is-main zl-ready', hidden: true, html: icon('fire') + ' ', onclick: function () { startAudio(); if (view.game.step().finish) view.game.step().finish(); } }, [ui.ready]), bar: el('div', { class: 'zl-bar', hidden: true }) };
        view.head = el('header', { class: 'zl-top' }, [
            view.title, el('div', { class: 'zl-buttons' }, [switches[0].node, switches[1].node, full, el('button', { type: 'button', class: 'ag-icon', 'aria-label': ui.close, title: ui.close, html: icon('x-lg'), onclick: close })]),
            view.steps
        ]);
        view.area = el('div', { class: 'zl-area' }, [canvas, el('div', { class: 'zl-hud' }, [view.head, view.call]), view.lesson, view.ready, view.bar]);
        view.screen = el('div', { class: 'ag-play zl-play', tabindex: '-1', role: 'dialog', 'aria-modal': 'true', 'aria-label': ui.name }, [view.area]);
        document.body.append(view.screen);
        // The keyboard belongs to the game now, not to the button behind it
        view.screen.focus({ preventScroll: true });
        canvas.addEventListener('contextmenu', function (event) { event.preventDefault(); });
        // Below the title and the words of the master; on a low screen these words are on the side
        const top = function () { return view ? view.head.offsetHeight + (low() ? 6 : 78) : 150; };
        view.game = engine(canvas, { calm: calm, touch: touch, names: names, words: data.words, stamp: data.stamp, top: top, sound: speaker, on: happens });
        const at = function (action) { return function (event) { const box = canvas.getBoundingClientRect(); action(event.clientX - box.left, event.clientY - box.top, event.pointerId); }; };
        const fingers = {};
        canvas.addEventListener('pointerdown', function (event) {
            if (event.button > 0) return;
            fingers[event.pointerId] = true;
            startAudio();
            if (canvas.setPointerCapture) canvas.setPointerCapture(event.pointerId);
            at(view.game.down)(event);
            event.preventDefault();
        });
        canvas.addEventListener('pointermove', function (event) { if (fingers[event.pointerId] || event.pointerType === 'mouse') at(view.game.move)(event); });
        ['pointerup', 'pointercancel'].forEach(function (name) { canvas.addEventListener(name, function (event) { if (!fingers[event.pointerId]) return; delete fingers[event.pointerId]; at(view.game.move)(event); view.game.up(event.pointerId); if (run && run.byHand) { run.byHand = false; if (view.moods) view.moods(false); } }); });
    }
    /* The words of the master: the question stays, an advice replaces it for a moment */
    let messageTimer = null, question = null, wish = null;
    const said = {};
    function put(children) { view.call.replaceChildren.apply(view.call, children || []); view.call.hidden = !children; }
    function say(text, time) {
        clearTimeout(messageTimer);
        put(text ? (typeof text === 'string' ? [el('span', { text: text })] : text) : question);
        if (text && time) messageTimer = setTimeout(function () { if (view) put(question); }, time);
    }
    // The same advice is not repeated all the time
    function advise(name, time) {
        const now = Date.now();
        if (!view || openCard || (said[name] && now - said[name] < 9000)) return;
        said[name] = now;
        say(tip(name), time || 3200);
    }
    function ask(what) {
        const blind = run.blind && what && what.kind === 'color';
        question = what ? [what.own ? null : el('span', { text: sayOf(what.kind) }), nameNode(what.kind, what.id), blind ? null : el('small', { text: meaning(what.kind, what.id) })].filter(Boolean) : null;
        say('');
    }
    function wrong(what) {
        // "That one is NAME": the name of the wrong bowl or piece is learned too
        const parts = ui.say[what.kind === 'color' ? 'not_color' : 'not_shape'].split('NAME');
        say([el('span', { text: parts[0] }), nameNode(what.kind, what.id), el('small', { text: meaning(what.kind, what.id) })], 2600);
    }
    function lesson(id) {
        view.lesson.hidden = !id;
        if (!id) return;
        store.cut[id] = 1;
        save();
        question = null;
        say('');
        view.lesson.replaceChildren(nameNode('shape', id), el('strong', { text: data.shapes[id][0] }), el('p', { text: data.shapes[id][1] }), el('small', { text: textOf('go_on') }));
    }
    function paint(state) {
        if (!view || !run || !state) return;
        const free = run.mode === 'free', list = STEPS[cityOf(run.panel)], step = free ? -1 : run.step;
        view.title.textContent = run.mode === 'family' ? nameOf(store.players[run.turn], run.turn) : free ? (data.designs[run.panel] || [ui.modes.free])[0] : data.works[run.panel][0];
        view.title.append(el('small', { text: free ? (data.designs[run.panel] ? ui.manner : ui.towns[cityOf(run.panel)]) : ui.steps[list[step]][0] }));
        view.steps.hidden = step < 0;
        view.steps.setAttribute('aria-label', fill(ui.step, { COUNT: step + 1, TOTAL: list.length }));
        Array.from(view.steps.children).forEach(function (node, i) { node.className = i === step ? 'is-now' : ''; node.firstChild.style.width = (i < step ? 100 : i === step ? Math.round((state.part || 0) * 100) : 0) + '%'; });
    }

    /* ---------- The work, step after step ---------- */
    const TIPS = ['bubble', 'stone', 'cold', 'hot', 'crack'];
    function happens(name, value) {
        if (!view || !run || !view.game) return;
        const state = view.game.state();
        if (!state) return;
        if (name === 'change') {
            paint(state);
            if (run.lesson && (state.part > 0.12 || state.step === 'lay')) { run.lesson = false; if (!question) say(''); }
        } else if (name === 'end') { if (!run.over) { run.over = true; stepDone(value); } }
        else if (name === 'call') ask(value);
        else if (name === 'wrong') wrong(value);
        else if (name === 'right') say(ui.say.right, 1100);
        else if (name === 'shape') lesson(value);
        else if (name === 'trace') { question = [nameNode('shape', value)]; if (!run.lesson) say(''); }
        else if (name === 'part') { if (value === 'blind') { run.blind = true; setTimeout(function () { if (view) say(tip('blind'), 2600); }, 0); } else if (ui.tips[value]) { question = null; say(tip(value), value === 'mould' || value === 'open' ? 0 : 4200); if (value === 'place') say(''); } else say(''); }
        else if (name === 'ready') { view.ready.hidden = false; view.game.resize(); }
        else if (name === 'reveal') say(tip('reveal'), 3000);
        else if (name === 'stamp') say([el('i', { class: 'bi bi-patch-check-fill', 'aria-hidden': 'true' }), el('span', { text: tip('stamp') })]);
        else if (name === 'painted') { if (value) { run.mood = ''; run.byHand = true; } store.free[run.panel] = Object.assign({}, state.sets); store.way[run.panel] = state.way; store.mood[run.panel] = run.mood; save(); if (view.paintTools) view.paintTools(); if (value && value.shape) { question = [nameNode('shape', value.shape), el('small', { text: meaning('shape', value.shape) })]; say(''); } }
        else if (name === 'room') { view.paintTools(); question = value ? [el('strong', { text: ui.rooms[value] }), el('small', { text: ui.gates[value] || tip('riad') })] : null; say(''); }
        else if (TIPS.indexOf(name) >= 0) { run.lesson = false; advise(name); }
    }
    function begin() {
        const step = STEPS[cityOf(run.panel)][run.step], one = player();
        run.over = run.blind = false;
        question = null;
        view.lesson.hidden = view.ready.hidden = true;
        view.game.play(step, { panel: run.panel, who: one.who || 'boy', look: run.mode === 'family' ? run.turn : 0, colors: run.colors, players: family(), shapes: WORKS[run.work].shapes, easy: !!(run.mode === 'family' ? one.small : store.little) });
        // The workshop is seen behind the card
        view.game.redraw();
        paint(view.game.state());
        clearTimeout(messageTimer);
        put(null);
    }
    // The card is closed: the step starts, with one advice
    function greet() {
        const step = view.game.state().step;
        Object.keys(said).forEach(function (name) { said[name] = 0; });
        view.game.pause(false);
        // The question asked behind the card is still there
        if (question) { say(''); return; }
        run.lesson = true;
        say(tip(step));
    }
    // Boy or girl? The answer is the button that starts the step
    function choose(shown, action) {
        const mine = player(), look = run.mode === 'family' ? run.turn : 0, city = cityOf(run.panel);
        shown.body.append(el('p', { class: 'ag-text zl-ask', id: 'zl-ask', text: ui.who }), el('div', { class: 'zl-who', role: 'group', 'aria-labelledby': 'zl-ask' }, WHO.map(function (name) {
            const canvas = el('canvas', { width: 300, height: 400, 'aria-hidden': 'true' });
            // Each child holds a star just cut
            people.portrait(canvas, { place: city, who: name, look: look, eyes: [-0.2, 0.1], arms: [{ to: [-19, -44], turn: 0.7 }, { to: [19, -44], turn: -0.7 }], hold: function (c) { c.save(); c.translate(0, -48); art.shape(c, 'khatem', 21, shapes.COLORS[name === 'boy' ? 'farouzi' : 'khabouri'], 'front'); c.restore(); } });
            return el('button', { type: 'button', class: 'zl-kid' + (mine.who === name ? ' is-mine' : ''), onclick: function () { startAudio(); mine.who = name; save(); openCard.close(); view.game.dress(name, look); action(); } }, [canvas, el('span', { text: ui[name] })]);
        })));
    }
    const road = function () { const list = STEPS[cityOf(run.panel)]; return el('ol', { class: 'zl-road', 'aria-label': fill(ui.step, { COUNT: run.step + 1, TOTAL: list.length }) }, list.map(function (name, i) { return el('li', { class: i < run.step ? 'is-done' : i === run.step ? 'is-now' : '', title: ui.steps[name][0], html: icon(i < run.step ? 'check-lg' : ICONS[name]) }); })); };
    const know = function (step) { return el('p', { class: 'zl-know' }, [el('strong', { text: textOf('know') }), el('span', { text: ui['know_' + cityOf(run.panel)][step] })]); };
    // The card before each step. learned: the step that has just been done
    function announce(learned) {
        const step = STEPS[cityOf(run.panel)][run.step], family = run.mode === 'family', text = data.works[run.panel];
        if (family) run.turn = run.step % store.players.length;
        begin();
        const shown = card(family ? fill(ui.your_turn, { NAME: inText(run.turn) }) : run.step ? ui.steps[step][0] : text[0]);
        if (!run.step) shown.body.append(el('p', { class: 'zl-place' }, [panelPicture(run.work, 168), el('span', {}, [el('b', { text: ui.towns[cityOf(run.panel)] }), el('br'), text[1]])]));
        shown.body.append(road());
        if (learned) shown.body.append(know(learned));
        shown.body.append(el('p', { class: 'ag-text', text: howTo(step) }));
        // Each child is asked once
        if (family ? run.step < store.players.length : !learned) choose(shown, greet);
        else shown.body.append(actions([[ui.go, greet, true]]));
        shown.show();
    }
    function stepDone(result) {
        const list = STEPS[cityOf(run.panel)], step = list[run.step];
        question = null;
        say('');
        run.good += result.good;
        if (result.colors) run.colors = result.colors;
        if (run.mode === 'family') run.did.push(run.turn);
        if (run.step === list.length - 1) { finish(); return; }
        run.step++;
        announce(step);
    }
    function finish() {
        const id = run.panel, before = store.works[id], rankBefore = rank(), all = missing(0) < 0, good = run.good / 5, stars = good > 0.84 ? 3 : good > 0.6 ? 2 : 1;
        store.works[id] = { stars: Math.max(stars, before ? before.stars : 0) };
        if (run.colors) store.works[id].colors = run.colors;
        save();
        track('game_end', { game: 'zellige', mode: run.mode, place: id, stars: stars });
        const complete = !all && missing(0) < 0, next = missing(run.work + 1), shown = card(complete ? textOf('all_works') : ui.won);
        speaker.party();
        speaker.water(0);
        shown.body.append(el('p', { class: 'zl-stars', role: 'img', 'aria-label': fill(ui.stars, { COUNT: stars }), html: [1, 2, 3].map(function (n) { return '<i class="bi bi-star-fill' + (n <= stars ? ' is-won' : '') + '" style="animation-delay:' + n * 180 + 'ms"></i>'; }).join('') }));
        run.step = 5;
        if (rank() > rankBefore) { const one = (own().ranks || ui.ranks)[rank()]; shown.body.append(el('p', { class: 'zl-new', html: icon('award-fill') + ' ' }, [fill(ui.new_rank, { NAME: one[0] + (one[1] ? ' (' + one[1] + ', ' + one[2] + ')' : '') })])); }
        // With the family, everyone reads what they have done
        if (run.mode === 'family') shown.body.append(el('ul', { class: 'zl-team' }, STEPS[cityOf(id)].map(function (name, i) { return el('li', { html: icon(ICONS[name]) }, [el('span', { text: fill(ui.did[name], { NAME: inText(run.did[i]) }) })]); })));
        else shown.body.append(know('lay'));
        photo(shown, data.works[id][0] + ' · ' + ui.towns[cityOf(id)], { panel: id, colors: run.colors });
        shown.body.append(actions([next < 0 ? [textOf('replay'), function () { start(run.work); }, true] : [ui.next, function () { start(next); }, true], [ui.quit, close]]));
        shown.show();
    }
    function start(index) {
        work = index;
        Object.assign(run, { work: index, panel: WORKS[index].id, step: 0, turn: 0, good: 0, colors: null, did: [] });
        announce('');
    }

    /* ---------- Free creation ---------- */
    // One button for each mood, with the middle of the pattern in its colours
    function moodTray(id, wear) {
        const node = el('div', { class: 'zl-moods', role: 'group', 'aria-label': textOf('moods') }, tint.moods(cityOf(id)).map(function (name) {
            const canvas = el('canvas', { width: 132, height: 132, 'aria-hidden': 'true' });
            later(function () {
                if (!canvas.isConnected) return;
                const one = moodOf(id, name), panel = shapes.panel(id, store.open[id], one.way), near = panel.half * 0.5, c = canvas.getContext('2d');
                c.translate(66, 66);
                art.panelOn(c, panel, 264, { sets: one.sets, only: function (tile) { return Math.max(Math.abs(tile.x), Math.abs(tile.y)) - (tile.size || 1.1) * 2 < near; } });
            });
            return el('button', { type: 'button', class: 'zl-mood', 'data-mood': name, onclick: function () { startAudio(); wear(name); this.blur(); } }, [canvas, el('span', { text: data.moods[name] })]);
        }));
        // The wheel of a mouse goes to the side
        node.addEventListener('wheel', function (event) { if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return; node.scrollLeft += event.deltaY; event.preventDefault(); }, { passive: false });
        return node;
    }
    function openFree(id) {
        const panel = shapes.panel(id), city = panel.city, palette = shapes.PALETTES[city], more = city === 'fes' ? shapes.PALETTES.more : [], at = FREE.findIndex(function (one) { return one.id === id; }), text = data.designs[id], first = look(id), wasOpen = view.bar.classList.contains('has-moods');
        run.panel = id;
        run.mood = first.mood;
        store.pattern = id;
        // A design of Marrakech opens with its colours
        if (!store.free[id] && panel.mood) { store.free[id] = first.sets; store.way[id] = first.way; store.mood[id] = first.mood; }
        save();
        if (palette.concat(more).indexOf(run.color) < 0) run.color = palette[1];
        const step = function () { return view.game.step(); };
        const turn = function (way) { return function () { startAudio(); speaker.gift(); openFree(FREE[(at + way + FREE.length) % FREE.length].id); }; };
        // A shorter word on phones
        const tool = function (name, words, main, action, short) { return el('button', { type: 'button', class: 'ag-button' + (main ? ' is-main' : ''), html: icon(name) + '<span>' + words + '</span><small>' + (short || words) + '</small>', 'aria-label': words, title: words, onclick: function () { startAudio(); action(); this.blur(); } }); };
        const rename = function (button, name, words, short, on) { button.firstChild.className = 'bi bi-' + name; button.children[1].textContent = words; button.children[2].textContent = short || words; button.title = words; button.setAttribute('aria-label', words); button.setAttribute('aria-pressed', on ? 'true' : 'false'); };
        const arrow = function (way) { return el('button', { type: 'button', class: 'ag-icon', 'aria-label': fill(ui.pattern, { COUNT: (at + way + FREE.length) % FREE.length + 1 }), html: icon((way > 0) === (lang === 'ar') ? 'chevron-left' : 'chevron-right'), onclick: turn(way) }); };

        // The colours: the twelve of the workshops, then twelve more. On phones one dozen at a time
        const pick = function (color) { return function () { startAudio(); run.color = color; view.game.stage.game.color = color; speaker.dip(); paints.querySelectorAll('[data-color]').forEach(function (node) { node.setAttribute('aria-pressed', node.dataset.color === color ? 'true' : 'false'); }); question = [nameNode('color', color), el('small', { text: data.colors[color] })]; if (step().room()) step().room(''); say(''); this.blur(); }; };
        const chip = function (color) { return el('button', { type: 'button', class: 'zl-color' + (more.indexOf(color) < 0 ? '' : ' is-new'), 'data-color': color, style: '--c:' + shapes.COLORS[color], 'aria-pressed': color === run.color ? 'true' : 'false', 'aria-label': pairOf('color', color).join(' ') + ', ' + data.colors[color], title: data.colors[color], onclick: pick(color) }); };
        const other = more.length ? el('button', { type: 'button', class: 'zl-other', onclick: function () { paints.classList.toggle('is-more'); paintOther(); speaker.dip(); this.blur(); } }) : null;
        const paintOther = function () { if (!other) return; const on = paints.classList.contains('is-more'), list = on ? palette : more; other.title = on ? ui.less : ui.more; other.setAttribute('aria-label', other.title); other.style.setProperty('--c', 'conic-gradient(' + list.map(function (color, i) { return shapes.COLORS[color] + ' ' + i / list.length * 360 + 'deg ' + (i + 1) / list.length * 360 + 'deg'; }).join(', ') + ')'); };
        const paints = el('div', { class: 'zl-colors' + (more.length ? ' is-many' : '') + (more.indexOf(run.color) < 0 ? '' : ' is-more'), role: 'group', 'aria-label': ui.colors }, palette.concat(more).map(chip).concat(other));
        paintOther();

        // The moods take the place of the colours. The same button brings the colours back
        let tray = null;
        const wear = function (name) {
            run.mood = name;
            const found = step().mood(name);
            if (!step().room()) question = null;
            say([el('strong', { text: data.moods[name] }), el('small', { text: data.ways[found.how] })], 4500);
        };
        const mark = function () { if (tray) tray.childNodes.forEach(function (node) { node.setAttribute('aria-pressed', node.dataset.mood === run.mood ? 'true' : 'false'); }); };
        const moods = function (on) {
            if (on === view.bar.classList.contains('has-moods') && (!on || tray)) return;
            const high = view.bar.offsetHeight;
            view.bar.classList.toggle('has-moods', on);
            if (on && !tray) { tray = moodTray(id, wear); paints.after(tray); }
            rename(mood, on ? 'brush-fill' : 'palette-fill', on ? ui.colors : ui.mood, '', on);
            mark();
            const now = on && tray.querySelector('[aria-pressed="true"]');
            if (now) tray.scrollLeft += now.getBoundingClientRect().left - tray.getBoundingClientRect().left - (tray.clientWidth - now.offsetWidth) / 2;
            if (view.bar.offsetHeight !== high && view.game.step()) view.game.resize();
        };
        const mood = tool('palette-fill', ui.mood, false, function () { const on = !view.bar.classList.contains('has-moods'); moods(on); if (on) say(tip('mood'), 4000); });
        const house = tool('house-door-fill', ui.riad, false, function () { step().room(step().room() ? '' : run.room || (designs.find(id) || { room: 'patio' }).room); }, ui.riad_short);
        const undo = tool('arrow-counterclockwise', ui.undo, false, function () { run.mood = ''; step().undo(); if (!step().room()) { question = null; say(''); } });
        view.moods = moods;
        view.paintTools = function () {
            const state = step() && step().state ? step().state() : null, inside = state ? state.room : '', used = {};
            if (!state) return;
            if (inside) run.room = inside;
            rename(house, inside ? 'grid-3x3-gap-fill' : 'house-door-fill', inside ? ui.riad_back : ui.riad, inside ? ui.riad_back : ui.riad_short, !!inside);
            undo.disabled = !state.back;
            // A dot on the colours that the zellige wears
            Object.keys(state.sets).forEach(function (set) { used[state.sets[set]] = true; });
            paints.querySelectorAll('[data-color]').forEach(function (node) { node.classList.toggle('is-used', !!used[node.dataset.color]); });
            mark();
        };
        // The star opens and closes: each angle is another pattern
        const slide = panel.opening ? el('label', { class: 'zl-open' }, [el('span', { text: textOf('open_star') }), el('input', { type: 'range', min: panel.opening[0], max: panel.opening[2], step: 0.5, value: store.open[id] || panel.opening[1], oninput: function () { step().open(+this.value); store.open[id] = +this.value; question = null; }, onchange: function () { save(); if (tray) { const seen = view.bar.classList.contains('has-moods'); tray.remove(); tray = null; if (seen) { tray = moodTray(id, wear); paints.after(tray); mark(); } } this.blur(); } })]) : null;
        view.bar.classList.remove('has-moods');
        view.bar.replaceChildren(
            paints,
            el('div', { class: 'zl-tools is-pattern' }, [arrow(-1), el('span', { class: 'zl-pattern', text: (at + 1) + ' / ' + FREE.length }), arrow(1), slide]),
            el('div', { class: 'zl-tools' }, [
                mood,
                tool('stars', ui.surprise, false, function () {
                    run.mood = '';
                    const found = step().surprise();
                    if (!step().room()) question = null;
                    say([el('strong', { text: data.stories[found.story] }), el('small', { text: data.ways[found.how] })], 5000);
                }),
                undo,
                house,
                tool('eraser-fill', ui.clear, false, function () { run.mood = ''; if (step().room()) step().room(''); step().clear(); }),
                tool('camera-fill', textOf('picture'), true, keepFree, ui.photo)
            ]));
        view.bar.hidden = false;
        view.game.play('free', { panel: id, open: store.open[id], way: first.way, who: store.who || 'girl', color: run.color, sets: first.sets, bottom: function () { return view ? view.bar.offsetHeight : 0; } });
        view.paintTools();
        if (wasOpen) moods(true);
        paint(view.game.state());
        question = null;
        if (text) say([el('span', { text: text[1] })], 6500); else say(tip('free'), 5000);
        // What was touched on the page
        const asked = wish;
        wish = null;
        if (asked && asked.mood) { wear(asked.mood); moods(true); }
        if (asked && asked.room) step().room(asked.room);
    }
    function keepFree() {
        const id = run.panel, open = store.open[id], shown = card(ui.picture_title), sets = Object.assign({}, store.free[id]);
        speaker.party();
        shown.body.append(el('p', { class: 'zl-origin', html: icon('patch-check-fill') + ' ' }, [ui.origin]));
        photo(shown, (data.designs[id] || [ui.towns[cityOf(id)]])[0], { panel: id, open: open, way: store.way[id], sets: sets, room: view.game.step().room() });
        // Only the lines, for those who learn and for the workshops
        shown.body.append(el('div', { class: 'zl-drawing' }, [el('button', { type: 'button', class: 'ag-button', html: icon('vector-pen') + ' ', onclick: function () {
            download(new Blob([designs.drawing(shapes.panel(id, open), 200)], { type: 'image/svg+xml' }), 'zellige-' + id + '-feries.ma.svg');
            track('game_picture', { game: 'zellige', mode: 'drawing', place: id });
        } }, [ui.drawing]), el('small', { text: ui.drawing_text })]));
        shown.body.append(actions([[ui.go_back, function () { view.game.pause(false); say(''); }, true], [ui.quit, close]]));
        shown.show();
    }
    function download(blob, name) { const link = el('a', { href: URL.createObjectURL(blob), download: name }); document.body.append(link); link.click(); link.remove(); setTimeout(function () { URL.revokeObjectURL(link.href); }, 20000); }

    /* ---------- Cards ---------- */
    function card(text) {
        const title = el('h2', { class: 'ag-title', tabindex: '-1', text: text }), body = el('div', { class: 'ag-body' });
        const veil = el('div', { class: 'ag-veil' }, [el('section', { class: 'ag-card zl-card', 'aria-label': text }, [title, body])]);
        view.game.pause(true);
        view.area.inert = true;
        put(null);
        tune(0.6);
        openCard = { close: function () { veil.remove(); openCard = null; if (view) { view.area.inert = false; view.screen.focus({ preventScroll: true }); } tune(); } };
        return { body: body, show: function () { body.style.setProperty('--rows', body.children.length - 1); view.screen.append(veil); title.focus({ preventScroll: true }); } };
    }
    // [[text, what to do, main]]: the card closes first
    function actions(list) {
        return el('div', { class: 'ag-actions' }, list.map(function (item) { return el('button', { type: 'button', class: 'ag-button' + (item[2] ? ' is-main' : ''), text: item[0], onclick: function () { startAudio(); if (item[1] === close) { close(); return; } openCard.close(); item[1](); } }); }));
    }
    // The picture to keep: the stamp "Moroccan zellige" on the scene and, below, the flag of Morocco in zellige, the title and the copyright
    function photo(shown, text, what) {
        const canvas = el('canvas', { role: 'img', 'aria-label': ui.picture_title }), name = 'zellige-feries.ma.png', STRIP = 190, BAND = 25;
        view.game.photo(canvas, 1080, Object.assign({ who: store.who || 'boy', look: 0, players: family() }, what), STRIP);
        const c = canvas.getContext('2d'), w = canvas.width, h = canvas.height, top = h - STRIP, title = run.mode === 'family' ? store.players.map(nameOf).join(' + ') : text, rtl = lang === 'ar';
        c.setTransform(1, 0, 0, 1, 0, 0);
        c.globalAlpha = 1;
        c.fillStyle = '#16305f';
        c.fillRect(0, top, w, STRIP);
        // The end of a wall: a band of the special pieces, in the colours of the flag
        art.foot(c, 0, w, w / 2, top + BAND, BAND / art.FOOT, { main: '#c1272d', second: '#006233', third: shapes.COLORS.khabouri, dark: '#0d1f42', light: '#f4efe2' }, 'fes');
        const wide = 176, high = wide * 2 / 3, from = 46;
        art.flag(c, rtl ? w - from - wide : from, top + BAND + (STRIP - BAND - high) / 2, wide);
        // The words are in the middle of the place that is left
        const free = from + wide + 36, x = (free + w - 36) / 2, middle = rtl ? w - x : x, most = w - free - 36;
        c.textAlign = 'center';
        c.direction = rtl ? 'rtl' : 'ltr';
        c.fillStyle = '#ffdf7a';
        c.font = '700 52px "El Messiri", Cairo, sans-serif';
        c.fillText(title, middle, top + 82, most);
        c.fillStyle = '#fff';
        c.font = '600 30px Cairo, sans-serif';
        c.fillText(ui.origin, middle, top + 126, most);
        c.fillStyle = '#ffdf7a';
        c.font = '700 30px Cairo, sans-serif';
        c.direction = 'ltr';
        c.fillText('© feries.ma', middle, top + 168);
        const file = function (then) { canvas.toBlob(function (blob) { if (blob) then(blob); }, 'image/png'); };
        let shot = null;
        // Ready before the tap: a phone shares a picture only at the moment of the tap
        file(function (blob) { shot = blob; });
        shown.body.classList.add('is-picture');
        shown.body.append(el('div', { class: 'ag-photo zl-photo' }, [canvas]), el('div', { class: 'ag-actions zl-keep' }, [
            el('button', { type: 'button', class: 'ag-button', html: icon('download') + ' ', onclick: function () {
                file(function (blob) { download(blob, name); });
                track('game_picture', { game: 'zellige' });
            } }, [textOf('picture')]),
            el('button', { type: 'button', class: 'ag-button', html: icon('share') + ' ', onclick: function () {
                track('game_share', { game: 'zellige' });
                const link = root.dataset.url, message = { title: ui.name, text: textOf('share_text') + ' ' + link };
                const files = shot && window.File ? [new File([shot], name, { type: 'image/png' })] : [];
                if (files.length && navigator.canShare && navigator.canShare({ files: files })) message.files = files;
                if (navigator.share) navigator.share(message).catch(function () { return null; });
                else window.open('https://wa.me/?text=' + encodeURIComponent(message.text), '_blank', 'noopener');
            } }, [ui.share])
        ]));
    }

    /* ---------- Open and close ---------- */
    function open() {
        page.classList.add('ag-open');
        startAudio();
        if (touch) fullScreen(true);
        history.pushState({ zelligeGame: true }, '');
        playDemo();
        run = { mode: store.mode, turn: 0, step: 0, panel: WORKS[work].id, work: work, did: [], good: 0 };
        buildScreen();
        track('game_start', { game: 'zellige', mode: run.mode, players: run.mode === 'family' ? store.players.length : 1 });
        if (run.mode === 'free') openFree(pattern()); else start(work);
    }
    // The back button of the phone closes the game, not the page
    function hide() {
        if (!view) return;
        clearTimeout(messageTimer);
        if (openCard) openCard.close();
        view.game.stop();
        speaker.roar(0);
        speaker.water(0);
        view.screen.remove();
        view = run = null;
        question = null;
        page.classList.remove('ag-open');
        fullScreen(false);
        tune();
        if (doneOf(work) && missing(work) >= 0) work = missing(work);
        drawSetup('.ag-actions .is-main');
        playDemo(true);
    }
    function close() { if (history.state && history.state.zelligeGame) history.back(); else hide(); }
    window.addEventListener('popstate', hide);
    window.addEventListener('resize', function () { if (view && view.game) view.game.resize(); if (show) show.resize(); });
    const KEYS = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', ' ': 'turn', Enter: 'turn' };
    ['keydown', 'keyup'].forEach(function (type) {
        document.addEventListener(type, function (event) {
            if (!view) return;
            // In full screen, Escape leaves the full screen; once more closes the game
            if (type === 'keydown' && event.key === 'Escape' && !isFull() && Date.now() - leftFull > 600) { close(); return; }
            const name = KEYS[event.key], onButton = event.target && event.target.closest && event.target.closest('button');
            if (!name || openCard || (onButton && name === 'turn')) return;
            event.preventDefault();
            if (!event.repeat || name !== 'turn') { startAudio(); view.game.key(name, type === 'keydown'); }
        });
    });
    // A design of the page opens in the game, sometimes on a gate; a mood of the page dresses the last pattern
    document.addEventListener('click', function (event) {
        const card = event.target.closest && event.target.closest('[data-design], [data-wear]');
        if (!card || view) return;
        const mood = card.dataset.wear || '', last = pattern(), id = card.dataset.design || (tint.moods(cityOf(last)).indexOf(mood) < 0 ? 'suns' : last);
        event.preventDefault();
        store.mode = 'free'; store.pattern = id;
        save();
        wish = { mood: mood, room: card.dataset.room || '' };
        open();
    });
    // The page goes to sleep with a finger on the screen: nothing stays pressed
    window.addEventListener('blur', function () { if (view) view.game.key('turn', false); });
    drawSetup();
}());
