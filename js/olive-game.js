/* Olive harvest game: one harvest in five steps (tree, wind, donkey, mill, jar), in ten orchards of Morocco, alone or with the family, or just the tree for little ones.
   Everything runs in the browser. Texts: _data/olive_game.yml, drawings: js/olive-game-art.js, the people and their clothes: js/ramadan-game-people.js, the steps: js/olive-game-engine.js and js/olive-game-steps.js, sounds: js/olive-game-sound.js, music: js/rug-game-music.js */
(function () {
    'use strict';

    const root = document.getElementById('olive-game'), art = window.OliveGameArt, people = window.RamadanGamePeople, engine = window.OliveGame;
    if (!root || !art || !people || !engine) return;
    const lang = document.documentElement.lang;
    // French: no line break before ? ! :
    const data = JSON.parse(document.getElementById('olive-game-data').textContent, function (name, value) { return typeof value === 'string' && lang === 'fr' ? value.replace(/ ([?!:])/g, '\u00a0$1') : value; }), ui = data.ui;
    const KEY = 'olive-game', MODES = ['season', 'family', 'free'], WHO = ['boy', 'girl'], STEPS = ['tree', 'toss', 'ride', 'mill', 'jar'];
    const ICONS = { tree: 'tree-fill', toss: 'wind', ride: 'basket2-fill', mill: 'arrow-repeat', jar: 'droplet-fill' };
    // One colour of olive for each player: at most five, one for each step
    const COLORS = ['#3a2148', '#8fae3a', '#a8436b', '#d9a520', '#4a7fa8'], MOST = STEPS.length;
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
    const seed = function () { return Math.floor(Math.random() * 1e9); };
    const anywhere = function () { return Math.floor(Math.random() * art.places.length); };
    const townOf = function (index) { return data.places[art.places[index].id]; };
    // Name of an orchard and what is seen there
    const placeOf = function (index) { return townOf(index).join(lang === 'ar' ? '، ' : ', '); };
    const icon = function (name) { return '<i class="bi bi-' + name + '" aria-hidden="true"></i>'; };
    // In Arabic the game does not speak to a girl as to a boy
    const girl = function (group, name) { const own = who() === 'girl' && data.girl; return own && (group ? own[group] && own[group][name] : own[name]); };
    const textOf = function (name) { return girl('', name) || ui[name]; };
    const tip = function (name) { return girl('tips', name) || ui.tips[name]; };
    const howTo = function (name) { return girl('steps', name) || ui.steps[name][1]; };
    const number = function (value) { return String(Math.round(value)); };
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
    if (MODES.indexOf(store.mode) < 0) store.mode = 'season';
    if (WHO.indexOf(store.who) < 0) store.who = '';
    // Jars already won: { id of the orchard: { stars, liters } }
    if (!store.jars || typeof store.jars !== 'object') store.jars = {};
    if (!Array.isArray(store.players) || store.players.length < 2 || store.players.length > MOST || !store.players.every(function (player) { return player && typeof player.name === 'string'; })) store.players = [{ name: '' }, { name: '' }];
    const jarOf = function (index) { return store.jars[art.places[index].id]; };
    const missing = function (from) { for (let i = 0; i < art.places.length; i++) { const index = (from + i) % art.places.length; if (!jarOf(index)) return index; } return -1; };
    let place = Math.max(0, missing(0));

    /* ---------- Sounds ---------- */
    let audio = null, sounds = null, music = null;
    function startAudio() {
        if (store.mute || !window.OliveGameSound) return;
        try {
            if (!audio) { audio = new (window.AudioContext || window.webkitAudioContext)(); sounds = window.OliveGameSound(audio); music = window.RugGameMusic ? window.RugGameMusic(audio) : null; }
            if (audio.state === 'suspended') audio.resume();
        } catch (error) { audio = sounds = music = null; }
        tune();
    }
    function tune(level) { if (music) music.set({ on: !store.mute && store.music !== false && page.classList.contains('ag-open'), level: level || 1 }); }
    // The engine calls the sounds by name; nothing is heard when the player has switched them off
    const speaker = {}, LASTING = ['rumble', 'trickle_on'];
    ['tac', 'patter', 'giggle', 'ouch', 'sneeze', 'tweet', 'flap', 'goat', 'meow', 'cluck', 'heehaw', 'munch', 'whoosh', 'boing', 'toss', 'tok', 'jump', 'hoof', 'splash', 'gift', 'gold', 'right', 'step', 'creak', 'push', 'drop', 'trickle', 'rumble', 'trickle_on', 'party', 'caught', 'lid', 'hiss', 'sip', 'crank', 'crunch', 'quiet'].forEach(function (name) {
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
    const inText = function (index) { const name = nameOf(store.players[index], index); return lang === 'ar' ? '\u2068' + name + '\u2069' : name; };
    const starsText = function (count) { return '★★★'.slice(0, count) + '☆☆☆'.slice(0, 3 - count); };
    const demo = el('canvas', { class: 'oz-demo', 'aria-hidden': 'true' }), form = el('div', { class: 'ag-form' });
    root.append(el('div', { class: 'ag-setup' }, [demo, form]));
    // A jar of one orchard. The jars to win are still plain clay
    function jarPicture(index, won, size) {
        const canvas = el('canvas', { width: size, height: Math.round(size * 1.24), 'aria-hidden': 'true' }), c = canvas.getContext('2d'), k = size / 160;
        c.setTransform(k, 0, 0, k, size / 2, size * 1.24 - 10 * k);
        c.fillStyle = 'rgba(40,40,10,.2)'; c.beginPath(); c.ellipse(0, -1, 46, 7, 0, 0, Math.PI * 2); c.fill();
        if (!won) c.globalAlpha = 0.75;
        art.jar(c, art.places[index].jar, { empty: !won });
        return canvas;
    }
    function drawSetup(focus) {
        const parts = [
            el('h2', { class: 'ag-title', text: ui.how }),
            el('div', { class: 'ag-segments', role: 'radiogroup', 'aria-label': ui.how }, MODES.map(function (mode) {
                return el('label', {}, [el('input', { type: 'radio', name: 'oz-mode', value: mode, checked: mode === store.mode, onchange: function () { store.mode = mode; save(); drawSetup('input[value="' + mode + '"]'); } }), el('span', { text: ui.modes[mode] })]);
            })),
            el('p', { text: ui.mode_text[store.mode] })
        ];
        if (store.mode === 'family') {
            const list = store.players;
            parts.push(el('ol', { class: 'ag-players' }, list.map(function (player, i) {
                return el('li', {}, [
                    el('span', { class: 'oz-olive', style: '--c:' + COLORS[i] }),
                    el('input', { type: 'text', class: 'ag-name', maxlength: 12, value: player.name, placeholder: fill(ui.player, { COUNT: i + 1 }), 'aria-label': ui.first_name + ' (' + fill(ui.player, { COUNT: i + 1 }) + ')', autocomplete: 'off', oninput: function () { player.name = this.value; save(); } }),
                    list.length > 2 ? el('button', { type: 'button', class: 'ag-remove', 'aria-label': fill(ui.remove, { NAME: nameOf(player, i) }), text: '×', onclick: function () { list.splice(i, 1); save(); drawSetup('.ag-name'); } }) : null,
                    el('label', { class: 'oz-check' }, [el('input', { type: 'checkbox', checked: !!player.small, onchange: function () { player.small = this.checked; save(); } }), ui.small])
                ]);
            })));
            if (list.length < MOST) parts.push(el('button', { type: 'button', class: 'ag-add', text: '+ ' + ui.add, onclick: function () { list.push({ name: '' }); save(); drawSetup('li:last-child .ag-name'); } }));
        }
        if (store.mode !== 'free') {
            const start = el('button', { type: 'button', class: 'ag-button is-main', onclick: open }), paintStart = function () { start.textContent = fill(ui.start_at, { NAME: townOf(place)[0] }); };
            paintStart();
            parts.push(el('p', { class: 'oz-label', text: ui.orchards }), el('div', { class: 'oz-shelf', role: 'radiogroup', 'aria-label': ui.orchards }, art.places.map(function (item, i) {
                const won = jarOf(i), town = townOf(i);
                return el('label', { title: placeOf(i) }, [
                    el('input', { type: 'radio', name: 'oz-place', value: item.id, checked: i === place, 'aria-label': placeOf(i) + (won ? ', ' + fill(ui.stars, { COUNT: won.stars }) : ''), onchange: function () { place = i; paintStart(); playDemo(true); } }),
                    el('span', {}, [jarPicture(i, won, 150), el('b', { text: town[0] }), el('small', { 'aria-hidden': 'true', text: won ? starsText(won.stars) : '' })])
                ]);
            })));
            if (store.mode === 'season') parts.push(el('label', { class: 'oz-check' }, [el('input', { type: 'checkbox', checked: !!store.little, onchange: function () { store.little = this.checked; save(); } }), ui.little]));
            parts.push(el('div', { class: 'ag-actions' }, [start]));
        } else parts.push(el('div', { class: 'ag-actions' }, [el('button', { type: 'button', class: 'ag-button is-main', text: ui.start, onclick: open })]));
        parts.push(el('p', { class: 'oz-safety', html: icon('exclamation-triangle-fill') + ' ' }, [ui.safety]), el('p', { class: 'ag-small', text: ui.private }));
        form.replaceChildren.apply(form, parts);
        const wanted = focus && form.querySelector(focus);
        if (wanted) wanted.focus({ preventScroll: true });
    }
    // The harvest goes on alone above the form while the visitor can see it. fresh: another orchard was chosen
    let show = null, seen = false;
    function playDemo(fresh) {
        const on = seen && !page.classList.contains('ag-open') && !document.hidden;
        if (on && (!show || fresh)) {
            if (!show) show = engine(demo, { calm: calm });
            show.pause(false);
            show.play('tree', { place: place, who: store.who || (Math.random() < 0.5 ? 'boy' : 'girl'), free: true, demo: true, seed: seed() });
            show.bot(0.35);
            if (calm) { show.run(3); setTimeout(function () { if (show) show.pause(true); }, 120); }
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
        const canvas = el('canvas', { class: 'oz-canvas' });
        view = { canvas: canvas, paintSwitches: paintSwitches, title: el('strong', { class: 'oz-title' }), steps: el('span', { class: 'oz-chip oz-steps', role: 'img' }, STEPS.map(function () { return el('i', {}, [el('b')]); })), got: el('span', { class: 'oz-chip', role: 'img' }), laugh: el('span', { class: 'oz-chip oz-laugh', role: 'img', html: icon('emoji-laughing') }, [el('span', {}, [el('b')])]), message: el('p', { class: 'oz-message', role: 'status', hidden: true }) };
        view.area = el('div', { class: 'oz-area' }, [
            canvas,
            el('header', { class: 'oz-top' }, [
                view.title, el('div', { class: 'oz-buttons' }, [switches[0].node, switches[1].node, full, el('button', { type: 'button', class: 'ag-icon', 'aria-label': ui.close, title: ui.close, html: icon('x-lg'), onclick: close })]),
                el('div', { class: 'oz-chips' }, [view.steps, view.got, view.laugh])
            ]),
            view.message
        ]);
        view.screen = el('div', { class: 'ag-play oz-play', tabindex: '-1', role: 'dialog', 'aria-modal': 'true', 'aria-label': ui.name }, [view.area]);
        document.body.append(view.screen);
        // The keyboard belongs to the game now, not to the button behind it
        view.screen.focus({ preventScroll: true });
        canvas.addEventListener('contextmenu', function (event) { event.preventDefault(); });
        view.game = engine(canvas, { calm: calm, touch: touch, words: data.words, sound: speaker, on: happens });
        const at = function (action) { return function (event) { const box = canvas.getBoundingClientRect(); action(event.clientX - box.left, event.clientY - box.top, event.pointerId); }; };
        // Several fingers at once: one child tickles the tree, another one holds the basket
        const fingers = {};
        canvas.addEventListener('pointerdown', function (event) {
            if (event.button > 0) return;
            fingers[event.pointerId] = true;
            startAudio();
            if (canvas.setPointerCapture) canvas.setPointerCapture(event.pointerId);
            at(view.game.down)(event);
            event.preventDefault();
        });
        // With a mouse, the cane and the basket follow without any click
        canvas.addEventListener('pointermove', function (event) { if (fingers[event.pointerId] || event.pointerType === 'mouse') at(view.game.move)(event); });
        ['pointerup', 'pointercancel'].forEach(function (name) { canvas.addEventListener(name, function (event) { if (!fingers[event.pointerId]) return; delete fingers[event.pointerId]; at(view.game.move)(event); view.game.up(event.pointerId); }); });
    }
    let messageTimer = null;
    const said = {};
    function say(text, time) {
        clearTimeout(messageTimer);
        view.message.textContent = text;
        view.message.hidden = !text;
        if (text && time) messageTimer = setTimeout(function () { if (view) view.message.hidden = true; }, time);
    }
    // The same advice is not repeated all the time
    function advise(name, time) {
        const now = Date.now();
        if (!view || openCard || (said[name] && now - said[name] < 9000)) return;
        said[name] = now;
        say(tip(name), time || 3600);
    }
    const chip = function (node, sign, text, label) { node.innerHTML = icon(sign); node.append(el('span', { text: text })); node.setAttribute('aria-label', label); };
    function paint(state) {
        if (!view || !run || !state) return;
        const step = run.mode === 'free' ? -1 : run.step;
        view.title.textContent = run.mode === 'family' ? nameOf(store.players[run.turn], run.turn) : townOf(run.place)[0];
        view.title.classList.toggle('is-long', view.title.textContent.length > 13);
        view.title.append(el('small', { text: run.mode === 'free' ? ui.modes.free : ui.steps[state.step][0] }));
        view.steps.hidden = step < 0;
        view.steps.setAttribute('aria-label', fill(ui.step, { COUNT: step + 1, TOTAL: STEPS.length }));
        Array.from(view.steps.children).forEach(function (node, i) { node.className = i === step ? 'is-now' : ''; node.firstChild.style.width = (i < step ? 100 : i === step ? Math.round((state.part || 0) * 100) : 0) + '%'; });
        if (state.liters !== undefined) chip(view.got, 'droplet-fill', fill(ui.liters, { COUNT: number(state.liters) }), fill(ui.liters, { COUNT: number(state.liters) }));
        else chip(view.got, 'basket-fill', fill(ui.kg, { COUNT: number(state.kg) }), fill(ui.kilos, { COUNT: number(state.kg) }));
        view.laugh.hidden = state.laugh === undefined;
        if (state.laugh !== undefined) {
            view.laugh.lastChild.firstChild.style.width = Math.round(state.laugh * 100) + '%';
            view.laugh.classList.toggle('is-full', state.laugh > 0.85);
            view.laugh.setAttribute('aria-label', ui.laugh + ' : ' + Math.round(state.laugh * 100) + ' %');
        }
    }

    /* ---------- The harvest, step after step ---------- */
    // What the game says when something happens. The first message of a step stays until the player has understood
    const EVENTS = { tree: ['nest', 'ouch', 'laugh', 'birds', 'goat', 'cat', 'chameleon', 'gold', 'sneeze', 'thanks', 'full', 'tea', 'served', 'over'], toss: ['stones', 'shoe'], ride: ['friend', 'arrived'], mill: ['dizzy', 'miss'], jar: ['gold_out', 'spill', 'feast'] };
    const FIRST = { tree: 'laugh', toss: 'toss', ride: 'friend' };
    function happens(name, value) {
        if (!view || !run || !view.game) return;
        const state = view.game.state();
        if (!state) return;
        if (name === 'change') {
            paint(state);
            // The advice of the beginning leaves when the first olives are in the net
            if (run.lesson && ((state.step === 'tree' && state.kg > 6) || (state.step === 'ride' && state.part > 0.14))) { run.lesson = false; say(''); }
            return;
        }
        if (name === 'end') { if (!run.over) { run.over = true; stepDone(value); } return; }
        if (name === 'part') { say(tip(value)); return; }
        if (name === 'hint') { say(tip(run.mode === 'free' ? 'free' : 'tree')); run.lesson = true; return; }
        if (name === 'toss') { if (value) { run.lesson = false; say(''); } else advise('early'); return; }
        if (name === 'wind') { if (state.step === 'tree') advise('wind'); return; }
        if (EVENTS[state.step].indexOf(name) >= 0) { if (FIRST[state.step] === name) run.lesson = false; advise(name, name === 'feast' || name === 'arrived' ? 6000 : 0); }
    }
    function begin() {
        const step = run.mode === 'free' ? 'tree' : STEPS[run.step], one = player();
        run.over = false;
        // Under the tree the basket is at the bottom of the screen: the messages go to the top
        view.message.classList.toggle('is-high', step === 'tree');
        view.game.play(step, { place: run.place, who: one.who || 'boy', look: run.mode === 'family' ? run.turn : 0, kg: run.kg, liters: run.liters, free: run.mode === 'free', easy: run.mode === 'free' || !!(run.mode === 'family' ? one.small : store.little), seed: seed() });
        // The place is seen behind the card
        view.game.redraw();
        paint(view.game.state());
        say('');
    }
    // What to do, in the words of the finger or of the keyboard
    function greet() {
        const step = view.game.state().step;
        view.game.pause(false);
        run.lesson = true;
        Object.keys(said).forEach(function (name) { said[name] = 0; });
        if (run.mode === 'free') say(tip('free'), 7000);
        else if (step === 'mill') say(tip('turn'));
        else if (step === 'jar') say(tip('tap'));
        else say(tip(step));
    }
    // Boy or girl? The answer is the button that starts the step
    function choose(shown, action) {
        const mine = player(), look = run.mode === 'family' ? run.turn : 0, town = art.places[run.place].town;
        shown.body.append(el('p', { class: 'ag-text oz-ask', id: 'oz-ask', text: ui.who }), el('div', { class: 'oz-who', role: 'group', 'aria-labelledby': 'oz-ask' }, WHO.map(function (name) {
            const canvas = el('canvas', { width: 300, height: 400, 'aria-hidden': 'true' });
            people.portrait(canvas, {
                place: town, who: name, look: look, eyes: [-0.4, -0.2],
                arms: [{ to: [-44, -84], turn: -0.35 }, { to: [-30, -52], turn: -0.35, bend: [40, -60] }],
                hold: function (c) { art.cane(c, [-37, -68], [-72, -176], -5, 66); }
            });
            return el('button', { type: 'button', class: 'oz-kid' + (mine.who === name ? ' is-mine' : ''), onclick: function () { startAudio(); mine.who = name; save(); openCard.close(); view.game.dress(name, look); action(); } }, [canvas, el('span', { text: ui[name] })]);
        })));
    }
    const road = function () { return el('ol', { class: 'oz-road', 'aria-label': fill(ui.step, { COUNT: run.step + 1, TOTAL: STEPS.length }) }, STEPS.map(function (name, i) { return el('li', { class: i < run.step ? 'is-done' : i === run.step ? 'is-now' : '', title: ui.steps[name][0], html: icon(i < run.step ? 'check-lg' : ICONS[name]) }); })); };
    const know = function (step) { return el('p', { class: 'oz-know' }, [el('strong', { text: textOf('know') }), el('span', { text: ui.steps[step][2] })]); };
    const count = function () { const oil = run.step > 3; return el('p', { class: 'oz-count', html: icon(oil ? 'droplet-fill' : 'basket-fill') }, [el('span', { text: oil ? fill(ui.liters, { COUNT: number(run.liters) }) : fill(ui.kilos, { COUNT: number(run.kg) }) })]); };
    // The card before each step. learned: the step that has just been done
    function announce(learned) {
        const step = STEPS[run.step], family = run.mode === 'family';
        if (family) run.turn = run.step % store.players.length;
        begin();
        const shown = card(family ? fill(ui.your_turn, { NAME: inText(run.turn) }) : run.step ? ui.steps[step][0] : placeOf(run.place));
        shown.body.append(road());
        if (learned) { shown.body.append(count()); if (run.helped) shown.body.append(el('p', { text: ui.neighbors })); shown.body.append(know(learned)); }
        shown.body.append(el('p', { class: 'ag-text', text: howTo(step) }));
        // Each child is asked once
        if (family ? run.step < store.players.length : !learned) choose(shown, greet);
        else shown.body.append(actions([[ui.go, greet, true]]));
        shown.show();
    }
    function stepDone(result) {
        const step = view.game.state().step;
        say('');
        run.helped = step === 'tree' && result.own < 20;
        if (result.kg !== undefined) run.kg = result.kg;
        if (result.liters !== undefined) run.liters = result.liters;
        if (run.mode === 'family') run.did.push(run.turn);
        if (run.step === STEPS.length - 1) { finish(); return; }
        run.step++;
        announce(step);
    }
    function finish() {
        const id = art.places[run.place].id, before = store.jars[id], liters = Math.round(run.liters), stars = liters >= 25 ? 3 : liters >= 15 ? 2 : 1, all = missing(0) < 0;
        store.jars[id] = { stars: Math.max(stars, before ? before.stars : 0), liters: Math.max(liters, before ? before.liters : 0) };
        save();
        track('game_end', { game: 'olive', mode: run.mode, place: id, stars: stars });
        const complete = !all && missing(0) < 0, next = missing(run.place + 1), shown = card(complete ? textOf('all_jars') : ui.won), replay = function () { start(run.place); };
        speaker.party();
        shown.body.append(el('p', { class: 'oz-stars', role: 'img', 'aria-label': fill(ui.stars, { COUNT: stars }), html: [1, 2, 3].map(function (n) { return '<i class="bi bi-star-fill' + (n <= stars ? ' is-won' : '') + '" style="animation-delay:' + n * 180 + 'ms"></i>'; }).join('') }));
        run.step = STEPS.length;
        shown.body.append(count());
        if (!before) shown.body.append(el('p', { class: 'oz-new' }, [jarPicture(run.place, true, 110), el('span', { text: fill(ui.new_jar, { NAME: townOf(run.place)[0] }) })]));
        else shown.body.append(el('p', { class: 'ag-small', text: fill(ui.record, { COUNT: store.jars[id].liters }) }));
        // With the family, everyone reads what they have done for the jar
        if (run.mode === 'family') shown.body.append(el('ul', { class: 'oz-team' }, STEPS.map(function (name, i) { return el('li', { html: icon(ICONS[name]) }, [el('span', { text: fill(ui.did[name], { NAME: inText(run.did[i]) }) })]); })));
        else shown.body.append(know('jar'));
        photo(shown, townOf(run.place)[0] + ' · ' + fill(ui.liters, { COUNT: liters }));
        shown.body.append(actions([next < 0 ? [textOf('replay'), replay, true] : [ui.next, function () { start(next); }, true], [ui.quit, close]]));
        shown.show();
    }
    function start(index) {
        place = index;
        Object.assign(run, { place: index, step: 0, turn: 0, kg: 0, liters: 0, did: [], helped: false });
        announce('');
    }

    /* ---------- Cards ---------- */
    function card(text) {
        const title = el('h2', { class: 'ag-title', tabindex: '-1', text: text }), body = el('div', { class: 'ag-body' });
        const veil = el('div', { class: 'ag-veil' }, [el('section', { class: 'ag-card oz-card', 'aria-label': text }, [title, body])]);
        view.game.pause(true);
        view.area.inert = true;
        tune(0.6);
        openCard = { close: function () { veil.remove(); openCard = null; if (view) { view.area.inert = false; view.screen.focus({ preventScroll: true }); } tune(); } };
        return { body: body, show: function () { view.screen.append(veil); title.focus({ preventScroll: true }); } };
    }
    // [[text, what to do, main]]: the card closes first
    function actions(list) {
        return el('div', { class: 'ag-actions' }, list.map(function (item) { return el('button', { type: 'button', class: 'ag-button' + (item[2] ? ' is-main' : ''), text: item[0], onclick: function () { startAudio(); if (item[1] === close) { close(); return; } openCard.close(); item[1](); } }); }));
    }
    // The picture of the harvest: the family, the donkey, the jar and the tree who laughs
    function photo(shown, text) {
        const canvas = el('canvas', { role: 'img', 'aria-label': ui.picture_title }), name = 'zitoun-feries.ma.png', family = run.mode === 'family';
        view.game.photo(canvas, 1080, { place: run.place, who: store.who || 'boy', look: 0, players: family ? store.players.map(function (one, i) { return { who: one.who, look: i }; }) : null }, 170);
        const c = canvas.getContext('2d'), w = canvas.width, h = canvas.height;
        c.setTransform(1, 0, 0, 1, 0, 0);
        c.globalAlpha = 1;
        c.fillStyle = '#34481a';
        c.fillRect(0, h - 170, w, 170);
        c.fillStyle = '#d9a520';
        c.fillRect(0, h - 170, w, 8);
        c.textAlign = 'center';
        c.direction = lang === 'ar' ? 'rtl' : 'ltr';
        c.fillStyle = '#ffdf7a';
        c.font = '700 56px "El Messiri", Cairo, sans-serif';
        c.fillText(family ? store.players.map(nameOf).join(' + ') : ui.name, w / 2, h - 98, w - 80);
        c.fillStyle = '#fff';
        c.font = '600 40px Cairo, sans-serif';
        c.fillText(text, w / 2, h - 46, w - 80);
        c.fillStyle = '#cfdba6';
        c.font = '600 26px Cairo, sans-serif';
        c.direction = 'ltr';
        c.fillText('feries.ma', w / 2, h - 12);
        const file = function (then) { canvas.toBlob(function (blob) { if (blob) then(blob); }, 'image/png'); };
        let shot = null;
        // Ready before the tap: a phone shares a picture only at the moment of the tap
        file(function (blob) { shot = blob; });
        shown.body.append(el('div', { class: 'ag-photo oz-photo' }, [canvas]), el('div', { class: 'ag-actions oz-keep' }, [
            el('button', { type: 'button', class: 'ag-button', html: icon('download') + ' ', onclick: function () {
                file(function (blob) {
                    const link = el('a', { href: URL.createObjectURL(blob), download: name });
                    document.body.append(link);
                    link.click();
                    link.remove();
                    setTimeout(function () { URL.revokeObjectURL(link.href); }, 20000);
                });
                track('game_picture', { game: 'olive' });
            } }, [textOf('picture')]),
            el('button', { type: 'button', class: 'ag-button', html: icon('share') + ' ', onclick: function () {
                track('game_share', { game: 'olive' });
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
        history.pushState({ oliveGame: true }, '');
        playDemo();
        run = { mode: store.mode, turn: 0, step: 0, place: place, did: [] };
        buildScreen();
        track('game_start', { game: 'olive', mode: run.mode, players: run.mode === 'family' ? store.players.length : 1 });
        if (run.mode !== 'free') { start(place); return; }
        run.place = anywhere();
        begin();
        const shown = card(ui.modes.free);
        choose(shown, greet);
        shown.show();
    }
    // The back button of the phone closes the game, not the page
    function hide() {
        if (!view) return;
        clearTimeout(messageTimer);
        if (openCard) openCard.close();
        view.game.stop();
        view.screen.remove();
        view = run = null;
        page.classList.remove('ag-open');
        fullScreen(false);
        tune();
        if (jarOf(place) && missing(place) >= 0) place = missing(place);
        drawSetup('.ag-actions .is-main');
        playDemo();
    }
    function close() { if (history.state && history.state.oliveGame) history.back(); else hide(); }
    window.addEventListener('popstate', hide);
    window.addEventListener('resize', function () { if (view && view.game) view.game.resize(); if (show) show.resize(); });
    const KEYS = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', ' ': 'turn' };
    ['keydown', 'keyup'].forEach(function (type) {
        document.addEventListener(type, function (event) {
            if (!view) return;
            // In full screen, Escape leaves the full screen; once more closes the game
            if (type === 'keydown' && event.key === 'Escape' && !isFull() && Date.now() - leftFull > 600) { close(); return; }
            const name = KEYS[event.key], onButton = event.target && event.target.closest && event.target.closest('button');
            if (!name || openCard || (onButton && name === 'turn')) return;
            event.preventDefault();
            if (!event.repeat) { startAudio(); view.game.key(name, type === 'keydown'); }
        });
    });
    // The page goes to sleep with a finger on the screen: nothing stays pressed
    window.addEventListener('blur', function () { if (view) Object.keys(KEYS).forEach(function (key) { view.game.key(KEYS[key], false); }); });
    drawSetup();
}());
