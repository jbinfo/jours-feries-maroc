/* Amazigh designs of the custom calendar: rugs, jewellery, letters, pottery, landscapes.
   The rug itself and the drawing tools are in js/calendar-designs.js. Every length is in millimetres.
   Shapes of the Tifinagh letters: Noto Sans Tifinagh, SIL Open Font License (css/fonts/OFL.txt) */
(function () {
    'use strict';

    const kit = window.CalendarDesigns.tools, designs = window.CalendarDesigns.list, trade = window.CalendarDesigns.trade;
    const mix = kit.mix, rect = kit.rect, fill = kit.fill, framed = kit.framed, readable = kit.readable, white = '#ffffff';

    /* ---------- Wool ---------- */
    // Short threads all over the page
    function pile(ctx, W, H, colors, seed, long) {
        const noise = kit.random(seed), count = Math.round(W * H / 9 / colors.length);
        colors.forEach(function (color) {
            ctx.beginPath();
            for (let i = 0; i < count; i++) {
                const x = noise() * W, y = noise() * H, lean = (noise() - 0.5) * 1.6;
                ctx.moveTo(x, y);
                ctx.lineTo(x + lean, y + (long || 2.4) * (0.6 + noise() * 0.8));
            }
            ctx.lineWidth = 0.28;
            ctx.strokeStyle = color;
            ctx.stroke();
        });
    }
    // A thick line of knotted wool: never perfectly straight, with threads on its edges
    function yarn(ctx, points, color, width, noise, close) {
        const list = close ? points.concat([points[0]]) : points, line = [], ticks = [[], []];
        for (let i = 0; i < list.length - 1; i++) {
            const a = list[i], b = list[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], length = Math.hypot(dx, dy), steps = Math.max(1, Math.round(length / 1.6));
            for (let n = 0; n < steps; n++) {
                const t = n / steps, soft = n ? (noise() - 0.5) * width * 0.24 : 0, x = a[0] + dx * t - dy / length * soft, y = a[1] + dy * t + dx / length * soft;
                line.push([x, y]);
                for (let k = 0; k < 2; k++) {
                    const px = x + dx / steps * noise() + (noise() - 0.5) * width * 0.8, py = y + dy / steps * noise() + (noise() - 0.5) * width * 0.8;
                    ticks[k].push([px, py, (noise() - 0.5) * 0.7, 0.7 + noise() * width * 0.55]);
                }
            }
        }
        line.push(list[list.length - 1]);
        kit.path(ctx, line, Boolean(close));
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        ctx.lineWidth = width;
        ctx.strokeStyle = color;
        ctx.stroke();
        ctx.lineCap = 'butt';
        ticks.forEach(function (group, k) {
            ctx.beginPath();
            group.forEach(function (t) { ctx.moveTo(t[0], t[1] - t[3] / 2); ctx.lineTo(t[0] + t[2], t[1] + t[3] / 2); });
            ctx.lineWidth = 0.24;
            ctx.strokeStyle = mix(color, k ? '#000000' : '#ffffff', k ? 0.24 : 0.26);
            ctx.stroke();
        });
    }
    function lozenge(x, y, w, h) {
        return [[x, y - h / 2], [x + w / 2, y], [x, y + h / 2], [x - w / 2, y]];
    }
    function zigzag(x, y, length, step, height, down) {
        const count = Math.max(2, Math.round(length / step) * 2), points = [];
        for (let i = 0; i <= count; i++) { const along = i * length / count, side = i % 2 ? height : 0; points.push(down ? [x + side, y + along] : [x + along, y + side]); }
        return points;
    }
    function fringes(ctx, W, H, size, colors, seed) {
        const noise = kit.random(seed);
        [0, 1].forEach(function (bottom) {
            for (let x = 1; x < W; x += 1.35) {
                const edge = bottom ? H - size : size, end = bottom ? H - 0.3 - noise() * 0.8 : 0.3 + noise() * 0.8;
                ctx.beginPath();
                ctx.moveTo(x, edge);
                ctx.quadraticCurveTo(x + (noise() - 0.5) * 2, (edge + end) / 2, x + (noise() - 0.5) * 1.6, end);
                ctx.lineWidth = 0.55;
                ctx.strokeStyle = colors[Math.floor(noise() * colors.length)];
                ctx.stroke();
            }
        });
    }
    // The paper to write on, sewn on the wool
    function sheet(ctx, x, y, w, h, paper, line) {
        kit.card(ctx, x - 0.9, y - 0.9, w + 1.8, h + 1.8, 2.2, 'rgba(60,35,15,.20)');
        kit.card(ctx, x, y, w, h, 1.8, paper);
        kit.roundRect(ctx, x + 1.5, y + 1.5, w - 3, h - 3, 1);
        ctx.lineWidth = 0.35;
        ctx.strokeStyle = line;
        ctx.setLineDash([1.6, 1.1]);
        ctx.stroke();
        ctx.setLineDash([]);
    }
    function add(options) {
        designs.push({
            id: options.id, group: 'amazigh', color: options.color, picture: false, draw: options.draw,
            colors: function (main) {
                return { main: main, second: options.second, paper: options.paper, panel: '#ffffff', ink: options.ink, headInk: readable(main), headSoft: options.soft || options.second, line: options.line };
            },
            layout: function (W, H, wide) {
                const edge = options.edge(wide);
                return framed(W, H, edge[0] + 4.5, edge[1] + 4, wide ? 23 : 31, wide ? 14 : 17);
            },
            edge: options.edge
        });
    }

    /* ---------- Beni Ourain: ivory wool and dark lozenges ---------- */
    add({
        id: 'beniourain', color: '#4a3528', second: '#8a5a34', paper: '#fffdf8', ink: '#33271f', line: '#d9c8ad',
        edge: function (wide) { return wide ? [17, 17] : [16, 21]; },
        draw: function (ctx, W, H, c, wide) {
            const noise = kit.random(17), edge = this.edge(wide), fringe = 4;
            rect(ctx, 0, 0, W, H, '#fbf6ea');
            fringes(ctx, W, H, fringe + 0.4, ['#e9dcc0', '#d9c8a4', '#f3ead6'], 3);
            rect(ctx, 0, fringe, W, H - fringe * 2, '#f3ebd9');
            kit.clipped(ctx, function () { ctx.beginPath(); ctx.rect(0, fringe, W, H - fringe * 2); }, function () {
                pile(ctx, W, H, ['#fffaf0', '#e4d7bd', '#efe5cf', '#dccdb0'], 29, 2.8);
                const across = Math.round(W / 26), down = Math.round((H - fringe * 2) / 27), w = W / across, h = (H - fringe * 2) / down;
                for (let j = 0; j <= down; j++) {
                    for (let i = 0; i <= across; i++) {
                        [[0, 0], [0.5, 0.5]].forEach(function (shift, odd) {
                            const x = (i + shift[0]) * w, y = fringe + (j + shift[1]) * h;
                            if (x > edge[0] + w && x < W - edge[0] - w && y > edge[1] + h && y < H - edge[1] - h) return;
                            yarn(ctx, lozenge(x, y, w, h), c.main, 1.35, noise, true);
                            if (odd) yarn(ctx, lozenge(x, y, w * 0.36, h * 0.36), c.main, 1, noise, true);
                            else {
                                yarn(ctx, [[x - w * 0.1, y - h * 0.1], [x + w * 0.1, y + h * 0.1]], c.main, 1, noise);
                                yarn(ctx, [[x + w * 0.1, y - h * 0.1], [x - w * 0.1, y + h * 0.1]], c.main, 1, noise);
                            }
                        });
                    }
                }
            });
            sheet(ctx, edge[0], edge[1], W - edge[0] * 2, H - edge[1] * 2, c.paper, mix(c.main, '#ffffff', 0.5));
        }
    });

    /* ---------- Azilal: the same wool, free colours ---------- */
    add({
        id: 'azilal', color: '#c2337a', second: '#0f7f86', paper: '#fffdf9', ink: '#33232b', line: '#eccfa8',
        edge: function (wide) { return wide ? [18, 19] : [17, 25]; },
        draw: function (ctx, W, H, c, wide) {
            const noise = kit.random(61), edge = this.edge(wide), fringe = 4, inner = H - fringe * 2;
            const colors = [c.main, '#f08a1d', '#0f8f96', '#f3bf2a', '#5b4bb0', '#2f9a57', '#d9402f'];
            rect(ctx, 0, 0, W, H, '#fbf6ea');
            fringes(ctx, W, H, fringe + 0.4, ['#e9dcc0', '#f3ead6', '#d9c8a4', mix(c.main, '#ffffff', 0.45), '#f3bf2a'], 5);
            rect(ctx, 0, fringe, W, inner, '#f6efdf');
            kit.clipped(ctx, function () { ctx.beginPath(); ctx.rect(0, fringe, W, inner); }, function () {
                pile(ctx, W, H, ['#fffaf0', '#e8dcc3', '#efe5cf'], 31, 2.8);
                // Top and bottom: big lozenges, each one in its own colours
                const band = edge[1] - fringe, count = Math.round(W / (band * 1.12)), step = W / count;
                [fringe + band / 2, H - fringe - band / 2].forEach(function (y, side) {
                    for (let i = 0; i < count; i++) {
                        const x = (i + 0.5) * step, n = i * 3 + side * 4, first = colors[n % 7], second = colors[(n + 2) % 7], third = colors[(n + 5) % 7];
                        yarn(ctx, lozenge(x, y, step * 0.94, band * 0.92), first, 1.7, noise, true);
                        fill(ctx, lozenge(x, y, step * 0.6, band * 0.58), second);
                        yarn(ctx, lozenge(x, y, step * 0.6, band * 0.58), second, 1.2, noise, true);
                        yarn(ctx, lozenge(x, y, step * 0.24, band * 0.24), i % 2 ? '#fff6df' : third, 1.5, noise, true);
                        [[-0.5, -0.33], [-0.5, 0.33]].forEach(function (p, k) {
                            const px = x + p[0] * step, py = y + p[1] * band;
                            yarn(ctx, [[px - 1.7, py - 1.7], [px + 1.7, py + 1.7]], colors[(n + 1 + k) % 7], 1.1, noise);
                            yarn(ctx, [[px + 1.7, py - 1.7], [px - 1.7, py + 1.7]], colors[(n + 1 + k) % 7], 1.1, noise);
                        });
                    }
                });
                // Sides: lightning, combs and dots
                const start = edge[1] + 1, length = H - start * 2, parts = Math.round(length / 34), size = length / parts;
                for (let i = 0; i < parts; i++) {
                    [0, 1].forEach(function (right) {
                        const y = start + i * size, middle = right ? W - edge[0] / 2 : edge[0] / 2, color = colors[(i * 2 + right * 3) % 7], other = colors[(i * 2 + right * 3 + 4) % 7];
                        if ((i + right) % 2) {
                            [-3.6, 1.2].forEach(function (dx, k) { yarn(ctx, zigzag(middle + dx - 1, y + 1, size - 2, 7, 4.2, true), k ? other : color, 1.5, noise); });
                        } else {
                            yarn(ctx, lozenge(middle, y + size * 0.3, 12, size * 0.46), color, 1.5, noise, true);
                            yarn(ctx, lozenge(middle, y + size * 0.3, 4.4, size * 0.16), other, 1.5, noise, true);
                            for (let k = 0; k < 3; k++) yarn(ctx, [[middle - 5.6, y + size * (0.65 + k * 0.12)], [middle + 5.6, y + size * (0.65 + k * 0.12)]], k % 2 ? color : other, 1.4, noise);
                        }
                    });
                }
            });
            sheet(ctx, edge[0], edge[1], W - edge[0] * 2, H - edge[1] * 2, c.paper, c.main);
        }
    });

    /* ---------- Handira: the wedding blanket of the Middle Atlas, with its sequins ---------- */
    add({
        id: 'handira', color: '#7a5636', second: '#3f5f73', paper: '#fffefb', ink: '#332a22', line: '#ddd0b8',
        edge: function (wide) { return wide ? [15, 21] : [14, 28]; },
        draw: function (ctx, W, H, c, wide) {
            const noise = kit.random(83), edge = this.edge(wide), fringe = 5;
            rect(ctx, 0, 0, W, H, '#fdfaf2');
            fringes(ctx, W, H, fringe + 0.4, ['#e8dec9', '#f6efe0', '#d8cbb0'], 7);
            rect(ctx, 0, fringe, W, H - fringe * 2, '#f0e6d2');
            pile(ctx, W, H, ['#fffaf0', '#ddceb0', '#e8dbc2'], 37, 1.8);
            // A sequin: silver disc, light on one side, a thread in the middle
            function sequins(list, r) {
                [[0, 0.22, 1.06, 'rgba(90,70,45,.35)'], [0, 0, 1, '#98a2a8'], [-0.1, -0.1, 0.8, '#dfe5e8'], [-0.32, -0.34, 0.34, '#ffffff']].forEach(function (layer) {
                    ctx.beginPath();
                    list.forEach(function (p) { const x = p[0] + layer[0] * r, y = p[1] + layer[1] * r, s = r * layer[2]; ctx.moveTo(x + s, y); ctx.arc(x, y, s, 0, Math.PI * 2); });
                    ctx.fillStyle = layer[3];
                    ctx.fill();
                });
                ctx.beginPath();
                list.forEach(function (p) { ctx.moveTo(p[0] - 0.3, p[1]); ctx.lineTo(p[0] + 0.3, p[1]); });
                ctx.lineWidth = 0.3;
                ctx.strokeStyle = '#7d6a52';
                ctx.stroke();
            }
            function stripe(y, height, color) {
                rect(ctx, 0, y, W, height, color);
                for (let x = 0; x < W; x += 0.9) rect(ctx, x, y, 0.35, height, 'rgba(255,255,255,.16)');
            }
            const band = edge[1] - fringe;
            [0, 1].forEach(function (bottom) {
                const at = function (part, height) { return bottom ? H - fringe - part * band - height : fringe + part * band; };
                [[0.01, 1.6, c.main], [0.1, 0.6, '#c9862b'], [0.37, 0.6, '#c9862b'], [0.42, 2, c.main], [0.53, 0.6, '#9c2f2a'], [0.84, 0.6, '#9c2f2a'], [0.89, 1.4, c.main]].forEach(function (s) { stripe(at(s[0], s[1]), s[1], s[2]); });
                const rows = [], small = [], count = Math.round(W / 6.4), step = W / count;
                for (let i = 0; i < count; i++) {
                    rows.push([(i + 0.5) * step, at(0.235, 0)]);
                    small.push([i * step, at(0.17, 0)], [i * step, at(0.3, 0)]);
                }
                // Zigzag of sequins between the stripes
                const waves = Math.round(W / 26), wave = W / waves;
                for (let i = 0; i < waves * 8; i++) {
                    const u = i / 8, part = Math.abs(u % 1 - 0.5) * 2;
                    small.push([u * wave, at(0.58 + part * 0.22, 0)]);
                }
                for (let i = 0; i < waves; i++) rows.push([(i + 0.5) * wave, at(0.735, 0)], [i * wave, at(0.615, 0)]);
                sequins(rows, 1.75);
                sequins(small, 0.95);
            });
            // Sides: two woven lines and a row of sequins
            const start = edge[1], length = H - start * 2, count = Math.round(length / 7.2), sides = [], dots = [];
            [0, 1].forEach(function (right) {
                const x = function (value) { return right ? W - value : value; };
                [[1.8, 1.3, c.main], [3.4, 0.5, '#9c2f2a'], [edge[0] - 2.6, 1.3, c.main], [edge[0] - 4.2, 0.5, '#9c2f2a']].forEach(function (s) { rect(ctx, x(s[0]) - s[1] / 2, start, s[1], length, s[2]); });
                for (let i = 0; i < count; i++) {
                    sides.push([x(edge[0] / 2 + 0.1), start + (i + 0.5) * length / count]);
                    dots.push([x(edge[0] / 2 + 0.1), start + i * length / count]);
                }
            });
            sequins(sides, 1.7);
            sequins(dots, 0.8);
            for (let i = 0; i < 26; i++) rect(ctx, noise() * W, noise() * H, 0.2, 2, 'rgba(120,95,60,.12)');
            sheet(ctx, edge[0], edge[1], W - edge[0] * 2, H - edge[1] * 2, c.paper, mix(c.main, '#ffffff', 0.45));
        }
    });

    /* ---------- Tifinagh: the letters of the Amazigh alphabet, in order ---------- */
    const LETTERS = {
        'ⴰ': 'M0 2.55C1.49 2.55 2.56 1.62 2.56 0.01C2.56 -1.61 1.49 -2.55 0 -2.55C-1.49 -2.55 -2.56 -1.61 -2.56 0.01C-2.56 1.62 -1.49 2.55 0 2.55ZM0 1.51C-0.88 1.51 -1.37 0.93 -1.37 0.01C-1.37 -0.91 -0.92 -1.51 0 -1.51C0.89 -1.51 1.37 -0.91 1.37 0.01C1.37 0.93 0.89 1.51 0 1.51Z',
        'ⴱ': 'M-0.01 4.9C2.74 4.9 4.39 2.94 4.39 0.01C4.39 -2.93 2.71 -4.9 -0.01 -4.9C-2.73 -4.9 -4.39 -2.93 -4.39 0.01C-4.39 2.94 -2.75 4.9 -0.01 4.9ZM-0.01 -3.81C1.89 -3.81 2.95 -2.61 3.11 -0.53H-3.11C-2.95 -2.61 -1.9 -3.81 -0.01 -3.81ZM-0.01 3.81C-1.9 3.81 -2.97 2.61 -3.11 0.53H3.11C2.95 2.61 1.89 3.81 -0.01 3.81Z',
        'ⴳ': 'M-4.1 4.76H-2.81L-1.06 2.39C-0.73 1.93 -0.27 1.33 -0.05 0.85H0.02C0.23 1.33 0.69 1.96 1.01 2.39L2.75 4.76H4.1V4.65L0.7 0.01L3.86 -4.28L3.65 -4.76H-3.67L-3.89 -4.28L-0.7 0.05L-4.1 4.65ZM-0.02 -0.79C-0.23 -1.27 -0.63 -1.79 -0.94 -2.21L-1.17 -2.52C-1.57 -3.07 -1.82 -3.35 -2.15 -3.68L-2.13 -3.76C-1.7 -3.72 -1.14 -3.71 -0.63 -3.71H0.66C1.17 -3.71 1.67 -3.72 2.15 -3.76L2.18 -3.68C1.83 -3.33 1.59 -3.07 1.18 -2.51L0.97 -2.21C0.66 -1.79 0.27 -1.28 0.05 -0.79Z',
        'ⴷ': 'M-4.06 4.76H-2.93L-0.65 -1.15C-0.41 -1.76 -0.18 -2.36 -0.03 -3.07H0.03C0.14 -2.36 0.35 -1.76 0.58 -1.15L2.79 4.76H4.06V4.65L0.57 -4.76H-0.46L-4.06 4.65Z',
        'ⴹ': 'M-2.93 4.76H2.93V3.71H-1.75V0.39H2.27V-0.67H-1.75V-3.71H2.8V-4.76H-2.93Z',
        'ⴻ': 'M0 -1.37C1.33 -1.37 2.08 -2.06 2.08 -3.13C2.08 -4.21 1.33 -4.9 0 -4.9C-1.33 -4.9 -2.08 -4.21 -2.08 -3.13C-2.08 -2.06 -1.33 -1.37 0 -1.37ZM0 -2.35C-0.63 -2.35 -0.92 -2.66 -0.92 -3.13C-0.92 -3.59 -0.63 -3.9 0 -3.9C0.63 -3.9 0.92 -3.59 0.92 -3.13C0.92 -2.66 0.63 -2.35 0 -2.35ZM-3.07 0.53H3.07V-0.53H-3.07ZM0 4.9C1.33 4.9 2.08 4.21 2.08 3.14C2.08 2.06 1.33 1.37 0 1.37C-1.33 1.37 -2.08 2.06 -2.08 3.14C-2.08 4.21 -1.33 4.9 0 4.9ZM0 3.91C-0.61 3.91 -0.92 3.61 -0.92 3.14C-0.92 2.67 -0.63 2.37 0 2.37C0.63 2.37 0.92 2.67 0.92 3.14C0.92 3.61 0.63 3.91 0 3.91Z',
        'ⴼ': 'M-4.49 4.76H-1.36V0.39H1.36V4.76H4.49V3.71H2.55V-3.71H4.49V-4.76H1.36V-0.67H-1.36V-4.76H-4.49V-3.71H-2.55V3.71H-4.49Z',
        'ⴽ': 'M-3.73 4.76H-3L-0.29 0.97L2.33 4.76H3.73V4.65L0.45 -0.07L3.41 -4.17L3.17 -4.76H-3.73ZM-2.64 2.65 -2.72 2.63C-2.59 1.83 -2.55 0.93 -2.55 0.08V-3.71H0.35C1.01 -3.71 1.35 -3.72 1.84 -3.76L1.87 -3.68C1.36 -3.19 0.93 -2.61 0.45 -1.95L-1.21 0.36C-1.79 1.16 -2.2 1.8 -2.64 2.65Z',
        'ⵀ': 'M-0.01 4.9C2.74 4.9 4.39 2.94 4.39 0.01C4.39 -2.93 2.71 -4.9 -0.01 -4.9C-2.73 -4.9 -4.39 -2.93 -4.39 0.01C-4.39 2.94 -2.75 4.9 -0.01 4.9ZM-3.13 0.01C-3.13 -2.15 -2.26 -3.51 -0.59 -3.77V3.77C-2.25 3.51 -3.13 2.17 -3.13 0.01ZM3.13 0.01C3.13 2.15 2.25 3.51 0.59 3.77V-3.77C2.26 -3.51 3.13 -2.15 3.13 0.01Z',
        'ⵃ': 'M-3.79 4.76H-2.53L-1.41 3.01C-0.95 2.29 -0.47 1.53 -0.01 0.67H0.07C0.51 1.53 0.85 2.15 1.39 3.01L2.47 4.76H3.79V4.65L0.72 -0.33L3.48 -4.65V-4.76H2.23L-3.79 4.65Z',
        'ⵄ': 'M-3.54 4.76H-2.35V0.52H2.35V4.76H3.54V-0.53H0.59V-4.76H-0.59V-0.53H-3.54Z',
        'ⵅ': 'M-3.82 4.76H-2.62L-1.23 2.69C-0.77 2 -0.22 1.25 -0.09 0.77H-0.02C0.13 1.24 0.7 2.11 1.09 2.69L2.46 4.76H3.82V4.65L0.66 -0.11L3.73 -4.65V-4.76H2.53L1.59 -3.37C1.15 -2.73 0.79 -2.24 0.45 -1.35L0.38 -1.37C0.55 -2.45 0.54 -2.91 0.54 -3.76V-4.76H-0.59V-3.76C-0.59 -2.91 -0.58 -2.43 -0.34 -1.37L-0.41 -1.35C-0.77 -2.21 -1.05 -2.69 -1.49 -3.35L-2.43 -4.76H-3.79V-4.65L-0.69 0L-3.82 4.65Z',
        'ⵇ': 'M-3.57 4.76H3.51V3.71H-2.09L3.57 -4.17L3.33 -4.76H-3.57ZM-2.48 2.64 -2.56 2.61C-2.45 1.95 -2.39 0.93 -2.39 0.08V-3.71H0.51C1.17 -3.71 1.48 -3.72 2 -3.76L2.03 -3.68C1.63 -3.33 1.09 -2.61 0.61 -1.95L-1.03 0.32C-1.56 1.05 -2.09 1.91 -2.48 2.64Z',
        'ⵉ': 'M2.41 4.9 2.75 3.94 0.17 3.06C-0.3 2.9 -0.7 2.75 -1.3 2.65V2.57C-0.79 2.35 -0.3 2.06 0.19 1.74L2.41 0.34V-0.34L0.19 -1.74C-0.3 -2.06 -0.79 -2.39 -1.3 -2.59V-2.67C-0.78 -2.78 -0.27 -2.9 0.19 -3.06L2.75 -3.93L2.41 -4.9L-2.75 -3.15V-2.3L-0.21 -0.69C0.19 -0.43 0.5 -0.26 0.99 -0.05V0.03C0.47 0.25 0.17 0.46 -0.21 0.69L-2.75 2.3V3.15Z',
        'ⵊ': 'M-2.74 4.76H2.74V3.71H0.59V-3.71H2.74V-4.76H-2.74V-3.71H-0.59V3.71H-2.74Z',
        'ⵍ': 'M-2.48 4.76H-1.29V3.01L0.49 0.17C0.87 -0.43 1.12 -0.87 1.32 -1.41L1.39 -1.39C1.31 -0.91 1.29 -0.27 1.29 0.63V4.76H2.48V-4.76H1.29V-3.03L-0.52 -0.16C-0.87 0.39 -1.09 0.79 -1.32 1.4L-1.39 1.37C-1.31 0.89 -1.29 0.25 -1.29 -0.64V-4.76H-2.48Z',
        'ⵎ': 'M-2.93 4.76H2.93V3.71H-1.75V-3.71H2.8V-4.76H-2.93Z',
        'ⵏ': 'M-0.59 4.76H0.59V-4.76H-0.59Z',
        'ⵓ': 'M0 -0.81C1.2 -0.81 2.09 -1.53 2.09 -2.85C2.09 -4.18 1.2 -4.9 0 -4.9C-1.21 -4.9 -2.09 -4.18 -2.09 -2.85C-2.09 -1.53 -1.21 -0.81 0 -0.81ZM0 -1.77C-0.61 -1.77 -0.96 -2.15 -0.96 -2.85C-0.96 -3.53 -0.64 -3.93 0 -3.93C0.63 -3.93 0.96 -3.53 0.96 -2.85C0.96 -2.15 0.63 -1.77 0 -1.77ZM0 4.9C1.2 4.9 2.09 4.18 2.09 2.86C2.09 1.53 1.2 0.81 0 0.81C-1.21 0.81 -2.09 1.53 -2.09 2.86C-2.09 4.18 -1.21 4.9 0 4.9ZM0 3.94C-0.61 3.94 -0.96 3.55 -0.96 2.86C-0.96 2.18 -0.64 1.78 0 1.78C0.63 1.78 0.96 2.18 0.96 2.86C0.96 3.55 0.63 3.94 0 3.94Z',
        'ⵔ': 'M-0.01 4.9C2.74 4.9 4.39 2.94 4.39 0.01C4.39 -2.93 2.71 -4.9 -0.01 -4.9C-2.73 -4.9 -4.39 -2.93 -4.39 0.01C-4.39 2.94 -2.75 4.9 -0.01 4.9ZM-0.01 3.81C-2.05 3.81 -3.13 2.41 -3.13 0.01C-3.13 -2.39 -2.06 -3.81 -0.01 -3.81C2.05 -3.81 3.13 -2.39 3.13 0.01C3.13 2.41 2.03 3.81 -0.01 3.81Z',
        'ⵕ': 'M-0.19 4.83C0.98 4.83 1.95 4.47 2.69 3.83L3.79 4.97L4.58 4.18L3.42 2.98C3.93 2.18 4.21 1.14 4.21 -0.06C4.21 -2.99 2.53 -4.97 -0.19 -4.97C-2.91 -4.97 -4.58 -2.99 -4.58 -0.06C-4.58 2.87 -2.94 4.83 -0.19 4.83ZM-0.19 3.74C-2.23 3.74 -3.31 2.34 -3.31 -0.06C-3.31 -2.46 -2.25 -3.87 -0.19 -3.87C1.86 -3.87 2.94 -2.46 2.94 -0.06C2.94 0.78 2.81 1.5 2.54 2.09L0.23 -0.29L-0.55 0.51L1.89 3.01C1.37 3.49 0.67 3.74 -0.19 3.74Z',
        'ⵖ': 'M-0.59 4.76H0.59V0.79H3.54V-4.76H2.35V-0.27H-2.35V-4.76H-3.54V0.79H-0.59Z',
        'ⵙ': 'M-0.01 4.9C2.74 4.9 4.39 2.94 4.39 0.01C4.39 -2.93 2.71 -4.9 -0.01 -4.9C-2.73 -4.9 -4.39 -2.93 -4.39 0.01C-4.39 2.94 -2.75 4.9 -0.01 4.9ZM-0.01 3.81C-2.05 3.81 -3.13 2.41 -3.13 0.01C-3.13 -2.39 -2.06 -3.81 -0.01 -3.81C2.05 -3.81 3.13 -2.39 3.13 0.01C3.13 2.41 2.03 3.81 -0.01 3.81ZM-0.01 1.07C0.59 1.07 1.07 0.58 1.07 0.01C1.07 -0.58 0.59 -1.07 -0.01 -1.07C-0.59 -1.07 -1.07 -0.58 -1.07 0.01C-1.07 0.58 -0.59 1.07 -0.01 1.07Z',
        'ⵚ': 'M-0.19 -4.83C-2.94 -4.83 -4.58 -2.87 -4.58 0.06C-4.58 2.99 -2.91 4.97 -0.19 4.97C2.53 4.97 4.21 2.99 4.21 0.06C4.21 -1.14 3.93 -2.18 3.42 -2.98L4.58 -4.18L3.79 -4.97L2.69 -3.83C1.95 -4.47 0.98 -4.83 -0.19 -4.83ZM-0.19 -3.74C0.67 -3.74 1.37 -3.49 1.89 -3.01L-0.55 -0.51L0.23 0.29L2.54 -2.09C2.81 -1.5 2.94 -0.78 2.94 0.06C2.94 2.46 1.86 3.87 -0.19 3.87C-2.25 3.87 -3.31 2.46 -3.31 0.06C-3.31 -2.34 -2.23 -3.74 -0.19 -3.74Z',
        'ⵛ': 'M-3.96 -0.01C-3.96 2.99 -1.97 4.9 0.67 4.9C2.59 4.9 3.96 4.01 3.96 2.75C3.96 1.55 3.05 0.89 2.05 0.89C1.05 0.89 0.19 1.45 0.19 2.53C0.19 3.25 0.61 3.69 0.87 3.71V3.78C0.67 3.81 0.56 3.81 0.47 3.81C-1.29 3.81 -2.69 2.55 -2.69 -0.01C-2.69 -2.55 -1.29 -3.81 0.45 -3.81C0.56 -3.81 0.67 -3.81 0.87 -3.78V-3.71C0.61 -3.69 0.19 -3.25 0.19 -2.53C0.19 -1.45 1.05 -0.89 2.05 -0.89C3.05 -0.89 3.96 -1.55 3.96 -2.75C3.96 -4.01 2.59 -4.9 0.67 -4.9C-1.97 -4.9 -3.96 -2.99 -3.96 -0.01ZM2.05 -1.94C1.61 -1.94 1.25 -2.21 1.25 -2.73C1.25 -3.22 1.6 -3.57 2.04 -3.57C2.47 -3.57 2.83 -3.23 2.83 -2.74C2.83 -2.29 2.49 -1.94 2.05 -1.94ZM2.04 3.57C1.6 3.57 1.25 3.22 1.25 2.73C1.25 2.21 1.61 1.94 2.05 1.94C2.49 1.94 2.83 2.29 2.83 2.74C2.83 3.23 2.47 3.57 2.04 3.57Z',
        'ⵜ': 'M-0.59 4.76H0.59V0.25H3.33V-0.8H0.59V-4.76H-0.59V-0.8H-3.33V0.25H-0.59Z',
        'ⵟ': 'M-3.07 4.76H3.07V3.71H-1.88V0.52H-0.21V2.19H0.87V0.52H2.39V-0.53H0.87V-2.2H-0.21V-0.53H-1.88V-3.71H2.93V-4.76H-3.07Z',
        'ⵡ': 'M-3.41 4.76H3.41V-4.76H2.22V3.71H-2.22V-4.76H-3.41Z',
        'ⵢ': 'M-1.89 4.9 2.19 0.79V0.09L0.07 -1.73C-0.33 -2.07 -0.73 -2.45 -1.27 -2.75V-2.85C-0.65 -2.94 -0.23 -3.06 0.39 -3.23L2.74 -3.89L2.47 -4.9L-2.69 -3.39V-2.57L-0.06 -0.31C0.23 -0.06 0.55 0.21 0.98 0.47V0.55C0.59 0.82 0.35 1.07 0.02 1.41L-2.74 4.17Z',
        'ⵣ': 'M-4.41 4.76H-3.21C-2.94 3.19 -2.13 2.15 -0.59 1.95V4.76H0.59V1.95C2.11 2.16 2.94 3.2 3.21 4.76H4.41C4.09 2.59 2.67 1.12 0.59 0.88V-0.88C2.67 -1.12 4.09 -2.59 4.41 -4.76H3.21C2.94 -3.2 2.11 -2.16 0.59 -1.95V-4.76H-0.59V-1.95C-2.13 -2.15 -2.94 -3.19 -3.21 -4.76H-4.41C-4.09 -2.59 -2.69 -1.12 -0.59 -0.88V0.88C-2.69 1.12 -4.09 2.59 -4.41 4.76Z',
        'ⵥ': 'M-4.4 4.76H-3.2C-2.87 3.43 -2.07 2.49 -0.59 2.31V4.76H0.6V2.31C2.07 2.49 2.88 3.43 3.2 4.76H4.4C4.01 2.85 2.63 1.49 0.6 1.27V0.47H4.08V-0.48H0.6V-1.27C2.63 -1.49 4.01 -2.85 4.4 -4.76H3.2C2.88 -3.43 2.07 -2.49 0.6 -2.31V-4.76H-0.59V-2.31C-2.07 -2.49 -2.87 -3.43 -3.2 -4.76H-4.4C-4.01 -2.85 -2.63 -1.49 -0.59 -1.27V-0.48H-4.07V0.47H-0.59V1.27C-2.63 1.49 -4.01 2.85 -4.4 4.76Z'
    };
    const shapes = {};
    function letter(ctx, name, x, y, height, color) {
        shapes[name] = shapes[name] || new Path2D(LETTERS[name]);
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(height / 9.6, height / 9.6);
        ctx.fillStyle = color;
        ctx.fill(shapes[name]);
        ctx.restore();
    }
    // Tiles all around the page: draw(x, y, w, h, number, corner)
    function tiles(W, H, size, draw) {
        const across = Math.round(W / size), down = Math.round(H / size), w = W / across, h = H / down, list = [];
        for (let i = 0; i < across; i++) list.push([i, 0]);
        for (let j = 1; j < down; j++) list.push([across - 1, j]);
        for (let i = across - 2; i >= 0; i--) list.push([i, down - 1]);
        for (let j = down - 2; j > 0; j--) list.push([0, j]);
        list.forEach(function (cell, n) {
            const corner = (cell[0] === 0 || cell[0] === across - 1) && (cell[1] === 0 || cell[1] === down - 1);
            draw(cell[0] * w, cell[1] * h, w, h, n, corner, cell);
        });
        return [w, h];
    }
    add({
        id: 'tifinagh', color: '#a8431a', second: '#2b5c6e', paper: '#fffaf0', ink: '#3a2316', line: '#e3bd92',
        edge: function () { return [15.5, 15.5]; },
        draw: function (ctx, W, H, c) {
            const names = Object.keys(LETTERS), noise = kit.random(43), deep = mix(c.main, '#1c0d06', 0.45), sand = '#f7e6c8';
            let next = 0;
            rect(ctx, 0, 0, W, H, deep);
            const cell = tiles(W, H, 14, function (x, y, w, h, n, corner) {
                const ground = corner ? '#e0a02d' : n % 2 ? c.main : mix(c.main, '#ffffff', 0.14);
                kit.card(ctx, x + 0.45, y + 0.45, w - 0.9, h - 0.9, 1.4, ground);
                // Carved in earth: a few grains, a shadow, then the letter
                for (let i = 0; i < 9; i++) rect(ctx, x + 1 + noise() * (w - 3), y + 1 + noise() * (h - 2), 0.3 + noise() * 1.4, 0.2, noise() > 0.5 ? 'rgba(255,230,190,.16)' : 'rgba(40,15,5,.16)');
                const name = corner ? 'ⵣ' : names[next++ % names.length], size = corner ? 10 : 7.6;
                letter(ctx, name, x + w / 2 + 0.3, y + h / 2 + 0.35, size, 'rgba(40,15,5,.35)');
                letter(ctx, name, x + w / 2, y + h / 2, size, corner ? deep : sand);
            });
            const ex = cell[0] + 0.6, ey = cell[1] + 0.6;
            rect(ctx, ex - 0.6, ey - 0.6, W - ex * 2 + 1.2, H - ey * 2 + 1.2, '#e0a02d');
            rect(ctx, ex, ey, W - ex * 2, H - ey * 2, c.paper);
            ctx.lineWidth = 0.35;
            ctx.strokeStyle = c.line;
            ctx.strokeRect(ex + 1.6, ey + 1.6, W - ex * 2 - 3.2, H - ey * 2 - 3.2);
        }
    });

    /* ---------- Signs of the rugs and tattoos, one in each tile ---------- */
    const SIGNS = [
        // Lozenge in a lozenge
        function (g, a, b) { g.p('M0 -5L5 0L0 5L-5 0z', a); g.p('M0 -3L3 0L0 3L-3 0z', b); g.p('M0 -1.3L1.3 0L0 1.3L-1.3 0z', a); },
        // Waves
        function (g, a) { [-3, 0, 3].forEach(function (y) { g.p('M-5 ' + (y + 1.2) + 'l2.5 -2.4l2.5 2.4l2.5 -2.4l2.5 2.4', null, a, 1.1); }); },
        // Eight-branched star
        function (g, a, b) { for (let i = 0; i < 4; i++) g.at(0, 0, 1, function () { g.p('M-5 0L0 -1.1L5 0L0 1.1z', a); }, false, i * Math.PI / 4); g.c(0, 0, 1, b); },
        // Two triangles
        function (g, a, b) { g.p('M-4.6 -4.6h9.2L0 0z', a); g.p('M-4.6 4.6h9.2L0 0z', a); g.c(-3.6, 0, 0.9, b); g.c(3.6, 0, 0.9, b); },
        // Ear of wheat
        function (g, a) { g.p('M0 -5v10', null, a, 0.9); [-3, -0.4, 2.2].forEach(function (y) { g.p('M-3.4 ' + (y - 2) + 'L0 ' + (y + 1) + 'L3.4 ' + (y - 2), null, a, 0.9); }); },
        // Cross with lozenges
        function (g, a, b) { [[0, -3.4], [3.4, 0], [0, 3.4], [-3.4, 0]].forEach(function (p) { g.p('M' + p[0] + ' ' + (p[1] - 1.7) + 'l1.7 1.7l-1.7 1.7l-1.7 -1.7z', a); }); g.p('M0 -1.5l1.5 1.5l-1.5 1.5l-1.5 -1.5z', b); },
        // Stepped pyramid
        function (g, a, b) { g.p('M-5 4h10v-2.4h-1.8v-2.4h-1.8v-2.4h-2.8v2.4h-1.8v2.4h-1.8z', a); g.c(0, 0.8, 1, b); g.c(0, -4.4, 0.9, a); },
        // Comb
        function (g, a) { g.r(-5, -1, 10, 2, a); [-4.6, -2.3, 0, 2.3, 4.6].forEach(function (x) { g.r(x - 0.45, -4.4, 0.9, 8.8, a); }); },
        // The letter yaz, the free man
        function (g, a) { letter(g.ctx, 'ⵣ', 0, 0, 10, a); }
    ];
    add({
        id: 'symbols', color: '#1f5673', second: '#b04a1f', paper: '#fffbf2', ink: '#22303a', line: '#dfcba6',
        edge: function (wide) { return wide ? [15.5, 15.5] : [15.5, 29.5]; },
        draw: function (ctx, W, H, c, wide) {
            const g = kit.pen(ctx), grounds = [[c.main, '#fbeed3', '#e8a733'], ['#c65a28', '#fdf1d8', '#2c2320'], ['#f0dcb4', '#8d2f1b', c.main], ['#e2a02f', '#2f2017', '#fff5dc'], ['#6b7a3a', '#fbf0d2', '#e8a733'], ['#8d2f3c', '#fbe6c6', '#e8a733']];
            rect(ctx, 0, 0, W, H, '#fbf3df');
            const across = Math.round(W / 14.2), rows = wide ? 1 : 2, down = Math.round(H / 14.2), w = W / across, h = H / down;
            for (let j = 0; j < down; j++) {
                for (let i = 0; i < across; i++) {
                    if (i > 0 && i < across - 1 && j >= rows && j < down - rows) continue;
                    const colors = grounds[(i * 2 + j * 3 + Math.floor(j / 2)) % 6], sign = SIGNS[(i * 4 + j * 5) % 9];
                    rect(ctx, i * w + 0.3, j * h + 0.3, w - 0.6, h - 0.6, colors[0]);
                    g.at((i + 0.5) * w, (j + 0.5) * h, w / 14.2, function () { sign(g, colors[1], colors[2]); });
                }
            }
            const ex = w + 0.6, ey = h * rows + 0.6;
            rect(ctx, ex, ey, W - ex * 2, H - ey * 2, c.paper);
            ctx.lineWidth = 0.4;
            ctx.strokeStyle = c.line;
            ctx.strokeRect(ex + 1.6, ey + 1.6, W - ex * 2 - 3.2, H - ey * 2 - 3.2);
        }
    });

    /* ---------- Silver jewellery of Tiznit ---------- */
    const silver = '#d7dde1', shade = '#8d979e', coral = '#d8432f', amber = '#e79a22', enamel = '#1f8a5b';
    // Tizerzai: the pin that closes the traditional dress. The point of the triangle is at the top
    function fibula(g) {
        g.o(0, -27.5, 4.4, 1.1, shade); g.o(-0.15, -27.7, 4.4, 0.7, silver); g.l('M3 -31.4L9.5 -36', silver, 0.9); g.c(9.6, -36.2, 0.8, coral);
        g.p('M0 -24L12.4 -4h-24.8z', shade); g.p('M0 -23.4L11.6 -4.6h-23.2z', silver); g.p('M0 -20.4L9 -6h-18z', '#b9c2c8');
        g.p('M0 -19.6L3.4 -14.2h-6.8z', enamel); g.p('M-4 -13L-8 -6.6h6z', '#f1c232'); g.p('M4 -13L8 -6.6h-6z', '#f1c232'); g.p('M-1.4 -6.6h2.8L0 -9z', enamel);
        g.c(0, -11.6, 2.5, shade); g.c(0, -11.6, 1.9, coral); g.c(-0.6, -12.2, 0.6, 'rgba(255,255,255,.6)');
        g.r(-12.8, -4.4, 25.6, 1.5, silver, 0.6); for (let i = -5; i <= 5; i++) g.c(i * 2.2, -3.7, 0.42, shade);
        [-10, -5, 0, 5, 10].forEach(function (x, i) { g.l('M' + x + ' -3v2.2', shade, 0.5); g.c(x, 0.2, 1.4, i % 2 ? coral : silver); g.c(x - 0.4, -0.2, 0.4, 'rgba(255,255,255,.75)'); });
        [[0, -24.2], [-12.2, -4.4], [12.2, -4.4]].forEach(function (p) { g.c(p[0], p[1], 1.2, silver); g.c(p[0] - 0.3, p[1] - 0.3, 0.45, white); });
    }
    function coin(g, x, y, r) { g.c(x, y, r, shade); g.c(x - r * 0.08, y - r * 0.08, r * 0.86, silver); g.star(x, y, r * 0.6, '#aeb8be'); g.c(x, y, r * 0.24, enamel); }
    trade({
        id: 'jewels', group: 'amazigh', color: '#16505c', second: '#a8431a', paper: '#f7fbfa', ink: '#1c3338', head: white, soft: '#ffd98a', mainWall: true,
        back: function (g, W, h, c, s) {
            g.r(0, 0, W, h, kit.gradient(g.ctx, 0, 0, 0, h, [[0, mix(c.main, '#04141a', 0.45)], [1, mix(c.main, '#ffffff', 0.06)]]));
            for (let y = 0, j = 0; y < h + 6; y += 6.4 * s, j++) for (let x = j % 2 ? 3.2 * s : 0; x < W + 4; x += 6.4 * s) g.p('M' + x + ' ' + (y - 1.3 * s) + 'l' + 1.3 * s + ' ' + 1.3 * s + 'l' + -1.3 * s + ' ' + 1.3 * s + 'l' + -1.3 * s + ' ' + -1.3 * s + 'z', 'rgba(255,255,255,.05)');
            // Chains from pin to pin, with coral, amber and coins
            const pins = Math.max(3, Math.round(W / (62 * s))) | 1, step = W / pins, top = h * 0.5, y = h * 0.93;
            for (let i = 0; i <= pins; i++) {
                const from = (i - 0.5) * step, low = h * 0.2, beads = Math.round(step / (4.1 * s));
                for (let n = 1; n < beads; n++) {
                    const t = n / beads, px = from + t * step, py = top + low * 4 * t * (1 - t) + 2 * s, middle = n === Math.round(beads / 2);
                    if (middle) { g.l('M' + px + ' ' + py + 'v' + 4 * s, silver, 0.5 * s); coin(g, px, py + 7 * s, 4.4 * s); continue; }
                    const color = [silver, coral, silver, amber][n % 4], r = [1.1, 1.7, 1.1, 2][n % 4] * s;
                    g.c(px, py + 0.4 * s, r, 'rgba(0,0,0,.25)'); g.c(px, py, r, color); g.c(px - r * 0.3, py - r * 0.35, r * 0.3, 'rgba(255,255,255,.65)');
                }
            }
            for (let i = 0; i < pins; i++) g.at((i + 0.5) * step, y, s * 0.98, fibula);
        },
        middle: null, sides: []
    });

    /* ---------- Pottery of the Rif, painted by hand ---------- */
    const brown = '#4a2413', red = '#a5411c', cream = '#f1dfbd';
    // body: outline of the pot; the painted bands stay inside it
    function pot(body, top, height, ground, paint) {
        return function (g) {
            g.p(body, ground);
            g.clip(body, function () {
                paint(g, top, height);
                g.r(4, -40, 12, 40, 'rgba(70,30,10,.10)');
            });
            g.p(body, null, 'rgba(70,30,10,.45)', 0.35);
        };
    }
    function triangles(g, y, h, color, step, up) { for (let x = -18; x < 18; x += step) g.p(up ? 'M' + x + ' ' + y + 'l' + step / 2 + ' ' + -h + 'l' + step / 2 + ' ' + h + 'z' : 'M' + x + ' ' + (y - h) + 'l' + step / 2 + ' ' + h + 'l' + step / 2 + ' ' + -h + 'z', color); }
    function nets(g, y, h, color, step) {
        for (let x = -18; x < 18; x += step) {
            g.p('M' + (x + step / 2) + ' ' + (y - h) + 'l' + step / 2 + ' ' + h / 2 + 'l' + -step / 2 + ' ' + h / 2 + 'l' + -step / 2 + ' ' + -h / 2 + 'z', null, color, 0.6);
            g.p('M' + (x + step / 2) + ' ' + (y - h * 0.72) + 'l' + step * 0.22 + ' ' + h * 0.22 + 'l' + -step * 0.22 + ' ' + h * 0.22 + 'l' + -step * 0.22 + ' ' + -h * 0.22 + 'z', color);
        }
    }
    function lines(g, list, color) { list.forEach(function (y) { g.r(-18, y, 36, 0.7, color); }); }
    const jar = 'M-4 -30h8q0.6 4 3.4 6.4c4.4 3.6 5.4 8 4.4 12.6c-1 5 -4 8.4 -6 11h-11.6c-2 -2.6 -5 -6 -6 -11c-1 -4.6 0 -9 4.4 -12.6q2.8 -2.4 3.4 -6.4z';
    const bowl = 'M-13.4 -11.5h26.8c-0.6 6 -4 10 -8 11.5h-10.8c-4 -1.5 -7.4 -5.5 -8 -11.5z';
    const jug = 'M-3 -24h6l1 6c5 2 6.6 6 6 10c-0.4 3.6 -2 6 -4 8h-12c-2 -2 -3.6 -4.4 -4 -8c-0.6 -4 1 -8 6 -10z';
    trade({
        id: 'pottery', group: 'amazigh', color: '#9a4318', second: '#4f6b3a', paper: '#fdf6ea', ink: '#3b2316', head: '#5a2611', soft: '#8a4a24',
        back: function (g, W, h, c, s) {
            g.r(0, 0, W, h, kit.gradient(g.ctx, 0, 0, 0, h, [[0, '#f6e6c9'], [1, '#efd9b2']]));
            const noise = kit.random(13);
            for (let i = 0; i < 160; i++) g.r(noise() * W, noise() * h, 2 + noise() * 9, 0.2, noise() > 0.5 ? 'rgba(150,95,45,.10)' : 'rgba(255,255,255,.35)');
            // Painted frieze on the wall, then small niches
            const y = h * 0.52, step = 7 * s;
            g.r(0, y - 0.9 * s, W, 0.6 * s, c.main); g.r(0, y + 5.2 * s, W, 0.6 * s, c.main);
            for (let x = 0; x < W; x += step) { g.p('M' + x + ' ' + (y + 4.6 * s) + 'l' + step / 2 + ' ' + -4.4 * s + 'l' + step / 2 + ' ' + 4.4 * s + 'z', c.main); g.p('M' + (x + step / 2) + ' ' + (y + 4.2 * s) + 'l' + step * 0.16 + ' ' + -1.4 * s + 'h' + -step * 0.32 + 'z', '#f6e6c9'); }
            g.r(0, h * 0.92, W, h, '#8a5530'); g.r(0, h * 0.92, W, 1, '#b67a48');
            for (let x = 9; x < W; x += 24 * s) g.l('M' + x + ' ' + h * 0.95 + 'h' + 13 * s, 'rgba(60,30,10,.35)', 0.3);
        },
        middle: [function (g) { g.l('M-8.6 -23c-7 -1 -7 8 -2.6 10M8.6 -23c7 -1 7 8 2.6 10', red, 1.7); pot(jar, -30, 30, cream, function () { lines(g, [-27.4, -25.8], brown); triangles(g, -20.4, 4, red, 4, true); lines(g, [-20, -10.2], brown); nets(g, -10.8, 8.4, brown, 7); triangles(g, -5, 4.4, red, 4, false); lines(g, [-4.6, -2.6], brown); })(g); g.e(0, -30, 4.2, 0.9, brown); }, 30],
        sides: [
            [function (g) { pot(bowl, -11.5, 11.5, '#c97642', function () { lines(g, [-10.4], brown); nets(g, -1.8, 7.6, cream, 5.4); lines(g, [-1.6], brown); })(g); g.e(0, -11.5, 13.4, 1.4, '#9a5227'); }, 28],
            [function (g) { g.l('M8 -14.6c6 -1 5.4 -9.6 -4.6 -8', '#b4622f', 1.6); pot(jug, -24, 24, '#d9905a', function () { lines(g, [-22, -17.6], brown); triangles(g, -11.6, 5, brown, 3.8, true); lines(g, [-11.2], cream); nets(g, -3.8, 6.6, cream, 5); lines(g, [-3], brown); })(g); g.e(0, -24, 3, 0.7, brown); }, 23],
            [function (g) { pot('M-11 -16c0 -1 0.6 -1.4 1.4 -1.4h19.2c0.8 0 1.4 0.4 1.4 1.4c1.6 6 0 12 -4 16h-14c-4 -4 -5.6 -10 -4 -16z', -17, 17, cream, function () { lines(g, [-15.4], red); triangles(g, -8, 6.4, brown, 5.5, true); triangles(g, -7.6 + 5, 4.6, red, 5.5, false); lines(g, [-7.8, -1.9], brown); })(g); g.p('M-10.6 -17.2q10.6 -7 21.2 0z', '#d99b62'); g.p('M-7 -18.8q7 -3 14 0', null, brown, 0.6); g.c(0, -21.4, 1.5, brown); }, 25],
            [function (g) { g.l('M-7.4 -22c-6 -1 -6 7 -2 8.4M7.4 -22c6 -1 6 7 2 8.4', brown, 1.4); g.at(0, 0, 0.88, function () { pot(jar, -30, 30, '#b85f2e', function () { lines(g, [-27, -21], cream); nets(g, -12, 8, cream, 6); lines(g, [-11.4], cream); triangles(g, -4, 6.4, brown, 5, true); lines(g, [-3.4], cream); })(g); }); g.e(0, -26.4, 3.7, 0.8, '#6d3214'); }, 26]
        ]
    });

    /* ---------- Tafraout: pink rocks and almond trees in flower ---------- */
    function almond(g, x, base, k, seed) {
        const noise = kit.random(seed);
        g.at(x, base, k, function () {
            g.p('M-1.5 0c0.8 -5 -0.4 -8 -3.6 -12l1.2 -0.6c2 2 3 3.4 3.4 5c0.6 -3 0.4 -6 -0.4 -10l1.4 -0.2c0.8 3.6 1 6.6 0.8 9.4c1 -2.4 2.6 -4 5 -5.4l0.7 1c-3.6 3 -5 6.6 -5 12.8z', '#5a3a2c');
            [['#e79bb5', 90, 9.6], ['#f6c3d3', 110, 9], ['#fff0f4', 80, 8.4]].forEach(function (layer) {
                for (let i = 0; i < layer[1]; i++) { const a = noise() * 6.283, d = Math.sqrt(noise()) * layer[2]; g.c(Math.cos(a) * d * 1.12, -16.6 + Math.sin(a) * d * 0.78, 0.5 + noise() * 0.7, layer[0]); }
            });
            for (let i = 0; i < 16; i++) g.c((noise() - 0.5) * 17, -noise() * 0.9 + 0.2, 0.35, '#f3b7c9');
        });
    }
    trade({
        id: 'tafraout', group: 'amazigh', color: '#b5475f', second: '#2f7a78', paper: '#fff8f5', ink: '#42232b', head: '#5e2034', soft: '#8f3350',
        back: function (g, W, h, c, s) {
            const ctx = g.ctx, noise = kit.random(91);
            g.r(0, 0, W, h, kit.gradient(ctx, 0, 0, 0, h, [[0, '#bfe0ee'], [0.5, '#e6f2f4'], [1, '#fdeee4']]));
            kit.hill(ctx, [[0, h * 0.66], [W * 0.14, h * 0.5], [W * 0.3, h * 0.6], [W * 0.46, h * 0.49], [W * 0.62, h * 0.6], [W * 0.8, h * 0.47], [W, h * 0.6]], h, '#d9a79c');
            // Granite: rounded blocks piled up, light on the left
            function rock(x, y, rx, ry, color) { g.e(x, y, rx, ry, mix(color, '#7a2f22', 0.28), 0.1); g.e(x - rx * 0.1, y - ry * 0.08, rx * 0.88, ry * 0.88, color, 0.1); g.e(x - rx * 0.32, y - ry * 0.36, rx * 0.42, ry * 0.3, mix(color, '#ffffff', 0.28), -0.2); }
            const tones = ['#dd9079', '#e3a088', '#d3816c', '#e8ab93'];
            for (let layer = 0; layer < 3; layer++) for (let x = -4; x < W + 8;) { const r = (7 + noise() * 7) * s * (1 - layer * 0.12), y = h * (0.66 + layer * 0.085) - noise() * 5 * s; rock(x, y, r, r * (0.72 + noise() * 0.25), tones[Math.floor(noise() * 4)]); x += r * 1.45; }
            kit.hill(ctx, [[0, h * 0.84], [W * 0.25, h * 0.8], [W * 0.5, h * 0.835], [W * 0.75, h * 0.8], [W, h * 0.84]], h, '#c9b277');
            // The village: pink houses, white frames around the windows
            function house(x, base, w, height, color) {
                g.r(x, base - height, w, height, color); g.r(x + w * 0.78, base - height, w * 0.22, height, 'rgba(90,25,20,.12)'); g.r(x - 0.4 * s, base - height - 1.1 * s, w + 0.8 * s, 1.2 * s, '#fbeee6');
                for (let i = 0; i < 4; i++) g.p('M' + (x + w * (i + 0.12) / 4) + ' ' + (base - height - 1 * s) + 'l' + w * 0.095 + ' ' + -1.7 * s + 'l' + w * 0.095 + ' ' + 1.7 * s + 'z', '#fbeee6');
                const count = Math.max(2, Math.round(w / (5.6 * s)));
                for (let i = 0; i < count; i++) { const wx = x + w * (i + 0.5) / count; g.r(wx - 1.6 * s, base - height * 0.78, 3.2 * s, 4.2 * s, '#fff7f0'); g.r(wx - 1 * s, base - height * 0.78 + 0.7 * s, 2 * s, 2.8 * s, i % 2 ? '#2f7a78' : '#3f6f95'); }
            }
            const m = W / 2, base = h * 0.86;
            [[-46, 0.835, 17, 14, '#d77f78'], [22, 0.835, 18, 13, '#d77f78'], [-30, 0.85, 19, 18, '#e08d80'], [8, 0.86, 20, 16, '#e59a8a'], [-13, 0.87, 22, 21, '#cf6f6c']].forEach(function (b) { house(m + b[0] * s, h * b[1], b[2] * s, b[3] * s, b[4]); });
            kit.door(ctx, m - 5 * s, 6 * s, h * 0.87, 8 * s, '#2f7a78', '#fff7f0');
            kit.hill(ctx, [[0, base], [W * 0.3, h * 0.875], [W * 0.5, h * 0.87], [W * 0.7, h * 0.875], [W, base]], h + 1, '#a8b56a');
            for (let i = 0; i < 90; i++) g.c(noise() * W, h * (0.9 + noise() * 0.09), 0.35 + noise() * 0.4, ['#f6c3d3', '#e79bb5', '#ffffff'][i % 3]);
            const trees = Math.round((W / 2 - 26 * s) / (19 * s));
            for (let i = 0; i < trees; i++) [0, 1].forEach(function (right) { const x = (9 + i * 19) * s; almond(g, right ? W - x : x, h * (0.955 - (i % 2) * 0.03), s * (1.08 - (i % 2) * 0.16), 5 + i * 2 + right); });
        },
        middle: null, sides: []
    });

    /* ---------- Argan trees of the Souss, with their goats ---------- */
    function goat(color, dots) {
        return function (g) {
            const dim = mix(color, '#000000', 0.25);
            g.p('M-6 -6l-0.6 6h1.4l1 -5.6zM5.4 -6.4l1 6.4h1.4l-0.4 -7z', dim);
            g.p('M-4.6 -6l0.4 6h1.4l0.4 -5.4zM3.4 -6l0 6h1.4l0.8 -6z', color);
            g.p('M-8 -11.4c1.6 -1.6 12 -1.4 14 -0.4l2.6 -4.4c0.8 -1.2 2 -1.6 3.2 -1.2l3.6 1.8c0.8 0.6 0.4 1.6 -0.4 1.8l-3 0.4l-2.4 5.4c-0.8 2 -2 2.8 -3.8 2.8h-10.6c-2.4 0 -3.4 -1 -3.8 -2.6c-0.4 -1.4 -0.2 -2.8 0.6 -3.6z', color);
            g.p('M-8 -11.4l-2.4 -1.8l0.2 2.4z', dim); g.p('M9.6 -17l-3.6 -1l3 2.4z', dim);
            g.l('M10 -17.2c-0.4 -3 -2.4 -4.4 -4.6 -4.6M11 -17.4c0.2 -3 -1 -4.8 -3 -5.6', '#6b5a45', 0.8); g.l('M13.4 -13.6l-0.6 2.4', dim, 0.7); g.c(11.8, -15.6, 0.4, '#20160f');
            if (dots) { g.e(-3, -9.4, 2.4, 1.6, dots); g.e(3, -10, 1.6, 1.2, dots); }
        };
    }
    function argan(goats, seed) {
        return function (g) {
            const noise = kit.random(seed), bark = '#6a4a33';
            g.at(0, 0, 0.84, function () {
            g.p('M-2.6 0c1.4 -4.4 0.6 -7.6 -1.6 -10.4c-3 -3 -7 -4.6 -11 -6l0.6 -1.6c5 0.8 8.6 2 11.6 4.4c0.4 -3 -0.4 -6 -2.4 -9.4l1.6 -0.6c2.2 3 3.4 6 3.6 9.4c1.6 -3.6 4.4 -6.4 9 -8.6l1 1.4c-4.6 3 -7 6.4 -7.4 10.6c-0.4 4 0 7.4 1.4 10.8z', bark);
            [['#5e7a34', 120, 1], ['#7c9a45', 120, 0.92], ['#98b45c', 70, 0.82]].forEach(function (layer) {
                for (let i = 0; i < layer[1]; i++) { const a = noise() * 6.283, d = Math.sqrt(noise()) * layer[2]; g.c(Math.cos(a) * d * 19, -23.5 + Math.sin(a) * d * 7.4, 0.8 + noise() * 1.1, layer[0]); }
            });
            for (let i = 0; i < 16; i++) g.c((noise() - 0.5) * 33, -23 + (noise() - 0.5) * 11, 0.6, '#e0b03a');
            goats.forEach(function (one) { g.at(one[0], one[1], 0.62, one[2], one[3]); });
            });
        };
    }
    const pale = goat('#efe3cf', '#a8703f'), black = goat('#4a3a30'), tan = goat('#b9793f', '#f0dfc3');
    trade({
        id: 'argan', group: 'amazigh', color: '#6d7a1c', second: '#a8561a', paper: '#fcfbf0', ink: '#33301a', head: '#4a3f12', soft: '#7a6a1f', base: 0.93,
        back: function (g, W, h, c, s) {
            const ctx = g.ctx, noise = kit.random(57);
            g.r(0, 0, W, h, kit.gradient(ctx, 0, 0, 0, h, [[0, '#f9e4ad'], [0.5, '#fcf0cf'], [1, '#fbe6b8']]));
            g.c(W * 0.5, h * 0.44, 11 * s, 'rgba(255,252,235,.8)');
            kit.hill(ctx, [[0, h * 0.62], [W * 0.2, h * 0.53], [W * 0.36, h * 0.6], [W * 0.55, h * 0.52], [W * 0.75, h * 0.61], [W, h * 0.53]], h, '#d9bd8a');
            kit.hill(ctx, [[0, h * 0.72], [W * 0.25, h * 0.67], [W * 0.5, h * 0.71], [W * 0.75, h * 0.66], [W, h * 0.72]], h, '#d0a566');
            for (let i = 0; i < W / (6 * s); i++) { const x = noise() * W, y = h * (0.7 + noise() * 0.1); g.r(x - 0.2 * s, y, 0.5 * s, 2 * s, '#7a5a3a'); g.e(x, y - 0.6 * s, 2.6 * s, 1.5 * s, i % 2 ? '#7d9448' : '#8fa556'); }
            kit.hill(ctx, [[0, h * 0.86], [W * 0.3, h * 0.83], [W * 0.6, h * 0.855], [W, h * 0.83]], h + 1, '#c08a4a');
            for (let i = 0; i < 80; i++) g.r(noise() * W, h * (0.89 + noise() * 0.1), 1 + noise() * 3, 0.25, 'rgba(90,50,15,.25)');
        },
        middle: [argan([[-10, -23, pale], [1.5, -26, black], [12, -22, tan, true]], 3), 35],
        sides: [
            [tan, 25], [argan([[-6, -25, pale, true], [8, -24, black]], 11), 35],
            [function (g) { g.p('M-3.6 0h7.2c1 0 1.4 -0.6 1.4 -1.4v-11c0 -2.4 -3 -2.8 -3 -5.2v-2.4h-4v2.4c0 2.4 -3 2.8 -3 5.2v11c0 0.8 0.4 1.4 1.4 1.4z', '#e0a52c'); g.r(-2.4, -22.6, 4.8, 2.8, '#7a4a22', 0.6); g.r(-5, -11, 10, 6.6, '#fdf6e0'); g.e(0, -7.7, 1.5, 2.3, '#7c8f2c', 0.5); g.r(-4.1, -14, 1, 11.6, 'rgba(255,255,255,.4)', 0.5); [[8, -1.2], [11, -1.1], [9.6, -3]].forEach(function (n) { g.e(n[0], n[1], 1.7, 1.2, '#a86a2c', 0.4); g.e(n[0] - 0.4, n[1] - 0.4, 0.6, 0.35, '#d9a062', 0.4); }); }, 19],
            [pale, 25], [argan([[-10, -23.4, tan], [6, -25.6, pale]], 19), 35], [black, 25]
        ]
    });
}());
