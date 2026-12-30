/* The olive game after the tree (js/olive-game-engine.js): toss the olives in the wind, ride the donkey, turn the mill and press, fill the jar and taste.
   Each step: { wide, layout, update, draw, down, move, up, key, state, done, result, bot }. S is what the engine shares */
(function () {
    'use strict';

    const A = window.OliveGameArt, TAU = Math.PI * 2, INK = A.INK, clamp = A.clamp, mix = A.mix, STEPS = window.OliveGameSteps;
    const rnd = function (from, to) { return from + Math.random() * (to - from); };

    /* ---------- Toss: when the wind blows, throw everything in the air. The leaves fly away, the olives come back ---------- */
    STEPS.toss = function (S) {
        const items = [], hens = [], tray = { x: 200, y: 640, vx: 0, vy: 0, bump: 0 }, aim = { x: 200, y: 640 }, looks = window.RamadanGamePeople.looks(S.place.town, S.game.who, S.game.look), keys = {};
        let r = 160, home = 640, ground = 500, back = null, hold = null, peak = 0, wind = { state: 'calm', time: 1.2, way: 1, force: 0 }, olives = 0, leaves = 0, lost = 0, end = 0, tosses = 0, flown = 0, said = 0;
        function add(type, count, more) { for (let i = 0; i < count; i++) { const a = rnd(0, TAU), far = Math.sqrt(Math.random()) * 0.92; items.push(Object.assign({ type: type, u: Math.cos(a) * far, v: Math.sin(a) * far, x: 0, y: 0, vx: 0, vy: 0, turn: rnd(0, TAU), spin: 0, rest: true, long: rnd(22, 34), color: A.LEAVES[i % 5], kind: ['black', 'black', 'turning', 'green'][i % 4] }, more)); } }
        add('olive', 46); add('leaf', 30); add('twig', 4); add('stone', S.game.easy ? 1 : 3);
        add('shoe', 1, { u: 0.35, v: -0.2, turn: 0.5 });
        olives = 46; leaves = 34;
        items.sort(function (a, b) { return a.v - b.v; });
        for (let i = 0; i < 3; i++) hens.push({ x: rnd(0.1, 0.9), y: rnd(0.2, 0.8), step: 0, color: ['#c9683a', '#f3ead6', '#7a4a3a'][i], way: 1, to: null, peck: 0 });
        function layout(before) {
            r = clamp(S.W * 0.355, 130, 225);
            home = S.H - (S.W < 700 ? 270 : 235);
            ground = home - 210;
            if (before) { tray.x *= S.W / before; aim.x = tray.x; }
            tray.y = aim.y = home;
            back = A.picture([0, 0, S.W, S.H], S.k, function (p, c) {
                A.scenery(c, S.strips, S.W, ground, (S.strips.seat - S.W * 0.42) / 0.28);
                A.soil(c, S.place, S.W, ground, S.H, 0);
                // Corner of the farm
                const x = S.W - Math.min(170, S.W * 0.34);
                p.way([[x, ground + 44], [x + 6, ground - 150], [S.W + 10, ground - 158], [S.W + 10, ground + 60]], INK, 3, true, '#e6d2b2');
                p.way([[x - 8, ground - 146], [S.W + 10, ground - 156]], '#b5803f', 12);
                p.way([[x + 42, ground + 50], [x + 43, ground - 40], [x + 66, ground - 72, x + 90, ground - 41], [x + 90, ground + 54]], INK, 3, true, '#2f7f9e');
                p.way([[x + 66, ground - 54], [x + 66, ground + 50]], '#1f5a74', 3);
                for (let i = 0; i < 5; i++) p.at(x + 16 + i * 9, ground - 118 + i % 2 * 5, i, 1, function () { A.leaf(c, 20, i % 2 ? '#c8452f' : '#d8632f'); });
                // The pole of the cloth that shows the wind
                p.way([[S.W * 0.13, ground + 30], [S.W * 0.13, ground - 190]], INK, 11); p.way([[S.W * 0.13, ground + 30], [S.W * 0.13, ground - 190]], '#a8764a', 7);
            });
        }
        const at = function (o) { return [tray.x + o.u * r * 0.86, tray.y + tray.bump + 3 + o.v * r * A.FLAT * 0.8]; };
        function launch(power) {
            const push = clamp(power, 720, 1230);
            let up = 0;
            items.forEach(function (o) {
                if (!o.rest) return;
                const p = at(o), heavy = o.type === 'stone' || o.type === 'shoe' ? 0.55 : o.type === 'olive' ? rnd(0.8, 1) : rnd(0.62, 0.86);
                o.rest = false; o.x = p[0]; o.y = p[1]; o.vy = -push * heavy; o.vx = tray.vx * 0.22 - o.u * 26 + rnd(-24, 24); o.spin = rnd(-6, 6); up++;
            });
            if (!up) return;
            tosses++; flown = 0;
            S.hear('toss');
            S.tell('toss', wind.force > 0.4);
        }
        function gone(o) { items.splice(items.indexOf(o), 1); }
        function update(dt) {
            // The wind comes and goes
            wind.time -= dt;
            if (wind.time < 0) {
                if (wind.state === 'calm') { wind.state = 'soon'; wind.time = 0.55; wind.way = Math.random() < 0.5 ? -1 : 1; }
                else if (wind.state === 'soon') { wind.state = 'blow'; wind.time = S.game.easy ? 4 : 2.8; S.hear('whoosh'); S.tell('wind'); }
                else { wind.state = 'calm'; wind.time = rnd(1, 1.9); }
            }
            wind.force += ((wind.state === 'blow' ? 1 : wind.state === 'soon' ? 0.25 : 0) - wind.force) * Math.min(1, dt * 5);
            if (keys.left || keys.right) aim.x += (keys.right ? 1 : -1) * 460 * dt;
            aim.x = clamp(aim.x, r * 0.8, S.W - r * 0.8);
            const x = tray.x, y = tray.y, follow = Math.min(1, dt * 20);
            tray.x += (aim.x - tray.x) * follow;
            tray.y += (aim.y - tray.y) * follow;
            tray.vx = (tray.x - x) / dt; tray.vy = (tray.y - y) / dt;
            tray.bump += -tray.bump * Math.min(1, dt * 9);
            // The tray goes up fast then stops: everything goes on alone
            if (tray.vy < -420) peak = Math.min(peak, tray.vy);
            if (peak < -420 && tray.vy > peak * 0.6) { launch(-peak * 0.95); peak = 0; }
            if (!hold) aim.y += (home - aim.y) * Math.min(1, dt * 5);
            items.slice().forEach(function (o) {
                if (o.rest) return;
                const light = o.type === 'leaf' || o.type === 'twig';
                if (light) { const drag = Math.exp(-2.1 * dt); o.vx = o.vx * drag + wind.way * wind.force * (o.type === 'leaf' ? 370 : 330) * r / 160 * dt; o.vy = o.vy * drag + 620 * dt; o.x += Math.sin(S.time * 6 + o.long) * 30 * dt; }
                else { o.vy += 1750 * dt; o.vx += wind.way * wind.force * 26 * dt; }
                o.x += o.vx * dt; o.y += o.vy * dt; o.turn += o.spin * dt;
                const level = tray.y + 3 + o.v * r * A.FLAT * 0.8;
                if (o.vy > 0 && o.y >= level && o.y - o.vy * dt <= level + 26 && Math.abs(o.x - tray.x) < r * 0.99) {
                    o.rest = true; o.u = clamp((o.x - tray.x) / (r * 0.86), -0.94, 0.94); o.v = clamp(o.v, -1, 1) * Math.sqrt(Math.max(0.05, 1 - o.u * o.u));
                    if (o.type === 'olive') S.hear('patter');
                    return;
                }
                if (light && (o.y > tray.y + 120 || o.x < -30 || o.x > S.W + 30)) { gone(o); leaves--; flown++; if (flown === 9) S.text(tray.x, tray.y - 190, S.pick(S.words.many), '#ffffff', 40); return; }
                if (!light && o.y > tray.y + 110) { gone(o); if (o.type === 'olive') { olives--; lost++; const hen = hens[lost % hens.length]; hen.to = clamp(o.x / S.W, 0.04, 0.96); hen.at = 0.95; S.hear('cluck'); } }
            });
            hens.forEach(function (h) {
                if (h.to === null && Math.random() < dt * 0.4) h.to = rnd(0.05, 0.95);
                h.peck = Math.max(0, h.peck - dt);
                if (h.to !== null) { const far = (h.to - h.x) * S.W, speed = h.at ? 340 : 60; h.way = far > 0 ? 1 : -1; h.x += clamp(far, -speed * dt, speed * dt) / S.W; h.y += ((h.at || 0.5) - h.y) * dt * 2; h.step += dt * speed / 9; if (Math.abs(far) < 4) { h.to = null; h.at = 0; h.peck = 1; } }
            });
            if (wind.force > 0.5 && Math.random() < dt * 7) S.leaves(wind.way > 0 ? -20 : S.W + 20, rnd(60, home - 80), 1, wind.way * 760, 0);
            if (!said && leaves <= 3 && things()) { said = 1; S.tell('stones'); }
            if (!end && ((leaves <= 2 && !things()) || S.time > (S.game.easy ? 70 : 55))) { end = 0.01; S.hear('party'); S.text(tray.x, tray.y - 170, S.words.bravo, '#ffd34a', 50); S.stars(tray.x, tray.y - 60, 14); }
            if (end) end += dt;
        }
        const things = function () { return items.filter(function (o) { return o.type === 'stone' || o.type === 'shoe'; }).length; };
        function drawItem(ctx, o) {
            const p = A.pen(ctx), spot = o.rest ? at(o) : [o.x, o.y];
            ctx.save();
            ctx.translate(spot[0], spot[1]);
            ctx.rotate(o.turn);
            if (o.type === 'olive') S.olives[o.kind].put(ctx, 0, 0);
            else if (o.type === 'leaf') { A.leaf(ctx, o.long + 4, '#33502c'); A.leaf(ctx, o.long, o.color, 'rgba(40,64,30,.5)'); }
            else if (o.type === 'twig') { p.way([[-16, 0], [0, -4, 16, 2]], INK, 6); p.way([[-16, 0], [0, -4, 16, 2]], '#8a6242', 3); p.at(4, -4, -0.8, 1, function () { ctx.translate(8, 0); A.leaf(ctx, 18, '#74944c'); }); }
            else if (o.type === 'stone') { p.both('M-15 6Q-18 -8 -4 -12Q12 -14 16 0Q14 11 0 11Q-10 11 -15 6z', '#b9b2b8', 2.4); p.line('M-6 -5Q0 -9 6 -6', '#e6e1e4', 2.6); }
            else { p.both('M-24 2Q-22 -9 -6 -9L6 -8Q26 -12 32 -2Q30 9 10 9H-16Q-25 9 -24 2z', '#f3c24a', 2.4); p.line('M-6 -9Q2 0 4 8', '#a8641a', 2.4); p.dot(18, -2, 2.6, '#c8452f'); }
            ctx.restore();
        }
        function draw(ctx) {
            const p = A.pen(ctx);
            A.sky(ctx, S.W, S.H, 0.5, S.time * (1 + wind.force));
            back.put(ctx, 0, 0);
            // The cloth on its pole
            const px = S.W * 0.13, py = ground - 186, list = [[px, py]], low = [];
            for (let i = 1; i <= 8; i++) { const f = wind.force, x = px + wind.way * i * 13 * (0.25 + 0.75 * f), y = py + i * 11 * (1 - f) + Math.sin(S.time * 13 - i * 0.9) * 8 * f; list.push([x, y]); low.unshift([x, y + 34]); }
            p.way(list.concat(low, [[px, py + 34]]), INK, 3, true, '#c8452f');
            p.way(list.map(function (a) { return [a[0], a[1] + 12]; }), '#ffcf4a', 5);
            // Grandfather looks at the wind
            S.person(ctx, S.W * (S.W < 700 ? 0.27 : 0.24), ground + 60, 1.18, { who: 'elder', look: 0, mood: end ? 'happy' : 'calm', eyes: [wind.force > 0.3 ? -wind.way : 0.6, wind.force > 0.3 ? -0.5 : 0.5], arms: [null, wind.force > 0.3 ? { to: [48, -112], pose: 'open', turn: 0.4 } : null] });
            hens.slice().sort(function (a, b) { return a.y - b.y; }).forEach(function (h) { p.at(h.x * S.W, ground + 40 + h.y * (S.H - ground - 60), 0, h.way * (0.8 + h.y * 0.5), function () { A.hen(ctx, h.step, h.color, h.peck > 0 && Math.sin(S.time * 16) > 0); }); });
            if (wind.force > 0.15) for (let i = 0; i < 9; i++) { const y = 110 + i * (home - 190) / 9, long = 90 + i % 3 * 60, x = (((S.time * 900 + i * 331) * wind.way) % (S.W + 400) + S.W + 400) % (S.W + 400) - 200; p.way([[x, y], [x + long * 0.5, y - 10, x + long, y]], 'rgba(255,255,255,' + wind.force * 0.55 + ')', 4); }
            A.tray(ctx, tray.x, tray.y + tray.bump, r);
            items.forEach(function (o) { if (o.rest) drawItem(ctx, o); });
            const big = r / 185;
            A.bigHand(ctx, tray.x - r * 0.985, tray.y + tray.bump + 6, -1, looks, 'tray', big, [90, 300]);
            A.bigHand(ctx, tray.x + r * 0.985, tray.y + tray.bump + 6, 1, looks, 'tray', big, [90, 300]);
            items.forEach(function (o) { if (!o.rest) drawItem(ctx, o); });
            if (!tosses && wind.force > 0.5 && !hold) { const t = S.time * 1.5 % 1; A.finger(ctx, tray.x, tray.y + 60 - 150 * Math.min(1, t * 1.8), 1.25, false); }
            else if (said && things() && !hold) { const one = items.find(function (o) { return (o.type === 'stone' || o.type === 'shoe') && o.rest; }); if (one) A.finger(ctx, at(one)[0], at(one)[1] + 6, 1.1, S.time * 2 % 1 < 0.4); }
        }
        const flick = function () { if (items.some(function (o) { return o.rest; })) { tray.bump = -46; launch(1010); } };
        let wait = 0;
        return {
            wide: 0, layout: layout, update: update, draw: draw, begin: function () { tray.x = aim.x = S.W / 2; },
            down: function (x, y) {
                // A stone, or an old slipper: take it out with a finger. When the leaves are gone, close to it is enough
                const away = function (o) { return Math.hypot(at(o)[0] - x, at(o)[1] - y); }, thing = items.filter(function (o) { return (o.type === 'stone' || o.type === 'shoe') && o.rest && away(o) < (leaves <= 2 ? 110 : 40); }).sort(function (a, b) { return away(a) - away(b); })[0];
                if (thing) { const spot = at(thing); gone(thing); S.hear('tok'); S.bit({ x: spot[0], y: spot[1], vx: x > tray.x ? 380 : -380, vy: -620, g: 1500, life: 1.6, spin: 9, draw: function (c) { drawItem(c, Object.assign({}, thing, { rest: false, x: 0, y: 0, turn: 0 })); } }); if (thing.type === 'shoe') { S.tell('shoe'); S.text(tray.x, tray.y - 150, S.words.shoe, '#ffd34a', 38); } hold = null; return; }
                hold = { x: x, y: y, ax: aim.x, ay: aim.y, time: S.time, far: 0 };
            },
            move: function (x, y) { if (!hold) return; hold.far = Math.max(hold.far, Math.hypot(x - hold.x, y - hold.y)); aim.x = hold.ax + (x - hold.x) * 1.15; aim.y = clamp(hold.ay + (y - hold.y) * 1.15, home - 190, home + 60); },
            up: function () { if (hold && hold.far < 14 && S.time - hold.time < 0.35 && !(leaves <= 2 && things())) flick(); hold = null; },
            key: function (name, on) { keys[name] = on; if (on && (name === 'turn' || name === 'up')) { const stone = leaves <= 3 && items.find(function (o) { return (o.type === 'stone' || o.type === 'shoe') && o.rest; }); if (stone) { const spot = at(stone); this.down(spot[0], spot[1]); } else flick(); } },
            state: function () { return { kg: Math.round(S.game.kg * olives / 46), leaves: leaves, stones: things(), wind: wind.force, part: 1 - leaves / 34, tosses: tosses }; },
            done: function () { return end > 1.6; },
            result: function () { return { kg: S.game.kg * olives / 46, clean: 1 - leaves / 34 }; },
            bot: function (dt, skill) {
                wait -= dt;
                const stone = items.find(function (o) { return (o.type === 'stone' || o.type === 'shoe') && o.rest; });
                if (wait > 0) return;
                if (stone && Math.random() < 0.3) { const spot = at(stone); this.down(spot[0], spot[1]); wait = 0.5; return; }
                if ((wind.state === 'blow' && wind.time > 0.9 || Math.random() > skill) && leaves > 2) { flick(); wait = 1.2; } else if (stone && leaves <= 3) { const spot = at(stone); this.down(spot[0], spot[1]); wait = 0.4; }
            }
        };
    };

    /* ---------- Ride: the donkey carries the olives to the mill. Touch to jump; the neighbours give their baskets ---------- */
    STEPS.ride = function (S) {
        const LONG = S.game.easy ? 10500 : 12500, next = A.dice(S.game.seed || Math.floor(rnd(1, 1e6))), things = [], ass = { hop: 0, vy: 0, step: 0, hurt: 0, held: false, wish: 0 };
        // width and height of what lies on the path
        const KINDS = { stone: [46, 30], puddle: [120, 5], hen: [34, 28], log: [60, 34], ditch: [150, 5], dog: [84, 26], hay: [74, 48] };
        let ground = 690, far = 0, speed = 0, kg = S.game.kg, dx = 200, end = 0, spilled = 0, given = 0, jumps = 0, clean = 0, plants = [];
        (function () {
            let x = 1150, list = ['stone', 'puddle', 'hen', 'log', 'stone', 'ditch', 'dog', 'hay'], n = 0;
            while (x < LONG - 900) {
                const kind = n < 2 ? ['stone', 'puddle'][n] : next.pick(list);
                things.push({ kind: kind, x: x, w: KINDS[kind][0], h: KINDS[kind][1], step: 0, color: next.pick(['#c9683a', '#f3ead6', '#7a4a3a']) });
                n++;
                x += next.between(560, 860) - Math.min(120, x / LONG * 120);
                // Between two obstacles, neighbours on a wall with a basket
                if (n % 4 === 2) { things.push({ kind: 'friend', x: x + 130, w: 90, h: 0, who: n % 8 === 2 ? 'girl' : 'boy', look: 1 + n % 2 }); x += 620; }
            }
            for (let i = 0; i < 62; i++) plants.push([next.between(0, 2400), next.between(0.06, 1), Math.floor(next.between(0, 5)), next.between(0.8, 1.3)]);
            plants.sort(function (a, b) { return a[1] - b[1]; });
        }());
        function layout() { ground = S.H < 1000 ? S.H - 200 : S.H * 0.64; dx = clamp(S.W * 0.24, 150, 330); }
        const jump = function () { if (ass.hop <= 0 && !end) { ass.vy = 960; ass.hop = 0.1; ass.wish = 0; jumps++; S.hear('jump'); } else ass.wish = 0.14; };
        const spill = function (count) { const lost = Math.min(count, kg - 12); if (lost <= 0) return; kg -= lost; spilled += lost; for (let i = 0; i < lost * 2; i++) { const kind = S.pick(['black', 'turning', 'green']); S.bit({ x: dx + rnd(-40, 20), y: ground - 95 - ass.hop, vx: rnd(-260, 60), vy: rnd(-420, -160), g: 1500, life: 1.1, spin: 6, draw: function (c) { S.olives[kind].put(c, 0, 0); } }); } };
        function update(dt) {
            const wanted = end ? 0 : 345 + 95 * far / LONG - (ass.hurt > 0.7 ? 190 : 0);
            speed += (wanted - speed) * Math.min(1, dt * (end ? 2.2 : 3));
            const left = LONG - far;
            if (left < 430 && !end) { end = 0.01; S.hear('party'); S.tell('arrived'); S.confetti(40); }
            far = Math.min(LONG, far + speed * dt);
            if (end) end += dt;
            ass.step += speed * dt / 21;
            ass.hurt = Math.max(0, ass.hurt - dt);
            ass.wish = Math.max(0, ass.wish - dt);
            if (ass.hop > 0) {
                // Hold longer to jump further
                ass.vy -= (ass.held && ass.vy > 0 ? 1750 : 2750) * dt;
                ass.hop += ass.vy * dt;
                if (ass.hop <= 0) { ass.hop = 0; ass.vy = 0; S.hear('hoof', 1); for (let i = 0; i < 5; i++) S.bit({ x: dx + rnd(-50, 50), y: ground, vx: rnd(-90, 30), vy: rnd(-60, -20), g: 0, drag: 3, life: 0.6, draw: function (c) { c.fillStyle = 'rgba(240,215,180,.7)'; c.beginPath(); c.arc(0, 0, 9, 0, TAU); c.fill(); } }); if (ass.wish > 0) jump(); }
            } else if (speed > 60 && Math.floor(ass.step / Math.PI) !== Math.floor((ass.step - speed * dt / 21) / Math.PI)) S.hear('hoof', 0.5);
            things.forEach(function (o) {
                const x = o.x - far + dx;
                if (o.kind === 'hen') { o.x -= Math.sin(S.time * 0.9 + o.w) * 16 * dt; o.step += dt * 8; }
                if (o.kind === 'friend') { if (!o.taken && Math.abs(x - dx) < 95 && ass.hop > 52) { o.taken = S.time; kg += 5; given += 5; S.hear('gift'); S.tell('friend'); S.text(dx + 40, ground - 270 - ass.hop, S.words.plus, '#ffe08a', 44); S.stars(dx, ground - 190, 9); } return; }
                // Small children: the donkey knows the way
                if (S.game.easy && !o.hit && ass.hop <= 0 && x - dx > 40 && x - dx < 62 + o.w / 2 + 40) jump();
                if (o.hit || ass.hurt > 0 || end) { if (x < dx - 90 && !o.passed) { o.passed = true; } return; }
                const reach = 34 + o.w / 2;
                if (Math.abs(x - dx) < reach && ass.hop < o.h) {
                    o.hit = S.time; ass.hurt = 1.1;
                    if (o.kind === 'puddle' || o.kind === 'ditch') { S.hear('splash'); S.text(dx, ground - 230, S.words.splash, '#bfe8ff', 40); for (let i = 0; i < 16; i++) S.bit({ x: dx + rnd(-50, 60), y: ground, vx: rnd(-220, 220), vy: rnd(-520, -200), g: 1500, life: 0.9, draw: function (c) { c.fillStyle = '#8fd0f0'; c.beginPath(); c.ellipse(0, 0, 5, 8, 0, 0, TAU); c.fill(); } }); spill(2); }
                    else { S.hear('heehaw'); S.text(dx + 40, ground - 240, S.words.donkey, '#ffffff', 40); S.shake = 0.6; spill(4); ass.vy = 420; ass.hop = 1; if (o.kind === 'hen') S.hear('cluck'); }
                    S.tell('bump', o.kind);
                } else if (x < dx - reach && !o.passed) { o.passed = true; clean++; if (clean % 4 === 0) { S.text(dx, ground - 240, S.pick(S.words.many), '#ffffff', 38); ass.glad = 1.2; S.hear('right', clean); } }
            });
            ass.glad = Math.max(0, (ass.glad || 0) - dt);
        }
        function drawThing(ctx, p, o, x) {
            if (o.kind === 'stone') { p.at(x, ground + 6, 0, 1, function () { p.both('M-30 4Q-34 -20 -14 -30Q10 -40 24 -22Q36 -8 28 4z', '#b8b0b8'); p.line('M-14 -20Q-4 -28 8 -24', '#ddd6dc', 4); }); }
            if (o.kind === 'log') p.at(x, ground + 6, 0, 1, function () { p.both('M-36 2Q-40 -30 -28 -32H30Q42 -30 38 2z', '#8a5f40'); p.oval(32, -15, 9, 17, '#d8b080', 2.4); p.oval(32, -15, 4, 8, '#b98a5a'); p.line('M-26 -22H14M-28 -9H10', '#6b4630', 3); });
            if (o.kind === 'hay') p.at(x, ground + 6, 0, 1, function () { p.both('M-42 2L-38 -42Q0 -52 38 -42L42 2z', '#ecc460'); p.line('M-40 -14H40M-39 -30H39', '#b0762c', 4); p.line('M-28 -4l6 -8M-6 -20l7 -8M16 -5l5 -9M24 -35l5 -4', '#c99a3c', 3); });
            if (o.kind === 'puddle') { p.oval(x, ground + 12, 66, 13, '#6fb4d8', 2.4); p.oval(x - 14, ground + 9, 30, 4, '#c4e6f5'); }
            // Water channel of the fields
            if (o.kind === 'ditch') { p.way([[x - 78, ground - 2], [x + 78, ground - 2], [x + 66, ground + 50], [x - 66, ground + 50]], INK, 3, true, '#4f9ec8'); p.way([[x - 60, ground + 14 + Math.sin(S.time * 4) * 2], [x, ground + 6, x + 60, ground + 14]], '#c4e6f5', 4); p.way([[x - 86, ground - 2], [x - 70, ground - 2]], '#8a6242', 10); p.way([[x + 70, ground - 2], [x + 86, ground - 2]], '#8a6242', 10); }
            if (o.kind === 'hen') p.at(x, ground + 8, 0, -1.15, function () { A.hen(ctx, o.step, o.color, false); });
            if (o.kind === 'dog') p.at(x, ground + 6, 0, 1, function () { p.limb([[38, -8], [56, -4, 52, -20 + Math.sin(S.time * (o.hit ? 14 : 2)) * 4]], '#c99560', 7); p.both('M-34 2Q-42 -26 -8 -28Q34 -30 42 -8Q42 4 30 4z', '#d8a86e'); p.both('M-48 2Q-60 -8 -50 -22Q-38 -34 -24 -24Q-14 -10 -24 2z', '#d8a86e'); p.both('M-32 -26Q-20 -24 -22 -6Q-32 -8 -36 -22z', '#8a5a3a', 2); p.dot(-54, -8, 4, '#2b1a20'); if (o.hit) { p.dot(-44, -15, 3.4, '#150b12'); } else { p.way([[-49, -14], [-44, -11, -39, -14]], INK, 2.4); p.ctx.font = '700 20px Cairo'; p.ctx.fillStyle = '#fff'; p.ctx.fillText('z z', -40, -44 + Math.sin(S.time * 2) * 5); } });
            if (o.kind === 'friend') {
                ctx.fillStyle = '#d6b98c'; ctx.strokeStyle = INK; ctx.lineWidth = 3;
                ctx.beginPath(); ctx.rect(x - 70, ground - 82, 140, 76); ctx.fill(); ctx.stroke();
                p.way([[x - 66, ground - 56], [x + 66, ground - 56]], '#b3946a', 3); p.way([[x - 66, ground - 30], [x + 66, ground - 30]], '#b3946a', 3); [-36, 6, 44].forEach(function (d, i) { p.way([[x + d, ground - 80 + i % 2 * 26], [x + d, ground - 58 + i % 2 * 26]], '#b3946a', 3); });
                S.person(ctx, x, ground - 80, 0.98, { who: o.who, look: o.look, mood: 'happy', hop: o.taken ? Math.abs(Math.sin(S.time * 8)) * 16 : Math.abs(Math.sin(S.time * 4)) * 7, up: o.taken ? 0.6 : 0, arms: o.taken ? undefined : [{ to: [-28, -134], turn: 0 }, { to: [28, -134], turn: 0 }], hold: function (c) { if (!o.taken) A.basket(c, 0, -122, 0.86, 1); } });
                if (!o.taken) { const y = ground - 330 + Math.sin(S.time * 6) * 9; p.way([[x - 16, y], [x + 16, y], [x, y + 22]], INK, 3, true, '#ffd34a'); }
            }
        }
        function draw(ctx) {
            const p = A.pen(ctx);
            A.sky(ctx, S.W, S.H * 0.9, 0.72 + 0.16 * far / LONG, S.time);
            A.scenery(ctx, S.strips, S.W, ground - 40, far + S.strips.seat);
            A.soil(ctx, S.place, S.W, ground - 40, S.H, far);
            // The path
            ctx.fillStyle = mix(S.place.soil, '#fff0d0', 0.34);
            ctx.fillRect(0, ground - 14, S.W, 56);
            ctx.fillStyle = 'rgba(90,45,30,.2)';
            ctx.fillRect(0, ground + 38, S.W, 5);
            for (let i = 0; i < S.W / 90 + 2; i++) { const x = ((i * 90 - far) % (S.W + 180) + S.W + 180) % (S.W + 180) - 90; p.oval(x, ground + 6 + i % 3 * 12, 9, 3, 'rgba(120,70,40,.25)'); }
            const mill = LONG - far + dx + 110;
            if (mill < S.W + 500) millHouse(ctx, p, mill);
            things.forEach(function (o) { const x = o.x - far + dx; if (x > -160 && x < S.W + 160) drawThing(ctx, p, o, x); });
            ctx.fillStyle = 'rgba(40,15,30,.24)';
            ctx.beginPath(); ctx.ellipse(dx, ground + 6, clamp(72 - ass.hop * 0.16, 30, 72), 9, 0, 0, TAU); ctx.fill();
            if (ass.hurt <= 0 || Math.sin(S.time * 40) > -0.5) {
                const lift = ass.hop + (ass.hop > 0 ? 0 : Math.abs(Math.sin(ass.step)) * 3), full = clamp(kg / 110, 0.15, 1);
                p.at(dx, ground + 4, clamp(-ass.vy / 5200, -0.16, 0.16), 1.16, function () {
                    A.donkey(ctx, { step: ass.step, hop: ass.hop / 1.16, mood: ass.hurt > 0 ? 'shy' : ass.glad > 0 || end ? 'happy' : 'calm', time: S.time, blink: S.blinks(5) });
                    ctx.translate(0, -lift / 1.16);
                    A.saddle(ctx, full, false);
                    ctx.save();
                    ctx.translate(-6, -64);
                    S.people.figure(ctx, { place: S.place.town, who: S.game.who, look: S.game.look || 0, glow: 1, seated: true, mood: ass.hurt > 0 ? 'wow' : ass.hop > 20 || end ? 'happy' : 'calm', eyes: [0.8, 0], sway: Math.sin(ass.step) * 0.4, blink: S.blinks(1), up: end || ass.hop > 90 ? 0.4 + 0.3 * Math.sin(S.time * 10) : 0, arms: end || ass.hop > 90 ? undefined : [{ to: [4, -54], turn: 1.2 }, { to: [24, -56], turn: 1.2 }], hold: function (c) { const q = A.pen(c); q.way([[4, -54], [40, -52, 66, -38]], '#c8452f', 3.4); } });
                    ctx.restore();
                    A.saddle(ctx, full, true);
                });
            }
            // Plants close to us, faster than the path
            plants.forEach(function (one) {
                const y = ground + 60 + one[1] * (S.H - ground - 40), x = ((one[0] - far * (1 + one[1] * 0.35)) % 2400 + 2400) % 2400 - 200, big = one[3] * (0.7 + one[1] * 0.7);
                if (x > S.W + 120 || y > S.H + 130) return;
                p.at(x, y, 0, big, function () {
                    if (one[2] === 0) { [[-0.9, 40], [-0.45, 54], [0, 60], [0.45, 54], [0.9, 40]].forEach(function (leaf) { p.at(0, 0, leaf[0], 1, function () { p.both('M-7 0Q-8 -30 0 -' + leaf[1] + 'Q8 -30 7 0z', '#6f9f86', 2); }); }); }
                    else if (one[2] === 4 && one[1] > 0.3) { p.at(0, 0, 0, 1.7, function () { A.smallTree(p, Math.round(one[0]), S.place.grass, 0.06); }); }
                    else if (one[2] === 1) { p.both('M-14 0Q-26 -24 -8 -34Q10 -40 16 -18Q18 -4 10 0z', '#6fa35a', 2); p.both('M4 -30Q-4 -52 14 -58Q32 -56 26 -36Q18 -26 4 -30z', '#7fb368', 2); [[-14, -32], [12, -57], [24, -50]].forEach(function (a) { p.oval(a[0], a[1], 5, 7, '#e8632f', 1.6); }); [[-6, -20], [4, -12], [16, -44]].forEach(function (a) { p.dot(a[0], a[1], 1.8, '#f6f0d8'); }); }
                    else if (one[2] === 2) { [[-14, -26], [2, -38], [16, -24]].forEach(function (a) { p.way([[0, 0], [a[0] * 0.4, a[1] * 0.6, a[0], a[1]]], '#5f8a3c', 3); p.dot(a[0], a[1], 8, '#e5392f', 1.8); p.dot(a[0], a[1], 2.6, '#2b1a20'); }); }
                    else { for (let i = 0; i < 6; i++) p.way([[0, 0], [(i - 2.5) * 5, -16, (i - 2.5) * 11, -26 - i % 2 * 8]], i % 2 ? '#8fae4c' : '#74944c', 4); [[-12, -30], [10, -36]].forEach(function (a) { p.dot(a[0], a[1], 5, '#ffd34a', 1.4); }); }
                });
            });
            lesson(ctx);
        }
        function lesson(ctx) { const o = things.find(function (one) { return !one.passed && !one.hit && one.kind !== 'friend'; }); if (!jumps && !S.game.easy && o && o.x - far < 520) A.finger(ctx, Math.min(S.W * 0.6, 520), ground + Math.min(190, (S.H - ground) * 0.6), 1.5, S.time * 2.4 % 1 < 0.45); }
        function millHouse(ctx, p, x) {
            const y = ground - 8, wall = '#e0c49a';
            p.way([[x, y], [x + 8, y - 260], [x + 470, y - 270], [x + 480, y]], INK, 4, true, wall);
            p.way([[x - 14, y - 258], [x + 490, y - 270]], '#9a6a3c', 18);
            p.way([[x + 70, y], [x + 70, y - 110], [x + 82, y - 180, x + 130, y - 186], [x + 178, y - 180, x + 190, y - 110], [x + 190, y]], INK, 4, true, '#5a3626');
            p.way([[x + 84, y], [x + 84, y - 106], [x + 94, y - 166, x + 130, y - 172], [x + 166, y - 166, x + 176, y - 106], [x + 176, y]], null, 0, true, '#ffcf7a');
            // The stone of the mill as a sign
            p.dot(x + 280, y - 120, 46, '#b8b0b8', 3.4); p.dot(x + 280, y - 120, 12, '#7a4f36', 3); p.line('M0 0', INK, 1);
            for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + S.time; p.way([[x + 280 + Math.cos(a) * 20, y - 120 + Math.sin(a) * 20], [x + 280 + Math.cos(a) * 40, y - 120 + Math.sin(a) * 40]], '#8f8690', 4); }
            p.at(x + 390, y + 6, 0, 1.05, function () { A.jar(ctx, S.place.jar, {}); });
            S.person(ctx, x + 40, y + 20, 1.3, { who: 'elder', look: 0, mood: 'happy', up: end ? 0.5 + 0.4 * Math.sin(S.time * 8) : 0, eyes: [-0.8, 0] });
        }
        return {
            wide: 720, layout: layout, update: update, draw: draw,
            down: function () { ass.held = true; jump(); }, up: function () { ass.held = false; },
            key: function (name, on) { if (name === 'turn' || name === 'up') { ass.held = on; if (on) jump(); } },
            state: function () { return { kg: Math.round(kg), part: far / LONG, given: given, bumps: things.filter(function (o) { return o.hit; }).length }; },
            done: function () { return end > 2.6; }, result: function () { return { kg: kg, given: given, lost: spilled }; },
            bot: function (dt, skill) {
                const o = things.find(function (one) { return !one.passed && !one.hit && !one.taken && one.x - far > -20; });
                ass.held = ass.vy > 300;
                if (!o || ass.hop > 0) return;
                const gap = o.x - far, ideal = o.kind === 'friend' ? 60 : 62 + o.w / 2 + speed * 0.06;
                if (gap < ideal && gap > 0 && (o.sure = o.sure === undefined ? Math.random() < 0.35 + skill * 0.65 : o.sure)) jump();
            }
        };
    };

    /* ---------- What hangs on the walls of the old rooms. low: line of the floor ---------- */
    function decor(p, w, h, low, seed) {
        const c = p.ctx, tall = h > 1100, y = tall ? 250 : 96, next = A.dice(seed);
        const lamp = function (x, foot, size) {
            const glow = c.createRadialGradient(x, foot, 6, x, foot, 190 * size); glow.addColorStop(0, 'rgba(255,226,140,.75)'); glow.addColorStop(1, 'rgba(255,226,140,0)');
            c.fillStyle = glow; c.fillRect(x - 200 * size, foot - 200 * size, 400 * size, 400 * size);
            p.way([[x, 0], [x, foot - 44 * size]], INK, 4);
            p.at(x, foot, 0, size, function () { p.both('M-9 -46h18l12 16h-42z', '#c98a1e'); p.both('M-21 -30h42l9 30l-14 28h-32l-14 -28z', '#ffcf73'); p.line('M-10 -30L-14 28M10 -30L14 28M-30 0H30', '#c98a1e', 3); p.both('M-14 28h28l-6 10h-16z', '#c98a1e'); });
        };
        const string = function (x, top, kind) { p.way([[x, top - 30], [x, top + 90]], '#d8c08a', 3); for (let i = 0; i < 9; i++) p.at(x + (i % 2 ? 9 : -9), top + i * 11, i % 2 ? -0.7 : 0.7, 1, function () { if (kind) { p.oval(0, 6, 8, 9, '#f6efe2', 1.8); p.line('M0 -2v14', '#d8c8b8', 1.4); } else { p.both('M-4 -4Q-8 10 0 20Q8 10 4 -4z', '#d8332f', 1.8); p.dot(0, -5, 3, '#5f8a3c'); } }); };
        const plate = function (x, at, r, tint) { p.dot(x, at, r, tint[0], 3); p.dot(x, at, r * 0.78, tint[1]); window.RamadanGameArt.star(c, x, at, r * 0.62, tint[0]); p.dot(x, at, r * 0.24, tint[1]); };
        lamp(w * 0.5, tall ? 300 : 110, tall ? 1.25 : 0.9);
        string(w * 0.1, y + 10, 0); string(w * 0.9, y + 10, 1);
        // In the mill the window and the shelf are on the sides: the plates go near the lamp
        const near = low && !tall && w > 800, one = near ? 310 : w * 0.23;
        plate(w / 2 - one, y + 60, 38, ['#1f4f9a', '#f8f6ee']); plate(w / 2 + one, y + 60, 38, ['#2f8a5a', '#f3ead2']);
        if (w > 1100 && !near) { plate(w * 0.19, y + 130, 30, ['#c8452f', '#f6e2b8']); plate(w * 0.81, y + 130, 30, ['#c98a1e', '#fff3da']); }
        // Sacks and baskets on the floor in front
        if (tall && low) { [[0.1, 0.9, 1.5], [0.29, 0.97, 1.2], [0.9, 0.93, 1.55]].forEach(function (at, i) { A.basket(c, w * at[0], low + (h - low) * at[1], at[2], i === 1 ? 0.3 : 0.95, i + 2); }); }
        return next;
    }

    /* ---------- Mill: turn the stone, pile up the mats full of paste, press all together ---------- */
    STEPS.mill = function (S) {
        const TURNS = S.game.easy ? 4 : 6, MATS = S.game.easy ? 4 : 5, PUSHES = 9;
        const mule = { a: 0.6, speed: 0, step: 0, dizzy: 0 }, hand = { on: false, last: null, spin: 0, fast: 0 }, mats = [], falls = [], keys = {};
        let part = 'turn', cx = 320, cy = 600, done = 0, back = null, swing = 0, misses = 0, neat = 0, push = 0, pushed = 0, lower = 0, beat = 0, drops = 0, end = 0, pause = 0, pullY = 0, oil = 0;
        function layout() {
            cx = S.W / 2;
            cy = S.H < 1000 ? 600 : S.H * 0.58;
            FLAT = clamp(0.46 + (S.H - 900) / 3400, 0.46, 0.62);
            zoom = S.H < 1000 ? clamp(S.W / 800, 1, 1.25) : 1;
            back = A.picture([0, 0, S.W, S.H], S.k, function (p, c) { room(p, c); });
            paintRings();
            lift();
        }
        // The press stands a little higher than the stone on a low screen, so that we see the whole bucket
        function lift() { if (part !== 'turn' && S.H < 1000) cy = 560; }
        // Inside the old mill: thick walls, beams, one window, one lamp
        function room(p, c) {
            const wall = c.createRadialGradient(cx, cy - 260, 60, cx, cy - 100, Math.max(S.W, S.H) * 0.7), floor = cy - RX * FLAT * zoom - 10;
            wall.addColorStop(0, '#f0cb92'); wall.addColorStop(0.5, '#cf9a62'); wall.addColorStop(1, '#7a4a38');
            c.fillStyle = wall; c.fillRect(0, 0, S.W, S.H);
            const next = A.dice(12);
            for (let i = 0; i < 46; i++) { const x = next() * S.W, y = next() * floor; c.fillStyle = 'rgba(90,45,30,.12)'; c.beginPath(); c.roundRect ? c.roundRect(x, y, next.between(34, 80), next.between(18, 30), 9) : c.rect(x, y, 50, 24); c.fill(); }
            const ground = c.createLinearGradient(0, floor, 0, S.H);
            ground.addColorStop(0, '#a8714a'); ground.addColorStop(1, '#6b4032');
            c.fillStyle = ground; c.fillRect(0, floor, S.W, S.H - floor);
            c.fillStyle = 'rgba(60,25,25,.28)'; c.fillRect(0, floor - 5, S.W, 8);
            for (let i = 0; i < 40; i++) p.oval(next() * S.W, floor + 14 + next() * (S.H - floor), next.between(14, 34), next.between(4, 9), 'rgba(60,25,25,.1)');
            [0.05, 0.5, 0.95].forEach(function (at) { p.way([[S.W * at - 20, 0], [S.W * at + 6, 0]], INK, 40); p.way([[S.W * at - 20, 0], [S.W * at + 6, 0]], '#7a4f36', 34); });
            p.way([[-20, Math.min(120, floor - 380)], [S.W + 20, Math.min(120, floor - 380)]], INK, 30); p.way([[-20, Math.min(120, floor - 380)], [S.W + 20, Math.min(120, floor - 380)]], '#8a5c3e', 24);
            decor(p, S.W, S.H, floor, 5);
            // Window on the hills
            const wx = S.W < 800 ? S.W * 0.17 : cx - 430, wy = floor - 190, d = [[wx - 52, wy + 70], [wx - 52, wy - 16], [wx - 48, wy - 66, wx, wy - 70], [wx + 48, wy - 66, wx + 52, wy - 16], [wx + 52, wy + 70]];
            c.save(); p.way(d, null, 0, true, '#ffd58a'); c.clip(); c.fillStyle = '#ffc27a'; c.fillRect(wx - 60, wy - 80, 120, 90); p.oval(wx + 10, wy + 70, 90, 50, '#8f9a5a'); p.at(wx - 14, wy + 62, 0, 1.1, function () { A.smallTree(p, 3, '#ffd58a', 0.2); }); c.restore();
            p.way(d, INK, 5, true); p.way(d, '#8a5c3e', 2.4, true);
            const shelf = S.W < 800 ? S.W * 0.83 : cx + 430;
            p.way([[shelf - 74, floor - 120], [shelf + 74, floor - 120]], INK, 14); p.way([[shelf - 74, floor - 120], [shelf + 74, floor - 120]], '#8a5c3e', 9);
            ['jbala', 'fes', 'rif'].forEach(function (name, i) { p.at(shelf - 48 + i * 48, floor - 126, 0, 0.36, function () { A.jar(c, name, {}); }); });
        }
        /* ----- The stone. Its edge is carved: turn after turn it prints a star of zellige in the paste. It sings like a music box, and at each turn someone jumps on, as on a merry-go-round ----- */
        const RX = 306, BASIN = 236, STONE = 98, ROAD = 134, PALE = '#f8efd2';
        const COLORS = { ouezzane: ['#e8c04a', '#c8452f'], meknes: ['#5fb87a', '#e0a52d'], fes: ['#4f8fe0', '#1f4f9a'], taounate: ['#e07a3a', '#7a2f2a'], guercif: ['#e0a52d', '#8d5bb0'], benimellal: ['#d85a4a', '#2f7f9a'], chefchaouen: ['#6fb8f0', '#2f6fc0'], tinghir: ['#5fb06a', '#c8752f'], taroudant: ['#e89a3a', '#b03a2a'], marrakech: ['#e5604a', '#8a2030'], sraghna: ['#a9b83e', '#a8542a'], laattaouia: ['#b07ad8', '#e8893a'], chiadma: ['#4fb8c8', '#e8893a'] }[S.place.id] || ['#e8c04a', '#c8452f'];
        const olives = [], riders = [{ who: 'hen' }, { who: 'cat' }, { who: 'friend' }];
        let FLAT = 0.46, zoom = 1, rings = [], lap = 0, origin = mule.a, low = mule.a, high = mule.a, note = 0, roll = 0, shine = 0, tune = 0, cheer = false;
        (function () { const next = A.dice(8); for (let i = 0; i < 84; i++) { const f = 0.24 + 0.68 * Math.sqrt(next()), life = next(); olives.push({ a: next() * TAU, f: f, turn: i, kind: ['black', 'turning', 'black', 'green'][i % 4], life: 1 + Math.floor(life * (TURNS - 1)), hop: 0, vy: 0, near: false }); } }());
        // The six rings of the star, from the edge to the middle, painted once. r: half of its width
        function paintRings() {
            const r = BASIN - 14, dark = '#4a2c3a', turn = function (p, count, shift, draw) { for (let i = 0; i < count; i++) p.at(0, 0, (i + shift) * TAU / count, 1, function () { draw(i); }); };
            const petal = function (a, b, w) { return 'M0 ' + -a * r + 'Q' + w * r + ' ' + -(a + b) / 2 * r + ' 0 ' + -b * r + 'Q' + -w * r + ' ' + -(a + b) / 2 * r + ' 0 ' + -a * r + 'z'; };
            const line = function (c, at, color, width) { c.strokeStyle = color; c.lineWidth = width; c.beginPath(); c.arc(0, 0, at * r, 0, TAU); c.stroke(); };
            const draws = [
                function (p, c) { turn(p, 32, 0, function (i) { p.both('M' + -0.085 * r + ' ' + -0.875 * r + 'L0 ' + -0.985 * r + 'L' + 0.085 * r + ' ' + -0.875 * r + 'z', i % 2 ? COLORS[0] : COLORS[1], 2); }); line(c, 0.865, PALE, 5); },
                function (p, c) { turn(p, 16, 0, function () { p.both('M0 ' + -0.85 * r + 'L' + 0.075 * r + ' ' + -0.77 * r + 'L0 ' + -0.69 * r + 'L' + -0.075 * r + ' ' + -0.77 * r + 'z', PALE, 2.4); p.dot(0, -0.77 * r, 0.026 * r, COLORS[1]); }); turn(p, 16, 0.5, function () { p.dot(0, -0.77 * r, 0.034 * r, COLORS[0], 2); }); line(c, 0.675, COLORS[0], 5); },
                function (p) { turn(p, 16, 0.5, function () { p.both(petal(0.45, 0.66, 0.1), COLORS[1], 2.2); }); turn(p, 16, 0, function () { p.both(petal(0.43, 0.66, 0.1), COLORS[0], 2.2); p.fill(petal(0.49, 0.61, 0.045), PALE); }); },
                function (p) { [0, 0.5].forEach(function (shift) { const list = []; for (let i = 0; i < 4; i++) { const a = (i + shift) * TAU / 4; list.push([Math.cos(a) * 0.455 * r, Math.sin(a) * 0.455 * r]); } p.way(list, dark, 13, true, shift ? null : 'rgba(74,44,58,.5)'); p.way(list, PALE, 8, true); }); },
                function (p) { turn(p, 8, 0.5, function () { p.both(petal(0.1, 0.31, 0.13), COLORS[0], 2.4); p.fill(petal(0.17, 0.27, 0.05), PALE); }); turn(p, 8, 0, function () { p.dot(0, -0.27 * r, 0.026 * r, COLORS[1], 2); }); },
                function (p, c) { window.RamadanGameArt.star(c, 0, 0, 0.17 * r, dark); window.RamadanGameArt.star(c, 0, 0, 0.15 * r, PALE); p.dot(0, 0, 0.075 * r, COLORS[1], 2); }
            ];
            // With fewer turns, the first and the last ones print two rings
            rings = (TURNS < 6 ? [[0, 1], [2], [3], [4, 5]] : [[0], [1], [2], [3], [4], [5]]).map(function (group) { return A.picture([-r - 4, -r - 4, r * 2 + 8, r * 2 + 8], S.k, function (p, c) { group.forEach(function (i) { draws[i](p, c); }); }); });
        }
        const spot = function (a, r) { return [cx + Math.cos(a) * r, cy + Math.sin(a) * r * FLAT]; };
        // The scene is drawn larger on a wide screen: from its own measures to those of the world
        const world = function (at) { return [cx + (at[0] - cx) * zoom, cy + (at[1] - cy) * zoom]; };
        const juice = { black: '#6a3458', turning: '#9a5668', green: '#a9c03e' };
        // The stone has moved by step (in radians)
        function rolled(step, dt) {
            const way = step < 0 ? -1 : 1;
            roll += step * ROAD / STONE;
            low = Math.min(low, mule.a); high = Math.max(high, mule.a);
            // Olives under it: some jump away, the others burst
            olives.forEach(function (o) {
                if (o.hop || o.vy) { o.vy -= 900 * dt; o.hop = Math.max(0, o.hop + o.vy * dt); if (!o.hop) o.vy = 0; }
                const gap = Math.atan2(Math.sin(o.a - mule.a), Math.cos(o.a - mule.a)), near = Math.abs(gap) < 0.22;
                if (near && !o.near && Math.abs(step) > 0.002) {
                    o.life--;
                    const at = world(spot(o.a, o.f * BASIN));
                    if (o.life > 0) { o.vy = S.rnd(120, 230); o.a += way * S.rnd(0.02, 0.3); }
                    else for (let i = 0; i < 3; i++) S.bit({ x: at[0], y: at[1], vx: S.rnd(-120, 120), vy: S.rnd(-230, -90), g: 900, life: 0.5, draw: function (c) { c.fillStyle = juice[o.kind]; c.beginPath(); c.ellipse(0, 0, 4.5, 3.4, 0, 0, TAU); c.fill(); } });
                    S.hear(o.life > 0 ? 'patter' : 'crunch');
                }
                o.near = near;
            });
            for (let i = olives.length - 1; i >= 0; i--) if (olives[i].life <= 0) olives.splice(i, 1);
            // The music box: twelve notes for one turn
            const beat1 = Math.floor((mule.a - origin) / TAU * 12);
            if (beat1 !== note) {
                note = beat1;
                S.hear('crank', [tune++, lap]);
                if (note % 3 === 0 && Math.abs(mule.speed) > 1.2) { const at = world(spot(mule.a, RX)), color = [COLORS[0], PALE, '#ffd34a'][Math.abs(note / 3) % 3]; S.bit({ x: at[0] + S.rnd(-20, 20), y: at[1] - 150, vx: S.rnd(-30, 30), vy: -110, g: -20, drag: 0.6, life: 1.3, turn: S.rnd(-0.3, 0.3), draw: function (c) { const q = A.pen(c); q.way([[6, 0], [6, -26], [18, -20]], INK, 7.5); q.way([[6, 0], [6, -26], [18, -20]], color, 4); q.oval(0, 1, 8, 6, color, 2.4, -0.4); } }); }
            }
            done = lap + Math.min(1, (high - low) / TAU);
            if (high - low < TAU) return;
            // One turn more: a ring of the star is finished
            lap++;
            low = high = mule.a;
            if (lap >= TURNS) return;
            S.hear('right', lap * 2);
            const next = riders.find(function (one) { return one.since === undefined; });
            if (next) { next.since = S.time; S.hear('boing'); }
            S.stars(cx, cy - 40, 10, COLORS[0]);
        }
        // A wheel that stands on its edge. Seen from the front it is round, seen from the side we see its carved edge
        function stone(ctx, p, a) {
            const at = spot(a, ROAD), y = at[1] - STONE + 10, x = at[0], nx = Math.cos(a), ny = Math.sin(a) * FLAT, w = Math.max(9, Math.abs(Math.sin(a)) * STONE), half = 31, s = Math.sin(a) >= 0 ? 1 : -1;
            p.oval(x, at[1] + 6, w * 0.9 + half * Math.abs(nx), 16, 'rgba(30,10,25,.35)');
            for (let i = -8; i <= 8; i++) p.oval(x + nx * i * half / 8, y + ny * i * half / 8, w + 2.4, STONE + 2.4, INK);
            for (let i = -8; i <= 8; i++) p.oval(x + nx * i * half / 8, y + ny * i * half / 8, w, STONE, '#a59ca6');
            // The carving on the edge
            const fx = x + nx * s * half, fy = y + ny * s * half, bx = x - nx * s * half, by = y - ny * s * half, out = nx * s > 0 ? -1 : 1;
            if (Math.abs(nx) > 0.2) for (let i = 0; i < 16; i++) {
                const t = roll + i * TAU / 16, c = Math.cos(t) * -out, h = Math.sin(t) * STONE;
                if (c < 0.05) continue;
                const reach = -out * -1 * Math.cos(t) * w; ctx.globalAlpha = Math.min(1, c * 2) * Math.min(1, (Math.abs(nx) - 0.2) * 3);
                p.way([[bx + reach, by + h], [fx + reach, fy + h]], i % 2 ? COLORS[1] : COLORS[0], 8); ctx.globalAlpha = 1;
            }
            // The face, with its star that rolls
            p.oval(fx, fy, w, STONE, '#d6cfd4', 2.6); p.oval(fx, fy, w * 0.84, STONE * 0.84, '#c2bac1');
            ctx.save(); ctx.translate(fx, fy); ctx.scale(w / STONE, 1); ctx.rotate(roll * s);
            window.RamadanGameArt.star(ctx, 0, 0, STONE * 0.72, '#8f8690'); window.RamadanGameArt.star(ctx, 0, 0, STONE * 0.62, COLORS[0]); p.dot(0, 0, STONE * 0.36, PALE, 2);
            for (let i = 0; i < 8; i++) p.at(0, 0, i * TAU / 8, 1, function () { p.dot(0, -STONE * 0.74, 5, COLORS[1]); });
            ctx.restore();
            p.oval(fx, fy, Math.max(5, w * 0.17), STONE * 0.17, '#6b442f', 2.4);
        }
        // Someone jumps on: from the side of the picture to the seat
        const arrive = function (one, x, y) { const t = clamp((S.time - one.since) / 0.7, 0, 1), soft = t * (2 - t), sx = cx + (one.who === 'cat' ? 1 : -1) * Math.min(S.W * 0.5, 480), sy = cy + 120; return [sx + (x - sx) * soft, sy + (y - sy) * soft - Math.sin(t * Math.PI) * 190, t]; };
        function drawTurn(ctx, p) {
            const a = mule.a, moving = Math.abs(mule.speed), dir = mule.speed < -0.05 ? -1 : 1, paste = clamp(done / TURNS, 0, 1), jig = Math.abs(Math.sin((a - origin) * 6)) * Math.min(1, moving);
            const end1 = spot(a, RX), end2 = spot(a + Math.PI, RX - 24), HIGH = 88;
            const facing = function (angle) { const way = -Math.sin(angle) * dir; return way >= 0 ? Math.max(0.42, way) : Math.min(-0.42, way); };
            const mulePart = function () {
                const flat = facing(a), friend = riders[2];
                ctx.save(); ctx.translate(end1[0], end1[1] + 26); ctx.scale(flat, 1);
                p.oval(0, 2, 74, 10, 'rgba(40,15,30,.25)');
                if (friend.since !== undefined) {
                    // The friend rides on the back of the mule
                    const at = arrive(friend, end1[0], end1[1] - 74), px = (at[0] - end1[0]) / flat, py = at[1] - end1[1] - 26;
                    if (at[2] >= 1) A.donkey(ctx, { step: mule.step, mule: true, time: S.time, mood: mule.dizzy > 0 ? 'shy' : 'happy', blink: S.blinks(6) });
                    ctx.save(); ctx.translate(px - 8, py + 26 - jig * 5); ctx.scale(Math.max(0.86, Math.abs(flat)) / Math.abs(flat), 1); S.people.figure(ctx, { place: S.place.town, who: S.game.who === 'girl' ? 'boy' : 'girl', look: 2, glow: 1, seated: true, mood: mule.dizzy > 0 ? 'wow' : 'happy', eyes: [0.6, 0], blink: S.blinks(2), up: moving > 1.5 ? 0.45 + 0.25 * Math.sin(S.time * 9) : 0, step: 0 }); ctx.restore();
                    if (at[2] < 1) A.donkey(ctx, { step: mule.step, mule: true, time: S.time, mood: 'happy', blink: false });
                } else A.donkey(ctx, { step: mule.step, mule: true, time: S.time, mood: mule.dizzy > 0 ? 'shy' : moving > 1.2 ? 'happy' : 'calm', blink: S.blinks(6) });
                ctx.restore();
                if (mule.dizzy > 0) for (let i = 0; i < 4; i++) { const t = S.time * 5 + i * TAU / 4; window.RamadanGameArt.star(ctx, end1[0] + (flat > 0 ? 70 : -70) + Math.cos(t) * 40, end1[1] - 150 + Math.sin(t) * 12, 9, '#ffd34a'); }
            };
            // The child pushes the other end of the beam
            const childPart = function () { const way = facing(a + Math.PI), lean = Math.sign(way); S.person(ctx, end2[0] - lean * 24, end2[1] + 32, 1, { step: mule.step * 0.8, mood: mule.dizzy > 0 ? 'wow' : moving > 0.3 ? 'happy' : 'calm', eyes: [lean * 0.8, 0], arms: [{ to: [lean * 30 - 9, -80], turn: 1.4 }, { to: [lean * 30 + 9, -84], turn: 1.4 }] }); };
            const tall = function (r, down) { return HIGH - r / RX * down; }, beam = function (r0, r1, angle, down) { const u = spot(angle, r0), v = spot(angle, r1); p.limb([[u[0], u[1] - tall(r0, down)], [v[0], v[1] - tall(r1, down)]], '#8a5c3e', 13); };
            const back1 = Math.sin(a) < 0;
            if (back1) mulePart(); else childPart();
            // The basin
            const wide = BASIN + 14;
            p.oval(cx, cy + 40, wide + 8, (wide + 8) * FLAT, 'rgba(40,15,30,.3)');
            p.oval(cx, cy + 34, wide, wide * FLAT, '#8f8078', 3.4); ctx.fillStyle = '#8f8078'; ctx.fillRect(cx - wide, cy - 4, wide * 2, 38); p.way([[cx - wide, cy - 2], [cx - wide, cy + 34]], INK, 3.4); p.way([[cx + wide, cy - 2], [cx + wide, cy + 34]], INK, 3.4);
            p.oval(cx, cy - 4, wide, wide * FLAT, '#cbbdb0', 3.4);
            p.oval(cx, cy, BASIN - 8, (BASIN - 8) * FLAT, mix('#6a5844', '#6f4a58', Math.min(1, paste * 1.6)), 2.6);
            // The star that comes out behind the stone
            ctx.save();
            ctx.translate(cx, cy);
            ctx.scale(1, FLAT);
            rings.forEach(function (ring, i) {
                if (i > lap || (i === lap && high - low < 0.02)) return;
                ctx.save();
                if (i === lap) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, BASIN, low, Math.min(high, low + TAU)); ctx.closePath(); ctx.clip(); }
                ring.put(ctx, 0, 0);
                ctx.restore();
            });
            ctx.restore();
            olives.forEach(function (o) { const at = spot(o.a, o.f * BASIN * 0.93); ctx.save(); ctx.translate(at[0], at[1] - o.hop); ctx.rotate(o.turn + o.hop * 0.05); ctx.scale(0.92, 0.92); S.olives[o.kind].put(ctx, 0, 0); ctx.restore(); });
            // What stands in the middle, from the back to the front
            const cat = riders[1], hen = riders[0], parts = [
                [Math.sin(a) * ROAD, function () { stone(ctx, p, a); }],
                [Math.sin(a) * 60, function () { beam(0, ROAD - 26, a, 6); }],
                [Math.sin(a) * 215, function () { beam(ROAD + 34, RX - 26, a, 6); }],
                [-Math.sin(a) * 150, function () { beam(0, RX - 38, a + Math.PI, 36); if (cat.since !== undefined) { const seat = spot(a + Math.PI, 128), at = arrive(cat, seat[0], seat[1] - tall(128, 36) - 5 - jig * 4); p.at(at[0], at[1], at[2] < 1 ? (1 - at[2]) * -6 : 0, 0.92 * facing(a + Math.PI), function () { ctx.scale(1, 1 / Math.max(0.42, Math.abs(facing(a + Math.PI)))); S.people.cat(ctx, 0.4, 1); }); } }],
                [0, function () {
                    p.oval(cx, cy + 6, 30, 13, '#5a3a2a', 2.6);
                    p.limb([[cx, cy + 4], [cx, cy - 214]], '#7a4f36', 25); p.way([[cx - 5, cy], [cx - 5, cy - 205]], '#a8764a', 4);
                    p.oval(cx, cy - 214, 19, 8, '#a8764a', 2.6);
                    if (hen.since !== undefined) { const at = arrive(hen, cx, cy - 214 - jig * 7); p.at(at[0], at[1], 0, 1.15 * (Math.cos(a) * dir > 0 ? 1 : -1), function () { A.hen(ctx, S.time * 3, '#d8743a', moving > 1.6 && jig > 0.7); }); }
                }]
            ];
            parts.sort(function (u, v) { return u[0] - v[0]; }).forEach(function (one) { one[1](); });
            if (back1) childPart(); else mulePart();
            // At the end the star leaves the stone table, stands up in front of us and flies away
            if (shine) {
                const t = clamp(shine * 1.5, 0, 1), up = t * t * (3 - 2 * t), gone = clamp((shine - 0.82) / 0.18, 0, 1), y = cy - up * Math.min(300, cy * 0.52) / zoom;
                ctx.save();
                ctx.globalAlpha = 1 - gone;
                const halo = ctx.createRadialGradient(cx, y, 40, cx, y, 380);
                halo.addColorStop(0, 'rgba(255,236,150,' + 0.85 * up + ')'); halo.addColorStop(1, 'rgba(255,236,150,0)');
                ctx.fillStyle = halo; ctx.fillRect(cx - 380, y - 380, 760, 760);
                for (let i = 0; i < 16; i++) p.at(cx, y, i * TAU / 16 + S.time * 0.5, 1, function () { p.way([[-13, -236 * up], [0, -236 * up - 90 * up], [13, -236 * up]], null, 0, true, i % 2 ? 'rgba(255,211,74,.75)' : 'rgba(255,255,255,.65)'); });
                ctx.translate(cx, y);
                const big = (zoom > 1 ? 1 : 1 + 0.16 * up) * (1 + gone * 0.5);
                ctx.scale(big, big * (FLAT + (1 - FLAT) * up));
                ctx.rotate(up * 1.6 + S.time * 0.25);
                p.dot(0, 0, BASIN - 8, '#6f4a58', 4);
                rings.forEach(function (ring) { ring.put(ctx, 0, 0); });
                ctx.restore();
            }
            // Show the gesture until the stone rolls
            if (done < 0.22 && !shine) { const t = S.time * 2.2, list = []; for (let i = 0; i <= 18; i++) { const at = spot(t + i * 0.1, 268); list.push([at[0], at[1] - 26]); } p.way(list, INK, 15); p.way(list, '#ffd34a', 9); const tip = spot(t + 1.95, 268); A.finger(ctx, tip[0], tip[1] - 26, 1.5, true); }
        }
        /* ----- The mats and the press ----- */
        const TALL = 34, WIDE = 104, base = function () { return cy + 150; }, top = function () { return base() - mats.length * TALL; }, plate = function () { return part === 'press' ? base() - MATS * TALL + lower * 62 - 14 : cy - 330; };
        function mat(ctx, p, x, y, squash, wet) {
            const h = TALL * squash;
            p.oval(x, y, WIDE + (1 - squash) * 26, 27, '#6b4a3a', 3); ctx.fillStyle = '#6b4a3a'; ctx.fillRect(x - WIDE - (1 - squash) * 26, y - h, (WIDE + (1 - squash) * 26) * 2, h);
            p.way([[x - WIDE - (1 - squash) * 26, y - h], [x - WIDE - (1 - squash) * 26, y]], INK, 3); p.way([[x + WIDE + (1 - squash) * 26, y - h], [x + WIDE + (1 - squash) * 26, y]], INK, 3);
            p.way([[x - WIDE, y - h * 0.4], [x, y + 26 - h * 0.4, x + WIDE, y - h * 0.4]], wet ? '#d8b020' : '#8a5f6a', 7 * squash);
            p.oval(x, y - h, WIDE + (1 - squash) * 26, 27, '#d8ae62', 3);
            for (let i = 1; i < 4; i++) p.oval(x, y - h, WIDE * (1 - i * 0.24), 27 * (1 - i * 0.24), null, 0) , p.ctx.beginPath(), p.ctx.ellipse(x, y - h, WIDE * (1 - i * 0.24), 27 * (1 - i * 0.24), 0, 0, TAU), p.ctx.strokeStyle = i % 2 ? '#a87a34' : '#c8452f', p.ctx.lineWidth = 3, p.ctx.stroke();
            p.oval(x, y - h, 12, 5, '#5a3a2a');
        }
        function drawPress(ctx, p) {
            const low = base(), high = cy - 372, level = plate();
            p.oval(cx, low + 42, 236, 34, 'rgba(40,15,30,.3)');
            // Frame
            [-1, 1].forEach(function (side) { p.limb([[cx + side * 196, low + 34], [cx + side * 196, high]], '#8a5c3e', 30); p.way([[cx + side * 190, low + 20], [cx + side * 190, high + 10]], '#a8764a', 5); });
            p.limb([[cx - 226, high], [cx + 226, high]], '#7a4f36', 38);
            // Stone table with its channel
            p.oval(cx, low + 26, 176, 42, '#8f8078', 3.4); ctx.fillStyle = '#8f8078'; ctx.fillRect(cx - 176, low + 4, 352, 22); p.oval(cx, low + 4, 176, 42, '#cbbdb0', 3.4); p.oval(cx, low + 5, 158, 34, oil > 0 ? mix('#9a8a80', '#e8c02c', Math.min(1, oil * 1.6)) : '#9a8a80', 2);
            p.way([[cx + 120, low + 36], [cx + 140, low + 58, cx + 140, low + 74]], INK, 16); p.way([[cx + 120, low + 36], [cx + 140, low + 58, cx + 140, low + 74]], '#cbbdb0', 11);
            if (oil > 0) { p.way([[cx + 120, low + 36], [cx + 140, low + 58, cx + 140, low + 76]], '#ffd32c', 6); if (push > 0.1 || drops > 0) p.way([[cx + 140, low + 74], [cx + 140 + Math.sin(S.time * 9) * 1.5, low + 112]], '#ffd32c', 5 + push * 3); }
            p.both('M0 0', INK, 1);
            // The bucket for the oil
            p.at(cx + 140, low + 156, 0, 1, function () { p.both('M-38 -48L-30 0Q0 8 30 0L38 -48z', '#c8783c'); p.oval(0, -48, 38, 9, '#8a4a24', 2.6); if (oil > 0) p.oval(0, -46 + (1 - oil) * 6, 33, 7, '#ffd32c'); p.line('M-34 -30Q0 -22 34 -30', '#e8a05a', 4); });
            mats.forEach(function (m, i) { const squash = part === 'press' ? 1 - lower * 0.36 : 1 - (m.shock || 0) * 0.3; mat(ctx, p, cx + m.x, low - i * TALL * (part === 'press' ? 1 - lower * 0.36 : 1), squash, oil > 0); });
            // Threads of oil down the pile
            if (oil > 0) { const next = A.dice(4); for (let i = 0; i < 15; i++) { const x = cx + next.between(-WIDE - 10, WIDE + 10), from = low - next() * MATS * TALL * (1 - lower * 0.36), long = next.between(18, 46); ctx.globalAlpha = clamp(oil * 2, 0, 1); p.way([[x, from], [x, from + long]], '#ffd32c', next.between(3, 6)); ctx.globalAlpha = 1; } }
            // Screw and plate
            p.limb([[cx, high - 60], [cx, level - 12]], '#a8764a', 26); for (let y = high - 40; y < level - 24; y += 17) p.way([[cx - 13, y + 5], [cx + 13, y - 5]], '#6b442f', 4);
            if (part === 'press') { p.limb([[cx - 122, level], [cx + 122, level]], '#6b442f', 22); }
            if (part === 'stack') {
                // The next mat comes on two ropes
                const x = cx + swing;
                if (!end && mats.length < MATS && !falls.some(function (f) { return !f.side; })) { p.way([[x - 74, high + 16], [x - 74, high + 84]], '#d8c08a', 5); p.way([[x + 74, high + 16], [x + 74, high + 84]], '#d8c08a', 5); mat(ctx, p, x, high + 118, 1, false); p.way([[x, high + 150], [x, top() - 40]], 'rgba(255,255,255,.35)', 3); }
                falls.forEach(function (f) { p.at(f.x, f.y, f.turn, 1, function () { mat(ctx, p, 0, 0, 1, false); }); });
                S.person(ctx, cx - 268, low + 70, 1.15, { mood: 'happy', eyes: [0.6, -0.5], up: 0, arms: [null, { to: [44, -112], pose: 'open', turn: 0.3 }] });
                S.person(ctx, cx + 268, low + 70, 1.32, { who: 'elder', look: 0, mood: 'calm', eyes: [-0.6, -0.5] });
            }
            if (part === 'stack' && !mats.length && !falls.length && !pause) A.finger(ctx, cx, low + 60, 1.4, Math.abs(swing) < 40);
            if (part === 'press') {
                // The bar, pulled down by the children on both sides
                const y = level - 74 + pullY * 74, tilt = pullY * 26;
                p.limb([[cx - 262, y + tilt], [cx + 262, y + tilt]], '#c98f52', 17);
                [[-1, S.game.who, S.game.look || 0], [1, S.game.who === 'girl' ? 'boy' : 'girl', 2]].forEach(function (one) {
                    const px = cx + one[0] * 250, py = low + 74, reach = (py - (y + tilt)) / 1.15, hang = Math.max(0, reach - 136);
                    S.person(ctx, px, py, 1.15, { who: one[1], look: one[2], hop: hang, mood: pullY > 0.4 ? 'wow' : 'happy', eyes: [0, -0.6], sway: pullY * one[0], arms: [{ to: [-15, -Math.min(136, reach) - hang + 2], turn: 1.57 }, { to: [15, -Math.min(136, reach) - hang + 2], turn: 1.57 }] });
                });
                // The right moment to push
                const wave = beat % 1, ring = 34 + 60 * (1 - wave);
                if (!end) { ctx.globalAlpha = 0.95; p.oval(cx, level - 74, 34, 34, 'rgba(255,211,74,.9)', 3); ctx.strokeStyle = wave > 0.8 || wave < 0.14 ? '#ffffff' : '#ffd34a'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(cx, level - 74, ring, 0, TAU); ctx.stroke(); p.way([[cx, level - 90], [cx, level - 62]], INK, 7); p.way([[cx - 11, level - 72], [cx, level - 58], [cx + 11, level - 72]], INK, 7); ctx.globalAlpha = 1; }
            }
        }
        function drop() {
            if (part !== 'stack' || pause > 0 || mats.length >= MATS || falls.some(function (f) { return !f.side; })) return;
            falls.push({ x: cx + swing, y: cy - 372 + 118, vy: 0, turn: 0, side: 0 });
            S.hear('step');
        }
        function press() {
            if (part !== 'press' || push > 0.35 || end) return;
            const wave = beat % 1, good = wave > 0.78 || wave < 0.16;
            push = 1;
            pushed += good ? 1.5 : 0.8;
            S.hear('push', good ? 1 : 0.5);
            S.text(cx, plate() - 140, good ? S.words.hop : '', '#ffd34a', 50);
            if (good) { S.stars(cx, plate() - 74, 8); S.shake = 0.35; }
            drops = 1.2;
            S.hear('trickle');
            for (let i = 0; i < 10; i++) S.bit({ x: cx + rnd(-WIDE, WIDE), y: base() - rnd(10, 120), vx: rnd(-120, 120), vy: rnd(-160, 0), g: 1200, life: 0.7, draw: function (c) { c.fillStyle = '#ffd32c'; c.beginPath(); c.ellipse(0, 0, 4, 7, 0, 0, TAU); c.fill(); } });
        }
        function next(name) { part = name; pause = 0.5; lift(); S.tell('part', name); }
        function update(dt) {
            pause = Math.max(0, pause - dt);
            if (part === 'turn') {
                // At the end the star shines, then we go to the press
                if (shine) {
                    shine = Math.min(1, shine + dt / 2.6);
                    mule.speed *= Math.exp(-dt * 4);
                    S.hear('rumble', 0);
                    if (shine > 0.5 && !cheer) { cheer = true; S.hear('gold'); S.text(cx, cy + 120, S.words.bravo, '#ffd34a', 52); S.stars(cx, cy - 280, 18, '#ffffff'); }
                    if (shine >= 1) { next('stack'); pause = 0.7; }
                    return;
                }
                // The beam comes under the finger: a little faster when the finger is in front, slower when it is behind
                const ahead = hand.on ? Math.atan(Math.tan(hand.last - mule.a)) * (hand.spin < 0 ? -1 : 1) : 0;
                const wanted = keys.turn ? 2.1 : clamp(hand.spin * (1 + 0.5 * clamp(ahead, -0.9, 0.9)), -2.3, 2.3), slow = mule.dizzy > 0 ? 0 : wanted, before = mule.a;
                hand.spin *= Math.exp(-dt * (hand.on ? 2.6 : 2));
                mule.speed += (slow - mule.speed) * Math.min(1, dt * 3.4);
                mule.a += mule.speed * dt;
                mule.step += mule.speed * dt * 5;
                mule.dizzy = Math.max(0, mule.dizzy - dt);
                hand.fast = Math.abs(hand.spin) > 11 ? hand.fast + dt : Math.max(0, hand.fast - dt * 2);
                if (hand.fast > 1.1 && !mule.dizzy) { mule.dizzy = 1.5; hand.fast = 0; hand.spin = 0; S.hear('heehaw'); S.tell('dizzy'); S.text(cx, cy - 290, S.words.dizzy, '#ffffff', 42); }
                rolled(mule.a - before, dt);
                S.hear('rumble', clamp(Math.abs(mule.speed) / 2.6, 0, 1) * 0.6);
                if (done >= TURNS) { shine = 0.001; olives.length = 0; S.hear('rumble', 0); S.hear('party'); S.stars(cx, cy, 22, COLORS[0]); S.stars(cx, cy - 100, 16); hand.spin = 0; }
            } else if (part === 'stack') {
                const tempo = Math.max(0.9, 1.5 + mats.length * (S.game.easy ? 0.1 : 0.24) - misses * 0.12);
                if (!pause) swing = Math.sin(S.time * tempo) * 150;
                mats.forEach(function (m) { m.shock = Math.max(0, (m.shock || 0) - dt * 5); });
                for (let i = falls.length - 1; i >= 0; i--) {
                    const f = falls[i];
                    f.vy += 2300 * dt; f.y += f.vy * dt; f.x += f.side * 170 * dt; f.turn += f.side * dt * 2.4;
                    if (f.side) { if (f.y > S.H + 90) falls.splice(i, 1); continue; }
                    if (f.y < top()) continue;
                    const under = mats.length ? mats[mats.length - 1].x : 0, gap = f.x - cx - under;
                    if (Math.abs(gap) > 88 + Math.min(4, misses) * 9) { f.side = gap > 0 ? 1 : -1; f.vy = -240; misses++; S.hear('boing'); S.tell('miss'); S.text(cx, top() - 60, S.words.oops, '#ff9d73', 44); continue; }
                    falls.splice(i, 1);
                    // It comes a little back to the middle, so that the pile never falls. After a few misses it is easier
                    mats.push({ x: clamp(under + gap * 0.8, -70, 70), shock: 1 });
                    neat += Math.max(0, 1 - Math.abs(gap) / 88);
                    S.hear('drop');
                    if (Math.abs(gap) < 14) { S.hear('right', mats.length * 2); S.text(cx, top() - 60, S.words.perfect, '#ffd34a', 44); S.stars(cx + under, top(), 10); }
                    if (mats.length >= MATS) { next('press'); beat = 0; pause = 0.9; S.hear('creak'); }
                }
            } else {
                beat += dt / 1.05;
                push = Math.max(0, push - dt * 2.6);
                pullY += ((push > 0.4 ? 1 : 0) - pullY) * Math.min(1, dt * 12);
                drops = Math.max(0, drops - dt);
                const wanted = clamp(pushed / PUSHES, 0, 1);
                lower += (wanted - lower) * Math.min(1, dt * 5);
                oil = Math.max(oil, wanted * 0.98);
                if (pushed >= PUSHES && !end) { end = 0.01; S.hear('party'); S.text(cx, cy - 200, S.words.gold_oil, '#ffd34a', 52); S.stars(cx + 140, base() + 100, 14); }
                if (end) end += dt;
            }
        }
        let from = null, wait = 0;
        const angle = function (x, y) { return Math.atan2((y - cy + 50) / 0.62, x - cx); };
        return {
            wide: 690, layout: layout, update: update,
            draw: function (ctx) { const p = A.pen(ctx); back.put(ctx, 0, 0); if (part === 'turn') { ctx.save(); ctx.translate(cx, cy); ctx.scale(zoom, zoom); ctx.translate(-cx, -cy); drawTurn(ctx, p); ctx.restore(); } else drawPress(ctx, p); },
            down: function (x, y) { hand.on = true; hand.last = angle(x, y); from = y; if (part === 'stack') drop(); if (part === 'press') press(); },
            move: function (x, y) {
                if (part === 'press' && from !== null && y - from > 60) { press(); from = y; }
                if (part !== 'turn' || !hand.on || Math.hypot(x - cx, y - cy + 50) < 26) return;
                const a = angle(x, y), step = Math.atan2(Math.sin(a - hand.last), Math.cos(a - hand.last));
                hand.last = a;
                hand.spin = clamp(hand.spin + step * 2.9, -16, 16);
            },
            up: function () { hand.on = false; from = null; },
            key: function (name, on) { if (name !== 'turn' && name !== 'up' && name !== 'down') return; keys.turn = on && part === 'turn'; if (on && part === 'stack') drop(); if (on && part === 'press') press(); },
            state: function () { return { kg: S.game.kg, part: part === 'turn' ? done / TURNS * 0.4 : part === 'stack' ? 0.4 + mats.length / MATS * 0.3 : 0.7 + 0.3 * Math.min(1, pushed / PUSHES), now: part, misses: misses }; },
            done: function () { return end > 1.9; },
            result: function () { const good = clamp(neat / MATS, 0, 1); return { kg: S.game.kg, neat: good, liters: S.game.kg / 5 * (0.86 + 0.14 * good) }; },
            bot: function (dt, skill) {
                wait -= dt;
                if (part === 'turn') hand.spin = 2 + skill * 2;
                if (wait > 0) return;
                if (part === 'stack' && !pause) { const under = mats.length ? mats[mats.length - 1].x : 0; if (Math.abs(swing - under) < 16 + (1 - skill) * 90) { drop(); wait = 0.9; } }
                if (part === 'press' && !pause && (beat % 1 > 0.9 || Math.random() > skill)) { press(); wait = 0.5; }
            }
        };
    };

    /* ---------- Jar: let the dark water go, fill the jar up to the line, and everybody tastes ---------- */
    STEPS.jar = function (S) {
        const looks = window.RamadanGamePeople.looks(S.place.town, S.game.who, S.game.look), total = S.game.liters || S.game.kg / 5, MARK = 0.86;
        let part = 'tap', cx = 320, cy = 600, back = null, water = 1, flow = 0, open = false, lost = 0, level = 0, pour = 0, spill = 0, end = 0, pause = 0, perfect = 0, cat = null, released = false, tried = 0;
        const bread = { x: 0, y: 0, on: false, oil: 0 }, table = [], drops = [];
        function layout(before) {
            cx = S.W / 2;
            cy = S.H < 1000 ? 520 : S.H * 0.52;
            back = A.picture([0, 0, S.W, S.H], S.k, function (p, c) {
                const wall = c.createLinearGradient(0, 0, 0, S.H);
                wall.addColorStop(0, '#8a5240'); wall.addColorStop(0.45, '#d9a468'); wall.addColorStop(1, '#a86a44');
                c.fillStyle = wall; c.fillRect(0, 0, S.W, S.H);
                const next = A.dice(33);
                for (let i = 0; i < 60; i++) { c.fillStyle = 'rgba(90,45,30,.1)'; c.fillRect(next() * S.W, next() * S.H, next.between(34, 90), next.between(16, 28)); }
                p.way([[-20, 70], [S.W + 20, 70]], INK, 38); p.way([[-20, 70], [S.W + 20, 70]], '#7a4f36', 30);
                decor(p, S.W, S.H, 0, 9);
                // Row of zellige
                const tints = ['#2f8a7a', '#f3ead2', '#23508a', '#e0a02d'], y = S.H - 118;
                c.fillStyle = INK; c.fillRect(0, y - 4, S.W, 130);
                for (let row = 0; row < 3; row++) for (let i = 0; i < S.W / 40 + 1; i++) { c.fillStyle = tints[(i + row * 2) % 4]; c.fillRect(i * 40 + 2, y + row * 40, 36, 36); window.RamadanGameArt.star(c, i * 40 + 20, y + row * 40 + 18, 11, tints[(i + row * 2 + 1) % 4]); }
            });
            seat();
        }
        /* ----- Everybody at the table ----- */
        function seat() {
            const w = Math.min(S.W, 760), y = cy + 140;
            table.length = 0;
            [[-0.36, 'me'], [-0.12, 'elder'], [0.13, 'friend'], [0.38, 'donkey']].forEach(function (one, i) { table.push({ who: one[1], x: cx + one[0] * w, y: one[1] === 'elder' ? y - 26 : y, full: table[i] ? table[i].full : 0, chew: 0 }); });
            table.forEach(function (one) { one.full = fed[one.who] || 0; });
            bread.home = [cx - w * 0.25, cy + 250]; bread.plate = [cx + w * 0.14, cy + 200];
            if (!bread.on) { bread.x = bread.home[0]; bread.y = bread.home[1]; }
        }
        const fed = {}, mouth = function (one) { return one.who === 'donkey' ? [one.x + 6, one.y - 62] : one.who === 'elder' ? [one.x, one.y - 118] : [one.x, one.y - 92]; };
        function next(name) { part = name; pause = 0.7; S.tell('part', name); open = released = false; }
        function update(dt) {
            pause = Math.max(0, pause - dt);
            if (part === 'tap') {
                flow += ((open && !pause ? 1 : 0) - flow) * Math.min(1, dt * 9);
                S.hear('trickle_on', flow > 0.2 ? flow : 0);
                if (flow > 0.05) {
                    if (water > 0) { water = Math.max(0, water - dt * flow * (0.2 + (1 - water) * 0.14)); if (water <= 0) S.tell('gold_out'); }
                    else { lost += dt * flow * 1.1; if (lost > 0.25 && !tried) { tried = 1; S.text(cx + 110, cy + 60, S.words.stop, '#ff6a4a', 56); } if (lost > 2.4) open = false; }
                }
                if (!open && water < 0.09 && flow < 0.3 && !released) { released = true; if (lost < 0.3) { perfect++; S.text(cx, cy - 60, S.words.perfect, '#ffd34a', 54); S.hear('right', 6); } S.stars(cx, cy, 12); S.hear('trickle_on', 0); setPart = 1; }
                if (released) { setPart -= dt; if (setPart < 0) next('fill'); }
            } else if (part === 'fill') {
                pour += ((open && !pause ? 1 : 0) - pour) * Math.min(1, dt * 7);
                S.hear('trickle_on', pour > 0.3 ? pour : 0);
                if (pour > 0.3) level += dt * (0.13 + level * 0.2) * pour;
                if (level > 1) { spill += (level - 1) * total; level = 1; if (!cat) { cat = { x: S.W + 60, step: 0 }; S.hear('meow'); S.tell('spill'); } if (spill > 1.6) open = false; }
                if (cat) { const x = cx + 175; if (cat.x > x) { cat.x -= 330 * dt; cat.step += dt * 15; } }
                if (!open && pour < 0.2 && level >= MARK - 0.055 && !end) {
                    if (level <= MARK + 0.05) { perfect++; S.text(cx, cy - 220, S.words.perfect, '#ffd34a', 56); S.stars(cx, cy - 60, 16); S.hear('right', 8); } else S.text(cx, cy - 220, S.words.bravo, '#ffffff', 50);
                    S.hear('trickle_on', 0); level = Math.min(level, 0.97); end = 0.01;
                }
                if (end) { end += dt; if (end > 1.3) { end = 0; next('taste'); } }
            } else {
                if (!bread.on) { bread.x += (bread.home[0] - bread.x) * Math.min(1, dt * 10); bread.y += (bread.home[1] - bread.y) * Math.min(1, dt * 10); }
                else if (Math.hypot(bread.x - bread.plate[0], bread.y - bread.plate[1]) < 74 && !bread.oil) { bread.oil = 1; S.hear('drop'); S.stars(bread.x, bread.y, 6, '#ffe36a'); }
                table.forEach(function (one) { one.chew = Math.max(0, one.chew - dt); });
                if (table.every(function (one) { return one.full; }) && !end) { end = 0.01; S.hear('party'); S.confetti(90); S.tell('feast'); }
                if (end) end += dt;
            }
            for (let i = drops.length - 1; i >= 0; i--) { drops[i].y += 260 * dt; if (drops[i].y > drops[i].end) drops.splice(i, 1); }
        }
        let setPart = 0;
        function feed(one) { if (one.full) return false; one.full = fed[one.who] = 1; one.chew = 1.6; bread.on = false; bread.oil = 0; bread.x = bread.home[0]; bread.y = bread.home[1]; const m = mouth(one); S.text(m[0], m[1] - 90, one.who === 'donkey' ? S.words.donkey : S.words.tasty, '#ffd34a', 46); S.hear('munch'); S.stars(m[0], m[1], 8); S.tell('tasty', one.who); return true; }
        function drawTap(ctx, p) {
            const w = Math.min(230, S.W * 0.37), top = cy - 250, low = cy + 90, line = top + 40 + (low - top - 40) * (1 - water * 0.44);
            const d = [[cx - w, top], [cx - w, low - 40], [cx - w, low, cx - w + 40, low], [cx + w - 40, low], [cx + w, low, cx + w, low - 40], [cx + w, top]];
            p.way([[cx - w - 14, top - 8], [cx - w - 14, low + 16], [cx + w + 14, low + 16], [cx + w + 14, top - 8]], INK, 4, true, '#b98a5e');
            ctx.save();
            p.way(d, null, 0, true, '#5a3a2c'); ctx.clip();
            const gold = ctx.createLinearGradient(0, top, 0, line);
            gold.addColorStop(0, '#ffe884'); gold.addColorStop(1, '#d8a818');
            const wave = function (y, size, speed) { const list = [[cx - w - 5, S.H]]; for (let x = cx - w - 5; x <= cx + w + 5; x += 12) list.push([x, y + Math.sin(x / 26 + S.time * speed) * size]); list.push([cx + w + 5, S.H]); return list; };
            const above = top + 40 + (1 - water) * (low - top) * 0.42 * 0.98 + lost * 12;
            p.way(wave(above, 3, 2), null, 0, true, gold);
            if (water > 0) p.way(wave(above + (low - above) * (1 - water * 0.47), 5, 3), '#8a5a4a', 4, true, '#3f2634');
            // Drops of oil that climb through the water: oil is lighter
            for (let i = 0; i < 9; i++) { const t = (S.time * 0.22 + i / 9) % 1, x = cx - w + 30 + (i * 97 % (w * 2 - 60)); if (water > 0.1) p.dot(x + Math.sin(S.time * 2 + i) * 8, low - 12 - t * (low - above) * water * 0.46, 5 + i % 3 * 2, '#e8c02c'); }
            p.oval(cx - w * 0.6, above + 22, 26, 6, 'rgba(255,255,255,.5)');
            ctx.restore();
            p.way(d, INK, 5);
            // Pipe, tap, basin
            const tx = cx + 40, ty = low + 16;
            p.limb([[tx, ty - 4], [tx, ty + 46]], '#c8783c', 28);
            if (flow > 0.05) { const color = water > 0 ? '#5a3a4c' : '#ffd32c'; p.way([[tx, ty + 56], [tx + Math.sin(S.time * 14) * 2, ty + 178]], INK, 20 * flow + 4); p.way([[tx, ty + 56], [tx + Math.sin(S.time * 14) * 2, ty + 178]], color, 20 * flow); }
            p.oval(tx, ty + 186, 96, 22, '#8f8078', 3.4); p.oval(tx, ty + 182, 80, 15, lost > 0.1 ? '#b8902c' : water < 1 ? '#4a2c3c' : '#5a4a48', 2);
            const turn = open ? 1.3 : 0;
            p.at(tx + 34, ty + 24, turn, 1, function () { p.limb([[-22, 0], [30, 0]], '#e0a02d', 13); p.dot(32, 0, 9, '#c8452f', 2.4); });
            A.bigHand(ctx, tx + 82, ty + 26 + (open ? 18 : 0), 1, looks, 'tap', 0.92, [260, 900]);
            if (!open && !released && !pause && water > 0.09) A.finger(ctx, cx - w * 0.55, ty + 96, 1.4, S.time % 2 < 1.4);
        }
        function drawFill(ctx, p) {
            const y = cy + 250;
            p.oval(cx, y + 8, 150, 20, 'rgba(40,15,30,.35)');
            p.at(cx, y, 0, 2.15, function () { A.jar(ctx, S.place.jar, { level: clamp(level, 0, 1), mark: MARK, time: S.time, pour: pour > 0.3 }); });
            const jx = cx + 128, jy = y - 480, tilt = -0.35 - pour * 0.75;
            if (pour > 0.25) { const from = [cx + 30, jy + 60], bottom = y - 378; p.way([from, [cx + 4, jy + 74, cx, bottom]], INK, 15 * pour + 4); p.way([from, [cx + 4, jy + 74, cx, bottom]], '#ffd32c', 15 * pour); }
            // Copper can and the hand that holds it
            p.at(jx, jy, tilt, 1, function () { p.limb([[62, -26], [106, -10, 70, 54]], '#a85a28', 11); p.both('M-52 -56L-44 62Q0 76 44 62L52 -56z', '#c8783c', 3); p.both('M-52 -56L-104 -74L-94 -40L-50 -18z', '#c8783c', 3); p.oval(0, -56, 52, 12, '#8a4a24', 3); p.oval(0, -54, 44, 8, '#ffd32c'); p.line('M-46 -14Q0 0 47 -14M-44 34Q0 48 44 34', '#e8a05a', 5); p.line('M-30 -36L-26 46', 'rgba(255,255,255,.45)', 8); });
            A.bigHand(ctx, jx + 60 + pour * 16, jy - 18 - pour * 48, 1, looks, 'tap', 0.95, [330, 860]);
            if (level > 0.985 || spill > 0) { p.oval(cx, y + 6, 100 + Math.min(60, spill * 40), 15, '#ffd32c', 2); }
            if (!open && !end && !pause && level < MARK - 0.055) A.finger(ctx, cx - 190, y - 60, 1.4, S.time % 2 < 1.4);
            if (cat) p.at(cat.x, y + 34, 0, -1.7, function () { S.people.cat(ctx, cat.x > cx + 178 ? cat.step : Math.sin(S.time * 8) * 0.2, 1); });
        }
        function drawTaste(ctx, p) {
            const w = Math.min(S.W * 1.02, 800);
            // Behind the table
            table.forEach(function (one) {
                const open1 = bread.on && bread.oil && !one.full && Math.hypot(bread.x - mouth(one)[0], bread.y - mouth(one)[1]) < 230, chewing = one.chew > 0, mood = chewing ? Math.sin(S.time * 18) > 0 ? 'happy' : 'calm' : open1 ? 'wow' : one.full ? 'happy' : 'calm', look = [clamp((bread.x - one.x) / 200, -1, 1), clamp((bread.y - one.y + 90) / 200, -0.4, 1)];
                if (one.who === 'donkey') {
                    // He looks in through the window
                    const x = one.x, y = one.y;
                    p.way([[x - 82, y + 40], [x - 82, y - 140], [x - 70, y - 206, x, y - 212], [x + 70, y - 206, x + 82, y - 140], [x + 82, y + 40]], INK, 5, true, '#ffc27a');
                    ctx.save(); ctx.beginPath(); ctx.rect(x - 80, y - 260, 160, 298); ctx.clip(); p.at(x + 62, y + 92, 0, -1.25, function () { A.donkey(ctx, { step: 0, time: S.time, mood: chewing || one.full ? 'happy' : 'calm', blink: S.blinks(4) }); }); ctx.restore();
                    p.way([[x - 92, y + 40], [x + 92, y + 40]], INK, 18); p.way([[x - 92, y + 40], [x + 92, y + 40]], '#8a5c3e', 12);
                } else S.person(ctx, one.x, one.y + (one.who === 'elder' ? 60 : 50), one.who === 'elder' ? 1.42 : 1.25, { who: one.who === 'elder' ? 'elder' : one.who === 'me' ? S.game.who : S.game.who === 'girl' ? 'boy' : 'girl', look: one.who === 'me' ? S.game.look || 0 : one.who === 'elder' ? 0 : 2, mood: mood, eyes: look, noShade: true, hop: end ? Math.abs(Math.sin(S.time * 8 + one.x)) * 12 : 0, up: end ? 0.5 + 0.3 * Math.sin(S.time * 9 + one.x) : 0 });
            });
            // Low table with tea, olives, bread and oil
            const y = cy + 160;
            p.oval(cx, y + 96, w * 0.49, 96, '#7a4a30', 4); p.oval(cx, y + 80, w * 0.49, 96, '#b5763f', 4); p.oval(cx, y + 80, w * 0.45, 84, '#c98a4e');
            for (let i = 0; i < 24; i++) { const a = i * TAU / 24; window.RamadanGameArt.star(ctx, cx + Math.cos(a) * w * 0.415, y + 80 + Math.sin(a) * 76, 7, i % 2 ? '#f3ead2' : '#2f8a7a'); }
            const b = bread.plate;
            p.oval(b[0], b[1] + 8, 66, 25, '#23508a', 3); p.oval(b[0], b[1] + 4, 56, 19, '#f8f6ee', 2); p.oval(b[0], b[1] + 5, 45, 13, '#e8b81c'); p.oval(b[0] - 12, b[1] + 1, 15, 4, '#fff0a8');
            const o = [cx - w * 0.02, y + 50]; p.oval(o[0], o[1] + 6, 36, 14, '#c8452f', 2.6); for (let i = 0; i < 12; i++) { ctx.save(); ctx.translate(o[0] - 20 + i % 5 * 10, o[1] - 2 + Math.floor(i / 5) * 5); ctx.rotate(i); ctx.scale(0.7, 0.7); S.olives[['black', 'green', 'turning'][i % 3]].put(ctx, 0, 0); ctx.restore(); }
            // Teapot
            p.at(cx + w * 0.33, y + 96, 0, 1, function () { A.teapot(ctx, 0); });
            // Round bread
            p.oval(bread.home[0], bread.home[1] + 12, 72, 30, '#a8642c', 3); p.oval(bread.home[0], bread.home[1] + 4, 72, 30, '#e0a45a', 3); p.oval(bread.home[0], bread.home[1], 54, 20, '#edc07c'); [-24, 0, 24].forEach(function (d) { p.oval(bread.home[0] + d, bread.home[1] - 2, 5, 2.4, '#b5763f'); });
            if (!end) {
                p.at(bread.x, bread.y, -0.3, 1, function () { p.both('M-30 10Q-34 -14 -8 -20Q22 -24 28 -4Q26 14 0 16Q-22 18 -30 10z', bread.oil ? '#e8b02c' : '#f0cf94', 2.8); p.line('M-26 9Q-4 16 24 2', bread.oil ? '#a8780c' : '#b5763f', 4); if (bread.oil) p.oval(-6, -8, 12, 4, '#fff0a8'); });
                A.bigHand(ctx, bread.x + 26, bread.y - 6, 1, looks, 'bread', 0.95, [170, 800]);
                if (!bread.on && !pause) { const goal = table.find(function (one) { return !one.full; }), t = (S.time * 0.55) % 1.35, a = bread.home, m = goal && mouth(goal); if (m && t < 1) { const x = t < 0.5 ? a[0] + (b[0] - a[0]) * t * 2 : b[0] + (m[0] - b[0]) * (t - 0.5) * 2, y1 = t < 0.5 ? a[1] + (b[1] - a[1]) * t * 2 : b[1] + (m[1] - b[1]) * (t - 0.5) * 2; ctx.globalAlpha = 0.9; A.finger(ctx, x, y1 - 30 * Math.sin((t % 0.5) * TAU), 1.2, true); ctx.globalAlpha = 1; } }
            }
        }
        let wait = 0;
        return {
            wide: 620, layout: layout, update: update,
            draw: function (ctx) { const p = A.pen(ctx); back.put(ctx, 0, 0); if (part === 'tap') drawTap(ctx, p); else if (part === 'fill') drawFill(ctx, p); else drawTaste(ctx, p); },
            down: function (x, y) {
                if (part !== 'taste') { open = !released && !end; return; }
                // Touching somebody is enough for the little ones
                const one = table.find(function (seat1) { const m = mouth(seat1); return Math.hypot(m[0] - x, m[1] - y) < 78; });
                if (one && !bread.on && !pause && !end) { feed(one); return; }
                bread.on = !end; bread.x = x; bread.y = y;
            },
            move: function (x, y) { if (part !== 'taste' || !bread.on) return; bread.x = x; bread.y = y; if (bread.oil) { const one = table.find(function (seat1) { const m = mouth(seat1); return !seat1.full && Math.hypot(m[0] - x, m[1] - y) < 66; }); if (one) feed(one); } },
            up: function () { if (part !== 'taste') { open = false; return; } bread.on = false; bread.oil = 0; },
            key: function (name, on) { if (name !== 'turn' && name !== 'up' && name !== 'down') return; if (part !== 'taste') { open = on && !released && !end; return; } if (on && !pause) { const one = table.find(function (seat1) { return !seat1.full; }); if (one) feed(one); } },
            state: function () { return { liters: Math.max(0, total - lost - spill), part: part === 'tap' ? (1 - water) * 0.35 : part === 'fill' ? 0.35 + level * 0.4 : 0.75 + table.filter(function (one) { return one.full; }).length / 16, now: part, level: level, water: water }; },
            done: function () { return part === 'taste' && end > 2.8; },
            result: function () { return { liters: Math.max(3, total - lost - spill), perfect: perfect }; },
            bot: function (dt, skill) {
                wait -= dt;
                if (pause) return;
                if (part === 'tap') open = !released && water > 0.02 + 0.02 * skill;
                else if (part === 'fill') open = !end && level < MARK - 0.035 + (1 - skill) * 0.2;
                else if (wait < 0) { const one = table.find(function (seat1) { return !seat1.full; }); if (one) feed(one); wait = 0.9; }
            }
        };
    };

    /* ---------- The photo of the end: the family, the donkey, the jar and the tree who laughs ---------- */
    STEPS.photo = function (S, target, width, game, below) {
        const w = 760, h = 800, k = width / w, place = A.places[game.place], strips = A.land(place, k), saved = [S.place, S.game, S.k];
        target.width = width;
        target.height = Math.round(h * k) + (below || 0);
        const ctx = target.getContext('2d'), p = A.pen(ctx);
        S.place = place; S.game = Object.assign({ look: 0 }, game);
        ctx.setTransform(k, 0, 0, k, 0, 0);
        A.sky(ctx, w, 640, 0.86, 0);
        A.scenery(ctx, strips, w, 560, (strips.seat - w * 0.24) / 0.28);
        A.soil(ctx, place, w, 560, 1000, 0);
        const olives = A.olives(k), next = A.dice(6), tx = 545, ty = 600;
        [[-120, 430], [120, 420], [0, 500], [-60, 380], [80, 360]].forEach(function (at) { ctx.save(); ctx.translate(tx + at[0], ty - at[1]); ctx.scale(1.2, 1.1); A.bunch(31, k, true).put(ctx, 0, 0); ctx.restore(); });
        ctx.save(); ctx.translate(tx, ty); A.trunk(k).put(ctx, 0, 0); A.face(ctx, { look: [-0.6, 0.2], mood: 'laugh', time: 0.14 }); ctx.restore();
        [[-150, 380, 3], [150, 380, 10], [-70, 470, 17], [80, 480, 24], [0, 400, 3]].forEach(function (at) { ctx.save(); ctx.translate(tx + at[0], ty - at[1]); A.bunch(at[2], k).put(ctx, 0, 0); for (let i = 0; i < 6; i++) { ctx.save(); ctx.translate(next.between(-70, 70), next.between(-40, 60)); olives[['black', 'turning', 'green'][i % 3]].put(ctx, 0, 0); ctx.restore(); } ctx.restore(); });
        ctx.save(); ctx.translate(178, 700); ctx.scale(1.25, 1.25); A.donkey(ctx, { step: 0.2, mood: 'happy', time: 0 }); A.saddle(ctx, 1, false); A.saddle(ctx, 1, true); ctx.restore();
        const list = game.players && game.players.length ? game.players : [{ who: game.who || 'boy', look: game.look || 0 }, { who: game.who === 'girl' ? 'boy' : 'girl', look: 2 }];
        S.person(ctx, 652, 700, 1.4, { who: 'elder', look: 0, mood: 'happy', eyes: [-0.5, 0], blink: false });
        const room = Math.min(120, 330 / list.length);
        list.forEach(function (one, i) { S.person(ctx, 420 + (i - (list.length - 1) / 2) * room, 742 + i % 2 * 12, 1.28, { who: one.who || 'boy', look: one.look || 0, mood: 'happy', up: i % 2 ? 0 : 0.55, eyes: [0, 0], blink: false }); });
        ctx.save(); ctx.translate(248, 776); ctx.scale(0.92, 0.92); A.jar(ctx, place.jar, {}); ctx.restore();
        S.place = saved[0]; S.game = saved[1]; S.k = saved[2];
        return p;
    };
}());
