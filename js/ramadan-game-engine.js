/* Engine of the Ramadan sparks game: turning, sparks, fireworks, lanterns and what happens in the street.
   RamadanSparks(canvas, { calm, touch, rtl, words, shape, on, sound }) gives { play, dress, stop, pause, resize, down, move, up, key, photo, state, step, bot }.
   Lengths are in units of a world 900 high (js/ramadan-game-art.js). */
(function () {
    'use strict';

    const art = window.RamadanGameArt, places = window.RamadanGamePlaces, people = window.RamadanGamePeople, H = art.H, GROUND = art.GROUND, TAU = Math.PI * 2, RING = 92, HAND = GROUND - 205, FAST = 21;
    // The hand that holds the string is REACH to the left, the child stands ASIDE to the right. SPIN: how much faster than the finger the jex turns
    const TALL = 1.25, REACH = 28, ASIDE = 34, SPIN = 1.7;
    // From the hottest to the coldest spark
    const FIRE = {
        gold: ['#ffe7a8', '#ffc24d', '#ff9a2a', '#f2641a', '#9c2c0c'], green: ['#d9ffc4', '#86f59a', '#35d37c', '#14a066', '#0a5a44'], blue: ['#cfeeff', '#7cc8ff', '#3f9dff', '#2f6cf0', '#1c3a9c'],
        pink: ['#ffd6ec', '#ff97cd', '#ff5fae', '#e2338a', '#8a1f66'], violet: ['#e8d6ff', '#c19bff', '#9a68ff', '#7440e6', '#44209c'], red: ['#ffd9b8', '#ff9a6e', '#ff5f45', '#e2302a', '#8a1420']
    };
    const NAMES = Object.keys(FIRE);
    const clamp = function (value, from, to) { return value < from ? from : value > to ? to : value; };
    const wrap = function (angle) { while (angle > Math.PI) angle -= TAU; while (angle < -Math.PI) angle += TAU; return angle; };
    const rnd = function (from, to) { return from + (to - from) * Math.random(); };
    const pick = function (list) { return list[Math.floor(Math.random() * list.length)]; };

    window.RamadanSparks = function (canvas, options) {
        const crowd = people.cast(), ctx = canvas.getContext('2d', { alpha: false }), sheet = function () { return document.createElement('canvas'); };
        const dark = sheet(), warm = sheet(), light = sheet(), trail = sheet(), bloom = sheet(), memory = sheet();
        const lightCtx = light.getContext('2d'), trailCtx = trail.getContext('2d'), bloomCtx = bloom.getContext('2d'), memoryCtx = memory.getContext('2d');
        const sound = options.sound || {}, words = options.words || {}, most = options.demo ? 420 : options.calm ? 420 : options.touch ? 900 : 1500;
        const hear = function (name, a, b, c) { if (sound[name] && !options.demo) sound[name](a, b, c); };
        const tell = function (name, value) { if (options.on) options.on(name, value); };

        let W = 1600, scale = 1, level = null, night = null, sprites = {}, frame = 0, last = 0, paused = false, quality = 1, slow = 0;
        let sparks = [], flights = [], flashes = [], texts = [], drops = [];
        const pointer = { on: false, x: 0, y: 0, turn: null, swirl: 0, stir: 0, path: [], spun: false, held: 0, mean: 0, meanY: 0, lastX: 0, lastY: 0, since: 0, keys: 0, auto: false };

        /* ---------- Size and drawings made once ---------- */
        function resize() {
            const w = canvas.clientWidth, h = canvas.clientHeight;
            if (!w || !h) return;
            const dots = Math.min(window.devicePixelRatio || 1, options.touch ? 1.75 : 2, Math.sqrt((options.demo ? 6e5 : 1.9e6) / (w * h))), before = W;
            canvas.width = Math.round(w * dots);
            canvas.height = Math.round(h * dots);
            scale = canvas.height / H;
            W = canvas.width / scale;
            [trail, dark].forEach(function (item) { item.width = canvas.width; item.height = canvas.height; });
            [[warm, 2], [light, 3], [bloom, 8], [memory, 2]].forEach(function (item) { item[0].width = Math.max(1, Math.round(canvas.width / item[1])); item[0].height = Math.max(1, Math.round(canvas.height / item[1])); });
            if (night) { night.kid.x = clamp(night.kid.x * W / before, low(), high()); paintStreet(); place(0); }
            sprites = {};
            crowd.clear();
        }
        function paintStreet() {
            [[dark, false], [warm, true]].forEach(function (item) {
                const c = item[0].getContext('2d'), k = item[0].height / H;
                c.setTransform(k, 0, 0, k, 0, 0);
                places.scene(c, W, level.seed, level.place, level.night, item[1]);
            });
        }
        function sprite(name, w, h, draw) {
            if (!sprites[name]) {
                const result = sheet(), k = scale;
                result.width = Math.ceil(w * k); result.height = Math.ceil(h * k);
                const c = result.getContext('2d');
                c.scale(k, k);
                draw(c);
                sprites[name] = { image: result, w: w, h: h };
            }
            return sprites[name];
        }
        function glow(color) {
            return sprite('glow' + color, 128, 128, function (c) {
                const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
                [[0, 'ff'], [0.12, 'c0'], [0.32, '55'], [0.62, '18'], [1, '00']].forEach(function (stop) { g.addColorStop(stop[0], color + stop[1]); });
                c.fillStyle = g;
                c.fillRect(0, 0, 128, 128);
            });
        }
        const low = function () { return art.sideOf(W) + 42; }, high = function () { return W - art.sideOf(W) - 42; };

        /* ---------- A night: where the lanterns are, and what will happen ---------- */
        // level: { seed, night, lanterns, jex or extra, events, wind, free, easy, color, who, look }. Without jex, the number follows the lanterns.
        // who: boy or girl, look: other colours of the clothes, teach: shows how to turn, easy: any quick movement turns the jex
        function build() {
            const next = art.dice(level.seed), inner = W - art.sideOf(W) * 2, columns = clamp(Math.floor(inner / 72), 3, 8), slots = [], strings = [];
            const hard = clamp((level.night - 1) / 14, 0, 1);
            [500, 404, 310].forEach(function (y, row) {
                const string = { y: y + next.between(-14, 14), sag: next.between(22, 40), slant: next.between(-16, 16) };
                strings.push(string);
                for (let i = 0; i < columns; i++) slots.push({ kind: 'string', string: string, u: (i + 0.5) / columns + next.between(-0.02, 0.02), rank: next() + row * 0.28 * (1 - hard) });
            });
            [0, 1].forEach(function (right) { [548, 632].forEach(function (y) { slots.push({ kind: 'wall', right: right, y: y, rank: next() * 0.9 }); }); });
            for (let i = 0; i < Math.max(2, columns - 1); i++) for (let row = 0; row < 2; row++) slots.push({ kind: 'sky', u: (i + 0.5 + row * 0.5) / Math.max(2, columns - 0.5) + next.between(-0.05, 0.05), y: 92 + row * 88 + next.between(-14, 14), rank: next() + 0.42 * (1 - hard) - 0.05 });
            const chosen = slots.sort(function (a, b) { return a.rank - b.rank; }).slice(0, Math.min(level.lanterns, W < 700 ? 14 : 20));
            return {
                strings: strings.filter(function (string) { return chosen.some(function (item) { return item.string === string; }); }),
                lanterns: chosen.map(function (item, i) { return Object.assign(item, { color: art.GLASS[Math.floor(next() * art.GLASS.length)], phase: next() * TAU, heat: 0, lit: 0, x: 0, y0: item.y || 0, index: i }); }),
                plan: next
            };
        }
        // Position of every lantern now
        function place(time) {
            const side = art.sideOf(W), blow = level.wind * 9;
            night.lanterns.forEach(function (item) {
                if (item.kind === 'string') {
                    const left = side * 0.86, wide = W - left * 2, inner = side + 20 + (W - side * 2 - 40) * item.u, t = (inner - left) / wide;
                    item.x = inner + Math.sin(time * 1.3 + item.phase) * (3 + Math.abs(blow)) + blow;
                    item.y = item.string.y + item.string.slant * (t - 0.5) + item.string.sag * 4 * t * (1 - t) + Math.sin(time * 0.9 + t * 5) * 3;
                } else if (item.kind === 'wall') {
                    item.x = item.right ? W - side - 17 : side + 17;
                    item.y = item.y0;
                } else {
                    const reach = Math.min(34, W * 0.05) * (0.4 + level.night / 30);
                    item.x = clamp(side * 0.5 + (W - side) * item.u + Math.sin(time * 0.5 + item.phase) * reach, 30, W - 30);
                    item.y = item.y0 + Math.sin(time * 0.8 + item.phase * 2) * 8;
                }
            });
        }
        function play(chosen) {
            level = Object.assign({ seed: 1, night: 1, lanterns: 6, events: [], wind: 0, free: false, color: 'gold', who: 'boy', look: 0 }, chosen);
            crowd.clear();
            if (level.place === undefined) level.place = (level.night - 1) % places.list.length;
            sparks = []; flights = []; flashes = []; texts = []; drops = [];
            const made = build();
            night = Object.assign(made, {
                time: 0, clock: 0, shot: 0.3, stock: level.jex = level.jex || Math.ceil(made.lanterns.length / (W < 700 ? 4 : 2.4)) + (level.night < 4 ? 3 : 2) + (level.extra || 0), score: 0, best: 0, shots: 0, water: null, cat: null, nafar: null, dark: 0, boost: 0, state: 'play', wait: 0, nextEvent: made.plan.between(5, 8), found: [], joy: 0, cheer: 0, hint: 0, spun: false,
                kid: { x: W / 2, step: 0, speed: 0 }, jex: newJex()
            });
            pointer.on = false; pointer.turn = null; pointer.swirl = pointer.stir = 0; pointer.path = []; pointer.keys = 0; pointer.auto = false;
            place(0);
            paintStreet();
            trailCtx.setTransform(1, 0, 0, 1, 0, 0);
            trailCtx.clearRect(0, 0, trail.width, trail.height);
            memoryCtx.clearRect(0, 0, memory.width, memory.height);
            // One picture at once: a card may cover the street before the first move
            if (canvas.width) { step(0.001); draw(0.016); }
            tell('change', state());
            if (!frame) { last = 0; frame = requestAnimationFrame(loop); }
        }
        // The jex always burns. At rest it swings gently beside the child
        const rest = function () { return Math.PI / 2 + 0.26 + 0.1 * Math.sin((night ? night.time : 0) * 2.2); };
        const newJex = function () { return { angle: rest(), speed: 0, way: 1, fuel: 1 }; };
        const left = function () { return night.lanterns.filter(function (item) { return !item.lit; }).length; };
        function state() {
            return night && { place: level.place, jex: level.jex, lanterns: night.lanterns.length, lit: night.lanterns.length - left(), stock: level.free ? Infinity : night.stock, fuel: night.jex ? night.jex.fuel : 0, score: night.score, shots: night.shots, best: night.best, found: night.found, state: night.state, time: night.time, power: power(), kid: night.kid.x, width: W, dark: night.dark > 0, boost: night.boost > 0, water: Boolean(night.water), sparks: sparks.length };
        }
        const power = function () { return night && night.jex ? clamp((night.jex.speed - 6) / (FAST - 6), 0, 1) : 0; };

        /* ---------- Fire ---------- */
        function spark(x, y, vx, vy, life, fire, kind, g, drag) {
            if (sparks.length >= most * quality && kind !== 'shape') return;
            sparks.push({ x: x, y: y, px: x, py: y, vx: vx, vy: vy, life: life, max: life, fire: fire, kind: kind, g: g, drag: drag });
        }
        const fireOf = function () { return level.color === 'rainbow' || night.boost > 0 ? pick(NAMES) : level.color; };
        function lightUp(item, by) {
            if (item.lit) return 0;
            item.lit = night.time || 0.01;
            night.joy = 0.7;
            hear('chime', night.lanterns.length - left() - 1, item.x / W);
            for (let i = 0; i < 12; i++) { const a = rnd(0, TAU), v = rnd(60, 220); spark(item.x, item.y + 42, Math.cos(a) * v, Math.sin(a) * v, rnd(0.3, 0.8), 'gold', 'small', 260, 1.5); }
            if (by === 'spark') { night.score += 10; say(item.x, item.y - 4, '+10', '#ffe493', 22); }
            tell('change', state());
            return 1;
        }
        function say(x, y, text, color, size) { if (text && !options.demo) texts.push({ x: x, y: y, text: text, color: color || '#fff', size: size || 34, age: 0 }); }
        function burst(x, y, strength, name, isNew) {
            const size = 74 + strength * 98, outline = art.points(name), fire = pick(NAMES), second = pick(NAMES), k = 4.4;
            const shoot = function (ox, oy, color, life, g) { spark(x, y, ox * size * k, oy * size * k, life, color, 'shape', g || 30, k); };
            if (outline) {
                outline.forEach(function (at) { for (let i = 0; i < (options.calm || options.demo ? 1 : 2); i++) shoot(at[0] + rnd(-0.012, 0.012), at[1] + rnd(-0.012, 0.012), fire, rnd(1.5, 2.2)); });
                for (let i = 0; i < 26; i++) { const a = rnd(0, TAU), r = rnd(0.1, 1.25); shoot(Math.cos(a) * r, Math.sin(a) * r, second, rnd(0.5, 1.1), 90); }
            } else if (name === 'rings') {
                [[1, fire], [0.55, second]].forEach(function (ring) { for (let i = 0; i < 64; i++) { const a = i * TAU / 64; shoot(Math.cos(a) * ring[0], Math.sin(a) * ring[0], ring[1], rnd(1.3, 1.9)); } });
            } else {
                for (let i = 0; i < 130; i++) {
                    const a = rnd(0, TAU), r = Math.sqrt(Math.random()) * (name === 'willow' ? 1.15 : 1);
                    shoot(Math.cos(a) * r, Math.sin(a) * r, name === 'willow' ? 'gold' : i % 3 ? fire : second, name === 'willow' ? rnd(1.8, 2.9) : rnd(1, 1.8), name === 'willow' ? 95 : 60);
                }
            }
            flashes.push({ x: x, y: y, age: 0, size: size * 3.2, fire: fire });
            hear('boom', strength, x / W);
            let count = 0;
            night.lanterns.forEach(function (item) { if (!item.lit && Math.hypot(item.x - x, item.y + 40 - y) < size + 26) count += lightUp(item, 'burst'); });
            if (count) {
                night.score += 10 * count * count;
                night.best = Math.max(night.best, count);
                say(x, y - size * 0.35, count > 1 ? (words.combo || [])[Math.min(count, 5) - 2] : '', '#fff', 46);
                say(x, y + size * 0.35, '+' + 10 * count * count, '#ffe493', 30);
            }
            if (isNew) { night.found.push(name); tell('found', name); }
            night.joy = Math.max(night.joy, 1.1);
            if (count > 1 || Math.random() < 0.3) cheer();
        }
        function cheer() { if (night.cheer <= 0 && words.cheers && !options.demo) night.cheer = 1.5, night.shout = pick(words.cheers), night.who = night.kid.x + ASIDE > W / 2 ? 0 : 1; }

        /* ---------- Turn, then let go ---------- */
        const hand = function () { return [night.kid.x - REACH, HAND]; };
        const palette = function () { return FIRE[level.color === 'rainbow' || night.boost > 0 ? NAMES[Math.floor(night.time * 5) % NAMES.length] : level.color]; };
        const head = function () { const at = hand(), jex = night.jex; return [at[0] + Math.cos(jex.angle) * RING, at[1] + Math.sin(jex.angle) * RING]; };
        function down(x, y) { if (!night) return; Object.assign(pointer, { on: true, x: x / canvas.clientHeight * H, y: y / canvas.clientHeight * H, turn: null, swirl: 0, stir: 0, path: [], spun: false, held: 0, since: 0 }); pointer.mean = pointer.lastX = pointer.x; pointer.meanY = pointer.lastY = pointer.y; if (night.jex && night.state !== 'over') hear('light'); }
        function move(x, y) { pointer.x = x / canvas.clientHeight * H; pointer.y = y / canvas.clientHeight * H; }
        function up() {
            if (!pointer.on || !night) return;
            pointer.on = false;
            const strength = power();
            if (!night.jex || night.state === 'over') return;
            if (strength >= 0.2) launch(strength); else if (pointer.held > 0.25) say(night.kid.x + ASIDE, HAND - 60, words.turn, '#ffe493', 40);
        }
        // The middle of the circles drawn by the finger, or the finger itself when it goes straight
        function target() {
            const list = pointer.path;
            if (pointer.auto || list.length < 3) return [pointer.x, pointer.y];
            const xs = list.map(function (at) { return at[0]; }), ys = list.map(function (at) { return at[1]; }), round = clamp(Math.abs(pointer.swirl) / 5, 0, 1);
            return [pointer.x + ((Math.min.apply(null, xs) + Math.max.apply(null, xs)) / 2 - pointer.x) * round, pointer.y + ((Math.min.apply(null, ys) + Math.max.apply(null, ys)) / 2 - pointer.y) * round];
        }
        // Circles drawn around the child give only a direction; elsewhere, the finger shows the exact place
        const aims = function () { return Boolean(pointer.bot) || Math.hypot(pointer.mean - hand()[0], pointer.meanY - HAND) > 84; };
        // It flies where the finger was; not farther than its speed allows
        function launch(strength) {
            const at = head(), from = hand(), exact = aims(), goal1 = exact ? target() : [pointer.x, pointer.y];
            let dx = goal1[0] - from[0], dy = goal1[1] - from[1], far = Math.hypot(dx, dy);
            const reach = 210 + strength * 520;
            if (!exact && (dy > -30 || far < 30)) { dx = clamp(dx, -110, 110) * 0.6 + rnd(-30, 30); dy = -160; }
            const length = Math.max(1, Math.hypot(dx, dy)), go = exact ? Math.min(far, reach) : reach * 0.8;
            const x = clamp(from[0] + dx / length * go, 36, W - 36), y = clamp(from[1] + dy / length * go, 78, HAND + 60);
            const made = options.shape ? options.shape(strength) : { name: pick(art.shapes) };
            flights.push({ x0: at[0], y0: at[1], x: at[0], y: at[1], tx: x, ty: y, age: 0, time: 0.34 + Math.hypot(x - at[0], y - at[1]) / 1500, strength: strength, made: made, fire: fireOf() });
            hear('launch', strength);
            night.shots++;
            used();
            tell('launch', strength);
        }
        function used() {
            night.jex = null;
            night.wait = 0.42;
            if (!level.free && night.state === 'play') night.stock--;
            tell('change', state());
        }

        /* ---------- What happens in the street ---------- */
        function event(name) {
            const next = night.plan, way = next() < 0.5 ? 1 : -1;
            if (name === 'cat' && !night.cat) { night.cat = { x: way > 0 ? -60 : W + 60, way: way, lit: false, step: 0 }; hear('meow'); }
            if (name === 'nafar' && !night.nafar) night.nafar = { x: way > 0 ? -90 : W + 90, way: way, stop: way > 0 ? art.sideOf(W) + 34 : W - art.sideOf(W) - 34, step: 0, blow: 0, done: false };
            if (name === 'water' && !night.water) { night.water = { way: next() < 0.5 ? 1 : -1, age: 0, at: null, fallen: false }; hear('grumble'); }
            if (name === 'dark' && night.dark <= 0) { night.dark = 8; hear('off'); say(W / 2, 360, words.dark, '#cfd6ff', 40); }
        }
        const window1 = function (way) { return [way > 0 ? art.sideOf(W) / 2 : W - art.sideOf(W) / 2, 470]; };
        function passers(dt) {
            const cat = night.cat, nafar = night.nafar, water = night.water;
            if (cat) {
                cat.x += cat.way * dt * 96;
                cat.step += dt * 12;
                if (cat.x < -90 || cat.x > W + 90) night.cat = null;
            }
            if (nafar) {
                const there = !nafar.done && (nafar.stop - nafar.x) * nafar.way <= 0;
                if (there) {
                    if (!nafar.blow) { hear('horn'); say(clamp(nafar.x, 120, W - 120), 520, words.nafar, '#ffe493', 34); }
                    nafar.blow += dt;
                    if (nafar.blow > 0.5 && night.boost <= 0 && !nafar.gave) { night.boost = 7; nafar.gave = true; }
                    if (nafar.blow > 2.6) { nafar.done = true; nafar.way = -nafar.way; }
                } else { nafar.x += nafar.way * dt * 90; nafar.step += dt * 8; }
                if (nafar.done && (nafar.x < -120 || nafar.x > W + 120)) night.nafar = null;
            }
            if (water) {
                water.age += dt;
                if (water.age > 0.9 && water.at === null) water.at = night.kid.x;
                if (water.age > 2.3 && !water.fallen) {
                    water.fallen = true;
                    hear('splash');
                    for (let i = 0; i < 46; i++) { const a = rnd(-Math.PI, 0), v = rnd(80, 380); drops.push({ x: water.at + rnd(-26, 26), y: GROUND - 6, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rnd(0.4, 0.9) }); }
                    if (Math.abs(night.kid.x - water.at) < 58 && night.state === 'play') {
                        night.wet = 1.6;
                        say(night.kid.x, HAND - 70, words.wet, '#a9d8ff', 46);
                        if (night.jex && !level.free) { smoke(head()); used(); night.wait = 0.9; pointer.held = 0; } else if (night.jex) night.jex.speed *= 0.2;
                    } else { say(water.at, GROUND - 190, words.dry, '#a9ffc8', 38); night.score += 5; }
                }
                if (water.age > 3.6) night.water = null;
            }
        }
        function smoke(at) { for (let i = 0; i < 9; i++) drops.push({ x: at[0] + rnd(-9, 9), y: at[1], vx: rnd(-18, 18), vy: rnd(-70, -30), life: rnd(0.7, 1.4), smoke: true }); }

        /* ---------- One step of time ---------- */
        function step(dt) {
            const kid = night.kid, jex = night.jex, over = night.state !== 'play';
            night.time += dt;
            if (pointer.bot) pointer.bot(dt);
            if (night.clock || pointer.on) night.clock += dt;
            if (pointer.on) pointer.held += dt;
            place(night.time);

            // The child walks under the finger; circles drawn around him leave him where he is
            let go = pointer.keys * 210;
            if (pointer.on && !pointer.keys) {
                pointer.mean += (pointer.x - pointer.mean) * Math.min(1, dt * 2.4);
                pointer.meanY += (pointer.y - pointer.meanY) * Math.min(1, dt * 2.4);
                const away = pointer.mean - hand()[0];
                if (Math.abs(away) > 34) go = clamp((Math.abs(away) - 30) * 4, 0, 240) * Math.sign(away);
            }
            kid.speed += (go - kid.speed) * Math.min(1, dt * 9);
            const before = kid.x;
            kid.x = clamp(kid.x + kid.speed * dt, low(), high());
            kid.step += Math.abs(kid.x - before) * 0.09;

            if (jex) {
                let wanted = 0;
                if (pointer.on) {
                    // Circles count wherever the finger draws them: the direction of its path turns. A finger that stays still does nothing
                    const dx = pointer.x - pointer.lastX, dy = pointer.y - pointer.lastY, gone = Math.hypot(dx, dy);
                    pointer.since += dt;
                    pointer.path.push([pointer.x, pointer.y, night.time]);
                    while (pointer.path[0][2] < night.time - 0.7) pointer.path.shift();
                    if (pointer.bot) pointer.since = 0;
                    else if (pointer.auto) pointer.swirl = 11;
                    else if (gone > 5) {
                        const turn = Math.atan2(dy, dx), by = pointer.turn === null ? 0 : wrap(turn - pointer.turn);
                        pointer.swirl += (clamp(by / pointer.since, -40, 40) - pointer.swirl) * Math.min(1, pointer.since * 7);
                        pointer.stir += (gone / pointer.since - pointer.stir) * Math.min(1, pointer.since * 6);
                        pointer.turn = turn; pointer.lastX = pointer.x; pointer.lastY = pointer.y; pointer.since = 0;
                    } else if (pointer.since > 0.1) { pointer.swirl *= Math.max(0, 1 - dt * 7); pointer.stir *= Math.max(0, 1 - dt * 7); }
                    if (Math.abs(pointer.swirl) > 2.5) jex.way = Math.sign(pointer.swirl);
                    wanted = Math.abs(pointer.swirl) * SPIN;
                    // For the little ones, any quick movement of the finger turns the jex
                    if (level.easy) wanted = Math.max(wanted, Math.min(FAST * 0.8, pointer.stir / 36));
                    wanted = wanted < 2.6 ? 0 : Math.min(FAST + 1, wanted);
                    if (!pointer.spun && power() > 0.45) { pointer.spun = night.spun = true; tell('spin'); }
                }
                // It speeds up with the finger and slows down gently: time enough to aim before letting go
                jex.speed += (wanted - jex.speed) * Math.min(1, dt * (wanted > jex.speed ? 4.2 : pointer.on ? 0.8 : 1.5));
                const from = jex.angle;
                if (jex.speed > 2.5) {
                    jex.angle += jex.way * jex.speed * dt;
                    // At the start the jex sticks to the finger, then it turns faster than it
                    if (pointer.on && pointer.turn !== null && jex.speed < 10 && wanted > jex.speed) jex.angle += wrap(pointer.turn - jex.way * Math.PI / 2 - jex.angle) * Math.min(1, dt * 7) * (1 - jex.speed / 10);
                } else jex.angle += wrap(rest() - jex.angle) * Math.min(1, dt * 5);
                const strength = power(), rate = (jex.speed < 3 ? 0 : 26 + 620 * strength * strength + (pointer.on ? 30 * clamp(jex.speed / 8, 0, 1) : 0)) * (night.boost > 0 ? 1.7 : 1) * quality * (options.demo ? 0.5 : options.calm ? 0.45 : 1), count = Math.floor(rate * dt + Math.random()), at = hand(), v = jex.speed * RING;
                for (let i = 0; i < count; i++) {
                    const a = from + (jex.angle - from) * Math.random(), cos = Math.cos(a), sin = Math.sin(a), part = rnd(0.16, 0.44), out = rnd(-0.03, 0.2);
                    spark(at[0] + cos * RING, at[1] + sin * RING, (-sin * jex.way * part + cos * out) * v + rnd(-26, 26), (cos * jex.way * part + sin * out) * v + rnd(-26, 26), rnd(0.35, 0.8) + strength * rnd(0, 0.75), fireOf(), 'ring', 420, 0.75);
                }
                // Hanging from the hand, it burns quietly: embers fall, sparks rise
                if (jex.speed < 3 && Math.random() < dt * 34 * quality) { const end = head(), rises = Math.random() < 0.45; spark(end[0] + rnd(-7, 7), end[1] + rnd(-5, 7), rnd(-26, 26), rises ? rnd(-120, -60) : rnd(-20, 30), rnd(0.35, 0.8), fireOf(), 'small', rises ? -40 : 320, 0.8); }
                // The flame lights what it touches, also inside its circle
                if (jex.speed > 6) night.lanterns.forEach(function (item) { if (!item.lit && Math.hypot(item.x - at[0], item.y + 41 - at[1]) < RING + 26) { item.heat += dt * (0.7 + 1.6 * strength); if (item.heat >= 1) lightUp(item, 'spark'); } });
                if (!level.free && !over && night.boost <= 0 && jex.speed > 3) jex.fuel -= dt * (pointer.on ? 0.05 + 0.035 * strength : 0.02);
                if (jex.fuel <= 0) { smoke(head()); hear('out'); used(); }
            } else {
                night.wait -= dt;
                if (night.wait <= 0 && (night.stock > 0 || level.free || over)) { night.jex = newJex(); pointer.held = 0; pointer.spun = false; tell('change', state()); }
            }
            hear('fizz', night.jex ? (night.jex.speed < 3 ? 0.04 : 0.12) + power() : 0, night.jex ? night.jex.angle : 0);

            // Sparks: they fall, bounce on the ground, light the lanterns they touch
            const wind = level.wind * (170 + 90 * Math.sin(night.time * 0.8)), waiting = night.lanterns.filter(function (item) { return !item.lit; }), cat = night.cat;
            for (let i = sparks.length - 1; i >= 0; i--) {
                const s = sparks[i], keep = Math.max(0, 1 - s.drag * dt);
                s.px = s.x; s.py = s.y;
                s.life -= dt;
                if (s.life <= 0) {
                    if (s.kind === 'shape' && Math.random() < 0.16) for (let n = 0; n < 3; n++) spark(s.x, s.y, rnd(-90, 90), rnd(-90, 60), rnd(0.15, 0.4), s.fire, 'small', 200, 2);
                    sparks[i] = sparks[sparks.length - 1]; sparks.pop();
                    continue;
                }
                s.vx = s.vx * keep + wind * dt * (s.kind === 'shape' ? 0.35 : 1);
                s.vy = s.vy * keep + (s.kind === 'shape' && s.max - s.life > 0.9 ? s.g * 3.2 : s.g) * dt;
                s.x += s.vx * dt; s.y += s.vy * dt;
                if (s.y > GROUND + 6 && s.vy > 0) {
                    s.y = GROUND + 6; s.vy *= -rnd(0.2, 0.42); s.vx *= 0.72; s.life *= 0.7;
                    if (s.kind === 'ring' && Math.random() < 0.22) spark(s.x, s.y, rnd(-130, 130), rnd(-170, -40), rnd(0.15, 0.4), s.fire, 'small', 420, 1);
                }
                if (s.kind === 'small' || (s.kind === 'ring' && s.life < s.max * 0.3)) continue;
                for (let n = 0; n < waiting.length; n++) {
                    const item = waiting[n], dx = s.x - item.x, dy = s.y - item.y - 41;
                    if (item.lit || dx * dx + dy * dy > 900) continue;
                    item.heat += s.kind === 'shape' ? 0.34 : 0.24 / (1 + level.night / 9);
                    s.life *= 0.4;
                    if (item.heat >= 1) lightUp(item, 'spark');
                    break;
                }
                if (cat && !cat.lit && Math.abs(s.x - cat.x + cat.way * 38) < 26 && Math.abs(s.y - GROUND + 58) < 30) { cat.lit = true; if (!over) night.stock++; night.score += 30; say(cat.x, GROUND - 130, words.cat, '#ffe493', 34); hear('gift'); tell('change', state()); }
            }
            night.lanterns.forEach(function (item) { if (!item.lit && item.heat > 0) item.heat = Math.max(0, item.heat - dt * 0.12); });

            for (let i = flights.length - 1; i >= 0; i--) {
                const f = flights[i];
                f.age += dt;
                const t = Math.min(1, f.age / f.time), ease = 1 - (1 - t) * (1 - t), x = f.x0 + (f.tx - f.x0) * ease, y = f.y0 + (f.ty - f.y0) * ease;
                for (let n = 0; n < 7; n++) spark(f.x + (x - f.x) * n / 7, f.y + (y - f.y) * n / 7, rnd(-46, 46), rnd(-20, 70), rnd(0.25, 0.7), f.fire, 'small', 160, 1.2);
                if (x !== f.x || y !== f.y) f.tail = Math.atan2(f.y - y, f.x - x);
                f.x = x; f.y = y;
                if (t >= 1) { flights.splice(i, 1); burst(x, y, f.strength, f.made.name, f.made.isNew); }
            }
            [flashes, texts].forEach(function (list) { for (let i = list.length - 1; i >= 0; i--) { list[i].age += dt; if (list[i].age > (list === texts ? 1.3 : 0.9)) list.splice(i, 1); } });
            for (let i = drops.length - 1; i >= 0; i--) { const d = drops[i]; d.life -= dt; d.vy += (d.smoke ? 0 : 900) * dt; d.x += d.vx * dt; d.y += d.vy * dt; if (d.life <= 0) drops.splice(i, 1); }
            night.joy = Math.max(0, night.joy - dt);
            night.wet = Math.max(0, (night.wet || 0) - dt);
            night.cheer = Math.max(0, night.cheer - dt);
            night.dark = Math.max(0, night.dark - dt);
            night.boost = Math.max(0, night.boost - dt);
            passers(dt);
            // Shows how to turn: to a new player, and to the one who only presses
            const lost = night.state === 'play' && night.jex && night.jex.speed < 4 && !options.demo && (pointer.on ? pointer.held > 0.5 : level.teach && !night.spun);
            night.hint = clamp(night.hint + (lost ? dt * 3 : -dt * 5), 0, 1);

            if (night.state === 'play') {
                if (level.events.length && night.clock > night.nextEvent) { event(night.plan.pick(level.events)); night.nextEvent = night.clock + night.plan.between(7, 12); }
                if (!left() && !flights.length) {
                    night.state = 'party'; night.wait = 0; night.end = 0; night.nextShot = 0;
                    if (!level.free) night.score += 20 * night.stock;
                    hear('party');
                    tell('party', state());
                } else if (!level.free && night.stock <= 0 && !night.jex && !flights.length && !sparks.some(function (s) { return s.kind !== 'small'; })) {
                    night.state = 'over';
                    tell('end', Object.assign({ won: false }, state()));
                }
            } else if (night.state === 'party') {
                // The sky for the whole street
                night.end += dt;
                night.nextShot -= dt;
                night.joy = 0.6;
                if (night.end < 3.6 && night.nextShot <= 0) {
                    night.nextShot = options.calm ? 0.9 : rnd(0.36, 0.55);
                    burst(rnd(W * 0.12, W * 0.88), rnd(100, 420), rnd(0.35, 1), pick(options.known ? options.known() : art.shapes), false);
                }
                if (night.end > 5) {
                    if (level.free || options.demo) { const kept = { x: kid.x, score: night.score, found: night.found }, again = Object.assign({}, level, { seed: Math.floor(Math.random() * 1e9), night: level.night % 30 + 1, place: (level.place + 1) % places.list.length, who: options.demo ? (level.who === 'girl' ? 'boy' : 'girl') : level.who }), on = pointer.on, bot = pointer.bot; play(again); night.kid.x = kept.x; night.score = kept.score; night.found = kept.found; pointer.on = on; pointer.bot = bot; tell('again', state()); }
                    else { night.state = 'over'; tell('end', Object.assign({ won: true }, state())); }
                }
            }
        }

        /* ---------- Drawing ---------- */
        const put = function (c, item, x, y, size) { c.drawImage(item.image, x - item.w * size / 2, y - item.h * size / 2, item.w * size, item.h * size); };
        function blob(x, y, r, strength) {
            const g = lightCtx.createRadialGradient(x, y, 0, x, y, r), a = clamp(strength, 0, 1);
            g.addColorStop(0, 'rgba(0,0,0,' + a + ')');
            g.addColorStop(0.4, 'rgba(0,0,0,' + a * 0.62 + ')');
            g.addColorStop(0.72, 'rgba(0,0,0,' + a * 0.2 + ')');
            g.addColorStop(1, 'rgba(0,0,0,0)');
            lightCtx.fillStyle = g;
            lightCtx.fillRect(x - r, y - r, r * 2, r * 2);
        }
        function drawSparks(dt) {
            // The old light fades: each spark leaves a line, as on a photo with a long exposure
            trailCtx.setTransform(1, 0, 0, 1, 0, 0);
            trailCtx.globalCompositeOperation = 'destination-out';
            trailCtx.fillStyle = 'rgba(0,0,0,' + (1 - Math.exp(-dt * 10)).toFixed(3) + ')';
            trailCtx.fillRect(0, 0, trail.width, trail.height);
            trailCtx.setTransform(scale, 0, 0, scale, 0, 0);
            trailCtx.globalCompositeOperation = 'lighter';
            trailCtx.lineCap = 'round';
            const groups = {};
            sparks.forEach(function (s) {
                const part = s.life / s.max;
                if (s.kind === 'shape' && part < 0.45 && Math.random() < 0.35) return;
                const name = s.fire + '|' + (s.kind === 'shape' ? part > 0.93 ? 0 : part > 0.55 ? 1 : part > 0.22 ? 2 : 3 : part > 0.86 ? 0 : part > 0.64 ? 1 : part > 0.4 ? 2 : part > 0.2 ? 3 : 4) + '|' + (s.kind === 'shape' ? 3.6 : s.kind === 'ring' ? 1.9 : 1.4);
                (groups[name] = groups[name] || []).push(s);
            });
            Object.keys(groups).forEach(function (name) {
                const parts = name.split('|');
                // The points of a shape stand still: added up they would all turn white
                trailCtx.globalCompositeOperation = parts[2] === '3.6' ? 'source-over' : 'lighter';
                trailCtx.strokeStyle = FIRE[parts[0]][+parts[1]];
                trailCtx.lineWidth = +parts[2];
                trailCtx.beginPath();
                groups[name].forEach(function (s) { trailCtx.moveTo(s.px, s.py); trailCtx.lineTo(s.x + 0.1, s.y); });
                trailCtx.stroke();
            });
            trailCtx.globalCompositeOperation = 'lighter';
            // The ring of fire
            const jex = night.jex;
            if (jex && jex.speed > 2.5) {
                const at = hand(), strength = power(), back = jex.angle - jex.way * jex.speed * dt * 1.6;
                [[9, 3], [4.5, 1], [2, 0]].forEach(function (line) {
                    trailCtx.strokeStyle = FIRE[level.color === 'rainbow' || night.boost > 0 ? pick(NAMES) : level.color][line[1]];
                    trailCtx.globalAlpha = line[1] === 3 ? 0.35 : 0.9;
                    trailCtx.lineWidth = line[0] * (0.6 + strength * 0.8);
                    trailCtx.beginPath();
                    trailCtx.arc(at[0], at[1], RING, back, jex.angle, jex.way < 0);
                    trailCtx.stroke();
                });
                trailCtx.globalAlpha = 1;
            }
            bloomCtx.globalCompositeOperation = 'copy';
            bloomCtx.imageSmoothingEnabled = true;
            bloomCtx.drawImage(trail, 0, 0, bloom.width, bloom.height);
            // The photo keeps some moments of the night; with every instant it would be all white
            if (!options.demo && night.time > night.shot) {
                night.shot = night.time + (night.state === 'party' ? 1.2 : 0.5);
                memoryCtx.globalCompositeOperation = 'destination-out';
                memoryCtx.fillStyle = 'rgba(0,0,0,.13)';
                memoryCtx.fillRect(0, 0, memory.width, memory.height);
                memoryCtx.globalCompositeOperation = 'lighten';
                memoryCtx.drawImage(trail, 0, 0, memory.width, memory.height);
            }
        }
        function drawLight(flicker) {
            const jex = night.jex, k = light.height / H;
            lightCtx.setTransform(1, 0, 0, 1, 0, 0);
            lightCtx.globalCompositeOperation = 'source-over';
            lightCtx.clearRect(0, 0, light.width, light.height);
            lightCtx.setTransform(k, 0, 0, k, 0, 0);
            if (jex) { const at = hand(), strength = power(); blob(at[0], at[1] + 40, 230 + strength * 400, (0.5 + strength * 0.5) * flicker); }
            flights.forEach(function (f) { blob(f.x, f.y, 170, 0.5); });
            flashes.forEach(function (f) { blob(f.x, f.y + 60, f.size * 1.5, (options.calm ? 0.3 : 0.75) * (1 - f.age / 0.9)); });
            night.lanterns.forEach(function (item) { if (item.lit) blob(item.x, item.y + 42, 118, 0.42); });
            lightCtx.globalCompositeOperation = 'source-in';
            lightCtx.drawImage(warm, 0, 0, W, H);
            ctx.drawImage(light, 0, 0, W, H);
        }
        function bubble(x, y, text, size) {
            ctx.font = '700 ' + (size || 22) + 'px Cairo, sans-serif';
            const w = ctx.measureText(text).width + 26, left = clamp(x - w / 2, 8, W - w - 8), h = (size || 22) * 1.7;
            ctx.fillStyle = '#fffaf0';
            ctx.beginPath();
            ctx.moveTo(clamp(x, left + 14, left + w - 14) - 8, y + h - 2); ctx.lineTo(clamp(x, left + 14, left + w - 14), y + h + 12); ctx.lineTo(clamp(x, left + 14, left + w - 14) + 8, y + h - 2);
            ctx.fill();
            ctx.beginPath();
            const r = h / 2;
            ctx.arc(left + r, y + r, r, Math.PI / 2, Math.PI * 1.5); ctx.arc(left + w - r, y + r, r, -Math.PI / 2, Math.PI / 2);
            ctx.fill();
            ctx.fillStyle = '#3b2418';
            ctx.textAlign = 'center';
            ctx.fillText(text, left + w / 2, y + h * 0.68);
        }
        // The burning jex and its string, always tied to the hand. After a throw, the next one catches fire at once
        function burning(c, at, strength) {
            const jex = night.jex, comes = night.stock > 0 || level.free || night.state !== 'play', angle = jex ? jex.angle : rest(), speed = jex ? jex.speed : 0, end = [at[0] + Math.cos(angle) * RING, at[1] + Math.sin(angle) * RING];
            const size = jex ? 7.5 + 5.5 * jex.fuel : comes ? 13 * clamp(1 - night.wait / 0.42, 0, 1) : 0, colors = palette(), fast = clamp((speed - 2.5) / 6, 0, 1), back = angle - (jex ? jex.way : 1) * Math.PI / 2;
            c.save();
            if (size > 1) { c.globalCompositeOperation = 'lighter'; put(c, glow(colors[2]), end[0], end[1], (0.7 + strength * 0.9) * (0.88 + 0.12 * Math.sin(night.time * 23))); c.globalCompositeOperation = 'source-over'; }
            // At rest the flame goes up; in the circle it stays behind
            art.jex(c, at, end, { r: size, colors: colors, heat: strength, time: night.time, bend: speed > 2.5 ? 0 : -5, tail: Math.atan2(Math.sin(back) * fast - (1 - fast), Math.cos(back) * fast) });
            c.restore();
        }
        // The player: the raised hand holds the string of the jex
        function child(c, set) {
            c.save();
            c.translate(night.kid.x + ASIDE, GROUND + 6);
            c.scale(TALL, TALL);
            crowd.figure(c, Object.assign({ place: places.list[level.place % places.list.length], who: level.who, look: level.look, hand: [-(REACH + ASIDE) / TALL, (HAND - GROUND - 6) / TALL] }, set));
            c.restore();
        }
        // Two arrows turn around the hand, with a fingertip that shows the movement
        function drawHint() {
            const at = hand(), r = RING + 30, turn = night.time * 5;
            ctx.globalAlpha = night.hint * 0.92;
            ctx.lineCap = 'round';
            [0, Math.PI].forEach(function (from) {
                const a = turn + from, x = at[0] + Math.cos(a) * r, y = at[1] + Math.sin(a) * r;
                ctx.strokeStyle = 'rgba(8,8,34,.55)'; ctx.lineWidth = 13; ctx.beginPath(); ctx.arc(at[0], at[1], r, a - 2.2, a); ctx.stroke();
                ctx.strokeStyle = '#ffe493'; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(at[0], at[1], r, a - 2.2, a); ctx.stroke();
                ctx.save(); ctx.translate(x, y); ctx.rotate(a + Math.PI / 2);
                ctx.fillStyle = '#ffe493'; ctx.strokeStyle = 'rgba(8,8,34,.55)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(24, 0); ctx.lineTo(-3, -16); ctx.lineTo(-3, 16); ctx.closePath(); ctx.stroke(); ctx.fill();
                ctx.restore();
            });
            ctx.globalAlpha = 1;
        }
        function draw(dt) {
            const time = night.time, jex = night.jex, flicker = 0.86 + 0.14 * Math.sin(time * 31) * Math.sin(time * 17), fired = power();
            drawSparks(dt);
            ctx.setTransform(1, 0, 0, 1, 0, 0);
            ctx.globalCompositeOperation = 'source-over';
            ctx.globalAlpha = 1;
            ctx.drawImage(dark, 0, 0);
            ctx.setTransform(scale, 0, 0, scale, 0, 0);
            ctx.direction = options.rtl ? 'rtl' : 'ltr';
            if (night.dark > 0) { ctx.fillStyle = 'rgba(1,2,12,' + 0.78 * Math.min(1, night.dark, (8 - night.dark) * 4 + 0.3) + ')'; ctx.fillRect(0, 0, W, H); }
            // A soft light around the fire, also in the sky
            drawLight(flicker);
            ctx.globalCompositeOperation = 'lighter';
            flashes.forEach(function (f) { ctx.globalAlpha = (options.calm ? 0.16 : 0.5) * (1 - f.age / 0.9); put(ctx, glow(FIRE[f.fire][2]), f.x, f.y, f.size / 58); });
            ctx.globalAlpha = 1;
            ctx.globalCompositeOperation = 'source-over';

            // Strings and lanterns
            const side = art.sideOf(W) * 0.86;
            ctx.strokeStyle = night.dark > 0 ? '#12152f' : '#6a6fa8';
            ctx.lineWidth = 1.6;
            night.strings.forEach(function (string) {
                ctx.beginPath();
                for (let i = 0; i <= 24; i++) { const t = i / 24, y = string.y + string.slant * (t - 0.5) + string.sag * 4 * t * (1 - t) + Math.sin(time * 0.9 + t * 5) * 3; ctx.lineTo(side + (W - side * 2) * t, y); }
                ctx.stroke();
            });
            night.lanterns.forEach(function (item) {
                const lit = Boolean(item.lit), pop = lit ? 1 + 0.35 * Math.max(0, 1 - (time - item.lit) * 3.2) : 1, tilt = Math.sin(time * 1.3 + item.phase) * 0.05 + level.wind * 0.12;
                if (lit) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.75 + 0.12 * Math.sin(time * 5 + item.phase); put(ctx, glow(item.color), item.x, item.y + 44, 1.25 * pop); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
                if (item.kind === 'wall') { ctx.strokeStyle = '#4a4f8a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(item.right ? W - art.sideOf(W) + 2 : art.sideOf(W) - 2, item.y - 2); ctx.lineTo(item.x, item.y - 2); ctx.stroke(); }
                ctx.save();
                ctx.translate(item.x, item.y);
                ctx.rotate(tilt);
                if (night.dark > 0 && !lit) ctx.globalAlpha = 0.3;
                const drawn = sprite('lantern' + (lit ? item.color : ''), 60, 84, function (c) { c.translate(30, 4); art.lantern(c, item.color, lit); });
                ctx.drawImage(drawn.image, -30 * pop, -4, 60 * pop, 84 * pop);
                ctx.restore();
                if (!lit && item.heat > 0.05) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = item.heat * 0.7; put(ctx, glow('#ffb52e'), item.x, item.y + 44, 0.7); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
            });

            // The neighbour, then everybody in the street
            const water = night.water;
            if (water) {
                const at = window1(water.way), up1 = Math.min(1, water.age * 4, Math.max(0, (3.6 - water.age) * 4));
                ctx.save();
                ctx.beginPath(); ctx.rect(at[0] - 60, at[1] - 110, 120 + (water.way > 0 ? 60 : 0), 112); ctx.rect(at[0] - 120, at[1] - 110, 130, 112); ctx.clip();
                ctx.translate(at[0], at[1] + (1 - up1) * 90);
                crowd.neighbour(ctx, water.way, water.age > 1.4, places.list[level.place % places.list.length], time);
                ctx.restore();
                if (water.age < 1.7) bubble(at[0] + water.way * 30, at[1] - 128, words.water || '!', 20);
                if (water.at !== null && !water.fallen) {
                    ctx.strokeStyle = '#7cc4ff'; ctx.lineWidth = 4; ctx.setLineDash([9, 7]); ctx.lineDashOffset = -time * 40;
                    ctx.beginPath(); ctx.ellipse(water.at, GROUND + 6, 58, 13, 0, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
                    const t = (water.age - 1.7) / 0.6;
                    if (t > 0) for (let i = 0; i < 9; i++) { const q = clamp(t - i * 0.035, 0, 1), x = at[0] + water.way * 40 + (water.at - at[0] - water.way * 40) * q, y = at[1] - 30 + (GROUND - at[1] + 30) * q * q - 70 * 4 * q * (1 - q) * 0.5; ctx.fillStyle = i % 2 ? '#a9d8ff' : '#5fb0ff'; ctx.beginPath(); ctx.arc(x, y, 15 - i, 0, TAU); ctx.fill(); }
                }
            }
            const head1 = function () { return flights.length ? [flights[0].x, flights[0].y] : jex ? head() : flashes.length ? [flashes[0].x, flashes[0].y] : hand(); };
            const lookAt = function (x, y, at) { const dx = at[0] - x, dy = at[1] - y, far = Math.max(60, Math.hypot(dx, dy)); return [dx / far, dy / far]; };
            const near = function (x) { return clamp(1 - Math.abs(x - night.kid.x) / 420, 0, 1) * (jex ? 0.3 + fired * 0.7 : 0.05) + (flashes.length ? 0.25 : 0); };
            const side1 = art.sideOf(W), town = places.list[level.place % places.list.length], hot = head1();
            const watchers = [[side1 + 14, 'girl', 1, 0.62], [W - side1 - 12, 'boy', 2, 0.66], [W - side1 - 54, 'girl', 3, 0.54]];
            watchers.forEach(function (one, i) {
                const glad = night.joy > 0, x = one[0];
                ctx.save(); ctx.translate(x, GROUND + 4); ctx.scale(one[3], one[3]);
                crowd.figure(ctx, { place: town, who: one[1], look: one[2], glow: 0.18 + near(x) * 0.82, hop: glad ? Math.abs(Math.sin(time * 9 + i * 1.3)) * 30 : 0, up: glad ? 0.5 + 0.5 * Math.sin(time * 1.7 + i) : 0, eyes: lookAt(x, GROUND - 75, hot), mood: glad ? 'happy' : fired > 0.75 ? 'wow' : 'calm', blink: (time * 0.31 + i * 0.37) % 1 < 0.035 });
                ctx.restore();
            });
            if (night.nafar) { ctx.save(); ctx.translate(night.nafar.x, GROUND + 6); ctx.scale(night.nafar.way * TALL, TALL); crowd.nafar(ctx, { place: town, step: night.nafar.step, blowing: night.nafar.blow > 0 && !night.nafar.done, glow: 0.2 + near(night.nafar.x) * 0.8 }); ctx.restore(); }
            if (night.cat) {
                const c = night.cat, x = c.x - c.way * 38;
                ctx.save(); ctx.translate(c.x, GROUND + 5); ctx.scale(c.way, 1); crowd.cat(ctx, c.step, 0.25 + near(c.x) * 0.75); ctx.restore();
                if (c.lit) { ctx.globalCompositeOperation = 'lighter'; put(ctx, glow('#ffb52e'), x, GROUND - 48, 0.9); ctx.globalCompositeOperation = 'source-over'; }
                ctx.save(); ctx.translate(x, GROUND - 58 + Math.sin(c.step) * 2); ctx.scale(0.62, 0.62); art.lantern(ctx, '#ffb52e', c.lit); ctx.restore();
            }
            const at = hand();
            if (night.cheer > 0) bubble(watchers[night.who][0] + (night.who ? -30 : 30), GROUND - 168, night.shout, 20);

            // Light over everything
            ctx.globalCompositeOperation = 'lighter';
            ctx.imageSmoothingEnabled = true;
            ctx.globalAlpha = options.calm ? 0.3 : 0.62;
            ctx.drawImage(bloom, 0, 0, W, H);
            ctx.globalAlpha = 1;
            ctx.drawImage(trail, 0, 0, W, H);
            flights.forEach(function (f) { put(ctx, glow(FIRE[f.fire][1]), f.x, f.y, 0.9); });
            ctx.globalCompositeOperation = 'source-over';
            flights.forEach(function (f) { art.jex(ctx, null, [f.x, f.y], { r: 9, colors: FIRE[f.fire], heat: f.strength, time: time, tail: f.tail }); });

            // Fast, the jex passes behind the player, whose face is always seen; slow, it hangs in front
            const wheel = jex && jex.speed > 5;
            if (wheel) burning(ctx, at, fired);
            child(ctx, { step: night.kid.step, glow: 0.55 + fired * 0.45 * flicker, hop: night.joy > 0.2 && !pointer.on ? Math.abs(Math.sin(time * 9)) * 12 : 0, sway: jex && jex.speed > 3 ? Math.cos(jex.angle) * (0.4 + fired) : 0, eyes: lookAt(at[0] + ASIDE, HAND + 60, hot), mood: night.wet > 0 ? 'wet' : fired > 0.85 ? 'wow' : fired > 0.3 || night.joy > 0.2 ? 'happy' : 'calm', blink: (time * 0.27) % 1 < 0.03 });
            if (!wheel) burning(ctx, at, fired);
            drops.forEach(function (d) { ctx.globalAlpha = d.smoke ? d.life * 0.25 : 0.9; ctx.fillStyle = d.smoke ? '#c9ccdf' : '#8fcaff'; ctx.beginPath(); ctx.arc(d.x, d.y, d.smoke ? 16 - d.life * 7 : 3.6, 0, TAU); ctx.fill(); });
            ctx.globalAlpha = 1;
            if (level.wind && !options.calm) {
                ctx.strokeStyle = 'rgba(210,215,255,.22)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
                for (let i = 0; i < 9; i++) { const x = ((time * level.wind * 300 + i * 397) % (W + 200) + W + 200) % (W + 200) - 100, y = 150 + (i * 191) % 600; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 30, y - 7, x + 62, y); ctx.stroke(); }
            }

            // Snow in the mountains, rose petals in the valley, sand in the desert
            const air = options.calm ? null : places.air(level.place);
            if (air) for (let i = 0; i < 30; i++) {
                const fall = air === 'sand' ? 14 : 34 + i % 5 * 11, drift = air === 'sand' ? 130 + i % 7 * 30 : 16 + level.wind * 80, sway = Math.sin(time * 1.1 + i) * 16;
                const x = ((i * 379 + time * drift + sway) % (W + 40) + W + 40) % (W + 40) - 20, y = (i * 211 + time * fall) % (GROUND + 40) + (air === 'sand' ? 420 : 0);
                if (y > GROUND + 30) continue;
                ctx.fillStyle = air === 'snow' ? 'rgba(255,255,255,.75)' : air === 'petals' ? ['#ff9fc0', '#ff7fae', '#ffc2d6'][i % 3] : 'rgba(255,205,150,.4)';
                ctx.beginPath();
                if (air === 'petals') ctx.ellipse(x, y, 5.5, 3, time + i, 0, TAU); else if (air === 'sand') ctx.ellipse(x, y, 7, 1, 0, 0, TAU); else ctx.arc(x, y, 1.6 + i % 3 * 0.8, 0, TAU);
                ctx.fill();
            }

            // Power around the hand, and the place where it will burst
            if (jex && pointer.on && night.state === 'play' && !options.demo) {
                const strength = power(), ready = strength >= 0.2;
                ctx.lineWidth = 7; ctx.lineCap = 'round';
                ctx.strokeStyle = 'rgba(255,255,255,.16)'; ctx.beginPath(); ctx.arc(at[0], at[1], 34, 0, TAU); ctx.stroke();
                ctx.strokeStyle = strength > 0.85 ? '#fff' : ready ? '#ffd35a' : '#ff9a4a'; ctx.beginPath(); ctx.arc(at[0], at[1], 34, -Math.PI / 2, -Math.PI / 2 + TAU * strength); ctx.stroke();
                if (ready && aims()) {
                    const goal1 = target(), far = Math.max(1, Math.hypot(goal1[0] - at[0], goal1[1] - at[1])), go = Math.min(far, 210 + strength * 520) / far, x = at[0] + (goal1[0] - at[0]) * go, y = clamp(at[1] + (goal1[1] - at[1]) * go, 78, HAND + 60);
                    ctx.strokeStyle = 'rgba(255,255,255,.65)'; ctx.lineWidth = 2.5; ctx.setLineDash([8, 9]);
                    ctx.beginPath(); ctx.arc(x, y, 74 + strength * 98, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
                }
            }
            if (night.hint > 0.02) drawHint();
            texts.forEach(function (item) {
                const grow = Math.min(1, item.age * 7), y = item.y - item.age * 46;
                ctx.globalAlpha = clamp((1.3 - item.age) * 2.4, 0, 1);
                ctx.font = '700 ' + item.size * (0.6 + 0.4 * grow) + 'px "El Messiri", Cairo, sans-serif';
                ctx.textAlign = 'center';
                const w = ctx.measureText(item.text).width, x = clamp(item.x, w / 2 + 10, W - w / 2 - 10);
                ctx.lineWidth = 7; ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(8,8,34,.75)'; ctx.strokeText(item.text, x, Math.max(80, y));
                ctx.fillStyle = item.color; ctx.fillText(item.text, x, Math.max(80, y));
            });
            ctx.globalAlpha = 1;
        }
        function loop(now) {
            frame = requestAnimationFrame(loop);
            if (paused || !night || !canvas.width) { last = 0; return; }
            if (options.demo && last && now - last < 30) return;
            const real = last ? (now - last) / 1000 : 0.016, dt = clamp(real, 0.001, 0.034);
            last = now;
            // Fewer sparks when the device cannot follow
            slow += ((real > 0.026 && !options.demo ? 1 : 0) - slow) * 0.03;
            if (slow > 0.6 && quality > 0.4) { quality -= 0.1; slow = 0.2; }
            step(dt);
            if (night) draw(dt);
        }

        /* ---------- A picture of the night: all the sparks together, as with a long exposure ---------- */
        // below: more room under the street for the words, in pixels
        function photo(target, width, below) {
            const wide = Math.min(W, 780), x = clamp(night.kid.x - wide / 2, 0, W - wide), top = 46, tall = 840, k = width / wide;
            target.width = width;
            target.height = Math.round(tall * k) + (below || 0);
            const c = target.getContext('2d');
            c.fillStyle = '#080922';
            c.fillRect(0, 0, target.width, target.height);
            c.setTransform(k, 0, 0, k, -x * k, -top * k);
            c.imageSmoothingQuality = 'high';
            c.drawImage(dark, 0, 0, W, H);
            c.globalAlpha = 0.5;
            c.drawImage(warm, 0, 0, W, H);
            c.globalAlpha = 1;
            night.lanterns.forEach(function (item) {
                if (item.lit) { c.globalCompositeOperation = 'lighter'; put(c, glow(item.color), item.x, item.y + 44, 1.4); c.globalCompositeOperation = 'source-over'; }
                c.save(); c.translate(item.x, item.y); art.lantern(c, item.color, Boolean(item.lit)); c.restore();
            });
            child(c, { glow: 1, mood: 'happy', eyes: [-0.5, 0.1] });
            const from = hand();
            put(c, glow(palette()[2]), from[0] - 60, from[1] + 70, 0.85);
            art.jex(c, from, [from[0] - 60, from[1] + 70], { r: 12, colors: palette(), heat: 0.4 });
            c.globalCompositeOperation = 'lighter';
            c.filter = 'blur(' + Math.round(6 * k) + 'px)';
            c.globalAlpha = 0.6;
            c.drawImage(memory, 0, 0, W, H);
            c.filter = 'none';
            c.globalAlpha = 1;
            c.drawImage(memory, 0, 0, W, H);
            c.globalCompositeOperation = 'source-over';
        }

        /* ---------- Plays alone: the picture before the game, the keyboard, and the tests ---------- */
        // The place where a burst would light the most lanterns
        function goal() {
            const list = night.lanterns.filter(function (item) { return !item.lit; });
            let best = null, most1 = -1;
            list.forEach(function (item) {
                const near = list.filter(function (other) { return Math.hypot(other.x - item.x, other.y - item.y) < 150; }), count = near.length + item.y / 4000;
                if (count > most1) { most1 = count; best = [near.reduce(function (sum, one) { return sum + one.x; }, 0) / near.length, near.reduce(function (sum, one) { return sum + one.y + 40; }, 0) / near.length]; }
            });
            return best || [W * rnd(0.3, 0.7), rnd(120, 380)];
        }
        // skill: 0 to 1. The bot turns, aims with an error, and lets go
        function bot(skill) {
            let aim = null, wanted = 0.8, rest = 0;
            pointer.bot = skill === false ? null : function (dt) {
                rest -= dt;
                if (!night.jex || rest > 0 || night.state === 'over') return;
                if (!aim) { const at = goal(), miss = (1 - skill) * 150; aim = [clamp(at[0] + rnd(-miss, miss), 40, W - 40), clamp(at[1] + rnd(-miss, miss), 80, 700)]; wanted = clamp(rnd(0.45, 0.75) + skill * 0.3, 0.3, 0.97); pointer.on = true; pointer.held = 0; pointer.turn = null; pointer.path = []; pointer.mean = night.kid.x; }
                const turn = night.time * 13;
                pointer.x = aim[0] + Math.cos(turn) * 12; pointer.y = aim[1] + Math.sin(turn) * 12;
                pointer.swirl = 13;
                if (night.water && night.water.at !== null && !night.water.fallen && Math.random() < skill * 0.3) pointer.x = night.water.at + (night.water.at > W / 2 ? -160 : 160);
                if (power() >= wanted && Math.abs(night.kid.x - clamp(aim[0], low(), high())) < 130 + (1 - skill) * 100) { pointer.x = aim[0]; pointer.y = aim[1]; up(); aim = null; rest = rnd(0.3, 0.8); }
            };
        }
        function key(name, on) {
            if (!night) return;
            if (name === 'left' || name === 'right') { pointer.keys = on ? (name === 'left' ? -1 : 1) : 0; return; }
            if (on && !pointer.on) { const at = goal(); pointer.auto = true; down(at[0] / H * canvas.clientHeight, at[1] / H * canvas.clientHeight); } else if (!on && pointer.on && pointer.auto) { const at = goal(); pointer.auto = false; pointer.path = []; pointer.x = at[0]; pointer.y = at[1]; up(); }
        }

        resize();
        return {
            play: play, resize: resize, down: down, move: move, up: up, key: key, photo: photo, state: state, step: step, bot: bot, event: event,
            pause: function (on) { paused = on; if (on) hear('fizz', 0, 0); },
            color: function (name) { if (level) level.color = name; },
            // The boy or the girl, chosen when the street is already there
            dress: function (who) { if (level) { level.who = who; draw(0.016); } },
            stop: function () { cancelAnimationFrame(frame); frame = 0; night = null; hear('fizz', 0, 0); },
            burst: burst,
            // For the tests: a lot of time at once, without drawing
            run: function (seconds) { for (let t = 0; t < seconds && night.state !== 'over'; t += 1 / 60) step(1 / 60); return state(); },
            lanterns: function () { return night.lanterns.map(function (item) { return [item.x, item.y, Boolean(item.lit), item.kind]; }); }
        };
    };
    window.RamadanSparks.colors = FIRE;
}());
