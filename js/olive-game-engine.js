/* Engine of the olive game: size of the screen, time, finger, keyboard, small flying things, and the first step, the old tree that is ticklish.
   OliveGame(canvas, options) plays one step at a time: tree, toss, ride, mill, jar (js/olive-game-steps.js).
   options: { calm, touch, words, sound: { name: function }, on: function (name, value) } */
(function () {
    'use strict';

    const A = window.OliveGameArt, TAU = Math.PI * 2, clamp = A.clamp, mix = A.mix;
    const rnd = function (from, to) { return from + Math.random() * (to - from); };
    const pick = function (list) { return list[Math.floor(Math.random() * list.length)]; };

    window.OliveGameSteps = window.OliveGameSteps || {};
    window.OliveGame = function (canvas, options) {
        const ctx = canvas.getContext('2d'), words = options.words || {};
        let step = null, frame = 0, last = 0, paused = false, quality = 1, slow = 0, ended = false, painted = 0;
        // Everything the steps share
        const S = {
            W: 900, H: 900, unit: 1, k: 1, time: 0, game: null, place: null, strips: null, olives: null, calm: options.calm, words: words,
            people: window.RamadanGamePeople.cast(), bits: [], texts: [], rnd: rnd, pick: pick, shake: 0,
            hear: function (name, a, b, c) { if (options.sound && options.sound[name]) options.sound[name](a, b, c); },
            tell: function (name, value) { if (options.on) options.on(name, value); },
            // A few words in the air
            text: function (x, y, text, color, size) { if (text) S.texts.push({ x: x, y: y, text: text, color: color || '#ffffff', size: size || 34, age: 0 }); },
            // Leaves, drops, stars: { x, y, vx, vy, g, life, turn, spin, draw: function (ctx) }
            bit: function (one) { if (S.bits.length < 260) S.bits.push(Object.assign({ age: 0, life: 1.4, vx: 0, vy: 0, g: 900, turn: 0, spin: 0, drag: 0 }, one)); },
            leaves: function (x, y, count, vx, vy) { for (let i = 0; i < count; i++) { const color = pick(A.LEAVES), long = rnd(18, 30); S.bit({ x: x + rnd(-30, 30), y: y + rnd(-26, 26), vx: (vx || 0) + rnd(-90, 90), vy: (vy || 0) + rnd(-120, 40), g: 260, drag: 1.6, life: rnd(1.4, 2.4), turn: rnd(0, TAU), spin: rnd(-5, 5), draw: function (c) { A.leaf(c, long, color, 'rgba(40,64,30,.4)'); } }); } },
            stars: function (x, y, count, color) { for (let i = 0; i < count; i++) { const a = i * TAU / count, size = rnd(4, 8); S.bit({ x: x, y: y, vx: Math.cos(a) * rnd(120, 260), vy: Math.sin(a) * rnd(120, 260), g: 200, drag: 2, life: 0.8, spin: 4, draw: function (c) { window.RamadanGameArt.star(c, 0, 0, size, color || '#ffd34a'); } }); } },
            confetti: function (count) { for (let i = 0; i < count; i++) { const color = pick(['#e5392f', '#ffb52e', '#2f9a5a', '#2f7fd0', '#e8609a', '#ffffff']), w = rnd(7, 13); S.bit({ x: rnd(0, S.W), y: rnd(-S.H * 0.5, -10), vx: rnd(-30, 30), vy: rnd(60, 200), g: 90, drag: 0.4, life: 5, turn: rnd(0, 6), spin: rnd(-6, 6), draw: function (c) { c.fillStyle = color; c.fillRect(-w / 2, -w / 3, w, w * 0.66); } }); } },
            // A person of the town. o as in js/ramadan-game-people.js
            person: function (c, x, y, size, o) { c.save(); c.translate(x, y); c.scale(size, Math.abs(size)); c.fillStyle = 'rgba(40,15,30,.22)'; if (!o.seated && !o.noShade) { c.beginPath(); c.ellipse(0, 0, 34, 6, 0, 0, TAU); c.fill(); } S.people.figure(c, Object.assign({ place: S.place.town, who: S.game.who, look: S.game.look || 0, glow: 1, mood: 'happy', eyes: [0, 0], blink: blinks(o.look || 0) }, o)); c.restore(); }
        };
        const blinks = function (n) { return (S.time * 0.9 + n * 1.37) % 3.6 < 0.13; };
        S.blinks = blinks;

        function resize() {
            const w = canvas.clientWidth, h = canvas.clientHeight;
            if (!w || !h) return;
            const wide = step ? step.wide || 0 : 0, before = S.W;
            S.unit = h / 900;
            if (w / S.unit < wide) S.unit = w / wide;
            S.W = w / S.unit;
            S.H = h / S.unit;
            const k = Math.min(window.devicePixelRatio || 1, 2) * quality;
            canvas.width = Math.round(w * k);
            canvas.height = Math.round(h * k);
            S.k = k * S.unit;
            if (step) { S.strips = strips(); step.layout(before); }
            if (paused && step) draw(0);
        }
        // The landscape of a town is painted once
        let made = null;
        const strips = function () { const key = S.place.id + Math.round(S.k * 10); if (!made || made.key !== key) { made = { key: key, strips: A.land(S.place, S.k) }; S.olives = A.olives(Math.max(0.6, S.k)); } return made.strips; };

        /* game: { place: index, who, look, kg, easy, free, seed, bot } */
        function play(name, game) {
            S.game = Object.assign({ place: 0, who: 'boy', look: 0, kg: 60, easy: false, free: false }, game);
            S.place = A.places[S.game.place % A.places.length];
            S.time = 0;
            S.bits = [];
            S.texts = [];
            ended = false;
            main = null;
            step = null;
            S.people.clear();
            const next = window.OliveGameSteps[name](S);
            next.name = name;
            step = next;
            resize();
            if (next.begin) next.begin();
            last = 0;
            if (!frame) frame = requestAnimationFrame(loop);
            S.tell('change', state());
        }
        const state = function () { return step && Object.assign({ step: step.name, place: S.game.place, ended: ended }, step.state()); };
        function update(dt) {
            S.time += dt;
            if (robot) robot(dt);
            step.update(dt);
            for (let i = S.bits.length - 1; i >= 0; i--) {
                const b = S.bits[i], hold = Math.exp(-b.drag * dt);
                b.age += dt;
                if (b.age > b.life) { S.bits.splice(i, 1); continue; }
                b.vx *= hold; b.vy = b.vy * hold + b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.turn += b.spin * dt;
            }
            for (let i = S.texts.length - 1; i >= 0; i--) { S.texts[i].age += dt; if (S.texts[i].age > 1.3) S.texts.splice(i, 1); }
            S.shake = Math.max(0, S.shake - dt * 2.4);
            if (!ended && step.done()) { ended = true; S.tell('end', step.result()); }
        }
        function draw() {
            ctx.setTransform(S.k, 0, 0, S.k, 0, 0);
            ctx.globalAlpha = 1;
            if (S.shake && !S.calm) ctx.translate(Math.sin(S.time * 70) * S.shake * 7, Math.cos(S.time * 61) * S.shake * 5);
            step.draw(ctx);
            S.bits.forEach(function (b) { ctx.save(); ctx.globalAlpha = Math.min(1, (b.life - b.age) * 3); ctx.translate(b.x, b.y); ctx.rotate(b.turn); b.draw(ctx); ctx.restore(); });
            ctx.textAlign = 'center';
            ctx.lineJoin = 'round';
            S.texts.forEach(function (one) {
                const grow = Math.min(1, one.age * 8), size = one.size * (0.6 + 0.4 * grow);
                ctx.font = '700 ' + size + 'px "El Messiri", Cairo, sans-serif';
                ctx.globalAlpha = clamp((1.3 - one.age) * 2.6, 0, 1);
                const half = ctx.measureText(one.text).width / 2 + 8, x = clamp(one.x, half, Math.max(half, S.W - half)), y = one.y - one.age * 52;
                ctx.lineWidth = size * 0.2; ctx.strokeStyle = '#1d1233'; ctx.strokeText(one.text, x, y);
                ctx.fillStyle = one.color; ctx.fillText(one.text, x, y);
            });
            ctx.globalAlpha = 1;
        }
        function loop(now) {
            frame = requestAnimationFrame(loop);
            if (!step) return;
            const gap = last ? (now - last) / 1000 : 0.016;
            last = now;
            if (paused) return;
            // A slow device gets a picture with fewer points
            if (gap > 0.028 && gap < 0.5) slow += gap; else slow = Math.max(0, slow - gap * 0.5);
            if (slow > 1.2 && quality > 0.5) { quality -= 0.15; slow = 0; resize(); }
            update(Math.min(0.05, gap));
            if (!step) return;
            draw();
            painted += gap;
            if (painted > 0.12) { painted = 0; S.tell('change', state()); }
        }

        /* ---------- Finger, mouse, keyboard, and the robot of the tests ---------- */
        const at = function (x, y) { return [x / S.unit, y / S.unit]; };
        let robot = null, main = null;
        // id: number of the finger. Only the tree is played with several fingers: one for the cane, one for the basket. Elsewhere the first finger counts
        const down = function (x, y, id) {
            if (!step || paused || robot || ended) return;
            const p = at(x, y);
            if (!step.fingers) { if (main !== null) return; main = id || 0; }
            if (step.down) step.down(p[0], p[1], id || 0);
        };
        const move = function (x, y, id) { if (!step || paused || robot || ended || (!step.fingers && main !== null && main !== (id || 0))) return; const p = at(x, y); if (step.move) step.move(p[0], p[1], id || 0); };
        const up = function (id) { if (!step || (!step.fingers && main !== (id || 0))) return; main = null; if (step.up && !robot) step.up(id || 0); };
        resize();
        return {
            play: play, state: state, resize: resize, down: down, move: move, up: up,
            key: function (name, on) { if (step && !paused && !robot && !ended && step.key) step.key(name, on); },
            pause: function (on) { paused = on; last = 0; if (on) S.hear('quiet'); else if (step) S.hear('noisy'); },
            stop: function () { cancelAnimationFrame(frame); frame = 0; step = null; S.hear('quiet'); },
            dress: function (who, look) { if (S.game) { S.game.who = who; if (look !== undefined) S.game.look = look; if (step) draw(); } },
            bot: function (skill) { robot = skill === false ? null : function (dt) { if (step.bot && !ended) step.bot(dt, skill === undefined ? 1 : skill); }; },
            // For the tests: a lot of time at once, without drawing
            run: function (seconds) { for (let t = 0; t < seconds && step && !ended; t += 1 / 60) update(1 / 60); return state(); },
            stage: S, step: function () { return step; }, redraw: function () { if (step) draw(); },
            photo: function (target, width, game, below) { window.OliveGameSteps.photo(S, target, width, game, below); }
        };
    };

    /* ---------- First step: the old olive tree. He is ticklish: when the cane tickles his branches he laughs, and the olives fall ---------- */
    // Where the bunches of leaves are, from -1 to 1 across the tree, and height over the ground
    const SPOTS = [[-0.92, 330], [0.92, 330], [-0.42, 408], [0.42, 408], [-1.02, 470], [0, 478], [1.02, 470], [-0.52, 555], [0.52, 555], [-0.88, 622], [0, 636], [0.88, 622]];
    const DAY = 72, REACH = 640;
    window.OliveGameSteps.tree = function (S) {
        const game = S.game, guests = game.free ? [] : S.place.guests, free = game.free;
        const kid = { x: 100, step: 0, hop: 0, vy: 0, side: -1, mood: 'happy' }, tip = { x: 200, y: 500, vx: 0, vy: 0 }, aim = { x: 200, y: 500, on: false }, keys = {};
        const bunches = SPOTS.map(function (spot, i) { return { i: i, u: spot[0], up: spot[1], turn: 0, spin: 0, work: 0, rest: 0, sore: 0, list: [], picture: i % 4 }; });
        const falling = [], lying = [], heap = new Float32Array(64), actors = [];
        let cx = 450, half = 300, size = 1, ground = 800, total = 0, laugh = 0, laughing = 0, ouch = 0, sneeze = 0, tickle = 0, rested = 0, over = 0, kg = 0, back = null, trunk = null, leaves = [], kidSize = 1.25, gust = 0, gustWay = 1, busy = 0, bend = 0, bendTo = 0, thanked = false, late = 0, hinted = 0;
        const events = [], easy = game.easy || free, demo = Boolean(game.demo);
        // The basket under the tree. want: where the finger is, count: olives inside, away: the full basket goes out of the picture and comes back empty
        const FULL = 24, basket = { x: 500, want: 500, vx: 0, held: false, known: false, count: 0, dip: 0, run: 0, last: -9, away: 0, size: 1.6 }, hands = window.RamadanGamePeople.looks(S.place.town, game.who === 'girl' ? 'boy' : 'girl', 1);
        const rim = function () { return { x: basket.x, y: ground + 74 - 45 * basket.size, half: 38 * basket.size }; };
        // The tea at the side gives strength for a while
        let strong = 0;
        const tea = window.OliveGameTea(S, function () { strong = 10; laugh = Math.min(0.97, laugh + 0.35); kid.vy = 380; });

        function fillTree() {
            bunches.forEach(function (b) {
                const count = free ? 11 : 14;
                b.list = Array.from({ length: count }, function (none, n) {
                    const a = n * 2.4 + b.i, far = 0.35 + 0.6 * ((n * 0.37 + b.i * 0.21) % 1), dice = Math.random();
                    return { x: Math.cos(a) * far * 82, y: Math.sin(a) * far * 62 + 12, kind: dice < 0.5 ? 'black' : dice < 0.8 ? 'turning' : 'green', hits: 0 };
                });
                total += b.list.length;
            });
            if (guests.indexOf('gold') >= 0 || free) bunches[10].list[0] = { x: 0, y: 26, kind: 'gold', hits: 0 };
        }
        fillTree();
        if (guests.indexOf('nest') >= 0) bunches[3].nest = { fright: 0, calls: 0 };
        if (guests.indexOf('cat') >= 0) bunches[2].cat = { hits: 0 };
        if (guests.indexOf('chameleon') >= 0) bunches[7].chameleon = { found: 0 };
        if (guests.indexOf('birds') >= 0) [15, 42].forEach(function (time) { events.push([time, 'birds']); });
        if (guests.indexOf('goat') >= 0) [18, 46].forEach(function (time) { events.push([time, 'goat']); });
        if (guests.indexOf('wind') >= 0) [10, 27, 45, 60].forEach(function (time) { events.push([time, 'wind']); });
        if (free) [20, 45, 70, 100].forEach(function (time, i) { events.push([time, ['birds', 'goat', 'wind', 'birds'][i]]); });

        const place = function (b) { b.x = cx + b.u * half; b.y = ground - b.up; };
        function layout(before) {
            const tree = clamp(S.W * (S.W < 700 ? 1 : 0.62), 380, 880);
            size = clamp(tree / 560, 1, 1.45);
            half = tree / 2 - 84 * size;
            ground = S.H - 104;
            cx = S.W / 2;
            kidSize = S.W < 700 ? 1.22 : 1.4;
            basket.size = (S.W < 700 ? 1.6 : 1.95) * (easy ? 1.2 : 1);
            // Grandfather and his tea sit on the right
            if (S.W < 700) tea.layout(S.W - 44, ground - 2, 0.86); else tea.layout(Math.min(S.W - 62, cx + Math.max(half + 170, 330)), ground + 12, 1.12);
            bunches.forEach(place);
            if (before && before !== S.W) { const part = S.W / before; [kid, tip, aim].forEach(function (one) { one.x *= part; }); falling.concat(lying).forEach(function (one) { one.x *= part; }); basket.x *= part; basket.want *= part; }
            leaves = [0, 1, 2, 3].map(function (n) { return A.bunch(n * 7 + 3, S.k * size * 0.9); });
            const dark = A.bunch(31, S.k * size * 0.7, true);
            trunk = A.trunk(S.k);
            back = A.picture([0, 0, S.W, S.H], S.k, function (p, c) {
                A.scenery(c, S.strips, S.W, ground - 28, (S.strips.seat - S.W * (S.W < 700 ? 0.5 : 0.2)) / 0.28);
                A.soil(c, S.place, S.W, ground - 28, S.H, 0);
                c.fillStyle = 'rgba(50,20,40,.2)';
                c.beginPath(); c.ellipse(cx, ground + 34, tree * 0.52, 44, 0, 0, TAU); c.fill();
                A.net(c, cx, Math.min(S.W * 1.04, tree * 1.08), ground + 14);
                SPOTS.forEach(function (spot, n) { c.save(); c.translate(cx + spot[0] * half * 0.86 + (n % 2 ? 30 : -30), ground - spot[1] + 34); c.scale(size * 1.08, size * 1.05); dark.put(c, 0, 0); c.restore(); });
                [[-0.3, 500], [0.3, 500], [0, 400]].forEach(function (spot) { c.save(); c.translate(cx + spot[0] * half, ground - spot[1]); c.scale(size * 1.2, size * 1.1); dark.put(c, 0, 0); c.restore(); });
            });
        }
        const remaining = function () { return bunches.reduce(function (sum, b) { return sum + b.list.length; }, 0); };

        /* ---------- Olives that fall ---------- */
        function drop(b, one, vx) {
            b.list.splice(b.list.indexOf(one), 1);
            const c = Math.cos(b.turn), s = Math.sin(b.turn);
            falling.push({ x: b.x + (one.x * c - one.y * s) * size, y: b.y + (one.x * s + one.y * c) * size, vx: vx + S.rnd(-60, 60), vy: S.rnd(-120, 40), kind: one.kind, turn: 0, spin: S.rnd(-7, 7), row: S.rnd(0, 40), jumps: 0 });
            if (one.kind === 'gold') { S.hear('gold'); S.tell('gold'); S.text(b.x, b.y, S.words.gold, '#ffd34a', 40); }
        }
        const column = function (x) { return clamp(Math.floor((x - cx + half * 1.3) / (half * 2.6) * 64), 0, 63); };
        // An olive in the basket, caught in the air or gathered on the net
        function inside(o) {
            basket.count++;
            basket.dip = 1;
            if (basket.count < FULL || basket.away) return;
            const at = rim();
            basket.away = 0.01;
            kg += 5;
            S.hear('gift'); S.tell('full'); S.text(at.x, at.y - 60, S.words.full, '#ffd34a', 40); S.stars(at.x, at.y, 14);
        }
        function gather(dt) {
            if (keys.low) basket.want += ((keys.right ? 1 : 0) - (keys.left ? 1 : 0)) * 700 * dt;
            // For the little ones, the basket goes alone to the olives
            else if (easy && !basket.held && falling.length) { const low = falling.reduce(function (a, b) { return b.y > a.y ? b : a; }); basket.want += clamp(low.x - basket.want, -190 * dt, 190 * dt); }
            basket.want = clamp(basket.want, 58, S.W - 58);
            const from = basket.x;
            basket.x += (basket.want - basket.x) * Math.min(1, dt * 15);
            basket.vx = (basket.x - from) / dt;
            basket.dip = Math.max(0, basket.dip - dt * 5);
            if (basket.away) { basket.away += dt; if (basket.away > 0.45 && basket.count) basket.count = 0; if (basket.away > 0.9) basket.away = 0; return; }
            // What it passes over on the net goes in too
            if (Math.abs(basket.vx) < 40) return;
            const at = rim();
            for (let i = lying.length - 1, most = 3; i >= 0 && most && !basket.away; i--) {
                const o = lying[i];
                if (Math.abs(o.x - at.x) > at.half) continue;
                lying.splice(i, 1);
                most--;
                heap[column(o.x)] = Math.max(0, heap[column(o.x)] - 2.2);
                S.bit({ x: o.x, y: o.y, vx: (at.x - o.x) * 2 + basket.vx * 0.6, vy: -330, g: 1500, life: 0.36, turn: o.turn, spin: 6, draw: function (c) { S.olives[o.kind].put(c, 0, 0); } });
                S.hear('patter');
                inside(o);
            }
        }
        function caught(o) {
            const at = rim();
            basket.run = S.time - basket.last < 1.1 ? basket.run + 1 : 1;
            basket.last = S.time;
            basket.known = true;
            kg += o.kind === 'gold' ? 10 : 1;
            S.hear('caught', basket.run);
            if (o.kind === 'gold') { S.text(at.x, at.y - 50, '+10 kg', '#ffd34a', 46); S.stars(at.x, at.y, 12); }
            else if (basket.run % 5 === 0) { S.text(at.x, at.y - 40, '×' + basket.run, '#ffd34a', Math.min(64, 34 + basket.run)); S.stars(at.x, at.y, 7); }
            inside(o);
        }
        function fall(dt) {
            const at = rim();
            for (let i = falling.length - 1; i >= 0; i--) {
                const o = falling[i], n = column(o.x), floor = ground + 6 + o.row - Math.min(34, heap[n]);
                // Slow enough to run under them with the basket
                o.vy = Math.min(easy ? 480 : 600, o.vy + 1000 * dt); o.x += o.vx * dt; o.y += o.vy * dt; o.turn += o.spin * dt;
                if (o.x < 16) { o.x = 16; o.vx = Math.abs(o.vx) * 0.5; } if (o.x > S.W - 16) { o.x = S.W - 16; o.vx = -Math.abs(o.vx) * 0.5; }
                if (!basket.away && o.vy > 0 && o.y > at.y - 10 && o.y < at.y + 36 && Math.abs(o.x - at.x) < at.half + 6) { falling.splice(i, 1); caught(o); continue; }
                if (o.y < floor || o.vy < 0) continue;
                if (o.jumps < 1 && o.vy > 300) { o.jumps++; o.y = floor; o.vy *= -0.24; o.vx = o.vx * 0.5 + (cx - o.x) * 0.12; S.hear('patter'); continue; }
                falling.splice(i, 1);
                o.y = floor;
                // The heap spreads around
                heap[n] += 2.2; if (n) heap[n - 1] += 0.9; if (n < 63) heap[n + 1] += 0.9;
                lying.push(o);
                kg += o.kind === 'gold' ? 5 : 0.5;
            }
            lying.sort(function (a, b) { return a.row - b.row; });
        }
        /* ---------- The cane touches a bunch ---------- */
        function strike(b, speed, way, x, y) {
            b.spin += way * clamp(speed / 260, 1.2, 7);
            b.rest = 0.17;
            S.hear('tac', clamp(speed / 2600, 0.2, 1));
            S.leaves(x, y, 1 + Math.floor(speed / 1300), way * 80, 0);
            if (b.nest) {
                b.nest.calls++;
                if (b.nest.fright <= 0) { b.nest.fright = 2.4; laugh = Math.max(0, laugh - 0.25); S.hear('tweet'); S.tell('nest'); S.text(b.x, b.y - 40, S.words.chicks, '#ffe08a', 34); }
                return;
            }
            if (b.cat && !b.cat.gone) { b.cat.hits++; if (b.cat.hits >= 3) { b.cat.gone = true; actors.push({ kind: 'cat', x: b.x, y: b.y - 40, vx: way * 60, vy: -260, step: 0, state: 'fall' }); S.hear('meow'); S.tell('cat'); } }
            if (b.chameleon && !b.chameleon.found) { b.chameleon.found = 0.01; S.hear('gold'); S.tell('chameleon'); S.text(b.x, b.y - 50, S.words.found, '#ffb8e0', 38); falling.push({ x: b.x, y: b.y, vx: 0, vy: -420, kind: 'gold', turn: 0, spin: 5, row: 24, jumps: 0 }); }
            // Too strong, again and again on the same branches: it hurts, and there will be fewer olives next year
            const wild = speed > 3900 && !game.easy && !free;
            b.sore = wild ? b.sore + 1 : Math.max(0, b.sore - 0.5);
            if (b.sore >= 3 && ouch <= 0 && laughing <= 0) {
                b.sore = 0; ouch = 1.3; laugh = Math.max(0, laugh - 0.3); S.shake = 0.5; S.hear('ouch'); S.tell('ouch'); S.text(cx, ground - 200, S.words.ouch, '#ff9d73', 46); S.leaves(b.x, b.y, 12, 0, 0);
                return;
            }
            const chance = { black: 0.15, turning: 0.085, green: 0.035, gold: 0 }, power = clamp(speed / 1500, 0.4, 1.25) * (easy ? 1.5 : 1) * (strong > 0 ? 1.7 : 1) * clamp(half / 260, 0.5, 1);
            let count = 0;
            b.list.slice().forEach(function (o) {
                const near = Math.hypot(b.x + o.x * size - x, b.y + o.y * size - y) < 62 * size ? 1.3 : 0.35;
                if (o.kind === 'gold') { o.hits++; if (o.hits > 2) drop(b, o, way * 90); return; }
                if (Math.random() < chance[o.kind] * power * near) { drop(b, o, way * clamp(speed * 0.08, 20, 160)); count++; }
            });
            laugh = Math.min(1, laugh + 0.006 + count * 0.008);
            if (count >= 3) S.text(x, y - 20, S.words.many ? S.pick(S.words.many) : '', '#ffffff', 36);
            if (laugh >= 1 && laughing <= 0) { laughing = 4.4; laugh = 0; ouch = 0; S.hear('giggle', 4.2); S.tell('laugh'); S.text(cx, ground - 215, S.words.laugh, '#ffd34a', 54); }
        }
        function cane(dt) {
            // The arrows and the space bar move the cane too
            if (keys.down && aim.y > ground - 62) keys.low = true; else if (keys.up) keys.low = false;
            if ((keys.left || keys.right) && !keys.low) { aim.x = clamp(aim.x + (keys.right ? 1 : -1) * 620 * dt, 30, S.W - 30); aim.on = true; }
            if (keys.up || keys.down) aim.y = clamp(aim.y + (keys.down ? 1 : -1) * 560 * dt, 120, ground - 60);
            const swing = keys.turn ? Math.sin(S.time * 17) * 85 : 0, from = [tip.x, tip.y], follow = Math.min(1, dt * 24);
            tip.x += (aim.x + swing - tip.x) * follow;
            tip.y += (aim.y - tip.y) * follow;
            const hands = [kid.x + kid.side * -22, ground + 58 - kid.hop - 84 * kidSize], far = Math.hypot(tip.x - hands[0], tip.y - hands[1]);
            if (far > REACH) { tip.x = hands[0] + (tip.x - hands[0]) * REACH / far; tip.y = hands[1] + (tip.y - hands[1]) * REACH / far; }
            const vx = (tip.x - from[0]) / dt, vy = (tip.y - from[1]) / dt, speed = Math.hypot(vx, vy), moved = speed * dt;
            tip.vx = vx; tip.vy = vy;
            bendTo = clamp(-vx * 0.03, -46, 46);
            bend += (bendTo - bend) * Math.min(1, dt * 13);
            // On a small screen the finger covers less ground: the same gesture must do the same thing
            const force = speed * clamp(S.unit, 0.45, 1) * 1.08;
            bunches.forEach(function (b) {
                b.rest = Math.max(0, b.rest - dt);
                // Closest point of the path of the tip
                const dx = tip.x - from[0], dy = tip.y - from[1], long = dx * dx + dy * dy, t = long ? clamp(((b.x - from[0]) * dx + (b.y - from[1]) * dy) / long, 0, 1) : 0, x = from[0] + dx * t, y = from[1] + dy * t;
                const inside = Math.hypot((x - b.x) / (92 * size), (y - b.y) / (80 * size)) < 1;
                if (!inside || force < 330) { b.work = Math.max(0, b.work - dt * 60); return; }
                b.work += moved;
                if (b.work > 58 && b.rest <= 0) { b.work = 0; strike(b, force, vx < 0 ? -1 : 1, x, y); }
            });
            // The nose
            if (Math.hypot(tip.x - cx, tip.y - (ground - 104)) < 46 && speed > 120 && sneeze <= 0 && rested <= 0) { tickle += moved; if (tickle > 330) { tickle = 0; sneeze = 1.5; rested = 13; S.hear('sneeze'); } } else tickle = Math.max(0, tickle - dt * 60);
        }
        function visitors(dt) {
            while (events.length && S.time > events[0][0]) {
                const name = events.shift()[1];
                if (name === 'birds') { for (let i = 0; i < 5; i++) { const target = bunches[(i * 5 + 1) % 12]; actors.push({ kind: 'bird', x: i % 2 ? S.W + 60 + i * 40 : -60 - i * 40, y: S.rnd(80, 260), to: target, dx: S.rnd(-50, 50) * size, dy: S.rnd(-60, -10) * size, state: 'come', flap: Math.random(), eat: 1.4 }); } S.hear('tweet'); S.tell('birds'); }
                if (name === 'goat') { const way = Math.random() < 0.5 ? 1 : -1; actors.push({ kind: 'goat', x: way > 0 ? -70 : S.W + 70, y: ground + 44, way: way, step: 0, state: 'come', eat: 1 }); S.hear('goat'); S.tell('goat'); }
                if (name === 'wind') { gust = 2.6; gustWay = Math.random() < 0.5 ? 1 : -1; S.hear('whoosh'); S.tell('wind'); }
            }
            if (gust > 0) {
                gust -= dt;
                bunches.forEach(function (b) { b.spin += gustWay * dt * 7; if (Math.random() < dt * 0.55 && b.list.length && !b.nest) { const o = S.pick(b.list); if (o.kind !== 'gold') drop(b, o, gustWay * 190); } });
                if (Math.random() < dt * 26) S.leaves(gustWay > 0 ? S.rnd(-40, S.W * 0.7) : S.rnd(S.W * 0.3, S.W + 40), S.rnd(100, ground - 100), 1, gustWay * 620, 0);
            }
            for (let i = actors.length - 1; i >= 0; i--) {
                const a = actors[i], speed = Math.hypot(tip.vx, tip.vy), near = Math.hypot(tip.x - a.x, tip.y - (a.kind === 'goat' ? a.y - 60 : a.y)) < (a.kind === 'goat' ? 130 : 105) && speed > 160;
                if (a.kind === 'bird') {
                    a.flap = (a.flap + dt * 4.4) % 1;
                    const x = a.to.x + a.dx, y = a.to.y + a.dy, far = Math.hypot(x - a.x, y - a.y);
                    if (a.state === 'come') { a.way = x > a.x ? 1 : -1; a.x += (x - a.x) / far * Math.min(far, 420 * dt); a.y += (y - a.y) / far * Math.min(far, 420 * dt); if (far < 6) a.state = 'eat'; }
                    if (a.state === 'eat') { a.x = x; a.y = y; a.eat -= dt; if (a.eat < 0) { a.eat = 1.7; if (a.to.list.length > 1) { const o = a.to.list[a.to.list.length - 1]; if (o.kind !== 'gold') a.to.list.pop(); } } if (S.time > 60 && Math.random() < dt) a.state = 'go'; }
                    if (a.state !== 'go' && near) { a.state = 'go'; a.scared = true; S.hear('flap'); laugh = Math.min(1, laugh + 0.05); if (!actors.some(function (one) { return one.kind === 'bird' && one.state !== 'go'; })) { S.tell('birds_gone'); S.text(cx, 230, S.words.bravo, '#ffffff', 42); } }
                    if (a.state === 'go') { a.way = a.x > cx ? 1 : -1; a.x += a.way * 520 * dt; a.y -= 300 * dt; if (a.y < -60) actors.splice(i, 1); }
                }
                if (a.kind === 'goat') {
                    if (a.state === 'come') { const x = cx - a.way * half * 0.7; a.step += dt * 9; a.x += a.way * 150 * dt; if ((x - a.x) * a.way < 0) a.state = 'eat'; }
                    if (a.state === 'eat') { a.eat -= dt; if (a.eat < 0) { a.eat = 0.9; if (lying.length) { lying.splice(Math.floor(Math.random() * lying.length), 1); kg = Math.max(0, kg - 0.5); S.hear('munch'); } a.had = (a.had || 0) + 1; if (a.had > 16) { a.state = 'go'; a.vy = 0; a.hop = 0; } } }
                    if (a.state !== 'go' && near) { a.state = 'go'; a.vy = -420; a.hop = 0; S.hear('goat'); S.tell('goat_gone'); S.text(a.x, a.y - 110, S.words.shoo, '#ffffff', 38); }
                    if (a.state === 'go') { a.step += dt * 16; a.x -= a.way * 330 * dt; a.hop = Math.max(0, (a.hop || 0) - a.vy * dt); a.vy += 1500 * dt; if (a.hop <= 0) a.vy = -260; if (a.x < -120 || a.x > S.W + 120) actors.splice(i, 1); }
                }
                if (a.kind === 'cat') {
                    if (a.state === 'fall') { a.vy += 1300 * dt; a.x += a.vx * dt; a.y += a.vy * dt; if (a.y > ground + 30 && a.vy > 0) { a.jumps = (a.jumps || 0) + 1; a.vy = -a.vy * 0.45; S.hear('boing'); if (a.jumps > 2) { a.state = 'run'; a.y = ground + 34; a.way = a.x < cx ? -1 : 1; } } }
                    else { a.step += dt * 15; a.x += a.way * 260 * dt; if (a.x < -80 || a.x > S.W + 80) actors.splice(i, 1); }
                }
            }
        }
        function moods(dt) {
            if (laughing > 0) {
                laughing -= dt;
                bunches.forEach(function (b) { b.spin += Math.sin(S.time * 40 + b.i) * 34 * dt * 6; if (!b.nest && b.list.length && Math.random() < dt * 0.55) { const o = S.pick(b.list); if (o.kind !== 'gold') drop(b, o, S.rnd(-120, 120)); } });
                if (Math.random() < dt * 10) S.leaves(S.rnd(cx - half, cx + half), S.rnd(200, ground - 300), 1, 0, 0);
            } else laugh = Math.max(0, laugh - dt * 0.012);
            ouch = Math.max(0, ouch - dt);
            rested = Math.max(0, rested - dt);
            if (sneeze > 0) {
                const before = sneeze;
                sneeze -= dt;
                if (before > 0.6 && sneeze <= 0.6) {
                    S.shake = 0.8; S.tell('sneeze'); S.text(cx, ground - 180, S.words.sneeze, '#ffffff', 50);
                    S.leaves(cx, ground - 90, 26, 0, -240);
                    bunches.filter(function (b) { return !b.nest; }).sort(function (a, b) { return b.y - a.y; }).slice(0, 6).forEach(function (b) { b.spin += S.rnd(-6, 6); b.list.slice(0, 3).forEach(function (o) { if (o.kind !== 'gold') drop(b, o, S.rnd(-220, 220)); }); });
                    kid.vy = 420;
                }
            }
        }
        function update(dt) {
            cane(dt);
            // The child runs under the cane, never in front of the face for long
            // On a phone the child leaves the place to grandfather when the tea is ready. On a wide screen it never stands in front of him
            const small = S.W < 700, side = aim.x < cx || (small && tea.state().now !== 'warm') ? -1 : 1, near = 104, right = small ? S.W - 46 : tea.state().left - 40, wanted = side < 0 ? clamp(aim.x - 30, 46, Math.max(46, cx - near)) : clamp(aim.x + 30, Math.min(right, cx + near), right), way = clamp(wanted - kid.x, -520 * dt, 520 * dt);
            kid.x += way;
            kid.side = side;
            kid.step = Math.abs(way) > 0.4 ? kid.step + dt * 15 : 0;
            kid.hop = Math.max(0, kid.hop + kid.vy * dt);
            kid.vy = kid.hop > 0 ? kid.vy - 1500 * dt : 0;
            kid.mood = ouch > 0 ? 'wow' : laughing > 0 || falling.length > 3 ? 'happy' : speedy() ? 'happy' : 'calm';
            bunches.forEach(function (b) { b.spin += (-b.turn * 90 - b.spin * 5.5) * dt; b.turn = clamp(b.turn + b.spin * dt * 0.35, -0.24, 0.24); if (b.nest) b.nest.fright = Math.max(0, b.nest.fright - dt); if (b.chameleon && b.chameleon.found) b.chameleon.found += dt; });
            visitors(dt);
            moods(dt);
            strong = Math.max(0, strong - dt);
            tea.update(dt);
            gather(dt);
            fall(dt);
            busy -= dt;
            if (!hinted && S.time > 11 && kg < 3) { hinted = 1; S.tell('hint'); }
            if (free) { if (remaining() < 90) bunches.forEach(function (b) { if (b.list.length < 9 && Math.random() < dt * 0.9) b.list.push({ x: S.rnd(-72, 72), y: S.rnd(-40, 62), kind: S.pick(['black', 'black', 'turning', 'green']), hits: 0, born: S.time }); }); if (lying.length > 260) lying.splice(0, 40); return; }
            const quiet = bunches.find(function (b) { return b.nest; });
            if ((S.time > DAY || remaining() - (quiet ? quiet.list.length : 0) <= 5) && !over) {
                over = 0.01;
                S.hear('party');
                // The mother bird says thank you when nobody touched her nest
                if (quiet && !quiet.nest.calls && !thanked) { thanked = true; S.tell('thanks'); S.text(quiet.x, quiet.y - 60, '+3 kg', '#ffe08a', 44); kg += 3; S.stars(quiet.x, quiet.y - 20, 9); S.hear('tweet'); }
            }
            if (over) { over += dt; late = over; }
        }
        const speedy = function () { return Math.hypot(tip.vx, tip.vy) > 400; };
        const hour = function () { return free ? 0.28 : 0.06 + 0.36 * Math.min(1, S.time / DAY); };

        function draw(ctx) {
            A.sky(ctx, S.W, S.H, hour(), S.time);
            back.put(ctx, 0, 0);
            const p = A.pen(ctx), breath = laughing > 0 ? 1 + Math.sin(S.time * 34) * 0.012 : 1 + Math.sin(S.time * 1.3) * 0.004;
            ctx.save();
            ctx.translate(cx, ground);
            ctx.scale(1, breath);
            trunk.put(ctx, 0, 0);
            const dx = tip.x - cx, dy = tip.y - (ground - 128), far = Math.max(140, Math.hypot(dx, dy));
            A.face(ctx, { look: [dx / far, dy / far], mood: laughing > 0 ? 'laugh' : sneeze > 0 ? 'sneeze' : ouch > 0 ? 'ouch' : 'calm', blink: S.blinks(3), time: S.time });
            ctx.restore();
            bunches.forEach(function (b) {
                ctx.save();
                ctx.translate(b.x, b.y);
                ctx.rotate(b.turn);
                ctx.scale(size * (b.i % 2 ? -1 : 1), size);
                leaves[b.picture].put(ctx, 0, 0);
                ctx.restore();
            });
            bunches.forEach(function (b) {
                ctx.save();
                ctx.translate(b.x, b.y);
                ctx.rotate(b.turn);
                const big = Math.sqrt(size);
                b.list.forEach(function (o) {
                    const grow = o.born ? Math.min(1, (S.time - o.born) * 0.8) : 1;
                    ctx.save();
                    ctx.translate(o.x * size, o.y * size);
                    ctx.rotate(b.turn * -1.6);
                    ctx.strokeStyle = '#3c5231'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, -9 * big); ctx.lineTo(2, -17 * big); ctx.stroke();
                    if (o.kind === 'gold') { ctx.globalAlpha = 0.45 + 0.25 * Math.sin(S.time * 5); p.dot(0, 0, 20, '#fff0a8'); ctx.globalAlpha = 1; }
                    ctx.scale(big * grow * (o.kind === 'gold' ? 1.25 : 1), big * grow * (o.kind === 'gold' ? 1.25 : 1));
                    S.olives[o.kind].put(ctx, 0, 0);
                    ctx.restore();
                });
                if (b.nest) { p.at(0, -46 * size, -b.turn, size * 0.95, function () { A.nest(ctx, S.time, b.nest.fright > 0); if (b.nest.fright <= 0) p.at(-40, -16, 0, 0.9, function () { A.mother(ctx); }); }); }
                if (b.cat && !b.cat.gone) p.at(6, -44 * size, 0.1, size * 0.95, function () { p.both('M-34 4Q-38 -22 -6 -24Q30 -26 32 -4Q30 12 -4 12Q-30 12 -34 4z', '#ef9440'); p.line('M-10 -23q3 6 0 11M0 -24q3 6 0 12M10 -23q3 6 0 11', '#c8662a', 3); p.oval(24, -2, 14, 12, '#ef9440', 2); p.both('M14 -10l2 -12l8 7zM30 -12l6 -9l1 13z', '#ef9440', 1.8); p.line('M17 -2q3 3 6 0M27 -2q3 3 6 0', '#1d1233', 2); p.limb([[-30, 4], [-46, 14, -34, 26]], '#ef9440', 6); p.ctx.font = '700 ' + (18 + 4 * Math.sin(S.time * 2)) + 'px Cairo'; p.ctx.fillStyle = '#fff'; p.ctx.fillText('z z', 44, -26 + Math.sin(S.time * 2) * 4); });
                if (b.chameleon) { const found = b.chameleon.found, color = !found || found > 5 ? mix('#7f9f55', '#6b8a44', 0.5 + 0.5 * Math.sin(S.time)) : ['#e8609a', '#ffb52e', '#35a8e0', '#c8452f', '#8d5bd6'][Math.floor(found * 5) % 5]; p.at(4, -30 * size, 0, size * 0.95, function () { A.chameleon(ctx, color, S.time, found && found < 0.7 ? 60 * Math.sin(found / 0.7 * Math.PI) : 0); }); }
                ctx.restore();
            });
            lying.forEach(function (o) { put(ctx, o, 0.86); });
            tea.draw(ctx);
            falling.forEach(function (o) { put(ctx, o, 1); });
            // The mother bird flies around the head of the child
            const nest = bunches.find(function (b) { return b.nest; });
            if (nest && nest.nest.fright > 0) p.at(kid.x + Math.cos(S.time * 7) * 60, ground - 150 + Math.sin(S.time * 9) * 20, 0, Math.sin(S.time * 7) > 0 ? -1.2 : 1.2, function () { A.mother(ctx, S.time * 3 % 1); });
            actors.forEach(function (a) {
                if (a.kind === 'bird') p.at(a.x, a.y, 0, (a.state === 'eat' ? (a.dx > 0 ? -1 : 1) : a.way) * 1.25, function () { A.starling(ctx, a.state === 'eat' ? undefined : a.flap, a.state === 'eat' && a.eat < 0.5); });
                if (a.kind === 'goat') p.at(a.x, a.y - (a.hop || 0), 0, (a.state === 'go' ? -a.way : a.way) * 1.25, function () { A.goat(ctx, a.step, a.state === 'eat' && Math.sin(S.time * 5) > -0.4); });
                if (a.kind === 'cat') p.at(a.x, a.y, a.state === 'fall' ? S.time * 5 : 0, (a.way || 1) * 1.05, function () { S.people.cat(ctx, a.step, 1); });
            });
            // Someone of the family, when there is room
            if (S.W > 760) { S.person(ctx, cx - Math.min(S.W * 0.44, half + 190), ground + 40, 1.12, { who: S.game.who === 'girl' ? 'boy' : 'girl', look: 1, mood: laughing > 0 ? 'happy' : 'calm', up: laughing > 0 ? 0.5 + 0.5 * Math.sin(S.time * 9) : 0, eyes: [0.7, -0.4], arms: laughing > 0 ? undefined : [null, null] }); if (S.W > 1040) A.basket(ctx, cx - Math.min(S.W * 0.44, half + 190) - 92, ground + 52, 1.3, clamp(kg / 100, 0, 1)); }
            const y = ground + 60, at = [kid.x + kid.side * -22, y - kid.hop - 84 * kidSize], long = Math.hypot(tip.x - at[0], tip.y - at[1]) || 1, ux = (tip.x - at[0]) / long, uy = (tip.y - at[1]) / long, turn = Math.atan2(ux, -uy), local = function (d) { return [(at[0] + ux * d - kid.x) / kidSize, (at[1] + uy * d - y) / kidSize]; };
            const low = local(-15 * kidSize), high = local(17 * kidSize);
            S.person(ctx, kid.x, y, kidSize, {
                step: kid.step, hop: kid.hop / kidSize, mood: kid.mood, sway: clamp(tip.vx / 1400, -0.8, 0.8), eyes: [clamp(ux * 1.2, -1, 1), clamp(uy * 1.1, -1, 0.5)],
                arms: kid.side < 0 ? [{ to: low, turn: turn }, { to: high, turn: turn }] : [{ to: high, turn: turn }, { to: low, turn: turn }],
                hold: function (c) { c.save(); c.scale(1 / kidSize, 1 / kidSize); c.translate(-kid.x, -y); A.cane(c, at, [tip.x, tip.y], bend, Math.min(92, 40 + Math.max(0, REACH - long) * 0.4)); c.restore(); }
            });
            if (strong > 0) { const glow = ctx.createRadialGradient(tip.x, tip.y, 4, tip.x, tip.y, 62); glow.addColorStop(0, 'rgba(255,240,140,' + 0.7 * Math.min(1, strong) + ')'); glow.addColorStop(1, 'rgba(255,240,140,0)'); ctx.fillStyle = glow; ctx.fillRect(tip.x - 64, tip.y - 64, 128, 128); }
            drawBasket(ctx, p);
            // In front of everything: the child can hide the teapot
            if (!tea.hint(ctx)) lesson(ctx);
        }
        // Two hands hold the basket: a brother or a sister, or the second finger of the player
        function drawBasket(ctx, p) {
            const gone = basket.away ? Math.sin(Math.min(1, basket.away / 0.9) * Math.PI) * 190 : 0, y = ground + 74 + gone + basket.dip * 5, wide = 38 * basket.size;
            ctx.save(); ctx.globalAlpha = 0.2; p.oval(basket.x, ground + 78, wide * 0.95, 12, '#2b1030'); ctx.restore();
            p.at(basket.x, y, clamp(basket.vx / 9000, -0.12, 0.12), 1, function () {
                A.basket(ctx, 0, 0, basket.size, Math.min(1, basket.count / FULL), 6);
                [-1, 1].forEach(function (side) { A.bigHand(ctx, side * wide * 0.86, -30 * basket.size, side, hands, 'tray', 0.42 * basket.size, [40, 260]); });
            });
        }
        // Show the gesture until the first olives fall
        const lesson = function (ctx) { if (laughing > 0 && !basket.known && !demo) { A.finger(ctx, basket.x + Math.sin(S.time * 4) * 80, ground + 44, 1.4, true); return; } if (kg < 1.5 && !demo && !aim.on) A.finger(ctx, bunches[2].x + Math.sin(S.time * 8) * 62 * size, bunches[2].y + 20, 1.5, true); };
        const put = function (ctx, o, big) { ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(o.turn); const scale = big * Math.sqrt(size) * (o.kind === 'gold' ? 1.2 : 1); ctx.scale(scale, scale); S.olives[o.kind].put(ctx, 0, 0); ctx.restore(); };

        // The robot of the tests and of the picture before the game
        let goal = null, change = 0;
        // The basket leaves the place to the glasses too
        const pour = function () { if (!tea.serve()) return false; if (S.W < 700) basket.want = Math.min(basket.want, cx - 60); return true; };
        // Which finger holds what: the cane, the basket, or nothing
        const holds = {}, low = function (x, y) { const at = rim(); return y > ground - 34 || Math.hypot(x - at.x, y - at.y - 24) < at.half + 26; };
        const lead = function (what, x, y) { if (what === 'basket') { basket.want = x; basket.known = true; } else if (what === 'cane') { aim.x = x; aim.y = Math.min(y, ground - 40); } };
        return {
            wide: 0, fingers: true, layout: layout, update: update, draw: draw,
            begin: function () { basket.x = basket.want = cx + Math.min(110, half * 0.5); kid.x = cx - 120; aim.x = tip.x = cx - Math.min(130, half * 0.8); aim.y = tip.y = ground - 360; },
            down: function (x, y, id) {
                holds[id] = tea.hit(x, y) ? 'tea' : low(x, y) ? 'basket' : 'cane';
                if (holds[id] === 'tea') pour(); else if (holds[id] === 'cane') aim.on = true; else basket.held = true;
                lead(holds[id], x, y);
            },
            // A mouse that moves without a click leads the basket near the ground, and the cane above
            move: function (x, y, id) { lead(holds[id] || (y > ground - 34 ? 'basket' : 'cane'), x, y); },
            up: function (id) { if (holds[id] === 'cane') aim.on = false; if (holds[id] === 'basket') basket.held = false; delete holds[id]; },
            key: function (name, on) { if (on && name === 'turn' && pour()) return; keys[name] = on; },
            state: function () { return { kg: kg, count: lying.length, basket: basket.count, tea: tea.state().now, left: remaining(), laugh: laughing > 0 ? 1 : laugh, part: free ? 0 : Math.min(1, S.time / DAY), birds: actors.length }; },
            // For the tests
            where: function () { return { cane: [tip.x, tip.y], basket: [basket.x, ground + 30], tea: tea.state().at }; },
            done: function () { return late > 1.8; },
            result: function () { return { kg: Math.max(kg, 20), own: kg, full: total }; },
            bot: function (dt, skill) {
                change -= dt;
                const bird = actors.find(function (a) { return a.state === 'eat'; });
                if (!goal || change < 0) { const list = bunches.filter(function (b) { return !b.nest && b.list.length > 1; }); goal = list.length ? S.pick(list) : bunches[5]; change = S.rnd(0.9, 1.8); }
                // Catch what falls, then gather what lies on the net
                const lowest = falling.length ? falling.reduce(function (a, b) { return b.y > a.y ? b : a; }) : lying.length ? lying[Math.floor(S.time / 1.6) * 7 % lying.length] : null;
                if (lowest) { const pace = (120 + 620 * skill) * dt; basket.want += clamp(lowest.x - basket.want, -pace, pace); }
                if (skill > 0.25 && tea.state().now === 'ready' && tea.state().time > 1.6) pour();
                const target = bird && skill > 0.5 ? { x: bird.x, y: bird.kind === 'goat' ? bird.y - 60 : bird.y } : goal;
                aim.x = target.x + Math.sin(S.time * (9 + skill * 6)) * 95 * size; aim.y = target.y + Math.cos(S.time * 5) * 20;
            }
        };
    };
}());
