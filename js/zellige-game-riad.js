/* The rooms of the zellige game: a pattern of "I create" on the walls of a riad. Patio, wall fountain, salon, pool and hammam, all drawn in code.
   ZelligeRiad.make(room, W, H, box, panel, sets, k) paints the room once; the picture has live(ctx, time) for the water and the lights.
   The floors are calm, as in the houses: marble, or squares of one colour, and at most one piece of zellige in the middle; never the pattern of the wall everywhere.
   The world is 900 high, like in js/zellige-game-art.js. box: [top, bottom], the part of the screen that nothing hides */
(function () {
    'use strict';

    const A = window.ZelligeArt, Z = window.ZelligeShapes, TAU = Math.PI * 2;
    if (!A || !Z) return;
    const mix = A.mix, dice = A.dice, arch = A.arch, clamp = A.clamp;
    const ROOMS = ['patio', 'fountain', 'salon', 'pool', 'bath'];
    const sheet = function (w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
    const fade = function (ctx, x0, y0, x1, y1, stops) { const g = ctx.createLinearGradient(x0, y0, x1, y1); stops.forEach(function (s, i) { g.addColorStop(typeof s[0] === 'number' ? s[0] : i / (stops.length - 1), typeof s[0] === 'number' ? s[1] : s); }); return g; };
    const glow = function (ctx, x, y, r, color, strong) { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, color + strong); g.addColorStop(1, color + '00'); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); };

    /* ---------- The colours of the room follow the colours of the pattern ---------- */
    const bright = function (hex) { const n = parseInt(hex.slice(1), 16); return (n >> 16) * 0.3 + (n >> 8 & 255) * 0.59 + (n & 255) * 0.11; };
    const QUIET = ['zenjari', 'braya', 'farouzi', 'tirkwa', 'qehwi', 'tin', 'ziti', 'khezzi', 'rmadi', 'asli', 'denjali', 'chibi', 'nanai', 'mouf', 'khder', 'zreq'];
    function tonesOf(panel, sets) {
        const sum = {};
        panel.tiles.forEach(function (tile) { const color = A.paint(tile, { sets: sets }); sum[color] = (sum[color] || 0) + (tile.size || 1) * (tile.size || 1); });
        const list = Object.keys(sum).sort(function (a, b) { return sum[b] - sum[a]; }), lively = list.filter(function (c) { return bright(c) > 30 && bright(c) < 205; }), dark = list.slice().sort(function (a, b) { return bright(a) - bright(b); })[0];
        const main = lively[0] || dark, second = lively[1] || lively[0] || Z.COLORS.tin;
        // For the floor: a quiet colour of the pattern, not the one of the borders
        const calm = QUIET.filter(function (id) { return sum[Z.COLORS[id]] && Z.COLORS[id] !== main; }).sort(function (a, b) { return sum[Z.COLORS[b]] - sum[Z.COLORS[a]]; })[0];
        return { calm: Z.COLORS[calm || 'tin'], main: main, second: second, third: lively[2] || second, dark: bright(dark) < 90 ? dark : mix(main, '#1a1420', 0.6), light: list.filter(function (c) { return bright(c) >= 205; })[0] || Z.COLORS.byed };
    }

    /* ---------- Surfaces ---------- */
    // A part of the pattern that can be repeated without a seam. unit: points for one unit of the pattern
    function swatch(panel, sets, unit) {
        const size = panel.repeat || [panel.half * 2, panel.half * 2], c = sheet(size[0] * unit, size[1] * unit), x = c.getContext('2d'), px = 1 / unit;
        x.scale(c.width / size[0], c.height / size[1]);
        x.translate(size[0] / 2, size[1] / 2);
        panel.tiles.forEach(function (tile, i) { const path = A.pathOf(tile); A.piece(x, path, A.paint(tile, { sets: sets }), 'front', px, tile.n || i + 1, tile.x, tile.y, tile.size || 1.1); A.joint(x, path, px * (tile.key === 'band' ? 0.6 : 1), panel.city); });
        return c;
    }
    // Squares on their corner, in two colours, as on the floor of a patio
    function checks(one, two, size) {
        const n = 4, c = sheet(size * n, size * n), x = c.getContext('2d'), half = size / 2;
        const lozenge = new Path2D('M0 ' + -half + 'L' + half + ' 0L0 ' + half + 'L' + -half + ' 0z');
        for (let i = 0; i <= n * 2; i++) for (let j = 0; j <= n * 2; j++) { if ((i + j) % 2) continue; const u = i % (n * 2), v = j % (n * 2); x.save(); x.translate(i * half, j * half); A.piece(x, lozenge, j % 2 ? two : one, 'front', 1, u * 17 + v * 5 + 3, 0, 0, half); A.joint(x, lozenge, 1, 'fes'); x.restore(); }
        return c;
    }
    // Squares of one colour, side by side: only the fire makes them a little different
    function squares(color, size) {
        const n = 6, c = sheet(size * n, size * n), x = c.getContext('2d'), side = c.width / n, tile = new Path2D('M0 0H' + side + 'V' + side + 'H0z');
        for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { x.save(); x.translate(i * side, j * side); A.piece(x, tile, color, 'front', 1, i * 17 + j * 5 + 3, side / 2, side / 2, side / 2); A.joint(x, tile, 1, 'fes'); x.restore(); }
        return c;
    }
    // Slabs of white marble, each one with its own veins
    function marble(size) {
        const n = 4, c = sheet(size * n, size * n), x = c.getContext('2d'), side = c.width / n, any = dice(23);
        for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
            x.save(); x.translate(i * side, j * side); x.beginPath(); x.rect(0, 0, side, side); x.clip();
            x.fillStyle = mix('#f3f0ea', ['#e6e1d8', '#fbf9f5', '#e9e6e1'][Math.floor(any() * 3)], any()); x.fillRect(0, 0, side, side);
            x.translate(side / 2, side / 2); x.rotate(any.between(0.3, 1.2) * (any() < 0.5 ? -1 : 1)); x.lineCap = 'round';
            for (let v = 0; v < 5; v++) { const y = any.between(-0.7, 0.7) * side, bend = any.between(-0.09, 0.09) * side; x.strokeStyle = v < 2 ? 'rgba(128,122,116,' + any.between(0.2, 0.42) + ')' : 'rgba(168,160,150,.2)'; x.lineWidth = Math.max(0.6, side * (v < 2 ? any.between(0.005, 0.012) : any.between(0.02, 0.06))); x.beginPath(); x.moveTo(-side, y); x.bezierCurveTo(-side * 0.3, y + bend, side * 0.1, y - bend * 1.4, side, y + bend * 0.8); x.stroke(); }
            x.restore(); x.strokeStyle = 'rgba(120,112,102,.6)'; x.lineWidth = 1.2; x.strokeRect(i * side, j * side, side, side);
        }
        return c;
    }
    // One piece of art to set in a floor: the design once, in a border. sides: 4, a carpet, 8, around a basin. A round design needs no border
    function art(o, sides, size) {
        const c = sheet(size, size), x = c.getContext('2d'), m = c.width / 2, tone = o.tone;
        const shape = function (r) { const p = new Path2D(); for (let i = 0; i < sides; i++) { const a = (i + 0.5) * TAU / sides, far = r / Math.cos(Math.PI / sides); p[i ? 'lineTo' : 'moveTo'](m + far * Math.cos(a), m + far * Math.sin(a)); } p.closePath(); return p; };
        if (o.panel.round) { x.translate(m, m); A.panelOn(x, o.panel, c.width * 0.985, { sets: o.sets }); return c; }
        x.save(); x.clip(shape(m)); x.fillStyle = x.createPattern(squares(tone.main, m * 0.075), 'repeat'); x.fillRect(0, 0, c.width, c.width); x.restore();
        [[0.86, tone.light], [0.835, tone.dark], [0.81, tone.light]].forEach(function (ring) { x.fillStyle = ring[1]; x.fill(shape(m * ring[0])); });
        x.save(); x.clip(shape(m * 0.785)); x.translate(m, m); A.panelOn(x, o.panel, m * 1.57, { sets: o.sets }); x.restore();
        x.strokeStyle = 'rgba(62,58,54,.8)'; x.lineWidth = Math.max(1, m * 0.004); [1, 0.86, 0.835, 0.81, 0.785].forEach(function (r) { x.stroke(shape(m * r)); });
        return c;
    }
    // Small bricks one beside the other
    function rows(one, two, w, h) {
        const n = 6, c = sheet(w * n, h * 4), x = c.getContext('2d'), brick = new Path2D('M0 0H' + w + 'V' + h + 'H0z');
        for (let j = 0; j < 4; j++) for (let i = -1; i <= n; i++) { x.save(); x.translate((i + (j % 2) / 2) * w, j * h); A.piece(x, brick, (((i + n) % n) * 7 + j * 3) % 5 ? one : two, 'front', 1, ((i + n) % n) * 13 + j * 7 + 2, w / 2, h / 2, w / 2); A.joint(x, brick, 1, 'fes'); x.restore(); }
        return c;
    }
    // k: points of the picture for one unit of the world; the surface was painted with the same k
    function cover(ctx, image, k, x, y, w, h, ox, oy) { ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); ctx.translate(x + (ox || 0), y + (oy || 0)); ctx.scale(1 / k, 1 / k); const p = ctx.createPattern(image, 'repeat'); ctx.fillStyle = p; ctx.fillRect(-(ox || 0) * k, -(oy || 0) * k, w * k, h * k); ctx.restore(); }
    // A floor that goes away from us: many thin strips, each one with its own depth.
    // piece: { image(size), y, half }, one square piece of art in this floor, its middle at y and as wide as twice half there
    function floor(ctx, image, k, x, top, bottom, W, far, zoom, piece) {
        const horizon = top - (bottom - top) * far, all = bottom - horizon, small = sheet(image.width / 2, image.height / 2);
        small.getContext('2d').drawImage(image, 0, 0, small.width, small.height);
        const near = ctx.createPattern(image, 'repeat'), away = ctx.createPattern(small, 'repeat');
        // One strip for each line of points: no seam between them
        const from = Math.round(top * k), to = Math.round(bottom * k), c = x * k;
        for (let line = from; line < to; line++) {
            const t = ((line + 0.5) / k - horizon) / all, wide = t * zoom, high = t * t * zoom * 0.62, thin = t < 0.6 ? 2 : 1, depth = all / t / zoom / 0.62 * k / thin;
            ctx.setTransform(1, 0, 0, 1, 0, 0);
            ctx.save();
            ctx.beginPath(); ctx.rect(0, line, W * k, 1);
            ctx.setTransform(wide * thin, 0, 0, high * thin, c, line + 0.5 + depth * high * thin);
            ctx.fillStyle = thin > 1 ? away : near; ctx.fill();
            ctx.restore();
        }
        if (piece) {
            // The same distance as the floor: a square on the ground stays a square
            const middle = (piece.y - horizon) / all, G = piece.half / middle, deep = 0.62 * G / all, t0 = 1 / (1 / middle + deep), t1 = 1 / Math.max(0.2, 1 / middle - deep), picture = piece.image(Math.min(1300, 2 * G * Math.min(t1, 1.1) * k)), size = picture.height;
            const row = function (t) { return clamp((1 / t0 - 1 / t) / (1 / t0 - 1 / t1), 0, 1) * size; };
            ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingQuality = 'high';
            for (let line = Math.round((horizon + t0 * all) * k); line < Math.min(to, Math.round((horizon + t1 * all) * k)); line++) { const t = ((line + 0.5) / k - horizon) / all, a = row(t - 0.5 / k / all), b = Math.max(a + 0.5, row(t + 0.5 / k / all)); ctx.drawImage(picture, 0, Math.min(a, size - 0.5), picture.width, Math.min(b, size) - Math.min(a, size - 0.5), c - G * t * k, line, 2 * G * t * k, 1); }
        }
        ctx.setTransform(k, 0, 0, k, 0, 0);
        ctx.fillStyle = fade(ctx, 0, top, 0, bottom, [[0, 'rgba(40,22,20,.34)'], [0.25, 'rgba(40,22,20,.1)'], [1, 'rgba(255,240,215,.06)']]); ctx.fillRect(0, top, W, bottom - top);
    }
    // Hand-made plaster: large soft marks
    function plaster(ctx, x, y, w, h, color, seed) {
        ctx.fillStyle = fade(ctx, 0, y, 0, y + h, [mix(color, '#fff4e0', 0.18), color, mix(color, '#5a2a1a', 0.14)]); ctx.fillRect(x, y, w, h);
        const any = dice(seed || 7);
        ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
        for (let i = 0; i < w / 14; i++) glow(ctx, x + any() * w, y + any() * h, any.between(24, 90), any() < 0.5 ? '#fff2dc' : '#6a3420', any() < 0.5 ? '16' : '10');
        ctx.restore();
    }
    // Carved plaster: small arches that cross, in low relief
    function carved(ctx, x, y, w, h, color, size) {
        ctx.fillStyle = fade(ctx, 0, y, 0, y + h, [mix(color, '#ffffff', 0.3), color]); ctx.fillRect(x, y, w, h);
        const n = Math.max(3, Math.round(h / (size || h / 3))), r = h / n;
        ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
        [[0.8, 0.9, 'rgba(96,62,36,.42)', 2.6], [0, 0, mix(color, '#ffffff', 0.55), 1.8]].forEach(function (layer) {
            ctx.strokeStyle = layer[2]; ctx.lineWidth = layer[3];
            for (let j = 0; j <= n + 1; j++) for (let i = -1; i <= w / r + 1; i++) { ctx.beginPath(); ctx.arc(x + (i + (j % 2) / 2) * r + layer[0], y + j * r + layer[1], r * 0.72, Math.PI, 0); ctx.stroke(); ctx.beginPath(); ctx.arc(x + (i + (j % 2) / 2) * r + layer[0], y + j * r - r * 0.32 + layer[1], r * 0.13, 0, TAU); ctx.stroke(); }
        });
        ctx.restore();
        ctx.fillStyle = 'rgba(80,45,25,.3)'; ctx.fillRect(x, y + h - 2, w, 2); ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.fillRect(x, y, w, 1.6);
    }
    // Carved cedar beam
    function cedar(ctx, x, y, w, h) {
        ctx.fillStyle = fade(ctx, 0, y, 0, y + h, ['#8a5230', '#6a3a20', '#4c2713']); ctx.fillRect(x, y, w, h);
        ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
        const step = h * 0.86; for (let i = 0; i < w / step + 1; i++) { const a = x + i * step; ctx.fillStyle = 'rgba(30,12,4,.45)'; ctx.fill(new Path2D(arch(a + step / 2, y + h * 0.86, step * 0.34, h * 0.66))); ctx.fillStyle = 'rgba(226,160,96,.4)'; ctx.fillRect(a + step * 0.1, y + h * 0.1, step * 0.8, 1.6); }
        ctx.restore();
    }
    // Round green tiles at the edge of a roof
    function roof(ctx, x, y, w, size) { for (let i = -1; i < w / size + 1; i++) { const a = x + i * size; ctx.fillStyle = fade(ctx, a, 0, a + size, 0, ['#1d4a32', '#4e906f', '#5fa584', '#27583c']); ctx.fill(new Path2D('M' + a + ' ' + (y - size * 1.5) + 'h' + size * 0.98 + 'V' + y + 'a' + size * 0.49 + ' ' + size * 0.42 + ' 0 0 1 ' + -size * 0.98 + ' 0z')); } ctx.fillStyle = 'rgba(30,14,10,.32)'; ctx.fillRect(x, y + size * 0.36, w, size * 0.5); }
    // The wall of zellige. The pattern starts and ends on a row of stars (o.wall was painted for this height), between the pieces of the bottom and those of the top
    const EDGE = A.FOOT + A.HEAD;
    function dado(ctx, o, x, y, w, h) {
        const s = o.s, low = y + h - A.FOOT * s, high = y + A.HEAD * s;
        cover(ctx, o.wall, o.k, x, high, w, low - high, o.W / 2 - x, 0);
        A.head(ctx, x, w, o.W / 2, high, s, o.tone, o.panel.city); A.foot(ctx, x, w, o.W / 2, y + h, s, o.tone, o.panel.city);
        ctx.fillStyle = 'rgba(30,16,16,.2)'; ctx.fillRect(x, y + h - 5 * s, w, 5 * s);
    }

    /* ---------- Things ---------- */
    function pot(ctx, x, y, s, color) { ctx.fillStyle = 'rgba(30,16,16,.3)'; ctx.beginPath(); ctx.ellipse(x, y, 40 * s, 9 * s, 0, 0, TAU); ctx.fill(); ctx.fillStyle = fade(ctx, x - 34 * s, 0, x + 34 * s, 0, [mix(color, '#10140f', 0.45), color, mix(color, '#ffffff', 0.4), color, mix(color, '#10140f', 0.5)]); ctx.fill(new Path2D('M' + (x - 24 * s) + ' ' + (y - 62 * s) + 'Q' + (x - 48 * s) + ' ' + (y - 30 * s) + ' ' + (x - 20 * s) + ' ' + y + 'H' + (x + 20 * s) + 'Q' + (x + 48 * s) + ' ' + (y - 30 * s) + ' ' + (x + 24 * s) + ' ' + (y - 62 * s) + 'z')); ctx.beginPath(); ctx.ellipse(x, y - 62 * s, 27 * s, 7 * s, 0, 0, TAU); ctx.fillStyle = mix(color, '#ffffff', 0.25); ctx.fill(); ctx.beginPath(); ctx.ellipse(x, y - 62 * s, 21 * s, 4.6 * s, 0, 0, TAU); ctx.fillStyle = '#3a2418'; ctx.fill(); }
    // An orange tree, with fruit
    function orange(ctx, x, y, s, seed) {
        const any = dice(seed), top = y - 220 * s;
        pot(ctx, x, y, s, '#2f6b4c');
        ctx.strokeStyle = '#6b4a30'; ctx.lineWidth = 7 * s; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x, y - 62 * s); ctx.quadraticCurveTo(x + 5 * s, y - 120 * s, x, y - 170 * s); ctx.stroke();
        for (let i = 0; i < 210; i++) { const a = any() * TAU, d = Math.sqrt(any()) * 68 * s, lx = x + Math.cos(a) * d, ly = top + Math.sin(a) * d * 0.94, light = clamp((top - ly) / (90 * s) + 0.45 + any.between(-0.2, 0.2), 0, 1); ctx.save(); ctx.translate(lx, ly); ctx.rotate(any() * TAU); ctx.fillStyle = mix('#1f4a2a', '#6fae5c', light); ctx.beginPath(); ctx.ellipse(0, 0, 11 * s, 4.6 * s, 0, 0, TAU); ctx.fill(); ctx.restore(); }
        for (let i = 0; i < 9; i++) { const a = any() * TAU, d = any.between(18, 60) * s, fx = x + Math.cos(a) * d, fy = top + Math.sin(a) * d * 0.9; ctx.fillStyle = '#d9771c'; ctx.beginPath(); ctx.arc(fx, fy, 7.4 * s, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(255,226,160,.8)'; ctx.beginPath(); ctx.arc(fx - 2.4 * s, fy - 2.6 * s, 2.3 * s, 0, TAU); ctx.fill(); }
    }
    // Large leaves that bend
    function palm(ctx, x, y, s, seed) {
        const any = dice(seed);
        pot(ctx, x, y, s, '#2b5c86');
        for (let i = 0; i < 11; i++) { const side = i % 2 ? 1 : -1, reach = any.between(34, 104) * s * side, up = any.between(110, 210) * s, bx = x + reach, by = y - 62 * s - up * 0.72, wide = any.between(9, 15) * s; ctx.fillStyle = mix('#23512e', '#7fb765', any()); ctx.beginPath(); ctx.moveTo(x, y - 60 * s); ctx.quadraticCurveTo(x + reach * 0.2 - wide, y - 62 * s - up * 1.1, bx, by); ctx.quadraticCurveTo(x + reach * 0.35 + wide, y - 62 * s - up * 0.78, x, y - 60 * s); ctx.fill(); ctx.strokeStyle = 'rgba(214,236,170,.45)'; ctx.lineWidth = 1.4 * s; ctx.beginPath(); ctx.moveTo(x, y - 62 * s); ctx.quadraticCurveTo(x + reach * 0.26, y - 62 * s - up * 0.96, bx, by); ctx.stroke(); }
    }
    // Pierced brass lantern. The light itself is drawn in live()
    function lantern(ctx, x, top, y, s, lights) {
        ctx.strokeStyle = '#4a3018'; ctx.lineWidth = 2 * s; ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x, y - 46 * s); ctx.stroke();
        const brass = fade(ctx, x - 24 * s, 0, x + 24 * s, 0, ['#5b3a12', '#c8912f', '#f3d58a', '#c18a2c', '#54340f']);
        ctx.fillStyle = brass; ctx.fill(new Path2D('M' + x + ' ' + (y - 50 * s) + 'q' + 5 * s + ' ' + 14 * s + ' ' + 17 * s + ' ' + 20 * s + 'l' + 9 * s + ' ' + 26 * s + 'l' + -9 * s + ' ' + 30 * s + 'l' + -17 * s + ' ' + 15 * s + 'l' + -17 * s + ' ' + -15 * s + 'l' + -9 * s + ' ' + -30 * s + 'l' + 9 * s + ' ' + -26 * s + 'q' + 12 * s + ' ' + -6 * s + ' ' + 17 * s + ' ' + -20 * s + 'z'));
        [-14, 0, 14].forEach(function (d, i) { ctx.fillStyle = ['#ffce6b', '#fff0b8', '#ffc257'][i]; for (let j = 0; j < 3; j++) { ctx.beginPath(); ctx.arc(x + d * s * (j === 1 ? 1 : 0.75), y + (-16 + j * 14) * s, (j === 1 ? 4.4 : 3) * s, 0, TAU); ctx.fill(); } });
        lights.push([x, y, 120 * s]);
    }
    // A door of cedar in an arch
    function door(ctx, x, y, w, h, tone, s) {
        const path = arch(x, y, w / 2, h);
        ctx.fillStyle = tone.main; ctx.fill(new Path2D(arch(x, y, w / 2 + 17 * s, h + 20 * s))); ctx.fillStyle = tone.light; ctx.fill(new Path2D(arch(x, y, w / 2 + 10 * s, h + 12 * s)));
        ctx.save(); ctx.clip(new Path2D(path)); ctx.fillStyle = fade(ctx, x - w / 2, 0, x + w / 2, 0, ['#4d2a14', '#7c4a28', '#5a3118', '#7c4a28', '#4d2a14']); ctx.fillRect(x - w / 2, y - h, w, h);
        const cell = w / 6; ctx.strokeStyle = 'rgba(32,14,6,.6)'; ctx.lineWidth = 2 * s; for (let j = 0; j < h / cell; j++) for (let i = 0; i < 6; i++) { const a = x - w / 2 + (i + 0.5) * cell, b = y - (j + 0.5) * cell; ctx.save(); ctx.translate(a, b); ctx.strokeRect(-cell * 0.3, -cell * 0.3, cell * 0.6, cell * 0.6); ctx.rotate(Math.PI / 4); ctx.strokeRect(-cell * 0.3, -cell * 0.3, cell * 0.6, cell * 0.6); ctx.restore(); }
        ctx.fillStyle = '#23100a'; ctx.fillRect(x - 1.6 * s, y - h, 3.2 * s, h); [-1, 1].forEach(function (d) { ctx.strokeStyle = '#d9a441'; ctx.lineWidth = 3 * s; ctx.beginPath(); ctx.arc(x + d * 14 * s, y - h * 0.4, 7 * s, 0, TAU); ctx.stroke(); }); ctx.restore();
        ctx.strokeStyle = 'rgba(40,18,10,.7)'; ctx.lineWidth = 2.4 * s; ctx.stroke(new Path2D(path));
    }
    // A window with coloured glass
    function pane(ctx, x, y, w, h, tone, s) {
        const path = arch(x, y, w / 2, h); ctx.fillStyle = '#fff3da'; ctx.fill(new Path2D(arch(x, y, w / 2 + 9 * s, h + 10 * s))); ctx.save(); ctx.clip(new Path2D(path)); ctx.fillStyle = fade(ctx, 0, y - h, 0, y, ['#8fc3e6', '#dceef5']); ctx.fillRect(x - w / 2, y - h, w, h);
        const n = 4, cell = w / n, glass = [tone.main, Z.COLORS.khabouri, tone.second, Z.COLORS.zefzoufi, Z.COLORS.byed]; for (let j = 0; j < 4; j++) for (let i = 0; i < n; i++) { ctx.globalAlpha = 0.86; ctx.fillStyle = glass[(i * 2 + j * 3) % glass.length]; ctx.fillRect(x - w / 2 + i * cell, y - h + j * cell, cell, cell); } ctx.globalAlpha = 1;
        ctx.strokeStyle = '#5a3218'; ctx.lineWidth = 3.4 * s; for (let i = 1; i < n; i++) { ctx.beginPath(); ctx.moveTo(x - w / 2 + i * cell, y - h); ctx.lineTo(x - w / 2 + i * cell, y); ctx.stroke(); } for (let j = 1; j * cell < h; j++) { ctx.beginPath(); ctx.moveTo(x - w / 2, y - h + j * cell); ctx.lineTo(x + w / 2, y - h + j * cell); ctx.stroke(); } ctx.restore(); ctx.strokeStyle = '#5a3218'; ctx.lineWidth = 5 * s; ctx.stroke(new Path2D(path));
    }
    // A basin with eight sides, seen from the front, with its zellige
    function basin(ctx, o, x, y, r, s, live) {
        const flat = 0.36, high = 40 * s, corner = function (i, far) { const a = (i + 0.5) * TAU / 8; return [x + Math.cos(a) * far, y + Math.sin(a) * far * flat]; }, ring = function (far, dy) { const p = new Path2D(); for (let i = 0; i < 8; i++) { const c = corner(i, far); p[i ? 'lineTo' : 'moveTo'](c[0], c[1] + (dy || 0)); } p.closePath(); return p; };
        ctx.fillStyle = 'rgba(30,16,16,.3)'; ctx.beginPath(); ctx.ellipse(x, y + high + 2 * s, r * 1.12, r * flat * 1.06, 0, 0, TAU); ctx.fill();
        // The three sides that we see
        for (let i = 0; i < 4; i++) { const a = corner(i, r), b = corner((i + 1) % 8, r); if (a[1] < y && b[1] < y) continue; const face = new Path2D('M' + a[0] + ' ' + a[1] + 'L' + b[0] + ' ' + b[1] + 'v' + high + 'L' + a[0] + ' ' + (a[1] + high) + 'z'); ctx.save(); ctx.clip(face); cover(ctx, o.small, o.k, Math.min(a[0], b[0]) - 4, y - high, Math.abs(a[0] - b[0]) + 8, r * flat + high * 2 + 8, 0, high); ctx.fillStyle = 'rgba(24,14,20,' + [0.16, 0, 0.16, 0.34][i] + ')'; ctx.fill(face); ctx.restore(); ctx.strokeStyle = 'rgba(62,58,54,.8)'; ctx.lineWidth = s; ctx.stroke(face); }
        ctx.fillStyle = '#efe7d6'; ctx.fill(ring(r * 1.05)); ctx.strokeStyle = '#b9a58a'; ctx.lineWidth = 1.6 * s; ctx.stroke(ring(r * 1.05));
        ctx.fillStyle = fade(ctx, 0, y - r * flat, 0, y + r * flat, ['#2f7f8c', '#6cc3c0']); ctx.fill(ring(r * 0.88));
        // The bowl of marble in the middle
        ctx.fillStyle = fade(ctx, x - 12 * s, 0, x + 12 * s, 0, ['#b8ab97', '#fbf7ee', '#c3b6a2']); ctx.fillRect(x - 9 * s, y - 42 * s, 18 * s, 48 * s);
        ctx.fillStyle = fade(ctx, x - r * 0.42, 0, x + r * 0.42, 0, ['#b8ab97', '#fbf7ee', '#c3b6a2']); ctx.fill(new Path2D('M' + (x - r * 0.42) + ' ' + (y - 52 * s) + 'Q' + (x - r * 0.3) + ' ' + (y - 26 * s) + ' ' + x + ' ' + (y - 26 * s) + 'Q' + (x + r * 0.3) + ' ' + (y - 26 * s) + ' ' + (x + r * 0.42) + ' ' + (y - 52 * s) + 'z')); ctx.beginPath(); ctx.ellipse(x, y - 52 * s, r * 0.42, 7 * s, 0, 0, TAU); ctx.fillStyle = '#8fd2d0'; ctx.fill(); ctx.strokeStyle = '#d9cfbd'; ctx.lineWidth = 2 * s; ctx.stroke();
        const any = dice(5); for (let i = 0; i < 16; i++) { const a = any() * TAU, d = any.between(0.5, 0.8) * r; ctx.save(); ctx.translate(x + Math.cos(a) * d, y + Math.sin(a) * d * flat); ctx.rotate(any() * 3); ctx.fillStyle = ['#c4425a', '#e58a9a', '#f2c3c8'][i % 3]; ctx.beginPath(); ctx.ellipse(0, 0, 5 * s, 2.6 * s, 0, 0, TAU); ctx.fill(); ctx.restore(); }
        live.push(function (c, time) {
            c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 2.4 * s; c.lineCap = 'round';
            for (let i = 0; i < 6; i++) { const d = (i - 2.5) / 2.5, lift = 34 * s + Math.sin(time * 5 + i) * 2 * s; c.setLineDash([9 * s, 5 * s]); c.lineDashOffset = -time * 70 * s; c.beginPath(); c.moveTo(x, y - 60 * s); c.quadraticCurveTo(x + d * r * 0.2, y - 60 * s - lift, x + d * r * 0.36, y - 52 * s); c.stroke(); } c.setLineDash([]);
            for (let i = 0; i < 3; i++) { const t = (time * 0.4 + i / 3) % 1; c.strokeStyle = 'rgba(255,255,255,' + 0.5 * (1 - t) + ')'; c.lineWidth = 1.6 * s; c.beginPath(); c.ellipse(x, y, r * (0.2 + t * 0.6), r * (0.2 + t * 0.6) * flat, 0, 0, TAU); c.stroke(); }
        });
    }
    function candle(ctx, x, y, s, lights) { ctx.fillStyle = fade(ctx, x - 5 * s, 0, x + 5 * s, 0, ['#e8d5b0', '#fffaf0', '#dcc69c']); ctx.fillRect(x - 5 * s, y - 22 * s, 10 * s, 22 * s); lights.push([x, y - 30 * s, 46 * s, true]); }

    /* ---------- The rooms ---------- */
    // Height of the zellige on the walls
    const WALL = { patio: 268, salon: 272, bath: 272 };
    const PAINT = {
        // The heart of the house: a door, two trees and the basin
        patio: function (ctx, o) {
            const W = o.W, s = o.s, x = W / 2, y = o.y0 + o.h * 0.75, roofY = Math.max(o.y0 + 22 * s, y - 440 * s);
            ctx.fillStyle = fade(ctx, 0, 0, 0, roofY, ['#5f9fd0', '#cfe6ee']); ctx.fillRect(0, 0, W, roofY + 10);
            plaster(ctx, 0, roofY, W, y - roofY, '#d79a78', 3);
            roof(ctx, 0, roofY, W, 20 * s); cedar(ctx, 0, roofY + 16 * s, W, 26 * s); carved(ctx, 0, roofY + 42 * s, W, 50 * s, '#ecdcc0');
            dado(ctx, o, 0, y - WALL.patio * s, W, WALL.patio * s);
            door(ctx, x, y, 150 * s, 276 * s, o.tone, s);
            for (let i = 1; i < 4; i++) [-1, 1].forEach(function (d) { const a = x + d * (i * 330 - 20) * s; if (a > -80 && a < W + 80) door(ctx, a, y, 104 * s, 200 * s, o.tone, s); });
            // Marble, and one piece of zellige around the basin
            const wet = Math.min(W * 0.3, 128 * s), water = y + (o.y1 - y) * 0.5; floor(ctx, marble(74 * s * o.k), o.k, x, y, o.H, W, 0.75, 1.5, { image: function (size) { return art(o, 8, size); }, y: water + 36 * s, half: Math.min(W * 0.47, wet * 1.75) });
            const side = Math.min(W * 0.4, 250 * s); orange(ctx, x - side, y + 34 * s, s * 0.92, 5); orange(ctx, x + side, y + 34 * s, s * 0.92, 9);
            if (W > 1000 * s) { palm(ctx, x - side - 230 * s, y + 56 * s, s, 3); palm(ctx, x + side + 230 * s, y + 56 * s, s, 8); }
            lantern(ctx, x - 128 * s, roofY + 92 * s, y - 262 * s, s * 0.62, o.lights); lantern(ctx, x + 128 * s, roofY + 92 * s, y - 262 * s, s * 0.62, o.lights);
            basin(ctx, o, x, water, wet, s * 0.92, o.live);
        },
        // The seqqaya: a fountain in the wall
        fountain: function (ctx, o) {
            const W = o.W, s = o.s, x = W / 2, y = o.y0 + o.h * 0.86, wide = Math.min(W * 0.84, 350 * s), high = Math.min(o.h * 0.72, 420 * s), foot = y - 58 * s, tone = o.tone;
            plaster(ctx, 0, 0, W, y, '#dcb492', 11);
            const plain = rows(tone.main, tone.main === tone.second ? tone.dark : mix(tone.main, tone.second, 0.0), 34 * s * o.k, 13 * s * o.k); cover(ctx, plain, o.k, 0, y - 104 * s, W, 104 * s, 0, 0); A.head(ctx, 0, W, x, y - 104 * s, s * 0.8, tone, o.panel.city); A.foot(ctx, 0, W, x, y, s * 0.8, tone, o.panel.city);
            // The frame, the arch and its pattern
            const left = x - wide / 2 - 30 * s, all = wide + 60 * s, top = foot - high - 30 * s;
            carved(ctx, left, top - 34 * s, all, high + 64 * s + 58 * s, '#eadabd', 17 * s);
            roof(ctx, left - 26 * s, top - 62 * s, all + 52 * s, 20 * s); cedar(ctx, left - 16 * s, top - 48 * s, all + 32 * s, 30 * s);
            ctx.fillStyle = tone.dark; ctx.fill(new Path2D(arch(x, foot, wide / 2 + 13 * s, high + 14 * s))); ctx.fillStyle = tone.light; ctx.fill(new Path2D(arch(x, foot, wide / 2 + 6 * s, high + 7 * s)));
            ctx.save(); ctx.clip(new Path2D(arch(x, foot, wide / 2, high)));
            ctx.fillStyle = tone.main; ctx.fillRect(x - wide / 2, foot - high, wide, high);
            if (o.panel.round) { cover(ctx, o.wall, o.k, x - wide / 2, foot - high, wide, high, wide / 2, high * 0.5); const size = Math.min(wide * 0.95, high * 0.9); ctx.drawImage(o.disc, x - size / 2, foot - high * 0.5 - size / 2, size, size); } else cover(ctx, o.wall, o.k, x - wide / 2, foot - high, wide, high, wide / 2, high - 18 * s);
            ctx.fillStyle = fade(ctx, 0, foot - high, 0, foot, [[0, 'rgba(26,14,24,.42)'], [0.3, 'rgba(26,14,24,.06)'], [1, 'rgba(26,14,24,0)']]); ctx.fillRect(x - wide / 2, foot - high, wide, high); ctx.restore();
            floor(ctx, o.plain, o.k, x, y, o.H, W, 0.8, 1.4);
            // Trough, spouts and water
            const trough = wide * 0.98, edge = foot - 8 * s;
            ctx.fillStyle = 'rgba(30,16,16,.3)'; ctx.beginPath(); ctx.ellipse(x, y + 4 * s, trough * 0.56, 10 * s, 0, 0, TAU); ctx.fill();
            A.foot(ctx, x - trough / 2, trough, x, y, (y - edge) / A.FOOT, tone, o.panel.city);
            ctx.fillStyle = '#efe7d6'; ctx.fillRect(x - trough / 2 - 8 * s, edge - 10 * s, trough + 16 * s, 13 * s); ctx.fillStyle = '#6cc3c0'; ctx.beginPath(); ctx.ellipse(x, edge - 9 * s, trough * 0.47, 5 * s, 0, 0, TAU); ctx.fill();
            const spouts = [-0.24, 0, 0.24].map(function (d) { return x + d * wide; }), tap = edge - 96 * s;
            spouts.forEach(function (a) { ctx.fillStyle = fade(ctx, a - 15 * s, 0, a + 15 * s, 0, ['#7a4f16', '#e2b04c', '#8a5c1c']); ctx.beginPath(); ctx.arc(a, tap, 14 * s, 0, TAU); ctx.fill(); ctx.fillStyle = '#5b3a12'; ctx.beginPath(); ctx.arc(a, tap + 3 * s, 5 * s, 0, TAU); ctx.fill(); });
            const side = Math.min(W * 0.46, wide / 2 + 120 * s); if (W > 560 * s) { palm(ctx, x - side, y + 22 * s, s * 0.95, 4); palm(ctx, x + side, y + 22 * s, s * 0.95, 13); lantern(ctx, x - side, 0, top + 70 * s, s * 0.8, o.lights); lantern(ctx, x + side, 0, top + 70 * s, s * 0.8, o.lights); }
            o.live.push(function (c, time) { spouts.forEach(function (a, i) { c.lineCap = 'round'; c.strokeStyle = 'rgba(205,240,248,.9)'; c.lineWidth = 6 * s; c.beginPath(); c.moveTo(a, tap + 4 * s); c.lineTo(a + Math.sin(time * 8 + i) * s, edge - 9 * s); c.stroke(); c.strokeStyle = '#ffffff'; c.lineWidth = 2 * s; c.setLineDash([10 * s, 12 * s]); c.lineDashOffset = -time * 150 * s; c.beginPath(); c.moveTo(a - s, tap + 4 * s); c.lineTo(a - s, edge - 9 * s); c.stroke(); c.setLineDash([]); const t = (time * 0.9 + i / 3) % 1; c.strokeStyle = 'rgba(255,255,255,' + 0.8 * (1 - t) + ')'; c.lineWidth = 1.5 * s; c.beginPath(); c.ellipse(a, edge - 9 * s, 6 * s + t * 32 * s, (1.4 + t * 3.4) * s, 0, 0, TAU); c.stroke(); }); });
        },
        // Where the guests drink tea
        salon: function (ctx, o) {
            const W = o.W, s = o.s, x = W / 2, y = o.y0 + o.h * 0.8, tone = o.tone, top = y - WALL.salon * s;
            plaster(ctx, 0, 0, W, y, '#ecdfc6', 21);
            cedar(ctx, 0, Math.max(0, top - 226 * s), W, 26 * s); carved(ctx, 0, top - 60 * s, W, 34 * s, '#f1e6cf');
            for (let i = -3; i <= 3; i++) { const a = x + i * 250 * s; if (a > -80 && a < W + 80) pane(ctx, a, top - 74 * s, 84 * s, 118 * s, tone, s * 0.9); }
            dado(ctx, o, 0, top, W, y - top);
            // Squares of one colour, and a carpet of zellige under the tray
            const ty = y + (o.y1 - y) * 0.42, r = Math.min(W * 0.26, 108 * s); floor(ctx, o.plain, o.k, x, y, o.H, W, 0.8, 1.4, { image: function (size) { return art(o, 4, size); }, y: ty + 46 * s, half: Math.min(W * 0.44, 215 * s) });
            // The long bench, with a cushion after another
            const seat = y - 40 * s; ctx.fillStyle = 'rgba(30,16,16,.26)'; ctx.fillRect(0, y + 14 * s, W, 12 * s);
            ctx.fillStyle = fade(ctx, 0, seat, 0, y + 18 * s, [mix(tone.main, '#ffffff', 0.18), tone.main, mix(tone.main, '#160f14', 0.4)]); ctx.fillRect(0, seat, W, 58 * s); ctx.fillStyle = '#d2a24a'; ctx.fillRect(0, seat + 17 * s, W, 3 * s); for (let i = 0; i < W / (13 * s); i++) { ctx.fillRect(i * 13 * s, y + 9 * s, 2 * s, 9 * s); }
            const fabric = [tone.second, tone.light, tone.third, tone.dark, Z.COLORS.khabouri], step = 92 * s, count = Math.ceil(W / step / 2);
            for (let i = -count; i <= count; i++) { const a = x + i * step, color = fabric[(i + count) % fabric.length], pad = new Path2D('M' + (a - 41 * s) + ' ' + (seat + 5 * s) + 'q' + -7 * s + ' ' + -36 * s + ' ' + 2 * s + ' ' + -66 * s + 'q' + 39 * s + ' ' + -9 * s + ' ' + 78 * s + ' 0q' + 9 * s + ' ' + 30 * s + ' ' + 2 * s + ' ' + 66 * s + 'q' + -41 * s + ' ' + 9 * s + ' ' + -82 * s + ' 0z'); ctx.fillStyle = fade(ctx, a - 40 * s, seat - 70 * s, a + 40 * s, seat, [mix(color, '#ffffff', 0.28), color, mix(color, '#140d12', 0.34)]); ctx.fill(pad); ctx.save(); ctx.clip(pad); ctx.strokeStyle = 'rgba(240,205,130,.75)'; ctx.lineWidth = 1.8 * s; ctx.translate(a, seat - 30 * s); [0, Math.PI / 4].forEach(function (turn) { ctx.save(); ctx.rotate(turn); ctx.strokeRect(-15 * s, -15 * s, 30 * s, 30 * s); ctx.restore(); }); ctx.beginPath(); ctx.arc(0, 0, 6 * s, 0, TAU); ctx.stroke(); ctx.restore(); }
            // Tray of brass, teapot, glasses
            ctx.fillStyle = 'rgba(30,16,16,.34)'; ctx.beginPath(); ctx.ellipse(x, ty + 52 * s, r * 0.94, 17 * s, 0, 0, TAU); ctx.fill();
            ctx.fillStyle = '#5a3218'; [-0.6, 0, 0.6].forEach(function (d) { ctx.fillRect(x + d * r - 4 * s, ty, 8 * s, (52 + (d ? 0 : 8)) * s); });
            ctx.fillStyle = '#7d5315'; ctx.beginPath(); ctx.ellipse(x, ty + 5 * s, r, r * 0.27, 0, 0, TAU); ctx.fill(); ctx.fillStyle = fade(ctx, x - r, 0, x + r, 0, ['#a87322', '#f2d182', '#c9952f', '#f6dc98', '#9c691c']); ctx.beginPath(); ctx.ellipse(x, ty, r, r * 0.26, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(110,70,16,.6)'; ctx.lineWidth = 1.4 * s; [0.84, 0.62].forEach(function (f) { ctx.beginPath(); ctx.ellipse(x, ty, r * f, r * 0.26 * f, 0, 0, TAU); ctx.stroke(); });
            const silver = fade(ctx, x - 26 * s, 0, x + 26 * s, 0, ['#767c86', '#f4f6f8', '#a5adb8', '#eef1f4', '#6d7480']); ctx.fillStyle = silver; ctx.fill(new Path2D('M' + (x - 25 * s) + ' ' + (ty - 4 * s) + 'q' + -9 * s + ' ' + -36 * s + ' ' + 13 * s + ' ' + -44 * s + 'l' + 12 * s + ' ' + -17 * s + 'l' + 12 * s + ' ' + 17 * s + 'q' + 22 * s + ' ' + 8 * s + ' ' + 13 * s + ' ' + 44 * s + 'z')); ctx.strokeStyle = silver; ctx.lineWidth = 6 * s; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x + 24 * s, ty - 20 * s); ctx.quadraticCurveTo(x + 44 * s, ty - 26 * s, x + 47 * s, ty - 48 * s); ctx.stroke(); ctx.lineWidth = 4 * s; ctx.beginPath(); ctx.arc(x - 31 * s, ty - 26 * s, 14 * s, 1.2, 5.2); ctx.stroke();
            [-0.72, -0.48, 0.56, 0.78].forEach(function (d, i) { const gx = x + d * r, gy = ty + (i % 2 ? 9 : 1) * s; ctx.fillStyle = 'rgba(205,130,40,.92)'; ctx.fill(new Path2D('M' + (gx - 7 * s) + ' ' + (gy - 21 * s) + 'h' + 14 * s + 'l' + -2 * s + ' ' + 21 * s + 'h' + -10 * s + 'z')); ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fillRect(gx - 5 * s, gy - 20 * s, 2.4 * s, 17 * s); ctx.strokeStyle = '#e9c66f'; ctx.lineWidth = 1.6 * s; ctx.beginPath(); ctx.moveTo(gx - 7 * s, gy - 21 * s); ctx.lineTo(gx + 7 * s, gy - 21 * s); ctx.stroke(); });
            const side = Math.min(W * 0.32, 240 * s); lantern(ctx, x - side, 0, top - 66 * s, s, o.lights); lantern(ctx, x + side, 0, top - 66 * s, s, o.lights);
            o.live.push(function (c, time) { for (let i = 0; i < 3; i++) { const t = (time * 0.35 + i / 3) % 1; c.strokeStyle = 'rgba(255,255,255,' + 0.4 * (1 - t) + ')'; c.lineWidth = 3 * s; c.beginPath(); c.moveTo(x + 48 * s, ty - 52 * s - t * 40 * s); c.quadraticCurveTo(x + (54 + Math.sin(time * 2 + i) * 6) * s, ty - (66 + t * 40) * s, x + 48 * s, ty - (82 + t * 40) * s); c.stroke(); } });
        },
        // The pattern at the bottom of the water
        pool: function (ctx, o) {
            const W = o.W, s = o.s, x = W / 2, y = o.y0 + o.h * 0.46, tone = o.tone, roofY = Math.max(o.y0 + 6 * s, y - 210 * s);
            ctx.fillStyle = fade(ctx, 0, 0, 0, roofY, ['#4f94cc', '#c9e4f0']); ctx.fillRect(0, 0, W, roofY + 6);
            plaster(ctx, 0, roofY, W, y - roofY, '#cd8663', 31); roof(ctx, 0, roofY, W, 14 * s);
            for (let i = -4; i <= 4; i++) { const a = x + i * 156 * s; if (a < -90 || a > W + 90) continue; ctx.fillStyle = '#e9d8b9'; ctx.fill(new Path2D(arch(a, y, 55 * s, 158 * s))); ctx.fillStyle = fade(ctx, 0, y - 150 * s, 0, y, ['#3a1d16', '#7b4630']); ctx.fill(new Path2D(arch(a, y, 46 * s, 148 * s))); ctx.save(); ctx.clip(new Path2D(arch(a, y, 46 * s, 148 * s))); glow(ctx, a, y - 60 * s, 90 * s, '#ffc873', '70'); ctx.restore(); lantern(ctx, a, y - 150 * s, y - 92 * s, s * 0.36, o.lights); }
            floor(ctx, squares(Z.COLORS.tin, 26 * o.k * s), o.k, x, y, o.H, W, 0.42, 2);
            // The pool goes away from us
            const a = y + (o.y1 - y) * 0.13, b = o.y1 - (o.y1 - y) * 0.05, near = Math.min(W * 0.47, 420 * s), far = near * 0.5, way = function (grow) { return new Path2D('M' + (x - far - grow) + ' ' + (a - grow * 0.4) + 'H' + (x + far + grow) + 'L' + (x + near + grow * 1.6) + ' ' + (b + grow * 0.9) + 'H' + (x - near - grow * 1.6) + 'z'); };
            ctx.fillStyle = tone.dark; ctx.fill(way(15 * s)); ctx.fillStyle = '#efe7d6'; ctx.fill(way(11 * s)); const water = way(0);
            ctx.save(); ctx.clip(water);
            if (o.panel.round) { floor(ctx, o.plain, o.k, x, a, b, W, 0.98, 1.1); ctx.save(); ctx.translate(x, a + (b - a) * 0.5); ctx.scale(1, 0.56); const r = Math.min(near * 0.8, (b - a) * 0.84); ctx.drawImage(o.disc, -r, -r, r * 2, r * 2); ctx.restore(); } else floor(ctx, o.wall, o.k, x, a, b, W, 0.98, 1.6);
            ctx.fillStyle = fade(ctx, 0, a, 0, b, [[0, 'rgba(130,212,222,.42)'], [0.4, 'rgba(60,175,190,.18)'], [1, 'rgba(30,140,165,.1)']]); ctx.fillRect(0, a, W, b - a); ctx.fillStyle = 'rgba(10,50,60,.3)'; ctx.fillRect(0, a, W, 5 * s); ctx.restore();
            const side = Math.min(W * 0.44, near * 0.86); palm(ctx, x - side, y + 34 * s, s * 0.74, 6); palm(ctx, x + side, y + 34 * s, s * 0.74, 17); if (W > 900 * s) { orange(ctx, x - side - 190 * s, y + 50 * s, s * 0.7, 3); orange(ctx, x + side + 190 * s, y + 50 * s, s * 0.7, 11); }
            const any = dice(12), petals = []; for (let i = 0; i < 11; i++) petals.push([any.between(-0.8, 0.8), any.between(0.12, 0.92), any() * 3, i % 3]);
            o.live.push(function (c, time) {
                c.save(); c.clip(water); c.lineCap = 'round';
                // Light that moves on the water
                for (let j = 0; j < 9; j++) { const t = (j + 0.5) / 9, yy = a + (b - a) * t * t * 0.98 + 4 * s, wide = far + (near - far) * t * t, step = (16 + 34 * t) * s; c.strokeStyle = 'rgba(255,255,255,' + (0.16 + 0.12 * Math.sin(time * 1.3 + j)) + ')'; c.lineWidth = (1 + 2 * t) * s; c.beginPath(); for (let q = -wide; q <= wide; q += step) { const dy = Math.sin(q / step * 1.1 + time * 1.7 + j * 2) * 3.4 * t * s; if (q === -wide) c.moveTo(x + q, yy + dy); else c.quadraticCurveTo(x + q - step / 2, yy + dy + Math.cos(time * 2 + q) * 4 * t * s, x + q, yy + dy); } c.stroke(); }
                petals.forEach(function (p, i) { const t = p[1], wide = far + (near - far) * t, px = x + p[0] * wide + Math.sin(time * 0.5 + i) * 7 * s, py = a + (b - a) * t + Math.sin(time * 1.1 + i * 2) * 1.6 * s; c.save(); c.translate(px, py); c.rotate(p[2] + Math.sin(time * 0.4 + i) * 0.3); c.fillStyle = ['#c4425a', '#ea93a2', '#f6cdd2'][p[3]]; c.beginPath(); c.ellipse(0, 0, (4 + 5 * t) * s, (2 + 2.6 * t) * s, 0, 0, TAU); c.fill(); c.restore(); });
                c.restore();
            });
        },
        // Warm stone, steam, and stars of light in the ceiling
        bath: function (ctx, o) {
            const W = o.W, s = o.s, x = W / 2, y = o.y0 + o.h * 0.74, tone = o.tone, top = y - WALL.bath * s, skin = '#b98a74';
            plaster(ctx, 0, 0, W, y, skin, 41); ctx.fillStyle = fade(ctx, 0, 0, 0, y, [[0, 'rgba(48,22,20,.62)'], [0.45, 'rgba(48,22,20,.18)'], [1, 'rgba(48,22,20,.06)']]); ctx.fillRect(0, 0, W, y);
            dado(ctx, o, 0, top, W, y - top);
            // Large arches of tadelakt in front of the wall
            const span = Math.min(W * 0.92, 520 * s), front = document.createElement('canvas'); front.width = Math.round(W * o.k); front.height = Math.round(y * o.k); const f = front.getContext('2d'); f.scale(o.k, o.k); plaster(f, 0, 0, W, y, mix(skin, '#ffe6cc', 0.16), 43); f.globalCompositeOperation = 'destination-out'; const holes = []; for (let i = -3; i <= 3; i++) { const a = x + i * (span + 56 * s); if (a > -span && a < W + span) { holes.push(a); f.fill(new Path2D(arch(a, y, span / 2, Math.min(y - o.y0 - 20 * s, 400 * s)))); } } ctx.save(); ctx.shadowColor = 'rgba(30,12,10,.65)'; ctx.shadowBlur = 26 * s * o.k; ctx.drawImage(front, 0, 0, W, y); ctx.restore();
            holes.forEach(function (a) { ctx.strokeStyle = 'rgba(255,226,196,.5)'; ctx.lineWidth = 3 * s; ctx.stroke(new Path2D(arch(a, y, span / 2, Math.min(y - o.y0 - 20 * s, 400 * s)))); });
            // Marble; only a round design, that does not fit on the wall, is set in it
            floor(ctx, marble(74 * s * o.k), o.k, x, y, o.H, W, 0.75, 1.35, o.panel.round ? { image: function (size) { return art(o, 8, size); }, y: y + (o.y1 - y) * 0.56, half: Math.min(W * 0.4, 230 * s) } : null);
            // A basin of marble with its two taps
            const bw = Math.min(W * 0.4, 190 * s), by = y + 6 * s; ctx.fillStyle = 'rgba(30,14,14,.36)'; ctx.beginPath(); ctx.ellipse(x, by + 4 * s, bw * 0.62, 11 * s, 0, 0, TAU); ctx.fill();
            ctx.fillStyle = fade(ctx, x - bw / 2, 0, x + bw / 2, 0, ['#a99a86', '#f8f3e8', '#e4dac8', '#a3947f']); ctx.fill(new Path2D('M' + (x - bw / 2) + ' ' + (by - 76 * s) + 'H' + (x + bw / 2) + 'Q' + (x + bw * 0.44) + ' ' + (by - 20 * s) + ' ' + (x + bw * 0.24) + ' ' + (by - 16 * s) + 'L' + (x + bw * 0.28) + ' ' + by + 'H' + (x - bw * 0.28) + 'L' + (x - bw * 0.24) + ' ' + (by - 16 * s) + 'Q' + (x - bw * 0.44) + ' ' + (by - 20 * s) + ' ' + (x - bw / 2) + ' ' + (by - 76 * s) + 'z')); ctx.fillStyle = '#8fd2d0'; ctx.beginPath(); ctx.ellipse(x, by - 76 * s, bw / 2, 9 * s, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = '#efe6d5'; ctx.lineWidth = 4 * s; ctx.stroke();
            const taps = [x - 26 * s, x + 26 * s], tap = by - 134 * s; taps.forEach(function (a) { ctx.fillStyle = fade(ctx, a - 12 * s, 0, a + 12 * s, 0, ['#7a4f16', '#ecbf5c', '#8a5c1c']); ctx.fillRect(a - 4 * s, tap, 8 * s, 18 * s); ctx.fillRect(a - 12 * s, tap - 6 * s, 24 * s, 7 * s); });
            // Bucket, soap, candles
            const side = Math.min(W * 0.34, 210 * s); ctx.fillStyle = fade(ctx, x - side - 24 * s, 0, x - side + 24 * s, 0, ['#7a4f16', '#ecbf5c', '#8a5c1c']); ctx.fill(new Path2D('M' + (x - side - 25 * s) + ' ' + (by - 38 * s) + 'h' + 50 * s + 'l' + -7 * s + ' ' + 42 * s + 'h' + -36 * s + 'z')); ctx.strokeStyle = '#a87322'; ctx.lineWidth = 3 * s; ctx.beginPath(); ctx.arc(x - side, by - 38 * s, 23 * s, Math.PI, 0); ctx.stroke();
            [0, 20, 38].forEach(function (d, i) { candle(ctx, x + side - 16 * s + d * s, by + (i % 2 ? 9 : 2) * s, s * (1 - i * 0.14), o.lights); });
            // The light stops above the zellige: nothing shines on the pieces
            const stars = []; for (let i = 0; i < 7; i++) stars.push([x + (i - 3) * 50 * s, y - Math.min(y - o.y0 - 20 * s, 400 * s) + (34 + Math.abs(i - 3) * Math.abs(i - 3) * 9) * s]);
            o.live.push(function (c, time) {
                stars.forEach(function (p, i) { const on = 0.55 + 0.2 * Math.sin(time * 0.7 + i); c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = fade(c, 0, p[1], 0, top, ['rgba(255,232,190,' + 0.3 * on + ')', 'rgba(255,232,190,0)']); c.beginPath(); c.moveTo(p[0] - 5 * s, p[1]); c.lineTo(p[0] + 5 * s, p[1]); c.lineTo(p[0] + 44 * s + (i - 3) * 14 * s, y); c.lineTo(p[0] - 24 * s + (i - 3) * 14 * s, y); c.fill(); c.restore(); c.save(); c.translate(p[0], p[1]); c.fillStyle = '#fff4d0'; [0, Math.PI / 4].forEach(function (turn) { c.save(); c.rotate(turn); c.fillRect(-6 * s, -6 * s, 12 * s, 12 * s); c.restore(); }); c.restore(); });
                taps.forEach(function (a) { c.strokeStyle = 'rgba(215,244,250,.9)'; c.lineWidth = 4 * s; c.lineCap = 'round'; c.beginPath(); c.moveTo(a, tap + 18 * s); c.lineTo(a, by - 76 * s); c.stroke(); });
                for (let i = 0; i < 7; i++) { const t = (time * 0.09 + i / 7) % 1; glow(c, x + Math.sin(i * 2.4 + time * 0.2) * W * 0.34, by - t * 330 * s, (60 + t * 90) * s, '#ffffff', ['1c', '18', '14'][i % 3]); }
            });
        }
    };

    function make(room, W, H, box, panel, sets, k) {
        const canvas = sheet(W * k, H * k), ctx = canvas.getContext('2d'), h = H - box[0] - box[1], o = { W: W, H: H, y0: box[0], y1: H - box[1], h: h, s: clamp(Math.min(h / 600, W / 380), 0.4, 1.35), k: k, panel: panel, sets: sets, tone: tonesOf(panel, sets), lights: [], live: [] };
        // The whole pattern is about 215 wide on the wall; a little more or less, so that the wall starts and ends on a row of stars
        const about = 215 * o.s / (panel.half * 2), row = panel.line || (panel.repeat ? panel.repeat[1] : panel.half * 2) / 2, inner = WALL[room] ? (WALL[room] - EDGE) * o.s : 0, unit = (inner ? inner / Math.max(2, Math.round(inner / row / about)) / row : about) * k;
        o.plain = squares(o.tone.calm, 44 * o.s * k); o.small = squares(o.tone.main, 13 * o.s * k);
        if (panel.round) { const size = Math.min(1100, 420 * o.s * k); o.disc = sheet(size, size); const d = o.disc.getContext('2d'); d.translate(size / 2, size / 2); A.panelOn(d, panel, size * 0.995, { sets: sets }); }
        // A round pattern does not cover a wall: small squares take its place
        o.wall = panel.round ? checks(o.tone.second, o.tone.light, (inner ? inner / 5 : 30 * o.s) * k) : swatch(panel, sets, unit);
        ctx.scale(k, k);
        PAINT[room](ctx, o);
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        return {
            canvas: canvas, room: room,
            live: function (c, time) {
                o.live.forEach(function (one) { one(c, time); });
                c.save(); c.globalCompositeOperation = 'lighter';
                o.lights.forEach(function (l, i) { const beat = 0.85 + 0.15 * Math.sin(time * (l[3] ? 7 : 2.2) + i * 1.7); glow(c, l[0], l[1], l[2] * beat, '#ffb54a', l[3] ? '88' : '60'); });
                c.restore();
                o.lights.forEach(function (l, i) { if (!l[3]) return; const lean = Math.sin(time * 6 + i) * 1.2 * o.s; c.fillStyle = '#ffd56b'; c.beginPath(); c.moveTo(l[0] + lean, l[1] - 9 * o.s); c.quadraticCurveTo(l[0] + 5 * o.s, l[1] + 4 * o.s, l[0], l[1] + 8 * o.s); c.quadraticCurveTo(l[0] - 5 * o.s, l[1] + 4 * o.s, l[0] + lean, l[1] - 9 * o.s); c.fill(); });
            }
        };
    }

    window.ZelligeRiad = {
        ROOMS: ROOMS, make: make, swatch: swatch, tonesOf: tonesOf,
        // One more place, see js/zellige-game-gates.js
        add: function (name, action) { ROOMS.push(name); PAINT[name] = action; },
        kit: { fade: fade, glow: glow, cover: cover, floor: floor, rows: rows, squares: squares, checks: checks, plaster: plaster, roof: roof, lantern: lantern, palm: palm }
    };
}());
