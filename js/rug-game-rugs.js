/* The rugs of the rug puzzle: 20 designs of our own, each inspired by the style of one region of Morocco, and a last one made of all the others.
   Every rug is woven in code, knot by knot, on a loom of 72 by 108 knots. Names and short texts: _data/rug_game.yml.
   RugGameRugs gives { list, W, H, weave(id) → { knots, colors, texture }, own(choice), draw(canvas, rug, size), ... } */
(function () {
    'use strict';

    const W = 72, H = 108, MID = (W - 1) / 2, HALF = (H - 1) / 2;
    // Always the same numbers for the same seed: a rug never changes
    function dice(seed) {
        let state = seed * 7919 + 13;
        const next = function () { state = state * 16807 % 2147483647; return state / 2147483647; };
        next(); next();
        next.pick = function (list) { return list[Math.floor(next() * list.length)]; };
        next.whole = function (from, to) { return from + Math.floor(next() * (to - from + 1)); };
        return next;
    }

    /* ---------- Signs woven in the rugs. # + o: first, second and third colour ---------- */
    const SIGNS = {
        yaz: ['#..#..#', '#..#..#', '##.#.##', '.#####.', '...#...', '.#####.', '##.#.##', '#..#..#', '#..#..#'],
        bird: ['.........##..', '........####.', '........#o###', '........###..', '#......####..', '##....#####..', '#####++####..', '.###++++###..', '..##+++###...', '...######....', '.....#.#.....', '....##.##....'],
        dragon: ['...........#.#...', '..##.......####..', '.#..#.....##o###.', '#...#.....###..##', '#..#..#.#.##.###.', '.#...######......', '..#.########.....', '...#########.....', '....##++####.....', '....##++###......', '....##...##......', '....#....#.......', '...##...##.......'],
        camel: ['............##.', '...........####', '......##...##..', '.....####..#...', '....######.#...', '...########....', '..#+++++###....', '..#########....', '..#.#...#.#....', '..#.#...#.#....', '..#.#...#.#....'],
        hand: ['..#.#.#..', '..#.#.#..', '#.#.#.#.#', '#.#####.#', '#.##o##.#', '#.#o+o#.#', '.###o###.', '..#####..', '...###...'],
        palm: ['.##...##.', '#..#.#..#', '..#####..', '##..#..##', '#..###..#', '....#....', '....#....', '....#....', '...###...'],
        comb: ['#.#.#.#', '#.#.#.#', '#.#.#.#', '#######', '.#+#+#.', '..###..', '...#...'],
        spider: ['#...#...#', '.#.###.#.', '..#####..', '####o####', '..#####..', '.#.###.#.', '#...#...#'],
        teapot: ['.....#.....', '....###....', '..#######..', '.#########.', '##+++++++##', '#.#######.#', '#.#######..', '..#######..', '...#####...'],
        scorpion: ['..###....', '.#...#...', '.#.......', '.##......', '..###....', '#.####.#.', '.######..', '#.####.#.', '..#..#...', '.##..##..'],
        goat: ['.........#.#', '..........##', '.........###', '#.......##..', '.#########..', '.########...', '.#.#..#.#...', '.#.#..#.#...'],
        key: ['.###...', '#...#..', '#...#..', '.###...', '..#....', '..#....', '..###..', '..#....', '..##...'],
        eye: ['...#####...', '.##+++++##.', '#++##o##++#', '.##+++++##.', '...#####...'],
        kasbah: ['#.#.....#.#', '###.....###', '#o#.#.#.#o#', '###########', '#++#+++#++#', '####+++####', '####+++####'],
        knot: ['#...#', '.#.#.', '..#..', '.#.#.', '#...#'],
        ladder: ['#...#', '#####', '#...#', '#####', '#...#', '#####', '#...#'],
        drop: ['..#..', '.###.', '##+##', '##+##', '.###.']
    };

    function Loom(colors) {
        const knots = new Uint8Array(W * H), loom = { knots: knots, colors: colors };
        loom.get = function (x, y) { return knots[y * W + x]; };
        loom.set = function (x, y, c) { x = Math.round(x); y = Math.round(y); if (c !== undefined && c !== null && x >= 0 && y >= 0 && x < W && y < H) knots[y * W + x] = c; };
        // draw(x, y, colour already there) gives a colour or nothing
        loom.each = function (draw) { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) loom.set(x, y, draw(x, y, knots[y * W + x])); };
        loom.rect = function (x, y, w, h, c) { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) loom.set(i, j, c); };
        loom.frame = function (from, thick, c) { loom.each(function (x, y) { const d = Math.min(x, y, W - 1 - x, H - 1 - y); return d >= from && d < from + thick ? c : undefined; }); };
        // A border: pattern(along, depth) gives a colour. Both sides start from the middle so that the corners look alike
        loom.border = function (from, thick, pattern) {
            loom.each(function (x, y) {
                const dx = Math.min(x, W - 1 - x), dy = Math.min(y, H - 1 - y), d = Math.min(dx, dy);
                if (d < from || d >= from + thick) return undefined;
                return pattern(Math.abs(dy <= dx ? x - MID : y - HALF) - 0.5, d - from, dy <= dx);
            });
        };
        // rings: colours from the outside to the middle, one ring each
        loom.diamond = function (cx, cy, rx, ry, rings, step) {
            loom.each(function (x, y) {
                const far = Math.abs(x - cx) / rx + Math.abs(y - cy) / ry;
                if (far > 1) return undefined;
                return rings[Math.min(rings.length - 1, Math.floor((1 - far) * rx / (step || 2)))];
            });
        };
        loom.round = function (cx, cy, r, c, inside) { loom.each(function (x, y) { const far = Math.hypot(x - cx, y - cy); return far <= r && far >= (inside || 0) ? c : undefined; }); };
        loom.flower = function (cx, cy, r, petals, rings, turn) {
            loom.each(function (x, y) {
                const far = Math.hypot(x - cx, y - cy), edge = r * (0.76 + 0.24 * Math.cos(petals * (Math.atan2(y - cy, x - cx) + (turn || 0))));
                return far <= edge ? rings[Math.min(rings.length - 1, Math.floor((1 - far / edge) * rings.length))] : undefined;
            });
        };
        loom.line = function (x0, y0, x1, y1, c, thick) { const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); for (let i = 0; i <= steps; i++) for (let t = 0; t < (thick || 1); t++) loom.set(x0 + (x1 - x0) * i / steps + t, y0 + (y1 - y0) * i / steps, c); };
        loom.sign = function (name, cx, cy, a, b, c, set) {
            const rows = SIGNS[name], o = set || {}, k = o.size || 1, w = rows.reduce(function (most, row) { return Math.max(most, row.length); }, 0);
            const left = Math.round(cx - w * k / 2), top = Math.round(cy - rows.length * k / 2);
            for (let j = 0; j < rows.length * k; j++) for (let i = 0; i < w * k; i++) { const sign = rows[Math.floor(j / k)][o.flip ? w - 1 - Math.floor(i / k) : Math.floor(i / k)]; loom.set(left + i, top + j, sign === '#' ? a : sign === '+' ? b : sign === 'o' ? c : undefined); }
        };
        loom.fibula = function (cx, cy, s, a, b, c) {
            loom.each(function (x, y) {
                const dx = Math.abs(x - cx), dy = y - cy, half = (s - dy) * 0.62;
                if (dy >= 0 && dy <= s && dx <= half) return dx > half - 2 || dy < 2 ? a : dy < s * 0.45 && dx < half * 0.45 ? c : b;
                const ring = Math.hypot(dx, dy + s * 0.36);
                return ring <= s * 0.36 && ring >= s * 0.2 ? a : undefined;
            });
            [-1, 0, 1].forEach(function (way) { loom.rect(Math.round(cx + way * s * 0.32), Math.round(cy + s * (way ? 0.62 : 1.02)), 1, 3, a); });
        };
        // The right side like the left one, the bottom like the top
        loom.mirror = function (across, down) { loom.each(function (x, y) { return loom.get(across && x > MID ? W - 1 - x : x, down && y > HALF ? H - 1 - y : y); }); };
        return loom;
    }
    const mod = function (value, by) { return (value % by + by) % by; };
    const wave = function (at, by) { return Math.abs(mod(at, by) - by / 2); };

    /* ---------- Bands with small patterns, used by the flat weaves. t: along, d: from the top of the band, h: its height ---------- */
    const BANDS = {
        plain: function (t, d, h, c) { return c[0]; },
        lines: function (t, d, h, c) { return c[d % 2 ? 1 : 0]; },
        teeth: function (t, d, h, c) { return wave(t, h * 1.4) * 1.42 > d ? c[1] : c[0]; },
        diamonds: function (t, d, h, c) { const side = wave(t, h + 1), deep = Math.abs(d - (h - 1) / 2), far = side + deep; return Math.max(side, deep) < 1.6 ? c[2] : far < h * 0.5 ? c[1] : c[0]; },
        zigzag: function (t, d, h, c) { const at = mod(d - wave(t, h * 1.6) * 0.9 + 60, h); return at < 2 ? c[1] : at < 3.5 ? c[2] : c[0]; },
        check: function (t, d, h, c) { return (Math.floor(t / 2) + Math.floor(d / 2)) % 2 ? c[1] : c[0]; },
        glass: function (t, d, h, c) { const at = mod(t, h + 3) - (h + 2) / 2; return Math.abs(at) <= Math.abs(d - (h - 1) / 2) ? c[1] : Math.abs(at) > h / 2 ? c[2] : c[0]; },
        dots: function (t, d, h, c) { return Math.abs(d - (h - 1) / 2) <= 1 && mod(t, 6) < 3 ? c[1] : c[0]; },
        combs: function (t, d, h, c) { return d < 2 || mod(t, 6) < 2 && d < h - 2 ? c[1] : mod(t, 6) > 2.5 && mod(t, 6) < 4.5 && d > h - 4 ? c[2] : c[0]; },
        steps: function (t, d, h, c) { const at = Math.floor(wave(t, 16) / 2) + Math.floor(d / 2); return at % 4 < 1 ? c[2] : at % 4 < 2 ? c[1] : c[0]; },
        eyes: function (t, d, h, c) { const side = wave(t, 14) * 0.62, deep = Math.abs(d - (h - 1) / 2) * 1.2, far = side + deep; return Math.max(side, deep) < 1.25 ? c[2] : far < 3.2 ? c[0] : far < 4.6 ? c[1] : c[0]; },
        arrows: function (t, d, h, c) { const at = mod(t + Math.abs(d - (h - 1) / 2) + 40, 9); return at < 3 ? c[1] : at < 5 ? c[2] : c[0]; }
    };
    function band(loom, y, h, name, colors, from) { for (let j = 0; j < h; j++) for (let x = from || 0; x < W - (from || 0); x++) loom.set(x, y + j, BANDS[name](Math.abs(x - MID) - 0.5, j, h, colors)); }

    /* ---------- The 20 rugs. Each has its colours, its weave and its way of being made ---------- */
    const RUGS = {
        // Middle Atlas: white wool, dark lozenges drawn by hand
        'beni-ouarain': { texture: 'pile', colors: ['#f1e8d5', '#3b2d26', '#e4d7bd', '#7a6350'], make: function (l, r) {
            l.each(function (x, y) { return r() > 0.93 ? 2 : 0; });
            l.each(function (x, y) { const lean = Math.sin(y * 0.11) * 1.3, a = mod(x + lean + y * 0.66 + 3, 24), b = mod(x + lean - y * 0.66 + 15, 24); return a < 1.6 || b < 1.6 || (a > 3.4 && a < 4.4) || (b > 3.4 && b < 4.4) ? 1 : undefined; });
            for (let row = 0; row < 7; row++) for (let i = 0; i < 4; i++) { const x = 11 + i * 24 - (row % 2 ? 12 : 0), y = 8 + row * 18; const kind = (row * 3 + i * 5) % 6; if (kind === 0) l.sign('knot', x, y, 1); else if (kind === 1) l.diamond(x, y, 3.4, 4, [1, 0, 1], 1.6); else if (kind === 2) l.sign('yaz', x, y, 3); else if (kind === 3) [-3, 0, 3].forEach(function (d) { l.rect(x + d, y - 1, 1, 3, 1); }); else if (kind === 4) l.sign('drop', x, y, 1, 0); else l.rect(x - 2, y, 6, 1, 3); }
        } },
        // Chefchaouen: the striped wool of the Jebala, in the blue of the town. Twelve bands, all different
        chefchaouen: { texture: 'flat', colors: ['#f4f3ec', '#1f4c98', '#4f98d8', '#a8d3ee', '#c8372d', '#e8a92f'], make: function (l) {
            [['teeth', [1, 0, 2]], ['dots', [3, 4, 1]], ['diamonds', [2, 0, 1]], ['lines', [1, 3]], ['eyes', [0, 1, 4]], ['zigzag', [2, 1, 0]], ['check', [3, 1]], ['glass', [1, 5, 2]], ['arrows', [0, 2, 4]], ['combs', [2, 0, 5]], ['steps', [0, 3, 1]], ['diamonds', [1, 5, 4]]].forEach(function (row, i) { band(l, i * 9, 9, row[0], row[1]); l.rect(0, i * 9, W, 1, 0); l.rect(0, i * 9 + 8, W, 1, i % 2 ? 2 : 1); });
        } },
        // Rabat: a red field, a great medallion in the middle, corners and many borders
        rabat: { texture: 'pile', colors: ['#a12a2c', '#20345f', '#f0e2c4', '#dca33c', '#4c7d58', '#dd8d7c', '#6d1a22'], make: function (l) {
            l.rect(0, 0, W, H, 0);
            l.frame(0, 1, 2); l.border(1, 8, function (t, d) { const far = Math.hypot(wave(t, 11), d - 3.5); return far < 1.3 ? 3 : far < 2.7 ? 2 : far < 3.8 ? 0 : 1; });
            l.frame(9, 1, 2); l.border(10, 4, function (t, d) { return wave(t, 8) > d ? 3 : 4; }); l.frame(14, 1, 2); l.frame(15, 1, 1);
            l.each(function (x, y, c) { return c === 0 && Math.min(x, W - 1 - x) > 15 && mod(x, 6) === 2 && mod(y + (mod(x, 12) > 6 ? 3 : 0), 6) === 2 ? 5 : undefined; });
            [[16, 16], [W - 17, 16], [16, H - 17], [W - 17, H - 17]].forEach(function (at) { l.each(function (x, y) { const far = Math.abs(x - at[0]) + Math.abs(y - at[1]); return Math.min(x, W - 1 - x) > 15 && Math.min(y, H - 1 - y) > 15 && far < 17 ? far > 15 ? 2 : far > 12 ? 1 : far > 10 ? 3 : far > 5 ? 4 : 2 : undefined; }); });
            l.each(function (x, y) { const dx = Math.abs(x - MID), dy = Math.abs(y - HALF), far = Math.max(dx + dy * 0.74, dx * 1.36, dy * 1.02) + Math.cos(Math.atan2(dy, dx) * 8) * 1.2; return far > 25 ? undefined : far > 23.4 ? 2 : far > 20 ? 1 : far > 18.4 ? 3 : far > 13.5 ? mod(Math.floor(dx + dy), 4) < 2 ? 4 : 6 : far > 12 ? 2 : far > 7.5 ? 0 : undefined; });
            l.flower(MID, HALF, 9, 8, [2, 3, 1, 2]);
            [18, H - 19].forEach(function (y) { l.sign('palm', MID, y + (y < 50 ? 4 : -4), 3, 2, 2); });
        } },
        // Souss: the silver brooches of the south, with their green and yellow enamel and their coral
        souss: { texture: 'pile', colors: ['#251b1f', '#e6e8ee', '#2f9a6c', '#f2c12e', '#d9432b', '#9aa0b0'], make: function (l) {
            l.rect(0, 0, W, H, 0); l.border(0, 6, function (t, d) { return wave(t, 12) > d ? 4 : d === 5 ? 1 : 3; }); l.frame(7, 1, 1); l.border(8, 3, function (t, d) { return mod(t, 6) < 3 ? 2 : d === 1 ? 3 : 0; });
            [[21, 27], [50, 27], [21, 76], [50, 76]].forEach(function (at, i) { l.fibula(at[0], at[1], 17, 1, i % 3 ? 2 : 3, 4); });
            l.line(23, 20, 48, 20, 5); for (let i = 0; i < 9; i++) l.rect(24 + i * 3, 21 + Math.round(3.4 * Math.sin((i + 0.5) / 9 * Math.PI)), 2, 2, i % 2 ? 1 : 4);
            l.diamond(MID, HALF + 3, 22, 9, [1, 4, 3, 0], 3); l.sign('yaz', MID + 0.5, HALF + 3, 1);
            [[14, 57], [57, 57]].forEach(function (at) { l.sign('drop', at[0], at[1], 3, 4); });
            [[MID, 33], [MID, 82]].forEach(function (at) { l.sign('spider', at[0] + 0.5, at[1], 5, 1, 4); });
        } },
        // Fès: embroidery in one colour, very fine, the same on both sides
        fes: { texture: 'cross', colors: ['#f5efe0', '#2a4384', '#7f97c8', '#dfe4ee'], make: function (l) {
            l.rect(0, 0, W, H, 0); l.frame(1, 1, 1); l.border(3, 6, function (t, d) { const at = wave(t, 12); return at + d < 2 || Math.abs(at - d) < 0.8 ? 1 : at > d + 2 ? 2 : 0; }); l.frame(10, 1, 1); l.frame(12, 1, 2);
            l.each(function (x, y) {
                if (Math.min(x, W - 1 - x) < 14 || Math.min(y, H - 1 - y) < 14) return undefined;
                const u = Math.abs(mod(x - MID + 11, 22) - 11), v = Math.abs(mod(y - HALF + 10, 20) - 10), star = Math.min(Math.max(u, v), (u + v) * 0.72);
                if (star < 1.5) return 1;
                if (star < 3) return 0;
                if (star < 4.4) return 1;
                if (star < 5.6) return mod(x + y, 2) ? 2 : 0;
                if (star < 6.8) return 1;
                return Math.abs(u - v) < 1 && u > 7 ? 1 : u > 9.5 || v > 8.6 ? mod(Math.floor(x) + Math.floor(y), 3) === 0 ? 2 : 3 : 0;
            });
        } },
        // Sahara: mats of reeds and leather, with lozenges
        sahara: { texture: 'reed', colors: ['#d3a868', '#3e2619', '#a93d25', '#b98a4a', '#2f6a50', '#f0ddb4'], make: function (l) {
            l.each(function (x, y) { return y % 6 === 5 ? 3 : 0; });
            [[0, 1], [H - 14, -1]].forEach(function (side) { band(l, side[0], 5, 'check', [1, 2]); band(l, side[0] + 5, 4, 'plain', [1]); band(l, side[0] + 9, 5, 'teeth', side[1] > 0 ? [0, 1] : [1, 0]); });
            l.each(function (x, y) { const dx = Math.floor(Math.abs(x - MID) / 2) * 2, dy = Math.floor(Math.abs(y - HALF) / 2) * 2, far = dx + dy * 0.78; return y < 16 || y > H - 17 || far > 34 ? undefined : far > 31 ? 1 : far > 27 ? 0 : far > 23 ? 2 : far > 21 ? 5 : far > 13 ? 1 : far > 11 ? 5 : far > 6 ? 4 : far > 3 ? 5 : 2; });
            [[9, 26], [62, 26], [9, 81], [62, 81]].forEach(function (at) { l.diamond(at[0], at[1], 8, 9, [1, 5, 2, 1], 2); l.sign('knot', at[0], at[1], 5); });
            [[MID, 20], [MID, H - 21]].forEach(function (at) { for (let i = -3; i < 4; i++) l.rect(Math.round(at[0] + i * 5), at[1] - 1, 2, 4, i % 2 ? 2 : 1); });
            [[5, 47], [66, 47], [5, 54], [66, 54], [5, 61], [66, 61]].forEach(function (at) { l.sign('knot', at[0], at[1], 1); });
        } },
        // Azemmour: birds face to face with a vase, left in white on a red ground
        azemmour: { texture: 'cross', colors: ['#a4262b', '#f6eddb', '#d9807c'], make: function (l) {
            l.rect(0, 0, W, H, 0); l.frame(0, 1, 1); l.border(2, 4, function (t, d) { return mod(t + (d < 2 ? 0 : 3), 6) < 3 ? 1 : 0; }); l.frame(7, 1, 1);
            const vase = function (cy) {
                l.each(function (x, y) { const dx = Math.abs(x - MID), dy = y - cy; if (dy > 4 && dy < 14) { const wide = dy < 6 ? 5 : dy < 11 ? 7 - Math.abs(dy - 8) * 0.6 : dy < 12.5 ? 2 : 5; if (dx < wide) return dy === 8 && mod(Math.floor(dx), 2) ? 0 : dy === 10 ? 2 : 1; } if (dy <= 4 && dy > -14 && dx < 1) return 1; return undefined; });
                [[-7.5, -4, 4.2], [-10.5, 3.5, 3], [0, -11, 4.2]].forEach(function (f) { l.flower(MID + f[0], cy + f[1], f[2], 6, [1, 1, 0, 2]); l.flower(MID - f[0], cy + f[1], f[2], 6, [1, 1, 0, 2]); });
            };
            [23, 62].forEach(function (cy, i) { vase(cy); l.sign(i ? 'dragon' : 'bird', i ? 16 : 15, cy + 1, 1, 2, 0); });
            [[38, 0], [77, 1]].forEach(function (row) { l.rect(8, row[0], W - 16, 1, 1); l.rect(8, row[0] + 6, W - 16, 1, 1); for (let x = 9; x < W - 9; x++) for (let d = 0; d < 5; d++) if (wave(Math.abs(x - MID), 9) + Math.abs(d - 2) < 2.4) l.set(x, row[0] + 1 + d, d === 2 && wave(Math.abs(x - MID), 9) < 1 ? 0 : 1); });
            l.sign('bird', 18, 93, 1, 2, 0); l.flower(MID, 93.5, 8, 8, [1, 1, 0, 1, 2]);
            l.mirror(true, false);
        } },
        // Tétouan: a garden of silk flowers, yellow and raspberry
        tetouan: { texture: 'cross', colors: ['#faf3e4', '#f2b42c', '#c4265e', '#3f8d5a', '#6c4d97', '#ec7a30', '#f5a9bf'], make: function (l) {
            l.rect(0, 0, W, H, 0); l.frame(0, 2, 2); l.border(3, 7, function (t, d) { const far = Math.hypot(wave(t, 14), d - 3); return far < 1.2 ? 1 : far < 3.2 ? 2 : Math.abs(d - 3 - Math.sin(t * 0.45) * 2.4) < 0.7 ? 3 : 0; }); l.frame(11, 1, 1);
            const stem = function (x0, y0, x1, y1, bend) { for (let i = 0; i <= 60; i++) { const t = i / 60, x = x0 + (x1 - x0) * t + Math.sin(t * Math.PI) * bend, y = y0 + (y1 - y0) * t; l.set(x, y, 3); l.set(x + 1, y, 3); if (i % 13 === 7) l.diamond(x + (bend > 0 ? 3 : -3), y, 3, 1.8, [3]); } };
            stem(MID, 88, MID, 26, 0); stem(MID, 84, 21, 62, -4); stem(MID, 70, 20, 42, -5); stem(MID, 52, 25, 24, -3);
            l.flower(21, 60, 8, 8, [2, 6, 2, 1]); l.flower(20, 40, 7.4, 6, [1, 5, 1, 2]); l.flower(25, 22, 6.4, 5, [4, 6, 4, 1]);
            l.mirror(true, false);
            l.flower(MID, 26, 11, 10, [1, 5, 2, 6, 1]); l.flower(MID, 52, 9, 8, [2, 6, 0, 2, 1]);
            l.each(function (x, y) { const dx = Math.abs(x - MID), dy = y - 82; if (dy < 0 || dy > 14) return undefined; const wide = dy < 2 ? 9 : dy < 11 ? 11 - Math.pow((dy - 5) / 4, 2) * 1.6 : dy < 12 ? 4 : 8; return dx < wide ? dy < 2 || dy > 11 ? 1 : dy === 6 || dy === 7 ? mod(Math.floor(dx), 4) < 2 ? 1 : 5 : 4 : undefined; });
            [[17, 90], [W - 18, 90]].forEach(function (at) { l.flower(at[0], at[1], 5, 5, [5, 1, 2]); }); [[17, 76], [W - 18, 76]].forEach(function (at) { l.diamond(at[0], at[1], 3, 4, [2, 1], 2); });
        } },
        // Oujda and the east: the finesse of the Persian and Turkish rugs
        oujda: { texture: 'pile', colors: ['#74202f', '#1c274f', '#efe0c0', '#cfa24b', '#7d8a45', '#cf8f86'], make: function (l) {
            l.rect(0, 0, W, H, 0); l.frame(0, 1, 1); l.border(1, 3, function (t, d) { return mod(t, 4) < 2 && d === 1 ? 2 : 1; });
            l.border(4, 7, function (t, d) { const far = Math.hypot(wave(t, 13), d - 3), leaf = Math.hypot(wave(t + 6.5, 13) - 1, (d - 3) * 1.5); return far < 1.2 ? 0 : far < 2.6 ? 3 : far < 3.3 ? 2 : leaf < 2.4 ? 4 : 2; }); l.frame(11, 1, 1); l.border(12, 2, function (t) { return mod(t, 5) < 2 ? 5 : 3; });
            for (let row = 0; row < 4; row++) for (let i = 0; i < 2; i++) {
                const cx = 25 + i * 21.5 - 0.5, cy = 26 + row * 18.7;
                l.each(function (x, y) { const dx = Math.abs(x - cx), dy = Math.abs(y - cy), far = Math.max(dx * 0.94, dy * 1.14, (dx + dy) * 0.76); if (far > 9) return undefined; if (far > 8) return 2; if (far > 7) return 1; const other = (x < cx) === (y < cy); if (far > 5.4) return other ? 3 : 5; if (far > 4) return 1; return far > 2.4 ? other ? 2 : 4 : far > 1 ? 0 : 2; });
            }
            for (let row = 0; row < 5; row++) [14 + 2, MID, W - 17].forEach(function (x) { l.diamond(x, 16.6 + row * 18.7, 3.4, 3.6, [3, 1, 2], 1.5); });
        } },
        // Tata: henna painted on yellow wool, a sun and the arches of the houses
        tata: { texture: 'flat', colors: ['#f0b323', '#7b2d14', '#c23c22', '#3b170d', '#f8d873'], make: function (l, r) {
            l.each(function (x, y) { return Math.sin(x * 0.19 + y * 0.07) + Math.sin(y * 0.16) > 1.2 ? 4 : 0; });
            l.rect(0, 0, W, 5, 1); l.rect(0, H - 5, W, 5, 1); for (let x = 2; x < W; x += 5) { l.rect(x, 2, 2, 2, 0); l.rect(x, H - 4, 2, 2, 0); l.rect(x, 6, 2, 4 + x % 3, 2); }
            l.round(MID, 38, 20, 1); l.round(MID, 38, 16.5, 0); l.round(MID, 38, 14, 2); l.round(MID, 38, 9.5, 4); l.round(MID, 38, 6.4, 3); l.round(MID, 38, 2.6, 0);
            for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12; l.line(MID + Math.cos(a) * 21.5, 38 + Math.sin(a) * 21.5, MID + Math.cos(a) * (i % 2 ? 24 : 27), 38 + Math.sin(a) * (i % 2 ? 24 : 27), i % 2 ? 2 : 1, 2); }
            for (let i = 0; i < 16; i++) { const a = (i + 0.5) * Math.PI / 8; l.rect(Math.round(MID + Math.cos(a) * 11.6), Math.round(38 + Math.sin(a) * 11.6), 2, 2, 0); }
            [[5, 14], [29, 14], [53, 14]].forEach(function (at, i) { const x0 = at[0], top = 72; l.each(function (x, y) { const dx = Math.abs(x - x0 - 6.5), dy = y - top; if (dy < 0 || dy > 26 || dx > 8) return undefined; const inside = dy > 9 ? dx < 5 : Math.hypot(dx, dy - 9) < 5; return dy < 2 ? 1 : inside ? i === 1 ? 2 : 3 : (dx > 6.6 || mod(dy, 4) < 1) ? 1 : 0; }); });
            [[7, 20], [64, 20], [7, 58], [64, 58]].forEach(function (at, i) { l.diamond(at[0], at[1], 4.4, 5.4, [i % 2 ? 2 : 1, 0, 3], 2); });
            for (let i = 0; i < 26; i++) l.rect(r.whole(2, W - 4), r.pick([67, 68, 69, 101]), 1, 1, 3);
        } },
        // Azilal: white wool and signs of all colours, put down like words in a letter
        azilal: { texture: 'pile', colors: ['#f4ecdc', '#e2447a', '#ee8433', '#2b80ba', '#38a05b', '#7c4b9f', '#f3c033', '#2c2424'], make: function (l, r) {
            l.each(function () { return 0; });
            l.line(8, 0, 4, 107, 7); for (let y = 2; y < H; y += 5) l.rect(Math.round(8 - y * 0.037) - 2, y, 6, 1, 1 + y % 6);
            [['hand', 20, 14, 1, 6, 3], ['eye', 42, 11, 3, 6, 7], ['ladder', 62, 14, 2], ['spider', 27, 32, 5, 6, 6], ['yaz', 46, 30, 4], ['key', 63, 36, 7], ['camel', 23, 52, 2, 1, 1], ['comb', 43, 49, 3, 6, 6], ['goat', 61, 56, 7], ['scorpion', 18, 72, 4], ['teapot', 38, 69, 1, 6, 6], ['palm', 60, 76, 4], ['bird', 22, 92, 3, 2, 6], ['yaz', 42, 90, 5], ['hand', 61, 96, 2, 3, 6]].forEach(function (s) { l.sign(s[0], s[1], s[2], s[3], s[4], s[5], { flip: s[1] > 50 }); });
            [[33, 22, 5], [53, 22, 1], [34, 41, 4], [53, 44, 6], [31, 80, 2], [51, 66, 3], [32, 103, 1], [51, 82, 6], [14, 38, 6], [12, 60, 1], [69, 66, 5], [12, 82, 3]].forEach(function (d, i) { l.diamond(d[0], d[1], 3 + i % 3, 3.4 + i % 2, [d[2], 0, d[2] % 6 + 1], 1.7); });
            for (let i = 0; i < 40; i++) l.set(r.whole(11, W - 2), r.whole(1, H - 2), r.whole(1, 7));
        } },
        // Taznakht: saffron yellow, stepped lozenges one inside the other, zigzags
        taznakht: { texture: 'pile', colors: ['#e9b53c', '#d8612b', '#a9291f', '#28537c', '#5d7c3c', '#f4e7c8', '#2a1b18'], make: function (l) {
            l.rect(0, 0, W, H, 0); l.border(0, 7, function (t, d) { return wave(t, 14) > d ? 2 : d > 5 ? 5 : 3; }); l.frame(7, 1, 6);
            l.each(function (x, y) { const dx = Math.abs(x - MID); if (y < 8 || y > H - 9 || dx > 27.6 || dx < 20.5) return undefined; const at = mod(dx + wave(y - HALF, 12), 8); return at < 2 ? 1 : at < 3.4 ? 5 : at < 5.4 ? 4 : undefined; });
            [22, HALF, H - 23].forEach(function (cy, i) { l.each(function (x, y) { const dx = Math.floor(Math.abs(x - MID) / 2) * 2, dy = Math.floor(Math.abs(y - cy) / 2) * 2, far = dx + dy * 1.32; return dx > 19 || far > 20 ? undefined : [i === 1 ? 5 : 6, i === 1 ? 6 : 5, 1, 3, 5, 2, 6][Math.min(6, Math.floor((20 - far) / 3))]; }); });
            [38, H - 39].forEach(function (y) { [MID - 13, MID + 13].forEach(function (x) { l.diamond(x, y, 4, 4, [2, 5], 2); }); l.sign('knot', MID, y, 6); });
        } },
        // Boucherouite: old clothes cut in strips and knotted again
        boucherouite: { texture: 'rag', colors: ['#e84a5f', '#ffb32e', '#2ab7a9', '#36508f', '#f6f0e2', '#8e44a0', '#7dc24b', '#ff7f3f', '#262032', '#f5a3c0'], make: function (l, r) {
            const spots = [[18, 16], [54, 13], [36, 40], [10, 52], [62, 50], [24, 74], [55, 80], [14, 100], [42, 103]], rings = spots.map(function () { return Array.from({ length: 14 }, function () { return r.whole(0, 9); }); });
            l.each(function (x, y) {
                const i = Math.floor(x / 3) * 3 + 1, j = Math.floor(y / 3) * 3 + 1;
                let best = 0, near = 1e9;
                spots.forEach(function (at, n) { const far = Math.abs(i - at[0]) + Math.abs(j - at[1]) * 0.9; if (far < near) { near = far; best = n; } });
                const ring = Math.floor(near / 3.4), odd = mod(i * 7 + j * 13 + best * 5, 17);
                return odd === 3 ? 4 : odd === 11 ? (rings[best][ring] + 3) % 10 : rings[best][ring];
            });
        } },
        // Zemmour (Khémisset): red, rows of small patterns, very regular
        zemmour: { texture: 'flat', colors: ['#96202a', '#f2e6cd', '#241a1c', '#e38a2f', '#3d6b4c', '#5c1019'], make: function (l) {
            const rows = [['teeth', [0, 1, 2]], ['diamonds', [2, 1, 3]], ['check', [0, 2]], ['glass', [0, 1, 5]], ['eyes', [2, 3, 1]], ['arrows', [0, 1, 2]], ['diamonds', [0, 3, 1]], ['zigzag', [5, 1, 3]], ['combs', [0, 1, 4]], ['steps', [0, 2, 1]], ['glass', [2, 3, 0]], ['teeth', [2, 1, 0]]];
            rows.forEach(function (row, i) { band(l, i * 9, 9, row[0], row[1]); l.rect(0, i * 9, W, 1, i % 3 ? 0 : 4); l.rect(0, i * 9 + 8, W, 1, i % 2 ? 3 : 2); });
        } },
        // Boujad: pink, orange and purple, large free shapes
        boujad: { texture: 'pile', colors: ['#e58f8c', '#ec7c3b', '#7c3f78', '#c63c6e', '#f6e3cf', '#f3b06a', '#4b2748'], make: function (l, r) {
            l.each(function (x, y) { return Math.sin(y * 0.08 + x * 0.02) > 0.35 ? 5 : 0; });
            const place = [[17, 18, 15, 17], [52, 26, 17, 15], [22, 54, 18, 15], [57, 62, 13, 19], [17, 90, 14, 16], [49, 94, 19, 13]];
            const paint = [[3, 4, 1, 2], [2, 1, 4, 3], [1, 3, 6, 4], [6, 5, 3, 4], [2, 4, 3, 1], [3, 1, 4, 6]];
            place.forEach(function (at, i) { l.each(function (x, y) { const dx = Math.abs(x - at[0] + Math.sin(y * 0.4) * 0.8), dy = Math.abs(y - at[1]), far = dx / at[2] + dy / at[3]; if (far > 1) return undefined; const ring = Math.floor((1 - far) * at[2] / 2.8); return x < at[0] || ring % 2 ? paint[i][ring % 4] : paint[i][(ring + 1) % 4]; }); });
            [[35, 5], [68, 8], [4, 38], [37, 39], [38, 74], [68, 42], [3, 70], [34, 80], [68, 84], [33, 104]].forEach(function (at, i) { const s = 3 + i % 3; l.rect(at[0] - 1, at[1] - 1, s + 2, s + 2, 4); l.rect(at[0], at[1], s, s, [2, 3, 1, 6][i % 4]); });
        } },
        // Chichaoua: a wide red plain with a few signs that walk about
        chichaoua: { texture: 'pile', colors: ['#b5343b', '#a52c35', '#f1dfc0', '#2a1a1c', '#e6a13a', '#5f7f8f', '#c24a4a'], make: function (l) {
            l.each(function (x, y) { const tone = Math.sin(y * 0.21) + Math.sin(y * 0.067 + 2); return tone > 0.9 ? 6 : tone < -0.7 ? 1 : 0; });
            l.rect(0, 0, 3, H, 3); for (let y = 1; y < H; y += 7) l.rect(0, y, 3, 3, 4);
            for (let y = 6; y < 100; y++) l.rect(Math.round(12 + Math.sin(y * 0.36) * 3), y, 2, 1, y % 8 < 4 ? 3 : 2);
            l.sign('camel', 34, 16, 3, 4, 4, { size: 1 }); l.sign('camel', 55, 20, 2, 4, 4); l.sign('teapot', 60, 45, 4, 2, 2); l.sign('scorpion', 31, 38, 3); l.sign('comb', 26, 92, 2, 3, 3); l.sign('palm', 61, 92, 5); l.sign('hand', 45, 66, 2, 4, 3); l.sign('goat', 27, 66, 3); l.sign('key', 63, 70, 2); l.sign('drop', 45, 40, 4, 3); l.sign('yaz', 45, 95, 3);
            [[24, 25], [47, 7], [66, 32], [38, 52], [22, 80], [54, 81], [35, 81], [66, 57]].forEach(function (at, i) { for (let d = 0; d < 5; d++) l.rect(at[0] - d, at[1] + (i % 2 ? d : 4 - d), d * 2 + 1, 1, [2, 4, 3, 5][i % 4]); });
        } },
        // Glaoua (High Atlas): several weaves in one rug, flat stripes then bands of thick wool
        glaoua: { texture: 'mixed', colors: ['#201b1c', '#f1e8d3', '#eab42d', '#b92f29', '#2e609b', '#4b8456'], make: function (l) {
            for (let i = 0; i < 6; i++) {
                const y = i * 18, set = [[2, 3, 4], [1, 4, 3], [3, 2, 1], [2, 5, 3], [1, 3, 2], [4, 2, 1]][i];
                for (let j = 0; j < 9; j++) for (let x = 0; x < W; x++) { const at = mod(j + (i % 2 ? wave(x - MID, 12) : 6 - wave(x - MID, 8)), 6); l.set(x, y + j, i % 3 === 1 ? j % 3 ? 0 : 1 : at < 3 ? 0 : 1); }
                for (let j = 0; j < 9; j++) for (let x = 0; x < W; x++) { const far = wave(Math.abs(x - MID), 18 - i % 3 * 3) * 0.62 + Math.abs(j - 4) * 1.05; l.set(x, y + 9 + j, j === 0 || j === 8 ? 0 : far < 1.4 ? set[2] : far < 3.1 ? 0 : far < 4.9 ? set[1] : set[0]); }
            }
        } },
        // Beni M'Guild: deep violet and red, the colours of a winter evening
        'beni-mguild': { texture: 'pile', colors: ['#592a60', '#8d2140', '#a57fb8', '#282d5c', '#e5823a', '#331a3c', '#c95a7a'], make: function (l) {
            l.each(function (x, y) {
                const dx = Math.abs(x - MID), u = mod(dx + y * 0.8 + 9, 24), v = mod(dx - y * 0.8 + 200, 24), far = Math.min(Math.min(u, 24 - u), Math.min(v, 24 - v)), warm = y / H + Math.sin(y * 0.5) * 0.04 > 0.5;
                return far < 1.3 ? 4 : far < 3 ? 5 : far < 5 ? warm ? 6 : 2 : far < 7.4 ? warm ? 1 : 0 : far < 9 ? 3 : 4;
            });
            l.border(0, 5, function (t, d) { return d === 4 ? 4 : mod(t + d, 6) < 3 ? 5 : 3; });
        } },
        // Siroua: the cloak called akhnif, brown wool with a great red eye that protects
        siroua: { texture: 'flat', colors: ['#3d2b23', '#e0562a', '#f0a13a', '#f3e6cc', '#b52c22', '#5b4335', '#1f1512'], make: function (l) {
            l.each(function (x, y) { return y % 12 === 6 && mod(x, 4) < 2 ? 5 : 0; });
            band(l, 0, 7, 'diamonds', [6, 3, 2]); band(l, 8, 5, 'teeth', [0, 1]); band(l, H - 7, 7, 'diamonds', [6, 3, 1]); band(l, H - 13, 5, 'check', [0, 2]);
            const eye = function (x, y) { const dx = Math.abs(x - MID) / 35.5, half = 29 * (1 - dx * dx); return Math.abs(y - 58) - half; };
            l.each(function (x, y) {
                const far = -eye(x, y), dx = Math.abs(x - MID) - 0.5;
                if (far < 0) return undefined;
                if (far < 2) return 3;
                if (far < 4) return 6;
                if (far < 10) return mod(dx + Math.floor(far), 6) < 3 ? 2 : 1;
                if (far < 11.4) return 3;
                if (far < 18) return wave(dx, 8) + mod(far, 7) < 4 ? 4 : 1;
                if (far < 19.4) return 6;
                return 1;
            });
            l.diamond(MID, 58, 9, 10, [3, 6, 2, 4, 3], 2);
            [[MID, 21], [MID, 92]].forEach(function (at) { l.sign('yaz', at[0], at[1], 2); }); [[12, 24], [W - 13, 24], [12, 90], [W - 13, 90]].forEach(function (at) { l.diamond(at[0], at[1], 5, 6, [3, 1, 6], 2); });
        } },
        // Rif: the triangles, nets and checks painted on the pottery of the north
        rif: { texture: 'cross', colors: ['#ecd7ae', '#b7552c', '#3b241b', '#d99a5a'], make: function (l) {
            l.rect(0, 0, W, H, 0); l.frame(0, 2, 2); l.frame(3, 1, 1);
            [[5, 5, 0], [38, 5, 1], [5, 38, 2], [38, 38, 3], [5, 71, 1], [38, 71, 0]].forEach(function (box) {
                const x0 = box[0], y0 = box[1];
                l.each(function (x, y) {
                    const i = x - x0, j = y - y0;
                    if (i < 0 || j < 0 || i > 28 || j > 31) return undefined;
                    if (i === 0 || j === 0 || i === 28 || j === 31) return 2;
                    const dx = Math.abs(i - 14), top = j < 16, d = top ? j : 31 - j, inside = dx < (box[2] % 2 ? d * 0.86 : 13.4 - d * 0.86);
                    if (box[2] === 3) return dx + Math.abs(j - 15.5) < 14 ? mod(i, 4) < 2 !== mod(j, 4) < 2 ? 2 : 0 : mod(i + j, 3) === 0 ? 1 : 0;
                    if (inside) return box[2] === 2 ? mod(i + j, 3) === 0 || mod(i - j, 3) === 0 ? 2 : 0 : Math.floor(d / 3) % 2 ? 1 : top ? 2 : 3;
                    return mod(j, 5) === 2 ? 1 : mod(i, 7) === 3 && mod(j, 5) === 4 ? 2 : 0;
                });
            });
            l.rect(35, 5, 2, 98, 1);
        } }
    };
    const LIST = Object.keys(RUGS);

    const woven = {};
    function weave(id) {
        if (woven[id]) return woven[id];
        if (id === 'maroc') return woven[id] = patchwork();
        const rug = RUGS[id], loom = Loom(rug.colors);
        rug.make(loom, dice(LIST.indexOf(id) + 1));
        return woven[id] = { id: id, knots: loom.knots, colors: rug.colors, texture: rug.texture };
    }
    // The last rug: a square of each of the others, sewn together
    function patchwork() {
        const colors = ['#f3e8d0', '#7c2418'], knots = new Uint8Array(W * H), index = {}, size = 18;
        const color = function (value) { if (index[value] === undefined) { index[value] = colors.length; colors.push(value); } return index[value]; };
        const order = LIST.slice();
        [5, 10, 13, 18].forEach(function (at) { order.splice(at, 0, null); });
        order.forEach(function (id, n) {
            const left = n % 4 * size, top = Math.floor(n / 4) * size, rug = id && weave(id), from = id === 'siroua' || id === 'tata' ? [27, id === 'tata' ? 29 : 49] : id === 'fes' ? [16, 33] : id === 'souss' ? [12, 18] : id === 'azemmour' ? [10, 14] : id === 'tetouan' ? [27, 17] : id === 'rif' ? [10, 12] : [27, 45];
            for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
                const seam = !i || !j || i === size - 1 || j === size - 1, far = Math.min(Math.max(Math.abs(i - 8.5), Math.abs(j - 8.5)), (Math.abs(i - 8.5) + Math.abs(j - 8.5)) * 0.72);
                knots[(top + j) * W + left + i] = seam ? (i + j) % 3 ? 0 : 1 : rug ? color(rug.colors[rug.knots[(from[1] + j) * W + from[0] + i]]) : far < 2 ? 0 : far < 6 ? color('#e8a92f') : far < 7.4 ? 0 : 1;
            }
        });
        return { id: 'maroc', knots: knots, colors: colors, texture: 'pile' };
    }

    /* ---------- The player's own rug: colours of a rug, a border, a field, a sign and a name ---------- */
    const FIELDS = {
        diamonds: function (l, c) { l.each(function (x, y) { const dx = Math.abs(x - MID), a = mod(dx + y * 0.75 + 4, 20), b = mod(dx - y * 0.75 + 200, 20), far = Math.min(a, b, 20 - a, 20 - b); return far < 1.2 ? c[1] : far < 3 ? c[2] : far > 8 ? c[3] : undefined; }); },
        medallion: function (l, c) { l.each(function (x, y) { const dx = Math.abs(x - MID), dy = Math.abs(y - HALF), far = Math.max(dx + dy * 0.72, dx * 1.3, dy) + Math.cos(Math.atan2(dy, dx) * 8); return far < 30 ? [c[1], c[2], c[0], c[3], c[1], c[0], c[2], c[0]][Math.floor((30 - far) / 4)] : mod(x, 8) === 3 && mod(y, 8) === 3 ? c[3] : undefined; }); },
        waves: function (l, c) { l.each(function (x, y) { const at = mod(y + wave(x - MID, 18), 18); return at < 3 ? c[1] : at < 5 ? c[3] : at < 9 ? c[2] : undefined; }); },
        stripes: function (l, c) { const names = ['teeth', 'diamonds', 'zigzag', 'glass', 'eyes', 'arrows']; for (let i = 0; i < 9; i++) band(l, i * 12 + 1, 10, names[i % 6], i % 2 ? [c[2], c[0], c[1]] : [c[0], c[1], c[3]]); },
        garden: function (l, c) { for (let row = 0; row < 5; row++) for (let i = 0; i < 3; i++) l.flower(16 + i * 19.6, 16 + row * 19, 7.4, [8, 6, 5][(row + i) % 3], [c[1 + (row + i) % 3], c[0], c[1 + (row + i + 1) % 3], c[2]]); },
        steps: function (l, c) { l.each(function (x, y) { const dx = Math.floor(Math.abs(x - MID) / 3), dy = Math.floor(Math.abs(mod(y, 54) - 26.5) / 3); return [c[1], c[0], c[2], c[0], c[3], c[1]][mod(dx + dy, 6)]; }); }
    };
    const BORDERS = {
        teeth: function (l, c) { l.border(0, 7, function (t, d) { return wave(t, 14) > d ? c[1] : c[2]; }); l.frame(7, 1, c[0]); },
        flowers: function (l, c) { l.border(0, 9, function (t, d) { const far = Math.hypot(wave(t, 12), d - 4); return far < 1.3 ? c[0] : far < 3.4 ? c[2] : far < 4.2 ? c[0] : c[1]; }); l.frame(9, 1, c[3]); },
        check: function (l, c) { l.border(0, 6, function (t, d) { return (Math.floor(t / 2) + Math.floor(d / 2)) % 2 ? c[1] : c[0]; }); l.frame(6, 2, c[3]); },
        lines: function (l, c) { [1, 2, 0, 3].forEach(function (n, i) { l.frame(i * 2, 2, c[n]); }); },
        none: function () { return undefined; }
    };
    const SHOWN = ['yaz', 'hand', 'camel', 'bird', 'teapot', 'palm', 'kasbah', 'eye', 'goat', 'spider'];
    // The first colours of each palette are its most useful ones
    const paletteOf = function (id) { const all = RUGS[id].colors; return [all[0], all[1], all[2] || all[1], all[3] || all[0], all[4] || all[1]]; };
    const bright = function (color) { const n = parseInt(color.slice(1), 16); return (n >> 16) * 0.3 + (n >> 8 & 255) * 0.59 + (n & 255) * 0.11; };
    // choice: { colors: id of a rug, field, border, sign, name }
    function own(choice) {
        const colors = paletteOf(choice.colors), loom = Loom(colors), c = [0, 1, 2, 3];
        loom.rect(0, 0, W, H, 0);
        (FIELDS[choice.field] || FIELDS.diamonds)(loom, c);
        (BORDERS[choice.border] || BORDERS.teeth)(loom, c);
        // The sign stands on a plain shield, in the colour that is easiest to see
        const far = [1, 2, 3, 4].sort(function (a, b) { return Math.abs(bright(colors[b]) - bright(colors[0])) - Math.abs(bright(colors[a]) - bright(colors[0])); });
        if (SIGNS[choice.sign]) { loom.diamond(MID, HALF, 26, 26, [far[0], 0], 2); loom.diamond(MID, HALF, 22, 22, [far[1], 0], 1.4); loom.sign(choice.sign, MID + 0.5, HALF + 0.5, far[0], far[1], 0, { size: 2 }); }
        const name = (choice.name || '').trim().slice(0, 12);
        if (name && typeof document !== 'undefined') {
            // Letters of any alphabet: drawn very small, then every dark point becomes a knot
            const paper = document.createElement('canvas');
            paper.width = 58; paper.height = 15;
            const p = paper.getContext('2d', { willReadFrequently: true });
            let size = 13;
            do p.font = '700 ' + size-- + 'px Cairo, Arial, sans-serif'; while (p.measureText(name).width > 54 && size > 6);
            p.textAlign = 'center'; p.textBaseline = 'middle';
            p.fillText(name, 29, 8);
            const dots = p.getImageData(0, 0, 58, 15).data;
            loom.rect(6, 86, 60, 15, far[0]); loom.rect(7, 87, 58, 13, 0);
            for (let y = 0; y < 13; y++) for (let x = 0; x < 58; x++) if (dots[((y + 1) * 58 + x) * 4 + 3] > 105) loom.set(7 + x, 87 + y, far[0]);
        }
        return { id: 'own', knots: loom.knots, colors: colors, texture: RUGS[choice.colors].texture === 'reed' ? 'flat' : RUGS[choice.colors].texture };
    }

    /* ---------- From knots to wool ---------- */
    function shade(color, by) { const n = parseInt(color.slice(1), 16), part = function (shift) { return Math.max(0, Math.min(255, Math.round((n >> shift & 255) * by))); }; return 'rgb(' + part(16) + ',' + part(8) + ',' + part(0) + ')'; }
    // size: pixels for one knot. Below 4 the rug is a small picture without texture
    function draw(canvas, rug, size) {
        canvas.width = W * size; canvas.height = H * size;
        const c = canvas.getContext('2d'), r = dice(77), knots = rug.knots, tints = rug.colors.map(function (color) { return [0.84, 0.92, 0.97, 1, 1.04, 1.1].map(function (by) { return shade(color, by); }); });
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { c.fillStyle = tints[knots[y * W + x]][size < 4 ? 3 : 1]; c.fillRect(x * size, y * size, size, size); }
        if (size < 4) return canvas;
        const k = size / 10;
        c.lineCap = 'round';
        for (let y = 0; y < H; y++) {
            // Wool dyed in several times: each row has its own light
            const light = Math.round(1.5 + Math.sin(y * 0.55) * 0.9 + Math.sin(y * 0.17) * 0.8);
            for (let x = 0; x < W; x++) {
                const tint = tints[knots[y * W + x]], px = x * size, py = y * size, kind = rug.texture === 'mixed' ? y % 18 < 9 ? 'flat' : 'pile' : rug.texture;
                const tone = tint[Math.max(1, Math.min(5, light + 1 + Math.floor(r() * 2.4)))];
                if (kind === 'pile') {
                    c.strokeStyle = tone; c.lineWidth = 3.6 * k;
                    for (let i = 0; i < 3; i++) { const sx = px + (1.8 + i * 3.2 + r() * 1.4) * k, sy = py + (1 + r() * 3) * k; c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx + (r() * 3 - 1.5) * k, sy + (6 + r() * 3) * k); c.stroke(); }
                } else if (kind === 'flat') {
                    c.strokeStyle = tone; c.lineWidth = 3.1 * k;
                    c.beginPath(); c.moveTo(px + 1.4 * k, py + 2.2 * k); c.lineTo(px + 4.6 * k, py + 7.6 * k); c.moveTo(px + 8.6 * k, py + 2.2 * k); c.lineTo(px + 5.6 * k, py + 7.6 * k); c.stroke();
                } else if (kind === 'cross') {
                    if (knots[y * W + x] === 0 && rug.id !== 'azemmour') { c.fillStyle = tint[4]; c.fillRect(px + 0.6 * k, py + 0.6 * k, 4 * k, 4 * k); c.fillRect(px + 5.4 * k, py + 5.4 * k, 4 * k, 4 * k); c.fillStyle = tint[2]; c.fillRect(px + 5.4 * k, py + 0.6 * k, 4 * k, 4 * k); c.fillRect(px + 0.6 * k, py + 5.4 * k, 4 * k, 4 * k); } else { c.lineWidth = 3 * k; c.strokeStyle = tint[2]; c.beginPath(); c.moveTo(px + 2 * k, py + 2 * k); c.lineTo(px + 8 * k, py + 8 * k); c.stroke(); c.strokeStyle = tone === tint[2] ? tint[4] : tone; c.beginPath(); c.moveTo(px + 8 * k, py + 2 * k); c.lineTo(px + 2 * k, py + 8 * k); c.stroke(); }
                } else if (kind === 'reed') {
                    c.fillStyle = tone; c.fillRect(px, py + 0.8 * k, size, 7.6 * k); c.fillStyle = tint[5]; c.fillRect(px, py + 2 * k, size, 1.6 * k);
                    if (knots[y * W + x] !== 0 && knots[y * W + x] !== 3) { c.fillStyle = tint[0]; c.fillRect(px + (x % 2 ? 0 : size - 1.6 * k), py, 1.6 * k, size); }
                } else {
                    c.strokeStyle = tone; c.lineWidth = 5.4 * k;
                    if ((x + y) % 2 === 0) { const bend = (r() * 8 - 4) * k; c.beginPath(); c.moveTo(px + r() * 4 * k, py + 2 * k); c.quadraticCurveTo(px + 6 * k + bend, py + 8 * k, px + (7 + r() * 8) * k, py + (8 + r() * 6) * k); c.stroke(); }
                }
            }
        }
        return canvas;
    }

    window.RugGameRugs = { list: LIST, W: W, H: H, weave: weave, own: own, draw: draw, dice: dice, fields: Object.keys(FIELDS), borders: Object.keys(BORDERS), signs: SHOWN, bitmaps: SIGNS, colors: function (id) { return RUGS[id].colors; } };
}());
