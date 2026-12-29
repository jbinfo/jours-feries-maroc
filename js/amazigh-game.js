/* Family game of the Amazigh New Year: 1 to 6 players on one screen, all together against the goat.
   Everything runs in the browser. Texts: _data/amazigh_game.yml, drawings: js/amazigh-game-art.js */
(function () {
    'use strict';

    const root = document.getElementById('amazigh-game'), art = window.AmazighGameArt;
    if (!root || !art) return;
    const lang = document.documentElement.lang;
    // French: no line break before ? ! : or inside quotation marks
    const data = JSON.parse(document.getElementById('amazigh-game-data').textContent, function (name, value) { return typeof value === 'string' && lang === 'fr' ? value.replace(/ ([?!:»])/g, '\u00a0$1').replace(/« /g, '«\u00a0') : value; }), ui = data.ui;
    const KEY = 'amazigh-game', YEAR = root.dataset.year, LEVELS = ['small', 'kid', 'big'], ANIMALS = Object.keys(art.animals);
    // Steps of the goat to the dish: fewer steps, harder game
    const GOATS = { calm: 8, hungry: 6, greedy: 4 };
    // The 20 squares, clockwise from the top left corner. v0 to v6: the vegetables
    const BOARD = ['home', 'v0', 'family', 'v1', 'surprise', 'souk', 'v2', 'family', 'v3', 'tea', 'family', 'v4', 'surprise', 'v5', 'family', 'souk', 'v6', 'family', 'surprise', 'tea'];
    const GROUND = { home: '#f3c4a0', souk: '#c3dfe6', tea: '#d3e5b8', family: '#f8d77e', surprise: '#e3cdef', v: '#fff7e6' };
    const WEAVE = [['#f3b32f', '#fff7e6', '#8e2c20'], ['#c8452f', '#2f7f9e', '#fff7e6'], ['#f3b32f', '#c8452f', '#23395b'], ['#fff7e6', '#f3b32f', '#4f6b35'], ['#23395b', '#c8452f', '#f3b32f']];
    const calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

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
    const random = function (count) { return Math.floor(Math.random() * count); };
    const pick = function (list) { return list[random(list.length)]; };
    const wait = function (time) { return new Promise(function (done) { setTimeout(done, time); }); };
    function shuffle(list) {
        const result = list.slice();
        for (let i = result.length - 1; i > 0; i--) { const j = random(i + 1), kept = result[i]; result[i] = result[j]; result[j] = kept; }
        return result;
    }
    function track(name, values) { if (window.gtag) window.gtag('event', name, Object.assign({ game: 'amazigh' }, values)); }

    /* ---------- Full screen: at once on phones and tablets, with a button on computers ---------- */
    // The iPhone has no full screen for web pages: there the game fills the page and the button is not shown
    const page = document.documentElement, touch = window.matchMedia && window.matchMedia('(hover: none) and (pointer: coarse)').matches;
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

    /* ---------- What the browser keeps: players, game in progress, questions already seen ---------- */
    let store = {};
    try { store = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (error) { store = {}; }
    function save() { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (error) { return; } }
    const validPlayer = function (player) { return player && typeof player.name === 'string' && ANIMALS.indexOf(player.animal) >= 0 && LEVELS.indexOf(player.level) >= 0; };
    if (!Array.isArray(store.players) || !store.players.length || !store.players.every(validPlayer)) store.players = [{ name: '', animal: ANIMALS[0], level: 'kid' }];
    if (!GOATS[store.goat]) store.goat = 'hungry';
    if (!store.seen) store.seen = {};
    let game = store.game && Array.isArray(store.game.players) && store.game.players.every(validPlayer) && store.game.steps ? store.game : null;

    /* ---------- Sounds, made in the browser ---------- */
    let audio = null;
    function startAudio() {
        if (store.mute) return;
        const first = !audio;
        try {
            audio = audio || new (window.AudioContext || window.webkitAudioContext)();
            if (audio.state === 'suspended') audio.resume();
            if (first && window.AmazighGameMusic) music = window.AmazighGameMusic(audio);
        } catch (error) { audio = music = null; }
        tune();
    }
    // The music follows the game: one more musician for each vegetable, faster when the goat is near, a lullaby when it sleeps
    let music = null, loudness = 1;
    function tune(level) {
        if (level !== undefined) loudness = level;
        if (!music) return;
        const on = !!game && !store.mute && store.music !== false && document.documentElement.classList.contains('ag-open');
        music.set(on ? { on: true, band: game.dish.length, mood: game.feast ? 'calm' : game.asleep ? 'asleep' : game.steps - game.goat < 2 ? 'near' : 'calm', level: loudness } : { on: false });
    }
    document.addEventListener('visibilitychange', function () { if (audio) { if (document.hidden) audio.suspend(); else audio.resume(); } });
    function tone(frequency, after, length, type, volume, last) {
        if (!audio || store.mute) return;
        const start = audio.currentTime + after, source = audio.createOscillator(), gain = audio.createGain();
        source.type = type;
        source.frequency.setValueAtTime(frequency, start);
        if (last) source.frequency.exponentialRampToValueAtTime(last, start + length);
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(volume, start + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
        source.connect(gain).connect(audio.destination);
        source.start(start);
        source.stop(start + length + 0.02);
    }
    const play = {
        hop: function () { tone(520, 0, 0.08, 'triangle', 0.15, 700); },
        roll: function () { for (let i = 0; i < 6; i++) tone(180 + random(140), i * 0.1, 0.06, 'square', 0.05); },
        right: function () { [523, 659, 784, 1047].forEach(function (note, i) { tone(note, i * 0.1, 0.25, 'triangle', 0.2); }); },
        wrong: function () { tone(300, 0, 0.22, 'triangle', 0.18, 220); tone(220, 0.2, 0.35, 'triangle', 0.18, 150); },
        drum: function (n) { tone([190, 260, 340, 440][n], 0, 0.32, 'sine', 0.55, [70, 105, 150, 210][n]); tone([700, 900, 1200, 1500][n], 0, 0.05, 'triangle', 0.12); },
        catching: function () { tone(880, 0, 0.09, 'triangle', 0.18, 1320); },
        goat: function () { for (let i = 0; i < 7; i++) tone(430 - i * 8, i * 0.075, 0.085, 'sawtooth', 0.07, 390 - i * 8); },
        party: function () { [0, 0.25, 0.5, 0.625, 0.75, 1, 1.25, 1.5, 1.625, 1.75].forEach(function (at, i) { tone(i % 3 ? 240 : 170, at, 0.25, 'sine', 0.4, 75); }); [523, 587, 659, 784, 659, 784, 880, 1047].forEach(function (note, i) { tone(note, i * 0.25, 0.3, 'triangle', 0.16); }); }
    };
    // Reads a question aloud for children who cannot read yet, when the device has a voice for the language
    function voice() {
        if (!window.speechSynthesis) return null;
        const voices = window.speechSynthesis.getVoices().filter(function (item) { return item.lang.slice(0, 2).toLowerCase() === lang; });
        return voices.find(function (item) { return item.localService; }) || voices[0] || null;
    }
    if (window.speechSynthesis) window.speechSynthesis.getVoices();
    function read(text) {
        const chosen = voice();
        if (!chosen) return;
        const words = new SpeechSynthesisUtterance(text);
        words.voice = chosen;
        words.lang = chosen.lang;
        words.rate = 0.9;
        words.onstart = function () { tune(0.15); };
        words.onend = words.onerror = function () { tune(openCard ? 0.6 : 1); };
        window.speechSynthesis.cancel();
        window.speechSynthesis.speak(words);
    }

    /* ---------- Before the game: who plays ---------- */
    const nameOf = function (player, index) { return player.name.trim() || fill(ui.player, { COUNT: index + 1 }); };
    // Inside an Arabic sentence, a name in Latin letters keeps its own direction
    const inText = function (player, index) { return lang === 'ar' ? '\u2068' + nameOf(player, index) + '\u2069' : nameOf(player, index); };
    const face = function (animal) { return art.svg(art.animals[animal].draw); };
    const setup = el('div', { class: 'ag-setup' });
    root.append(setup);
    function choiceRow(name, label, options, chosen, change) {
        return el('div', { class: 'ag-segments', role: 'radiogroup', 'aria-label': label }, options.map(function (option) {
            return el('label', {}, [el('input', { type: 'radio', name: name, value: option[0], checked: option[0] === chosen, onchange: function () { change(option[0]); } }), el('span', { html: option[2] || '' }, [option[1]])]);
        }));
    }
    function drawSetup(focus) {
        const list = store.players;
        setup.replaceChildren(
            el('div', { class: 'ag-scene', html: scene() }),
            el('div', { class: 'ag-form' }, [
                el('h2', { class: 'ag-title', text: ui.who }),
                el('p', { text: ui.who_text }),
                el('ol', { class: 'ag-players' }, list.map(function (player, i) {
                    const label = nameOf(player, i);
                    return el('li', { style: '--c:' + art.animals[player.animal].color }, [
                        el('button', { type: 'button', class: 'ag-face', title: ui.animal, 'aria-label': ui.animal + ' (' + label + ')', html: face(player.animal), onclick: function () {
                            let next = ANIMALS.indexOf(player.animal);
                            do next = (next + 1) % ANIMALS.length; while (list.length < ANIMALS.length && list.some(function (other) { return other !== player && other.animal === ANIMALS[next]; }));
                            // All six animals are taken: exchange with the player who has it
                            list.forEach(function (other) { if (other !== player && other.animal === ANIMALS[next]) other.animal = player.animal; });
                            player.animal = ANIMALS[next];
                            save();
                            drawSetup('.ag-players li:nth-child(' + (i + 1) + ') .ag-face');
                        } }),
                        el('input', { type: 'text', class: 'ag-name', maxlength: 12, value: player.name, placeholder: fill(ui.player, { COUNT: i + 1 }), 'aria-label': ui.first_name + ' ' + (i + 1), autocomplete: 'off', oninput: function (event) { player.name = event.target.value; save(); } }),
                        choiceRow('ag-age-' + i, ui.age + ' (' + label + ')', LEVELS.map(function (level) { return [level, ui.ages[level]]; }), player.level, function (level) { player.level = level; save(); }),
                        list.length > 1 ? el('button', { type: 'button', class: 'ag-remove', 'aria-label': fill(ui.remove, { NAME: label }), text: '×', onclick: function () { list.splice(i, 1); save(); drawSetup('.ag-add'); } }) : null
                    ]);
                })),
                list.length < 6 ? el('button', { type: 'button', class: 'ag-add', text: '+ ' + ui.add, onclick: function () {
                    list.push({ name: '', animal: ANIMALS.find(function (animal) { return !list.some(function (player) { return player.animal === animal; }); }), level: 'kid' });
                    save();
                    drawSetup('.ag-players li:last-child .ag-name');
                } }) : null,
                el('p', { class: 'ag-small', text: ui.age_text }),
                el('h2', { class: 'ag-title', text: ui.goat }),
                choiceRow('ag-goat', ui.goat, Object.keys(GOATS).map(function (key) { return [key, ui.goats[key], art.svg({ calm: art.goatSleeping, hungry: art.goat, greedy: art.goatFace }[key])]; }), store.goat, function (key) { store.goat = key; save(); }),
                el('div', { class: 'ag-actions' }, [
                    game ? el('button', { type: 'button', class: 'ag-button is-main', text: ui.resume, onclick: function () { open(false); } }) : null,
                    el('button', { type: 'button', class: 'ag-button' + (game ? '' : ' is-main'), text: ui.start, onclick: function () { open(true); } })
                ]),
                el('p', { class: 'ag-small', text: ui.private })
            ])
        );
        if (focus) { const target = setup.querySelector(focus); if (target) target.focus(); }
    }
    // The picture at the top: mountains, kasbah, the dish and the goat
    function scene() {
        const at = function (inside, x, y, size) { return art.group(inside, 'translate(' + x + ' ' + y + ') scale(' + size / 100 + ')'); };
        const teeth = art.repeat(26, function (i) { return 'l12.5 -13l12.5 13'; });
        return '<svg viewBox="0 0 640 300" role="img" aria-label="' + ui.name + '">' +
            '<defs><linearGradient id="ag-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2c5f86"/><stop offset=".55" stop-color="#f0a45a"/><stop offset="1" stop-color="#fbd38a"/></linearGradient></defs>' +
            '<path d="M0 0h640v300H0z" fill="url(#ag-sky)"/><circle cx="470" cy="112" r="34" fill="#fff1c9"/>' +
            art.path('M0 190L90 80l60 66 78-106 92 116 70-74 96 100 60-52 94 86v90H0z', '#6d5a8c') + art.path('M90 80l24 26-14-3-10 10-12-11-12 6zM228 40l33 41-18-6-13 14-16-13-17 8zM390 82l24 25-13-4-9 9-12-9-10 5z', '#fff') +
            art.path('M0 214q160-46 330-14t310-10v110H0z', '#c98a4a') + art.path('M0 246q200-34 400-6t240-8v68H0z', '#a9632f') +
            at(art.places.home, 30, 108, 116) + at(art.argan, 500, 92, 136) + at(art.goat, 420, 158, 112) + at(art.dish([0, 1, 2, 3, 4, 5, 6]), 198, 112, 172) +
            '<path d="M0 278h640v22H0z" fill="#7c2418"/>' + art.path('M0 298' + teeth + 'z', '#f3b32f') + '</svg>';
    }

    /* ---------- The screen of the game ---------- */
    const place = function (i) { return i < 5 ? [i, 0] : i < 10 ? [5, i - 5] : i < 15 ? [15 - i, 5] : [0, 20 - i]; };
    const center = function (i) { const cell = place(i); return [(62 + cell[0] * 100) / 6.24, (62 + cell[1] * 100) / 6.24]; };
    // The path of the goat turns around the dish and comes closer
    function hoof(step, steps) {
        const turn = (-142 + 262 * step / steps) * Math.PI / 180, far = 158 - 44 * step / steps;
        return [312 + far * Math.cos(turn), 312 + far * Math.sin(turn), Math.sin(turn) > 0.35];
    }
    const kindOf = function (square) { return BOARD[square][0] === 'v' ? 'v' : BOARD[square]; };
    const labelOf = function (square) { return kindOf(square) === 'v' ? ui.vegetables[+BOARD[square][1]] : ui.squares[BOARD[square]]; };
    const pictureOf = function (square) { return kindOf(square) === 'v' ? art.vegetables[+BOARD[square][1]] : art.places[BOARD[square]]; };
    function boardPicture() {
        const nested = function (inside, x, y, size) { return '<svg x="' + x + '" y="' + y + '" width="' + size + '" height="' + size + '" viewBox="0 0 100 100">' + inside + '</svg>'; };
        let text = '<rect width="624" height="624" rx="26" fill="#7c2418"/><rect x="5" y="5" width="614" height="614" rx="22" fill="none" stroke="#f3b32f" stroke-width="3" stroke-dasharray="10 7"/>';
        BOARD.forEach(function (name, i) {
            const cell = place(i), x = 12 + cell[0] * 100, y = 12 + cell[1] * 100;
            text += '<rect x="' + (x + 3) + '" y="' + (y + 3) + '" width="94" height="94" rx="14" fill="' + GROUND[kindOf(i)] + '" stroke="#5a1f17" stroke-width="2"/>' + nested(pictureOf(i), x + 15, y + 15, 70);
        });
        text += '<rect x="115" y="115" width="394" height="394" rx="18" fill="#eec787"/><rect x="123" y="123" width="378" height="378" rx="12" fill="none" stroke="#c98a4a" stroke-width="3"/>';
        [[478, 146], [146, 478], [478, 478]].forEach(function (corner) { text += art.group(art.signs[0]('#c8452f', '#fff7e6'), 'translate(' + corner[0] + ' ' + corner[1] + ') scale(.42)'); });
        text += nested(art.argan, 122, 118, 92);
        for (let step = 0; step < game.steps; step++) { const at = hoof(step, game.steps); text += '<ellipse cx="' + at[0].toFixed(1) + '" cy="' + (at[1] + 26).toFixed(1) + '" rx="25" ry="11" fill="#fff7e6" stroke="#c98a4a" stroke-width="2.5"/>'; }
        return '<svg viewBox="0 0 624 624" aria-hidden="true" focusable="false">' + text + '</svg>';
    }
    let run = 0, view = null;
    function buildScreen() {
        // Two switches: the music alone, or all the sounds
        const toggle = function (label, icons, isOn, change) {
            const button = el('button', { type: 'button', class: 'ag-icon', 'aria-label': label, title: label, onclick: function () { change(); save(); startAudio(); tune(); paintSwitches(); } }, [el('i')]);
            return { node: button, paint: function () { button.setAttribute('aria-pressed', isOn() ? 'true' : 'false'); button.firstChild.className = 'bi ' + icons[isOn() ? 0 : 1]; button.classList.toggle('is-off', !isOn()); } };
        };
        const switches = [
            toggle(ui.music, ['bi-music-note-beamed', 'bi-music-note-beamed'], function () { return !store.mute && store.music !== false; }, function () { if (store.mute) { store.mute = false; store.music = true; } else store.music = store.music === false; }),
            toggle(ui.sound, ['bi-volume-up', 'bi-volume-mute'], function () { return !store.mute; }, function () { store.mute = !store.mute; })
        ];
        const full = canFull ? el('button', { type: 'button', class: 'ag-icon ag-full', onclick: function () { fullScreen(!isFull()); } }, [el('i')]) : null;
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
        view = {
            paintSwitches: paintSwitches, slots: el('div', { class: 'ag-slots', role: 'img' }), dish: el('div', { class: 'ag-dish' }), goat: el('div', { class: 'ag-goat' }), bubble: el('div', { class: 'ag-bubble', hidden: true }),
            tokens: game.players.map(function (player) { return el('div', { class: 'ag-token', style: '--c:' + art.animals[player.animal].color, html: face(player.animal) }); }),
            die: el('button', { type: 'button', class: 'ag-die' }), who: el('div', { class: 'ag-who' }), message: el('p', { class: 'ag-message', role: 'status' }), choice: el('div', { class: 'ag-choice' }), line: el('div', { class: 'ag-line', 'aria-hidden': 'true' })
        };
        view.board = el('div', { class: 'ag-board', html: boardPicture() }, [view.dish].concat(view.tokens, [view.goat, view.bubble]));
        view.area = el('div', { class: 'ag-area' }, [
            el('header', { class: 'ag-top' }, [view.slots, switches[0].node, switches[1].node, full, el('button', { type: 'button', class: 'ag-icon', 'aria-label': ui.close, title: ui.close, html: '<i class="bi bi-x-lg"></i>', onclick: close })]),
            view.board,
            el('div', { class: 'ag-panel' }, [view.line, view.who, view.message, el('div', { class: 'ag-throw' }, [view.die, view.choice])])
        ]);
        view.screen = el('div', { class: 'ag-play', role: 'dialog', 'aria-modal': 'true', 'aria-label': ui.name }, [view.area]);
        document.body.append(view.screen);
    }
    function dieFace(value) {
        const spots = [[], [[50, 50]], [[30, 30], [70, 70]], [[27, 27], [50, 50], [73, 73]], [[30, 30], [70, 30], [30, 70], [70, 70]], [[28, 28], [72, 28], [50, 50], [28, 72], [72, 72]]];
        return art.svg('<rect x="4" y="4" width="92" height="92" rx="20" fill="#fffaf0" stroke="#7c2418" stroke-width="5"/>' + (value === 6 ? art.group(art.goatFace, 'translate(14 14) scale(.72)') : spots[value].map(function (spot) { return art.path('M' + spot[0] + ' ' + (spot[1] - 13) + 'l12 13-12 13-12-13z', '#c8452f'); }).join('')));
    }
    const player = function () { return game.players[game.turn]; };
    function render() {
        view.slots.innerHTML = art.vegetables.map(function (vegetable, i) { return '<span' + (game.dish.indexOf(i) < 0 ? '' : ' class="is-won"') + '>' + art.svg(vegetable) + '</span>'; }).join('');
        view.slots.setAttribute('aria-label', game.dish.length + ' / 7');
        view.dish.innerHTML = art.svg(art.dish(game.dish));
        view.tokens.forEach(function (token, i) {
            const here = game.spots.map(function (spot, n) { return n; }).filter(function (n) { return game.spots[n] === game.spots[i]; }), rank = here.indexOf(i), at = center(game.spots[i]);
            const shift = here.length === 1 ? [0, 0] : [Math.cos(rank * 2 * Math.PI / here.length - 2.3) * 4, Math.sin(rank * 2 * Math.PI / here.length - 2.3) * 4];
            token.style.left = at[0] + shift[0] + '%';
            token.style.top = at[1] + shift[1] + '%';
            token.classList.toggle('is-turn', i === game.turn);
            token.classList.toggle('is-small', here.length > 1);
        });
        renderGoat();
        tune();
        view.line.replaceChildren.apply(view.line, game.players.length < 2 ? [] : game.players.map(function (item, i) { return el('span', { class: i === game.turn ? 'is-turn' : '', style: '--c:' + art.animals[item.animal].color, html: face(item.animal) }); }));
        view.who.replaceChildren(el('span', { class: 'ag-face', style: '--c:' + art.animals[player().animal].color, html: face(player().animal) }), el('strong', { text: fill(ui.turn, { NAME: inText(player(), game.turn) }) }));
    }
    function renderGoat() {
        const at = hoof(game.goat, game.steps);
        view.goat.innerHTML = art.svg(game.asleep ? art.goatSleeping : art.goat);
        view.goat.style.left = at[0] / 6.24 + '%';
        view.goat.style.top = at[1] / 6.24 + '%';
        view.goat.classList.toggle('is-back', at[2]);
        view.bubble.style.left = Math.min(66, Math.max(34, at[0] / 6.24)) + '%';
        view.bubble.style.top = (at[1] - 46) / 6.24 + '%';
    }
    const say = function (text) { view.message.textContent = text; };
    async function goatSays(text) {
        view.bubble.textContent = text;
        view.bubble.hidden = false;
        play.goat();
        await wait(1500);
        view.bubble.hidden = true;
    }

    /* ---------- Cards: a window over the board ---------- */
    let openCard = null;
    function card(options) {
        const title = el('h2', { class: 'ag-title', tabindex: '-1', text: options.title }), body = el('div', { class: 'ag-body' }), canRead = options.read && voice();
        const box = el('section', { class: 'ag-card ' + (options.style || ''), 'aria-label': options.title }, [
            el('div', { class: 'ag-head' }, [options.icon ? el('span', { class: 'ag-picture', html: options.icon }) : null, title, canRead ? el('button', { type: 'button', class: 'ag-icon is-dark', 'aria-label': ui.listen, title: ui.listen, html: '<i class="bi bi-volume-up"></i>', onclick: function () { read(options.read); } }) : null]), body
        ]);
        const veil = el('div', { class: 'ag-veil' }, [box]);
        view.area.inert = true;
        tune(0.6);
        view.screen.append(veil);
        title.focus({ preventScroll: true });
        openCard = { body: body, box: box, title: title, close: function () {
            if (window.speechSynthesis) window.speechSynthesis.cancel();
            veil.remove();
            view.area.inert = false;
            openCard = null;
            tune(1);
        } };
        return openCard;
    }
    // Waits for a tap on one of the buttons: [[text, value, main]]
    function buttons(shown, list) {
        return new Promise(function (done) {
            const row = el('div', { class: 'ag-actions' }, list.map(function (item) { return el('button', { type: 'button', class: 'ag-button' + (item[2] === false ? '' : ' is-main'), text: item[0], onclick: function () { startAudio(); row.remove(); done(item[1]); } }); }));
            shown.body.append(row);
            row.firstChild.focus({ preventScroll: true });
            row.scrollIntoView({ block: 'nearest' });
        });
    }
    async function result(shown, right, note, prize) {
        (right ? play.right : play.wrong)();
        shown.body.append(el('div', { class: 'ag-result ' + (right ? 'is-right' : 'is-wrong'), role: 'status' }, [
            el('strong', { text: right ? ui.right : ui.wrong }), note ? el('p', { text: note }) : null,
            el('p', { class: 'ag-after' }, [el('span', { html: art.svg(right && prize >= 0 ? art.vegetables[prize] : art.goat) }), right && prize >= 0 ? fill(ui.won, { VEG: ui.vegetables[prize] }) : right ? ui.goat_back : game.asleep ? ui.goat_asleep : ui.goat_step])
        ]));
        await buttons(shown, [[ui.next, true]]);
        shown.close();
        return right;
    }
    const prizeLine = function (prize) { return el('p', { class: 'ag-prize' }, prize >= 0 ? [el('span', { html: art.svg(art.vegetables[prize]) }), fill(ui.to_win, { VEG: ui.vegetables[prize] })] : [el('span', { html: art.svg(art.goat) }), ui.to_chase]); };

    /* ---------- The challenges. Each one ends with true or false ---------- */
    // options: [{ text or html, right, label }]
    async function answer(shown, options, tries, note, prize) {
        const right = await new Promise(function (done) {
            const list = el('div', { class: 'ag-answers' + (options[0].html ? ' has-pictures' : '') }, options.map(function (option) {
                const button = el('button', { type: 'button', 'aria-label': option.label, html: option.html || '', onclick: function () {
                    startAudio();
                    if (option.right || --tries < 1) {
                        list.querySelectorAll('button').forEach(function (other, i) { other.disabled = true; if (options[i].right) other.classList.add('is-right'); });
                        if (!option.right) button.classList.add('is-wrong');
                        const old = shown.body.querySelector('.ag-retry');
                        if (old) old.remove();
                        done(!!option.right);
                    } else {
                        button.disabled = true;
                        button.classList.add('is-wrong');
                        play.wrong();
                        shown.body.append(el('p', { class: 'ag-retry', role: 'status', text: ui.retry }));
                    }
                } });
                if (option.text) button.append(option.text);
                return button;
            }));
            shown.body.append(list);
        });
        return result(shown, right, note, prize);
    }
    function start(title, icon, prize, text, spoken) {
        const shown = card({ title: title, icon: art.svg(icon), read: spoken || text });
        shown.body.append(prizeLine(prize));
        if (text) shown.body.append(el('p', { class: 'ag-text', text: text }));
        return shown;
    }
    function nextQuestion(level) {
        const all = data.quiz[level];
        let seen = store.seen[level] || [];
        if (seen.length >= all.length) seen = seen.slice(-3);
        const free = all.map(function (item, i) { return i; }).filter(function (i) { return seen.indexOf(i) < 0; }), chosen = pick(free);
        store.seen[level] = seen.concat(chosen);
        save();
        return all[chosen];
    }
    const challenges = {
        quiz: function (level, prize) {
            const question = nextQuestion(level), options = shuffle([1, 2, 3]).map(function (i) { return { text: question[i], right: i === 1 }; });
            const shown = start(ui.question, art.places.surprise, prize, question[0], question[0] + ' ' + options.map(function (option) { return option.text; }).join(', '));
            return answer(shown, options, level === 'small' ? 2 : 1, question[4], prize);
        },
        // For the little ones: count the vegetables, or find the right one
        count: function (level, prize) {
            const total = 2 + random(4), kind = random(7), shown = start(ui.question, art.vegetables[kind], prize, ui.count), first = Math.max(1, total - random(3));
            shown.body.append(el('div', { class: 'ag-counting', html: art.repeat(total, function () { return art.svg(art.vegetables[kind]); }) }));
            return answer(shown, [first, first + 1, first + 2].map(function (n) { return { text: String(n), right: n === total }; }), 2, '', prize);
        },
        find: function (level, prize) {
            const three = shuffle([0, 1, 2, 3, 4, 5, 6]).slice(0, 3), wanted = pick(three), shown = start(ui.question, art.places.souk, prize, fill(ui.find, { VEG: ui.vegetables[wanted] }));
            return answer(shown, three.map(function (i) { return { html: art.svg(art.vegetables[i]), label: ui.vegetables[i], right: i === wanted }; }), 2, '', prize);
        },
        rug: async function (level, prize) {
            const size = level === 'small' ? 2 : 3, count = level === 'small' ? 3 : 4, cell = function () { return [random(art.signs.length)].concat(pick(WEAVE)); };
            const model = Array.from({ length: size }, function () { return Array.from({ length: size }, cell); }), all = [model];
            while (all.length < count) {
                const copy = JSON.parse(JSON.stringify(level === 'small' || all.length === 1 ? model : pick(all)));
                // Little ones: two signs change. Others: one square changes, and copies of copies look alike
                for (let i = 0; i < (level === 'small' ? 2 : 1); i++) { const y = random(size), x = random(size); if (level !== 'small' && random(2)) copy[y][x] = [copy[y][x][0]].concat(pick(WEAVE)); else copy[y][x][0] = random(art.signs.length); }
                if (!all.some(function (rug) { return JSON.stringify(rug) === JSON.stringify(copy); })) all.push(copy);
            }
            const shown = start(ui.rug, art.group(art.signs[0]('#c8452f', '#f3b32f'), 'translate(50 50)'), prize, level === 'big' ? ui.rug_look : ui.rug_text), text = shown.body.querySelector('.ag-text');
            const picture = el('div', { class: 'ag-rug', html: art.rug(model) });
            shown.body.append(picture);
            if (level === 'big') {
                const bar = el('div', { class: 'ag-time' }, [el('span', { style: 'animation-duration:5s' })]);
                shown.body.append(bar);
                await wait(5000);
                bar.remove();
                picture.remove();
                text.textContent = ui.rug_text;
            }
            return answer(shown, shuffle(all).map(function (rug, i) { return { html: art.rug(rug), label: ui.rug + ' ' + (i + 1), right: rug === model }; }), level === 'small' ? 2 : 1, '', prize);
        },
        letters: function (level, prize) {
            const names = Object.keys(art.letters), show = function (name) { return art.svg(art.letter(name, '#3b2418')); };
            const spelling = { azul: 'ⴰⵣⵓⵍ', aman: 'ⴰⵎⴰⵏ', tafukt: 'ⵜⴰⴼⵓⴽⵜ', ayyur: 'ⴰⵢⵢⵓⵔ', adrar: 'ⴰⴷⵔⴰⵔ', akal: 'ⴰⴽⴰⵍ', itri: 'ⵉⵜⵔⵉ', aghrum: 'ⴰⵖⵔⵓⵎ', ayyis: 'ⴰⵢⵢⵉⵙ' };
            const written = function (word) { return '<span class="ag-word" dir="ltr">' + Array.from(spelling[word]).map(show).join('') + '</span>'; };
            if (level === 'small') {
                // Round letters look alike: only one of them at a time
                const round = pick(['ⴰ', 'ⵔ', 'ⵙ']), three = shuffle(shuffle(names.filter(function (name) { return 'ⴰⵔⵙⵢ'.indexOf(name) < 0; })).slice(0, 2).concat(round)), wanted = pick(three), same = start(ui.letters, art.letter('ⵣ', '#c8452f'), prize, ui.letters_same);
                same.body.append(el('div', { class: 'ag-letter', html: show(wanted) }));
                return answer(same, three.map(function (name) { return { html: show(name), label: name, right: name === wanted }; }), 2, '', prize);
            }
            const words = shuffle(Object.keys(spelling)).slice(0, level === 'kid' ? 3 : 4), wanted = words[0], note = data.words[wanted] + ' = ' + data.meanings[wanted];
            const key = Array.from(new Set((level === 'kid' ? words.slice(0, 1) : words).map(function (word) { return spelling[word]; }).join(''))).sort();
            const shown = start(ui.letters, art.letter('ⵣ', '#c8452f'), prize, level === 'kid' ? ui.letters_read : fill(ui.letters_write, { WORD: data.words[wanted] }));
            if (level === 'kid') shown.body.append(el('div', { class: 'ag-letter is-word', html: written(wanted) }));
            shown.body.append(el('div', { class: 'ag-key', dir: 'ltr', html: key.map(function (name) { return '<span>' + show(name) + '<b>' + data.letters[name] + '</b></span>'; }).join('') }));
            return answer(shown, shuffle(words).map(function (word) { return level === 'kid' ? { text: data.words[word], right: word === wanted } : { html: written(word), label: word, right: word === wanted }; }), 1, note, prize);
        },
        drum: async function (level, prize) {
            const colors = ['#c8452f', '#f3b32f', '#2f7f9e', '#5d8a35'].slice(0, level === 'small' ? 3 : 4), length = { small: 3, kid: 4, big: 6 }[level], notes = [];
            while (notes.length < length) { const note = random(colors.length); if (notes.length < 2 || notes[notes.length - 1] !== note || notes[notes.length - 2] !== note) notes.push(note); }
            const shown = start(ui.drum, art.drum('#c8452f'), prize, ui.drum_text), text = shown.body.querySelector('.ag-text');
            let hit = null, tries = level === 'big' ? 1 : 2;
            const pads = colors.map(function (color, i) { return el('button', { type: 'button', disabled: true, 'aria-label': ui.drum + ' ' + (i + 1), html: art.svg(art.drum(color)), onclick: function () { startAudio(); beat(i); if (hit) hit(i); } }); });
            const dots = el('div', { class: 'ag-dots', 'aria-hidden': 'true' }, notes.map(function () { return el('span'); }));
            const beat = function (i) { play.drum(i); pads[i].classList.add('is-hit'); setTimeout(function () { pads[i].classList.remove('is-hit'); }, 260); };
            shown.body.append(el('div', { class: 'ag-pads', dir: 'ltr' }, pads), dots);
            await buttons(shown, [[ui.ready, true]]);
            // Silence, to hear the drum
            tune(0);
            while (true) {
                text.textContent = ui.drum_text;
                Array.from(dots.children).forEach(function (dot) { dot.className = ''; });
                await wait(600);
                for (let i = 0; i < notes.length; i++) { beat(notes[i]); await wait(level === 'big' ? 480 : 620); }
                text.textContent = ui.drum_go;
                pads.forEach(function (pad) { pad.disabled = false; });
                const good = await new Promise(function (done) {
                    let at = 0;
                    hit = function (i) {
                        if (i !== notes[at]) return done(false);
                        dots.children[at++].className = 'is-on';
                        if (at === notes.length) done(true);
                    };
                });
                hit = null;
                pads.forEach(function (pad) { pad.disabled = true; });
                await wait(350);
                if (good || --tries < 1) { tune(0.6); return result(shown, good, '', prize); }
                play.wrong();
                text.textContent = ui.retry;
                await wait(1300);
            }
        },
        dates: async function (level, prize) {
            const rule = { small: [5, 16, 900, 4600], kid: [10, 16, 560, 3300], big: [15, 15, 420, 2400] }[level], shown = start(ui.dates, art.date, prize, fill(ui.dates_text, { COUNT: rule[0] }));
            const field = el('div', { class: 'ag-field' + (calm ? ' is-calm' : ''), html: '<span class="ag-palm">' + art.repeat(9, function (i) { return '<i style="transform:rotate(' + (i * 22 - 88) + 'deg)"></i>'; }) + '</span>' }), score = el('p', { class: 'ag-score', text: '0 / ' + rule[0] }), bar = el('div', { class: 'ag-time' });
            shown.body.append(score, field);
            await buttons(shown, [[ui.ready, true]]);
            bar.append(el('span', { style: 'animation-duration:' + rule[1] + 's' }));
            field.before(bar);
            let caught = 0;
            const good = await new Promise(function (done) {
                let over = false, dropping = null;
                const finish = function (value) { if (over) return; over = true; clearInterval(dropping); clearTimeout(end); done(value); };
                const end = setTimeout(function () { finish(false); }, rule[1] * 1000);
                const drop = function () {
                    if (!field.isConnected) return finish(false);
                    const fruit = el('button', { type: 'button', class: 'ag-date', 'aria-label': ui.dates, style: 'left:' + (4 + random(80)) + '%;top:' + (calm ? 10 + random(65) + '%' : '-60px') + ';animation-duration:' + rule[3] + 'ms', html: art.svg(art.date) });
                    const take = function (event) {
                        event.preventDefault();
                        if (over || fruit.disabled) return;
                        fruit.disabled = true;
                        fruit.classList.add('is-caught');
                        play.catching();
                        score.textContent = ++caught + ' / ' + rule[0];
                        setTimeout(function () { fruit.remove(); }, 220);
                        if (caught >= rule[0]) finish(true);
                    };
                    fruit.addEventListener('pointerdown', take);
                    fruit.addEventListener('click', take);
                    field.append(fruit);
                    setTimeout(function () { if (!fruit.disabled) fruit.remove(); }, rule[3]);
                };
                drop();
                dropping = setInterval(drop, rule[2]);
            });
            field.replaceChildren();
            field.classList.add('is-over');
            bar.remove();
            return result(shown, good, '', prize);
        }
    };
    // Every player meets all the kinds before one comes back
    function challenge(prize) {
        const who = player(), mine = game.kinds[game.turn];
        if (!mine.length) {
            const kinds = shuffle(who.level === 'small' ? ['quiz', 'count', 'find', 'rug', 'letters', 'drum', 'dates'] : ['quiz', 'rug', 'quiz', 'letters', 'drum', 'quiz', 'dates']);
            game.kinds[game.turn] = kinds;
        }
        return challenges[game.kinds[game.turn].shift()](who.level, prize);
    }

    /* ---------- The game ---------- */
    const missing = function () { return [0, 1, 2, 3, 4, 5, 6].filter(function (i) { return game.dish.indexOf(i) < 0; }); };
    async function add(vegetable) {
        game.dish.push(vegetable);
        render();
        view.dish.classList.add('is-new');
        say(fill(ui.won, { VEG: ui.vegetables[vegetable] }));
        await wait(900);
        view.dish.classList.remove('is-new');
        if (music && music.state.on && game.dish.length < 8) {
            view.dish.classList.add('has-notes');
            say(fill(ui.musician, { NAME: ui.musicians[game.dish.length - 1] }));
            await wait(1500);
            view.dish.classList.remove('has-notes');
        }
    }
    async function moveGoat(steps) {
        if (steps > 0 && game.asleep) {
            game.asleep = false;
            say(ui.goat_asleep);
            await wait(1300);
            renderGoat();
            return;
        }
        const before = game.goat;
        game.goat = Math.min(game.steps, Math.max(0, game.goat + steps));
        renderGoat();
        say(steps > 0 ? (game.steps - game.goat === 1 ? ui.goat_near : ui.goat_step) : ui.goat_back);
        if (before !== game.goat || steps > 0) await goatSays(pick(steps > 0 ? ui.goat_says : ui.goat_back_says));
    }
    async function gift(vegetable) { play.right(); await add(vegetable); }
    async function test(prize) {
        const right = await challenge(prize);
        if (right && prize >= 0) await add(prize);
        else await moveGoat(right ? -1 : 1);
    }
    // What happens on each square. true: the same player throws again
    const visits = {
        v: async function (square) { const vegetable = +BOARD[square][1]; await test(game.dish.indexOf(vegetable) < 0 ? vegetable : -1); },
        souk: async function () {
            const shown = card({ title: ui.squares.souk, icon: art.svg(art.places.souk), read: ui.souk });
            shown.body.append(el('p', { class: 'ag-text', text: ui.souk }));
            const wanted = await new Promise(function (done) {
                shown.body.append(el('div', { class: 'ag-answers has-pictures' }, missing().map(function (i) { return el('button', { type: 'button', html: art.svg(art.vegetables[i]), onclick: function () { done(i); } }, [el('small', { text: ui.vegetables[i] })]); })));
            });
            shown.close();
            await test(wanted);
        },
        home: async function () { const vegetable = pick(missing()); await tell('home', ui.home, art.svg(art.vegetables[vegetable])); await gift(vegetable); },
        tea: async function () { await tell('tea', ui.tea, art.svg(art.goatSleeping)); game.asleep = true; renderGoat(); return true; },
        family: async function () {
            const alone = game.players.length === 1;
            let free = data.family.map(function (item, i) { return i; }).filter(function (i) { return game.family.indexOf(i) < 0 && (!alone || data.family[i][1]); });
            if (!free.length) { game.family = []; free = data.family.map(function (item, i) { return i; }).filter(function (i) { return !alone || data.family[i][1]; }); }
            const chosen = pick(free);
            game.family.push(chosen);
            await tell('family', data.family[chosen][alone ? 1 : 0], '', ui.done, alone ? ui.family_one : ui.family);
            play.party();
            await moveGoat(-1);
        },
        surprise: async function () {
            const event = pick(Object.keys(data.surprise)), pictures = { argan: art.argan, smell: art.dish([0, 1, 2, 3, 4, 5, 6]), drums: art.drum('#c8452f') }, vegetable = pick(missing());
            await tell('surprise', data.surprise[event], art.svg(event === 'rain' ? art.vegetables[vegetable] : pictures[event] || art.places.surprise));
            if (event === 'rain') await gift(vegetable);
            else if (event === 'donkey') return true;
            else await moveGoat(event === 'smell' ? 1 : -1);
        }
    };
    async function tell(name, text, picture, button, small) {
        const shown = card({ title: ui.squares[name], icon: art.svg(art.places[name]), read: text });
        if (picture) shown.body.append(el('div', { class: 'ag-big', html: picture }));
        shown.body.append(el('p', { class: 'ag-text', text: text }));
        if (small) shown.body.append(el('p', { class: 'ag-small', text: small }));
        await buttons(shown, [[button || ui.next, true]]);
        shown.close();
    }
    async function throwDie() {
        view.die.disabled = false;
        view.die.className = 'ag-die is-waiting';
        view.die.innerHTML = dieFace(1 + random(5));
        view.die.setAttribute('aria-label', ui.throw);
        say(ui.throw);
        view.die.focus({ preventScroll: true });
        await new Promise(function (done) { view.die.onclick = done; });
        view.die.onclick = null;
        view.die.disabled = true;
        startAudio();
        play.roll();
        view.die.className = 'ag-die is-rolling';
        const value = 1 + random(6);
        for (let i = 0; i < 7; i++) { view.die.innerHTML = dieFace(1 + random(6)); await wait(95); }
        view.die.innerHTML = dieFace(value);
        view.die.className = 'ag-die';
        view.die.setAttribute('aria-label', value === 6 ? ui.goat : String(value));
        return value;
    }
    async function chooseSquare(count) {
        const from = game.spots[game.turn], ways = [(from + count) % 20, (from - count + 20) % 20];
        say(ui.choose);
        const way = await new Promise(function (done) {
            const targets = ways.map(function (square, i) {
                const at = center(square), choose = function () { done(i); };
                view.board.append(el('button', { type: 'button', class: 'ag-target', tabindex: '-1', 'aria-hidden': 'true', style: 'left:' + at[0] + '%;top:' + at[1] + '%', onclick: choose }));
                return el('button', { type: 'button', class: 'ag-way', html: art.svg(pictureOf(square)), onclick: choose }, [el('span', { text: labelOf(square) })]);
            });
            // Same order as on the board: the square on the left comes first
            const across = ways.map(function (square) { return center(square)[0]; });
            if (across[0] > across[1]) targets.reverse();
            view.choice.replaceChildren.apply(view.choice, targets);
            targets[0].focus({ preventScroll: true });
        });
        view.choice.replaceChildren();
        view.board.querySelectorAll('.ag-target').forEach(function (target) { target.remove(); });
        for (let i = 0; i < count; i++) {
            game.spots[game.turn] = (game.spots[game.turn] + (way ? 19 : 1)) % 20;
            render();
            play.hop();
            await wait(230);
        }
        return ways[way];
    }
    async function loop() {
        const mine = run;
        render();
        if (!store.known) {
            const shown = card({ title: ui.how, read: ui.rules.join(' ') }), pictures = [dieFace(5), art.svg(art.dish([0, 1, 2, 3, 4, 5, 6])), art.svg(art.goatFace)];
            shown.body.append(el('ol', { class: 'ag-rules' }, ui.rules.map(function (rule, i) { return el('li', {}, [el('span', { html: pictures[i] }), rule]); })));
            await buttons(shown, [[ui.ready, true]]);
            shown.close();
            store.known = true;
        }
        // A window closed in the middle of a turn leaves its promises unanswered: this check stops the timed ones
        const check = function () { if (mine !== run) throw new Error('left'); };
        try {
            while (true) {
                if (game.dish.length === 7) game.feast = game.feast || { stone: random(12), opened: [] };
                render();
                saveGame();
                if (game.feast) return await feast(mine);
                if (game.goat >= game.steps) return await lost(mine);
                const value = await throwDie();
                check();
                if (value === 6) {
                    say(ui.goat_die);
                    await wait(700);
                    check();
                    await moveGoat(1);
                    check();
                    continue;
                }
                await wait(250);
                const square = await chooseSquare(value);
                check();
                await wait(200);
                game.turns++;
                const again = await visits[kindOf(square)](square);
                check();
                if (!again) game.turn = (game.turn + 1) % game.players.length;
            }
        } catch (error) { if (error.message !== 'left') throw error; }
    }
    function saveGame() { store.game = game; save(); }
    function endGame(won) {
        track('game_end', { result: won ? 'won' : 'lost', turns: game.turns, players: game.players.length });
        store.game = null;
        save();
    }
    async function lost(mine) {
        endGame(false);
        play.wrong();
        const shown = card({ title: ui.lost, style: 'is-end' });
        shown.body.append(el('div', { class: 'ag-big', html: art.svg(art.goatFace) }), el('p', { class: 'ag-text', text: ui.lost_text }));
        await leave(shown, mine);
    }
    async function leave(shown, mine) {
        const choice = await buttons(shown, [[ui.again, 'again'], [ui.change, 'change', false]]);
        if (mine !== run) return;
        shown.close();
        if (choice === 'again') begin(game.players); else close();
    }

    /* ---------- The end: the date stone hidden in the tagoula, then the picture ---------- */
    async function feast(mine) {
        const shown = card({ title: game.feast.opened.length ? ui.squares.family : ui.feast, style: 'is-end', read: ui.feast_text }), text = el('p', { class: 'ag-text', role: 'status', text: ui.feast_text });
        tune(1);
        if (!game.feast.opened.length) {
            shown.body.append(el('div', { class: 'ag-big', html: art.svg(art.dish([0, 1, 2, 3, 4, 5, 6])) }), text);
            play.party();
            confetti(shown.box);
            await buttons(shown, [[ui.feast_go, true]]);
            shown.body.replaceChildren();
        }
        const spots = Array.from({ length: 12 }, function (none, i) { const outer = i < 8, turn = (outer ? i * 45 : (i - 8) * 90 + 45) * Math.PI / 180; return [50 + (outer ? 31 : 17) * Math.cos(turn), 50 + (outer ? 31 : 17) * Math.sin(turn)]; });
        const who = el('div', { class: 'ag-who' }), bowl = el('div', { class: 'ag-bowl', dir: 'ltr', html: art.svg(art.porridge()) });
        shown.title.textContent = ui.feast_go;
        shown.body.append(who, text, bowl);
        const holes = spots.map(function (spot, i) {
            const hole = el('button', { type: 'button', 'aria-label': String(i + 1), style: 'left:' + spot[0] + '%;top:' + spot[1] + '%', disabled: game.feast.opened.indexOf(i) >= 0, class: game.feast.opened.indexOf(i) >= 0 ? 'is-open' : '' });
            bowl.append(hole);
            return hole;
        });
        while (true) {
            who.replaceChildren(el('span', { class: 'ag-face', style: '--c:' + art.animals[player().animal].color, html: face(player().animal) }), el('strong', { text: fill(ui.spoon, { NAME: inText(player(), game.turn) }) }));
            text.textContent = game.feast.opened.length ? ui.empty : '';
            const chosen = await new Promise(function (done) { holes.forEach(function (hole, i) { hole.onclick = function () { done(i); }; }); });
            if (mine !== run) return;
            startAudio();
            holes[chosen].disabled = true;
            holes[chosen].className = 'is-open';
            game.feast.opened.push(chosen);
            if (chosen === game.feast.stone) {
                holes[chosen].innerHTML = art.svg(art.stone);
                holes[chosen].className = 'is-open is-stone';
                break;
            }
            play.hop();
            if (game.feast.opened.length === 11 || game.players.length > 1) game.turn = (game.turn + 1) % game.players.length;
            saveGame();
        }
        const lucky = game.turn;
        text.textContent = '';
        who.lastChild.textContent = fill(ui.found, { NAME: inText(player(), lucky) });
        play.party();
        confetti(shown.box);
        endGame(true);
        await wait(1700);
        if (mine !== run) return;
        shown.title.textContent = ui.wish.replace('YEAR', YEAR);
        const canvas = el('canvas', { width: 1080, height: 1080, role: 'img', 'aria-label': ui.picture_title });
        const name = 'yennayer-' + YEAR + '-feries.ma.png';
        shown.body.replaceChildren(who, el('div', { class: 'ag-photo' }, [canvas]), el('div', { class: 'ag-actions' }, [
            el('button', { type: 'button', class: 'ag-button is-main', html: '<i class="bi bi-download"></i> ', onclick: function () {
                canvas.toBlob(function (blob) {
                    const link = el('a', { href: URL.createObjectURL(blob), download: name });
                    document.body.append(link);
                    link.click();
                    link.remove();
                    setTimeout(function () { URL.revokeObjectURL(link.href); }, 20000);
                }, 'image/png');
                track('game_picture');
            } }, [ui.picture]),
            el('button', { type: 'button', class: 'ag-button is-main', html: '<i class="bi bi-share"></i> ', onclick: function () {
                track('game_share');
                const link = root.dataset.url;
                if (navigator.share) navigator.share({ title: ui.name, text: ui.share_text, url: link }).catch(function () { return null; });
                else window.open('https://wa.me/?text=' + encodeURIComponent(ui.share_text + ' ' + link), '_blank', 'noopener');
            } }, [ui.share])
        ]));
        paint(canvas, lucky);
        await leave(shown, mine);
    }
    function confetti(box) {
        if (calm) return;
        const colors = ['#c8452f', '#f3b32f', '#2f7f9e', '#5d8a35', '#8a5bb0'], rain = el('div', { class: 'ag-confetti', 'aria-hidden': 'true' });
        for (let i = 0; i < 44; i++) rain.append(el('i', { style: 'left:' + random(100) + '%;background:' + pick(colors) + ';animation-delay:' + random(1200) + 'ms;animation-duration:' + (2000 + random(1600)) + 'ms' }));
        view.screen.append(rain);
        setTimeout(function () { rain.remove(); }, 5200);
    }
    const load = function (inside, size) {
        return new Promise(function (done) {
            const image = new Image();
            image.onload = function () { done(image); };
            image.onerror = function () { done(null); };
            image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="' + size + '" height="' + size + '" viewBox="0 0 100 100">' + inside + '</svg>');
        });
    };
    // The picture to keep or to send: the dish, the players and the lucky one
    async function paint(canvas, lucky) {
        const ctx = canvas.getContext('2d'), players = game.players, names = players.map(nameOf), title = '"El Messiri", serif', plain = 'Cairo, sans-serif', all = names.join(' ') + ui.picture_title + ui.wish + ui.lucky + ui.picture_by + '0123456789';
        if (document.fonts && document.fonts.load) await Promise.all([document.fonts.load('700 60px "El Messiri"', all), document.fonts.load('700 30px Cairo', all)]).catch(function () { return null; });
        const text = function (words, x, y, size, color, font, width) {
            do ctx.font = '700 ' + size + 'px ' + font; while (ctx.measureText(words).width > width && --size > 12);
            ctx.fillStyle = color;
            ctx.fillText(words, x, y);
        };
        ctx.textAlign = 'center';
        ctx.direction = lang === 'ar' ? 'rtl' : 'ltr';
        ctx.fillStyle = '#7c2418';
        ctx.fillRect(0, 0, 1080, 1080);
        for (let i = 0; i < 18; i++) [[30 + i * 60, 26], [30 + i * 60, 1054], [26, 30 + i * 60], [1054, 30 + i * 60]].forEach(function (at) {
            ctx.fillStyle = i % 2 ? '#f3b32f' : '#fff7e6';
            ctx.beginPath(); ctx.moveTo(at[0], at[1] - 17); ctx.lineTo(at[0] + 17, at[1]); ctx.lineTo(at[0], at[1] + 17); ctx.lineTo(at[0] - 17, at[1]); ctx.fill();
        });
        ctx.fillStyle = '#fff7e6';
        ctx.fillRect(56, 56, 968, 968);
        text(ui.picture_title, 540, 146, 68, '#7c2418', title, 880);
        text(ui.wish.replace('YEAR', YEAR), 540, 208, 38, '#2f7f9e', plain, 880);
        const images = await Promise.all([load(art.dish([0, 1, 2, 3, 4, 5, 6]), 400), load(art.crown, 90)].concat(players.map(function (item) { return load(art.animals[item.animal].draw, 110); })));
        if (images[0]) ctx.drawImage(images[0], 340, 236, 400, 400);
        text(ui.picture_by, 540, 672, 32, '#7a5c48', plain, 880);
        const wide = Math.min(210, 920 / players.length), left = 540 - wide * (players.length - 1) / 2;
        players.forEach(function (item, i) {
            const x = lang === 'ar' ? 1080 - left - i * wide : left + i * wide;
            ctx.fillStyle = art.animals[item.animal].color;
            ctx.beginPath(); ctx.arc(x, 790, 60, 0, 7); ctx.fill();
            ctx.fillStyle = '#fffaf0';
            ctx.beginPath(); ctx.arc(x, 790, 53, 0, 7); ctx.fill();
            if (images[i + 2]) ctx.drawImage(images[i + 2], x - 40, 750, 80, 80);
            if (i === lucky && images[1]) ctx.drawImage(images[1], x - 32, 690, 64, 64);
            text(names[i], x, 886, 32, '#3b2418', plain, wide - 14);
        });
        ctx.fillStyle = '#f3b32f';
        ctx.fillRect(110, 906, 860, 66);
        text(fill(ui.lucky, { YEAR: YEAR }) + (lang === 'fr' ? '\u00a0: ' : ': ') + inText(players[lucky], lucky), 540, 952, 38, '#5a1f17', plain, 820);
        text('www.feries.ma', 540, 1009, 28, '#7a5c48', plain, 400);
    }

    /* ---------- Open and close ---------- */
    function begin(players) {
        game = { players: players.map(function (item) { return { name: item.name, animal: item.animal, level: item.level }; }), spots: players.map(function () { return 0; }), kinds: players.map(function () { return []; }), steps: GOATS[store.goat], goat: 0, asleep: false, dish: [], family: [], turn: 0, turns: 0, feast: null };
        track('game_start', { players: players.length, goat: store.goat });
        show();
    }
    function show() {
        run++;
        if (view) view.screen.remove();
        openCard = null;
        loudness = 1;
        buildScreen();
        document.documentElement.classList.add('ag-open');
        loop();
    }
    function open(fresh) {
        startAudio();
        if (touch) fullScreen(true);
        history.pushState({ amazighGame: true }, '');
        if (fresh) begin(store.players); else show();
    }
    // The back button of the phone closes the game, not the page
    function hide() {
        if (!document.documentElement.classList.contains('ag-open')) return;
        run++;
        if (window.speechSynthesis) window.speechSynthesis.cancel();
        view.screen.remove();
        document.documentElement.classList.remove('ag-open');
        fullScreen(false);
        tune(1);
        game = store.game || null;
        drawSetup('.ag-actions .is-main');
    }
    function close() { if (history.state && history.state.amazighGame) history.back(); else hide(); }
    window.addEventListener('popstate', hide);
    // In full screen, Escape leaves the full screen; once more closes the game
    document.addEventListener('keydown', function (event) { if (event.key === 'Escape' && page.classList.contains('ag-open') && !isFull() && Date.now() - leftFull > 600) close(); });
    drawSetup();
})();
