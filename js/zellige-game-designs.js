/* Designs of the zellige game in the way of the riads and palaces of Marrakech. They are our own drawings: photos were only looked at, nothing is copied.
   A star design starts like on the craftsman's paper: polygons side by side, and from the middle of each side two lines that enter with the same angle.
   The lines cut the surface into stars, petals and small pieces: no gap and no overlap, whatever the angle. "opening" changes this angle: each value gives another design.
   Each piece has a key and each key a role: W ground, K dark, M main, N second, A accent, B small accent. js/zellige-game-colors.js gives each role its colour */
(function () {
    'use strict';

    const Z = window.ZelligeShapes, PI = Math.PI, TAU = PI * 2;
    if (!Z) return;
    const polar = function (r, a) { return [r * Math.cos(a), r * Math.sin(a)]; };
    const add = function (p, q) { return [p[0] + q[0], p[1] + q[1]]; };
    const half = function (p, q) { return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; };
    const area = function (list) { let sum = 0; list.forEach(function (p, i) { const q = list[(i + 1) % list.length]; sum += p[0] * q[1] - q[0] * p[1]; }); return sum / 2; };
    const middle = function (list) { let x = 0, y = 0; list.forEach(function (p) { x += p[p.length - 2] / list.length; y += p[p.length - 1] / list.length; }); return [x, y]; };
    const apothem = function (n) { return 0.5 / Math.tan(PI / n); };
    // Regular polygon with sides of 1 around a point; one side looks at the angle "turn"
    const regular = function (n, at, turn) { const r = 0.5 / Math.sin(PI / n), out = []; for (let i = 0; i < n; i++) out.push(add(at, polar(r, turn + (i + 0.5) * TAU / n))); return out; };

    /* ---------- From the polygons to the pieces ----------
       polygons: [{ points, kind, petals }]. angle: of the lines with the sides. Gives [{ key, points }] */
    function weave(polygons, angle, gapKind) {
        const corners = [], known = {}, sides = {};
        // Two polygons that touch share the same corners
        const corner = function (p) {
            const cx = Math.round(p[0] * 50), cy = Math.round(p[1] * 50);
            for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const found = (known[(cx + i) + ',' + (cy + j)] || []).filter(function (n) { return Math.hypot(corners[n][0] - p[0], corners[n][1] - p[1]) < 0.004; })[0]; if (found !== undefined) return found; }
            const key = cx + ',' + cy;
            (known[key] = known[key] || []).push(corners.length);
            corners.push(p);
            return corners.length - 1;
        };
        const lay = function (polygon) { polygon.at = polygon.points.map(corner); polygon.at.forEach(function (a, i) { sides[a + '>' + polygon.at[(i + 1) % polygon.at.length]] = polygon; }); };
        polygons.forEach(lay);
        // The spaces left between the polygons are polygons too
        const open = {};
        Object.keys(sides).forEach(function (key) { const ends = key.split('>'); if (!sides[ends[1] + '>' + ends[0]]) (open[ends[1]] = open[ends[1]] || []).push(+ends[0]); });
        Object.keys(open).forEach(function (from) {
            while (open[from] && open[from].length) {
                const loop = [+from]; let last = null, now = +from, count = 0;
                while (count++ < 400) {
                    const next = open[now]; if (!next || !next.length) break;
                    let best = 0;
                    if (last !== null && next.length > 1) { const back = Math.atan2(corners[last][1] - corners[now][1], corners[last][0] - corners[now][0]); let small = 9; next.forEach(function (n, i) { let turn = back - Math.atan2(corners[n][1] - corners[now][1], corners[n][0] - corners[now][0]); while (turn <= 1e-6) turn += TAU; if (turn < small) { small = turn; best = i; } }); }
                    const step = next.splice(best, 1)[0];
                    last = now; now = step;
                    if (now === +from) break;
                    loop.push(now);
                }
                const points = loop.map(function (n) { return corners[n]; });
                if (now === +from && points.length > 2 && points.length < 16 && area(points) > 0) { const gap = { points: points, kind: (gapKind || function () { return 'g' + points.length; })(points) }; polygons.push(gap); lay(gap); }
            }
        });
        const pieces = [], around = {}, slope = angle * PI / 180;
        polygons.forEach(function (polygon) {
            const n = polygon.points.length, V = polygon.points, M = V.map(function (p, i) { return half(p, V[(i + 1) % n]); });
            // P: where the lines of two sides meet, near each corner
            const P = V.map(function (p, i) {
                const a = V[(i + n - 1) % n], b = V[(i + 1) % n], one = M[(i + n - 1) % n], two = M[i], d1 = Math.atan2(p[1] - a[1], p[0] - a[0]) + slope, d2 = Math.atan2(p[1] - b[1], p[0] - b[0]) - slope;
                const x1 = Math.cos(d1), y1 = Math.sin(d1), x2 = Math.cos(d2), y2 = Math.sin(d2), cross = x1 * y2 - y1 * x2;
                // Both lines are the same one
                if (Math.abs(cross) < 0.001) return half(one, two);
                const t = ((two[0] - one[0]) * y2 - (two[1] - one[1]) * x2) / cross;
                return [one[0] + x1 * t, one[1] + y1 * t];
            });
            V.forEach(function (p, i) { const at = polygon.at[i]; (around[at] = around[at] || []).push({ from: polygon.at[(i + 1) % n], to: polygon.at[(i + n - 1) % n], m: M[i], p: P[i], kind: polygon.kind }); });
            const petals = polygon.petals;
            if (!petals) { const star = []; M.forEach(function (m, i) { star.push(m, P[(i + 1) % n]); }); pieces.push({ key: 's' + polygon.kind, points: star, o: n > 7 ? middle(V) : null }); return; }
            // Rosette: petals between the lines, darts between the petals, a star in the middle
            const o = middle(V), R = Math.hypot(M[0][0] - o[0], M[0][1] - o[1]), p = Math.hypot(P[0][0] - o[0], P[0][1] - o[1]), wide = p * Math.sin(PI / n), start = Math.atan2(M[0][1] - o[1], M[0][0] - o[0]), core = [];
            const place = function (i, x, y) { const a = start + i * TAU / n; return add(o, [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]); };
            const long = petals.long * R, tip = petals.tip * R, deep = petals.deep * R, narrow = wide * petals.narrow, notch = function (i) { return add(o, polar(deep, start + (i + 0.5) * TAU / n)); };
            for (let i = 0; i < n; i++) {
                pieces.push({ key: 'p' + polygon.kind, points: [M[i], P[(i + 1) % n], place(i, long, narrow), place(i, tip, 0), place(i, long, -narrow), P[i]], turn: i, o: o });
                pieces.push({ key: 'd' + polygon.kind, points: [P[(i + 1) % n], place(i + 1, long, -narrow), place(i + 1, tip, 0), notch(i), place(i, tip, 0), place(i, long, narrow)], turn: i, o: o });
                core.push(place(i, tip, 0), notch(i));
            }
            pieces.push({ key: 'c' + polygon.kind, points: core, o: o });
        });
        // Around each corner, the lines of all the polygons close one more piece
        Object.keys(around).forEach(function (at) {
            const list = around[at], ring = [], kinds = []; let now = list[0], count = 0;
            do { ring.push(now.m, now.p); kinds.push(now.kind); const wanted = now.to; now = list.filter(function (one) { return one.from === wanted; })[0]; } while (now && now !== list[0] && count++ < 12);
            if (now === list[0]) pieces.push({ key: 'v' + kinds.sort().join('+'), points: ring });
        });
        return pieces;
    }

    /* ---------- White bands: each piece becomes a little smaller, and bands with pointed ends fill the space between two pieces ---------- */
    function bands(pieces, width) {
        const lines = {}, name = function (p) { return Math.round(p[0] * 2000) + ',' + Math.round(p[1] * 2000); }, out = [];
        pieces.forEach(function (piece) {
            const n = piece.points.length, list = area(piece.points) < 0 ? piece.points.slice().reverse() : piece.points;
            const inner = list.map(function (p, i) {
                const a = list[(i + n - 1) % n], b = list[(i + 1) % n], l1 = Math.hypot(p[0] - a[0], p[1] - a[1]), l2 = Math.hypot(b[0] - p[0], b[1] - p[1]);
                const n1 = [-(p[1] - a[1]) / l1, (p[0] - a[0]) / l1], n2 = [-(b[1] - p[1]) / l2, (b[0] - p[0]) / l2], k = width / 2 / Math.max(0.12, 1 + n1[0] * n2[0] + n1[1] * n2[1]);
                return [p[0] + (n1[0] + n2[0]) * k, p[1] + (n1[1] + n2[1]) * k];
            });
            list.forEach(function (p, i) { const j = (i + 1) % n, a = name(p), b = name(list[j]), flip = a > b, key = flip ? b + '|' + a : a + '|' + b, line = lines[key] || (lines[key] = { a: flip ? list[j] : p, b: flip ? p : list[j], parts: [] }); line.parts.push(flip ? [inner[j], inner[i]] : [inner[i], inner[j]]); });
            out.push(Object.assign({}, piece, { points: inner }));
        });
        Object.keys(lines).forEach(function (key) { const line = lines[key]; if (line.parts.length === 2) out.push({ key: 'band', points: [line.a, line.parts[0][0], line.parts[0][1], line.b, line.parts[1][1], line.parts[1][0]] }); });
        return out;
    }

    /* ---------- Grids of polygons ---------- */
    const each = function (range, action) { for (let i = -range; i <= range; i++) for (let j = -range; j <= range; j++) action(i, j); };
    // Large polygons with 16 sides, and one with 8 between them
    function grid16(petals, small) {
        const out = [], step = apothem(16) * 2, big = regular(16, [0, 0], 0);
        each(2, function (i, j) { out.push({ points: regular(16, [i * step, j * step], 0), kind: (i + j) % 2 ? '16b' : '16a', petals: petals }); });
        const a = big[1], b = big[2], eight = [], c = step / 2;
        [[a, b]].forEach(function (side) { for (let q = 0; q < 4; q++) { const t = q * PI / 2, turn = function (p) { const x = p[0] - c, y = p[1] - c; return [x * Math.cos(t) - y * Math.sin(t), x * Math.sin(t) + y * Math.cos(t)]; }; eight.push(turn(side[1]), turn(side[0])); } });
        each(2, function (i, j) { out.push({ points: eight.map(function (p) { return [p[0] + (i + 0.5) * step, p[1] + (j + 0.5) * step]; }), kind: '8', petals: small }); });
        return out;
    }
    // Three-way grid of polygons with 12 sides; apart: 0, they touch, 1, a square between two of them
    function grid12(apart, petals, range) {
        const out = [], step = apothem(12) * 2 + apart, R = range || 3;
        each(R, function (i, j) {
            const x = (i + j / 2) * step, y = j * step * Math.sin(PI / 3);
            if (Math.hypot(x, y) > step * (R - 0.4)) return;
            out.push({ points: regular(12, [x, y], 0), kind: !i && !j ? '12o' : ((i - j) % 3 + 3) % 3 ? '12b' : '12a', petals: petals });
            if (apart) [0, 1, 2].forEach(function (k) { const a = k * PI / 3, d = step / 2; out.push({ points: regular(4, [x + d * Math.cos(a), y + d * Math.sin(a)], a), kind: '4' }); });
        });
        return out;
    }
    // Polygons with 8 sides; the squares between them come by themselves
    function grid8(petals, range) {
        const out = [], step = apothem(8) * 2;
        each(range || 3, function (i, j) { out.push({ points: regular(8, [i * step, j * step], 0), kind: (i + j) % 2 ? '8b' : '8a', petals: petals }); });
        return out;
    }
    // Ten sides, with a crown of ten polygons with five sides; the rest closes by itself
    function grid10(petals) {
        const out = [], seen = {}, once = function (points, kind, extra) { const c = middle(points), key = Math.round(c[0] * 50) + ',' + Math.round(c[1] * 50); if (seen[key]) return; seen[key] = true; out.push(Object.assign({ points: points, kind: kind }, extra)); };
        const centers = [], w = STEP10 * Math.cos(PI / 5), h = STEP10 * Math.sin(PI / 5);
        each(6, function (i, j) { const c = [(i + j) * w, (i - j) * h]; if (Math.abs(c[0]) < w * 3.6 && Math.abs(c[1]) < h * 4.6) centers.push([c, i + j]); });
        centers.forEach(function (one) { once(regular(10, one[0], PI / 10), one[1] % 2 ? '10b' : '10a', { petals: petals }); });
        // Not above and under: there, the space between two crowns is a polygon with six sides
        centers.forEach(function (one) { for (let k = 0; k < 10; k++) { if (k % 5 === 2) continue; const t = PI / 10 + k * TAU / 10; once(regular(5, add(one[0], polar(apothem(10) + apothem(5), t)), t + PI), '5'); } });
        return out;
    }
    const STEP10 = 1 / Math.sin(PI / 10) + 1;

    /* ---------- A rosette ring after ring. Each ring starts where the last one ends: r[0] in the direction of the branches, r[1] between them ---------- */
    function rings(n, list) {
        const out = [], at = function (r, k) { return polar(r, k * PI / n - PI / 2); }; let r = [0, 0];
        list.forEach(function (ring, number) {
            const kind = ring[0], key = ring[1] || kind + number, next = r.slice(), one = function (points, name) { out.push({ key: name || key, points: points, turn: now, ring: number }); };
            let now = 0;
            for (let i = 0; i < n * 2; i++) {
                now = i;
                const odd = i % 2, here = r[odd], side = r[1 - odd];
                if (kind === 'star') { if (!i) { const star = []; for (let k = 0; k < n * 2; k++) star.push(at(ring[2 + k % 2], k)); one(star); } next[0] = ring[2]; next[1] = ring[3]; }
                // Petals that touch at the shoulder, a dart between two of them
                else if (kind === 'petals') {
                    const long = ring[3], narrow = ring[4], shoulder = ring[5], outer = ring[6], edge = function (k, s) { const a = k * PI / n - PI / 2; return [long * Math.cos(a) - s * narrow * Math.sin(a), long * Math.sin(a) + s * narrow * Math.cos(a)]; };
                    if (!odd) one([at(outer, i), at(shoulder, i + 1), edge(i, 1), at(r[0], i), edge(i, -1), at(shoulder, i - 1)]);
                    else one([at(shoulder, i), edge(i + 1, -1), at(r[0], i + 1), at(r[1], i), at(r[0], i - 1), edge(i - 1, 1)], ring[2]);
                    next[0] = outer; next[1] = shoulder;
                }
                // A lozenge in each hollow
                else if (kind === 'kites') { const low = r[0] > r[1] ? 1 : 0; if (odd === low) { one([at(here, i), at(side, i + 1), at(ring[2], i), at(side, i - 1)]); next[low] = ring[2]; } }
                // The hollows are filled up to a circle
                else if (kind === 'round') { const low = r[0] > r[1] ? 1 : 0; if (odd === low) one([at(here, i), at(side, i + 1), at(ring[2], i + 1), at(ring[2], i), at(ring[2], i - 1), at(side, i - 1)]); next[0] = next[1] = ring[2]; }
                // From a circle: small bricks in two colours, or triangles
                else if (kind === 'bricks') { one([at(r[0], i), at(r[0], i + 1), at(ring[3], i + 1), at(ring[3], i)], odd ? ring[2] : key); next[0] = next[1] = ring[3]; }
                else if (kind === 'teeth') { if (!odd) { one([at(r[0], i), at(r[0], i + 1), at(ring[2], i), at(r[0], i - 1)]); } next[0] = ring[2]; }
            }
            r = next;
        });
        return out;
    }

    /* ---------- Curved pieces ---------- */
    // Part of a curve from t to u. A curve: [from, pull, to]
    const part = function (curve, t, u) { const mix = function (a, b, k) { return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; }, at = function (x, y) { return mix(mix(curve[0], curve[1], x), mix(curve[1], curve[2], x), y); }; return [at(t, t), at(t, u), at(u, u)]; };
    const back = function (curve) { return [curve[2], curve[1], curve[0]]; };
    const flip = function (piece) { return piece.map(function (p) { return p.length === 4 ? [-p[0], p[1], -p[2], p[3]] : [-p[0], p[1]]; }); };
    // A piece from points and curves, one after the other
    const outline = function (list) { const out = []; list.forEach(function (one) { if (typeof one[0] === 'number') out.push(one); else { const last = out[out.length - 1]; if (!last || Math.hypot(last[last.length - 2] - one[0][0], last[last.length - 1] - one[0][1]) > 1e-6) out.push(one[0]); out.push([one[1][0], one[1][1], one[2][0], one[2][1]]); } }); return out; };
    // "Ktaf ou derj", shoulders and steps: a net of curved bands, steps inside it, and a flower
    function shoulders() {
        const T = [0, 0], L = [-4, 5], S1 = [-2.4, 2], O = [[T, [-0.35, 1.25], S1], [S1, [-3, 2.7], [-3.05, 3.9]], [[-3.05, 3.9], [-3.1, 4.8], L]];
        const I1 = [-1.9, 2.5], I2 = [-2.5, 4.1], N = [-2.95, 4.9], I = [[T, [-0.35, 1.7], I1], [I1, [-2.45, 3.2], I2], [I2, [-2.6, 4.75], N], [N, [-3.4, 5.05], L]];
        // The band of the neighbour closes the bottom
        const low = O.map(function (curve) { return curve.map(function (p) { return [-4 - p[0], p[1] + 5]; }); }), reach = function (x) { let a = 0, b = 1; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (part(low[0], m, m)[0][0] < x) a = m; else b = m; } return a; };
        const u1 = reach(-2.95), u2 = reach(-2.25), k1 = 0.45, k2 = 0.72, A = part(I[0], k1, k1)[0], B = part(I[0], k2, k2)[0], J = [B, [-1.7, 2.9], [-1.65, 4.9]], K = [[0, 2.4], [-0.95, 3.1], [-1, 4.9]];
        const eye = [[0, 2.95], [-0.62, 3.62], [0, 4.3]], p1 = [[0, 4.5], [-0.15, 4.95], [-0.55, 5.55]], p2 = [[-0.55, 5.55], [-0.72, 5.95], [-0.4, 6.4]], p3 = [[-0.4, 6.4], [-0.15, 6.75], [0, 7.1]];
        const l1 = [[-0.4, 6.4], [-0.5, 5.95], [-0.85, 5.95]], l2 = [[-0.85, 5.95], [-1.25, 6], [-1.18, 6.4]], l3 = [[-1.18, 6.4], [-1.14, 6.7], [-0.9, 6.85]], l4 = [[-0.9, 6.85], [-0.25, 7.2], [0, 7.9]];
        const m1 = [[-0.9, 6.85], [-1.4, 6.6], low[1][0]], side = part(low[1], 0, 0.25), m2 = [side[2], [-0.7, 7.55], [0, 8.2]];
        const pieces = [], both = function (key, list) { const one = outline(list); pieces.push({ key: key, points: one }, { key: key, points: flip(one) }); };
        // Left half, then its mirror
        const whole = function (key, list) { const one = outline(list), other = []; let last = one[one.length - 1].slice(-2); for (let i = one.length - 1; i > 0; i--) { const p = one[i], q = one[i - 1].slice(-2); other.push(p.length === 4 ? [-p[0], p[1], -q[0], q[1]] : [-q[0], q[1]]); } if (Math.abs(last[0]) > 1e-9) one.push([-last[0], last[1]]); pieces.push({ key: key, points: one.concat(other.slice(0, Math.abs(one[0][0]) < 1e-9 ? undefined : undefined)) }); };
        both('band', [T, O[0], I1, back(I[0])]);
        both('band', [O[0][2], O[1], O[2], back(I[3]), back(I[2]), back(I[1])]);
        whole('kite', [T, part(I[0], 0, k1), [0, 1.5]]);
        whole('roof', [[0, 1.5], A, part(I[0], k1, k2), [0, 2.4]]);
        both('arch', [[0, 2.4], B, J, [-1, 4.9], back(K)]);
        both('shade', [B, part(I[0], k2, 1), I[1], I[2], [-1.65, 4.9], back(J)]);
        both('corner', [N, part(low[0], u1, u1)[0], back(part(low[0], 0, u1)), back(I[3])]);
        both('step', [N, [-1, 4.9], [-1, 5.55], [-2.25, 5.55], part(low[0], u2, u2)[0], back(part(low[0], u1, u2))]);
        whole('eye', [[0, 2.95], eye]);
        both('inside', [[0, 2.4], [0, 2.95], eye, [0, 4.5], p1, [-1, 5.55], [-1, 4.9], back(K)]);
        whole('petal', [[0, 4.5], p1, p2, p3]);
        both('leaf', [[0, 7.1], back(p3), l1, l2, l3, l4]);
        both('ground', [[-1, 5.55], [-0.55, 5.55], p2, l1, l2, l3, m1, back(part(low[0], u2, 1)), [-2.25, 5.55]]);
        both('leaf2', [[0, 7.9], back(l4), m1, side, m2]);
        whole('stone', [[0, 8.4], [-0.35, 8.75], [0, 9.1]]);
        both('cup', [[0, 8.2], back(m2), part(low[1], 0.25, 1), low[2], [0, 9.1], [-0.35, 8.75], [0, 8.4]]);
        const out = [];
        each(2, function (i, j) { [[i * 8, j * 10 - 5], [i * 8 + 4, j * 10]].forEach(function (at) { pieces.forEach(function (one) { out.push({ key: one.key, o: at, points: one.points.map(function (p) { return p.length === 4 ? [p[0] + at[0], p[1] + at[1], p[2] + at[0], p[3] + at[1]] : [p[0] + at[0], p[1] + at[1]]; }) }); }); }); });
        return out;
    }
    // Scales, like in the pools
    function scales() {
        const out = [], k = 0.5523;
        for (let row = -7; row <= 7; row++) for (let i = -7; i <= 7; i++) {
            const x = (i + (row % 2 ? 0.5 : 0)) * 2, y = row, tone = ((row % 3) + 3) % 3, q = Math.SQRT1_2, t = Math.tan(PI / 8);
            // A round bottom; the top is cut by the two scales above
            const c = function (a) { return [x + Math.cos(a), y + Math.sin(a)]; }, arc = function (from, to) { const m = (from + to) / 2, r = 1 / Math.cos((to - from) / 2), e = c(to); return [x + Math.cos(m) * r, y + Math.sin(m) * r, e[0], e[1]]; };
            const up = function (cx, from, to) { const m = (from + to) / 2, r = 1 / Math.cos((to - from) / 2); return [cx + Math.cos(m) * r, y - 1 + Math.sin(m) * r, cx + Math.cos(to), y - 1 + Math.sin(to)]; };
            out.push({ key: 'scale' + tone, row: row, slant: i + ((row % 2 ? 1 : 0) + 3 - Math.abs(((row % 6) + 6) % 6 - 3)) / 2, points: [[x + 1, y], arc(0, PI / 4), arc(PI / 4, PI / 2), arc(PI / 2, PI * 0.75), arc(PI * 0.75, PI), up(x - 1, PI / 2, PI / 4), up(x - 1, PI / 4, 0), up(x + 1, PI, PI * 0.75), up(x + 1, PI * 0.75, PI / 2)] });
        }
        return out;
    }
    // Bejmat bricks laid like ears of wheat
    function bricks() {
        const out = [], w = 1, l = 3, r = Math.SQRT1_2, turn = function (p) { return [(p[0] - p[1]) * r, (p[0] + p[1]) * r]; };
        for (let i = -16; i <= 16; i++) for (let j = -6; j <= 6; j++) {
            const x = i * w + j * l, y = i * w - j * l, tone = ((i + j * 2) % 4 + 4) % 4;
            [[[x, y], [x + l, y], [x + l, y + w], [x, y + w]], [[x, y + w], [x + w, y + w], [x + w, y + w + l], [x, y + w + l]]].forEach(function (one, k) { out.push({ key: 'brick' + (tone * 2 + k) % 4, row: i, slant: j * 2 + k, points: one.map(turn) }); });
        }
        return out;
    }

    /* ---------- The designs ----------
       make(angle): pieces; opening: [smallest, chosen, largest angle]; band: width of the white bands; view: half side of the square we see;
       repeat: [width, height] of the part that is repeated on a wall; grid: how the stars are placed, and from one star to the next; ways: see below; mood: its first colours, see js/zellige-game-colors.js; line: from one row to the next, where a wall can stop (half of repeat if not given); slots: role of a piece, the first text that starts its key; room: where we see it first */
    const DESIGNS = [
        { id: 'suns', grid: ['square', apothem(16) * 2], ways: ['stars', 'turn', 'halo'], mood: 'saadi', opening: [64, 67.5, 74], view: apothem(16) * 2, repeat: [apothem(16) * 4, apothem(16) * 4], room: 'patio',
            make: function (angle) { return weave(grid16({ long: 0.5, tip: 0.3, narrow: 0.62, deep: 0.22 }, { long: 0.62, tip: 0.42, narrow: 0.75, deep: 0.36 }), angle); },
            slots: [['c16a', 'K'], ['p16a', 'M'], ['c16b', 'K'], ['p16b', 'N'], ['d', 'W'], ['p8', 'K'], ['c8', 'A'], ['sg3', 'A'], ['v16a+16b', 'W'], ['v', 'W']] },
        { id: 'night', grid: ['hex', apothem(12) * 2], ways: ['stars', 'turn', 'halo'], mood: 'night', opening: [60, 66, 74], band: 0.15, view: 5.6, repeat: [(apothem(12) * 2) * 3, (apothem(12) * 2) * Math.sqrt(3)], room: 'salon',
            make: function (angle) { return weave(grid12(0, { long: 0.5, tip: 0.33, narrow: 0.62, deep: 0.25 }, 4).map(plain), angle); },
            slots: [['c', 'A'], ['p12a', 'M'], ['p12b', 'M'], ['d', 'K'], ['sg3', 'B'], ['v12a', 'N'], ['v', 'M'], ['band', 'W']] },
        { id: 'court', grid: ['square', apothem(8) * 2], ways: ['stars', 'turn', 'halo'], mood: 'emerald', opening: [56, 62, 70], band: 0.13, view: apothem(8) * 4, repeat: [apothem(8) * 4, apothem(8) * 4], room: 'patio',
            make: function (angle) { return weave(grid8({ long: 0.52, tip: 0.36, narrow: 0.75, deep: 0.27 }), angle); },
            slots: [['c8a', 'A'], ['c8b', 'K'], ['p8a', 'M'], ['p8b', 'N'], ['d', 'K'], ['sg4', 'A'], ['v', 'M'], ['band', 'W']] },
        { id: 'petals', grid: ['ten', STEP10], ways: ['stars', 'turn'], mood: 'saadi', opening: [58, 70, 74], view: 6.2, repeat: [STEP10 * Math.cos(PI / 5) * 2, STEP10 * Math.sin(PI / 5) * 2], room: 'boujloud',
            make: function (angle) { return weave(grid10({ long: 0.52, tip: 0.34, narrow: 0.68, deep: 0.25 }), angle); },
            slots: [['c10a', 'N'], ['p10a', 'A'], ['c10b', 'A'], ['p10b', 'N'], ['d', 'W'], ['s5', 'B'], ['sg', 'M'], ['v10', 'W'], ['v', 'M']] },
        { id: 'ktaf', line: 5, ways: ['arches', 'rows'], mood: 'emerald', view: 8, repeat: [16, 10], room: 'mansour', make: shoulders,
            slots: [['band', 'M'], ['arch', 'M'], ['step', 'N'], ['shade', 'W'], ['corner', 'A'], ['kite', 'A'], ['roof', 'K'], ['eye', 'A'], ['inside', 'W'], ['petal', 'N'], ['leaf2', 'M'], ['leaf', 'N'], ['ground', 'W'], ['stone', 'B'], ['cup', 'W']] },
        { id: 'spring', line: (apothem(12) * 2 + 1) * Math.sqrt(3) / 2, grid: ['hex', apothem(12) * 2 + 1], ways: ['stars', 'turn', 'halo'], mood: 'old', opening: [50, 60, 72], view: 6.6, repeat: [(apothem(12) * 2 + 1) * 3, (apothem(12) * 2 + 1) * Math.sqrt(3) * 2], room: 'fountain',
            make: function (angle) { const list = grid12(1, { long: 0.52, tip: 0.35, narrow: 0.66, deep: 0.26 }, 4); return weave(list, angle, null); },
            zone: function (key, r) { return r < 1.95 ? key + '@0' : r > 3 && r < 7 && /^v/.test(key) ? key + '@1' : key; },
            slots: [['c12o', 'A'], ['p12o', 'N'], ['c', 'K'], ['p12', 'M'], ['d', 'W'], ['s4', 'N'], ['sg6', 'A'], ['v', 'B']] },
        { id: 'midnight', ways: ['turn', 'halo'], mood: 'old', round: 48, room: 'fountain', view: 9.05 * Math.cos(PI / 48),
            make: function () { return rings(24, [['star', 'core', 1, 0.72], ['petals', 'ray', 'dart', 3.3, 0.3, 3.95, 4.5], ['kites', 'k1', 4.95], ['round', 'r1', 5.35], ['bricks', 'b1', 'b2', 5.75], ['teeth', 't1', 6.3], ['kites', 'k2', 6.75], ['kites', 'k3', 7.3], ['kites', 'k4', 7.75], ['kites', 'k5', 8.15], ['round', 'r2', 8.4], ['bricks', 'b3', 'b4', 8.75], ['bricks', 'b5', 'b6', 9.05]]); },
            slots: [['core', 'A'], ['ray', 'M'], ['dart', 'W'], ['k1', 'B'], ['r1', 'K'], ['b1', 'W'], ['b2', 'M'], ['t1', 'N'], ['k2', 'W'], ['k3', 'A'], ['k4', 'M'], ['k5', 'N'], ['r2', 'W'], ['b3', 'K'], ['b4', 'W'], ['b5', 'M'], ['b6', 'M']] },
        { id: 'orange', grid: ['hex', apothem(12) * 2 + 1], ways: ['stars', 'turn', 'halo'], mood: 'orange', opening: [56, 63, 74], band: 0.14, view: 6.4, repeat: [(apothem(12) * 2 + 1) * 3, (apothem(12) * 2 + 1) * Math.sqrt(3)], room: 'salon',
            make: function (angle) { return weave(grid12(1, { long: 0.52, tip: 0.35, narrow: 0.66, deep: 0.26 }, 4).map(plain), angle); },
            slots: [['c12a', 'B'], ['c', 'K'], ['p12a', 'K'], ['p12b', 'M'], ['d', 'K'], ['s4', 'B'], ['sg6', 'B'], ['v', 'N'], ['band', 'W']] },
        { id: 'white', grid: ['square', apothem(8) * 2], ways: ['stars', 'halo'], mood: 'sea', opening: [52, 67.5, 80], view: apothem(8) * 4, repeat: [apothem(8) * 4, apothem(8) * 4], room: 'pool',
            make: function (angle) { return weave(grid8(null), angle); }, slots: [['s8a', 'M'], ['s8b', 'N'], ['sg4', 'M'], ['v', 'W']] },
        { id: 'scales', line: 1, ways: ['wave', 'slant', 'chance'], mood: 'pool', view: 4, repeat: [8, 6], room: 'pool', make: scales, slots: [['scale0', 'W'], ['scale1', 'M'], ['scale2', 'N']] },
        { id: 'wheat', ways: ['wave', 'slant', 'chance'], mood: 'palm', view: 6.36, repeat: [Math.SQRT2 * 6, Math.SQRT2 * 8], room: 'bath', make: bricks, slots: [['brick0', 'M'], ['brick1', 'N'], ['brick2', 'M'], ['brick3', 'B']] },
        { id: 'rose', grid: ['hex', apothem(12) * 2], ways: ['stars', 'turn', 'halo'], mood: 'earth', opening: [50, 60, 72], view: 5.2, repeat: [(apothem(12) * 2) * 3, (apothem(12) * 2) * Math.sqrt(3)], room: 'bath',
            make: function (angle) { return weave(grid12(0, { long: 0.5, tip: 0.33, narrow: 0.62, deep: 0.25 }, 4).map(plain).map(function (one) { if (one.kind === '12a') one.petals = null; return one; }), angle); }, slots: [['s12a', 'M'], ['c12b', 'A'], ['p12b', 'N'], ['d12b', 'W'], ['sg3', 'B'], ['v12a', 'W'], ['v', 'M']] }
    ];
    // Without a special polygon in the middle
    function plain(one) { if (one.kind === '12o') one.kind = '12a'; return one; }

    /* ---------- The ways to divide the pieces, for the moods and the surprise (js/zellige-game-colors.js) ----------
       Pieces with the same role are divided once more: by star, by petal around the star, by ring from the middle, by arch, by row, by diagonal, or by chance.
       parts: how many groups, the same for every opening of the star; partOf: number of the group of a piece */
    const rest = function (v, n) { return ((v % n) + n) % n; };
    // Scales and bricks: here the way alone tells the pieces apart
    const loose = function (way, key) { return /^(wave|slant|chance)$/.test(way) ? key.replace(/\d$/, '') : key; };
    const parts = function (way, plan, key) {
        const star = /^[cpd]\d/.test(key) || /^s(8|12)[ab]/.test(key), petals = +(/^[pd](\d+)/.exec(key) || [])[1];
        if (way === 'stars') return star && !/8$/.test(key) ? { square: 4, hex: 3, ten: 2 }[plan.grid[0]] : 1;
        if (way === 'halo') return plan.grid && key !== 'band' ? 3 : 1;
        if (way === 'turn') return petals ? { 16: 4, 12: 6, 10: 2, 8: 4 }[petals] : key === 'ray' || key === 'dart' ? 6 : /^k\d/.test(key) ? 3 : 1;
        return { arches: 4, rows: 2, wave: plan.repeat && plan.repeat[1] === 6 ? 4 : 5, slant: 4, chance: 6 }[way] || 1;
    };
    const partOf = function (way, plan, key, piece, c) {
        const count = parts(way, plan, key), step = plan.grid && plan.grid[1];
        if (way === 'wave') { const r = rest(piece.row, count * 2 - 2); return r < count ? r : count * 2 - 2 - r; }
        if (way === 'slant') return rest(piece.slant, count);
        if (way === 'arches') return rest(Math.round(piece.o[0] / 4), 4);
        if (way === 'rows') return rest(Math.round(piece.o[1] / 5), 2);
        if (way === 'turn') return piece.ring === undefined ? piece.turn % count : /^k/.test(key) ? Math.floor(rest(piece.turn + piece.ring * 3, 6) / 2) : Math.floor(piece.turn / 2) % count;
        // From here on: stars on a net
        const at = piece.o || c;
        if (way === 'halo') { const d = Math.hypot(at[0] - Math.round(at[0] / plan.repeat[0]) * plan.repeat[0], at[1] - Math.round(at[1] / plan.repeat[1]) * plan.repeat[1]) / step; return d < 0.75 ? 0 : d < 1.25 ? 1 : 2; }
        if (plan.grid[0] === 'ten') return rest(Math.round(at[0] / step / Math.cos(PI / 5)), 2);
        if (plan.grid[0] === 'square') return rest(Math.round(at[0] / step), 2) + 2 * rest(Math.round(at[1] / step), 2);
        const j = Math.round(at[1] / step / Math.sin(PI / 3)), i = Math.round(at[0] / step - j / 2);
        return rest(i - j, 3);
    };
    // By chance, but two pieces that touch are never in the same group. A piece and its copies on the wall are one: they have the same number n
    function scatter(tiles, count) {
        const sides = {}, near = {}, group = {}; let seed = 7;
        const next = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
        tiles.forEach(function (tile) {
            const list = Z.flat(tile.points, 2); near[tile.n] = near[tile.n] || {};
            list.forEach(function (p, i) { const q = list[(i + 1) % list.length], name = Math.round((p[0] + q[0]) * 100) + ',' + Math.round((p[1] + q[1]) * 100), other = sides[name]; if (other === undefined) sides[name] = tile.n; else if (other !== tile.n) { near[other][tile.n] = near[tile.n][other] = true; } });
        });
        Object.keys(near).forEach(function (n) { const taken = Object.keys(near[n]).map(function (one) { return group[one]; }), used = {}; let free = []; for (let i = 0; i < count; i++) if (taken.indexOf(i) < 0) free.push(i); if (!free.length) free = [0]; Object.keys(group).forEach(function (one) { used[group[one]] = (used[group[one]] || 0) + 1; }); free.sort(function (a, b) { return (used[a] || 0) - (used[b] || 0) || a - b; }); group[n] = free[Math.floor(next() * Math.min(3, free.length))]; });
        tiles.forEach(function (tile) { tile.key = tile.key.split('#')[0] + '#' + group[tile.n]; });
    }

    /* ---------- A design as a panel of the game: same form as in js/zellige-game-shapes.js ---------- */
    const known = {}, recent = [], old = Z.panel;
    const find = function (id) { return DESIGNS.filter(function (one) { return one.id === id; })[0]; };
    // The usual opening is kept; of the others, only the last ones. way: how the pieces are divided
    function design(id, angle, way) {
        const plan = find(id), usual = plan.opening && plan.opening[1], open = plan.opening ? Math.max(plan.opening[0], Math.min(plan.opening[2], angle || usual)) : 0, spread = plan.ways.indexOf(way) < 0 ? '' : way;
        const same = recent.filter(function (one) { return one.id === id && one.open === open && one.way === spread; })[0];
        if (same) return same;
        if (!spread && known[id] && (!plan.opening || open === usual)) return known[id];
        const panel = build(plan, open, spread);
        if (!spread && (!plan.opening || open === usual)) known[id] = panel; else { recent.unshift(panel); recent.splice(8); }
        return panel;
    }
    function build(plan, open, way) {
        const id = plan.id;
        let pieces = plan.make(open);
        if (plan.band) pieces = bands(pieces, plan.band);
        // From the middle of the part of the wall where a piece is
        const away = function (c, i) { return c[i] - Math.round(c[i] / plan.repeat[i]) * plan.repeat[i]; };
        const tiles = [], keys = [], far = [0, 1].map(function (i) { return Math.max(plan.view, plan.repeat ? plan.repeat[i] / 2 : 0); }), mod = function (v, size) { return size ? (v + 0.0004) - Math.floor((v + 0.0004) / size) * size : v; };
        pieces.forEach(function (piece) {
            const c = middle(piece.points), key = plan.zone ? plan.zone(piece.key, Math.hypot(away(c, 0), away(c, 1))) : loose(way, piece.key), xs = [], ys = [];
            Z.flat(piece.points, 4).forEach(function (p) { xs.push(p[0]); ys.push(p[1]); });
            const x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
            if (x0 > far[0] || x1 < -far[0] || y0 > far[1] || y1 < -far[1]) return;
            const n = Math.round(mod(c[0], plan.repeat && plan.repeat[0]) * 61 + mod(c[1], plan.repeat && plan.repeat[1]) * 257) + 1;
            if (keys.indexOf(key) < 0) keys.push(key);
            tiles.push({ shape: null, key: way && parts(way, plan, key) > 1 ? key + '#' + (way === 'chance' ? 0 : partOf(way, plan, key, piece, c)) : key, x: c[0], y: c[1], points: piece.points, size: Math.max(x1 - x0, y1 - y0) / 2, n: n, out: x0 > plan.view || x1 < -plan.view || y0 > plan.view || y1 < -plan.view });
        });
        if (way === 'chance') scatter(tiles, parts(way, plan, keys[0]));
        // Roles in the order of the list of colours: the same number for every opening
        const slot = function (key) { const found = plan.slots.filter(function (one) { return key.indexOf(one[0]) === 0; })[0]; return found ? found[1] : 'W'; }, rank = function (key) { for (let i = 0; i < plan.slots.length; i++) if (key.indexOf(plan.slots[i][0]) === 0) return i; return 99; };
        keys.sort(function (a, b) { return rank(a) - rank(b) || (a < b ? -1 : 1); });
        if (way) keys.splice(0, keys.length).forEach(function (key) { const count = parts(way, plan, key); if (count < 2) keys.push(key); else for (let i = 0; i < count; i++) keys.push(key + '#' + i); });
        tiles.forEach(function (tile) { tile.set = tile.orbit = keys.indexOf(tile.key); });
        const panel = { id: id, city: 'fes', use: plan.room, design: true, half: plan.view, round: plan.round || 0, tiles: tiles, sets: keys.length, repeat: plan.repeat, band: !!plan.band, line: plan.line, opening: plan.opening, open: open, way: way, ways: plan.ways, keys: keys, role: slot };
        // Before js/zellige-game-colors.js gives others: white, black, blue, yellow, turquoise and green
        const plain = { W: 'byed', K: 'khel', M: 'farouzi', N: 'khabouri', A: 'tirkwa', B: 'zenjari' }, base = keys.map(function (key) { return plain[slot(key)]; });
        panel.mood = plan.mood;
        panel.orbits = keys.map(function (key, i) { return { shape: null, color: base[i], tiles: tiles.filter(function (tile) { return tile.set === i; }) }; });
        tiles.forEach(function (tile) { tile.color = base[tile.set]; });
        return panel;
    }
    Z.panel = function (id, angle, way) { return find(id) ? design(id, angle, way) : old(id); };
    // The pattern as a drawing: only lines, one group for each kind of piece. To print and colour, or for a drawing software. size: in millimetres
    function drawing(panel, size) {
        const k = size / 2 / panel.half, far = panel.half, at = function (x, y) { return (x * k).toFixed(2) + ' ' + (y * k).toFixed(2); }, groups = {};
        panel.tiles.forEach(function (tile) {
            if (tile.out) return;
            const end = tile.points[tile.points.length - 1].slice(-2), name = tile.key || tile.shape;
            (groups[name] = groups[name] || []).push('M' + at(end[0], end[1]) + tile.points.map(function (p) { return p.length === 4 ? 'Q' + at(p[0], p[1]) + ' ' + at(p[2], p[3]) : 'L' + at(p[0], p[1]); }).join('') + 'z');
        });
        let edge = '<rect x="' + -size / 2 + '" y="' + -size / 2 + '" width="' + size + '" height="' + size + '"/>';
        if (panel.round) { const r = far / Math.cos(PI / panel.round); edge = '<path d="'; for (let i = 0; i < panel.round; i++) edge += (i ? 'L' : 'M') + at(polar(r, i * TAU / panel.round)[0], polar(r, i * TAU / panel.round)[1]); edge += 'z"/>'; }
        // Below: the flag of Morocco (3 for 2, the star in a circle of one sixth of the length) and the copyright
        const star = [0, 1, 2, 3, 4].map(function (i) { const a = -PI / 2 + i * 0.8 * PI; return (15 + 4.231 * Math.cos(a)).toFixed(3) + ' ' + (10 + 4.231 * Math.sin(a)).toFixed(3); }), tall = 9, flag = '<g transform="translate(' + -size / 2 + ' ' + (size / 2 + 3.5) + ') scale(' + tall / 20 + ')"><title>Maroc</title><path fill="#c1272d" d="M0 0H30V20H0z"/><path fill="none" stroke="#006233" stroke-width="0.4755" stroke-miterlimit="10" d="M' + star.join('L') + 'z"/></g>';
        return '<svg xmlns="http://www.w3.org/2000/svg" width="' + (size + 10) + 'mm" height="' + (size + 21) + 'mm" viewBox="' + (-size / 2 - 5) + ' ' + (-size / 2 - 5) + ' ' + (size + 10) + ' ' + (size + 21) + '"><title>' + panel.id + ' - feries.ma</title><defs><clipPath id="edge">' + edge + '</clipPath></defs><g fill="#ffffff" stroke="#222222" stroke-width="0.25" stroke-linejoin="round"><g clip-path="url(#edge)">' +
            Object.keys(groups).map(function (name, i) { return '<path id="piece-' + (i + 1) + '" d="' + groups[name].join('') + '"/>'; }).join('') + '</g><g fill="none" stroke-width="0.5">' + edge + '</g></g>' + flag + '<text x="' + (-size / 2 + tall * 1.5 + 3.5) + '" y="' + (size / 2 + 9.6) + '" font-family="Arial, sans-serif" font-size="5" font-weight="700" fill="#222222">© feries.ma</text></svg>';
    }
    window.ZelligeDesigns = { DESIGNS: DESIGNS, find: find, drawing: drawing, weave: weave, grid12: grid12 };
}());
