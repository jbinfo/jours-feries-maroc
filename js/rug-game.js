/* Puzzle of the Moroccan rugs: a trip through 20 rugs, a family challenge, or a rug of one's own to send as a puzzle.
   Everything runs in the browser. Texts: _data/rug_game.yml, rugs: js/rug-game-rugs.js, rules: js/rug-game-puzzle.js, flying rug: js/rug-game-flight.js, sounds: js/rug-game-sound.js, music: js/rug-game-music.js */
(function () {
    'use strict';

    const root = document.getElementById('rug-game'), rugs = window.RugGameRugs, puzzle = window.RugPuzzle;
    if (!root || !rugs || !puzzle) return;
    const lang = document.documentElement.lang;
    // French: no line break before ? ! :
    const data = JSON.parse(document.getElementById('rug-game-data').textContent, function (name, value) { return typeof value === 'string' && lang === 'fr' ? value.replace(/ ([?!:])/g, '\u00a0$1') : value; }), ui = data.ui;
    const KEY = 'rug-game', MODES = ['trip', 'family', 'own'], LEVELS = ['small', 'kid', 'big'], LAST = 'maroc';
    // The trip: the rug, how it is mended, the town it flies over (js/ramadan-game-places.js), a surprise
    const TRIP = [
        ['beni-ouarain', 'slide', 'ifrane'], ['chefchaouen', 'bands', 'chefchaouen'], ['rabat', 'swap', 'rabat'], ['souss', 'turn', 'tiznit'], ['fes', 'weave', 'fes'],
        ['tetouan', 'holes', 'tetouan', 'cat'], ['tata', 'swap', 'tinghir', 'sand'], ['azilal', 'differences', 'ouzoud'], ['oujda', 'turn', 'oujda'], ['azemmour', 'weave', 'el-jadida'],
        ['sahara', 'slide', 'laayoune', 'sand'], ['zemmour', 'bands', 'meknes'], ['boujad', 'holes', 'ouzoud'], ['chichaoua', 'differences', 'essaouira'], ['taznakht', 'swap', 'ouarzazate', 'cat'],
        ['boucherouite', 'weave', 'casablanca'], ['glaoua', 'bands', 'ait-ben-haddou'], ['rif', 'turn', 'al-hoceima'], ['siroua', 'slide', 'taroudant'], ['beni-mguild', 'holes', 'imlil', 'cat'],
        [LAST, 'swap', 'marrakech']
    ].map(function (item) { return { id: item[0], kind: item[1], place: item[2], twist: item[3] }; });
    // Colours that everyone has in "My rug"; the others are won with each finished rug
    const OPEN = ['chefchaouen', 'taznakht', 'tetouan', 'beni-ouarain'];
    // Seconds for one piece, to give points in the family game
    const PACE = { swap: 5, turn: 2.4, bands: 5, slide: 6, holes: 6, weave: 0.9, differences: 9 };
    const COATS = ['#2f7f9e', '#c8452f', '#4f6b35', '#c98a1e', '#7a4f9a'];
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
    const seed = function () { return 1 + Math.floor(Math.random() * 1e6); };
    const icon = function (name) { return '<i class="bi bi-' + name + '"></i>'; };
    const nameOfRug = function (id) { return data.rugs[id][0]; };
    const small = function (rug, size) { return rugs.draw(el('canvas', { 'aria-hidden': 'true' }), rug, size); };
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
    const isLevel = function (value) { return LEVELS.indexOf(value) >= 0; };
    if (MODES.indexOf(store.mode) < 0) store.mode = 'trip';
    if (!isLevel(store.level)) store.level = 'kid';
    if (!store.done || typeof store.done !== 'object') store.done = {};
    if (!Array.isArray(store.players) || store.players.length < 2 || store.players.length > 6 || !store.players.every(function (player) { return player && typeof player.name === 'string' && isLevel(player.level); })) store.players = [{ name: '', level: 'kid' }, { name: '', level: 'big' }];
    // The rug of the player: [colours, drawing, border, sign] as numbers, and a short word
    const PARTS = [rugs.list, rugs.fields, rugs.borders, rugs.signs.concat('none')];
    const isChoice = function (choice) { return !!choice && Array.isArray(choice.parts) && choice.parts.length === 4 && choice.parts.every(function (n, i) { return n >= 0 && n < PARTS[i].length && n % 1 === 0; }) && typeof choice.name === 'string'; };
    if (!isChoice(store.own)) store.own = { parts: [rugs.list.indexOf('chefchaouen'), 0, 0, 1], name: '' };
    const weaveOwn = function (choice) { return rugs.own({ colors: PARTS[0][choice.parts[0]], field: PARTS[1][choice.parts[1]], border: PARTS[2][choice.parts[2]], sign: PARTS[3][choice.parts[3]], name: choice.name }); };
    const finished = function () { return TRIP.filter(function (item) { return item.id !== LAST && store.done[item.id]; }).length; };
    const isOpen = function (item) { return item.id !== LAST || finished() === TRIP.length - 1; };
    // The next rug to mend after this one; when all are done, simply the next one
    const nextRug = function (after) { const at = after ? TRIP.indexOf(after) + 1 : 0, list = TRIP.slice(at).concat(TRIP.slice(0, at)); return list.filter(function (item) { return !store.done[item.id] && isOpen(item); })[0] || list[0]; };
    const hasColors = function (id) { return OPEN.indexOf(id) >= 0 || !!store.done[id]; };

    /* ---------- A rug received from someone: #tapis=1-0-2-3-Name ---------- */
    let gift = null;
    function readGift() {
        const found = /^#tapis=(\d+)-(\d+)-(\d+)-(\d+)-(.*)$/.exec(location.hash);
        gift = null;
        if (!found) return;
        let name = '';
        try { name = decodeURIComponent(found[5]).slice(0, 12); } catch (error) { name = ''; }
        const choice = { parts: found.slice(1, 5).map(Number), name: name };
        if (isChoice(choice)) gift = choice;
    }
    const giftLink = function (choice) { return root.dataset.url + '#tapis=' + choice.parts.join('-') + '-' + encodeURIComponent(choice.name.trim()); };

    /* ---------- Sounds ---------- */
    let audio = null, sounds = null, music = null;
    function startAudio() {
        if (store.mute || !window.RugGameSound) return;
        try {
            if (!audio) { audio = new (window.AudioContext || window.webkitAudioContext)(); sounds = window.RugGameSound(audio); if (window.RugGameMusic) music = window.RugGameMusic(audio); }
            if (audio.state === 'suspended') audio.resume();
        } catch (error) { audio = sounds = music = null; }
        tune();
    }
    function tune(level) { if (music) music.set({ on: !store.mute && store.music !== false && page.classList.contains('ag-open'), level: level || 1 }); }
    const speaker = {};
    ['pick', 'put', 'step', 'turn', 'right', 'knot', 'snap', 'fault', 'wipe', 'gust', 'meow', 'help', 'fly', 'wool', 'party'].forEach(function (name) { speaker[name] = function (value) { if (sounds && !store.mute && audio.state === 'running') sounds[name](value); }; });
    document.addEventListener('visibilitychange', function () {
        if (audio) { if (document.hidden) audio.suspend(); else audio.resume(); }
        if (run) clock(!document.hidden && !openCard);
    });

    /* ---------- Before the game ---------- */
    const nameOf = function (player, index) { return player.name.trim() || fill(ui.player, { COUNT: index + 1 }); };
    // Inside an Arabic sentence, a name in Latin letters keeps its own direction
    const inText = function (player, index) { return lang === 'ar' ? '\u2068' + nameOf(player, index) + '\u2069' : nameOf(player, index); };
    const starsText = function (count) { return '★★★'.slice(0, count) + '☆☆☆'.slice(0, 3 - count); };
    const demo = el('canvas', { class: 'rz-demo', 'aria-hidden': 'true' }), form = el('div', { class: 'ag-form' });
    root.append(el('div', { class: 'ag-setup' }, [demo, form]));
    function radios(name, label, options, chosen, change, style) {
        return el('div', { class: style || 'ag-segments', role: 'radiogroup', 'aria-label': label }, options.map(function (option) {
            return el('label', { title: option.title }, [el('input', { type: 'radio', name: name, value: option.value, checked: option.value === chosen, disabled: option.closed, 'aria-label': option.title, onchange: function () { change(option.value); } }), el('span', { style: option.style }, [option.text || ''])]);
        }));
    }
    const levels = function (name, label, chosen, change) { return radios(name, label, LEVELS.map(function (level) { return { value: level, text: ui.levels[level] }; }), chosen, change); };
    function drawSetup(focus) {
        const parts = [];
        if (gift) parts.push(el('div', { class: 'rz-gift' }, [el('h2', { class: 'ag-title', text: ui.gift }), el('p', { text: ui.gift_text }), el('button', { type: 'button', class: 'ag-button is-main', text: ui.gift_open, onclick: function () { open('gift'); } })]));
        parts.push(
            el('h2', { class: 'ag-title', text: ui.how }),
            radios('rz-mode', ui.how, MODES.map(function (mode) { return { value: mode, text: ui.modes[mode] }; }), store.mode, function (mode) { store.mode = mode; save(); drawSetup('input[value="' + mode + '"]'); }),
            el('p', { text: ui.mode_text[store.mode] })
        );
        if (store.mode === 'trip') tripForm(parts);
        else if (store.mode === 'family') familyForm(parts);
        else ownForm(parts);
        parts.push(el('p', { class: 'ag-small', text: ui.style + ' ' + (store.mode === 'own' ? ui.own_private : ui.private) }));
        form.replaceChildren.apply(form, parts);
        const wanted = focus && form.querySelector(focus);
        if (wanted) wanted.focus({ preventScroll: true });
    }
    // Small pictures of the rugs, woven once
    const thumbs = {};
    function thumb(id) {
        if (!thumbs[id]) thumbs[id] = small(rugs.weave(id), 2);
        const copy = el('canvas', { 'aria-hidden': 'true', width: thumbs[id].width, height: thumbs[id].height });
        copy.getContext('2d').drawImage(thumbs[id], 0, 0);
        return copy;
    }
    function tripForm(parts) {
        const next = nextRug();
        parts.push(
            el('p', { class: 'rz-label', text: ui.level }),
            levels('rz-level', ui.level, store.level, function (level) { store.level = level; save(); }),
            el('div', { class: 'ag-actions' }, [el('button', { type: 'button', class: 'ag-button is-main', text: ui.start + ' · ' + nameOfRug(next.id), onclick: function () { open('trip', next); } })]),
            el('p', { class: 'rz-label' }, [ui.choose, el('small', { text: fill(ui.finished, { COUNT: finished(), TOTAL: TRIP.length - 1 }) })]),
            el('ul', { class: 'rz-wall' }, TRIP.map(function (item) {
                const stars = store.done[item.id] || 0, locked = !isOpen(item), name = nameOfRug(item.id);
                return el('li', {}, [el('button', { type: 'button', class: (stars ? 'is-won' : '') + (item === next ? ' is-next' : ''), disabled: locked, title: locked ? ui.final : data.rugs[item.id][2], 'aria-label': locked ? ui.final : name + (stars ? ', ' + fill(ui.stars, { COUNT: stars }) : ''), onclick: function () { open('trip', item); } }, [locked ? el('span', { class: 'rz-secret', html: icon('lock-fill') }) : thumb(item.id), el('b', { text: name }), el('small', { text: stars ? starsText(stars) : '\u00a0' })])]);
            }))
        );
    }
    function familyForm(parts) {
        const list = store.players;
        parts.push(el('ol', { class: 'ag-players rz-players' }, list.map(function (player, i) {
            const label = fill(ui.player, { COUNT: i + 1 });
            return el('li', {}, [
                el('input', { type: 'text', class: 'ag-name', maxlength: 12, value: player.name, placeholder: label, 'aria-label': ui.first_name + ' (' + label + ')', autocomplete: 'off', oninput: function () { player.name = this.value; save(); } }),
                list.length > 2 ? el('button', { type: 'button', class: 'ag-remove', 'aria-label': fill(ui.remove, { NAME: nameOf(player, i) }), text: '×', onclick: function () { list.splice(i, 1); save(); drawSetup('.ag-name'); } }) : null,
                levels('rz-player-' + i, ui.level + ' (' + label + ')', player.level, function (level) { player.level = level; save(); })
            ]);
        })));
        if (list.length < 6) parts.push(el('button', { type: 'button', class: 'ag-add', text: '+ ' + ui.add, onclick: function () { list.push({ name: '', level: 'kid' }); save(); drawSetup('li:last-child .ag-name'); } }));
        parts.push(el('div', { class: 'ag-actions' }, [el('button', { type: 'button', class: 'ag-button is-main', text: ui.start, onclick: function () { open('family'); } })]));
    }
    // A rug of one's own: every choice is seen at once
    function ownForm(parts) {
        const own = store.own, preview = el('canvas', { class: 'rz-preview', role: 'img', 'aria-label': ui.own_done }), lists = el('div', { class: 'rz-choices' });
        const paint = function () { rugs.draw(preview, weaveOwn(own), 6); save(); };
        const choose = function (index) { return function (value) { own.parts[index] = Number(value); paint(); }; };
        const row = function (index, title, label, style) { return [el('p', { class: 'rz-label', text: title }), radios('rz-own-' + index, title, PARTS[index].map(function (id, i) { return label(id, i); }), String(own.parts[index]), choose(index), style)]; };
        const named = function (names) { return function (id, i) { return { value: String(i), text: names[id] }; }; };
        const sign = function (id, i) {
            const rows = rugs.bitmaps[id], text = rows ? '' : ui.own_signs.none;
            return { value: String(i), title: ui.own_signs[id], text: rows ? el('span', { class: 'rz-sign', html: '<svg viewBox="-6 -6 ' + (rows[0].length + 12) + ' ' + (rows.length + 12) + '" aria-hidden="true" focusable="false">' + rows.map(function (line, y) { return line.split('').map(function (dot, x) { return dot === '#' ? '<path d="M' + x + ' ' + y + 'h1.04v1.04h-1.04z"/>' : ''; }).join(''); }).join('') + '</svg>' }) : text };
        };
        const wool = function (id, i) { const c = rugs.colors(id), have = hasColors(id); return { value: String(i), closed: !have, title: have ? nameOfRug(id) : fill(ui.own_locked, { NAME: nameOfRug(id) }), style: '--f:linear-gradient(135deg,' + [0, 1, 2, 3].map(function (n) { const color = c[n] || c[0]; return color + ' ' + n * 25 + '% ' + (n + 1) * 25 + '%'; }).join() + ')' }; };
        lists.append.apply(lists, [
            el('label', { class: 'rz-label', for: 'rz-name', text: ui.own_name }),
            el('input', { type: 'text', id: 'rz-name', class: 'ag-name', maxlength: 12, value: own.name, autocomplete: 'off', oninput: function () { own.name = this.value; paint(); } })
        ].concat(row(0, ui.own_colors, wool, 'rz-wools'), row(1, ui.own_field, named(ui.own_fields), 'rz-options'), row(2, ui.own_border, named(ui.own_borders), 'rz-options'), row(3, ui.own_sign, sign, 'rz-options is-signs')));
        parts.push(el('div', { class: 'rz-own' }, [el('div', { class: 'rz-frame' }, [preview, el('button', { type: 'button', class: 'ag-button', html: icon('dice-5') + ' ', onclick: function () {
            const colors = rugs.list.filter(hasColors);
            own.parts = [rugs.list.indexOf(pick(colors)), 1, 2, 3].map(function (value, i) { return i ? Math.floor(Math.random() * (PARTS[i].length - (i === 3 ? 1 : 0))) : value; });
            save();
            drawSetup('.rz-frame .ag-button');
        } }, [ui.own_random])]), lists]));
        parts.push(el('div', { class: 'ag-actions' }, [
            el('button', { type: 'button', class: 'ag-button is-main', text: ui.own_play, onclick: function () { open('own'); } }),
            el('button', { type: 'button', class: 'ag-button', html: icon('gift-fill') + ' ', onclick: function () { send(own, this); } }, [ui.own_send])
        ]));
        paint();
        // Letters of the name need the font of the site
        if (document.fonts && document.fonts.load) document.fonts.load('700 20px Cairo', own.name || 'A').then(function () { if (preview.isConnected) paint(); }).catch(function () { return null; });
    }
    function send(choice, button) {
        const link = giftLink(choice);
        track('game_share', { game: 'rugs', what: 'own_rug' });
        if (navigator.share) { navigator.share({ title: ui.name, text: ui.send_text, url: link }).catch(function () { return null; }); return; }
        const said = function () { button.textContent = ui.copied; setTimeout(function () { button.innerHTML = icon('gift-fill') + ' '; button.append(ui.own_send); }, 2500); };
        const other = function () { window.open('https://wa.me/?text=' + encodeURIComponent(ui.send_text + ' ' + link), '_blank', 'noopener'); };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(link).then(said, other); else other();
    }

    /* ---------- The loom above the form: the rugs are woven one after the other ---------- */
    const loom = { at: Math.floor(Math.random() * 20), time: 0, last: 0, frame: 0, seen: false, sheets: {} };
    function rugSheet(n) { const id = rugs.list[((n % 20) + 20) % 20]; if (!loom.sheets[id]) loom.sheets[id] = small(rugs.weave(id), 4); return loom.sheets[id]; }
    function paintLoom() {
        const box = demo.getBoundingClientRect(), ratio = Math.min(2, window.devicePixelRatio || 1), w = Math.round(box.width * ratio), h = Math.round(box.height * ratio), c = demo.getContext('2d');
        if (!w || !h) return;
        if (demo.width !== w || demo.height !== h) { demo.width = w; demo.height = h; }
        const unit = h / 320, tall = 232 * unit, wide = tall * rugs.W / rugs.H, top = 46 * unit, gap = wide * 1.32, WEAVE = 6, SHOW = 1.6, MOVE = 0.9, part = Math.min(1, loom.time / WEAVE), go = Math.max(0, loom.time - WEAVE - SHOW) / MOVE, ease = go * go * (3 - 2 * go);
        const wall = c.createLinearGradient(0, 0, 0, h);
        wall.addColorStop(0, '#d9a066'); wall.addColorStop(1, '#c07c46');
        c.fillStyle = wall; c.fillRect(0, 0, w, h);
        c.fillStyle = '#8a4a2c'; c.fillRect(0, h - 26 * unit, w, 26 * unit);
        c.fillStyle = 'rgba(255,240,210,.14)'; for (let x = 0; x < w; x += 46 * unit) c.fillRect(x, h - 26 * unit, 23 * unit, 26 * unit);
        // The rope that carries the finished rugs
        c.strokeStyle = '#6b3a20'; c.lineWidth = 3 * unit; c.beginPath(); c.moveTo(0, top - 12 * unit); c.lineTo(w, top - 12 * unit); c.stroke();
        const hang = function (n, slot) { const x = w / 2 - wide / 2 + (slot - ease) * gap, sway = Math.sin(loom.time * 1.3 + n) * 1.5 * unit; if (x > w || x + wide < 0) return; c.fillStyle = 'rgba(50,20,10,.25)'; c.fillRect(x + 7 * unit, top + 8 * unit, wide, tall); c.drawImage(rugSheet(n), x + sway, top, wide, tall); c.fillStyle = '#5a2c12'; [0.12, 0.88].forEach(function (at) { c.fillRect(x + sway + wide * at - 3 * unit, top - 17 * unit, 6 * unit, 22 * unit); }); };
        const many = Math.ceil(w / 2 / gap) + 1;
        for (let slot = -many; slot < 0; slot++) hang(loom.at + slot, slot);
        for (let slot = 1; slot <= many + 1; slot++) hang(loom.at + slot, slot);
        // The rug on the loom, row after row from the bottom
        const x = w / 2 - wide / 2 - ease * gap, made = Math.ceil(part * rugs.H) / rugs.H, sheet = rugSheet(loom.at), edge = top + tall * (1 - made);
        c.fillStyle = 'rgba(60,30,14,.55)'; c.fillRect(w / 2 - wide / 2 - 16 * unit, top - 16 * unit, wide + 32 * unit, tall + 32 * unit);
        if (part < 1) { c.strokeStyle = '#f3e6cc'; c.lineWidth = 1.6 * unit; for (let i = 0; i <= 24; i++) { c.beginPath(); c.moveTo(x + wide * i / 24, top); c.lineTo(x + wide * i / 24, edge); c.stroke(); } }
        c.drawImage(sheet, 0, sheet.height * (1 - made), sheet.width, sheet.height * made, x, edge, wide, tall * made);
        if (part < 1) { const hand = x + wide * (0.5 + 0.46 * Math.sin(loom.time * 7)); c.fillStyle = '#7a4524'; c.fillRect(hand - 17 * unit, edge - 13 * unit, 34 * unit, 6 * unit); for (let i = 0; i < 7; i++) c.fillRect(hand - 17 * unit + i * 5.1 * unit, edge - 8 * unit, 2.6 * unit, 11 * unit); }
        c.fillStyle = '#7a4524'; [-1, 1].forEach(function (side) { c.fillRect(w / 2 + side * (wide / 2 + 15 * unit) - 6 * unit, 14 * unit, 12 * unit, h - 26 * unit); });
        c.fillStyle = '#935730'; [top - 20 * unit, top + tall + 5 * unit].forEach(function (y) { c.fillRect(w / 2 - wide / 2 - 30 * unit, y, wide + 60 * unit, 13 * unit); });
        if (go >= 1) { loom.time = 0; loom.at++; }
    }
    function turnLoom(now) {
        loom.frame = 0;
        if (!loom.seen || document.hidden || page.classList.contains('ag-open')) { loom.last = 0; return; }
        loom.time += Math.min(0.1, (now - (loom.last || now)) / 1000);
        loom.last = now;
        paintLoom();
        if (!calm) loom.frame = requestAnimationFrame(turnLoom);
    }
    const playDemo = function () { if (calm) loom.time = 3.4; if (!loom.frame) loom.frame = requestAnimationFrame(turnLoom); };
    if (window.IntersectionObserver) new IntersectionObserver(function (list) { loom.seen = list[list.length - 1].isIntersecting; playDemo(); }).observe(demo);
    else { loom.seen = true; playDemo(); }
    document.addEventListener('visibilitychange', playDemo);

    /* ---------- The screen of the game ---------- */
    let view = null, run = null, openCard = null;
    const GRANDMA = '<svg viewBox="0 0 60 60" aria-hidden="true" focusable="false"><path d="M8 58q0-20 22-20t22 20z" fill="#c8452f"/><path d="M8 34Q6 4 30 4t22 30q-2 14-8 17-14 5-28 0-6-3-8-17z" fill="#f3b32f"/><path d="M12 22q18-12 36 0" fill="none" stroke="#c8452f" stroke-width="3" stroke-dasharray="3 3"/><ellipse cx="30" cy="32" rx="14" ry="16" fill="#d99a6a"/><path d="M21 31q3-4 6 0M33 31q3-4 6 0" fill="none" stroke="#4a2414" stroke-width="2.4" stroke-linecap="round"/><path d="M23 39q7 7 14 0" fill="none" stroke="#8a3a24" stroke-width="2.4" stroke-linecap="round"/><path d="M30 17l3 3.500-3 3.500-3-3.500zM29 44.500h2v3h-2z" fill="#2f6b5a"/></svg>';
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
        view = { paintSwitches: paintSwitches, title: el('strong', { class: 'rz-title' }), board: el('div', { class: 'rz-board' }), tray: el('div', { class: 'rz-tray' }), message: el('p', { class: 'rz-message', role: 'status' }), progress: el('span', { class: 'rz-progress' }, [el('i')]) };
        view.stage = el('div', { class: 'rz-stage' }, [el('div', { class: 'rz-loom' }, [view.board])]);
        view.model = el('button', { type: 'button', class: 'rz-model', 'aria-label': ui.model, title: ui.model, onclick: showModel });
        view.help = el('button', { type: 'button', class: 'rz-help', html: GRANDMA, onclick: function () { if (run.game) { speaker.help(); run.game.help(); } view.help.blur(); } }, [el('span', { text: ui.help })]);
        view.area = el('div', { class: 'rz-area' }, [
            el('header', { class: 'rz-top' }, [view.title, el('div', { class: 'rz-buttons' }, [switches[0].node, switches[1].node, full, el('button', { type: 'button', class: 'ag-icon', 'aria-label': ui.close, title: ui.close, html: icon('x-lg'), onclick: close })])]),
            view.message, view.stage, el('div', { class: 'rz-panel' }, [view.model, view.tray, view.help])
        ]);
        view.screen = el('div', { class: 'ag-play rz-play', tabindex: '-1', role: 'dialog', 'aria-modal': 'true', 'aria-label': ui.name }, [view.area]);
        document.body.append(view.screen);
        // The keyboard belongs to the game now, not to the button behind it
        view.screen.focus({ preventScroll: true });
        if (window.ResizeObserver) { view.watch = new ResizeObserver(fit); view.watch.observe(view.stage); }
    }
    function fit() {
        if (!view || !run || !run.game) return;
        const size = run.game.fit(view.stage.clientWidth - 20, view.stage.clientHeight - 44);
        view.board.style.width = size[0] + 'px';
        view.board.style.height = size[1] + 'px';
    }
    let messageTimer = null;
    function say(text, time) {
        clearTimeout(messageTimer);
        view.message.textContent = text;
        if (time) messageTimer = setTimeout(function () { if (view && run) view.message.textContent = run.task; }, time);
    }
    // Time really played: not when a card is open or the page is hidden
    function clock(on) { if (run.since) run.time += Date.now() - run.since; run.since = on ? Date.now() : 0; }

    /* ---------- One rug ---------- */
    function begin(level) {
        const item = run.item, rug = run.rug, kind = item.kind;
        if (run.game) run.game.stop();
        run.time = run.since = 0;
        tune();
        run.task = run.mode === 'gift' ? ui.tasks.own : kind === 'weave' && rug.id === 'boucherouite' ? ui.tasks.weave_free : kind === 'turn' && level === 'big' ? ui.tasks.turn_big : ui.tasks[kind];
        run.level = level;
        view.screen.dataset.kind = kind;
        view.title.replaceChildren(run.mode === 'family' ? nameOf(store.players[run.turn], run.turn) : item.id === 'own' ? ui.modes.own : nameOfRug(item.id), el('small', { text: run.mode === 'family' ? nameOfRug(item.id) : item.id === 'own' ? '' : data.rugs[item.id][1] }), view.progress);
        run.game = puzzle({ area: view.area, board: view.board, tray: view.tray }, { rug: rug, kind: kind, twist: item.twist, level: level, seed: run.seed, words: data.ui.words, calm: calm, sound: speaker, on: happens });
        // The model: the whole rug, or the part to weave
        const model = small(rug, 4), part = run.game.part;
        view.model.hidden = kind === 'differences';
        if (part && rug.id === 'boucherouite') { const near = el('canvas', { 'aria-hidden': 'true', width: part[2] * 4, height: part[3] * 4 }); near.getContext('2d').drawImage(model, -part[0] * 4, -part[1] * 4); view.model.replaceChildren(near); } else view.model.replaceChildren(model);
        view.model.classList.toggle('is-part', !!part);
        // Nobody sees the secret rug before it is mended
        view.model.classList.toggle('is-secret', run.mode === 'gift');
        view.model.disabled = run.mode === 'gift';
        if (kind === 'weave' && part && rug.id !== 'boucherouite') { const mark = el('span', { class: 'rz-part' }); mark.style.cssText = 'left:' + part[0] / rugs.W * 100 + '%;top:' + part[1] / rugs.H * 100 + '%;width:' + part[2] / rugs.W * 100 + '%;height:' + part[3] / rugs.H * 100 + '%'; view.model.append(mark); }
        say(item.twist === 'sand' ? ui.tasks.sand : run.task, item.twist === 'sand' ? 5000 : 0);
        paint(run.game.state());
        fit();
        clock(true);
    }
    function paint(state) {
        view.progress.firstChild.style.width = state.total ? state.right / state.total * 100 + '%' : '0';
        view.progress.setAttribute('role', 'img');
        view.progress.setAttribute('aria-label', fill(ui.progress, { COUNT: state.right, TOTAL: state.total }));
    }
    function happens(name, state) {
        if (!view || !run) return;
        if (name === 'progress') paint(state);
        if (name === 'right' && run.item.kind !== 'weave') speaker.right(state.right - 1);
        if (name === 'sand' || name === 'cat') say(ui.tasks[name], 5000);
        if (name === 'end') {
            clock(false);
            say(ui.won);
            speaker.party();
            fit();
            const game = run.game;
            view.help.disabled = true;
            run.pause = setTimeout(function () { if (view && run && run.game === game) finish(state); }, calm ? 900 : 2100);
        }
    }
    function showModel() {
        if (openCard || !run.game) return;
        const big = small(run.rug, 8), part = run.game.part, veil = el('button', { type: 'button', class: 'rz-big', 'aria-label': ui.words.model, onclick: function () { openCard.close(); } }, [part && run.rug.id === 'boucherouite' ? view.model.firstChild.cloneNode() : big]);
        if (veil.firstChild !== big) veil.firstChild.getContext('2d').drawImage(view.model.firstChild, 0, 0);
        clock(false);
        view.area.inert = true;
        openCard = { light: true, close: function () { veil.remove(); openCard = null; if (view) { view.area.inert = false; view.model.focus({ preventScroll: true }); clock(true); } } };
        view.screen.append(veil);
        veil.focus({ preventScroll: true });
    }
    const starsOf = function (state) { return state.helps === 0 && state.faults < 4 ? 3 : state.helps < 3 && state.faults < 12 ? 2 : 1; };
    function finish(state) {
        track('game_end', { game: 'rugs', mode: run.mode, rug: run.item.id, level: run.level, stars: starsOf(state) });
        view.help.disabled = false;
        if (run.mode === 'family') { endTurn(state); return; }
        run.stars = starsOf(state);
        if (run.mode === 'trip') {
            run.first = !store.done[run.item.id];
            run.last = finished();
            store.done[run.item.id] = Math.max(store.done[run.item.id] || 0, run.stars);
            save();
        }
        takeOff();
    }

    /* ---------- The finished rug flies away ---------- */
    let flying = null;
    // Drawings of the towns, asked only when a game begins
    let asked = false;
    function askTowns() {
        if (asked) return;
        asked = true;
        ['/js/ramadan-game-art.js', '/js/ramadan-game-places.js', '/js/rug-game-flight.js'].forEach(function (path) { const script = el('script', { src: path }); script.async = false; document.head.append(script); });
    }
    function takeOff() {
        if (calm || !window.RugFlight || !window.RamadanGamePlaces) { result(null); return; }
        const canvas = el('canvas', { class: 'rz-sky' }), tip = el('p', { class: 'rz-message is-sky', role: 'status', text: ui.fly }), skip = el('button', { type: 'button', class: 'ag-button rz-skip', text: ui.skip, onclick: function () { land(null); } });
        const sky = el('div', { class: 'rz-flight' }, [canvas, tip, skip]);
        view.screen.append(sky);
        view.area.inert = true;
        const land = function (caught) { if (!flying) return; flying.flight.stop(); flying = null; sky.remove(); if (view) { view.area.inert = false; result(caught); } };
        const flight = window.RugFlight(canvas, { rug: run.rug, place: run.item.place, seed: run.seed, coat: pick(COATS), on: function (name, value) { if (name === 'wool') { speaker.wool(value); tip.textContent = fill(ui.wool, { COUNT: value, TOTAL: flight.total }); } if (name === 'end') land(value); } });
        flying = { flight: flight, node: sky };
        run.total = flight.total;
        speaker.fly();
        ['pointerdown', 'pointermove'].forEach(function (name) { canvas.addEventListener(name, function (event) { flight.to(event.clientY); event.preventDefault(); }); });
        view.screen.focus({ preventScroll: true });
    }
    function result(caught) {
        const own = run.item.id === 'own', shown = card(own ? (run.mode === 'gift' && run.choice.name.trim()) || ui.own_done : nameOfRug(run.item.id) + ' · ' + ui.won);
        if (!own) shown.body.append(el('p', { class: 'rz-stars', role: 'img', 'aria-label': fill(ui.stars, { COUNT: run.stars }), html: [1, 2, 3].map(function (n) { return '<i class="bi bi-star-fill' + (n <= run.stars ? ' is-won' : '') + '" style="animation-delay:' + n * 180 + 'ms"></i>'; }).join('') }));
        const picture = souvenir();
        if (!own) shown.body.append(el('p', { class: 'rz-fact', text: data.rugs[run.item.id][2] }));
        if (caught !== null) shown.body.append(el('p', { class: 'ag-small', text: fill(ui.wool, { COUNT: caught, TOTAL: run.total }) }));
        if (run.first && run.item.id !== LAST && OPEN.indexOf(run.item.id) < 0) shown.body.append(el('p', { class: 'ag-small', html: icon('palette-fill') + ' ' }, [ui.colors_won]));
        const all = run.first && run.last < TRIP.length - 1 && finished() === TRIP.length - 1;
        if (all) shown.body.append(el('p', { class: 'ag-text', text: ui.all_done }));
        if (own) shown.body.append(actions([[ui.again, function () { run.seed = seed(); begin(run.level); }, true], [ui.leave, close]]));
        else { const after = nextRug(run.item); shown.body.append(actions([[ui.next + ' · ' + nameOfRug(after.id), function () { startTrip(after); }, true], [ui.quit, close]])); }
        shown.body.append(picture);
        shown.show();
    }

    /* ---------- The trip, one's own rug, the family ---------- */
    function startTrip(item) { run.item = item; run.rug = rugs.weave(item.id); run.seed = seed(); run.first = false; begin(store.level); }
    function startOwn(choice) { run.choice = choice; run.item = { id: 'own', kind: 'swap', place: 'marrakech' }; run.rug = weaveOwn(choice); run.seed = seed(); begin(store.level); }
    function startFamily() {
        run.turn = 0;
        run.scores = [];
        // Never the same rug twice in a row
        run.item = pick(TRIP.filter(function (item) { return item.id !== LAST && item !== run.item; }));
        run.rug = rugs.weave(run.item.id);
        run.seed = seed();
        nextTurn();
    }
    function nextTurn() {
        const player = store.players[run.turn], shown = card(fill(ui.your_turn, { NAME: inText(player, run.turn) }));
        // The pieces stay hidden until the player is ready
        view.stage.classList.add('is-hidden');
        view.title.replaceChildren(nameOf(player, run.turn), el('small', { text: nameOfRug(run.item.id) }));
        shown.body.append(el('div', { class: 'rz-shown' }, [small(run.rug, 4)]), el('p', { class: 'ag-text', text: nameOfRug(run.item.id) }), el('p', { text: ui.turn_text }));
        if (run.scores.length) shown.body.append(ranking());
        shown.body.append(actions([[ui.go, function () { view.stage.classList.remove('is-hidden'); begin(player.level); }, true]]));
        shown.show();
    }
    function ranking() {
        const list = run.scores.slice().sort(function (a, b) { return b.score - a.score; });
        return el('ol', { class: 'rz-ranking' }, list.map(function (item) { return el('li', {}, [el('b', { text: nameOf(store.players[item.player], item.player) }), el('span', { text: fill(ui.points, { COUNT: item.score }) })]); }));
    }
    function endTurn(state) {
        // Points follow the number of pieces: a small child can win against an adult
        const pace = run.time / 1000 / (8 + state.total * PACE[run.item.kind]), score = Math.max(5, Math.round(Math.min(100, 160 / (1 + pace)) - state.helps * 8 - state.faults * 2));
        run.scores.push({ player: run.turn, score: score });
        if (run.turn < store.players.length - 1) { run.turn++; nextTurn(); return; }
        const best = Math.max.apply(null, run.scores.map(function (item) { return item.score; })), winners = run.scores.filter(function (item) { return item.score === best; });
        const shown = card(winners.length === 1 ? fill(ui.winner, { NAME: inText(store.players[winners[0].player], winners[0].player) }) : ui.ranking);
        speaker.party();
        shown.body.append(ranking(), actions([[ui.new_rug, startFamily, true], [ui.leave, close]]), souvenir());
        shown.show();
    }

    /* ---------- Cards ---------- */
    function card(text) {
        const title = el('h2', { class: 'ag-title', tabindex: '-1', text: text }), body = el('div', { class: 'ag-body' });
        const veil = el('div', { class: 'ag-veil' }, [el('section', { class: 'ag-card rz-card', 'aria-label': text }, [title, body])]);
        view.area.inert = true;
        tune(0.6);
        openCard = { close: function () { veil.remove(); openCard = null; if (view) { view.area.inert = false; view.screen.focus({ preventScroll: true }); } tune(); } };
        return { body: body, show: function () { view.screen.append(veil); title.focus({ preventScroll: true }); } };
    }
    // [[text, what to do, main]]: the card closes first
    function actions(list) {
        return el('div', { class: 'ag-actions' }, list.map(function (item) { return el('button', { type: 'button', class: 'ag-button' + (item[2] ? ' is-main' : ''), text: item[0], onclick: function () { startAudio(); if (item[1] === close) { close(); return; } openCard.close(); item[1](); } }); }));
    }
    // The picture to keep: the rug in the sky of its region
    function souvenir() {
        const canvas = el('canvas', { role: 'img', 'aria-label': ui.picture_title, width: 1080, height: 1080 }), name = 'puzzle-tapis-feries.ma.png', c = canvas.getContext('2d'), own = run.item.id === 'own', word = own ? run.choice.name.trim() : nameOfRug(run.item.id);
        const flew = !own && window.RugFlight && window.RugFlight.picture(canvas, { size: 1080, rug: run.rug, place: run.item.place, seed: run.seed, coat: COATS[0] });
        c.setTransform(1, 0, 0, 1, 0, 0);
        if (!flew) {
            // One's own rug is shown whole, on the wall of the workshop
            const wall = c.createLinearGradient(0, 0, 0, 1080);
            wall.addColorStop(0, '#e2ae74'); wall.addColorStop(1, '#b9703c');
            c.fillStyle = wall; c.fillRect(0, 0, 1080, 1080);
            c.fillStyle = 'rgba(50,20,10,.3)'; c.fillRect(278, 42, 548, 822);
            c.drawImage(small(run.rug, 10), 266, 28, 548, 822);
        }
        const from = flew ? 800 : 850, shade = c.createLinearGradient(0, from, 0, 1080);
        shade.addColorStop(0, 'rgba(45,20,14,0)');
        shade.addColorStop(flew ? 0.55 : 0.12, 'rgba(45,20,14,.82)');
        c.fillStyle = shade; c.fillRect(0, from, 1080, 1080 - from);
        c.textAlign = 'center';
        c.direction = lang === 'ar' ? 'rtl' : 'ltr';
        c.fillStyle = '#ffd98a'; c.font = '700 62px "El Messiri", Cairo, sans-serif'; c.fillText(word || ui.name, 540, 958, 1000);
        c.fillStyle = '#fff'; c.font = '600 38px Cairo, sans-serif'; if (word) c.fillText(ui.name, 540, 1010, 1000);
        c.direction = 'ltr'; c.fillStyle = '#f0d9b8'; c.font = '600 30px Cairo, sans-serif'; c.fillText('feries.ma', 540, 1054);
        const file = function (then) { canvas.toBlob(function (blob) { if (blob) then(blob); }, 'image/png'); };
        let shot = null;
        // Ready before the tap: a phone shares a picture only at the moment of the tap
        file(function (blob) { shot = blob; });
        const buttons = [
            el('button', { type: 'button', class: 'ag-button', html: icon('download') + ' ', onclick: function () {
                file(function (blob) {
                    const link = el('a', { href: URL.createObjectURL(blob), download: name });
                    document.body.append(link);
                    link.click();
                    link.remove();
                    setTimeout(function () { URL.revokeObjectURL(link.href); }, 20000);
                });
                track('game_picture', { game: 'rugs' });
            } }, [ui.picture]),
            el('button', { type: 'button', class: 'ag-button', html: icon('share') + ' ', onclick: function () {
                track('game_share', { game: 'rugs', what: 'picture' });
                const message = { title: ui.name, text: ui.share_text + ' ' + root.dataset.url }, files = shot && window.File ? [new File([shot], name, { type: 'image/png' })] : [];
                if (files.length && navigator.canShare && navigator.canShare({ files: files })) message.files = files;
                if (navigator.share) navigator.share(message).catch(function () { return null; });
                else window.open('https://wa.me/?text=' + encodeURIComponent(message.text), '_blank', 'noopener');
            } }, [ui.share])
        ];
        if (run.mode === 'own') buttons.push(el('button', { type: 'button', class: 'ag-button', html: icon('gift-fill') + ' ', onclick: function () { send(run.choice, this); } }, [ui.own_send]));
        return el('div', { class: 'rz-souvenir' }, [canvas, el('div', { class: 'ag-actions' }, buttons)]);
    }

    /* ---------- Open and close ---------- */
    function open(mode, item) {
        page.classList.add('ag-open');
        startAudio();
        if (touch) fullScreen(true);
        history.pushState({ rugGame: true }, '');
        askTowns();
        run = { mode: mode, turn: 0, scores: [], time: 0, since: 0 };
        buildScreen();
        track('game_start', { game: 'rugs', mode: mode, players: mode === 'family' ? store.players.length : 1, rug: item ? item.id : undefined });
        if (mode === 'trip') startTrip(item); else if (mode === 'family') startFamily(); else startOwn(mode === 'gift' ? gift : store.own);
    }
    // The back button of the phone closes the game, not the page
    function hide() {
        if (!view) return;
        clearTimeout(messageTimer);
        clearTimeout(run.pause);
        if (flying) { flying.flight.stop(); flying = null; }
        if (openCard) openCard.close();
        if (run.game) run.game.stop();
        if (view.watch) view.watch.disconnect();
        view.screen.remove();
        view = run = null;
        page.classList.remove('ag-open');
        fullScreen(false);
        tune();
        drawSetup('.ag-actions .is-main');
        playDemo();
    }
    function close() { if (history.state && history.state.rugGame) history.back(); else hide(); }
    window.addEventListener('popstate', hide);
    window.addEventListener('hashchange', function () { readGift(); if (!view) drawSetup(); });
    window.addEventListener('resize', function () { fit(); if (flying) flying.flight.resize(); });
    ['keydown', 'keyup'].forEach(function (type) {
        document.addEventListener(type, function (event) {
            if (!view) return;
            const key = { ArrowUp: 'up', ArrowDown: 'down' }[event.key];
            if (flying && key) { event.preventDefault(); flying.flight.key(key, type === 'keydown'); return; }
            if (type !== 'keydown') return;
            // In full screen, Escape leaves the full screen; once more closes the game
            if (event.key === 'Escape' && openCard && openCard.light) { openCard.close(); return; }
            if (event.key === 'Escape' && !isFull() && Date.now() - leftFull > 600) { close(); return; }
            // The first arrow goes to the first piece
            const first = event.key.slice(0, 5) === 'Arrow' && !openCard && document.activeElement === view.screen && view.board.querySelector('[data-grab]');
            if (first) { event.preventDefault(); first.focus({ preventScroll: true }); }
        });
    });
    readGift();
    drawSetup();
}());
