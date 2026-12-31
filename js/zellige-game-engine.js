/* Engine of the zellige game: size of the screen, time, finger, keyboard, small flying things, and the first steps: the clay under the feet, the kiln, the bowls of colour.
   ZelligeGame(canvas, options) plays one step at a time. Fez: knead, fire, glaze, cut, lay. Tetouan: knead, trace, paint, fire, lay (js/zellige-game-steps.js); free: free creation.
   options: { calm, touch, names: { colors, shapes }: [arabic, latin], words, stamp: lines of the stamp, top: function giving the first free pixel, sound: { name: function }, on: function (name, value) } */
(function () {
    'use strict';

    const A = window.ZelligeArt, Z = window.ZelligeShapes, TAU = Math.PI * 2, clamp = A.clamp, mix = A.mix;
    const rnd = function (from, to) { return from + Math.random() * (to - from); };
    const pick = function (list) { return list[Math.floor(Math.random() * list.length)]; };
    const shuffle = function (list) { const out = list.slice(); for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)), one = out[i]; out[i] = out[j]; out[j] = one; } return out; };
    // Quick at the beginning, slow at the end
    const ease = function (t) { const x = clamp(t, 0, 1); return 1 - Math.pow(1 - x, 3); };

    window.ZelligeSteps = window.ZelligeSteps || {};
    window.ZelligeGame = function (canvas, options) {
        const ctx = canvas.getContext('2d'), words = options.words || {};
        let step = null, frame = 0, last = 0, paused = false, quality = 1, slow = 0, ended = false, painted = 0, robot = null, main = null;
        const S = {
            W: 900, H: 900, unit: 1, k: 1, top: 150, time: 0, game: null, panel: null, city: 'fes', calm: options.calm, words: words, names: options.names || { colors: {}, shapes: {} }, stamp: options.stamp || ['', '', ''],
            people: window.RamadanGamePeople.cast(), bits: [], texts: [], rnd: rnd, pick: pick, shuffle: shuffle, ease: ease, shake: 0, asked: 0, right: 0,
            hear: function (name, a, b) { if (options.sound && options.sound[name]) options.sound[name](a, b); },
            tell: function (name, value) { if (options.on) options.on(name, value); },
            colorName: function (id) { return S.names.colors[id]; }, shapeName: function (id) { return S.names.shapes[id]; },
            text: function (x, y, text, color, size) { if (text) S.texts.push({ x: x, y: y, text: text, color: color || '#ffffff', size: size || 34, age: 0 }); },
            // { x, y, vx, vy, g, life, turn, spin, draw: function (ctx) }
            bit: function (one) { if (S.bits.length < 240) S.bits.push(Object.assign({ age: 0, life: 1.2, vx: 0, vy: 0, g: 900, turn: 0, spin: 0, drag: 0 }, one)); },
            drops: function (x, y, count, color, power) { for (let i = 0; i < count; i++) { const r = rnd(3, 8); S.bit({ x: x + rnd(-14, 14), y: y, vx: rnd(-190, 190) * (power || 1), vy: rnd(-330, -90) * (power || 1), g: 1100, life: rnd(0.4, 0.8), draw: function (c) { c.fillStyle = color; c.beginPath(); c.ellipse(0, 0, r, r * 0.8, 0, 0, TAU); c.fill(); } }); } },
            // Small pieces of tile
            chips: function (x, y, count, color) { for (let i = 0; i < count; i++) { const r = rnd(4, 10), a = rnd(0, 3); S.bit({ x: x, y: y, vx: rnd(-260, 260), vy: rnd(-320, 60), g: 1000, life: rnd(0.4, 0.8), turn: a, spin: rnd(-12, 12), draw: function (c) { c.fillStyle = i % 3 ? color : A.BACK; c.beginPath(); c.moveTo(-r, r * 0.5); c.lineTo(r * 0.2, -r); c.lineTo(r, r * 0.7); c.closePath(); c.fill(); c.strokeStyle = 'rgba(30,15,40,.6)'; c.lineWidth = 1.2; c.stroke(); } }); } },
            stars: function (x, y, count, color) { for (let i = 0; i < count; i++) { const a = i * TAU / count, size = rnd(5, 10); S.bit({ x: x, y: y, vx: Math.cos(a) * rnd(120, 280), vy: Math.sin(a) * rnd(120, 280), g: 160, drag: 2, life: 0.9, spin: 4, draw: function (c) { window.RamadanGameArt.star(c, 0, 0, size, color || '#ffd34a'); } }); } },
            // Confetti in the shapes of the panel
            confetti: function (count) { const ids = Object.keys(Z.SHAPES).filter(function (id) { return Z.SHAPES[id].city === S.city; }), colors = Z.PALETTES[S.city]; for (let i = 0; i < count; i++) { const color = Z.COLORS[pick(colors)], id = pick(ids), r = rnd(9, 17); S.bit({ x: rnd(0, S.W), y: rnd(-S.H * 0.5, -10), vx: rnd(-30, 30), vy: rnd(80, 220), g: 90, drag: 0.4, life: 5, turn: rnd(0, 6), spin: rnd(-4, 4), draw: function (c) { A.shape(c, id, r, color, 'front'); } }); } },
            // A person of the town. o as in js/ramadan-game-people.js
            person: function (c, x, y, size, o) { c.save(); c.translate(x, y); c.scale(size, Math.abs(size)); if (!o.seated && !o.noShade) { c.fillStyle = 'rgba(40,15,30,.22)'; c.beginPath(); c.ellipse(0, 0, 34, 6, 0, 0, TAU); c.fill(); } S.people.figure(c, Object.assign({ place: S.city, who: S.game.who, look: S.game.look || 0, glow: 1, mood: 'happy', eyes: [0, 0], blink: S.blinks(o.look || 0), arms: o.cheer ? [{ to: [-46 - Math.sin(S.time * 9) * 4, -138], turn: -0.3 - Math.sin(S.time * 9) * 0.2, pose: 'open' }, { to: [46 + Math.sin(S.time * 9) * 4, -138], turn: 0.3 + Math.sin(S.time * 9) * 0.2, pose: 'open' }] : [null, null] }, o)); c.restore(); },
            // The master of the workshop. talk: he shows something with his hand
            master: function (c, x, y, size, o) { const m = o || {}, wave = Math.sin(S.time * 5) * 4, clap = Math.abs(Math.sin(S.time * 6)) * 15; S.person(c, x, y, size, { who: 'elder', look: 0, eyes: m.eyes || [0.5, 0.1], mood: m.mood || 'happy', sway: Math.sin(S.time * 1.4) * 0.5, arms: m.clap ? [{ to: [-3 - clap, -76], turn: 0.9 }, { to: [5 + clap, -76], turn: -0.9 }] : m.talk ? [{ to: [-34, -52], turn: -0.3 }, { to: [50, -92 + wave], turn: 1.1, pose: 'open' }] : [{ to: [-32, -50], turn: -0.3 }, { to: [32, -50], turn: 0.3 }] }); },
            blinks: function (n) { return (S.time * 0.9 + n * 1.37) % 3.6 < 0.13; },
            looks: function () { return window.RamadanGamePeople.looks(S.city, S.game.who, S.game.look || 0); },
            // The workshop behind, painted once
            back: function (floor) { const key = [S.city, Math.round(S.W), Math.round(S.k * 100), Math.round(floor)].join(); if (!shop || shop.key !== key) shop = { key: key, pic: A.workshop(S.W, S.H, Math.max(0.5, S.k), S.city, floor) }; return shop.pic; },
            colorOf: function (orbit) { const g = S.game.colors; return Z.COLORS[g && g[orbit] ? g[orbit] : S.panel.orbits[orbit].color]; },
            // One question of the master: right the first time or not
            count: function (good) { S.asked++; if (good) S.right++; }
        };
        let shop = null;

        function resize() {
            const w = canvas.clientWidth, h = canvas.clientHeight;
            if (!w || !h) return;
            S.unit = h / 900;
            if (w / S.unit < 400) S.unit = w / 400;
            // On a phone held sideways the bowls and their names are bigger
            S.big = clamp(0.64 / S.unit, 1, 1.5);
            S.W = w / S.unit;
            S.H = h / S.unit;
            S.tall = S.W < 640;
            S.top = Math.max(70, (options.top ? options.top() : 130) / S.unit);
            const k = Math.min(window.devicePixelRatio || 1, 2) * quality;
            canvas.width = Math.round(w * k);
            canvas.height = Math.round(h * k);
            S.k = k * S.unit;
            if (step) step.layout();
            if (paused && step) draw();
        }

        /* game: { panel: id, who, look, easy, colors: { group: colour }, shapes: shapes to cut, bot } */
        function play(name, game) {
            S.game = Object.assign({ panel: 'wall', who: 'boy', look: 0, easy: false }, game);
            S.panel = Z.panel(S.game.panel, S.game.open, S.game.way);
            S.city = S.panel.city;
            S.time = S.asked = S.right = 0;
            S.bits = [];
            S.texts = [];
            S.shake = 0;
            ended = false;
            main = null;
            S.people.clear();
            step = null;
            const next = window.ZelligeSteps[name](S);
            next.name = name;
            step = next;
            resize();
            if (next.begin) next.begin();
            last = 0;
            if (!frame) frame = requestAnimationFrame(loop);
            S.tell('change', state());
        }
        const state = function () { return step && Object.assign({ step: step.name, ended: ended }, step.state()); };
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
            S.shake = Math.max(0, S.shake - dt * 2.6);
            // good: 0 to 1, for the stars at the end
            if (!ended && step.done()) { ended = true; S.tell('end', Object.assign({ good: S.asked ? S.right / S.asked : 1 }, step.result ? step.result() : null)); }
        }
        function draw() {
            ctx.setTransform(S.k, 0, 0, S.k, 0, 0);
            ctx.globalAlpha = 1;
            if (S.shake && !S.calm) ctx.translate(Math.sin(S.time * 70) * S.shake * 6, Math.cos(S.time * 61) * S.shake * 4);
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

        /* ---------- Finger, mouse, keyboard, and the robot of the demonstration and of the tests ---------- */
        const at = function (x, y) { return [x / S.unit, y / S.unit]; };
        const down = function (x, y, id) { if (!step || paused || robot || ended || main !== null) return; main = id || 0; const p = at(x, y); if (step.down) step.down(p[0], p[1]); };
        const move = function (x, y, id) { if (!step || paused || robot || ended || (main !== null && main !== (id || 0))) return; const p = at(x, y); if (step.move) step.move(p[0], p[1], main !== null); };
        const up = function (id) { if (!step || main !== (id || 0)) return; main = null; if (step.up && !robot) step.up(); };
        resize();
        return {
            play: play, state: state, resize: resize, down: down, move: move, up: up,
            key: function (name, on) { if (step && !paused && !robot && !ended && step.key) step.key(name, on); },
            pause: function (on) { paused = on; last = 0; if (on) S.hear('quiet'); },
            stop: function () { cancelAnimationFrame(frame); frame = 0; step = null; S.hear('quiet'); },
            dress: function (who, look) { if (S.game) { S.game.who = who; if (look !== undefined) S.game.look = look; if (step) draw(); } },
            bot: function (skill) { robot = skill === false ? null : function (dt) { if (step.bot && !ended) step.bot(dt, skill === undefined ? 1 : skill); }; },
            // For the tests: a lot of time at once, without drawing
            run: function (seconds) { for (let t = 0; t < seconds && step && !ended; t += 1 / 60) update(1 / 60); return state(); },
            stage: S, step: function () { return step; }, redraw: function () { if (step) draw(); },
            photo: function (target, width, game, below) { window.ZelligeSteps.photo(S, target, width, game, below); }
        };
    };

    /* ---------- The clay is kneaded with the feet, in a round basin. The bubbles of air must go, or the tile breaks in the kiln ---------- */
    window.ZelligeSteps.knead = function (S) {
        const ash = S.city === 'tetouan', NEED = S.game.easy ? 20 : 28;
        let cx = 0, cy = 0, rx = 0, ry = 0, k = 1, part = 0, last = -1, lastTime = 0, run = 0, wait = 1.4, phase = 'knead', t = 0, moulded = 0, active = 0, stones = 0, missed = 0, beat = 0;
        const feet = [{ lift: 0 }, { lift: 0 }], body = { x: 0, to: 0 }, prints = [], bubbles = [], bumps = [];
        const depth = function (x) { const d = clamp((x - cx) / rx, -1, 1); return Math.sqrt(1 - d * d); };
        function stomp(x, y) {
            if (phase !== 'knead') return;
            const side = x < body.x ? 0 : 1, alternate = side !== last, quick = S.time - lastTime < 1;
            if (feet[side].lift > 0.5) return;
            run = alternate && quick ? run + 1 : 0;
            last = side;
            lastTime = S.time;
            active = 1;
            body.to = clamp(x - (side ? 1 : -1) * 13 * k, cx - rx * 0.62, cx + rx * 0.62);
            feet[side].lift = 1;
            feet[side].x = x;
            feet[side].y = clamp(y, cy - ry * 0.7, cy + ry * 0.7);
            feet[side].power = alternate ? 1 : 0.4;
        }
        function land(foot, side) {
            const x = clamp(foot.x, cx - rx * 0.86, cx + rx * 0.86), y = clamp(foot.y, cy - ry * 0.75 * depth(x), cy + ry * 0.75 * depth(x)), color = mix(A.WET, '#8a6248', 0.3);
            part += foot.power / NEED;
            S.hear('stomp', [side, run]);
            S.drops(body.x + (side ? 13 : -13) * k, cy + 4, 5, color);
            prints.push({ x: x, y: y, side: side, age: 0 });
            if (prints.length > 12) prints.shift();
            for (let i = bubbles.length - 1; i >= 0; i--) if (Math.hypot(bubbles[i].x - x, (bubbles[i].y - y) * 1.6) < 74) { burst(bubbles[i], true); bubbles.splice(i, 1); }
            for (let i = bumps.length - 1; i >= 0; i--) if (Math.hypot(bumps[i].x - x, (bumps[i].y - y) * 1.6) < 66) { const b = bumps[i]; bumps.splice(i, 1); S.hear('stone'); S.text(b.x, b.y - 70, S.words.stone, '#ffe27a', 30); S.bit({ x: b.x, y: b.y, vx: b.x < cx ? -380 : 380, vy: -520, life: 1.3, spin: 9, draw: function (c) { const p = A.pen(c); p.oval(0, 0, 15, 11, '#8b8f99', 2.6); } }); }
            if (run && run % 8 === 0) { S.text(cx, S.top + 70, S.pick(S.words.many || ['']), '#ffd766', 40); S.stars(body.x, cy - 90 * k, 8); S.hear('clap'); }
        }
        function burst(b, mine) { S.hear('bubble'); S.drops(b.x, b.y, mine ? 9 : 4, '#c9a184'); if (mine) { part += 1.6 / NEED; S.text(b.x, b.y - 60, S.words.bubble, '#ffffff', 32); S.count(true); } else { missed++; S.count(false); } }
        return {
            layout: function () { cx = S.W / 2; cy = S.H - (S.tall ? 170 : 150); rx = Math.min(S.W * 0.46, 330); ry = rx * 0.34; k = clamp((cy - S.top - 30) / 172, 1.2, 2.9); if (!body.x) body.x = body.to = cx; },
            update: function (dt) {
                active = Math.max(0, active - dt * 0.7);
                body.x += (body.to - body.x) * Math.min(1, dt * 9);
                feet.forEach(function (foot, side) { if (foot.lift > 0) { foot.lift -= dt * 5.5; if (foot.lift <= 0) { foot.lift = 0; land(foot, side); } } });
                prints.forEach(function (p) { p.age += dt; });
                if (phase === 'knead') {
                    wait -= dt;
                    if (wait < 0 && bubbles.length < 3) { const x = cx + S.rnd(-0.7, 0.7) * rx; bubbles.push({ x: x, y: cy + S.rnd(-0.45, 0.6) * ry * depth(x), age: 0 }); wait = S.rnd(1.5, 2.8); S.hear('blub'); S.tell('bubble'); }
                    for (let i = bubbles.length - 1; i >= 0; i--) { bubbles[i].age += dt; if (bubbles[i].age > (S.game.easy ? 7 : 4.6)) { burst(bubbles[i], false); bubbles.splice(i, 1); } }
                    if (stones < 2 && part > 0.3 + stones * 0.35) { stones++; const x = cx + (stones % 2 ? 0.45 : -0.45) * rx; bumps.push({ x: x, y: cy + ry * 0.25 }); S.tell('stone'); }
                    if (ash && part < 0.4) { beat -= dt; if (beat < 0) { beat = 0.05; S.bit({ x: cx + S.rnd(-0.5, 0.5) * rx, y: cy - 210, vx: S.rnd(-10, 10), vy: 60, g: 260, life: 0.85, draw: function (c) { c.fillStyle = 'rgba(120,120,128,.75)'; c.fillRect(-2, -2, 4, 4); } }); } }
                    if (part >= 1) { phase = 'mould'; t = 0; bubbles.length = 0; bumps.length = 0; S.tell('part', 'mould'); S.hear('gift'); }
                } else { t += dt; if (moulded < 4 && t > 0.7 + moulded * 0.42) { moulded++; S.hear('thud'); S.shake = 0.35; } }
            },
            draw: function (c) {
                const p = A.pen(c), wet = clamp(part, 0, 1), color = mix(ash ? '#a89a8c' : '#b78d6b', mix('#c39470', '#d5a680', 0.4), wet);
                S.back(S.H * 0.6).put(c);
                if (!S.tall) S.master(c, cx - rx - 130, S.H - 130, Math.min(2.3, k), { clap: run > 5 || phase !== 'knead', eyes: [0.6, 0.2] });
                else if (cx > 180) S.master(c, 54, cy - ry - 26, Math.min(1.2, k * 0.55), { clap: run > 5, eyes: [0.6, 0.3] });
                // Basin
                p.both('M' + (cx - rx - 24) + ' ' + cy + 'v34Q' + (cx - rx * 0.8) + ' ' + (cy + ry + 74) + ' ' + cx + ' ' + (cy + ry + 74) + 'T' + (cx + rx + 24) + ' ' + (cy + 34) + 'v-34z', '#a9643c', 4);
                p.oval(cx, cy, rx + 24, ry + 15, '#d08a5c', 4);
                p.oval(cx, cy + 4, rx, ry, color, 3);
                c.save(); c.beginPath(); c.ellipse(cx, cy + 4, rx - 2, ry - 2, 0, 0, TAU); c.clip();
                // Rough at the beginning, smooth and shiny at the end
                const next = A.dice(8);
                for (let i = 0; i < 46; i++) { const x = cx + next.between(-1, 1) * rx, y = cy + next.between(-1, 1) * ry, r = next.between(8, 26); c.globalAlpha = (1 - wet) * 0.55; p.oval(x, y, r, r * 0.4, i % 2 ? '#8f6a50' : ash ? '#8d8a88' : '#d7b495'); }
                c.globalAlpha = 0.25 + wet * 0.45; p.oval(cx - rx * 0.3, cy - ry * 0.45, rx * 0.36, ry * 0.13, '#ffffff'); c.globalAlpha = 1;
                prints.forEach(function (f) { c.globalAlpha = clamp(1 - f.age / 3.4, 0, 1) * 0.8; p.oval(f.x, f.y, 27, 11, mix(color, '#5a3a2a', 0.4), 0, f.side ? 0.12 : -0.12); [-15, -7, 1, 9, 16].forEach(function (d, i) { p.oval(f.x + (f.side ? -d : d), f.y - 13 + Math.abs(i - 1.4) * 1.3, 4.4 - i * 0.4, 2.6, mix(color, '#5a3a2a', 0.4)); }); });
                c.globalAlpha = 1;
                c.restore();
                bumps.forEach(function (b) { p.oval(b.x, b.y + 2, 24, 9, 'rgba(60,30,20,.35)'); p.oval(b.x, b.y - 5, 17, 12, '#8b8f99', 2.8); p.oval(b.x - 5, b.y - 9, 5, 3, '#c5cad4'); });
                bubbles.forEach(function (b) { const r = 34 * S.ease(b.age / 1.1) * (1 + 0.05 * Math.sin(S.time * 14)); p.oval(b.x, b.y, r * 1.15, r * 0.5, 'rgba(90,50,30,.35)'); p.oval(b.x, b.y - r * 0.4, r, r * 0.82, mix(color, '#ffffff', 0.34), 3); p.oval(b.x - r * 0.34, b.y - r * 0.68, r * 0.24, r * 0.15, 'rgba(255,255,255,.85)'); });
                // The child, clothes lifted, bare legs in the clay
                const skin = S.looks().skin, hop = Math.max(feet[0].lift, feet[1].lift) * 5 + (phase === 'mould' ? Math.abs(Math.sin(S.time * 9)) * 9 : 0);
                c.save(); c.translate(body.x, cy + 6); c.scale(k, k);
                feet.forEach(function (foot, i) {
                    const d = i ? 1 : -1, up = Math.sin(clamp(foot.lift, 0, 1) * Math.PI) * 22 + hop * 0.4, fx = d * 13;
                    p.limb([[d * 9, -46 - hop], [d * (15 + up * 0.3), -27 - up * 0.9, fx, -6 - up]], skin, 10);
                    if (up > 1) { p.oval(fx + d * 3, -3 - up, 10, 5, color, 1.6); } else { p.oval(fx, -2, 13, 5, mix(color, '#ffffff', 0.12)); c.strokeStyle = 'rgba(80,45,30,.5)'; c.lineWidth = 1.2; c.beginPath(); c.ellipse(fx, -2, 13, 5, 0, 0, TAU); c.stroke(); }
                });
                c.translate(0, -25 - hop);
                S.person(c, 0, 0, 1, { seated: true, noShade: true, step: active * S.time * 11, sway: Math.sin(S.time * 7) * active, cheer: phase === 'mould' || run > 7, eyes: [0, 0.4], look: S.game.look });
                c.restore();
                // The front of the basin and the tiles that come out of the mould
                if (moulded) for (let i = 0; i < moulded; i++) { const age = t - 0.7 - i * 0.42, size = Math.min(76, S.W / 5.6), x = S.tall ? cx + (i - 1.5) * (size + 12) : cx + rx + 110 + (i % 2) * (size + 14), y = (S.tall ? Math.min(S.H - 34, cy + ry + 46) : S.H - 170 + Math.floor(i / 2) * (size * 0.8)) - Math.max(0, 1 - age * 5) * 120; c.save(); c.translate(x, y); p.both('M' + -size / 2 + ' ' + -size * 0.34 + 'h' + size + 'v' + size * 0.62 + 'h' + -size + 'z', '#9b6f52', 3); p.both('M' + -size / 2 + ' ' + -size * 0.44 + 'h' + size + 'v' + size * 0.56 + 'h' + -size + 'z', '#c99a78', 3); p.line('M' + -size * 0.36 + ' ' + -size * 0.3 + 'h' + size * 0.4, 'rgba(255,255,255,.5)', 4); c.restore(); }
                if (part < 0.12 && phase === 'knead' && !S.game.demo) { const side = Math.floor(S.time * 1.6) % 2 ? 1 : -1; A.finger(c, body.x + side * rx * 0.36, cy + ry * 0.2, 1.05, (S.time * 1.6) % 1 < 0.45); }
            },
            down: stomp,
            key: function (name, on) { if (!on) return; if (name === 'left') stomp(body.x - 13 * k, cy); else if (name === 'right') stomp(body.x + 13 * k, cy); else if (bubbles.length) stomp(bubbles[0].x, bubbles[0].y); else stomp(body.x + (last ? -13 : 13) * k, cy); },
            state: function () { return { part: clamp(part, 0, 1), phase: phase }; },
            done: function () { return phase === 'mould' && t > 3; },
            bot: function (dt, skill) { beat = beat || 0; this.wait = (this.wait || 0) - dt; if (this.wait > 0) return; this.wait = 0.34 / skill; const b = bubbles.filter(function (one) { return one.age > 0.7; })[0]; if (b && Math.random() < 0.6 * skill) stomp(b.x, b.y); else stomp(body.x + (last ? -1 : 1) * 14 * k + S.rnd(-30, 30), cy + S.rnd(-10, 20)); }
        };
    };

    /* ---------- The kiln: olive stones keep the fire going. Not too cold, not too hot ---------- */
    window.ZelligeSteps.fire = function (S) {
        const glazed = S.city === 'tetouan', WIDTH = S.game.easy ? 0.21 : 0.15, NEED = S.game.easy ? 8 : 10;
        let size = 1, x = 0, y = 0, heat = 0.12, cook = 0, hold = false, again = 0, phase = 'fire', t = 0, arm = 0, hot = 0, all = 0, said = 0, child = [0, 0, 1], heap = [0, 0], roar = 0;
        const flying = [], spots = [];
        const zone = function () { return 0.58 + Math.sin(S.time * 0.45) * (S.game.easy ? 0.04 : 0.12); };
        for (let row = 0; row < 3; row++) for (let i = 0; i < (row ? 4 : 2); i++) spots.push([(i - (row ? 1.5 : 0.5)) * 68, -394 + row * 72]);
        function feed() {
            if (phase !== 'fire' || arm > 0.55) return;
            arm = 1;
            S.hear('scoop');
            for (let i = 0; i < 7; i++) flying.push({ t: -i * 0.02, sx: child[0] + 52 * child[2], sy: child[1] - 60 * child[2], ex: x + S.rnd(-34, 34) * size, ey: y - 22 * size, turn: S.rnd(0, 6), last: i === 6 });
        }
        return {
            layout: function () { size = Math.min(S.W * 0.94 / 524, (S.H - S.top - (S.tall ? 110 : 60)) / 640, 1.12); x = S.W / 2; y = S.H - (S.tall ? 96 : 48); child = S.tall ? [66, S.H - 22, 1.28] : [x - 330 * size, S.H - 34, 1.95]; heap = S.tall ? [S.W - 58, S.H - 20] : [x + 330 * size, S.H - 30]; },
            update: function (dt) {
                arm = Math.max(0, arm - dt * 3.4);
                if (hold) { again -= dt; if (again < 0) { again = 0.34; feed(); } }
                for (let i = flying.length - 1; i >= 0; i--) { const f = flying[i]; f.t += dt * 2.6; if (f.t >= 1) { flying.splice(i, 1); if (f.last && phase === 'fire') { heat = Math.min(1.08, heat + 0.115); S.hear('blaze'); S.stars(x, y - 60 * size, 5, '#ffb52e'); } } }
                if (phase === 'fire') {
                    heat = Math.max(0.04, heat - dt * (S.game.easy ? 0.085 : 0.125));
                    const off = heat - zone(), good = Math.abs(off) < WIDTH;
                    all += dt;
                    if (good) cook += dt / NEED; else if (Math.abs(off) < WIDTH * 1.7) cook += dt / NEED * 0.3;
                    if (off > WIDTH) { hot += dt; if (Math.random() < dt * 14) S.bit({ x: x + S.rnd(-80, 80) * size, y: y - 440 * size, vx: S.rnd(-30, 30), vy: -120, g: -60, drag: 0.6, life: 1.5, draw: function (c) { c.fillStyle = 'rgba(70,60,70,.4)'; c.beginPath(); c.arc(0, 0, 24, 0, TAU); c.fill(); } }); }
                    if (S.time > 2.5 && S.time - said > 5) { if (off > WIDTH) { said = S.time; S.tell('hot'); S.hear('hiss'); } else if (off < -WIDTH && S.time > 4) { said = S.time; S.tell('cold'); } }
                    const level = clamp(heat, 0, 1) * 0.9; if (Math.abs(level - roar) > 0.06) { roar = level; S.hear('roar', level); }
                    if (cook >= 1) { phase = 'open'; t = 0; S.hear('roar', 0); S.hear('gift'); S.tell('part', 'open'); S.count(hot < all * 0.25); S.count(all < NEED * 2.2); S.count(true); }
                } else { t += dt; heat = Math.max(0.05, heat - dt * 0.3); }
            },
            draw: function (c) {
                const p = A.pen(c), z = zone(), off = heat - z, state = phase === 'open' ? 'good' : off > WIDTH ? 'hot' : off < -WIDTH ? 'cold' : 'good';
                S.back(S.H * (S.tall ? 0.72 : 0.8)).put(c);
                if (!S.tall && S.W > 1150) S.master(c, x - 520 * size, S.H - 60, 1.95, { talk: state !== 'good', clap: phase === 'open', eyes: [0.7, 0] });
                c.save(); c.translate(x, y); c.scale(size, size);
                A.kiln(c, clamp(heat, 0, 1), S.time, function () {
                    spots.forEach(function (spot, i) {
                        const out = phase === 'open' ? Math.abs(Math.sin(t * 7 + i)) * 12 : 0, shiver = state === 'cold' ? Math.sin(S.time * 46 + i) * 1.8 : 0;
                        c.save(); c.translate(spot[0] + shiver, spot[1] - out);
                        if (glazed) { const orbit = i % S.panel.orbits.length, id = S.panel.orbits[orbit].shape, color = S.colorOf(orbit); A.shape(c, id, 30, color, 'raw'); c.globalAlpha = clamp(cook, 0, 1); A.shape(c, id, 30, color, 'front'); c.globalAlpha = 1; }
                        else { const color = mix('#b9a184', '#dd7a3e', clamp(cook, 0, 1)); p.both('M-28 -28h56v56h-56z', color, 2.6); p.line('M-22 -22h26', 'rgba(255,255,255,.4)', 4); }
                        // They have faces: the child sees at once how they feel
                        const wide = state === 'hot' ? 5 : 4; [-8, 8].forEach(function (e) { p.oval(e, -4, wide, S.blinks(i) ? 0.8 : wide + 0.6, '#ffffff', 1.4); p.dot(e, -3.4, 2.2, A.INK); });
                        if (state === 'good') p.line('M-7 7Q0 15 7 7', A.INK, 2.4); else if (state === 'cold') p.line('M-7 11l3.500 -3l3.500 3l3.500 -3l3.500 3', A.INK, 2.2); else { p.oval(0, 11, 5, 5.5, '#7a1f2a', 1.6); p.both('M20 -16q7 9 0 12q-7 -3 0 -12z', '#9fdcff', 1.2); }
                        c.restore();
                    });
                });
                // The dial on the top of the kiln
                const r = 82, dy = -556, angle = function (v) { return Math.PI * (1 + clamp(v, 0, 1.05)); };
                p.oval(0, dy, r + 9, r + 9, '#7a4526', 4); p.oval(0, dy, r, r, '#fff6e0', 3);
                const arc = function (from, to, color) { c.strokeStyle = color; c.lineWidth = 22; c.lineCap = 'butt'; c.beginPath(); c.arc(0, dy, r - 17, angle(from), angle(to)); c.stroke(); };
                arc(0, z - WIDTH, '#7fc4ea'); arc(z + WIDTH, 1, '#e5563a'); arc(z - WIDTH, z + WIDTH, '#39b260');
                const a = angle(heat); p.line('M0 ' + dy + 'L' + Math.cos(a) * (r - 14) + ' ' + (dy + Math.sin(a) * (r - 14)), A.INK, 8); p.dot(0, dy, 11, '#e4483a', 3);
                p.line('M-46 ' + (dy + 40) + 'h92', '#e3d3b0', 15); if (cook > 0.02) p.line('M-46 ' + (dy + 40) + 'h' + 92 * clamp(cook, 0, 1), '#e08a2a', 11);
                c.restore();
                // Heap of olive stones, the child with the shovel, the cat that likes the warm place
                const hx = heap[0], hy = heap[1], w = S.tall ? 54 : 84;
                p.both('M' + (hx - w) + ' ' + hy + 'Q' + (hx - w * 0.5) + ' ' + (hy - w * 1.05) + ' ' + hx + ' ' + (hy - w * 1.05) + 'T' + (hx + w) + ' ' + hy + 'z', '#6b4430', 3);
                const next = A.dice(6); for (let i = 0; i < 26; i++) { const px = next.between(-0.8, 0.8), py = next() * (1 - Math.abs(px)) * 0.86; p.oval(hx + px * w, hy - 6 - py * w, 5.4, 3.4, i % 3 ? '#8a5a3e' : '#a9744e', 1, next() * 3); }
                c.save(); c.translate(S.tall ? hx - 14 : hx + 6, hy - w * 0.92); c.scale(S.tall ? 0.8 : 1.3, S.tall ? 0.8 : 1.3); S.people.cat(c, 0, 1); c.restore();
                const lift = Math.sin(clamp(arm, 0, 1) * Math.PI), sh = [40 + lift * 16, -52 - lift * 22];
                S.person(c, child[0], child[1], child[2], { eyes: [0.7, -0.2], mood: state === 'hot' ? 'calm' : 'happy', hop: phase === 'open' ? Math.abs(Math.sin(S.time * 9)) * 10 : 0, arms: [{ to: [14 + lift * 10, -44 - lift * 6], turn: 1.2 }, { to: sh, turn: 1.2 }], hold: function (h) { const q = A.pen(h); q.limb([[2, -36], [sh[0] + 16, sh[1] - 8]], '#b9793f', 4); q.both('M' + (sh[0] + 14) + ' ' + (sh[1] - 18) + 'q22 -6 30 4q2 12 -8 16q-14 4 -26 -4z', '#8d95a3', 2.2); if (!lift) q.oval(sh[0] + 30, sh[1] - 12, 10, 5, '#6b4430', 1.4); } });
                flying.forEach(function (f) { if (f.t < 0) return; const fx = f.sx + (f.ex - f.sx) * f.t, fy = f.sy + (f.ey - f.sy) * f.t - Math.sin(f.t * Math.PI) * 90; p.oval(fx, fy, 7, 4.6, '#7a4d36', 1.4, f.turn + f.t * 9); });
                if (S.time < 6 && all < 4 && !S.game.demo && flying.length === 0 && heat < z - WIDTH) A.finger(c, x, y - 60 * size, 1.15, (S.time * 1.8) % 1 < 0.45);
            },
            down: function () { hold = true; again = 0.42; feed(); },
            up: function () { hold = false; },
            key: function (name, on) { if (name === 'turn' || name === 'up') { if (on) { hold = true; again = 0.42; feed(); } else hold = false; } },
            state: function () { return { part: clamp(cook, 0, 1), heat: heat, zone: zone(), phase: phase }; },
            done: function () { return phase === 'open' && t > 2.4; },
            bot: function (dt, skill) { this.wait = (this.wait || 0) - dt; if (this.wait > 0) return; if (heat + flying.length / 7 * 0.115 < zone() - 0.02) { feed(); this.wait = 0.36 / Math.max(0.5, skill); } }
        };
    };

    /* ---------- The bowls of colour: the master says a name, the child finds the bowl ---------- */
    window.ZelligeSteps.glaze = function (S) {
        const need = [], bowls = [];
        S.panel.orbits.forEach(function (orbit) { if (need.indexOf(orbit.color) < 0 && orbit.color !== 'tin') need.push(orbit.color); });
        const others = shuffle(Z.PALETTES.fes.filter(function (id) { return need.indexOf(id) < 0; }));
        while (need.length < 3) need.push(others.pop());
        if (need.length > 5) need.length = 5;
        const seen = shuffle(need.concat(others.slice(0, 5 - need.length)));
        seen.forEach(function (id) { bowls.push({ id: id, x: 0, y: 0, lid: 0, shake: 0 }); });
        // First with the names on the boards, then by heart
        const calls = shuffle(need).concat(shuffle(need).slice(0, S.game.easy ? 0 : 3));
        let now = 0, tries = 0, waiting = 0, r = 60, rest = [0, 0], tile = { x: 0, y: 0 }, held = false, dip = null, select = -1, moved = 0, start = [0, 0], side = 60, blind = false;
        const done = [];
        const ask = function () { tries = waiting = 0; if (now === need.length && !S.game.easy) { blind = true; S.tell('part', 'blind'); } S.tell('call', { kind: 'color', id: calls[now] }); S.hear('call'); };
        const near = function (x, y) { let best = null, gap = 1e9; bowls.forEach(function (b) { const d = Math.hypot(b.x - x, (b.y - y) * 1.2); if (d < gap) { gap = d; best = b; } }); return gap < r * 1.35 ? best : null; };
        function choose(b) {
            if (dip || now >= calls.length) return;
            if (b.id === calls[now]) { S.count(!tries); dip = { b: b, t: 0, x: tile.x, y: tile.y, wet: false }; S.tell('right', { kind: 'color', id: b.id }); }
            else { tries++; b.shake = 1; b.lid = 1; S.hear('clack'); S.tell('wrong', { kind: 'color', id: b.id, wanted: calls[now] }); }
        }
        return {
            layout: function () {
                const n = bowls.length, room = S.H - S.top;
                if (S.tall) { r = Math.min(S.W / 6.9, room / 9.4); bowls.forEach(function (b, i) { const first = i < 3; b.x = S.W / 2 + (first ? i - 1 : i - 3.5) * r * 2.26; b.y = S.H - (first ? r * 4.6 : r * 1.95); }); }
                else { r = Math.min(74 * S.big, S.W / (n * 2.7)); bowls.forEach(function (b, i) { b.x = S.W / 2 + (i - (n - 1) / 2) * r * 2.4; b.y = S.H - r * 2.3; }); }
                const free = bowls[0].y - r * 0.6 - S.top; side = Math.min(118, free * 0.42); rest = [S.W / 2, S.top + free * 0.44];
                if (!dip) { tile.x = rest[0]; tile.y = rest[1]; }
            },
            begin: ask,
            update: function (dt) {
                waiting += dt;
                bowls.forEach(function (b) { b.shake = Math.max(0, b.shake - dt * 2); b.lid = Math.max(0, b.lid - dt * 1.3); });
                if (dip) {
                    dip.t += dt * 1.15;
                    const t = dip.t, b = dip.b, above = b.y - r * 1.15;
                    if (t < 0.35) { const u = ease(t / 0.35); tile.x = dip.x + (b.x - dip.x) * u; tile.y = dip.y + (above - dip.y) * u; }
                    else if (t < 0.6) { tile.y = above + (t - 0.35) / 0.25 * r * 0.95; if (!dip.wet && t > 0.5) { dip.wet = true; S.hear('dip'); S.drops(b.x, b.y - 6, 12, Z.COLORS[b.id]); } }
                    else if (t < 1.05) { tile.y = above + r * 0.95 - ease((t - 0.6) / 0.45) * r * 1.2; if (Math.random() < dt * 16) S.bit({ x: tile.x + S.rnd(-20, 20), y: tile.y + side * 0.45, vy: 60, life: 0.5, draw: function (c) { c.fillStyle = Z.COLORS[b.id]; c.beginPath(); c.ellipse(0, 0, 4, 6, 0, 0, TAU); c.fill(); } }); }
                    else if (t > 1.5) { done.push(b.id); now++; dip = null; tile.x = rest[0]; tile.y = rest[1] - 40; S.hear('gift'); if (now < calls.length) ask(); else S.tell('call', null); }
                } else if (!held) { tile.x += (rest[0] - tile.x) * Math.min(1, dt * 7); tile.y += (rest[1] - tile.y) * Math.min(1, dt * 7); }
            },
            draw: function (c) {
                const p = A.pen(c), help = tries > 1 || S.game.easy && waiting > 3 || waiting > 9;
                S.back(S.H * 0.56).put(c);
                if (!S.tall) { S.master(c, S.W / 2 - Math.min(S.W * 0.36, 460), S.H - r * 3.7, 2, { talk: true, eyes: [0.6, 0.2] }); }
                // Table
                const top = Math.min.apply(null, bowls.map(function (b) { return b.y; })) - r * 0.75;
                p.both('M-20 ' + top + 'H' + (S.W + 20) + 'V' + (S.H + 20) + 'H-20z', '#a9643c', 4); p.fill('M-20 ' + top + 'H' + (S.W + 20) + 'v12H-20z', '#d08a5c');
                // The tiles already coloured stand on the edge of the table
                done.forEach(function (id, i) { const w = Math.min(42, S.W / 11), x = 26 + w / 2 + i * (w + 9), y = top - w * 0.42; c.save(); c.translate(x, y); c.scale(w, w); A.piece(c, square(), Z.COLORS[id], 'front', 1 / w, i, 0, 0, 0.8); c.strokeStyle = A.INK; c.lineWidth = 2.4 / w; c.stroke(square()); c.restore(); });
                bowls.forEach(function (b, i) {
                    c.save(); c.translate(Math.sin(b.shake * 40) * b.shake * 9, 0);
                    A.bowl(c, b.x, b.y, r, Z.COLORS[b.id], blind && !(help && b.id === calls[now]) && b.lid <= 0 ? null : S.colorName(b.id), { time: S.time, big: S.tall ? 1 : S.big, lid: b.lid > 0 ? Math.max(0, b.lid - 0.75) * 3 : undefined, glow: !dip && now < calls.length && help && b.id === calls[now] });
                    if (select === i) { c.strokeStyle = '#ffffff'; c.lineWidth = 5; c.setLineDash([12, 9]); c.beginPath(); c.ellipse(b.x, b.y, r * 1.14, r * 0.5, 0, 0, TAU); c.stroke(); c.setLineDash([]); }
                    c.restore();
                });
                // The tile between two fingers
                if (now < calls.length || dip) {
                    const color = dip && dip.wet ? Z.COLORS[dip.b.id] : null, sink = dip && dip.t > 0.35 && dip.t < 1 ? 1 : 0;
                    c.save();
                    if (sink) { c.beginPath(); c.rect(0, 0, S.W, dip.b.y + 4); c.clip(); }
                    c.save(); c.translate(tile.x, tile.y); c.rotate(-0.05 + Math.sin(S.time * 2) * 0.03); c.scale(side, side);
                    A.piece(c, square(), '#cf8f62', 'back', 1 / side, 2, 0, 0, 0.8); if (color) A.piece(c, square(), color, 'front', 1 / side, 2, 0, 0, 0.8);
                    c.strokeStyle = A.INK; c.lineWidth = 3 / side; c.stroke(square()); c.restore(); c.restore();
                    A.reach(c, tile.x + side * 0.4, tile.y - side * 0.5, S.looks(), side / 88, -1.95);
                    if (now === 0 && !dip && !held && waiting > 1.2 && !S.game.demo) { const b = bowls.filter(function (one) { return one.id === calls[0]; })[0], u = (S.time * 0.5) % 1; if (waiting > 5) A.finger(c, tile.x + (b.x - tile.x) * ease(u * 1.3), tile.y + side * 0.3 + (b.y - tile.y - side * 0.3) * ease(u * 1.3), 1.1, u < 0.85); }
                }
            },
            down: function (x, y) { if (dip) return; start = [x, y]; moved = 0; if (Math.abs(x - tile.x) < side && Math.abs(y - tile.y) < side) held = true; else { const b = near(x, y); if (b) choose(b); } },
            move: function (x, y, on) { if (!on || !held || dip) return; moved = Math.max(moved, Math.hypot(x - start[0], y - start[1])); tile.x = x; tile.y = y; },
            up: function () { if (!held) return; held = false; const b = near(tile.x, tile.y + side * 0.4); if (b && moved > 20) choose(b); },
            key: function (name, on) { if (!on) return; if (name === 'left' || name === 'right') select = (select + (name === 'left' ? -1 : 1) + bowls.length) % bowls.length; else if (name === 'turn' && select >= 0) choose(bowls[select]); },
            state: function () { return { part: now / calls.length, wanted: calls[now] }; },
            spot: function () { return { tile: [tile.x, tile.y], bowls: bowls.map(function (b) { return [b.id, b.x, b.y]; }) }; },
            done: function () { return now >= calls.length && !dip; },
            bot: function (dt, skill) { this.wait = (this.wait === undefined ? 0.8 : this.wait) - dt; if (this.wait > 0 || dip) return; this.wait = 0.9 / skill; if (now < calls.length) choose(Math.random() < 0.7 + skill * 0.3 ? bowls.filter(function (b) { return b.id === calls[now]; })[0] : S.pick(bowls)); },
            bowls: bowls
        };
    };
    let tileShape = null;
    const square = function () { return tileShape || (tileShape = new Path2D('M-.47 -.5H.47Q.5 -.5 .5 -.47V.47Q.5 .5 .47 .5H-.47Q-.5 .5 -.5 .47V-.47Q-.5 -.5 -.47 -.5z')); };
}());
