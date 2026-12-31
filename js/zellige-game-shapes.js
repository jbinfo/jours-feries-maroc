/* Shapes, colours and panels of the zellige game. Every panel is exact: the pieces fill the whole surface, without a gap and without an overlap.
   A shape is a closed list of points around 0,0: [x, y], or [cx, cy, x, y] for a curve. The names and what they mean are in _data/zellige_game.yml.
   The Tetouan shapes follow the table of drawings of H. Akdi and N. Achboun (2023); the names of Fez follow F. Z. Tazi and F. Brigui (2019) and C. Hoummad (2018) */
(function () {
    'use strict';

    const PI = Math.PI, TAU = PI * 2, Q = Math.SQRT1_2, ROOT = Math.SQRT2;
    const turned = function (p, a) { const c = Math.cos(a), s = Math.sin(a), out = []; for (let i = 0; i < p.length; i += 2) out.push(p[i] * c - p[i + 1] * s, p[i] * s + p[i + 1] * c); return out; };
    const moved = function (p, x, y) { return p.map(function (value, i) { return value + (i % 2 ? y : x); }); };
    const scaled = function (list, k) { return list.map(function (p) { return p.map(function (value) { return value * k; }); }); };

    /* ---------- Shapes ---------- */
    const regular = function (n, side, turn) { const r = side / 2 / Math.sin(PI / n), out = []; for (let i = 0; i < n; i++) out.push([r * Math.cos(turn + i * TAU / n), r * Math.sin(turn + i * TAU / n)]); return out; };
    // A star with n points between two circles
    const star = function (n, far, near) { const out = []; for (let i = 0; i < n * 2; i++) { const r = i % 2 ? near : far, a = i * PI / n; out.push([r * Math.cos(a), r * Math.sin(a)]); } return out; };
    // Lozenge with sides of 1; angle: the sharp one, on the left and on the right
    const lozenge = function (angle) { const a = angle * PI / 360; return [[Math.cos(a), 0], [0, Math.sin(a)], [-Math.cos(a), 0], [0, -Math.sin(a)]]; };
    const box = function (w, h) { return [[w / 2, h / 2], [-w / 2, h / 2], [-w / 2, -h / 2], [w / 2, -h / 2]]; };
    // Half of a shape, from the bottom to the top; the other half is its mirror
    const mirror = function (half) {
        const out = half.slice();
        for (let i = half.length - 1; i > 0; i--) { const p = half[i], b = half[i - 1], end = [-b[b.length - 2], b[b.length - 1]]; out.push(p.length === 4 ? [-p[0], p[1]].concat(end) : end); }
        return out;
    };
    const KHATEM = star(8, 1 + ROOT, Math.hypot(1 + Q, Q)), SIDE = 2 + ROOT, LONG = SIDE * 0.45, BAR = 4.4, THICK = 1.1;
    const moon = (function () { const out = []; for (let i = 0; i <= 18; i++) { const a = (0.27 + i * 1.46 / 18) * PI; out.push([Math.cos(a) * 1.5, Math.sin(a) * 1.5]); } for (let i = 1; i < 16; i++) { const a = (1.6265 - i * 1.253 / 16) * PI; out.push([0.52 + Math.cos(a) * 1.22, Math.sin(a) * 1.22]); } return out; }());
    const SHAPES = {
        // Fez
        khatem: { city: 'fes', points: KHATEM },
        drihem: { city: 'fes', points: scaled(KHATEM, 0.45) },
        saft: { city: 'fes', points: [[0.5 + Q, 0], [0.5, Q], [-0.5, Q], [-0.5 - Q, 0], [-0.5, -Q], [0.5, -Q]] },
        louza: { city: 'fes', points: lozenge(45) },
        louiza: { city: 'fes', points: scaled(lozenge(45), 0.55) },
        nzeq: { city: 'fes', points: lozenge(68) },
        mrabba: { city: 'fes', points: box(1, 1) },
        mkhemmes: { city: 'fes', points: regular(5, 1, -PI / 2) },
        mseddes: { city: 'fes', points: regular(6, 1, 0) },
        msebbaa: { city: 'fes', points: regular(7, 1, -PI / 2) },
        mtemmen: { city: 'fes', points: regular(8, 1, PI / 8) },
        qtib: { city: 'fes', points: box(3.6, 0.42) },
        bejmat: { city: 'fes', points: box(3, 1) },
        cherrafa: { city: 'fes', points: mirror([[1.5, 1.7], [1.5, 0.7], [1, 0.7], [1, 0], [0.5, 0], [0.5, -0.8], [0, -1.7]]) },
        hilal: { city: 'fes', points: moon },
        // The large star in the middle of a lamp of twenty-four
        qendil: { city: 'fes', points: star(24, ring(24, 4), ring(24, 3)) },
        // Tetouan
        khatem_kbira: { city: 'tetouan', points: KHATEM },
        tnachri: { city: 'tetouan', points: star(12, ring(12, 4), ring(12, 3)) },
        thmani: { city: 'tetouan', points: moveAll([[0, -SIDE / 2], [LONG, -SIDE / 2], [LONG + SIDE / 2, 0], [LONG, SIDE / 2], [0, SIDE / 2], [0, Q], [Q, 0], [0, -Q]], -(LONG + SIDE / 2) / 2, 0) },
        sbai: { city: 'tetouan', points: [[1.78, 0], [1.14, 1.74], [-0.15, 0.75], [-1.64, 1.13], [-1.02, 0], [-1.64, -1.13], [-0.15, -0.75], [1.14, -1.74]] },
        fassi: { city: 'tetouan', points: [[1, 1], [0, 0.55, -1, 1], [-0.55, 0, -1, -1], [0, -0.55, 1, -1], [0.55, 0, 1, 1]] },
        louza_t: { city: 'tetouan', points: [[1, 0], [0, 0.45, -1, 0], [0, -0.45, 1, 0]] },
        tawalta: { city: 'tetouan', points: [[2.94, -0.9], [2.24, -0.2], [0.94, -0.2], [0.94, 0.74], [0, 1.4], [-0.94, 0.74], [-0.94, -0.2], [-2.24, -0.2], [-2.94, -0.9], [-2.24, -1.6], [2.24, -1.6]] },
        zeghmi: { city: 'tetouan', points: bar(BAR, THICK, 0.32) },
        mzehriya: { city: 'tetouan', points: regular(8, 1, PI / 8) },
        tarbia: { city: 'tetouan', points: box(1, 1) },
        louiza_t: { city: 'tetouan', points: kite() },
        kemmouni: { city: 'tetouan', points: lozenge(60) },
        qtib_t: { city: 'tetouan', points: box(3.75, 1) },
        qrat: { city: 'tetouan', points: [[1, 0.5], [-1, 0.5], [0, -0.5]] },
        qratat: { city: 'tetouan', points: [[1.4, -1.8], [1.4, 0.8], [0, 1.8], [-1.4, 0.8], [-1.4, -1.8], [0, -0.8]] },
        cherrafa_t: { city: 'tetouan', points: scaled(mirror([[2.1, 3.1], [1.6, 2.8, 1.95, 2.45], [2.2, 2.2, 1.85, 1.9], [2.35, 1.1, 1.75, 0.6], [1.25, 0.15, 1.15, -0.35], [0.75, -0.45, 0.65, -0.95], [0.4, -1.4, 0.7, -1.75], [1, -2.2, 0.52, -2.5], [0.55, -3.1, 0, -3.15]]), 0.75) }
    };
    // Rosette of lozenges: distance of the points after k steps, for n branches
    function ring(n, k) { return Math.sin(k * PI / n) / Math.sin(PI / n); }
    function moveAll(list, x, y) { return list.map(function (p) { return moved(p, x, y); }); }
    // Long bar: the point of one enters the hollow of the next
    function bar(long, thick, tooth) { const x = long * 0.27, a = long / 2, h = thick / 2; return [[a, h], [x + tooth, h], [x, h - tooth], [x - tooth, h], [-x + tooth, h], [-x, h + tooth], [-x - tooth, h], [-a, h], [-a, -h], [-x - tooth, -h], [-x, -h + tooth], [-x + tooth, -h], [x - tooth, -h], [x, -h - tooth], [x + tooth, -h], [a, -h]]; }
    // Small almond of Tetouan: 120 degrees on one side, 30 on the other; its point is on the right
    function kite() { const half = Math.sin(PI / 3), far = 0.5 + half / Math.tan(PI / 12), mid = far / 2; return [[far - mid, 0], [0.5 - mid, half], [-mid, 0], [0.5 - mid, -half]]; }

    /* ---------- Colours, with the names of the workshops ---------- */
    // Measured on old walls: bright white, true black, cobalt, emerald, yellow, orange brown. The contrast makes the pattern
    const COLORS = {
        byed: '#eceeea', khabouri: '#f0c040', zenjari: '#1f7a5a', farouzi: '#3a7cc4', braya: '#1a2a86', tirkwa: '#3fb3ab', zefzoufi: '#8f1f1c', khel: '#151718', ziti: '#5f6b1f', qesbouri: '#7fae3f', qehwi: '#9a4f18', fanidi: '#e08a9e',
        // More glazes, seen in the riads and villas of today; for free creation only
        bej: '#dccaa6', werdi: '#edc4bb', asli: '#c9862a', tin: '#c4703e', limouni: '#e6792b', hmer: '#c4342b', mouf: '#9580bb', denjali: '#52264a', chibi: '#9fcbe4', nanai: '#a5d8bd', khezzi: '#123f36', rmadi: '#8a9197',
        abyed: '#f0eee6', sfer: '#eeb52f', khder: '#227a4a', zreq: '#2456a6', khel_t: '#18181b'
    };
    // The fire gives several tones of each colour: no two pieces are quite the same
    const TONES = {};
    Object.entries({
        byed: '#e3e9e9 #f3f3ee #e6e8e2', khabouri: '#e8b22f #f5cb55 #edba3a', zenjari: '#298765 #176550 #207f64 #1a6c48', farouzi: '#2f6db3 #4c8dd0 #3575bb', braya: '#12207a #2b3d94 #182670 #20339a', tirkwa: '#31a39d #55c2b8 #3fb0b5', zefzoufi: '#7a1618 #a22b22 #861a22',
        khel: '#0f1011 #1f2224 #171a20', ziti: '#525d18 #6e7a28 #5a6520', qesbouri: '#719f35 #8dba4e #7aa944', qehwi: '#a1500f #8a4516 #9d5d16', fanidi: '#d97a90 #e79bab #dd8896',
        bej: '#d2bd93 #e6d8ba #d8c49c', werdi: '#e6b5ab #f4d3cb #eabdb5', asli: '#bb761d #d79a42 #c27f28', tin: '#b26034 #d0804e #bc683a', limouni: '#db6a1b #ee8e45 #e07125', hmer: '#b22820 #d2483c #be2f2c', mouf: '#8570ae #a693c8 #8f7ab5', denjali: '#451d3e #62315a #4d2347', chibi: '#8dbedb #b1d7eb #97c5e0', nanai: '#94ccaf #b7e2cb #9dd2b6', khezzi: '#0d342c #1b4c42 #113b36', rmadi: '#7d848b #999fa5 #858c90',
        abyed: '#f6f4ee #e6e4da #ecebe4', sfer: '#e3a624 #f3c149 #e9ae33', khder: '#1b6b3f #2d8a56 #247448', zreq: '#1d4992 #3166b6 #2852a0', khel_t: '#111113 #222226 #1a1a20'
    }).forEach(function (one) { TONES[COLORS[one[0]]] = one[1].split(' '); });
    const PALETTES = { fes: ['byed', 'khabouri', 'zenjari', 'farouzi', 'braya', 'tirkwa', 'zefzoufi', 'khel', 'ziti', 'qesbouri', 'qehwi', 'fanidi'], more: ['bej', 'werdi', 'asli', 'tin', 'limouni', 'hmer', 'mouf', 'denjali', 'chibi', 'nanai', 'khezzi', 'rmadi'], tetouan: ['abyed', 'sfer', 'khder', 'zreq', 'khel_t'] };

    /* ---------- Panels ----------
       parts: [shape, x, y, turn in degrees, colour, size]; they are repeated by the symmetry of the panel:
       cell: half side of a square with mirrors on its four sides; spin: number of branches of a rosette; step: [x, y] simple repetition.
       across: other colour for the pieces of a shape that lean to the other side;
       half: half side of the visible part; round: number of sides of a panel that is not square; use: where the panel goes */
    const cell = function (half, view, parts) { return { cell: half, half: view, spin: 4, mirror: true, parts: parts }; };
    const fes24 = function () {
        const parts = [['qendil', 0, 0, 0, 'braya', 1]];
        // Ring k: lozenges with an angle of k times 15 degrees towards the middle
        const colors = { 4: 'khabouri', 5: 'byed', 6: 'zenjari', 7: 'khabouri', 8: 'zefzoufi', 9: 'byed', 10: 'farouzi', 11: 'khel' };
        for (let k = 4; k < 12; k++) {
            const flat = k > 6, square = k === 6;
            parts.push([square ? 'mrabba' : k === 9 ? 'louza' : 'nzeq', (ring(24, k - 1) + ring(24, k + 1)) / 2, 0, square ? 45 : flat ? 90 : 0, colors[k], 1, square || k === 9 ? 0 : flat ? 180 - k * 15 : k * 15, k % 2 ? 0 : 7.5]);
        }
        return { spin: 24, mirror: true, half: ring(24, 12) * Math.cos(PI / 24), round: 24, parts: parts, loose: 7 };
    };
    const PANELS = [
        { id: 'wall', city: 'fes', use: 'wall', shapes: ['khatem', 'saft', 'cherrafa'], make: function () { const plan = cell(2 + ROOT, 4 + ROOT * 2, [['khatem', 0, 0, 0, 'farouzi'], ['saft', 2.5607, 0.8536, 135, 'byed'], ['khatem', 3.4142, 3.4142, 0, 'zenjari']]); plan.across = { saft: 'khabouri' }; return plan; } },
        { id: 'fountain', city: 'fes', use: 'fountain', shapes: ['louza', 'mrabba', 'drihem'], make: function () { return cell(4.12132, 4.12132, [['khatem', 0, 0, 0, 'braya'], ['saft', 2.4142, 1.2071, 90, 'byed'], ['louza', 3.2678, 0.3536, 22.5, 'khabouri'], ['mrabba', 3.6213, 1.2071, 0, 'khel'], ['louza', 3.2678, 2.0607, 157.5, 'khabouri'], ['mrabba', 4.1213, 0, 45, 'khel'], ['khatem', 4.1213, 4.1213, 0, 'zenjari']]); } },
        { id: 'floor', city: 'fes', use: 'floor', shapes: ['bejmat', 'mseddes', 'qtib'], make: function () { return { step: [4, 4], spin: 4, mirror: false, half: 6, orbit: 'color', parts: [['mrabba', 0, 0, 0, 'zenjari', 2], ['bejmat', 0.5, 1.5, 0, 'tin'], ['mrabba', 4, 0, 0, 'khabouri', 2], ['bejmat', 4.5, 1.5, 0, 'byed'], ['bejmat', 5.5, -0.5, 90, 'byed'], ['bejmat', 3.5, -1.5, 0, 'byed'], ['bejmat', 2.5, 0.5, 90, 'byed']] }; } },
        { id: 'column', city: 'fes', use: 'column', shapes: ['louiza', 'mtemmen', 'hilal'], make: function () { return cell(5.12132, 5.12132, [['khatem', 0, 0, 0, 'zefzoufi'], ['louza', 2.0607, 0.8536, 112.5, 'khabouri'], ['mrabba', 2.4142, 1.7071, 45, 'byed'], ['saft', 3.2678, 0.8536, 45, 'zenjari'], ['louza', 3.2678, 2.0607, 157.5, 'khabouri'], ['mrabba', 2.9142, 2.9142, 0, 'khel'], ['louza', 4.2678, 0.3536, 22.5, 'khabouri'], ['mrabba', 4.6213, 1.2071, 0, 'byed'], ['saft', 4.2678, 2.5607, 135, 'farouzi'], ['mrabba', 5.1213, 0, 45, 'khel'], ['khatem', 5.1213, 5.1213, 0, 'braya']]); } },
        { id: 'table', city: 'fes', use: 'table', shapes: ['nzeq', 'mkhemmes', 'msebbaa', 'qendil'], make: fes24 },
        { id: 'patio', city: 'tetouan', use: 'wall', shapes: ['mzehriya', 'tarbia', 'cherrafa_t'], make: function () {
            const parts = [], d = 1 + ROOT, colors = ['khder', 'zreq', 'sfer', 'khel_t'];
            for (let i = 0; i < 4; i++) for (let j = 0; j <= i; j++) parts.push(['mzehriya', i * d, j * d, 0, 'abyed'], ['tarbia', (i + 0.5) * d, (j + 0.5) * d, 45, colors[(i + j) % 4]]);
            return { spin: 4, mirror: true, half: 2.5 * d, parts: parts };
        } },
        { id: 'stairs', city: 'tetouan', use: 'stairs', shapes: ['zeghmi', 'qtib_t', 'qratat'], make: function () {
            const parts = [], colors = ['abyed', 'zreq', 'sfer', 'khder'];
            for (let i = -5; i <= 5; i++) for (let j = -1; j <= 1; j++) parts.push(['zeghmi', (j + 0.5) * BAR, (i + 0.5) * THICK, 0, colors[(i + (j + 2) * 2 + 10) % 4]]);
            return { spin: 1, half: BAR, orbit: 'color', parts: parts };
        } },
        { id: 'bench', city: 'tetouan', use: 'bench', shapes: ['fassi', 'louza_t', 'sbai', 'tawalta'], make: function () {
            const parts = [], colors = ['khder', 'zreq', 'khel_t'];
            for (let i = 0; i < 4; i++) for (let j = 0; j <= i; j++) { parts.push(['fassi', i * 2, j * 2, 0, i === 1 && !j ? 'abyed' : colors[(i + j) % 3]], ['louza_t', i * 2 + 1, j * 2, 90, 'sfer']); if (j < i) parts.push(['louza_t', i * 2, j * 2 + 1, 0, 'sfer']); }
            return { spin: 4, mirror: true, half: 5, parts: parts };
        } },
        { id: 'source', city: 'tetouan', use: 'fountain', shapes: ['khatem_kbira', 'thmani', 'qrat'], make: function () {
            // Stars in the four corners, bars between them, and in the middle four octagons in a square
            const reach = LONG + SIDE / 2, d = SIDE + 2 * reach, half = d / 2, near = half - SIDE / 2, oct = near / (1 + ROOT), at = near / 2, cut = oct * Q;
            return { cell: half, spin: 4, mirror: true, half: half + 1 + ROOT, parts: [
                ['tarbia', 0, 0, 45, 'sfer', oct], ['mzehriya', at, at, 0, 'abyed', oct], ['qrat', near - cut / 2, 0, 270, 'khel_t', cut], ['qrat', near - cut / 4, near - cut / 4, 135, 'khel_t', cut * Q],
                ['khatem_kbira', half, half, 0, 'khel_t'], ['thmani', half - SIDE / 2 - reach / 2, half, 180, 'zreq'], ['qrat', 0, half - SIDE / 4, 180, 'khder', SIDE / 2], ['qrat', 0, half + SIDE / 4, 0, 'khder', SIDE / 2]] };
        } },
        { id: 'medal', city: 'tetouan', use: 'floor', shapes: ['tnachri', 'louiza_t', 'kemmouni'], make: function () {
            const half = Math.sin(PI / 3), far = 0.5 + half / Math.tan(PI / 12), side = half / Math.sin(PI / 12), notch = ring(12, 3), tip = ring(12, 4), outer = notch + far, corner = tip + side * 2 * Math.cos(PI / 6);
            const edge = corner * Math.cos(PI / 12), leg = side * Q;
            return { spin: 12, mirror: true, half: edge, round: 12, parts: [['tnachri', 0, 0, 0, 'abyed'], ['louiza_t', notch + far / 2, 0, 0, 'sfer', 1, 0, 15], ['kemmouni', tip + side * Math.cos(PI / 6), 0, 0, 'zreq', side], ['qrat', (outer + edge) / 2, 0, 270, 'khder', leg, 0, 15]] };
        } }
    ];
    // Other patterns, for free creation only
    const MORE = [
        { id: 'big', city: 'fes', make: function () { return cell(5.53553, 5.53553, [['khatem', 0, 0, 0, 'farouzi'], ['saft', 2.4142, 1.2071, 90, 'byed'], ['mrabba', 3.1213, 0, 45, 'khabouri'], ['saft', 3.9749, 0.8536, 135, 'zenjari'], ['saft', 3.6213, 2.4142, 0, 'zenjari'], ['mrabba', 4.8284, 1.7071, 45, 'khabouri'], ['louza', 5.182, 0.8536, 67.5, 'byed'], ['louza', 3.9749, 3.4749, 22.5, 'khabouri'], ['mrabba', 5.53553, 0, 45, 'khel'], ['mrabba', 4.8284, 3.1213, 45, 'byed'], ['mrabba', 5.53553, 2.4142, 45, 'khel'], ['khatem', 5.53553, 5.53553, 0, 'braya']]); } },
        { id: 'garden', city: 'fes', make: function () { return cell(5.32843, 5.32843, [['khatem', 0, 0, 0, 'braya'], ['louza', 2.0607, 0.8536, 112.5, 'khabouri'], ['mrabba', 2.4142, 1.7071, 45, 'byed'], ['saft', 3.2678, 0.8536, 45, 'zenjari'], ['mrabba', 3.1213, 2.4142, 45, 'byed'], ['mrabba', 4.1213, 0, 45, 'khabouri'], ['louza', 3.9749, 2.0607, 22.5, 'tirkwa'], ['louza', 4.4749, 1.5607, 67.5, 'tirkwa'], ['louza', 3.9749, 2.7678, 157.5, 'tirkwa'], ['mrabba', 3.6213, 3.6213, 0, 'khabouri'], ['saft', 5.3284, 0.7071, 0, 'zefzoufi'], ['mrabba', 5.3284, 1.9142, 0, 'byed'], ['mtemmen', 5.3284, 3.6213, 0, 'farouzi'], ['mrabba', 5.3284, 5.3284, 0, 'khel']]); } }
    ];

    /* ---------- Building a panel ---------- */
    const round = function (value) { const v = Math.round(value * 1000); return v === 0 ? 0 : v; };
    // Points of a shape with straight lines only
    function flat(list, steps) {
        const out = [];
        let last = list[list.length - 1].slice(-2);
        list.forEach(function (p) {
            if (p.length === 2) out.push(p);
            else for (let i = 1; i <= (steps || 8); i++) { const t = i / (steps || 8), u = 1 - t; out.push([u * u * last[0] + 2 * u * t * p[0] + t * t * p[2], u * u * last[1] + 2 * u * t * p[1] + t * t * p[3]]); }
            last = p.slice(-2);
        });
        // A curve that ends where the shape starts gives the first point twice
        const a = out[0], b = out[out.length - 1];
        if (out.length > 2 && Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) < 1e-6) out.pop();
        return out;
    }
    const bounds = function (list) { const xs = [], ys = []; flat(list).forEach(function (p) { xs.push(p[0]); ys.push(p[1]); }); return [Math.min.apply(null, xs), Math.min.apply(null, ys), Math.max.apply(null, xs), Math.max.apply(null, ys)]; };
    const middle = function (list) { let x = 0, y = 0; list.forEach(function (p) { x += p[p.length - 2]; y += p[p.length - 1]; }); return [x / list.length, y / list.length]; };
    const made = {};
    // { id, city, use, half, round, tiles: [{ shape, color, x, y, points, orbit, set, edge }], orbits: [{ shape, color, tiles }], sets }. edge: cut by the frame, laid before the game starts
    function panel(id) {
        if (made[id]) return made[id];
        const from = PANELS.concat(MORE).filter(function (one) { return one.id === id; })[0], plan = from.make(), tiles = [], seen = {}, spin = plan.spin || 1, half = plan.half;
        const inside = function (x, y) { if (!plan.round) return Math.max(Math.abs(x), Math.abs(y)) <= half + 1e-3; const r = Math.hypot(x, y), part = TAU / plan.round, a = Math.atan2(y, x), off = a - Math.round(a / part - 0.5) * part - part / 2; return r * Math.cos(off) <= half + 1e-3; };
        const shifts = [];
        if (plan.cell) for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) shifts.push([i * plan.cell * 2, j * plan.cell * 2]);
        else if (plan.step) for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) shifts.push([(i + j) * plan.step[0], (i - j) * plan.step[1]]);
        else shifts.push([0, 0]);
        const point = function (p) { const out = []; for (let i = 0; i < p.length; i += 2) out.push(p[i], -p[i + 1]); return out; };
        // Which way a long piece leans: towards the top right or towards the top left
        const lean = function (points) { let sum = 0; const c = middle(points); points.forEach(function (p) { sum += (p[0] - c[0]) * (p[1] - c[1]); }); return sum > 0; };
        plan.parts.forEach(function (part, group) {
            const other = plan.across && plan.across[part[0]];
            const shape = part[6] ? { points: lozenge(part[6]) } : SHAPES[part[0]], late = (part[7] || 0) * PI / 180, own = part[3] * PI / 180;
            const base = scaled(shape.points, part[5] || 1).map(function (p) { return turned(moved(turned(p, own), part[1], part[2]), late); }), home = turned([part[1], part[2]], late);
            for (let m = 0; m < (plan.mirror ? 2 : 1); m++) for (let k = 0; k < spin; k++) {
                const a = k * TAU / spin, change = function (p) { return turned(m ? point(p) : p, a); }, at = change(home), one = base.map(change);
                shifts.forEach(function (shift) {
                    const x = at[0] + shift[0], y = at[1] + shift[1], key = [round(x), round(y)].join();
                    if (seen[key] || Math.abs(x) > half + 5 || Math.abs(y) > half + 5) return;
                    const points = one.map(function (p) { return moved(p, shift[0], shift[1]); });
                    const near = bounds(points), limit = half - 1e-3;
                    if (plan.round ? !inside(x, y) : near[0] > limit || near[1] > limit || near[2] < -limit || near[3] < -limit) return;
                    seen[key] = true;
                    tiles.push({ shape: part[0], color: other && lean(points) ? other : part[4], x: x, y: y, points: points, edge: !inside(x, y) || (plan.loose && group >= plan.loose), group: group, turn: m ? a - own : a + own + late });
                });
            }
        });
        // Pieces that the symmetry of the panel exchanges are laid together
        const orbits = {}, order = [];
        tiles.forEach(function (tile) {
            if (tile.edge) return;
            let key = '';
            if (plan.orbit === 'color') key = tile.shape + tile.color;
            else for (let k = 0; k < spin; k++) for (let m = 0; m < 2; m++) { const p = turned(m ? [tile.x, -tile.y] : [tile.x, tile.y], k * TAU / spin), name = [round(p[0] + 5000), round(p[1] + 5000)].join(); if (name > key) key = name; }
            key += tile.shape;
            if (!orbits[key]) order.push(orbits[key] = { shape: tile.shape, color: tile.color, far: Math.hypot(tile.x, tile.y), tiles: [] });
            orbits[key].tiles.push(tile);
        });
        order.sort(function (a, b) { return a.far - b.far; });
        // Never more than eight groups: the outer ones join a group with the same shape and the same colour
        for (let i = order.length - 1; i > 0 && order.length > 8; i--) for (let j = i - 1; j >= 0; j--) if (order[j].shape === order[i].shape && order[j].color === order[i].color) { order[j].tiles = order[j].tiles.concat(order[i].tiles); order.splice(i, 1); break; }
        order.forEach(function (group, i) { group.tiles.forEach(function (tile) { tile.orbit = i; }); });
        // The pieces of the edge take the colour of the closest group that looks like them
        const gap = function (tile, group) { return (group.shape === tile.shape ? 0 : 1000) + (group.color === tile.color ? 0 : 500) + Math.abs(group.far - Math.hypot(tile.x, tile.y)); };
        tiles.forEach(function (tile) { if (tile.edge) tile.orbit = order.reduce(function (best, group, i) { return gap(tile, group) < gap(tile, order[best]) ? i : best; }, 0); });
        // For free creation: pieces that change colour together, also those of the edge
        const fold = function (v) { const c = plan.cell; if (!c) return v; const m = Math.abs(v) % (2 * c); return m > c ? 2 * c - m : m; }, sets = {};
        let sum = 0;
        tiles.forEach(function (tile) {
            let key = tile.shape;
            if (plan.orbit === 'color') key += tile.color;
            else if (plan.cell) { const a = fold(tile.x), b = fold(tile.y); key += Math.round(Math.max(a, b) * 100) + '_' + Math.round(Math.min(a, b) * 100) + (plan.across ? tile.color : ''); }
            else { let best = ''; for (let k = 0; k < spin; k++) for (let m = 0; m < 2; m++) { const q = turned(m ? [tile.x, -tile.y] : [tile.x, tile.y], k * TAU / spin), name = [Math.round(q[0] * 100) + 5000, Math.round(q[1] * 100) + 5000].join(); if (name > best) best = name; } key += best; }
            if (sets[key] === undefined) sets[key] = sum++;
            tile.set = sets[key];
        });
        return (made[id] = { id: id, city: from.city, use: from.use, half: half, round: plan.round || 0, tiles: tiles, orbits: order, sets: sum });
    }

    window.ZelligeShapes = { SHAPES: SHAPES, COLORS: COLORS, TONES: TONES, PALETTES: PALETTES, PANELS: PANELS, MORE: MORE, panel: panel, flat: flat, bounds: bounds };
}());
