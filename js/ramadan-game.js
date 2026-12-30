/* Ramadan sparks game: 30 nights alone, a challenge for 2 to 6 players, or free play for little ones.
   Level 1 is the street with the lanterns; level 2 is the village in 3D (js/ramadan-village*.js and js/three.min.js, loaded only when somebody plays it).
   Everything runs in the browser. Texts: _data/ramadan_game.yml, drawings: js/ramadan-game-art.js, the people and their clothes: js/ramadan-game-people.js, the 30 towns: js/ramadan-game-places.js, rules of the fire: js/ramadan-game-engine.js, sounds: js/ramadan-game-sound.js */
(function () {
    'use strict';

    const root = document.getElementById('ramadan-game'), art = window.RamadanGameArt, places = window.RamadanGamePlaces, people = window.RamadanGamePeople, engine = window.RamadanSparks;
    if (!root || !art || !places || !people || !engine) return;
    const lang = document.documentElement.lang;
    // French: no line break before ? ! :
    const data = JSON.parse(document.getElementById('ramadan-game-data').textContent, function (name, value) { return typeof value === 'string' && lang === 'fr' ? value.replace(/ ([?!:])/g, '\u00a0$1') : value; }), ui = data.ui;
    const KEY = 'ramadan-game', NIGHTS = 30, MODES = ['nights', 'family', 'free'], FIRES = ['gold', 'green', 'blue', 'pink', 'violet', 'red'];
    // Night that opens each colour of the fire
    const OPENS = { gold: 0, green: 3, blue: 7, pink: 12, violet: 18, rainbow: 25 };
    const WHO = ['boy', 'girl'];
    // Level 2: its places, and what a child looks like from 5 to 13
    const village = ui.village, PLACES = ['street', 'souk', 'mosque'], AGES = [5, 6, 7, 8, 9, 10, 11, 12, 13], SCRIPTS = ['three.min.js', 'ramadan-village-people.js', 'ramadan-village-places.js', 'ramadan-village.js'];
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
    const pick = function (list) { return list[Math.floor(Math.random() * list.length)]; };
    const anywhere = function () { return Math.floor(Math.random() * places.list.length); };
    const seed = function () { return Math.floor(Math.random() * 1e9); };
    // Name of a town and a few words about it. Each night has its own
    const townOf = function (index) { return data.places[places.list[index]]; };
    // In Arabic the game does not speak to a girl as to a boy
    const textOf = function (name) { return who() === 'girl' && data.girl && data.girl[name] || ui[name]; };
    const tip = function (name) { return who() === 'girl' && data.girl && data.girl.tips && data.girl.tips[name] || ui.tips[name]; };
    const villageText = function (name) { return who() === 'girl' && data.girl && data.girl.village && data.girl.village[name] || village[name]; };
    const icon = function (name) { return '<i class="bi bi-' + name + '"></i>'; };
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
    if (MODES.indexOf(store.mode) < 0) store.mode = 'nights';
    if (!store.stars || typeof store.stars !== 'object') store.stars = {};
    if (!Array.isArray(store.found)) store.found = [];
    if (WHO.indexOf(store.who) < 0) store.who = '';
    if (store.level !== 2) store.level = 1;
    if (PLACES.indexOf(store.place) < 0) store.place = PLACES[0];
    if (AGES.indexOf(store.age) < 0) store.age = 9;
    if (!store.village || typeof store.village !== 'object') store.village = {};
    store.found = store.found.filter(function (name) { return art.shapes.indexOf(name) >= 0; });
    if (!Array.isArray(store.players) || store.players.length < 2 || store.players.length > 6 || !store.players.every(function (player) { return player && typeof player.name === 'string'; })) store.players = [{ name: '' }, { name: '' }];
    // Nights won one after the other
    const done = function () { let night = 0; while (night < NIGHTS && store.stars[night + 1]) night++; return night; };
    const isOpen = function (color) { return done() >= OPENS[color]; };
    if (OPENS[store.color] === undefined || !isOpen(store.color)) store.color = 'gold';
    // During Ramadan, the night of today can be played at once
    const tonight = (function () {
        const first = root.dataset.first ? root.dataset.first.split('-').map(Number) : null;
        if (!first) return 0;
        const now = new Date(), day = Math.round((Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - Date.UTC(first[0], first[1] - 1, first[2])) / 864e5) + 1;
        return day >= 1 && day <= NIGHTS ? day : 0;
    }());
    const canPlay = function (night) { return night <= done() + 1 || night === tonight; };
    let night = tonight && !store.stars[tonight] ? tonight : Math.min(NIGHTS, done() + 1);

    /* ---------- Sounds ---------- */
    let audio = null, sounds = null;
    function startAudio() {
        if (store.mute || !window.RamadanGameSound) return;
        try {
            if (!audio) { audio = new (window.AudioContext || window.webkitAudioContext)(); sounds = window.RamadanGameSound(audio); }
            if (audio.state === 'suspended') audio.resume();
        } catch (error) { audio = sounds = null; }
        tune();
    }
    function tune(level) { if (sounds) sounds.music({ on: !store.mute && store.music !== false && page.classList.contains('ag-open'), level: level || 1 }); }
    // The engine calls the sounds by name; nothing is heard when the player has switched them off
    const speaker = {};
    ['fizz', 'light', 'launch', 'boom', 'chime', 'meow', 'horn', 'grumble', 'splash', 'off', 'out', 'gift', 'kick', 'party', 'lost'].forEach(function (name) {
        speaker[name] = function (a, b, c) { if (sounds && audio.state === 'running') { if (name === 'fizz') sounds.fizz(store.mute ? 0 : a, b); else if (!store.mute) sounds[name](a, b, c); } };
    });
    document.addEventListener('visibilitychange', function () {
        if (audio) { if (document.hidden) audio.suspend(); else audio.resume(); }
        if (view && view.sparks) view.sparks.pause(document.hidden || !!openCard);
    });

    /* ---------- Fireworks to collect ---------- */
    function nextShape(strength) {
        const missing = art.shapes.filter(function (name) { return store.found.indexOf(name) < 0; });
        // A fast jex finds new fires. The first ones come quickly
        const chance = store.found.length < 3 ? 0.75 : 0.28;
        if (missing.length && strength > 0.72 && Math.random() < chance) {
            const name = pick(missing);
            store.found.push(name);
            save();
            return { name: name, isNew: true };
        }
        return { name: pick(store.found.length > 2 ? store.found : store.found.concat(['ball', 'willow'])), isNew: false };
    }
    function drawing(name) {
        let points = art.points(name);
        if (!points) {
            points = [];
            const rays = name === 'rings' ? 0 : name === 'crackle' ? 9 : 12;
            for (let i = 0; i < rays; i++) for (let n = 1; n < 6; n++) { const a = i * Math.PI * 2 / rays, r = n / 5.5; points.push([Math.cos(a) * r, Math.sin(a) * r + (name === 'willow' ? r * r * 0.55 - 0.2 : 0)]); }
            if (!rays) [0.95, 0.5].forEach(function (r) { for (let i = 0; i < 32; i++) points.push([Math.cos(i * Math.PI / 16) * r, Math.sin(i * Math.PI / 16) * r]); });
        }
        return '<svg viewBox="-1.15 -1.15 2.3 2.3" aria-hidden="true" focusable="false">' + points.filter(function (at, i) { return points.length < 70 || i % 2 === 0; }).map(function (at) { return '<circle cx="' + at[0].toFixed(2) + '" cy="' + at[1].toFixed(2) + '" r=".05"/>'; }).join('') + '</svg>';
    }

    /* ---------- Before the game ---------- */
    const player = function () { return run && run.mode === 'family' ? store.players[run.turn] : store; };
    const who = function () { return player().who; };
    const nameOf = function (player, index) { return player.name.trim() || fill(ui.player, { COUNT: index + 1 }); };
    // Inside an Arabic sentence, a name in Latin letters keeps its own direction
    const inText = function (player, index) { return lang === 'ar' ? '\u2068' + nameOf(player, index) + '\u2069' : nameOf(player, index); };
    const fireColor = function (name) { return name === 'rainbow' ? 'conic-gradient(#ff5f45, #ffc24d, #35d37c, #3f9dff, #9a68ff, #ff5fae, #ff5f45)' : engine.colors[name][2]; };
    const starsText = function (count) { return '★★★'.slice(0, count) + '☆☆☆'.slice(0, 3 - count); };
    const demo = el('canvas', { class: 'rg-demo', 'aria-hidden': 'true' }), still = el('img', { class: 'rg-demo', alt: '', width: 1200, height: 520, hidden: true }), form = el('div', { class: 'ag-form' });
    root.append(el('div', { class: 'ag-setup' }, [demo, still, form]));
    const picture = function (place) { return '/assets/img/ramadan-village-' + place + '.jpg'; };
    function radios(name, label, options, chosen, change, style) {
        return el('div', { class: style || 'ag-segments', role: 'radiogroup', 'aria-label': label }, options.map(function (option) {
            return el('label', { title: option.title }, [el('input', { type: 'radio', name: name, value: option.value, checked: option.value === chosen, disabled: option.closed, 'aria-label': option.title, onchange: function () { change(option.value); } }), el('span', { style: option.style }, [option.text || ''])]);
        }));
    }
    // The colour of the fire, won night after night in level 1 and used in both levels
    function fires() {
        return [el('p', { class: 'rg-label', text: ui.fire }), radios('rg-fire', ui.fire, Object.keys(OPENS).map(function (color) {
            const open = isOpen(color);
            return { value: color, closed: !open, style: '--f:' + fireColor(color), title: open ? ui.fires[color] : fill(ui.locked, { NAME: ui.fires[color], COUNT: OPENS[color] }) };
        }), store.color, function (color) { store.color = color; save(); if (show) show.color(color); }, 'rg-fires')];
    }
    function drawSetup(focus) {
        const second = store.level === 2, levels = radios('rg-level', village.level, village.levels.map(function (text, i) { return { value: String(i + 1), text: text }; }), String(store.level), function (value) { store.level = Number(value); save(); drawSetup('input[name="rg-level"]:checked'); }, 'ag-segments rg-levels');
        demo.hidden = second;
        still.hidden = !second;
        if (second) still.src = picture(store.place);
        if (second) drawVillage(levels); else drawNights(levels);
        playDemo();
        const wanted = focus && form.querySelector(focus);
        if (wanted) wanted.focus({ preventScroll: true });
    }
    function drawVillage(levels) {
        form.replaceChildren.apply(form, [
            levels, el('h2', { class: 'ag-title', text: village.where }), el('p', { text: villageText('text') }),
            el('div', { class: 'rg-places', role: 'radiogroup', 'aria-label': village.where }, PLACES.map(function (place) {
                const stars = store.village[place] || 0;
                return el('label', {}, [el('input', { type: 'radio', name: 'rg-place', value: place, checked: place === store.place, 'aria-label': village.places[place] + (stars ? ', ' + fill(ui.stars, { COUNT: stars }) : ''), onchange: function () { store.place = place; save(); still.src = picture(place); } }), el('span', {}, [el('img', { src: picture(place), alt: '', width: 1200, height: 520, loading: 'lazy' }), el('b', { text: village.places[place] }), el('small', { text: starsText(stars) })])]);
            }))
        ].concat(fires(), [
            el('div', { class: 'ag-actions' }, [el('button', { type: 'button', class: 'ag-button is-main', text: ui.start, onclick: open })]),
            el('p', { class: 'rg-safety', html: icon('exclamation-triangle-fill') + ' ' }, [ui.safety]), el('p', { class: 'ag-small', text: ui.private })
        ]));
    }
    function drawNights(levels) {
        // Play comes first; the nights already won and the album after it
        const more = [], parts = [
            levels,
            el('h2', { class: 'ag-title', text: ui.how }),
            radios('rg-mode', ui.how, MODES.map(function (mode) { return { value: mode, text: ui.modes[mode] }; }), store.mode, function (mode) { store.mode = mode; save(); drawSetup('input[value="' + mode + '"]'); }),
            el('p', { text: ui.mode_text[store.mode] })
        ];
        if (store.mode === 'nights') {
            const cells = Array.from({ length: NIGHTS }, function (item, i) {
                const n = i + 1, stars = store.stars[n] || 0;
                return el('button', { type: 'button', class: 'rg-night' + (n === night ? ' is-chosen' : '') + (n === tonight ? ' is-tonight' : ''), disabled: !canPlay(n), 'aria-pressed': n === night ? 'true' : 'false', title: townOf(i)[0] + (n === tonight ? ' (' + ui.tonight + ')' : ''), 'aria-label': fill(ui.night, { COUNT: n }) + ', ' + townOf(i)[0] + (n === tonight ? ', ' + ui.tonight : '') + (stars ? ', ' + fill(ui.stars, { COUNT: stars }) : ''), onclick: function () { night = n; drawSetup('.is-chosen'); } }, [String(n), el('small', { text: stars ? starsText(stars) : '\u00a0' })]);
            });
            parts.push.apply(parts, fires());
            more.push(
                el('details', { class: 'rg-more', open: opened.nights, ontoggle: function () { opened.nights = this.open; } }, [el('summary', { text: ui.choose_night }), el('div', { class: 'rg-nights' }, cells)])
            );
        }
        if (store.mode === 'family') {
            const list = store.players;
            parts.push(el('ol', { class: 'ag-players rg-players' }, list.map(function (player, i) {
                const label = nameOf(player, i);
                return el('li', { style: '--c:' + fireColor(FIRES[i]) }, [
                    el('span', { class: 'rg-dot', title: ui.fires[FIRES[i]] }),
                    el('input', { type: 'text', class: 'ag-name', maxlength: 12, value: player.name, placeholder: fill(ui.player, { COUNT: i + 1 }), 'aria-label': ui.first_name + ' (' + fill(ui.player, { COUNT: i + 1 }) + ')', autocomplete: 'off', oninput: function () { player.name = this.value; save(); } }),
                    list.length > 2 ? el('button', { type: 'button', class: 'ag-remove', 'aria-label': fill(ui.remove, { NAME: label }), text: '×', onclick: function () { list.splice(i, 1); save(); drawSetup('.ag-name'); } }) : null,
                    el('label', { class: 'rg-small' }, [el('input', { type: 'checkbox', checked: !!player.small, onchange: function () { player.small = this.checked; save(); } }), ui.small])
                ]);
            })));
            if (list.length < 6) parts.push(el('button', { type: 'button', class: 'ag-add', text: '+ ' + ui.add, onclick: function () { list.push({ name: '' }); save(); drawSetup('li:last-child .ag-name'); } }));
        } else more.push(el('details', { class: 'rg-more', open: opened.album, ontoggle: function () { opened.album = this.open; } }, [
            el('summary', { text: fill(ui.album, { COUNT: store.found.length, TOTAL: art.shapes.length }) }), el('p', { class: 'ag-small', text: ui.album_text }),
            el('ul', { class: 'rg-album' }, art.shapes.map(function (name) { const have = store.found.indexOf(name) >= 0; return el('li', { class: have ? 'is-won' : '', html: have ? drawing(name) : '<b aria-hidden="true">?</b>' }, [el('small', { text: have ? ui.names[name] : '' })]); }))
        ]));
        parts.push(
            el('div', { class: 'ag-actions' }, [el('button', { type: 'button', class: 'ag-button is-main', text: store.mode === 'nights' ? fill(ui.start_night, { COUNT: night }) + ' · ' + townOf(night - 1)[0] : ui.start, onclick: open })]),
            el('p', { class: 'rg-safety', html: icon('exclamation-triangle-fill') + ' ' }, [ui.safety])
        );
        parts.push.apply(parts, more.concat(el('p', { class: 'ag-small', text: ui.private })));
        form.replaceChildren.apply(form, parts);
    }
    const opened = { nights: false, album: false };
    // The game plays alone above the form while the visitor can see it
    let show = null, seen = false;
    function playDemo() {
        const on = seen && store.level === 1 && !page.classList.contains('ag-open') && !document.hidden;
        if (on && !show) {
            show = engine(demo, { demo: true, calm: calm });
            show.play({ seed: seed(), night: 4 + Math.floor(Math.random() * 20), place: anywhere(), lanterns: 9, free: true, color: store.color, who: Math.random() < 0.5 ? 'boy' : 'girl' });
            show.bot(0.8);
            if (calm) { show.run(1.4); setTimeout(function () { if (show) show.pause(true); }, 120); }
        } else if (show && !calm) show.pause(!on);
    }
    if (window.IntersectionObserver) new IntersectionObserver(function (list) { seen = list[list.length - 1].isIntersecting; playDemo(); }).observe(demo.parentNode);
    else { seen = true; playDemo(); }

    /* ---------- The screen of the game ---------- */
    let view = null, run = null, openCard = null;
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
        const canvas = el('canvas', { class: 'rg-canvas' });
        view = { canvas: canvas, paintSwitches: paintSwitches, title: el('strong', { class: 'rg-title' }), town: el('p', { class: 'rg-town', role: 'status', hidden: true }), lanterns: el('span', { class: 'rg-chip', role: 'img' }), jex: el('span', { class: 'rg-chip', role: 'img' }), points: el('span', { class: 'rg-chip' }), message: el('p', { class: 'rg-message', role: 'status', hidden: true }) };
        view.area = el('div', { class: 'rg-area' }, [
            canvas,
            el('header', { class: 'rg-top' }, [
                view.title, el('div', { class: 'rg-buttons' }, [switches[0].node, switches[1].node, full, el('button', { type: 'button', class: 'ag-icon', 'aria-label': ui.close, title: ui.close, html: icon('x-lg'), onclick: close })]),
                el('div', { class: 'rg-chips' }, [view.lanterns, view.jex, view.points])
            ]),
            view.town, view.message
        ]);
        view.screen = el('div', { class: 'ag-play rg-play', tabindex: '-1', role: 'dialog', 'aria-modal': 'true', 'aria-label': ui.name }, [view.area]);
        document.body.append(view.screen);
        // The keyboard belongs to the game now, not to the button behind it
        view.screen.focus({ preventScroll: true });
        canvas.addEventListener('contextmenu', function (event) { event.preventDefault(); });
        if (run.mode === 'village') { villageScreen(canvas); return; }
        view.sparks = engine(canvas, { calm: calm, touch: touch, rtl: lang === 'ar', words: data.words, sound: speaker, on: happens, known: function () { return store.found.concat(['ball', 'willow', 'rings']); }, shape: function (strength) { return run.mode === 'family' ? { name: pick(art.shapes), isNew: false } : nextShape(strength); } });
        const at = function (action) { return function (event) { const box = canvas.getBoundingClientRect(); action(event.clientX - box.left, event.clientY - box.top); }; };
        let finger = null;
        canvas.addEventListener('pointerdown', function (event) {
            if (finger !== null || event.button > 0) return;
            finger = event.pointerId;
            startAudio();
            if (canvas.setPointerCapture) canvas.setPointerCapture(finger);
            at(view.sparks.down)(event);
            event.preventDefault();
        });
        canvas.addEventListener('pointermove', function (event) { if (event.pointerId === finger) at(view.sparks.move)(event); });
        ['pointerup', 'pointercancel'].forEach(function (name) { canvas.addEventListener(name, function (event) { if (event.pointerId !== finger) return; finger = null; at(view.sparks.move)(event); view.sparks.up(); }); });
    }
    // Arriving in a town: its name in large letters for a moment
    let townTimer = null;
    function arrive() {
        clearTimeout(townTimer);
        const town = townOf(view.sparks.state().place);
        view.town.replaceChildren(el('strong', { text: town[0] }), el('span', { text: town[1] }));
        view.town.hidden = false;
        townTimer = setTimeout(function () { if (view) view.town.hidden = true; }, 3400);
    }
    let messageTimer = null;
    // sign, number and label of one chip at the top of the screen
    const chip = function (node, sign, text, label) { node.innerHTML = sign; node.append(el('span', { text: text, dir: 'ltr' })); node.setAttribute('aria-label', label); };
    const LANTERN = '<svg viewBox="0 0 20 28" aria-hidden="true" focusable="false"><path d="M10 1v4M5 9q0-4 5-4t5 4zM7 23h6v3H7z" fill="#c98a1e" stroke="#c98a1e" stroke-width="2"/><path d="M4 10h12l2 6-4 7H6l-4-7z" fill="#ffcf73"/></svg>';
    function say(text, time, html) {
        clearTimeout(messageTimer);
        view.message.replaceChildren();
        view.message.hidden = !text;
        if (!text) return;
        if (html) view.message.innerHTML = html;
        view.message.append(el('span', { text: text }));
        if (time) messageTimer = setTimeout(function () { if (view) view.message.hidden = true; }, time);
    }
    function paint(state) {
        if (!view) return;
        view.title.textContent = run.mode === 'family' ? nameOf(store.players[run.turn], run.turn) : run.mode === 'free' ? ui.modes.free : fill(ui.night, { COUNT: night });
        view.title.append(el('small', { text: townOf(state.place)[0] }));
        chip(view.lanterns, LANTERN, state.lit + '/' + state.lanterns, fill(ui.lit, { COUNT: state.lit, TOTAL: state.lanterns }));
        chip(view.jex, '<i class="rg-wool"></i>', state.stock === Infinity ? '∞' : String(state.stock), fill(ui.left, { COUNT: state.stock === Infinity ? '∞' : state.stock }));
        chip(view.points, icon('star-fill'), String(state.score), fill(ui.points, { COUNT: state.score }));
        view.jex.classList.toggle('is-last', state.stock === 1);
        view.points.hidden = run.mode === 'free';
    }

    /* ---------- Nights ---------- */
    // What is new tonight, explained when the night begins
    const NEWS = { 2: 'sparks', 3: 'cat', 5: 'water', 7: 'nafar', 9: 'wind', 11: 'dark' };
    function levelOf(n) {
        const all = [[3, 'cat'], [5, 'water'], [7, 'nafar'], [11, 'dark']], events = all.filter(function (item) { return n >= item[0]; }).map(function (item) { return item[1]; });
        return { seed: seed(), night: n, lanterns: 5 + Math.round(n * 0.45), events: all.some(function (item) { return item[0] === n; }) ? events.slice(-1) : events, wind: n < 9 ? 0 : n === 9 ? 0.6 : [-1, 0, 1][Math.floor(Math.random() * 3)] * Math.min(1, n / 18), color: store.color };
    }
    function begin() {
        let level;
        if (run.mode === 'nights') level = levelOf(night);
        else if (run.mode === 'free') level = { seed: seed(), night: 1 + Math.floor(Math.random() * NIGHTS), place: anywhere(), lanterns: 8, free: true, easy: true, events: ['cat', 'nafar'], color: 'rainbow' };
        else level = Object.assign({}, run.street, { extra: store.players[run.turn].small ? 3 : 0, easy: !!store.players[run.turn].small, color: FIRES[run.turn], look: run.turn });
        run.lesson = store.turned && run.mode !== 'free' ? 0 : 1;
        level.who = who() || 'boy';
        level.teach = run.lesson > 0;
        run.over = false;
        view.sparks.play(level);
        paint(view.sparks.state());
        say('');
    }
    // The name of the town, then what to do
    function greet() {
        view.sparks.pause(false);
        arrive();
        if (run.lesson) say(touch ? tip('turn') : tip('turn_mouse'));
        else if (run.mode === 'nights' && NEWS[night]) say(tip(NEWS[night]), 6500);
    }
    const again = function () { begin(); greet(); };
    // Boy or girl? The answer is the button that starts the game
    function choose(shown, action) {
        const town = places.list[view.sparks.state().place], mine = player(), look = run.mode === 'family' ? run.turn : 0;
        shown.body.append(el('p', { class: 'ag-text rg-ask', id: 'rg-ask', text: ui.who }), el('div', { class: 'rg-who', role: 'group', 'aria-labelledby': 'rg-ask' }, WHO.map(function (name) {
            const canvas = el('canvas', { width: 300, height: 400, 'aria-hidden': 'true' });
            people.portrait(canvas, { place: town, who: name, look: look, hand: [-50, -169], eyes: [-0.6, 0], fire: engine.colors[run.mode === 'family' ? FIRES[run.turn] : store.color] });
            return el('button', { type: 'button', class: 'rg-kid' + (mine.who === name ? ' is-mine' : ''), onclick: function () { startAudio(); mine.who = name; save(); openCard.close(); view.sparks.dress(name); action(); } }, [canvas, el('span', { text: ui[name] })]);
        })));
    }
    function happens(name, value) {
        if (!view || !run) return;
        if (name === 'change' || name === 'again') paint(view.sparks ? view.sparks.state() : value);
        if (name === 'again') arrive();
        if (name === 'spin' && run.lesson === 1) { run.lesson = 2; setTimeout(function () { if (view && run && run.lesson === 2 && !openCard) say(!touch && tip('let_go_mouse') || tip('let_go')); }, 700); }
        if (name === 'launch') {
            if (run.lesson) { run.lesson = 0; say(!touch && !store.turned ? tip('keys') : '', 5000); store.turned = true; save(); }
        }
        if (name === 'found') setTimeout(function () { if (view && !openCard) say(fill(ui.new_fire, { NAME: ui.names[value] }), 3200, drawing(value)); }, 350);
        if (name === 'end' && !run.over) { run.over = true; setTimeout(function () { if (view && run && run.over) finish(value); }, value.won ? 100 : 700); }
    }
    function finish(state) {
        say('');
        track('game_end', { game: 'ramadan', mode: run.mode, night: run.mode === 'nights' ? night : undefined, won: state.won });
        if (run.mode === 'family') { endTurn(state); return; }
        if (!state.won) {
            speaker.lost();
            const shown = card(ui.lost);
            shown.body.append(el('p', { class: 'ag-text', text: fill(ui.lost_text, { COUNT: state.lanterns - state.lit }) }));
            shown.body.append(actions([[textOf('again'), again, true], [ui.quit, close]]));
            shown.show();
            return;
        }
        const before = done(), stars = state.stock >= 3 ? 3 : state.stock >= 1 ? 2 : 1;
        store.stars[night] = Math.max(store.stars[night] || 0, stars);
        const colors = Object.keys(OPENS).filter(function (color) { return OPENS[color] > before && OPENS[color] <= done(); });
        if (colors.length) store.color = colors[colors.length - 1];
        save();
        const last = night === NIGHTS, shown = card(last ? ui.eid : ui.won);
        shown.body.append(el('p', { class: 'rg-stars', role: 'img', 'aria-label': fill(ui.stars, { COUNT: stars }), html: [1, 2, 3].map(function (n) { return '<i class="bi bi-star-fill' + (n <= stars ? ' is-won' : '') + '" style="animation-delay:' + n * 180 + 'ms"></i>'; }).join('') }));
        shown.body.append(el('p', { class: 'ag-text', text: last ? ui.eid_text : fill(ui.points, { COUNT: state.score }) }));
        if (state.found.length || colors.length) shown.body.append(el('ul', { class: 'rg-news' }, colors.map(function (color) { return el('li', {}, [el('span', { class: 'rg-dot', style: '--c:' + fireColor(color) }), fill(ui.new_color, { NAME: ui.fires[color] })]); }).concat(state.found.slice(0, 3).map(function (name) { return el('li', { html: drawing(name) }, [fill(ui.new_fire, { NAME: ui.names[name] })]); }))));
        photo(shown, fill(ui.night, { COUNT: night }) + ' · ' + townOf(night - 1)[0]);
        shown.body.append(actions([last ? [village.levels[1], function () { store.level = 2; save(); close(); }, true] : [ui.next, function () { night++; again(); }, true], last ? [textOf('replay'), again] : null, [ui.quit, close]].filter(Boolean)));
        shown.show();
    }

    /* ---------- Family: the same street for everyone ---------- */
    function startFamily() {
        run.turn = 0;
        run.scores = [];
        run.street = { seed: seed(), night: 5 + Math.floor(Math.random() * 22), place: anywhere(), lanterns: 11, events: ['cat', 'water', 'nafar'], wind: 0 };
        nextTurn();
    }
    function nextTurn() {
        const one = store.players[run.turn];
        begin();
        const jex = view.sparks.state().stock, shown = card(fill(ui.your_turn, { NAME: inText(one, run.turn) }));
        shown.body.append(el('p', { class: 'ag-text rg-turn' }, [el('span', { class: 'rg-dot', style: '--c:' + fireColor(FIRES[run.turn]) }), ' ' + fill(ui.turn_text, { COUNT: jex })]));
        if (run.scores.length) shown.body.append(ranking());
        choose(shown, greet);
        shown.show();
    }
    function ranking() {
        const list = run.scores.slice().sort(function (a, b) { return b.score - a.score; });
        return el('ol', { class: 'rg-ranking' }, list.map(function (item) { return el('li', {}, [el('span', { class: 'rg-dot', style: '--c:' + fireColor(FIRES[item.player]) }), el('b', { text: nameOf(store.players[item.player], item.player) }), el('span', { text: fill(ui.points, { COUNT: item.score }) })]); }));
    }
    function endTurn(state) {
        run.scores.push({ player: run.turn, score: state.score });
        if (run.turn < store.players.length - 1) { run.turn++; nextTurn(); return; }
        const best = Math.max.apply(null, run.scores.map(function (item) { return item.score; })), winners = run.scores.filter(function (item) { return item.score === best; });
        const shown = card(winners.length === 1 ? fill(store.players[winners[0].player].who === 'girl' && data.girl && data.girl.winner || ui.winner, { NAME: inText(store.players[winners[0].player], winners[0].player) }) : ui.ranking);
        speaker.party();
        shown.body.append(ranking());
        photo(shown, townOf(run.street.place)[0]);
        shown.body.append(actions([[ui.new_street, startFamily, true], [ui.quit, close]]));
        shown.show();
    }

    /* ---------- Level 2: the village in 3D ---------- */
    let loaded = null;
    // The scripts come only now, one after the other
    function loadVillage() {
        if (!loaded) {
            loaded = SCRIPTS.reduce(function (before, name) {
                return before.then(function () { return new Promise(function (done2, failed) { const script = el('script', { src: '/js/' + name, onload: done2, onerror: failed }); document.head.append(script); }); });
            }, Promise.resolve()).then(function () { return document.fonts && document.fonts.load ? document.fonts.load('700 34px Cairo').catch(function () { return null; }) : null; });
            loaded.catch(function () { loaded = null; });
        }
        return loaded;
    }
    function villageScreen(canvas) {
        const mine = view;
        view.stick = el('div', { class: 'rg-stick', 'aria-hidden': 'true', hidden: true }, [el('i')]);
        view.gauge = el('div', { class: 'rg-gauge', role: 'progressbar', 'aria-label': village.together, hidden: true }, [el('i')]);
        view.wait = el('p', { class: 'rg-wait', role: 'status' }, [el('i', { class: 'rg-dot', style: '--c:' + fireColor(store.color) }), village.loading]);
        view.area.append(view.stick, view.gauge, view.wait);
        // The thumbs are at the bottom: the words go up
        if (touch) view.message.classList.add('is-top');
        [view.lanterns, view.jex, view.points].forEach(function (node) { node.hidden = true; });
        // Several fingers at once: the left thumb walks, the right one turns the jex
        const fingers = {}, tell = function (what, event) { const box = canvas.getBoundingClientRect(); view.sparks[what](event.pointerId, event.clientX - box.left, event.clientY - box.top, event.pointerType !== 'mouse'); };
        canvas.addEventListener('pointerdown', function (event) {
            if (event.button > 0 || !view || !view.sparks) return;
            fingers[event.pointerId] = true;
            startAudio();
            if (canvas.setPointerCapture) canvas.setPointerCapture(event.pointerId);
            tell('down', event);
            paintStick();
            event.preventDefault();
        });
        canvas.addEventListener('pointermove', function (event) {
            if (!fingers[event.pointerId] || !view || !view.sparks) return;
            const all = event.getCoalescedEvents ? event.getCoalescedEvents() : [];
            (all.length ? all : [event]).forEach(function (item) { tell('move', item); });
            paintStick();
        });
        ['pointerup', 'pointercancel'].forEach(function (name) { canvas.addEventListener(name, function (event) { if (!fingers[event.pointerId]) return; delete fingers[event.pointerId]; if (view && view.sparks) { tell('move', event); view.sparks.up(event.pointerId); paintStick(); } }); });
        const trouble = function (text, again2) { if (view !== mine) return; view.wait.hidden = true; const shown = card(village.levels[1]); shown.body.append(el('p', { class: 'ag-text', text: text }), actions([again2, [ui.quit, close]].filter(Boolean))); shown.show(); };
        const go = function () {
            view.wait.hidden = false;
            loadVillage().then(function () {
                if (view !== mine) return;
                // One picture later, so that the words of the wait are on the screen
                requestAnimationFrame(function () { setTimeout(function () {
                    if (view !== mine) return;
                    try {
                        if (!view.sparks) view.sparks = window.RamadanVillage(canvas, { calm: calm, touch: touch, lang: lang, colors: engine.colors, names: village, label: function (name, age) { return fill(age > 10 ? village.label.many : village.label.few, { NAME: name, AGE: age }); }, sound: speaker, on: villageHappens, shape: nextShape });
                    } catch (error) { trouble(village.no_3d); return; }
                    newVillage();
                    const shown = card(village.places[store.place]);
                    chooseChild(shown, startVillage);
                    shown.body.append(actions([[ui.quit, close]]));
                    shown.show();
                }, 30); });
            }, function () { trouble(villageText('no_net'), [villageText('retry'), go, true]); });
        };
        go();
    }
    // The stick under the thumb; at rest it waits in the corner
    function paintStick() {
        if (!view || !view.stick || !view.sparks) return;
        const s = view.sparks.stick();
        view.stick.classList.toggle('is-held', !!s);
        view.stick.style.transform = s ? 'translate(' + (s.x0 - 60) + 'px,' + (s.y0 - 60) + 'px)' : '';
        view.stick.firstChild.style.transform = s ? 'translate(' + (s.x - s.x0) * 0.7 + 'px,' + (s.y - s.y0) * 0.7 + 'px)' : '';
    }
    function newVillage() {
        run.over = false;
        run.place = store.place;
        view.sparks.play({ place: store.place, seed: seed(), color: store.color, who: store.who || 'boy', age: store.age });
        view.wait.hidden = true;
        view.gauge.hidden = true;
        [view.lanterns, view.jex, view.points].forEach(function (node) { node.hidden = false; });
        paintVillage();
        say('');
    }
    // How old, then boy or girl: the second answer starts the game
    function chooseChild(shown, action) {
        const drawings = {}, draw = function () { WHO.forEach(function (name) { view.sparks.portrait(drawings[name], name, store.age); }); };
        shown.body.append(
            el('p', { class: 'ag-text rg-ask', text: village.age }),
            radios('rg-age', village.age, AGES.map(function (age) { return { value: String(age), text: String(age) }; }), String(store.age), function (value) { store.age = Number(value); save(); draw(); }, 'ag-segments rg-ages'),
            el('p', { class: 'ag-text rg-ask', id: 'rg-ask', text: ui.who }),
            el('div', { class: 'rg-who', role: 'group', 'aria-labelledby': 'rg-ask' }, WHO.map(function (name) {
                drawings[name] = el('canvas', { width: 330, height: 400, 'aria-hidden': 'true' });
                return el('button', { type: 'button', class: 'rg-kid is-3d' + (store.who === name ? ' is-mine' : ''), onclick: function () { startAudio(); store.who = name; save(); openCard.close(); action(); } }, [drawings[name], el('span', { text: ui[name] })]);
            }))
        );
        draw();
    }
    function startVillage() {
        view.sparks.dress(store.who || 'boy', store.age);
        view.sparks.start();
        view.stick.hidden = !touch;
        paintStick();
        paintVillage();
        clearTimeout(townTimer);
        view.town.replaceChildren(el('strong', { text: village.places[store.place] }));
        view.town.hidden = false;
        townTimer = setTimeout(function () { if (view) view.town.hidden = true; }, 3400);
    }
    const CAT = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 10 4.6 2 9 5.4h6L19.4 2 20 10c1 6-3.4 11-8 11S3 16 4 10z" fill="currentColor"/></svg>';
    function paintVillage() {
        const state = view.sparks.state();
        view.title.textContent = village.places[state.place];
        chip(view.jex, icon('people-fill'), state.joined + '/' + state.friends, fill(village.friends, { COUNT: state.joined, TOTAL: state.friends }));
        chip(view.lanterns, LANTERN, state.lit + '/' + state.lanterns, fill(ui.lit, { COUNT: state.lit, TOTAL: state.lanterns }));
        chip(view.points, CAT, state.cat ? '1/1' : '0/1', village.cat);
        view.points.classList.add('is-cat');
    }
    function villageHappens(name, value) {
        if (!view || !run || !view.sparks) return;
        const child = function () { return lang === 'ar' ? '\u2068' + value.name + '\u2069' : value.name; }, state = view.sparks.state();
        const find = function () { if (state.joined) return; say(fill(villageText('find'), { COUNT: state.friends - state.joined }), 6500); };
        if (name === 'change') paintVillage();
        if (name === 'ready') { if (store.walked) find(); else { run.lesson = 1; say(touch ? villageText('walk') : villageText('walk_mouse')); } }
        if (name === 'walk' && run.lesson === 1) { run.lesson = 2; say(touch ? villageText('turn') : villageText('turn_mouse')); }
        if (name === 'spin' && run.lesson) { run.lesson = 0; store.walked = true; save(); setTimeout(function () { if (view && view.sparks && run && !openCard && !view.sparks.state().joined) find(); }, 1600); }
        if (name === 'wish' && !run.lesson) { say(fill(village.said, { NAME: child(), TEXT: village.wishes[value.wish] }), 6000); if (value.wish === 'fly') setTimeout(function () { if (view && value.state === 'wait' && !openCard) say(villageText('let_go'), 6000); }, 6200); }
        if (name === 'join') say(fill(village.join, { NAME: child() }) + ' ' + pick(data.words.cheers), 2800);
        if (name === 'found') setTimeout(function () { if (view && !openCard) say(fill(ui.new_fire, { NAME: ui.names[value] }), 3200, drawing(value)); }, 350);
        if (name === 'lanterns') { speaker.party(); say(village.lanterns, 3600); }
        if (name === 'cat') say(village.cat_lit, 3000);
        if (name === 'nafar') say(data.words.nafar, 2600);
        if (name === 'water') say(villageText('water'), 2600);
        if (name === 'wet') say(data.words.wet, 1800);
        if (name === 'dry') say(data.words.dry, 1500);
        if (name === 'gather') setTimeout(function () { if (view && !openCard && view.sparks.state().now === 'gather') say(villageText('gather')); }, 2600);
        if (name === 'together') { view.gauge.hidden = false; view.stick.hidden = true; say(villageText('together')); }
        if (name === 'full') { view.gauge.firstChild.style.transform = 'scaleX(' + value.toFixed(3) + ')'; view.gauge.setAttribute('aria-valuenow', Math.round(value * 100)); }
        if (name === 'show') { view.gauge.hidden = true; say(pick(data.words.cheers), 3000); }
        if (name === 'end' && !run.over) { run.over = true; finishVillage(state); }
    }
    function finishVillage(state) {
        const all = state.lit === state.lanterns, stars = 1 + (all ? 1 : 0) + (state.cat ? 1 : 0), place = run.place;
        say('');
        store.village[place] = Math.max(store.village[place] || 0, stars);
        save();
        track('game_end', { game: 'ramadan', mode: 'village', place: place, won: true });
        const shown = card(village.won), goal = function (done2, text) { return el('li', { class: done2 ? 'is-done' : '', html: icon('star-fill') }, [text]); };
        shown.body.append(el('ul', { class: 'rg-goals' }, [goal(true, village.goals.friends), goal(all, fill(village.goals.lanterns, { COUNT: state.lit, TOTAL: state.lanterns })), goal(state.cat, village.goals.cat)]));
        photo(shown, village.places[place]);
        const again2 = function () { newVillage(); startVillage(); };
        shown.body.append(actions([[village.next, function () { store.place = PLACES[(PLACES.indexOf(place) + 1) % PLACES.length]; save(); again2(); }, true], [textOf('replay'), again2], [ui.quit, close]]));
        shown.show();
    }

    /* ---------- Cards ---------- */
    function card(text) {
        const title = el('h2', { class: 'ag-title', tabindex: '-1', text: text }), body = el('div', { class: 'ag-body' });
        const veil = el('div', { class: 'ag-veil' }, [el('section', { class: 'ag-card rg-card', 'aria-label': text }, [title, body])]);
        if (view.sparks) view.sparks.pause(true);
        view.area.inert = true;
        tune(0.6);
        openCard = { close: function () { veil.remove(); openCard = null; if (view) { view.area.inert = false; view.screen.focus({ preventScroll: true }); } tune(); } };
        return { body: body, show: function () { view.screen.append(veil); title.focus({ preventScroll: true }); } };
    }
    // [[text, what to do, main]]: the card closes first
    function actions(list) {
        return el('div', { class: 'ag-actions' }, list.map(function (item) { return el('button', { type: 'button', class: 'ag-button' + (item[2] ? ' is-main' : ''), text: item[0], onclick: function () { startAudio(); if (item[1] === close) { close(); return; } openCard.close(); item[1](); } }); }));
    }
    // The picture of the night: every spark of the player on one photo
    function photo(shown, text) {
        const canvas = el('canvas', { role: 'img', 'aria-label': ui.picture_title }), name = 'ramadan-feries.ma.png';
        view.sparks.photo(canvas, 1080, 150);
        const c = canvas.getContext('2d'), w = canvas.width, h = canvas.height;
        c.setTransform(1, 0, 0, 1, 0, 0);
        c.globalCompositeOperation = 'source-over';
        const shade = c.createLinearGradient(0, h - 240, 0, h - 150);
        shade.addColorStop(0, 'rgba(8,9,34,0)');
        shade.addColorStop(1, 'rgba(8,9,34,1)');
        c.fillStyle = shade;
        c.fillRect(0, h - 240, w, 240);
        c.textAlign = 'center';
        c.direction = lang === 'ar' ? 'rtl' : 'ltr';
        c.fillStyle = '#ffd98a';
        c.font = '700 58px "El Messiri", Cairo, sans-serif';
        c.fillText(ui.name, w / 2, h - 122, w - 80);
        c.fillStyle = '#fff';
        c.font = '600 42px Cairo, sans-serif';
        c.fillText(text, w / 2, h - 68, w - 80);
        c.fillStyle = '#c3c9ee';
        c.font = '600 30px Cairo, sans-serif';
        c.direction = 'ltr';
        c.fillText('feries.ma', w / 2, h - 24);
        const file = function (then) { canvas.toBlob(function (blob) { if (blob) then(blob); }, 'image/png'); };
        let shot = null;
        // Ready before the tap: a phone shares a picture only at the moment of the tap
        file(function (blob) { shot = blob; });
        shown.body.append(el('div', { class: 'ag-photo rg-photo' }, [canvas]), el('div', { class: 'ag-actions rg-keep' }, [
            el('button', { type: 'button', class: 'ag-button', html: icon('download') + ' ', onclick: function () {
                file(function (blob) {
                    const link = el('a', { href: URL.createObjectURL(blob), download: name });
                    document.body.append(link);
                    link.click();
                    link.remove();
                    setTimeout(function () { URL.revokeObjectURL(link.href); }, 20000);
                });
                track('game_picture', { game: 'ramadan' });
            } }, [textOf('picture')]),
            el('button', { type: 'button', class: 'ag-button', html: icon('share') + ' ', onclick: function () {
                track('game_share', { game: 'ramadan' });
                const link = root.dataset.url, message = { title: ui.name, text: ui.share_text + ' ' + link };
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
        history.pushState({ ramadanGame: true }, '');
        playDemo();
        run = { mode: store.level === 2 ? 'village' : store.mode, turn: 0, scores: [] };
        buildScreen();
        track('game_start', { game: 'ramadan', mode: run.mode, place: run.mode === 'village' ? store.place : undefined, players: run.mode === 'family' ? store.players.length : 1 });
        if (run.mode === 'village') return;
        if (run.mode === 'family') { startFamily(); return; }
        begin();
        const shown = card(run.mode === 'nights' ? fill(ui.night, { COUNT: night }) + ' · ' + townOf(night - 1)[0] : ui.name);
        choose(shown, greet);
        shown.body.append(actions([[ui.quit, close]]));
        shown.show();
    }
    // The back button of the phone closes the game, not the page
    function hide() {
        if (!view) return;
        clearTimeout(messageTimer);
        clearTimeout(townTimer);
        if (openCard) openCard.close();
        if (view.sparks) view.sparks.stop();
        view.screen.remove();
        view = run = null;
        page.classList.remove('ag-open');
        fullScreen(false);
        tune();
        if (!canPlay(night)) night = Math.min(NIGHTS, done() + 1);
        if (store.stars[night] && night === done() && night < NIGHTS) night++;
        drawSetup('.ag-actions .is-main');
        playDemo();
    }
    function close() { if (history.state && history.state.ramadanGame) history.back(); else hide(); }
    window.addEventListener('popstate', hide);
    window.addEventListener('resize', function () { if (view && view.sparks) view.sparks.resize(); if (show) show.resize(); });
    const KEYS = { ArrowLeft: 'left', ArrowRight: 'right', ' ': 'turn' };
    // By their place on the keyboard: ZQSD on a French one, WASD on an English one
    const WALK = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'forward', KeyW: 'forward', ArrowDown: 'back', KeyS: 'back', Space: 'turn' };
    ['keydown', 'keyup'].forEach(function (type) {
        document.addEventListener(type, function (event) {
            if (!view) return;
            // In full screen, Escape leaves the full screen; once more closes the game
            if (type === 'keydown' && event.key === 'Escape' && !isFull() && Date.now() - leftFull > 600) { close(); return; }
            const name = run && run.mode === 'village' ? WALK[event.code] : KEYS[event.key], onButton = event.target && event.target.closest && event.target.closest('button');
            if (!name || openCard || !view.sparks || (onButton && name === 'turn')) return;
            event.preventDefault();
            if (!event.repeat) { startAudio(); view.sparks.key(name, type === 'keydown'); }
        });
    });
    // The page goes to sleep with a finger on the screen: the jex must not turn for ever
    window.addEventListener('blur', function () { if (view && view.sparks) (run.mode === 'village' ? ['left', 'right', 'forward', 'back', 'turn'] : ['left', 'turn']).forEach(function (name) { view.sparks.key(name, false); }); });
    drawSetup();
}());
