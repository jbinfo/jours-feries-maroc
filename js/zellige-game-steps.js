/* Steps of the zellige game: the shape is cut with the hammer (Fez) or with the knife in the soft clay (Tetouan), the pieces are painted, the panel is laid by symmetry, then it goes to its place. Also free creation and the picture to keep.
   Each step gives layout, update, draw, down, move, up, key, state, done, bot. S: see js/zellige-game-engine.js */
(function () {
    'use strict';

    const A = window.ZelligeArt, Z = window.ZelligeShapes, TAU = Math.PI * 2, clamp = A.clamp, mix = A.mix, STEPS = window.ZelligeSteps = window.ZelligeSteps || {};

    /* ---------- One shape after the other. soft: raw clay and a knife that follows the line; otherwise a glazed tile and small blows along the line ---------- */
    const edges = function (soft) {
        return function (S) {
            const list = S.game.shapes, colors = Z.PALETTES[S.city];
            let at = 0, x = 0, y = 0, T = 400, marks = [], path = null, middle = [0, 0], scale = 1, phase = 'cut', t = 0, hand = [0, 0], swing = 0, now = 0, way = 0, idle = 0, cracks = 0, lastHit = 0, color = '#fff', left = 0, trail = [];
            const id = function () { return list[Math.min(at, list.length - 1)]; };
            // The line, in the units of the world
            function prepare() {
                const points = Z.SHAPES[id()].points, box = Z.bounds(points), size = Math.max(box[2] - box[0], box[3] - box[1]);
                scale = T * 0.72 / size;
                middle = [(box[0] + box[2]) / 2, (box[1] + box[3]) / 2];
                path = A.trace(points);
                const line = Z.flat(points, 10), out = []; let sum = 0;
                line.forEach(function (p, i) { const q = line[(i + 1) % line.length]; sum += Math.hypot(q[0] - p[0], q[1] - p[1]); });
                const n = Math.round(clamp(sum * scale / 42, S.game.easy ? 10 : 14, S.game.easy ? 16 : 26)), gap = sum / n;
                let want = gap / 2, gone = 0;
                line.forEach(function (p, i) { const q = line[(i + 1) % line.length], d = Math.hypot(q[0] - p[0], q[1] - p[1]); while (want <= gone + d + 1e-9 && out.length < n) { const u = (want - gone) / d; out.push({ x: x + (p[0] + (q[0] - p[0]) * u - middle[0]) * scale, y: y + (p[1] + (q[1] - p[1]) * u - middle[1]) * scale, done: marks[out.length] && marks.length === n ? marks[out.length].done : false }); want += gap; } gone += d; });
                marks = out;
                // The highest point first
                if (!marks.some(function (m) { return m.done; })) { now = marks.reduce(function (best, m, i) { return m.y < marks[best].y ? i : best; }, 0); way = 0; }
            }
            const reset = function () { marks = []; phase = 'cut'; t = idle = 0; trail = []; color = soft ? '#c39a78' : Z.COLORS[colors[(at * 2 + S.panel.orbits.length) % 5]]; prepare(); left = marks.length; S.tell('trace', id()); };
            function finish() { phase = 'free'; t = 0; S.shake = soft ? 0 : 0.5; S.hear(soft ? 'pull' : 'crumble'); S.count(!cracks); cracks = 0; S.chips(x, y, 14, soft ? '#b98a68' : color); }
            function hit(m) {
                m.done = true;
                left--;
                idle = 0;
                S.hear(soft ? 'slice' : 'tak', (marks.length - left) / marks.length);
                if (!soft) { swing = 1; S.chips(m.x, m.y, 3, color); }
                if (!left) finish();
            }
            function touch(px, py, first) {
                hand = [px, py];
                if (phase !== 'cut') return;
                const reach = S.game.easy ? 66 : 46;
                if (soft) {
                    trail.push([px, py, S.time]); if (trail.length > 14) trail.shift();
                    // From one point to the next, in the direction the child has chosen
                    for (let turn = 0; turn < 3 && phase === 'cut'; turn++) {
                        const n = marks.length, tries = way ? [now, now + way, now + way * 2] : left === n ? [now] : [now + 1, now - 1];
                        let found = -1;
                        tries.forEach(function (i) { const j = (i + n * 2) % n; if (found < 0 && !marks[j].done && Math.hypot(marks[j].x - px, marks[j].y - py) < reach) found = j; });
                        if (found < 0) break;
                        const before = (now + n) % n;
                        if (left < n && !way) way = (found - before + n) % n === 1 ? 1 : -1;
                        // A point that was passed too fast is cut too
                        if (way) for (let j = (before + way + n) % n; j !== found; j = (j + way + n) % n) if (!marks[j].done) hit(marks[j]);
                        now = found;
                        if (!marks[found].done) hit(marks[found]);
                        if (way && phase === 'cut') now = (found + way + n) % n;
                    }
                    return;
                }
                if (S.time - lastHit < 0.055) return;
                let best = null, gap = reach;
                marks.forEach(function (m) { const d = Math.hypot(m.x - px, m.y - py); if (!m.done && d < gap) { gap = d; best = m; } });
                if (best) { lastHit = S.time; hit(best); return; }
                // A blow in the middle of the piece: the tile complains
                if (first && Math.hypot(px - x, py - y) < T * 0.2 && !marks.some(function (m) { return Math.hypot(m.x - px, m.y - py) < reach * 1.2; })) { cracks++; swing = 1; S.shake = 0.8; S.hear('crack'); S.text(px, py - 40, S.words.ouch, '#ffffff', 34); S.tell('crack'); }
            }
            return {
                wide: 0,
                layout: function () { const room = S.H - S.top; T = Math.min(S.W * 0.84, room - (S.tall ? 190 : 110), 520); x = S.W / 2; y = S.top + 24 + T / 2 + (S.tall ? Math.max(0, room - T - 210) * 0.35 : 0); if (!hand[0]) hand = [x + T * 0.3, y + T * 0.42]; prepare(); left = marks.filter(function (m) { return !m.done; }).length; },
                begin: reset,
                update: function (dt) {
                    t += dt; idle += dt; swing = Math.max(0, swing - dt * 9);
                    if (phase === 'free' && t > 0.75) { phase = 'show'; t = 0; S.hear('reveal'); S.stars(x + (S.tall ? 0 : T * 0.4), y, 14); S.tell('shape', id()); }
                },
                draw: function (c) {
                    const p = A.pen(c), looks = S.looks();
                    S.back(S.H * 0.52).put(c);
                    if (!S.tall && S.W > 1000) S.master(c, x - T / 2 - 230, S.H - 90, 2, { talk: phase === 'show', eyes: [0.7, 0] });
                    // The low table of the cutter, with pieces already cut
                    p.both('M' + (x - T * 0.66) + ' ' + (y + T * 0.36) + 'H' + (x + T * 0.66) + 'L' + (x + T * 0.8) + ' ' + (S.H + 20) + 'H' + (x - T * 0.8) + 'z', soft ? '#8a5a3c' : '#8f8a86', 4);
                    if (phase !== 'show') {
                        const next = A.dice(at + 3), out = phase === 'free' ? t / 0.75 : 0;
                        c.save(); c.translate(x, y); c.rotate(-0.012);
                        // What is around the shape falls away in eight parts
                        const tile = new Path2D(); tile.rect(-T / 2, -T / 2, T, T); const inner = new Path2D(); inner.addPath(path, new DOMMatrix([scale, 0, 0, scale, -middle[0] * scale, -middle[1] * scale])); tile.addPath(inner);
                        for (let i = 0; i < (out ? 8 : 1); i++) {
                            c.save();
                            if (out) { const a = (i + 0.5) * TAU / 8; c.globalAlpha = 1 - out; c.translate(Math.cos(a) * out * 130, Math.sin(a) * out * 100 + out * out * 210); c.rotate((next() - 0.5) * out * 1.6); c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a - TAU / 16) * T, Math.sin(a - TAU / 16) * T); c.lineTo(Math.cos(a + TAU / 16) * T, Math.sin(a + TAU / 16) * T); c.closePath(); c.clip(); }
                            c.fillStyle = soft ? '#b98f6d' : mix(color, '#ffffff', 0.12); c.fill(tile, 'evenodd');
                            c.restore();
                        }
                        c.globalAlpha = 1;
                        c.save(); c.scale(scale, scale); c.translate(-middle[0], -middle[1]); A.piece(c, path, color, soft ? 'raw' : 'front', 1 / scale, 4, middle[0], middle[1], T / scale * 0.4); c.restore();
                        if (!out) { c.strokeStyle = A.INK; c.lineWidth = 4; c.strokeRect(-T / 2, -T / 2, T, T); }
                        c.restore();
                        // The line drawn with the reed: white on dark tiles, blue on light ones
                        if (!out) {
                            const dark = soft ? false : parseInt(color.slice(1, 3), 16) * 0.3 + parseInt(color.slice(3, 5), 16) * 0.59 + parseInt(color.slice(5, 7), 16) * 0.11 < 150;
                            c.save(); c.translate(x - middle[0] * scale, y - middle[1] * scale); c.scale(scale, scale); c.strokeStyle = soft ? '#6d4630' : dark ? '#ffffff' : '#2450a8'; c.lineWidth = 4 / scale; c.lineJoin = 'round'; if (soft) c.setLineDash([12 / scale, 8 / scale]); c.stroke(path); c.restore();
                            marks.forEach(function (m, i) {
                                if (m.done) { const a = marks[(i + 1) % marks.length], b = marks[(i - 1 + marks.length) % marks.length]; c.strokeStyle = soft ? '#5a3524' : '#1d1220'; c.lineWidth = soft ? 7 : 8; c.lineCap = 'round'; c.beginPath(); c.moveTo((m.x + b.x) / 2, (m.y + b.y) / 2); c.lineTo(m.x, m.y); c.lineTo((m.x + a.x) / 2, (m.y + a.y) / 2); c.stroke(); }
                                else p.dot(m.x, m.y, 5.4, soft ? '#fff1d8' : '#ffd34a', 2);
                            });
                            if (soft && left) { const m = marks[(now + marks.length) % marks.length], big = 15 + Math.sin(S.time * 7) * 4; p.dot(m.x, m.y, big, 'rgba(255,211,74,.55)', 0); p.dot(m.x, m.y, 9, '#ffd34a', 2.6); }
                        }
                    } else {
                        // The piece on one side, what it reminds of on the other
                        const u = S.ease(t / 0.5), v = clamp((t - 0.35) * 2.6, 0, 1), beat = v >= 1 ? 1 + Math.sin(S.time * 4) * 0.025 : v * (1 + Math.sin(v * Math.PI) * 0.35), far = S.tall ? S.W * 0.235 : T * 0.37;
                        p.both('M' + (x - far * 2) + ' ' + (y - T * 0.36) + 'h' + far * 4 + 'q14 0 14 14v' + (T * 0.72 - 28) + 'q0 14 -14 14h' + -far * 4 + 'q-14 0 -14 -14v' + (28 - T * 0.72) + 'q0 -14 14 -14z', '#fff6e0', 5);
                        c.save(); c.translate(x - far * u, y); c.rotate((1 - u) * TAU); A.shape(c, id(), Math.min(far * 0.8, T * 0.25), soft ? Z.COLORS[colors[(at * 2 + 1) % 5]] : color, 'front'); c.restore();
                        if (v > 0) { c.save(); c.translate(x + far, y); A.thing(c, id(), Math.min(far / 118, T / 430) * beat); c.restore(); }
                    }
                    // The shapes that are ready
                    if (S.tall && phase !== 'show') list.forEach(function (one, i) { const px = x + (i - (list.length - 1) / 2) * 96, py = S.H - 62; p.dot(px, py, 38, i < at ? '#fff6e0' : 'rgba(255,246,224,.25)', 2.4); if (i < at) { c.save(); c.translate(px, py); A.shape(c, one, 27, Z.COLORS[colors[(i * 2 + 1) % 5]], 'front'); c.restore(); } });
                    // The hands
                    if (phase === 'cut') {
                        if (!soft) A.bigHand(c, x - T * 0.5 - 4, y + T * 0.44, -1, looks, 'tap', 0.95, [70, 420]);
                        const size = S.tall ? 1.05 : 1.25;
                        if (soft) { const a = -0.62; A.fist(c, hand[0] - Math.sin(a) * -112 * size, hand[1] + Math.cos(a) * 112 * size, size, looks, a, A.knife); }
                        else { const a = 0.34 * (1 - swing) - 0.02; const dx = -54 * size, dy = -104 * size; A.fist(c, hand[0] - (dx * Math.cos(0) - 0) + (1 - swing) * 16, hand[1] - dy - (1 - swing) * 20, size, looks, a, A.hammer); }
                        if (idle > (left === marks.length && !at ? 1 : 6) && !S.game.demo) { const m = soft ? marks[(now + marks.length) % marks.length] : marks.filter(function (one) { return !one.done; })[0]; if (m) A.finger(c, m.x + 4, m.y + 8, 1.15, (S.time * 2) % 1 < 0.45); }
                    }
                },
                down: function (px, py) { if (phase === 'show') { if (t > 1) this.next(); return; } touch(px, py, true); },
                move: function (px, py, on) { if (on) touch(px, py, false); else if (phase === 'cut') hand = [px, py]; },
                next: function () { S.tell('shape', null); S.hear('gift'); at++; if (at < list.length) reset(); else phase = 'over'; },
                key: function (name, on) { if (!on || (name !== 'turn' && name !== 'right')) return; if (phase === 'show') { if (t > 0.6) this.next(); return; } const m = soft ? marks[(now + marks.length) % marks.length] : marks.filter(function (one) { return !one.done; })[0]; if (m && phase === 'cut') { touch(m.x, m.y, false); if (soft && !way && left) way = 1, now = (now + 1) % marks.length; } },
                spot: function () { return { marks: marks, size: T }; },
                state: function () { return { part: (at + (marks.length ? 1 - left / marks.length : 0)) / list.length, phase: phase, shape: id() }; },
                done: function () { return phase === 'over'; },
                bot: function (dt, skill) { this.wait = (this.wait || 0) - dt; if (this.wait > 0) return; this.wait = 0.11 / skill; if (phase === 'show') { if (t > 2.2) this.next(); return; } if (phase !== 'cut') return; const m = soft ? marks[(now + marks.length) % marks.length] : marks.filter(function (one) { return !one.done; })[0]; if (m) { lastHit = -1; touch(m.x, m.y, false); if (soft && !way && left) { way = 1; now = (now + 1) % marks.length; } } },
                marks: function () { return marks; }
            };
        };
    };
    STEPS.cut = edges(false);
    STEPS.trace = edges(true);

    /* ---------- Tetouan: each piece is painted alone. The child chooses the colours of the panel ---------- */
    STEPS.paint = function (S) {
        const orbits = S.panel.orbits, colors = Z.PALETTES.tetouan, pieces = orbits.map(function (orbit) { return { id: orbit.shape, color: null, was: null, t: 1, x: 0, y: 0 }; });
        let r = 40, bowl = 50, view = { x: 0, y: 0, size: 200 }, wet = 0, tip = [0, 0], over = false, idle = 0, pic = null, focus = 0, dirty = true, bowls = [], told = false;
        const count = function () { return pieces.filter(function (one) { return one.color; }).length; };
        function dip(i) { wet = i; idle = 0; S.hear('dip'); S.drops(bowls[i][0], bowls[i][1] - 4, 6, Z.COLORS[colors[i]], 0.7); S.tell('call', { kind: 'color', id: colors[i], own: true }); }
        function paint(i) {
            const one = pieces[i]; if (one.color === colors[wet]) return;
            one.was = one.color; one.color = colors[wet]; one.t = 0; idle = 0; dirty = true; focus = i;
            S.hear('brush', i); S.stars(one.x, one.y, 5, Z.COLORS[one.color]); S.tell('call', { kind: 'shape', id: one.id, own: true });
            if (count() === pieces.length && !told) { told = true; S.count(true); S.tell('ready', true); S.hear('gift'); }
        }
        const at = function (x, y) { for (let i = 0; i < bowls.length; i++) if (Math.hypot(x - bowls[i][0], (y - bowls[i][1]) * 0.9) < bowl * 1.2) return ['bowl', i]; for (let i = 0; i < pieces.length; i++) if (Math.hypot(x - pieces[i].x, y - pieces[i].y) < r * 1.25) return ['piece', i]; return null; };
        const chosen = function () { const out = {}; pieces.forEach(function (one, i) { if (one.color) out[i] = one.color; }); return out; };
        return {
            layout: function () {
                const n = pieces.length, room = S.H - S.top;
                bowl = S.tall ? Math.min(S.W / 11.6, 62, room / 11) : Math.min(S.W / 11.6, 62 * S.big, room / 9); bowls = colors.map(function (id, i) { return [S.W / 2 + (i - 2) * bowl * 2.28, S.H - bowl * (S.tall ? 2.6 : 1.95)]; });
                const low = bowls[0][1] - bowl * 0.9;
                if (S.tall) { const cols = n > 6 ? 4 : Math.ceil(n / 2), rows = Math.ceil(n / cols), free = low - S.top; r = Math.min(S.W / (cols * 2.4), free * 0.42 / (rows * 2.35)); view.size = Math.min(S.W * 0.8, free - rows * r * 2.35 - 60); const gap = (free - view.size - rows * r * 2.35) / 3; view.x = S.W / 2; view.y = S.top + gap * 0.8 + view.size / 2; const top = view.y + view.size / 2 + gap; pieces.forEach(function (one, i) { const row = Math.floor(i / cols), here = Math.min(cols, n - row * cols); one.x = S.W / 2 + (i % cols - (here - 1) / 2) * r * 2.3; one.y = top + r * 1.1 + row * r * 2.35; }); }
                else { view.size = Math.min(low - S.top - 20, 430); view.x = S.W / 2 - view.size * 0.62; view.y = S.top + 8 + view.size / 2; const cols = n > 6 ? 4 : Math.ceil(n / 2), rows = Math.ceil(n / cols), wide = Math.min(S.W / 2 - 60, 470); r = Math.min(wide / (cols * 2.35), view.size / (rows * 2.5)); pieces.forEach(function (one, i) { one.x = S.W / 2 + 60 + r * 1.1 + (i % cols) * r * 2.3; one.y = view.y + (Math.floor(i / cols) - (rows - 1) / 2) * r * 2.4; }); }
                if (!tip[0]) tip = [bowls[0][0] + 10, bowls[0][1] - 40];
                dirty = true;
            },
            begin: function () { S.tell('call', { kind: 'color', id: colors[0], own: true }); },
            update: function (dt) { idle += dt; pieces.forEach(function (one) { one.t = Math.min(1, one.t + dt * 2.6); }); },
            draw: function (c) {
                const p = A.pen(c);
                S.back(S.H * 0.5).put(c);
                if (!S.tall && S.W > 1250) S.master(c, view.x - view.size / 2 - 150, S.H - bowl * 3.4, 1.9, { eyes: [0.7, 0], clap: told });
                p.both('M-20 ' + (bowls[0][1] - bowl * 0.95) + 'H' + (S.W + 20) + 'V' + (S.H + 20) + 'H-20z', '#8a5a3c', 4);
                // The panel as it will be
                if (dirty) { dirty = false; const own = chosen(), done = {}; orbits.forEach(function (o, i) { done[i] = !!own[i]; }); pic = A.picture([-view.size * 0.53, -view.size * 0.53, view.size * 1.06, view.size * 1.06], Math.max(0.6, S.k), function (q, d) { A.panelOn(d, S.panel, view.size, { colors: own, face: 'front', only: function (tile) { return done[tile.orbit]; } }); A.panelOn(d, S.panel, view.size, { face: 'back', only: function (tile) { return !done[tile.orbit]; } }); }); }
                const h = view.size / 2 + 12; p.both('M' + (view.x - h) + ' ' + (view.y - h) + 'h' + 2 * h + 'v' + 2 * h + 'h' + -2 * h + 'z', '#fff6e0', 4);
                pic.put(c, view.x, view.y);
                // The pieces of raw clay
                pieces.forEach(function (one, i) {
                    p.oval(one.x, one.y + r * 0.86, r * 0.8, r * 0.16, 'rgba(40,20,20,.25)');
                    p.dot(one.x, one.y, r * 1.06, 'rgba(255,246,224,.92)', 2.6);
                    c.save(); c.translate(one.x, one.y);
                    A.shape(c, one.id, r * 0.8, one.was ? Z.COLORS[one.was] : '#c39a78', 'raw');
                    if (one.color) { c.save(); c.beginPath(); c.arc(-r + r * 2 * one.t * 0.5, 0, r * 2.1 * S.ease(one.t), 0, TAU); c.clip(); A.shape(c, one.id, r * 0.8, Z.COLORS[one.color], 'raw'); c.restore(); }
                    c.restore();
                    if (!one.color && i === (focus + 1) % pieces.length && idle > 3) { c.strokeStyle = '#ffd34a'; c.lineWidth = 5; c.beginPath(); c.arc(one.x, one.y, r * 1.1, 0, TAU); c.stroke(); }
                });
                bowls.forEach(function (b, i) { A.bowl(c, b[0], b[1], bowl, Z.COLORS[colors[i]], S.colorName(colors[i]), { time: S.time, big: S.tall ? 1 : bowl / 62, glow: wet === i }); });
                const size = S.tall ? 0.92 : 1.1, a = -0.66; A.fist(c, tip[0] + Math.sin(a) * -112 * size * -1 * -1, tip[1] + Math.cos(a) * 112 * size, size, S.looks(), a, A.brush(Z.COLORS[colors[wet]]));
                if (!count() && idle > 2.5 && !S.game.demo) A.finger(c, pieces[0].x, pieces[0].y + 10, 1.1, (S.time * 1.7) % 1 < 0.45);
            },
            down: function (x, y) { tip = [x, y]; const hit = at(x, y); if (!hit) return; if (hit[0] === 'bowl') dip(hit[1]); else paint(hit[1]); },
            move: function (x, y, on) { tip = [x, y]; if (!on) return; const hit = at(x, y); if (hit && hit[0] === 'piece' && pieces[hit[1]].color !== colors[wet] && pieces[hit[1]].t >= 1 && !pieces[hit[1]].color) paint(hit[1]); },
            key: function (name, on) { if (!on) return; if (name === 'left' || name === 'right') { const to = (wet + (name === 'left' ? 4 : 1)) % 5; dip(to); } else if (name === 'up' || name === 'down') { focus = (focus + (name === 'up' ? pieces.length - 1 : 1)) % pieces.length; tip = [pieces[focus].x, pieces[focus].y]; } else if (name === 'turn') { const bare = pieces.findIndex(function (one) { return !one.color; }); paint(bare < 0 ? focus : bare); } },
            // The button of the page: everything goes into the kiln
            finish: function () { if (count() === pieces.length) over = true; },
            state: function () { return { part: count() / pieces.length, wet: colors[wet] }; },
            spot: function () { return { bowls: bowls, pieces: pieces }; },
            done: function () { return over; },
            result: function () { return { colors: chosen() }; },
            bot: function (dt, skill) { this.wait = (this.wait || 0) - dt; if (this.wait > 0) return; this.wait = 0.4 / skill; const i = pieces.findIndex(function (one) { return !one.color; }); if (i < 0) { over = true; return; } const want = Math.max(0, colors.indexOf(orbits[i].color)); if (want !== wet) { dip(want); tip = [bowls[want][0], bowls[want][1] - 20]; } else { tip = [pieces[i].x, pieces[i].y]; paint(i); } },
            pieces: pieces, bowls: function () { return bowls; }
        };
    };

    /* ---------- The panel is laid by symmetry: one piece in its place, and all its sisters follow.
       Fez: the pieces are laid face down, then plaster, water, and the panel is turned over. Tetouan: on the wall, face up, then the sponge ---------- */
    STEPS.lay = function (S) {
        const panel = S.panel, orbits = panel.orbits, down = S.city === 'fes', CELLS = 7;
        let P = 380, x = 0, y = 0, scale = 1, r = 46, tray = 0, laid = null, lines = null, front = null, now = 0, phase = 'lay', t = 0, tries = 0, idle = 0, slots = [], held = -1, hold = [0, 0], from = [0, 0], select = 0, flights = [], landed = 0, rub = [0, 0], cover = [], turned = 0, big = null, stampAt = 0, count = 0, swipe = null, finished = false;
        const face = down ? 'back' : 'front', own = S.game.colors;
        for (let i = 0; i < CELLS * CELLS; i++) cover.push(down ? 0 : 1);
        const mean = function () { return cover.reduce(function (sum, v) { return sum + v; }, 0) / cover.length; };
        // The tray: the piece that is asked for and others that look different
        function serve() {
            const orbit = orbits[now], found = [orbit.shape], list = [{ id: orbit.shape, color: S.colorOf(now) }], most = S.game.easy ? 3 : 4;
            S.shuffle(orbits.map(function (o, i) { return [o, i]; })).forEach(function (one) { if (list.length < most && found.indexOf(one[0].shape) < 0) { found.push(one[0].shape); list.push({ id: one[0].shape, color: S.colorOf(one[1]) }); } });
            // Two names of the same drawing (the large almond and the small one) are never on the tray together
            const near = [['louza', 'louiza', 'nzeq'], ['khatem', 'drihem'], ['mtemmen', 'msebbaa', 'mseddes'], ['kemmouni', 'louza_t'], ['mzehriya', 'tarbia'], ['qtib', 'bejmat'], ['qtib_t', 'zeghmi']];
            S.shuffle(Object.keys(Z.SHAPES).filter(function (id) { return Z.SHAPES[id].city === S.city && id !== 'qendil'; })).forEach(function (id) { if (list.length < most && found.indexOf(id) < 0 && !near.some(function (group) { return group.indexOf(id) >= 0 && found.some(function (f) { return group.indexOf(f) >= 0; }); })) { found.push(id); list.push({ id: id, color: Z.COLORS[S.pick(Z.PALETTES[S.city])] }); } });
            slots = S.shuffle(list);
            slots.forEach(function (slot) { slot.shake = 0; slot.t = 0; });
            tries = idle = 0; select = 0; held = -1;
            seats();
            S.tell('call', { kind: 'shape', id: orbit.shape });
            S.hear('call');
        }
        const seats = function () { slots.forEach(function (slot, i) { slot.x = S.W / 2 + (i - (slots.length - 1) / 2) * r * 2.3; slot.y = tray; }); };
        function choose(i, px, py) {
            if (phase !== 'lay' || flights.length || !slots[i]) return;
            const orbit = orbits[now];
            idle = 0;
            if (slots[i].id !== orbit.shape) { tries++; slots[i].shake = 1; S.hear('wrong'); S.tell('wrong', { kind: 'shape', id: slots[i].id, wanted: orbit.shape }); return; }
            S.count(!tries);
            S.tell('right', { kind: 'shape', id: orbit.shape });
            // The nearest place first, the others around it
            const order = orbit.tiles.slice().sort(function (a, b) { return Math.hypot(x + a.x * scale - px, y + a.y * scale - py) - Math.hypot(x + b.x * scale - px, y + b.y * scale - py); }), gap = Math.min(0.09, 1.1 / order.length);
            flights = order.map(function (tile, n) { return { tile: tile, t: -n * gap, from: n ? null : [px, py], n: n }; });
            slots[i].gone = true;
        }
        const stick = function (tile) { if (laid) { const c = laid.canvas.getContext('2d'); c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.scale(laid.k, laid.k); c.translate(-laid.box[0], -laid.box[1]); A.panelOn(c, panel, P, { face: face, colors: own, only: function (one) { return one === tile; } }); c.restore(); } };
        function start(name) { phase = name; t = 0; S.tell('part', name); }
        function pictures() {
            const box = P * (panel.round ? 0.53 : 0.505), k = Math.max(0.7, S.k), rect = [-box, -box, box * 2, box * 2];
            laid = A.picture(rect, k, function (p, c) { A.panelOn(c, panel, P, { face: face, colors: own, only: function (tile) { return tile.edge || tile.orbit < now || phase !== 'lay'; } }); });
            laid.k = k;
            front = A.picture(rect, k, function (p, c) { A.panelOn(c, panel, P, { colors: own }); });
            lines = A.picture(rect, k, function (p, c) { c.save(); c.scale(scale, scale); c.clip(A.outline(panel, panel.half)); c.fillStyle = down ? '#a86a45' : '#e9e2d2'; c.fillRect(-panel.half * 1.1, -panel.half * 1.1, panel.half * 2.2, panel.half * 2.2); c.strokeStyle = down ? 'rgba(255,255,255,.75)' : 'rgba(90,80,90,.55)'; c.lineWidth = 1.6 / scale; panel.tiles.forEach(function (tile) { c.stroke(A.pathOf(tile)); }); c.restore(); });
            big = null;
        }
        // Powder or dust, one round cell after the other
        function pass(px, py, amount) {
            let changed = false;
            for (let i = 0; i < cover.length; i++) { const cx = x + ((i % CELLS + 0.5) / CELLS - 0.5) * P, cy = y + ((Math.floor(i / CELLS) + 0.5) / CELLS - 0.5) * P, near = 1 - Math.hypot(cx - px, cy - py) / (P * (S.game.easy ? 0.42 : 0.3)); if (near > 0) { const before = cover[i]; cover[i] = down ? Math.min(1, before + near * amount) : Math.max(0, before - near * amount); if (Math.abs(before - cover[i]) > 0.001) changed = true; } }
            return changed;
        }
        function reveal() { turned = 1; S.hear('reveal'); S.hear('youyou'); S.confetti(S.calm ? 20 : 70); S.tell('reveal'); }
        return {
            layout: function () {
                const room = S.H - S.top;
                r = Math.min(S.W / 10, 62, room / 9.5); tray = S.H - r * 1.55;
                P = Math.min(S.W - 34, tray - r * 1.35 - S.top - 26, 520); x = S.W / 2; y = S.top + 12 + (tray - r * 1.35 - S.top - 12) / 2; scale = P / 2 / panel.half;
                seats(); pictures();
            },
            begin: serve,
            update: function (dt) {
                t += dt; idle += dt;
                slots.forEach(function (slot) { slot.shake = Math.max(0, slot.shake - dt * 2.2); slot.t = Math.min(1, slot.t + dt * 4); });
                if (phase === 'lay') {
                    for (let i = flights.length - 1; i >= 0; i--) { const f = flights[i], before = f.t; f.t += dt * 1.9; if (before < 1 && f.t >= 1) { landed++; count++; stick(f.tile); S.hear('place', landed); if (landed < 12) S.stars(x + f.tile.x * scale, y + f.tile.y * scale, 3); flights.splice(i, 1); } }
                    if (landed && !flights.length) { landed = 0; now++; if (now < orbits.length) serve(); else { S.tell('call', null); S.hear('gift'); start(down ? 'dust' : 'wipe'); rub = [x, y - P * 0.3]; } }
                } else if (phase === 'dust' || phase === 'wipe') {
                    if (down ? mean() > 0.8 : mean() < 0.14) { for (let i = 0; i < cover.length; i++) cover[i] = down ? 1 : 0; S.count(true); if (down) { start('water'); S.hear('pour'); } else { start('show'); reveal(); } }
                } else if (phase === 'water') { if (t < 1.1 && Math.random() < dt * 40) S.drops(x + S.rnd(-0.4, 0.4) * P, y + S.rnd(-0.4, 0.4) * P, 2, '#a8dcf4', 0.6); if (t > 1.7) start('turn'); }
                else if (phase === 'turn') { if (swipe) { swipe.t += dt * 0.9; if (swipe.t >= 0.5 && !turned) reveal(); if (swipe.t >= 1) { start('show'); swipe = null; } } }
                else if (phase === 'show') { if (t > 1.9) { start('place'); S.hear('water', panel.use === 'fountain' ? 1 : 0); } }
                else if (phase === 'place') { if (t > 1.1 && !stampAt) { stampAt = t; S.hear('stamp'); S.shake = 0.6; S.tell('stamp'); } if (t > 5.2) finished = true; }
            },
            draw: function (c) {
                const p = A.pen(c);
                if (phase === 'place') { if (!big) big = A.panelPicture(panel, 400, Math.max(0.8, Math.min(2, S.k)), { colors: own }); scene(S, c, S.W, S.H, big, clamp(t * 1.4, 0, 1), { stamp: stampAt ? clamp((t - stampAt) * 6, 0, 1) : 0, players: S.game.players }); return; }
                S.back(down ? S.H * 0.3 : S.H * 0.78).put(c);
                if (!S.tall && S.W > 1150) { S.master(c, x - P / 2 - 210, S.H - 80, 2, { talk: phase === 'lay', clap: turned, eyes: [0.7, 0] }); S.person(c, x + P / 2 + 200, S.H - 80, 2, { eyes: [-0.7, 0], cheer: !!turned }); }
                const box = P / 2 + 12, frame = new Path2D(); frame.rect(-box, -box, box * 2, box * 2);
                c.save(); c.translate(x, y);
                if (!panel.round) { c.fillStyle = down ? '#8f5738' : '#ffffff'; c.fill(frame); c.strokeStyle = A.INK; c.lineWidth = 4; c.stroke(frame); }
                // While it turns over, the panel is narrow for a moment
                const flip = swipe ? Math.cos(swipe.t * Math.PI) : 1, lift = swipe ? Math.sin(swipe.t * Math.PI) * 60 : phase === 'turn' ? Math.abs(Math.sin(S.time * 3)) * 5 : 0;
                c.translate(0, -lift);
                if (flip < 1) c.scale(1 + Math.sin(swipe.t * Math.PI) * 0.06, Math.max(0.03, Math.abs(flip)));
                const showFront = turned && (phase === 'show' || flip < 0);
                if (showFront) front.put(c);
                else {
                    lines.put(c);
                    // Where the next pieces go
                    if (phase === 'lay' && now < orbits.length && !flights.length) { c.save(); c.scale(scale, scale); c.clip(A.outline(panel, panel.half)); c.globalAlpha = 0.45 + 0.35 * Math.sin(S.time * 5); c.fillStyle = '#ffe27a'; orbits[now].tiles.forEach(function (tile) { c.fill(A.pathOf(tile)); }); c.restore(); }
                    laid.put(c);
                }
                if (phase === 'dust' || phase === 'wipe' || phase === 'water' || (phase === 'turn' && !showFront)) powder(c, phase === 'water' ? clamp(t / 1.2, 0, 1) : phase === 'turn' ? 1 : 0);
                c.restore();
                // The pieces that fly to their places
                flights.forEach(function (f) {
                    if (f.t < 0 && f.n) return;
                    const u = S.ease(f.t), tile = f.tile, tx = tile.x, ty = tile.y, sx = f.from ? (f.from[0] - x) / scale : tx * 1.5 + (tx > 0 ? 1 : -1) * 0.6, sy = f.from ? (f.from[1] - y) / scale : ty * 1.5 - 1.2, turnAt = down ? u : 0;
                    c.save(); c.translate(x, y); c.scale(scale, scale); c.translate(sx + (tx - sx) * u, sy + (ty - sy) * u); const grow = 1 + Math.sin(u * Math.PI) * 0.5; c.scale(grow * (down ? Math.max(0.08, Math.abs(Math.cos(turnAt * Math.PI))) : 1), grow); c.rotate((1 - u) * (f.n % 2 ? 1 : -1) * 1.2); c.translate(-tx, -ty);
                    c.globalAlpha = f.from ? 1 : clamp(f.t * 5, 0, 1);
                    A.piece(c, A.pathOf(tile), S.colorOf(tile.orbit), down && turnAt > 0.5 ? 'back' : 'front', 1 / scale, 3, tx, ty, 1.1); c.strokeStyle = A.INK; c.lineWidth = 2 / scale; c.stroke(A.pathOf(tile)); c.restore();
                });
                if (phase === 'lay') {
                    p.both('M' + (S.W / 2 - slots.length * r * 1.17) + ' ' + (tray - r * 1.2) + 'h' + slots.length * r * 2.34 + 'q18 0 18 18v' + (r * 2.4 - 36) + 'q0 18 -18 18h' + -slots.length * r * 2.34 + 'q-18 0 -18 -18v' + (36 - r * 2.4) + 'q0 -18 18 -18z', '#c9945a', 4);
                    const help = tries > 1 || (S.game.easy && idle > 2.4) || idle > 9;
                    slots.forEach(function (slot, i) {
                        const px = i === held ? hold[0] : slot.x + Math.sin(slot.shake * 40) * slot.shake * 10, py = i === held ? hold[1] : slot.y;
                        p.dot(slot.x, slot.y, r * 1.02, help && slot.id === orbits[now].shape ? mix('#fff6e0', '#ffd34a', 0.5 + 0.5 * Math.sin(S.time * 7)) : '#fff6e0', select === i && S.keys ? 6 : 2.4);
                        if (slot.gone) return;
                        c.save(); c.translate(px, py); if (i === held) c.scale(1.25, 1.25); c.scale(slot.t, slot.t); A.shape(c, slot.id, r * 0.8, slot.color, 'front'); c.restore();
                    });
                    if (held >= 0) A.bigHand(c, hold[0] + 26, hold[1] + 20, 1, S.looks(), 'bread', 0.8, [70, 700]);
                    if (!now && idle > 3 && held < 0 && !flights.length && !S.game.demo) { const i = slots.findIndex(function (slot) { return slot.id === orbits[0].shape; }), u = (S.time * 0.55) % 1, s = slots[i]; A.finger(c, s.x + (x - s.x) * S.ease(u * 1.3), s.y + (y - s.y) * S.ease(u * 1.3), 1.1, u < 0.8); }
                } else if (phase === 'dust') { A.sieve(c, rub[0], rub[1] - 60, P * 0.17); A.bigHand(c, rub[0] + P * 0.17, rub[1] - 44, 1, S.looks(), 'tray', 0.9, [90, 700]); if (mean() < 0.05 && t > 0.8) A.finger(c, x + Math.sin(S.time * 3) * P * 0.3, y, 1.15, true); }
                else if (phase === 'wipe') { A.sponge(c, rub[0], rub[1], P * 0.12); A.bigHand(c, rub[0] + 6, rub[1] - 12, 1, S.looks(), 'tap', 0.95, [90, 700]); if (mean() > 0.94 && t > 0.8) A.finger(c, x + Math.sin(S.time * 3) * P * 0.3, y, 1.15, true); }
                else if (phase === 'water') { const u = clamp(t / 0.3, 0, 1); c.save(); c.globalAlpha = clamp((1.6 - t) * 4, 0, 1); A.bucket(c, x + P * 0.32, y - P * 0.42, 1.3, -1.5 * u); c.restore(); }
                else if (phase === 'turn' && !swipe) { A.bigHand(c, x - P * 0.44, y + P * 0.46, -1, S.looks(), 'tray', 1, [70, 700]); A.bigHand(c, x + P * 0.44, y + P * 0.46, 1, S.looks(), 'tray', 1, [70, 700]); const u = (S.time * 0.7) % 1; A.finger(c, x, y + P * 0.28 - S.ease(u * 1.3) * P * 0.5, 1.3, u < 0.8); }
                function powder(d, wetness) {
                    d.save(); d.scale(scale, scale); d.clip(A.outline(panel, panel.half)); d.scale(1 / scale, 1 / scale);
                    if (down && mean() > 0.985) { d.fillStyle = mix('#fbf8f0', '#c9c4bb', wetness * (phase === 'turn' ? 0.45 : 1)); d.fillRect(-P * 0.55, -P * 0.55, P * 1.1, P * 1.1); d.strokeStyle = 'rgba(120,110,100,.25)'; d.lineWidth = 3; for (let i = 0; i < 7; i++) { d.beginPath(); d.arc((i - 3) * P * 0.16, P * 0.1 * Math.sin(i * 2), P * 0.1, 0.3, 2.6); d.stroke(); } }
                    else cover.forEach(function (v, i) { if (v <= 0.02) return; const cx = ((i % CELLS + 0.5) / CELLS - 0.5) * P, cy = ((Math.floor(i / CELLS) + 0.5) / CELLS - 0.5) * P, size = P / CELLS * 0.98; d.globalAlpha = v * (down ? 0.9 : 0.72); d.fillStyle = down ? '#fbf8f0' : '#cbb79c'; d.beginPath(); d.arc(cx + Math.sin(i * 7) * 4, cy + Math.cos(i * 5) * 4, size * (down ? 0.55 + v * 0.35 : 0.86), 0, TAU); d.fill(); });
                    d.restore();
                }
            },
            down: function (px, py) {
                if (phase === 'lay') { if (flights.length) return; held = slots.findIndex(function (slot) { return !slot.gone && Math.hypot(slot.x - px, slot.y - py) < r * 1.15; }); hold = from = [px, py]; if (held >= 0) { S.hear('pickup'); idle = 0; } }
                else if (phase === 'dust' || phase === 'wipe') { rub = [px, py]; this.move(px, py, true); }
                else if (phase === 'turn' && !swipe) from = [px, py], this.pull = true;
                else if (phase === 'place' && t > 2.4) finished = true;
            },
            move: function (px, py, on) {
                if (!on) return;
                if (phase === 'lay' && held >= 0) hold = [px, py];
                else if (phase === 'dust' || phase === 'wipe') { const d = Math.min(120, Math.hypot(px - rub[0], py - rub[1])); rub = [px, py]; if (pass(px, py, d / P * (down ? 1.5 : 1.7))) { S.hear(down ? 'dust' : 'scrub'); if (down && Math.random() < 0.5) S.bit({ x: px + S.rnd(-0.14, 0.14) * P, y: py - 20, vy: 50, g: 240, life: 0.5, draw: function (c) { c.fillStyle = 'rgba(255,255,255,.9)'; c.beginPath(); c.arc(0, 0, 3.4, 0, TAU); c.fill(); } }); } }
                else if (phase === 'turn' && this.pull && !swipe && from[1] - py > 60) this.flip();
            },
            up: function () {
                if (phase === 'turn' && this.pull && !swipe) { this.flip(); return; }
                if (phase !== 'lay' || held < 0) return;
                const i = held, moved = Math.hypot(hold[0] - from[0], hold[1] - from[1]); held = -1;
                // A simple touch is enough; a piece that is carried must be let go over the panel
                if (moved < 24) choose(i, slots[i].x, slots[i].y); else if (hold[1] < tray - r * 1.3) choose(i, hold[0], hold[1]);
            },
            flip: function () { this.pull = false; swipe = { t: 0 }; S.hear('flip'); },
            key: function (name, on) {
                if (!on) return;
                S.keys = true;
                if (phase === 'lay') { if (name === 'left' || name === 'right') select = (select + (name === 'left' ? slots.length - 1 : 1)) % slots.length; else if (name === 'turn' && slots[select]) choose(select, slots[select].x, slots[select].y); }
                else if (phase === 'dust' || phase === 'wipe') { const step = P * 0.16; let to = { left: [-step, 0], right: [step, 0], up: [0, -step], down: [0, step] }[name];
                    // The space bar goes to the place that needs it most
                    if (!to) { const left = cover.reduce(function (best, v, i) { return (down ? v < cover[best] : v > cover[best]) ? i : best; }, 0); to = [0, 0]; rub = [x + ((left % CELLS + 0.5) / CELLS - 0.5) * P, y + ((Math.floor(left / CELLS) + 0.5) / CELLS - 0.5) * P]; }
                    rub = [clamp(rub[0] + to[0], x - P / 2, x + P / 2), clamp(rub[1] + to[1], y - P / 2, y + P / 2)]; pass(rub[0], rub[1], 0.7); S.hear(down ? 'dust' : 'scrub'); }
                else if (phase === 'turn' && !swipe && (name === 'up' || name === 'turn')) this.flip();
                else if (phase === 'place' && name === 'turn' && t > 2.4) finished = true;
            },
            state: function () { return { part: clamp((now + (phase === 'lay' ? 0 : phase === 'place' ? 2 : 1)) / (orbits.length + 2), 0, 1), phase: phase, wanted: orbits[Math.min(now, orbits.length - 1)].shape, cover: mean() }; },
            done: function () { return finished; },
            result: function () { return { pieces: count }; },
            bot: function (dt, skill) {
                this.wait = (this.wait === undefined ? 0.7 : this.wait) - dt;
                if (this.wait > 0) return;
                this.wait = 0.75 / skill;
                if (phase === 'lay') { if (flights.length || now >= orbits.length) return; let i = slots.findIndex(function (slot) { return slot.id === orbits[now].shape; }); if (Math.random() > 0.75 + skill * 0.25) i = Math.floor(Math.random() * slots.length); choose(i, slots[i].x, slots[i].y); }
                else if (phase === 'dust' || phase === 'wipe') { this.wait = 0.05; const a = t * 3.1, d = P * 0.42 * Math.abs(Math.sin(t * 0.9)); rub = [x + Math.cos(a) * d, y + Math.sin(a) * d]; pass(rub[0], rub[1], 0.22); }
                else if (phase === 'turn' && !swipe) this.flip();
                else if (phase === 'place' && t > 3.4 && !S.game.demo) finished = true;
            },
            slots: function () { return slots; }, spot: function () { return { x: x, y: y, P: P, tray: tray }; }
        };
    };

    /* ---------- The panel in its place, with the master, the child and the cat ---------- */
    function scene(S, c, W, H, pic, open, o) {
        const p = A.pen(c), y = H * A.FLOOR, tall = W < 640, panel = S.panel, low = panel.use === 'floor', size = tall ? 1.32 : 1.9, side = tall ? W * 0.36 : Math.min(W * 0.33, 400), foot = tall ? H * 0.965 : y + (low ? 70 : 74);
        A.place(c, W, H, panel, pic, S.time);
        const kids = o.players || [{ who: S.game.who, look: S.game.look || 0 }];
        if (open >= 1 || !o.stamp) { }
        S.master(c, W / 2 - side, foot, size, { talk: true, eyes: [0.6, -0.1] });
        kids.forEach(function (kid, i) { const gap = tall ? 58 : Math.min(145, 620 / kids.length), x = W / 2 + side - (kids.length - 1 - i) * gap; S.person(c, x, foot + (i % 2 ? 8 : 0), size * (kids.length > 2 ? 0.8 : 1), { who: kid.who || 'boy', look: kid.look, cheer: i % 2 === 0, hop: Math.abs(Math.sin(S.time * 6 + i)) * 7, eyes: [-0.4, -0.1] }); });
        c.save(); c.translate(W / 2 - side * (tall ? 0.42 : 0.62), foot + 14); c.scale(size * 0.8, size * 0.8); S.people.cat(c, 0, 1); c.restore();
        if (o.stamp) A.stamp(c, o.at ? o.at[0] : W / 2 + (tall ? 0 : Math.min(W * 0.3, 380)), o.at ? o.at[1] : S.top + (tall ? 60 : 110), o.at ? o.at[2] : tall ? 80 : 104, S.stamp, o.stamp);
        // A curtain of light at the beginning
        if (open < 1) { c.fillStyle = 'rgba(255,250,235,' + (1 - open) + ')'; c.fillRect(0, 0, W, H); }
        p.fill('M0 0', '#000');
    }

    // A square picture to keep. game: { panel, colors, sets, players, who }. below: free strip at the bottom, in points
    STEPS.photo = function (S, target, width, game, below) {
        const c = target.getContext('2d'), before = { game: S.game, panel: S.panel, city: S.city, top: S.top, time: S.time }, W = 900, H = 900, k = width / W;
        target.width = width; target.height = width + below;
        S.game = Object.assign({}, before.game, game); S.panel = Z.panel(game.panel, game.open, game.way); S.city = S.panel.city; S.top = 60; S.time = 1.3;
        c.setTransform(k, 0, 0, k, 0, 0);
        if (game.room) {
            // The pattern on the walls of a riad
            c.drawImage(window.ZelligeRiad.make(game.room, W, H, [14, 20], S.panel, game.sets, k).canvas, 0, 0, W, H);
            const r = 78; A.stamp(c, 806, 92, r, S.stamp, 1);
        } else if (game.sets) {
            // Free creation: only the panel, in its frame
            const p = A.pen(c); c.fillStyle = S.city === 'fes' ? '#6e4630' : '#2f6f5a'; c.fillRect(0, 0, W, H); for (let i = 0; i < 18; i++) [[i, 0], [i, 17], [0, i], [17, i]].forEach(function (at) { c.save(); c.translate(25 + at[0] * 50, 25 + at[1] * 50); A.shape(c, 'mrabba', 15, Z.COLORS[(at[0] + at[1]) % 2 ? 'khabouri' : 'byed'], 'front', Math.PI / 4); c.restore(); });
            p.both('M58 58H842V842H58z', '#fff6e0', 5); c.save(); c.translate(450, 450); A.panelOn(c, S.panel, 760, { sets: game.sets }); c.restore();
            A.stamp(c, 762, 762, 92, S.stamp, 1);
        } else scene(S, c, W, H, A.panelPicture(S.panel, 400, Math.min(2, k * 1.4), { colors: game.colors }), 1, { stamp: 1, at: [778, 118, 100], players: game.players });
        Object.assign(S, before);
    };

    /* ---------- Free creation: one touch colours all the sisters of a piece. The page chooses the pattern, the colour, the mood, the opening of the star and the place ---------- */
    STEPS.free = function (S) {
        const sets = S.game.sets || (S.game.sets = {}), pops = [], test = document.createElement('canvas').getContext('2d'), R = window.ZelligeRiad, demo = S.game.demo, before = [], MOST = 40;
        let panel = S.panel, P = 400, x = 0, y = 0, scale = 1, pic = null, last = -1, idle = 0, room = S.game.room || '', scene = null, stale = false, wait = 0, stay = 0, bloom = null, stroke = false, recipe = '';
        const color = function () { return S.game.color; };
        const below = function () { return S.game.bottom ? S.game.bottom() / S.unit : 0; };
        const paint = function () {
            stale = false; wait = 0.07;
            if (room) { scene = R.make(room, S.W, S.H, [demo ? 6 : S.top - 14, demo ? 10 : below()], panel, sets, Math.max(0.6, Math.min(2, S.k))); return; }
            const box = P * (panel.round ? 0.53 : 0.505), k = Math.max(0.7, S.k); pic = A.picture([-box, -box, box * 2, box * 2], k, function (p, c) { A.panelOn(c, panel, P, { sets: sets }); });
        };
        const find = function (px, py) { const u = (px - x) / scale, v = (py - y) / scale; if (!panel.round && Math.max(Math.abs(u), Math.abs(v)) > panel.half) return null; for (let i = 0; i < panel.tiles.length; i++) { const tile = panel.tiles[i]; if (tile.size && Math.max(Math.abs(tile.x - u), Math.abs(tile.y - v)) > tile.size * 2) continue; if (test.isPointInPath(A.pathOf(tile), u, v)) return tile; } return null; };
        // Not for the bands: there are too many of them
        const pop = function (set, t) { if (!room && (!panel.design || panel.orbits[set].tiles.length < 170)) pops.push({ set: set, t: t }); };
        // The step before, to undo: the colours, and how the pieces were divided. One stroke of the finger is one step
        const keep = function () { before.push({ sets: Object.assign({}, sets), way: panel.way || '' }); if (before.length > MOST) before.shift(); };
        function put(tile, wanted) { if (!tile || sets[tile.set] === wanted) return; if (!stroke) { keep(); stroke = true; } sets[tile.set] = wanted; pop(tile.set, 0); paint(); idle = 0; S.hear('place', tile.set % 8 + 1); S.tell('painted', { set: tile.set, shape: tile.shape }); }
        // All the colours at once
        // way: how the pieces are divided, see js/zellige-game-designs.js
        function divide(way) { if ((panel.way || '') !== (way || '')) { panel = S.panel = Z.panel(panel.id, S.game.open, way); } S.game.way = way || ''; }
        // time: seconds for the star that brings them, see opening()
        function dress(all, way, time, sound) {
            const old = room ? scene : pic;
            divide(way); Object.keys(sets).forEach(function (key) { delete sets[key]; }); Object.assign(sets, all); pops.length = 0; paint();
            bloom = old && time && !S.calm ? { old: old, t: 0, time: time } : null;
            idle = 0; S.hear(sound || 'reveal'); S.tell('painted', null);
        }
        const panelOf = function (way) { return Z.panel(panel.id, S.game.open, way); };
        function enter(name) { room = name; scene = bloom = null; pops.length = 0; paint(); if (!demo) { S.hear('flip'); S.tell('room', room); } }
        // The new colours arrive in a star that opens from the middle
        function opening(c, cx, cy, far, action) {
            if (!bloom) { action(); return; }
            const e = bloom.t * bloom.t * (3 - 2 * bloom.t), r = far / 0.76 * e, star = new Path2D();
            for (let i = 0; i < 32; i++) { const a = i * Math.PI / 16 + (1 - e) * 0.9, one = r * (i % 2 ? 0.78 : 1); star[i ? 'lineTo' : 'moveTo'](cx + one * Math.cos(a), cy + one * Math.sin(a)); }
            star.closePath();
            c.save(); c.save(); c.clip(star); action(); c.restore();
            c.strokeStyle = Z.COLORS.khabouri; c.lineWidth = 7; c.lineJoin = 'round'; c.stroke(star); c.restore();
        }
        return {
            layout: function () { const free = S.H - S.top - below(); P = Math.min(S.W - 30, free - 34, 760); x = S.W / 2; y = S.top + 10 + (free - 20) / 2; scale = P / 2 / panel.half; bloom = null; paint(); },
            update: function (dt) {
                idle += dt; wait -= dt; stay += dt;
                if (bloom) { bloom.t += dt / bloom.time; if (bloom.t >= 1) bloom = null; }
                if (stale && wait <= 0) paint();
                // Above the form, one room after another
                if (demo && stay > 6) { stay = 0; enter(R.ROOMS[(R.ROOMS.indexOf(room) + 1) % R.ROOMS.length]); }
                for (let i = pops.length - 1; i >= 0; i--) { pops[i].t += dt * 3; if (pops[i].t > 1) pops.splice(i, 1); }
            },
            draw: function (c) {
                if (room && scene) { if (bloom) c.drawImage(bloom.old.canvas, 0, 0, S.W, S.H); opening(c, S.W / 2, S.H / 2, Math.hypot(S.W, S.H) / 2, function () { c.drawImage(scene.canvas, 0, 0, S.W, S.H); }); scene.live(c, S.calm ? 1.4 : S.time); if (demo && stay < 0.5) { c.fillStyle = 'rgba(255,250,238,' + (1 - stay * 2) + ')'; c.fillRect(0, 0, S.W, S.H); } return; }
                S.back(S.H * 0.6).put(c);
                if (!S.tall && S.W > 1150) { S.master(c, x - P / 2 - 200, S.H - 70, 2, { eyes: [0.7, -0.2], clap: Object.keys(sets).length >= panel.sets }); S.person(c, x + P / 2 + 200, S.H - 70, 2, { eyes: [-0.7, -0.2], hop: pops.length ? 8 : 0 }); }
                const box = P / 2 + 13, p = A.pen(c);
                if (!panel.round) p.both('M' + (x - box) + ' ' + (y - box) + 'h' + 2 * box + 'v' + 2 * box + 'h' + -2 * box + 'z', S.city === 'fes' ? '#6e4630' : '#2f6f5a', 4);
                if (bloom) bloom.old.put(c, x, y);
                c.save(); if (bloom) { c.translate(x, y); c.scale(scale, scale); c.clip(A.outline(panel, panel.half)); c.scale(1 / scale, 1 / scale); c.translate(-x, -y); }
                opening(c, x, y, P * Math.SQRT1_2, function () { pic.put(c, x, y); }); c.restore();
                pops.forEach(function (one) { if (one.t < 0) return; c.save(); c.translate(x, y); c.scale(scale, scale); c.clip(A.outline(panel, panel.half)); const grow = 1 + Math.sin(one.t * Math.PI) * 0.22; panel.orbits.length && (panel.design ? panel.orbits[one.set].tiles : panel.tiles).forEach(function (tile) { if (tile.set !== one.set || tile.out) return; c.save(); c.translate(tile.x, tile.y); c.scale(grow, grow); c.translate(-tile.x, -tile.y); A.piece(c, A.pathOf(tile), Z.COLORS[sets[one.set]] || A.BLANK, 'front', 1 / scale, tile.n || 2, tile.x, tile.y, tile.size || 1.1); c.strokeStyle = A.INK; c.lineWidth = 1.8 / scale; c.stroke(A.pathOf(tile)); c.restore(); }); c.restore(); });
                if (!Object.keys(sets).length && idle > 1.5) A.finger(c, x, y, 1.2, (S.time * 1.7) % 1 < 0.45);
            },
            // In a room, a touch goes to the next one
            down: function (px, py) { if (room) { enter(R.ROOMS[(R.ROOMS.indexOf(room) + 1) % R.ROOMS.length]); return; } const tile = find(px, py); last = tile ? tile.set : -1; stroke = false; if (tile && S.game.who) put(tile, color()); },
            move: function (px, py, on) { if (!on || room) return; const tile = find(px, py); if (tile && tile.set !== last) { last = tile.set; put(tile, color()); } },
            // A mood chosen by the player, or a surprise: js/zellige-game-colors.js
            mood: function (name) { const found = window.ZelligeColors.mood(panelOf, name); keep(); dress(found.sets, found.way, 0.95, 'flip'); return found; },
            surprise: function () { const found = window.ZelligeColors.surprise(panelOf, S.shuffle, recipe); recipe = found.how; keep(); dress(found.sets, found.way, 1.5); S.stars(x, y, 16); return found; },
            undo: function () { const old = before.pop(); if (old) dress(old.sets, old.way, 0.6, 'flip'); return !!old; },
            clear: function () { if (Object.keys(sets).length) keep(); dress({}, '', 0, 'scrub'); },
            // Another angle, another pattern: the colours stay
            open: function (angle) { panel = S.panel = Z.panel(panel.id, angle, panel.way); S.game.open = angle; bloom = null; pops.length = 0; idle = 0; stale = true; },
            room: function (name) { if (name !== undefined && name !== room) enter(name); return room; },
            state: function () { return { part: Object.keys(sets).length / panel.sets, sets: sets, room: room, open: panel.open, way: panel.way || '', back: before.length }; },
            done: function () { return false; },
            bot: function (dt) { if (demo) return; this.wait = (this.wait || 0) - dt; if (this.wait > 0) return; this.wait = 0.7; const free = panel.tiles.filter(function (tile) { return !sets[tile.set]; }); if (free.length) { stroke = false; put(free[0], S.pick(Z.PALETTES[S.city])); } else this.clear(); },
            spot: function () { return { x: x, y: y, P: P, scale: scale }; }
        };
    };
}());
