/* Two great gates for the zellige game, with the pattern of the player where the real zellige is: Bab Boujloud in Fez (1913) and Bab Mansour el-Aleuj in Meknes (finished in 1732).
   Our own drawings, made in code after looking at photos. The proportions are simplified, and a garland takes the place of the band of writing. Loaded after js/zellige-game-riad.js */
(function () {
    'use strict';

    const A = window.ZelligeArt, R = window.ZelligeRiad, TAU = Math.PI * 2;
    if (!A || !R) return;
    const T = R.kit, fade = T.fade, mix = A.mix, arch = A.arch;
    const box = function (ctx, x, y, w, h, color) { ctx.fillStyle = color; ctx.fillRect(x, y, w, h); };
    const thin = function (ctx, path, color, width) { ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke(typeof path === 'string' ? new Path2D(path) : path); };
    // The circle of an arch drawn by A.arch: [x, y, radius]
    const circle = function (x, y, w, h) { const r = w * 1.06; return [x, y - h + r * 1.018, r]; };

    /* ---------- The sky, with soft clouds; the swifts fly in live() ---------- */
    function sky(ctx, W, h, colors, seed) {
        ctx.fillStyle = fade(ctx, 0, 0, 0, h, colors); ctx.fillRect(0, 0, W, h);
        const any = A.dice(seed); ctx.save();
        for (let i = 0; i < 7; i++) { const x = any() * W, y = any.between(0.08, 0.5) * h, wide = any.between(60, 150); for (let j = 0; j < 6; j++) T.glow(ctx, x + (j - 2.5) * wide * 0.32, y + Math.sin(j * 2 + i) * 7, wide * any.between(0.28, 0.44), '#ffffff', '5a'); }
        ctx.restore();
    }
    function swifts(o, count, low) {
        const any = A.dice(31), list = []; for (let i = 0; i < count; i++) list.push([any(), any(), any.between(0.7, 1.3), any() * 6]);
        o.live.push(function (c, time) {
            list.forEach(function (b) {
                const t = (time * 0.035 * b[2] + b[0]) % 1.2 - 0.1, x = t * o.W, y = o.y0 + 14 * o.s + b[1] * low + Math.sin(time * 0.9 * b[2] + b[3]) * 13 * o.s, flap = Math.sin(time * 9 * b[2] + b[3]) * 4 * o.s, size = 9 * o.s * b[2];
                c.strokeStyle = '#27303c'; c.lineWidth = 2 * o.s; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - size, y - 3 * o.s - flap); c.quadraticCurveTo(x - size * 0.3, y - 4 * o.s, x, y); c.quadraticCurveTo(x + size * 0.3, y - 4 * o.s, x + size, y - 3 * o.s - flap); c.stroke();
            });
        });
    }
    // Merlons in a line. cap: 0 flat, 1 with a small roof
    function merlons(ctx, x, w, bottom, high, count, color, cap) {
        const step = w / count, dark = mix(color, '#4a2c18', 0.35);
        for (let i = 0; i < count; i++) {
            const a = x + (i + 0.5) * step, half = step * 0.27, top = bottom - high * (cap ? 0.7 : 1);
            box(ctx, a - half, top, half * 2, bottom - top, fade(ctx, a - half, 0, a + half, 0, [mix(color, '#ffffff', 0.18), color, dark]));
            if (cap) { ctx.fillStyle = mix(color, '#ffffff', 0.22); ctx.fill(new Path2D('M' + (a - half * 1.35) + ' ' + top + 'L' + a + ' ' + (top - high * 0.34) + 'L' + (a + half * 1.35) + ' ' + top + 'z')); thin(ctx, 'M' + (a - half * 1.35) + ' ' + top + 'h' + half * 2.7, dark, 1.2); }
        }
        box(ctx, x, bottom - high * 0.16, w, high * 0.16, color);
    }
    // Half circles one after the other around an arch: white and one colour
    function scallops(ctx, ring, out, r, light, color) {
        const far = ring[2] + out, from = -Math.PI / 2 - 1.92, count = Math.round(3.84 * far / (r * 1.86));
        for (let i = 0; i <= count; i++) { const a = from + i * 3.84 / count, x = ring[0] + Math.cos(a) * far, y = ring[1] + Math.sin(a) * far; [[1, light], [0.74, color], [0.5, light], [0.24, color]].forEach(function (one) { ctx.fillStyle = one[1]; ctx.beginPath(); ctx.arc(x, y, r * one[0], 0, TAU); ctx.fill(); }); ctx.strokeStyle = 'rgba(60,40,30,.5)'; ctx.lineWidth = r * 0.08; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke(); }
    }
    // The stones of an arch
    function voussoirs(ctx, ring, out, color, line) {
        const a = -Math.PI / 2 - 1.92; ctx.fillStyle = color; ctx.beginPath(); ctx.arc(ring[0], ring[1], ring[2] + out, a, a + 3.84); ctx.arc(ring[0], ring[1], ring[2] - 1, a + 3.84, a, true); ctx.fill();
        const count = Math.round(3.84 * ring[2] / (out * 0.42)); ctx.strokeStyle = line; ctx.lineWidth = Math.max(0.5, out * 0.045);
        for (let i = 0; i <= count; i++) { const t = a + i * 3.84 / count; ctx.beginPath(); ctx.moveTo(ring[0] + Math.cos(t) * ring[2], ring[1] + Math.sin(t) * ring[2]); ctx.lineTo(ring[0] + Math.cos(t) * (ring[2] + out), ring[1] + Math.sin(t) * (ring[2] + out)); ctx.stroke(); }
    }
    // The pattern of the player in a frame. holes: outlines that stay empty
    function wall(ctx, o, x, y, w, h, holes) {
        ctx.save();
        const area = new Path2D(); area.rect(x, y, w, h); holes.forEach(function (one) { area.addPath(one); }); ctx.clip(area, 'evenodd');
        T.cover(ctx, o.wall, o.k, x, y, w, h, o.W / 2 - x, 0);
        // A round pattern: two medals, on both sides of the arch
        if (o.panel.round) { const r = Math.min(h * 0.27, w * 0.13); [-1, 1].forEach(function (d) { ctx.drawImage(o.disc, o.W / 2 + d * w * 0.36 - r, y + h * 0.05, r * 2, r * 2); }); }
        ctx.restore();
    }
    // Special pieces around a panel: on the three sides, a chain of cartouches
    function border(ctx, o, x, y, w, h, u) {
        const side = A.FOOT * u, city = o.panel.city;
        A.foot(ctx, x, w, x + w / 2, y + side, u, o.tone, city);
        [[x + side, -1], [x + w - side, 1]].forEach(function (one) { ctx.save(); ctx.translate(one[0], y + side); ctx.rotate(one[1] * Math.PI / 2); ctx.beginPath(); ctx.rect(one[1] < 0 ? -h + side : 0, -side, h - side, side); ctx.clip(); A.foot(ctx, one[1] < 0 ? -h + side : 0, h - side, (one[1] < 0 ? -1 : 1) * (h - side) / 2, 0, u, o.tone, city); ctx.restore(); });
        ctx.strokeStyle = 'rgba(50,30,20,.45)'; ctx.lineWidth = 1.4 * u; ctx.strokeRect(x + side, y + side, w - side * 2, h); ctx.strokeRect(x, y, w, h);
    }
    // Paving stones, calm, in two close tones
    const paving = function (o, one, two) { return T.rows(one, two, 58 * o.s * o.k, 27 * o.s * o.k); };

    /* ---------- Bab Boujloud ---------- */
    function boujloud(ctx, o) {
        const W = o.W, s = o.s, x = W / 2, y = o.y0 + o.h * 0.88, room = y - o.y0 - 6 * s, gw = Math.min(W * 0.98, room * 1.24), gh = Math.min(room, gw * 1.16), left = x - gw / 2, tone = o.tone, SAND = '#ecd09c', at = function (v) { return y - gh * v; }, u = gw / 420;
        sky(ctx, W, y, ['#3f86cc', '#c4e3f0'], 14);
        // The wall of the town goes down in steps on both sides
        [-1, 1].forEach(function (d) {
            const end = d < 0 ? -10 : W + 10, from = x + d * gw / 2, path = 'M' + from + ' ' + y + 'V' + at(0.66) + 'h' + d * 34 * u + 'v' + gh * 0.05 + 'h' + d * 34 * u + 'v' + gh * 0.05 + 'h' + d * 34 * u + 'v' + gh * 0.05 + 'H' + end + 'V' + y + 'z';
            ctx.save(); ctx.clip(new Path2D(path)); T.plaster(ctx, Math.min(from, end), at(0.68), Math.abs(end - from), gh * 0.68, '#d9b079', 5 + d); ctx.restore(); thin(ctx, path, 'rgba(90,50,25,.45)', 1.6 * s);
            for (let i = 0; i < 6; i++) { const a = from + d * (70 + i * 150) * u; if (a > -40 && a < W + 40) { ctx.fillStyle = '#8a5a36'; ctx.fill(new Path2D(arch(a, at(0.3), 11 * u, 34 * u))); thin(ctx, arch(a, at(0.3), 14 * u, 40 * u), 'rgba(255,240,205,.8)', 2 * u); } }
            box(ctx, Math.min(from, end), at(0.1), Math.abs(end - from), gh * 0.1, '#8b5a2f');
        });
        // The body of the gate
        T.plaster(ctx, left, at(0.93), gw, gh * 0.93, SAND, 9);
        merlons(ctx, left, gw, at(0.93), gh * 0.07, 14, '#e4c48d', 1);
        T.roof(ctx, left - 3 * u, at(0.925), gw + 6 * u, 9 * u);
        // Small arches that carry the edge
        const n = 40, step = gw * 0.92 / n; for (let row = 0; row < 2; row++) for (let i = 0; i < n; i++) { const a = left + gw * 0.04 + (i + 0.5) * step, b = at(0.868 - row * 0.022); box(ctx, a - step * 0.3, b - gh * 0.02, step * 0.6, gh * 0.02, 'rgba(96,58,30,.5)'); box(ctx, a - step * 0.38, b, step * 0.76, gh * 0.006, '#f8e6c0'); }
        thin(ctx, 'M' + (left + gw * 0.03) + ' ' + at(0.84) + 'h' + gw * 0.94, 'rgba(110,70,35,.5)', 1.4 * u);
        // The big panel, its border, and the three arches
        const low = at(0.27), high = at(0.825), px = left + gw * 0.07, pw = gw * 0.86, b = 0.42 * u, rim = A.FOOT * b;
        const main = [x, y, gw * 0.128, gh * 0.55], little = [x - gw * 0.285, y, gw * 0.05, gh * 0.36], other = [x + gw * 0.285, y, gw * 0.05, gh * 0.36], all = [main, little, other];
        // Seen from far: a pattern with few pieces is laid smaller, or only two or three of them would be seen around the arch
        if (!o.panel.round) o.wall = R.swatch(o.panel, o.sets, Math.min(215, 20 * Math.sqrt(o.panel.tiles.length)) * s / (o.panel.half * 2) * o.k);
        wall(ctx, o, px + rim, high + rim, pw - rim * 2, low - high - rim, []);
        border(ctx, o, px, high, pw, low - high, b);
        ctx.fillStyle = fade(ctx, 0, high + rim, 0, high + rim + 26 * u, ['rgba(50,28,20,.3)', 'rgba(50,28,20,0)']); ctx.fillRect(px + rim, high + rim, pw - rim * 2, 26 * u);
        // Under the panel: plain plaster, then boards of cedar
        T.plaster(ctx, left, low, gw, y - low, SAND, 19); thin(ctx, 'M' + left + ' ' + low + 'h' + gw, 'rgba(110,70,35,.55)', 1.6 * u);
        box(ctx, left, at(0.1), gw, gh * 0.1, '#96622f'); for (let i = 0; i < gw / (9 * u); i++) box(ctx, left + i * 9 * u, at(0.1), 1.2 * u, gh * 0.1, 'rgba(60,30,10,.4)'); box(ctx, left, at(0.1), gw, 3 * u, '#b67d42');
        all.forEach(function (one, i) {
            const out = (i ? 11 : 21) * u, r = (i ? 6 : 8.5) * u, ring = circle(one[0], one[1], one[2], one[3]), half = one[2] + out * 0.72;
            scallops(ctx, ring, out + r * 0.35, r, tone.light, tone.main);
            box(ctx, one[0] - half, ring[1] + ring[2] * 0.3, half * 2, y - ring[1] - ring[2] * 0.3, SAND); thin(ctx, 'M' + (one[0] - half) + ' ' + (ring[1] + ring[2] * 0.42) + 'h' + half * 2, 'rgba(110,70,35,.5)', 1.4 * u);
            voussoirs(ctx, ring, out, '#f3dcae', 'rgba(130,86,46,.5)');
            // The knot on the top
            const top = ring[1] - ring[2] - out - r * 2; [[2, tone.light], [1.55, tone.main], [1.1, tone.light], [0.6, tone.second]].forEach(function (ball) { ctx.fillStyle = ball[1]; ctx.beginPath(); ctx.arc(one[0], top, r * ball[0], 0, TAU); ctx.fill(); });
            const hole = new Path2D(arch(one[0], one[1], one[2], one[3]));
            ctx.save(); ctx.clip(hole);
            if (!i) {
                // Behind the gate: the street and the two minarets
                const p = A.pen(ctx); A.town(p, ctx, x, y, one[2] * 1.1, one[3], 'fes');
                [[-0.3, 0.7, 0.34], [0.46, 0.58, 0.25]].forEach(function (m, j) { const mx = x + m[0] * one[2], mh = one[3] * m[1], mw = one[2] * m[2]; box(ctx, mx - mw / 2, y - mh, mw, mh, fade(ctx, mx - mw / 2, 0, mx + mw / 2, 0, ['#e6cb98', '#c9a26c'])); box(ctx, mx - mw / 2, y - mh, mw, mh * 0.09, '#1f7a5a'); box(ctx, mx - mw * 0.32, y - mh * 0.86, mw * 0.64, mh * 0.3, j ? '#cfae78' : '#5fa584'); box(ctx, mx - mw * 0.26, y - mh * 1.13, mw * 0.52, mh * 0.13, '#dcbf8a'); box(ctx, mx - mw * 0.3, y - mh * 1.14, mw * 0.6, mh * 0.025, '#1f7a5a'); [0, 1, 2].forEach(function (ball) { ctx.fillStyle = '#d9a520'; ctx.beginPath(); ctx.arc(mx, y - mh * (1.165 + ball * 0.026), mw * (0.09 - ball * 0.02), 0, TAU); ctx.fill(); }); });
                // The shops of the medina, with their awnings
                [-1, 1].forEach(function (d) { for (let j = 0; j < 2; j++) { const ax = x + d * one[2] * (0.98 - j * 0.3), ay = y - one[3] * (0.34 - j * 0.1), aw = one[2] * (0.62 - j * 0.16); box(ctx, d < 0 ? ax : ax - aw, ay, aw, y - ay, '#6b4630'); box(ctx, d < 0 ? ax : ax - aw, ay + (y - ay) * 0.45, aw, (y - ay) * 0.2, ['#e0a526', '#c4702f'][j]); for (let q = 0; q < 5; q++) { ctx.fillStyle = q % 2 ? '#fff6e0' : ['#b5322a', '#2f7f8a'][(j + (d > 0 ? 1 : 0)) % 2]; ctx.fill(new Path2D('M' + (ax - d * q * aw / 5) + ' ' + ay + 'l' + -d * aw / 5 + ' 0l' + -d * aw * 0.03 + ' ' + one[3] * 0.06 + 'l' + d * aw / 5 + ' 0z')); } } });
                ctx.fillStyle = fade(ctx, 0, y - one[3] * 0.16, 0, y, ['#cdb289', '#b2946a']); ctx.beginPath(); ctx.moveTo(x - one[2] * 0.3, y - one[3] * 0.16); ctx.lineTo(x + one[2] * 0.3, y - one[3] * 0.16); ctx.lineTo(x + one[2], y); ctx.lineTo(x - one[2], y); ctx.fill();
                // The thickness of the wall
                const inner = new Path2D(arch(one[0], one[1], one[2], one[3])); inner.addPath(new Path2D(arch(one[0], one[1] + 2, one[2] * 0.86, one[3] * 0.94))); ctx.fillStyle = 'rgba(126,80,44,.92)'; ctx.fill(inner, 'evenodd');
            } else { box(ctx, one[0] - one[2], y - one[3], one[2] * 2, one[3], fade(ctx, one[0] - one[2], 0, one[0] + one[2], 0, ['#3c1512', '#6b2620', '#4a1a16'])); for (let q = -2; q <= 2; q++) box(ctx, one[0] + q * one[2] * 0.36, y - one[3], 1.2 * u, one[3], 'rgba(20,6,4,.6)'); for (let q = 1; q < 6; q++) for (let v = -2; v < 2; v++) { ctx.fillStyle = '#b98a4a'; ctx.beginPath(); ctx.arc(one[0] + (v + 0.5) * one[2] * 0.4, y - q * one[3] * 0.14, 1.4 * u, 0, TAU); ctx.fill(); } }
            ctx.restore();
            thin(ctx, hole, 'rgba(80,46,22,.7)', 1.6 * u);
        });
        T.floor(ctx, paving(o, '#c3ab86', '#b39a76'), o.k, x, y, o.H, W, 0.8, 1.2);
        ctx.fillStyle = fade(ctx, 0, y, 0, y + 24 * s, ['rgba(50,28,20,.35)', 'rgba(50,28,20,0)']); ctx.fillRect(0, y, W, 24 * s);
        swifts(o, 8, gh * 0.26);
    }

    /* ---------- Bab Mansour ---------- */
    // A horseshoe arch with a point, from two arcs. more: how much larger than the hole. The two centres are at x - d and x + d
    function point(x, y, w, h) {
        const d = w * 0.22, r = w + d, cy = y - h + Math.sqrt(r * r - d * d), a = 0.44;
        return {
            path: function (more) { const R2 = r + more, foot = Math.min(y, cy + Math.sin(a) * R2), sx = Math.sqrt(Math.max(0, R2 * R2 - (foot - cy) * (foot - cy))) - d, top = cy - Math.sqrt(R2 * R2 - d * d); return new Path2D('M' + (x - sx) + ' ' + y + 'V' + foot + 'A' + R2 + ' ' + R2 + ' 0 0 1 ' + x + ' ' + top + 'A' + R2 + ' ' + R2 + ' 0 0 1 ' + (x + sx) + ' ' + foot + 'V' + y + 'z'); },
            // action(side) for places at the same distance along the arch, turned towards the outside. The two halves meet on the top
            along: function (ctx, more, step, action) { const R2 = r + more, end = Math.acos(d / R2), all = end + a, n = Math.round(all * R2 / step); [-1, 1].forEach(function (side) { for (let i = 0; i <= n; i++) { if (side > 0 && i === n) continue; const t = -a + all * i / n; ctx.save(); ctx.translate(x - side * d + side * Math.cos(t) * R2, cy - Math.sin(t) * R2); ctx.rotate(i === n ? 0 : side * (Math.PI / 2 - t)); action(i); ctx.restore(); } }); },
            top: function (more) { return cy - Math.sqrt((r + more) * (r + more) - d * d); }
        };
    }
    const poly = function (list, u) { return new Path2D('M' + list.map(function (p) { return p[0] * u + ' ' + p[1] * u; }).join('L') + 'z'); };
    // Black zellige with a garland in relief: stems that roll up, leaves and small flowers
    function garland(ctx, x, y, w, h, size, colors) {
        box(ctx, x, y, w, h, '#2c2526'); ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); ctx.lineCap = 'round';
        const rowsOf = Math.max(1, Math.round(h / size)), cell = h / rowsOf, n = Math.ceil(w / cell / 2) + 1;
        for (let j = 0; j < rowsOf; j++) for (let i = -n; i <= n; i++) {
            const up = (i + j) % 2 ? 1 : -1; ctx.save(); ctx.translate(x + w / 2 + i * cell, y + (j + 0.5) * cell); ctx.scale(cell / 20, cell / 20 * up);
            ctx.strokeStyle = colors[0]; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-10, 7); ctx.bezierCurveTo(-6, -11, 9, -9, 7, 1); ctx.bezierCurveTo(5, 8, -4, 6, -2, 0); ctx.stroke();
            ctx.fillStyle = colors[1]; [[-6.5, 5, 0.9], [6.8, 6.4, -0.8], [0, -8.6, 0.1]].forEach(function (leaf) { ctx.save(); ctx.translate(leaf[0], leaf[1]); ctx.rotate(leaf[2]); ctx.beginPath(); ctx.moveTo(-3.6, 0); ctx.quadraticCurveTo(0, -3, 3.6, 0); ctx.quadraticCurveTo(0, 3, -3.6, 0); ctx.fill(); ctx.restore(); });
            ctx.fillStyle = colors[2]; ctx.beginPath(); ctx.arc(1.4, -0.6, 1.7, 0, TAU); ctx.fill(); ctx.restore();
        }
        ctx.restore(); ctx.strokeStyle = 'rgba(245,225,180,.55)'; ctx.lineWidth = size * 0.06; ctx.strokeRect(x, y, w, h);
    }
    // The edge of a wall: bands of brick, then merlons with steps, covered with green tiles
    function crown(ctx, x, w, bottom, u, BRICK) {
        [[0, 9, 0.1], [9, 5, -0.25], [14, 8, 0.2], [22, 4, -0.2]].forEach(function (one) { box(ctx, x - one[0] * 0.24 * u, bottom - (one[0] + one[1]) * u, w + one[0] * 0.48 * u, one[1] * u, one[2] > 0 ? mix(BRICK, '#fff0d0', one[2]) : mix(BRICK, '#3a2010', -one[2])); });
        const base = bottom - 26 * u, wide = w + 12 * u, n = Math.max(3, Math.round(wide / (25 * u))), step = wide / n, green = '#2f7d5a';
        for (let i = 0; i < n; i++) { const a = x - 6 * u + (i + 0.5) * step, k = step / 24; ctx.save(); ctx.translate(a, base); ctx.fillStyle = fade(ctx, -10 * k, 0, 10 * k, 0, [mix(green, '#ffffff', 0.24), green, mix(green, '#10201a', 0.4)]); ctx.fill(poly([[-11.6, 0], [-11.6, -9], [-7.6, -9], [-7.6, -17], [-3.6, -17], [-3.6, -25], [3.6, -25], [3.6, -17], [7.6, -17], [7.6, -9], [11.6, -9], [11.6, 0]], k)); ctx.restore(); }
        box(ctx, x - 6 * u, base - 3 * u, wide, 4 * u, mix(green, '#10201a', 0.3));
    }
    // A column of white marble with a carved capital. low, top: heights
    function column(ctx, x, low, top, w, u) {
        const cap = Math.min((low - top) * 0.24, w * 1.15); box(ctx, x - w / 2, top + cap, w, low - top - cap, fade(ctx, x - w / 2, 0, x + w / 2, 0, ['#c9bfae', '#faf6ec', '#efe8da', '#a89c88']));
        box(ctx, x - w * 0.66, low - 9 * u, w * 1.32, 9 * u, '#d8cdb9'); box(ctx, x - w * 0.58, low - 14 * u, w * 1.16, 5 * u, '#f0e9db');
        ctx.fillStyle = fade(ctx, x - w * 0.8, 0, x + w * 0.8, 0, ['#cfc4b0', '#fbf7ee', '#b3a68f']); ctx.fill(new Path2D('M' + (x - w * 0.5) + ' ' + (top + cap) + 'Q' + (x - w * 0.52) + ' ' + (top + cap * 0.4) + ' ' + (x - w * 0.84) + ' ' + (top + cap * 0.18) + 'V' + top + 'H' + (x + w * 0.84) + 'V' + (top + cap * 0.18) + 'Q' + (x + w * 0.52) + ' ' + (top + cap * 0.4) + ' ' + (x + w * 0.5) + ' ' + (top + cap) + 'z'));
        ctx.strokeStyle = 'rgba(120,104,80,.75)'; ctx.lineWidth = Math.max(0.6, w * 0.035); [-1, 1].forEach(function (d) { ctx.beginPath(); ctx.arc(x + d * w * 0.6, top + cap * 0.32, w * 0.15, 0, TAU); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x + d * w * 0.08, top + cap * 0.92); ctx.quadraticCurveTo(x + d * w * 0.4, top + cap * 0.72, x + d * w * 0.2, top + cap * 0.36); ctx.stroke(); }); thin(ctx, 'M' + (x - w * 0.52) + ' ' + (top + cap) + 'h' + w * 1.04, 'rgba(120,104,80,.8)', w * 0.05);
    }
    // The pattern of the player between the special pieces of the bottom and those of the top
    function net(ctx, o, x, y, w, h, b, hole) {
        const low = y + h - A.FOOT * b, high = y + A.HEAD * b, city = o.panel.city; ctx.save();
        const area = new Path2D(); area.rect(x, y, w, h); if (hole) area.addPath(hole); ctx.clip(area, 'evenodd');
        T.cover(ctx, o.net, o.k, x, high, w, low - high, w / 2, 0);
        A.head(ctx, x, w, x + w / 2, high, b, o.tone, city); A.foot(ctx, x, w, x + w / 2, y + h, b, o.tone, city); ctx.restore();
        ctx.strokeStyle = 'rgba(50,30,20,.55)'; ctx.lineWidth = 2 * b; ctx.strokeRect(x, y, w, h);
    }
    const medal = function (ctx, o, x, y, r) { ctx.drawImage(o.disc, x - r, y - r, r * 2, r * 2); };
    // A face of a bastion, seen from the front: small arch on two columns, black garland, the net of zellige, the band, the crown. h: its height
    function face(ctx, o, x, w, y, u, BRICK) {
        const half = w / 2, m = x + half, at = function (v) { return y - v * u; }, one = point(m, y, w * 0.265, 252 * u), wide = w * 0.45, small = w * 0.09;
        T.plaster(ctx, x, at(612), w, 612 * u, BRICK, 3);
        ctx.save(); ctx.globalAlpha = 0.5; T.cover(ctx, o.brick, o.k, x, at(612), w, 470 * u, half, 0); ctx.restore();
        garland(ctx, m - wide, at(296), wide * 2, 150 * u, 25 * u, ['#7fae8a', '#c9a55c', '#e8d6a8']);
        ctx.fillStyle = mix(BRICK, '#ffe9c4', 0.35); ctx.fill(one.path(small * 1.1));
        one.along(ctx, small * 1.1, small * 0.78, function () { ctx.fillStyle = '#f1dfb8'; ctx.beginPath(); ctx.arc(0, 0, small * 0.36, 0, TAU); ctx.fill(); ctx.fillStyle = o.tone.main; ctx.beginPath(); ctx.arc(0, 0, small * 0.17, 0, TAU); ctx.fill(); });
        box(ctx, x, at(146), w, 146 * u, BRICK); T.plaster(ctx, x, at(146), w, 146 * u, mix(BRICK, '#f3d3b0', 0.3), 8);
        const hole = one.path(0); ctx.fillStyle = fade(ctx, m - w * 0.26, 0, m + w * 0.26, 0, ['#5b3a26', '#8d6142', '#a0714c']); ctx.fill(hole); ctx.save(); ctx.clip(hole); box(ctx, x, at(262), w, 70 * u, fade(ctx, 0, at(262), 0, at(190), ['rgba(30,14,10,.65)', 'rgba(30,14,10,0)'])); ctx.restore(); thin(ctx, hole, 'rgba(70,38,20,.6)', 1.6 * u);
        [-1, 1].forEach(function (d) { column(ctx, m + d * w * 0.315, y, at(148), w * 0.13, u); });
        box(ctx, x, at(312), w, 10 * u, mix(BRICK, '#3a2010', 0.2)); box(ctx, x, at(308), w, 4 * u, mix(BRICK, '#fff0d0', 0.4));
        net(ctx, o, m - wide, at(516), wide * 2, 196 * u, 0.42 * u); if (o.panel.round) medal(ctx, o, m, at(418), w * 0.3);
        garland(ctx, m - wide, at(574), wide * 2, 44 * u, 22 * u, ['#7fae8a', '#c9a55c', '#e8d6a8']);
        crown(ctx, x, w, at(590), u, BRICK);
    }
    function mansour(ctx, o) {
        const W = o.W, s = o.s, x = W / 2, y = o.y0 + o.h * 0.9, room = y - o.y0 - 4 * s, u = Math.min(room / 706, Math.max(W * 0.985 / 1462, W * 0.98 / 760)), at = function (v) { return y - v * u; }, tone = o.tone, BRICK = '#c99b62', CLAY = '#d2a478';
        // On the gate the pattern is smaller than in a room
        const about = 126 * u / (o.panel.half * 2) * o.k; o.net = o.panel.round ? T.checks(tone.second, tone.light, 21 * u * o.k) : R.swatch(o.panel, o.sets, about);
        o.brick = T.rows(mix(BRICK, '#fff0d0', 0.12), mix(BRICK, '#5a3018', 0.12), 22 * u * o.k, 7 * u * o.k);
        sky(ctx, W, y, ['#5b9ad4', '#e8efe4'], 23);
        // The old wall of the town
        [-1, 1].forEach(function (d) {
            const wide = x - 600 * u, from = d < 0 ? 0 : x + 600 * u, any = A.dice(60 + d), n = Math.ceil(wide / (52 * u)); if (wide <= 0) return;
            T.plaster(ctx, from, at(505), wide, 505 * u, '#b98d5c', 11 + d); merlons(ctx, d < 0 ? wide - n * 52 * u : from, n * 52 * u, at(500), 38 * u, n, '#b98d5c');
            // The holes of the builders, in lines
            for (let j = 0; j < 5; j++) for (let i = 0; i < n * 0.8; i++) if (any() < 0.7) box(ctx, (d < 0 ? wide - i * 66 * u : from + i * 66 * u) - 30 * u, at(450 - j * 88), 6.5 * u, 6.5 * u, 'rgba(84,50,26,.5)');
        });
        // The ground in front of the middle, which is set back
        box(ctx, x - 380 * u, at(14), 760 * u, 14 * u, '#9c8060');

        /* The middle, set back between the bastions */
        const base = at(9), up = function (v) { return base - v * u; }, L = x - 312 * u, big = point(x, base, 100 * u, 272 * u), boxW = 176 * u, frame = 15 * u, high = 372;
        T.plaster(ctx, L, up(556), 624 * u, 556 * u, CLAY, 13);
        ctx.save(); ctx.globalAlpha = 0.55; T.cover(ctx, o.brick, o.k, L, up(556), 624 * u, 436 * u, 312 * u, 0); ctx.restore();
        const inside = new Path2D(); inside.rect(x - boxW - frame, up(high + 15), (boxW + frame) * 2, (high + 15) * u);
        net(ctx, o, x - 300 * u, up(478), 600 * u, 358 * u, 0.42 * u, inside);
        if (o.panel.round) [-1, 1].forEach(function (d) { medal(ctx, o, x + d * 246 * u, up(410), 45 * u); medal(ctx, o, x + d * 246 * u, up(220), 45 * u); });
        ctx.save(); ctx.clip(inside); box(ctx, x - boxW - frame, up(high + 15), (boxW + frame) * 2, (high + 15) * u, mix(BRICK, '#ffe9c4', 0.3)); T.cover(ctx, o.brick, o.k, x - boxW - frame, up(high + 15), (boxW + frame) * 2, (high + 15) * u, boxW + frame, 0); ctx.restore(); thin(ctx, inside, 'rgba(70,38,20,.5)', 1.4 * u);
        garland(ctx, x - boxW, up(high), boxW * 2, 254 * u, 27 * u, ['#7fae8a', '#c9a55c', '#e8d6a8']);
        // The ring of zellige around the arch, then the ring of brick
        ctx.fillStyle = tone.main; ctx.fill(big.path(84 * u)); thin(ctx, big.path(84 * u), 'rgba(245,225,180,.8)', 2 * u);
        big.along(ctx, 65 * u, 26 * u, function (i) { [[[[0, -14], [9.5, 0], [0, 14], [-9.5, 0]], tone.light], [[[0, -7.5], [5, 0], [0, 7.5], [-5, 0]], i % 2 ? tone.second : tone.third]].forEach(function (one) { const path = poly(one[0], u); ctx.fillStyle = one[1]; ctx.fill(path); thin(ctx, path, 'rgba(62,58,54,.8)', 0.9 * u); }); });
        big.along(ctx, 65 * u, 13 * u, function (i) { if (i % 2) [[-14.5, tone.dark], [14.5, tone.dark]].forEach(function (one) { ctx.save(); ctx.translate(0, one[0] * u); const path = poly([[0, -4], [4, 0], [0, 4], [-4, 0]], u); ctx.fillStyle = one[1]; ctx.fill(path); thin(ctx, path, 'rgba(245,235,210,.6)', 0.8 * u); ctx.restore(); }); });
        big.along(ctx, 46 * u, 12 * u, function () { ctx.fillStyle = '#f1dfb8'; ctx.beginPath(); ctx.arc(0, 0, 6.6 * u, 0, TAU); ctx.fill(); });
        ctx.fillStyle = '#e2bd85'; ctx.fill(big.path(44 * u)); big.along(ctx, 22 * u, 7.4 * u, function () { box(ctx, -0.5 * u, -21 * u, u, 42 * u, 'rgba(122,76,40,.42)'); });
        // Under the zellige: plain plaster
        T.plaster(ctx, L, up(120), 624 * u, 120 * u, CLAY, 17); thin(ctx, 'M' + L + ' ' + up(120) + 'h' + 624 * u, 'rgba(90,50,25,.6)', 2 * u);
        ctx.save(); const leg = big.path(44 * u); ctx.clip(leg); T.plaster(ctx, x - 160 * u, up(124), 320 * u, 124 * u, '#ddb380', 21); ctx.restore(); thin(ctx, leg, 'rgba(110,64,34,.45)', 1.6 * u);
        // The door, with its nails
        const hole = big.path(0); ctx.save(); ctx.clip(hole); box(ctx, x - 104 * u, up(276), 208 * u, 276 * u, fade(ctx, x - 100 * u, 0, x + 100 * u, 0, ['#4a2a16', '#7a4c2a', '#5e371d', '#7a4c2a', '#4a2a16']));
        for (let i = -6; i <= 6; i++) box(ctx, x + i * 15.4 * u - 0.7 * u, up(276), 1.4 * u, 276 * u, 'rgba(30,12,4,.55)');
        for (let j = 0; j < 14; j++) for (let i = -6; i < 6; i++) { const a = x + (i + 0.5) * 15.4 * u, b = up(12 + j * 18); ctx.fillStyle = 'rgba(20,8,2,.5)'; ctx.beginPath(); ctx.arc(a + 0.7 * u, b + 0.9 * u, 3 * u, 0, TAU); ctx.fill(); ctx.fillStyle = '#b98f4e'; ctx.beginPath(); ctx.arc(a, b, 2.7 * u, 0, TAU); ctx.fill(); }
        box(ctx, x - 1.6 * u, up(276), 3.2 * u, 276 * u, '#1f0d06'); [-1, 1].forEach(function (d) { ctx.strokeStyle = '#d9a441'; ctx.lineWidth = 2.6 * u; ctx.beginPath(); ctx.arc(x + d * 15 * u, up(100), 7.5 * u, 0, TAU); ctx.stroke(); });
        box(ctx, x - 104 * u, up(276), 208 * u, 120 * u, fade(ctx, 0, up(276), 0, up(156), ['rgba(20,8,4,.75)', 'rgba(20,8,4,0)'])); ctx.restore(); thin(ctx, hole, 'rgba(60,30,14,.8)', 2.4 * u);
        garland(ctx, x - 300 * u, up(530), 600 * u, 42 * u, 21 * u, ['#7fae8a', '#c9a55c', '#e8d6a8']);
        crown(ctx, x - 312 * u, 624 * u, up(540), u, BRICK);
        box(ctx, L, up(560), 624 * u, 560 * u, 'rgba(40,20,24,.07)');

        /* The bastions: the side that we see turned, then the front */
        const deep = 150 * u, side = document.createElement('canvas'); side.width = Math.ceil(deep * o.k); side.height = Math.ceil(660 * u * o.k); const c = side.getContext('2d'); c.scale(o.k, o.k); face(c, o, 0, deep, 660 * u, u, BRICK); c.fillStyle = 'rgba(48,24,26,.34)'; c.globalCompositeOperation = 'source-atop'; c.fillRect(0, 0, deep, 660 * u);
        [-1, 1].forEach(function (d) {
            const near = x + d * 372 * u, far = x + d * 310 * u, n = Math.ceil(Math.abs(near - far) * o.k);
            for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, px = far + (near - far) * t, tall = 660 * u * (0.9 + 0.1 * t), low = base + (y - base) * t, a = Math.pow(t, 0.86) * side.width; ctx.drawImage(side, clampTo(a, side.width - 2), 0, 2, side.height, px - (d < 0 ? 0 : 1) / o.k, low - tall, 1.7 / o.k, tall); }
            if (x - 372 * u < 0) return;
            const left = d < 0 ? x - 587 * u : x + 372 * u; face(ctx, o, left, 215 * u, y, u, BRICK);
            // The small tower at the end, carried by a column of marble
            const tx = d < 0 ? x - 733 * u : x + 633 * u, tw = 100 * u, wall2 = d < 0 ? x - 634 * u : x + 586 * u;
            T.plaster(ctx, wall2, at(590), 48 * u, 590 * u, mix(BRICK, '#4a2818', 0.36), 5); box(ctx, tx, y - 324 * u, tw, 324 * u, fade(ctx, 0, y - 324 * u, 0, y, ['rgba(50,26,18,.62)', 'rgba(50,26,18,.2)']));
            column(ctx, tx + tw / 2, y, at(322), 48 * u, u);
            T.plaster(ctx, tx, at(640), tw, 316 * u, BRICK, 4); ctx.save(); ctx.globalAlpha = 0.5; T.cover(ctx, o.brick, o.k, tx, at(640), tw, 316 * u, tw / 2, 0); ctx.restore();
            [0, 1, 2].forEach(function (i) { box(ctx, tx - (2 - i) * 2 * u, at(340 - i * 6), tw + (2 - i) * 4 * u, 6 * u, mix(BRICK, i % 2 ? '#3a2010' : '#fff0d0', 0.24)); });
            net(ctx, o, tx + 18 * u, at(568), 64 * u, 216 * u, 0.36 * u); if (o.panel.round) medal(ctx, o, tx + tw / 2, at(462), 27 * u);
            garland(ctx, tx + 8 * u, at(616), tw - 16 * u, 38 * u, 19 * u, ['#7fae8a', '#c9a55c', '#e8d6a8']); crown(ctx, tx, tw, at(640), u, BRICK);
        });
        T.floor(ctx, paving(o, '#cdb594', '#bda37f'), o.k, x, y, o.H, W, 0.8, 1.2);
        ctx.fillStyle = fade(ctx, 0, y, 0, y + 22 * s, ['rgba(50,28,20,.38)', 'rgba(50,28,20,0)']); ctx.fillRect(0, y, W, 22 * s);
        if (x - 733 * u > 0) nest(ctx, x + 683 * u, at(688), 0.62 * u);
        pigeons(o, y);
    }
    const clampTo = function (v, most) { return Math.max(0, Math.min(most, v)); };
    // A stork on its nest, as on the old walls of Meknes
    function nest(ctx, x, y, u) {
        ctx.strokeStyle = '#6b4a2c'; ctx.lineWidth = 3 * u; ctx.lineCap = 'round'; const any = A.dice(8); for (let i = 0; i < 34; i++) { const a = any.between(-46, 46) * u, b = -any() * 20 * u; ctx.strokeStyle = ['#6b4a2c', '#8a6238', '#4f341c'][i % 3]; ctx.beginPath(); ctx.moveTo(x + a - 18 * u, y + b + any.between(-5, 5) * u); ctx.lineTo(x + a + 18 * u, y + b + any.between(-5, 5) * u); ctx.stroke(); }
        ctx.strokeStyle = '#d8452e'; ctx.lineWidth = 4 * u; ctx.beginPath(); ctx.moveTo(x - 6 * u, y - 18 * u); ctx.lineTo(x - 6 * u, y - 62 * u); ctx.moveTo(x + 6 * u, y - 18 * u); ctx.lineTo(x + 6 * u, y - 62 * u); ctx.stroke();
        ctx.fillStyle = '#fbf8f0'; ctx.fill(new Path2D('M' + (x - 34 * u) + ' ' + (y - 66 * u) + 'q' + 30 * u + ' ' + -34 * u + ' ' + 62 * u + ' ' + -6 * u + 'q' + 8 * u + ' ' + -30 * u + ' ' + -4 * u + ' ' + -48 * u + 'q' + -2 * u + ' ' + -16 * u + ' ' + 13 * u + ' ' + -16 * u + 'q' + 15 * u + ' ' + 1 * u + ' ' + 11 * u + ' ' + 17 * u + 'q' + -4 * u + ' ' + 34 * u + ' ' + -14 * u + ' ' + 54 * u + 'q' + -28 * u + ' ' + 28 * u + ' ' + -68 * u + ' ' + -1 * u + 'z'));
        ctx.fillStyle = '#26222a'; ctx.fill(new Path2D('M' + (x - 40 * u) + ' ' + (y - 62 * u) + 'q' + 20 * u + ' ' + -26 * u + ' ' + 50 * u + ' ' + -16 * u + 'q' + -16 * u + ' ' + 24 * u + ' ' + -50 * u + ' ' + 16 * u + 'z')); ctx.beginPath(); ctx.arc(x + 38 * u, y - 128 * u, 2.6 * u, 0, TAU); ctx.fill();
        ctx.fillStyle = '#d8452e'; ctx.fill(new Path2D('M' + (x + 46 * u) + ' ' + (y - 132 * u) + 'l' + 44 * u + ' ' + 12 * u + 'l' + -45 * u + ' ' + -2 * u + 'z'));
    }
    // Pigeons on the square: they walk a little and peck
    function pigeons(o, y) {
        const any = A.dice(77), list = [], low = o.H - y; for (let i = 0; i < 6; i++) list.push([0.12 + 0.76 * ((i + any() * 0.7) / 6), 0.16 + any() * 0.34, any() * 6, any() < 0.5 ? -1 : 1]);
        list.sort(function (a, b) { return a[1] - b[1]; });
        o.live.push(function (c, time) {
            list.forEach(function (b, i) {
                const size = (0.5 + b[1] * 1.1) * o.s, walk = Math.sin(time * 0.35 + b[2]), d = Math.cos(time * 0.35 + b[2]) > 0 ? 1 : -1, x = b[0] * o.W + walk * 34 * o.s, py = y + b[1] * low, dip = Math.max(0, Math.sin(time * 1.7 + b[2] * 3)) * (i % 2 ? 1 : 0.5);
                c.save(); c.translate(x, py); c.scale(d * size, size); c.fillStyle = 'rgba(40,24,20,.25)'; c.beginPath(); c.ellipse(0, 1, 19, 4, 0, 0, TAU); c.fill();
                c.strokeStyle = '#cf5a4a'; c.lineWidth = 2; c.beginPath(); c.moveTo(-1, -7); c.lineTo(-1, 0); c.moveTo(5, -7); c.lineTo(5, 0); c.stroke();
                c.fillStyle = '#7f8ca0'; c.beginPath(); c.moveTo(-25, -9); c.quadraticCurveTo(-8, -26, 10, -20); c.quadraticCurveTo(16, -10, 4, -6); c.quadraticCurveTo(-8, -4, -25, -9); c.fill(); c.fillStyle = '#5b6880'; c.beginPath(); c.moveTo(-18, -11); c.quadraticCurveTo(-6, -20, 5, -15); c.quadraticCurveTo(-4, -8, -18, -11); c.fill();
                c.save(); c.translate(9, -17); c.rotate(dip * 1.25); c.fillStyle = '#4f8f86'; c.beginPath(); c.moveTo(-5, 2); c.quadraticCurveTo(-3, -8, 3, -13); c.lineTo(9, -10); c.quadraticCurveTo(7, -2, 5, 5); c.fill(); c.fillStyle = '#6f7c92'; c.beginPath(); c.arc(6, -13, 5.4, 0, TAU); c.fill(); c.fillStyle = '#e9b44c'; c.beginPath(); c.moveTo(11, -14); c.lineTo(17, -12); c.lineTo(11, -11); c.fill(); c.fillStyle = '#1b1820'; c.beginPath(); c.arc(7.4, -14, 1.1, 0, TAU); c.fill(); c.restore(); c.restore();
            });
        });
    }
    R.add('boujloud', boujloud);
    R.add('mansour', mansour);
}());
