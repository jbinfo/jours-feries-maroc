/* Drawings of the zellige game: glazed and raw pieces, workshop, kiln, tools, real hands, what each shape looks like, and the places where a panel goes. Everything is drawn in code.
   The world is 900 high; its width follows the screen. The pen and the large hands come from js/olive-game-art.js, the people from js/ramadan-game-people.js */
(function () {
    'use strict';

    const O = window.OliveGameArt, Z = window.ZelligeShapes, pen = O.pen, mix = O.mix, dice = O.dice, picture = O.picture, clamp = O.clamp, INK = O.INK, TAU = Math.PI * 2;
    const CLAY = '#c08a63', WET = '#a97f62', BACK = '#cf8f62', BLANK = '#dccdb4';

    /* ---------- One piece ---------- */
    function trace(points) {
        const path = new Path2D(), start = points[points.length - 1].slice(-2);
        path.moveTo(start[0], start[1]);
        points.forEach(function (p) { if (p.length === 4) path.quadraticCurveTo(p[0], p[1], p[2], p[3]); else path.lineTo(p[0], p[1]); });
        path.closePath();
        return path;
    }
    const pathOf = function (tile) { return tile.path || (tile.path = trace(tile.points)); };
    // Every piece is a little different, as when it is made by hand. n: any number
    const uneven = function (color, n) { const v = Math.abs(Math.sin(n * 12.9898) * 43758.5453) % 1; return v < 0.5 ? mix(color, '#ffffff', (0.5 - v) * 0.16) : mix(color, '#1a1020', (v - 0.5) * 0.2); };
    // face: 'front' glazed, 'back' clay with its cut edge, 'raw' wet or painted before the fire. px: size of one unit of the world
    function piece(ctx, path, color, face, px, n, x, y, size) {
        const r = size || 1.2, tones = Z.TONES[color];
        ctx.save();
        if (face !== 'back' && face !== 'raw' && tones) { glaze(ctx, path, color, tones, px, n || 1, x, y, r); ctx.restore(); return; }
        ctx.fillStyle = uneven(face === 'back' ? BACK : face === 'raw' ? mix(color, '#d8c4a8', 0.42) : color, n || 1);
        ctx.fill(path);
        if (face === 'back') {
            ctx.clip(path);
            ctx.lineJoin = 'round';
            ctx.strokeStyle = 'rgba(110,55,25,.5)'; ctx.lineWidth = px * 7; ctx.stroke(path);
            ctx.strokeStyle = 'rgba(255,225,190,.4)'; ctx.lineWidth = px * 2; ctx.stroke(path);
        }
        ctx.restore();
    }
    // The glaze after the fire: flat, without any reflection. Each piece has its own tone, and a large one goes slowly from one tone to another
    function glaze(ctx, path, color, tones, px, n, x, y, r) {
        const any = function (k) { const v = Math.sin((n + k * 7.13) * 12.9898) * 43758.5453; return v - Math.floor(v); }, tone = function (k) { return mix(tones[Math.floor(any(k) * tones.length)], color, any(k + 1) * 0.5); };
        if (r / px < 12) { ctx.fillStyle = tone(1); ctx.fill(path); return; }
        const a = any(2) * TAU, dx = Math.cos(a) * r, dy = Math.sin(a) * r, ground = ctx.createLinearGradient(x - dx, y - dy, x + dx, y + dy), one = tone(3);
        ground.addColorStop(0, one); ground.addColorStop(1, mix(one, tone(5), 0.55));
        ctx.fillStyle = ground; ctx.fill(path);
    }
    const joint = function (ctx, path, px, city) { ctx.strokeStyle = city === 'tetouan' ? '#b5ada0' : 'rgba(62,58,54,.8)'; ctx.lineWidth = px * (city === 'tetouan' ? 2.4 : 0.9); ctx.lineJoin = 'round'; ctx.stroke(path); };
    // A shape alone, fitted into a circle of radius r around 0,0
    const alone = {};
    function shape(ctx, id, r, color, face, turn) {
        const one = alone[id] || (alone[id] = (function () { const points = Z.SHAPES[id].points, box = Z.bounds(points); return { path: trace(points), box: box, x: (box[0] + box[2]) / 2, y: (box[1] + box[3]) / 2, r: Math.hypot(box[2] - box[0], box[3] - box[1]) / 2 }; }())), k = r / one.r * 1.12;
        ctx.save();
        if (turn) ctx.rotate(turn);
        ctx.scale(k, k);
        ctx.translate(-one.x, -one.y);
        piece(ctx, one.path, color, face || 'front', 1 / k, 3, one.x, one.y, one.r * 0.8);
        ctx.strokeStyle = INK; ctx.lineWidth = 2.4 / k; ctx.lineJoin = 'round'; ctx.stroke(one.path);
        ctx.restore();
        return k;
    }

    /* ---------- A panel, painted once ----------
       size: in units of the world; k: points for one unit; o: { colors: colour of each group, sets: colour of each set, face, only: function (tile) } */
    function outline(panel, r) {
        const path = new Path2D();
        if (!panel.round) { path.rect(-r, -r, r * 2, r * 2); return path; }
        for (let i = 0; i < panel.round; i++) { const a = i * TAU / panel.round, far = r / Math.cos(Math.PI / panel.round); path[i ? 'lineTo' : 'moveTo'](Math.cos(a) * far, Math.sin(a) * far); }
        path.closePath();
        return path;
    }
    const paint = function (tile, o) { return o.sets ? Z.COLORS[o.sets[tile.set]] || BLANK : Z.COLORS[o.colors && o.colors[tile.orbit] ? o.colors[tile.orbit] : tile.color]; };
    function panelOn(ctx, panel, size, o) {
        const scale = size / 2 / panel.half, px = 1 / scale;
        ctx.save();
        ctx.scale(scale, scale);
        ctx.clip(outline(panel, panel.half));
        panel.tiles.forEach(function (tile, i) {
            if (o.only && !o.only(tile)) return;
            if (tile.out && !o.all) return;
            const path = pathOf(tile);
            piece(ctx, path, paint(tile, o), o.face || 'front', px, tile.n || i + 1, tile.x, tile.y, tile.size || 1.1);
            joint(ctx, path, tile.key === 'band' ? px * 0.6 : px, panel.city);
        });
        ctx.restore();
    }
    const panelPicture = function (panel, size, k, o) { const extra = panel.round ? size * 0.52 : size / 2; return picture([-extra, -extra, extra * 2, extra * 2], k, function (p, c) { panelOn(c, panel, size, o || {}); }); };

    /* ---------- Hands and tools ---------- */
    // A closed hand around a handle that goes up from 0,0. tool(p) is drawn between the palm and the fingers
    function fist(ctx, x, y, size, looks, turn, tool) {
        const p = pen(ctx), skin = looks.skin, dark = mix(skin, '#7a2a1a', 0.42), light = mix(skin, '#ffffff', 0.35);
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(size, size);
        ctx.rotate(turn || 0);
        // The arm leaves towards the bottom, on the right
        p.limb([[24, 22], [52, 74, 78, 150]], skin, 34);
        p.limb([[50, 74], [66, 108, 86, 170], [360, 970]], looks.sleeve, 54);
        p.limb([[44, 62], [48, 70]], looks.trim, 56);
        p.both('M2 -26Q26 -36 40 -14Q50 12 40 34Q22 46 4 34z', skin, 2.6);
        tool(p);
        [[-19, 0], [-6, -2], [7, -2], [19, 1]].forEach(function (f, i) { p.limb([[26, f[0] + 3], [4, f[0] - 4, -12 + f[1], f[0] + 3]], skin, 12.5 - i * 0.6); p.line('M' + (-1 + f[1]) + ' ' + (f[0] - 2) + 'q-2 3 0 6', dark, 1.3); });
        p.limb([[30, -14], [18, -36, -2, -31]], skin, 14);
        p.at(-3, -31, 0.2, 1, function () { p.oval(-1, 0, 5, 3.9, light, 1); });
        p.line('M34 -4Q38 8 34 20', dark, 1.6);
        ctx.restore();
    }
    // Two fingers that hold something; the arm goes as far as the edge of the screen. turn: 0 from below, -1.95 from the top right
    function reach(ctx, x, y, looks, size, turn) { ctx.save(); ctx.translate(x, y); ctx.rotate(turn); O.bigHand(ctx, 0, 0, 1, looks, 'bread', size, [70, 1500 / size]); ctx.restore(); }
    // The menqach: iron head, sharp on both sides, handle of apricot wood. The edge that strikes is at -54, -104
    const hammer = function (p) {
        p.both('M-6 44L-6 -96H6L6 44Q0 50 -6 44z', '#b9793f', 2.4);
        p.line('M-2 -70V38', '#8a5426', 1.6);
        p.both('M-54 -128L-20 -116H20L54 -128V-80L20 -92H-20L-54 -80z', '#6d7380', 2.6);
        p.fill('M-54 -128L-34 -121V-87L-54 -80z', '#c9d0da'); p.fill('M54 -128L34 -121V-87L54 -80z', '#c9d0da');
        p.line('M-54 -127V-81M54 -127V-81', '#ffffff', 2.6);
        p.line('M-18 -112H18', '#9aa1ae', 2.4);
        p.both('M-9 -122h18v10h-18z', '#8a5426', 1.8);
    };
    // The end of the knife and of the brush is at 0, -112
    const knife = function (p) { p.both('M-7 44L-8 -34H8L7 44Q0 50 -7 44z', '#8a5426', 2.4); p.both('M-7 -34L-6 -90L0 -112L6 -90L7 -34z', '#cfd6de', 2.2); p.line('M2 -92V-38', '#ffffff', 2); };
    const brush = function (color) { return function (p) { p.both('M-4 56L-5 -50H5L4 56z', '#c8955a', 2); p.both('M-6 -50h12v-16h-12z', '#8d95a3', 2); p.both('M-7 -66Q-10 -90 0 -112Q10 -90 7 -66z', color || '#d9c7a4', 2.2); p.line('M-2 -72Q-3 -88 0 -100', 'rgba(255,255,255,.55)', 2); }; };
    // A round sieve full of plaster, seen from the side a little from above
    function sieve(ctx, x, y, r) { const p = pen(ctx); p.both('M' + (x - r) + ' ' + y + 'v' + r * 0.42 + 'Q' + x + ' ' + (y + r * 0.95) + ' ' + (x + r) + ' ' + (y + r * 0.42) + 'v' + -r * 0.42 + 'z', '#c9945a', 2.6); p.oval(x, y, r, r * 0.34, '#e8cfa0', 2.4); p.oval(x, y + 2, r * 0.84, r * 0.26, '#fdfbf4'); p.line('M' + (x - r * 0.5) + ' ' + (y - 3) + 'q' + r * 0.4 + ' ' + -r * 0.3 + ' ' + r * 0.9 + ' 2', '#e2ddcf', 3); }
    function sponge(ctx, x, y, r) { const p = pen(ctx); p.at(x, y, -0.15, r / 40, function () { p.both('M-40 -18Q-38 -28 -26 -26H28Q42 -26 40 -12V14Q40 26 26 24H-28Q-42 26 -40 12z', '#f3c64e', 2.6); [[-24, -10, 4], [-6, -16, 3], [14, -8, 5], [28, -16, 3], [-14, 8, 5], [6, 12, 3], [26, 10, 4], [-30, 14, 3]].forEach(function (h) { p.oval(h[0], h[1], h[2], h[2] * 0.8, '#d49b22'); }); }); }
    function bucket(ctx, x, y, size, turn) { const p = pen(ctx); p.at(x, y, turn || 0, size, function () { p.line('M-26 -26Q0 -64 26 -26', '#5d6472', 4); p.both('M-30 -28H30L23 28Q0 36 -23 28z', '#a9b4c2', 2.8); p.line('M-28 -10Q0 -2 28 -10M-25 10Q0 18 25 10', '#7f8a99', 3); p.oval(0, -28, 30, 9, '#8fd0ee', 2.6); p.oval(-8, -29, 11, 3, '#dff5ff'); }); }

    /* ---------- Bowls of colour. name: [arabic, latin] or nothing when the board is covered ---------- */
    function bowl(ctx, x, y, r, color, name, o) {
        const p = pen(ctx), state = o || {};
        p.oval(x, y + r * 0.72, r * 0.86, r * 0.18, 'rgba(40,20,20,.28)');
        p.both('M' + (x - r) + ' ' + y + 'Q' + (x - r * 0.9) + ' ' + (y + r * 0.8) + ' ' + (x - r * 0.4) + ' ' + (y + r * 0.8) + 'H' + (x + r * 0.4) + 'Q' + (x + r * 0.9) + ' ' + (y + r * 0.8) + ' ' + (x + r) + ' ' + y + 'z', '#c67f4e', 2.8);
        p.line('M' + (x - r * 0.93) + ' ' + (y + r * 0.26) + 'Q' + x + ' ' + (y + r * 0.62) + ' ' + (x + r * 0.93) + ' ' + (y + r * 0.26), '#e7a874', 3);
        p.oval(x, y, r, r * 0.34, '#dd9a66', 2.8);
        p.oval(x, y + 2, r * 0.86, r * 0.27, color, 1.6);
        p.oval(x - r * 0.3, y - r * 0.05, r * 0.26, r * 0.07, 'rgba(255,255,255,.45)');
        if (state.glow) { ctx.save(); ctx.globalAlpha = 0.5 + 0.5 * Math.sin((state.time || 0) * 7); ctx.strokeStyle = '#fff3b8'; ctx.lineWidth = 6; ctx.beginPath(); ctx.ellipse(x, y, r * 1.1, r * 0.46, 0, 0, TAU); ctx.stroke(); ctx.restore(); }
        if (state.lid !== undefined) { const lift = state.lid; p.oval(x, y - 6 - lift * 60, r * 0.98, r * 0.32, '#b06a3c', 2.8); p.oval(x, y - 14 - lift * 60, r * 0.2, r * 0.13, '#8a4c28', 2.2); }
        board(ctx, x, y + r * 1.16, r * 2.06, name, state.big);
    }
    // A small board with the name in Arabic letters and in Latin letters
    function board(ctx, x, y, width, name, big) {
        if (big && big !== 1) { ctx.save(); ctx.translate(x, y); ctx.scale(big, big); board(ctx, 0, 0, width / big, name); ctx.restore(); return; }
        const p = pen(ctx), h = 46;
        p.both('M' + (x - width / 2 + 6) + ' ' + (y - h / 2) + 'h' + (width - 12) + 'q6 0 6 6v' + (h - 12) + 'q0 6 -6 6h' + (12 - width) + 'q-6 0 -6 -6v' + (12 - h) + 'q0 -6 6 -6z', name ? '#fff6dc' : '#c9a57a', 2.2);
        if (!name) { p.line('M' + (x - 8) + ' ' + (y - 6) + 'q0 -9 8 -9q9 0 8 8q-1 6 -8 9v4M' + x + ' ' + (y + 13) + 'v1', '#6b4322', 4.5); return; }
        write(ctx, name[0], x, y - 3, 22, '#3b1d12', width - 12, true);
        write(ctx, name[1], x, y + 15, 14.5, '#8a4c28', width - 12);
    }
    function write(ctx, text, x, y, size, color, most, arabic, line) {
        ctx.save();
        ctx.textAlign = 'center';
        ctx.direction = arabic ? 'rtl' : 'ltr';
        ctx.font = '700 ' + size + 'px ' + (arabic ? '"El Messiri", Cairo, sans-serif' : 'Cairo, sans-serif');
        if (line) { ctx.lineJoin = 'round'; ctx.lineWidth = size * 0.2; ctx.strokeStyle = line; ctx.strokeText(text, x, y, most); }
        ctx.fillStyle = color;
        ctx.fillText(text, x, y, most);
        ctx.restore();
    }

    /* ---------- The workshop ---------- */
    // Horseshoe arch: middle x, foot y, half width, height
    const arch = function (x, y, w, h) { const r = w * 1.06, top = y - h + r; return 'M' + (x - w) + ' ' + y + 'V' + (top + r * 0.35) + 'A' + r + ' ' + r + ' 0 1 1 ' + (x + w) + ' ' + (top + r * 0.35) + 'V' + y + 'z'; };
    const STYLE = {
        fes: { wall: '#ecd3a6', low: '#d9b27c', floor: '#b9774c', line: '#9b5d38', wood: '#6e4630', band: '#1f7a5a', sky: '#8fcdea', far: '#e2c79a' },
        tetouan: { wall: '#f6f3ea', low: '#dfe6e4', floor: '#c08a63', line: '#a06c48', wood: '#2f6f5a', band: '#2456a6', sky: '#8cc7ec', far: '#fbfaf5' }
    };
    // What is seen through the arch: roofs of the old town and hills
    function town(p, ctx, x, y, w, h, city) {
        const s = STYLE[city], next = dice(city === 'fes' ? 5 : 9);
        p.fill('M' + (x - w) + ' ' + (y - h) + 'h' + 2 * w + 'v' + h + 'h' + -2 * w + 'z', s.sky);
        p.fill('M' + (x - w) + ' ' + (y - h * 0.44) + 'Q' + (x - w * 0.4) + ' ' + (y - h * 0.72) + ' ' + x + ' ' + (y - h * 0.5) + 'T' + (x + w) + ' ' + (y - h * 0.56) + 'V' + y + 'H' + (x - w) + 'z', city === 'fes' ? '#8fae76' : '#6f9a86');
        for (let row = 0; row < 3; row++) for (let i = -1; i < 7; i++) {
            const bw = w / 2.6, bx = x - w + i * bw + (row % 2) * bw * 0.5, bh = next.between(0.18, 0.3) * h, by = y - h * (0.24 - row * 0.13), color = mix(s.far, city === 'fes' ? '#c98f58' : '#cfd9dc', next() * 0.45);
            p.both('M' + bx + ' ' + (by + h * 0.3) + 'v' + -(bh + h * 0.1) + 'h' + bw + 'v' + (bh + h * 0.1) + 'z', color, 1.2);
            p.fill('M' + (bx + bw * 0.38) + ' ' + (by + h * 0.12 - bh * 0.7) + 'h' + bw * 0.22 + 'v' + bh * 0.3 + 'h' + -bw * 0.22 + 'z', '#5b4a52');
            if (next() < 0.35) p.fill('M' + (bx - 2) + ' ' + (by + h * 0.2 - bh) + 'h' + (bw + 4) + 'v5h' + -(bw + 4) + 'z', city === 'fes' ? '#1d8a4e' : '#b85a38');
        }
    }
    function workshop(W, H, k, city, floor) {
        const s = STYLE[city];
        return picture([0, 0, W, H], k, function (p, ctx) {
            const next = dice(21), blend = ctx.createLinearGradient(0, 0, 0, floor);
            blend.addColorStop(0, mix(s.wall, '#7a4a30', 0.22)); blend.addColorStop(1, s.wall);
            ctx.fillStyle = blend; ctx.fillRect(0, 0, W, floor);
            // Old plaster
            for (let i = 0; i < 26; i++) { ctx.fillStyle = 'rgba(120,70,40,.05)'; ctx.beginPath(); ctx.ellipse(next() * W, next() * floor, next.between(20, 90), next.between(8, 30), 0, 0, TAU); ctx.fill(); }
            // Beams
            ctx.fillStyle = s.wood; ctx.fillRect(0, 96, W, 16); ctx.fillStyle = mix(s.wood, '#ffffff', 0.18); ctx.fillRect(0, 96, W, 4);
            for (let x = 20; x < W; x += 74) { ctx.fillStyle = mix(s.wood, '#000000', 0.2); ctx.fillRect(x, 112, 18, 13); }
            const door = function (x, w, h) { ctx.save(); ctx.clip(new Path2D(arch(x, floor - 150, w, h))); town(p, ctx, x, floor - 150, w * 1.15, h, city); ctx.restore(); p.line(arch(x, floor - 150, w, h), INK, 16); p.line(arch(x, floor - 150, w, h), mix(s.wall, '#ffffff', 0.4), 11); p.both('M' + (x - w - 18) + ' ' + (floor - 156) + 'h' + (w * 2 + 36) + 'v14h' + -(w * 2 + 36) + 'z', '#e8d2a6', 2); };
            const shelf = function (x, y, w) {
                p.both('M' + x + ' ' + y + 'h' + w + 'v10h' + -w + 'z', s.wood, 2);
                for (let at = x + 26, i = 0; at < x + w - 18; i++) {
                    const color = Z.COLORS[Z.PALETTES[city][Math.floor(next() * 5)]];
                    if (i % 3 === 2) { for (let j = 0; j < 4; j++) p.both('M' + (at - 20) + ' ' + (y - 9 - j * 9) + 'h40v9h-40z', mix(color, BACK, j % 2 * 0.7), 1.4); at += 58; }
                    else { p.both('M' + (at - 9) + ' ' + (y - 40) + 'h18q-3 8 6 14q8 14 -3 26h-24q-11 -12 -3 -26q9 -6 6 -14z', i % 3 ? color : '#c67f4e', 1.8); p.line('M' + (at - 13) + ' ' + (y - 16) + 'h26', 'rgba(255,255,255,.6)', 2.6); at += 48; }
                }
            };
            if (W < 620) { door(W * 0.5, 92, 250); shelf(-10, floor - 270, W * 0.24); shelf(W * 0.8, floor - 270, W * 0.24); }
            else { door(W * 0.2, 120, 330); door(W * 0.8, 120, 330); shelf(W * 0.36, floor - 330, W * 0.28); if (W > 1300) { shelf(-20, floor - 300, W * 0.09); shelf(W * 0.92, floor - 300, W * 0.1); } }
            // Low part of the wall, with a line of small pieces
            ctx.fillStyle = s.low; ctx.fillRect(0, floor - 74, W, 74);
            for (let x = 0; x < W + 30; x += 30) { ctx.save(); ctx.translate(x, floor - 74); ctx.scale(8.4, 8.4); piece(ctx, new Path2D('M1.6 0L0 1.6L-1.6 0L0 -1.6z'), (x / 30) % 2 ? s.band : '#f0c040', 'front', 0.12, x + 1, 0, 0, 1); ctx.restore(); }
            const ground = ctx.createLinearGradient(0, floor, 0, H);
            ground.addColorStop(0, mix(s.floor, '#3b1d12', 0.25)); ground.addColorStop(1, s.floor);
            ctx.fillStyle = ground; ctx.fillRect(0, floor, W, H - floor);
            ctx.strokeStyle = s.line; ctx.lineWidth = 2;
            [0, 0.12, 0.3, 0.56, 0.9].forEach(function (t) { const y = floor + (H - floor) * t; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); });
            for (let i = -12; i <= 12; i++) { ctx.beginPath(); ctx.moveTo(W / 2 + i * 60, floor); ctx.lineTo(W / 2 + i * 150, H); ctx.stroke(); }
        });
    }

    /* ---------- The kiln. Foot at 0,0; about 520 wide and 560 high. heat: 0 to 1 ---------- */
    const DOME = 'M-250 0V-220Q-250 -520 0 -540Q250 -520 250 -220V0z', DOOR = 'M-150 -196V-330Q-150 -450 0 -456Q150 -450 150 -330V-196z', MOUTH = 'M-86 0V-66Q-86 -138 0 -140Q86 -138 86 -66V0z';
    let bricks = null;
    function kiln(ctx, heat, time, inside) {
        const p = pen(ctx), key = Math.round((ctx.getTransform ? ctx.getTransform().a : 1) * 8);
        if (!bricks || bricks.key !== key) bricks = { key: key, pic: picture([-262, -600, 524, 606], Math.max(0.6, key / 8), function (q, c) {
            q.both('M-34 -530v-52h68v52z', '#a9643c', 3); q.both('M-44 -596h88v16h-88z', '#8a4c28', 3);
            q.both(DOME, '#c4774a', 4);
            q.inside(DOME, function () { const next = dice(3); for (let row = 0; row < 22; row++) for (let i = -6; i < 6; i++) { const x = i * 50 + (row % 2) * 25, y = -row * 26; c.fillStyle = mix('#c4774a', next() < 0.5 ? '#8f4b2b' : '#e39a66', next() * 0.4); c.fillRect(x + 1.5, y - 24.5, 47, 23); } c.fillStyle = 'rgba(60,20,20,.16)'; c.fillRect(110, -560, 150, 570); });
            q.line(DOME, INK, 4);
            q.line(DOOR, INK, 26); q.line(DOOR, '#e7a874', 20); q.line(MOUTH, INK, 24); q.line(MOUTH, '#e7a874', 18);
        }) };
        bricks.pic.put(ctx);
        // Warm bricks
        ctx.save(); ctx.globalAlpha = heat * 0.35; p.fill(DOME, '#ff5a1e'); ctx.restore();
        p.fill(DOOR, mix('#2a1218', '#ff8a2a', clamp(heat * 1.05, 0, 1)));
        p.inside(DOOR, inside);
        p.line(DOOR, INK, 3);
        p.fill(MOUTH, '#230d12');
        p.inside(MOUTH, function () { flames(ctx, 0, 4, 160, 30 + heat * 130, time); });
        p.line(MOUTH, INK, 3);
    }
    function flames(ctx, x, y, w, h, time) {
        [['#e5401c', 1], ['#ff8f1f', 0.72], ['#ffe27a', 0.42]].forEach(function (layer, n) {
            ctx.fillStyle = layer[0];
            ctx.beginPath(); ctx.moveTo(x - w / 2 * layer[1], y);
            for (let i = 0; i < 5; i++) { const x0 = x - w / 2 * layer[1] + i * w * layer[1] / 5, step = w * layer[1] / 5, top = h * layer[1] * (0.62 + 0.38 * Math.sin(time * (7 + i) + i * 1.9 + n)); ctx.quadraticCurveTo(x0 + step * 0.1, y - top * 0.6, x0 + step * 0.5 + Math.sin(time * 5 + i) * 5, y - top); ctx.quadraticCurveTo(x0 + step * 0.9, y - top * 0.5, x0 + step, y - h * 0.12); }
            ctx.lineTo(x + w / 2 * layer[1], y); ctx.closePath(); ctx.fill();
        });
    }

    /* ---------- What the shape reminds of. Drawn around 0,0, about 200 wide ---------- */
    const THINGS = {
        seal: function (p) { p.oval(0, 26, 58, 58, '#f0b92a', 5); p.oval(0, 26, 42, 42, '#fff8e6', 4); p.at(0, -44, 0, 1, function () { p.both('M-30 -24H30L38 0L0 30L-38 0z', '#e4483a', 4); p.line('M-30 -24L0 0L30 -24M-38 0H38', '#ffffff', 2.4); }); },
        coin: function (p, ctx) { [[-30, 24], [34, 30], [2, -28]].forEach(function (c) { p.oval(c[0], c[1] + 5, 42, 42, '#a8740f', 4); p.oval(c[0], c[1], 42, 42, '#f6c945', 4); window.RamadanGameArt.star(ctx, c[0], c[1], 21, '#b98210'); }); },
        chain: function (p) { [[-66, 0], [66, 0], [0, 0]].forEach(function (c, i) { p.at(c[0], c[1], i === 2 ? 0 : 0, 1, function () { p.line('M-26 -24H26Q46 -24 46 0Q46 24 26 24H-26Q-46 24 -46 0Q-46 -24 -26 -24z', INK, 22); p.line('M-26 -24H26Q46 -24 46 0Q46 24 26 24H-26Q-46 24 -46 0Q-46 -24 -26 -24z', i === 2 ? '#f0b92a' : '#aab3c2', 14); }); }); },
        almond: function (p) { p.at(-28, 10, -0.5, 1, function () { p.both('M0 -76Q44 -30 34 28Q24 66 0 72Q-24 66 -34 28Q-44 -30 0 -76z', '#b9733c', 4.5); p.line('M-14 -30Q-20 10 -10 50M0 -52V56M14 -30Q20 10 10 50', '#8a4c28', 3); }); p.at(56, 34, 0.6, 0.72, function () { p.both('M0 -76Q44 -30 34 28Q24 66 0 72Q-24 66 -34 28Q-44 -30 0 -76z', '#fff1d8', 4.5); p.line('M0 -52Q6 0 0 56', '#e6cfa4', 4); }); p.both('M20 -72Q48 -96 74 -78Q52 -54 20 -72z', '#4f9a4c', 4); },
        small: function (p) { THINGS.almond(p); p.line('M-96 -64l10 10M-96 -54l10 -10M92 -40l8 8M92 -32l8 -8', '#f0b92a', 5); },
        kite: function (p) { p.at(0, -10, 0.3, 1, function () { p.both('M0 -80L48 -10L0 80L-48 -10z', '#e4483a', 4.5); p.fill('M0 -80L48 -10H0z', '#f0b92a'); p.fill('M0 80L-48 -10H0z', '#2f66b4'); p.line('M0 -80V80M-48 -10H48', INK, 3); p.line('M0 80Q20 100 6 116', INK, 4); }); },
        gift: function (p) { p.both('M-62 -40H62V66H-62z', '#2f8fd0', 4.5); p.fill('M-12 -40h24V66h-24z', '#f0b92a'); p.fill('M-62 0h124v22h-124z', '#f0b92a'); p.both('M0 -40Q-46 -86 -50 -52Q-44 -38 0 -40Q46 -86 50 -52Q44 -38 0 -40z', '#e4483a', 4); },
        hive: function (p) { [[0, -48], [-42, -24], [42, -24], [-42, 24], [42, 24], [0, 48], [0, 0]].forEach(function (c) { p.at(c[0], c[1], 0, 1, function () { p.both('M0 -27L23.500 -13.500V13.500L0 27L-23.500 13.500V-13.500z', '#f6b62e', 4); p.oval(-5, -6, 8, 6, '#ffe28a'); }); }); p.at(56, -58, 0.3, 1, function () { p.oval(-8, -16, 9, 16, 'rgba(220,240,255,.95)', 2.4, -0.4); p.oval(8, -16, 9, 16, 'rgba(220,240,255,.95)', 2.4, 0.4); p.oval(0, 0, 22, 15, '#ffd23f', 3.4); p.line('M-6 -13V13M6 -13V13', INK, 6); p.dot(16, -3, 2.6, INK); }); },
        house: function (p) { p.both('M-60 -6L0 -70L60 -6V70H-60z', '#f7e6c0', 4.5); p.both('M-78 0L0 -84L78 0L62 10L0 -56L-62 10z', '#1d8a4e', 4.5); p.both('M-18 70V22Q-18 2 0 2Q18 2 18 22V70z', '#7a4526', 4); },
        stick: function (p) { p.at(0, 0, -0.5, 1, function () { p.both('M-94 -10H94Q102 0 94 10H-94Q-102 0 -94 -10z', '#b9793f', 4.5); p.line('M-74 -3H40M56 4H84', '#8a5426', 3); p.both('M30 -10Q34 -44 64 -46Q60 -16 30 -10z', '#4f9a4c', 3.6); }); },
        bricks: function (p) { for (let row = 0; row < 4; row++) for (let i = 0; i < 3; i++) p.both('M' + (-96 + i * 62 + (row % 2) * 20) + ' ' + (-62 + row * 32) + 'h58v28h-58z', ['#cf8650', '#e0a06a', '#b96f40'][(i + row) % 3], 3.6); },
        castle: function (p) { p.both('M-90 70V-30H-70V-56H-42V-30H-14V-56H14V-30H42V-56H70V-30H90V70z', '#e8c28c', 4.5); p.line('M-86 0H86M-60 0V34M-20 0V34M20 0V34M60 0V34M-86 34H86', '#c4935a', 3); p.both('M-20 70V34Q-20 12 0 12Q20 12 20 34V70z', '#7a4526', 4); },
        moon: function (p, ctx) { p.both('M28 -76Q-66 -70 -66 6Q-62 82 32 78Q-22 54 -22 0Q-20 -52 28 -76z', '#ffd34a', 4.5); [[44, -30, 15], [70, 24, 10], [26, 26, 8]].forEach(function (s) { window.RamadanGameArt.star(ctx, s[0], s[1], s[2], '#ffd34a'); }); },
        lamp: function (p, ctx) { const glow = ctx.createRadialGradient(0, 10, 10, 0, 10, 105); glow.addColorStop(0, 'rgba(255,214,102,.95)'); glow.addColorStop(1, 'rgba(255,214,102,0)'); ctx.fillStyle = glow; ctx.fillRect(-110, -100, 220, 220); p.line('M0 -104V-66', INK, 5); p.both('M-26 -66H26L50 -26L34 52H-34L-50 -26z', '#d99a2b', 4.5); [-24, 0, 24].forEach(function (x, i) { p.both('M' + (x - 9) + ' 34V-8Q' + x + ' -34 ' + (x + 9) + ' -8V34z', ['#e4483a', '#2f9a5a', '#2f7fd0'][i], 3); }); p.both('M-28 52H28L16 72H-16z', '#a8691a', 4); },
        clock: function (p, ctx) { p.dot(0, 0, 84, '#fff8e6', 6); for (let i = 1; i <= 12; i++) { const a = i * TAU / 12 - Math.PI / 2; write(ctx, String(i), Math.cos(a) * 65, Math.sin(a) * 65 + 7, 21, INK, 40); } p.line('M0 0V-42M0 0L30 16', '#e4483a', 7); p.dot(0, 0, 7, INK); },
        // Eight fingers up
        eight: function (p, ctx) { number(p, ctx, '8', '#2f66b4'); }, seven: function (p, ctx) { number(p, ctx, '7', '#2c8f52'); }, five: function (p, ctx) { number(p, ctx, '5', '#e87fa6'); },
        fassi: function (p) { p.both(arch(0, 78, 58, 156), '#1d8a4e', 5); p.both(arch(0, 78, 40, 124), '#8fcdea', 4); p.both('M-40 78V34H-14V12H14V34H40V78z', '#ecd3a6', 3.6); p.line('M-22 78V56M22 78V56', '#7a4526', 8); p.line('M-58 78H58', INK, 6); },
        tee: function (p) { p.both('M-86 -58H86V-18H22V72H-22V-18H-86z', '#b9793f', 4.5); p.line('M-74 -40H74M-6 -8V60', '#8a5426', 3.4); },
        zigzag: function (p) { ['#2f66b4', '#f0b92a', '#2c8f52'].forEach(function (color, i) { const y = -34 + i * 34; p.line('M-88 ' + y + 'h26l14 16l14 -16h68l14 -16l14 16h26', INK, 25); p.line('M-88 ' + y + 'h26l14 16l14 -16h68l14 -16l14 16h26', color, 18); }); },
        vase: function (p) { [[-30, -70, '#e4483a'], [4, -88, '#f0b92a'], [34, -66, '#e87fa6']].forEach(function (f) { p.line('M' + f[0] + ' ' + f[1] + 'Q0 -30 0 -10', '#4f9a4c', 6); for (let i = 0; i < 5; i++) { const a = i * TAU / 5; p.dot(f[0] + Math.cos(a) * 12, f[1] + Math.sin(a) * 12, 9, f[2], 2.4); } p.dot(f[0], f[1], 7, '#fff1b8', 2); }); p.both('M-22 -26H22Q16 -12 40 8Q58 46 26 78H-26Q-58 46 -40 8Q-16 -12 -22 -26z', '#f7f1e1', 4.5); p.line('M-44 26Q0 44 44 26M-46 42Q0 60 46 42', '#2f66b4', 6); },
        cumin: function (p) { p.both('M-74 8H74Q64 74 0 74Q-64 74 -74 8z', '#c67f4e', 4.5); p.both('M-66 8Q-30 -52 0 -52Q30 -52 66 8z', '#a9792f', 4); const next = dice(4); for (let i = 0; i < 34; i++) { const x = next.between(-48, 48), y = next.between(-40, 0) * (1 - Math.abs(x) / 70); p.at(x, y, next() * 3, 1, function () { p.oval(0, 0, 7, 2.6, '#6f4c17', 1); }); } p.oval(0, 8, 74, 12, null, 4); },
        slope: function (p) { p.both('M-84 60L0 -44L84 60z', '#2c8f52', 4.5); p.both('M-34 -2L0 -44L34 -2Q20 -10 10 2Q0 -10 -10 2Q-22 -10 -34 -2z', '#ffffff', 3.6); p.dot(62, -46, 18, '#ffd34a', 4); },
        arrow: function (p) { p.both('M0 80L62 22H26V-74L0 -50L-26 -74V22H-62z', '#f0b92a', 4.5); }
    };
    function number(p, ctx, text, color) { p.dot(0, 0, 78, color, 5); p.dot(0, 0, 62, mix(color, '#ffffff', 0.25)); write(ctx, text, 0, 38, 108, '#ffffff', 120, false, INK); }
    const THING_OF = { khatem: 'seal', drihem: 'coin', saft: 'chain', louza: 'almond', louiza: 'small', nzeq: 'kite', mrabba: 'gift', mkhemmes: 'five', mseddes: 'hive', msebbaa: 'seven', mtemmen: 'eight', qtib: 'stick', bejmat: 'bricks', cherrafa: 'castle', hilal: 'moon', qendil: 'lamp', khatem_kbira: 'seal', tnachri: 'clock', thmani: 'eight', sbai: 'seven', fassi: 'fassi', louza_t: 'almond', tawalta: 'tee', zeghmi: 'zigzag', mzehriya: 'vase', tarbia: 'gift', louiza_t: 'small', kemmouni: 'cumin', qtib_t: 'stick', qrat: 'slope', qratat: 'arrow', cherrafa_t: 'castle' };
    const thing = function (ctx, id, size) { const p = pen(ctx); ctx.save(); ctx.scale(size, size); THINGS[THING_OF[id]](p, ctx); ctx.restore(); };

    /* ---------- Where the panel goes ----------
       pic: picture of the panel, 400 wide. The people stand on y = floor */
    const FLOOR = 0.8;
    /* How a wall starts and ends: special pieces that are used nowhere else.
       foot, on the ground: a plain band, a chain of white cartouches with a small lozenge between two of them (in Tetouan, squares on their corner), a plain band.
       head, at the top: a plain band, the merlons (cherrafa) dark on white, a thin band. u: size of one unit; mid: middle of the wall. tone: { main, second, third, dark, light } */
    const FOOT = 42, HEAD = 40;
    function pieces(ctx, u, city) {
        let n = 1;
        return function (path, color, size) { piece(ctx, path, color, 'front', 1, n++, 0, 0, size); joint(ctx, path, Math.max(0.5, u * 0.8), city); };
    }
    // Plain pieces in a line, from the middle to both sides
    function line(ctx, one, x, w, mid, top, high, step, color) { for (let i = -Math.ceil((mid - x) / step); mid + i * step < x + w; i++) { ctx.save(); ctx.translate(mid + (i + 0.5) * step, top + high / 2); one(new Path2D('M' + -step / 2 + ' ' + -high / 2 + 'h' + step + 'v' + high + 'h' + -step + 'z'), color, step / 2); ctx.restore(); } }
    function strip(ctx, x, w, top, high, action) { ctx.save(); ctx.beginPath(); ctx.rect(x, top, w, high); ctx.clip(); action(); ctx.restore(); }
    function foot(ctx, x, w, mid, bottom, u, tone, city) {
        const top = bottom - FOOT * u, one = pieces(ctx, u, city);
        strip(ctx, x, w, top, FOOT * u, function () {
            line(ctx, one, x, w, mid, top, 7 * u, 18 * u, tone.main); line(ctx, one, x, w, mid, bottom - 10 * u, 10 * u, 18 * u, tone.main);
            const step = (city === 'tetouan' ? 25 : 46) * u, y = top + 19.5 * u, h = 12.5 * u;
            ctx.fillStyle = city === 'tetouan' ? tone.light : tone.dark; ctx.fillRect(x, y - h, w, h * 2);
            for (let i = -Math.ceil((mid - x) / step) - 1; mid + i * step < x + w + step; i++) {
                ctx.save(); ctx.translate(mid + i * step, y);
                const poly = function (list) { return new Path2D('M' + list.map(function (p) { return p[0] * u + ' ' + p[1] * u; }).join('L') + 'z'); };
                if (city === 'tetouan') one(poly([[-12.5, 0], [0, -12.5], [12.5, 0], [0, 12.5]]), [tone.main, tone.second, tone.third, tone.dark][((i % 4) + 4) % 4], h);
                else {
                    // The cartouche, its heart, and the lozenge that ties it to the next one
                    one(poly([[-18.5, 0], [-9, -10], [-4.5, -10], [0, -12.5], [4.5, -10], [9, -10], [18.5, 0], [9, 10], [4.5, 10], [0, 12.5], [-4.5, 10], [-9, 10]]), tone.light, step / 3);
                    one(poly([[-11, 0], [-6, -5.4], [6, -5.4], [11, 0], [6, 5.4], [-6, 5.4]]), tone.second, h);
                    ctx.translate(step / 2, 0); one(poly([[-4.5, 0], [0, -4.7], [4.5, 0], [0, 4.7]]), tone.third, h / 2);
                }
                ctx.restore();
            }
        });
    }
    function head(ctx, x, w, mid, bottom, u, tone, city) {
        // The same piece as in the workshop
        const top = bottom - HEAD * u, one = pieces(ctx, u, city), points = Z.SHAPES[city === 'tetouan' ? 'cherrafa_t' : 'cherrafa'].points, box = Z.bounds(points), k = 27 * u / (box[3] - box[1]), step = (box[2] - box[0]) * k + 1.5 * u, y = top + 4 * u, h = 28 * u;
        const path = new Path2D('M' + points.map(function (p) { const out = []; for (let i = 0; i < p.length; i += 2) out.push((p[i] - (box[0] + box[2]) / 2) * k + ' ' + (p[i + 1] - box[3]) * k); return (p.length === 4 ? 'Q' : 'L') + out.join(' '); }).join('').slice(1) + 'z');
        strip(ctx, x, w, top, HEAD * u, function () {
            ctx.fillStyle = tone.light; ctx.fillRect(x, y, w, h);
            for (let i = -Math.ceil((mid - x) / step) - 1; mid + i * step < x + w + step; i++) { ctx.save(); ctx.translate(mid + (i + 0.5) * step, y + h); one(path, tone.dark, step / 2); ctx.restore(); }
            line(ctx, one, x, w, mid, top, 4 * u, 18 * u, tone.main); line(ctx, one, x, w, mid, bottom - 8 * u, 8 * u, 18 * u, tone.main);
        });
    }
    const TRIM = { fes: { main: Z.COLORS.zenjari, second: Z.COLORS.khabouri, third: Z.COLORS.zefzoufi, dark: Z.COLORS.khel, light: Z.COLORS.byed }, tetouan: { main: Z.COLORS.zreq, second: Z.COLORS.sfer, third: Z.COLORS.khder, dark: Z.COLORS.khel_t, light: Z.COLORS.abyed } };
    function place(ctx, W, H, panel, pic, time) {
        const p = pen(ctx), city = panel.city, s = STYLE[city], y = H * FLOOR, x = W / 2;
        const put = function (px, py, size, clip) { ctx.save(); if (clip) ctx.clip(clip); ctx.drawImage(pic.canvas, px - size / 2, py - size / 2, size, size); ctx.restore(); };
        const back = ctx.createLinearGradient(0, 0, 0, y);
        back.addColorStop(0, mix(s.wall, '#7a4a30', 0.16)); back.addColorStop(1, s.wall);
        ctx.fillStyle = back; ctx.fillRect(0, 0, W, y);
        ctx.fillStyle = s.floor; ctx.fillRect(0, y, W, H - y);
        ctx.strokeStyle = s.line; ctx.lineWidth = 2;
        for (let i = -9; i <= 9; i++) { ctx.beginPath(); ctx.moveTo(x + i * 90, y); ctx.lineTo(x + i * 200, H); ctx.stroke(); }
        // Carved plaster and cedar wood in Fez; white walls, green shutters and tiles in Tetouan
        if (city === 'fes') {
            ctx.fillStyle = s.wood; ctx.fillRect(0, 100, W, 44); ctx.fillStyle = '#a3663a'; for (let i = 0; i < W; i += 34) ctx.fillRect(i + 5, 108, 22, 26);
            ctx.strokeStyle = 'rgba(150,105,60,.55)'; ctx.lineWidth = 3; for (let i = 0; i < W + 40; i += 40) { ctx.beginPath(); ctx.arc(i, 188, 20, Math.PI, 0); ctx.stroke(); ctx.beginPath(); ctx.arc(i + 20, 168, 20, 0, Math.PI); ctx.stroke(); }
        } else {
            for (let i = 0; i < W + 30; i += 30) p.both('M' + i + ' 100h30v26q-15 16 -30 0z', i % 60 ? '#2c8f52' : '#247a45', 2); ctx.fillStyle = 'rgba(40,60,70,.12)'; ctx.fillRect(0, 140, W, 12);
        }
        const use = panel.use;
        if (use === 'wall' || use === 'bench') {
            const size = use === 'bench' ? 190 : 330, low = y - FOOT * (use === 'bench' ? 0.8 : 1.1), top = low - size;
            const window2 = function (at) { p.both(arch(at, top - 58, 66, 210), '#23415f', 7); p.line(arch(at, top - 58, 66, 210), '#ffffff', 3.4); ctx.save(); ctx.clip(new Path2D(arch(at, top - 58, 64, 208))); p.line('M' + (at - 40) + ' ' + (top - 270) + 'V' + (top - 58) + 'M' + at + ' ' + (top - 270) + 'V' + (top - 58) + 'M' + (at + 40) + ' ' + (top - 270) + 'V' + (top - 58) + 'M' + (at - 70) + ' ' + (top - 110) + 'h140M' + (at - 70) + ' ' + (top - 170) + 'h140', '#d8e4ea', 5); ctx.restore(); };
            if (use === 'bench') { window2(x); if (W > 760) { window2(x - 330); window2(x + 330); } }
            for (let i = -Math.ceil(W / size / 2); i <= Math.ceil(W / size / 2); i++) put(x + i * size, low - size / 2, size + 1.4);
            foot(ctx, 0, W, x, y, use === 'bench' ? 0.8 : 1.1, TRIM[city], city);
            if (use === 'wall') head(ctx, 0, W, x, top, 1.2, TRIM[city], city);
            else { p.both('M-10 ' + (top - 26) + 'H' + (W + 10) + 'v28H-10z', '#a8583c', 3); for (let i = 0; i * 130 < W + 130; i++) p.both('M' + (i * 130 - 40) + ' ' + (top - 26) + 'q-6 -44 14 -46h72q20 2 14 46z', ['#c8452f', '#2f7f8a', '#e0a526'][i % 3], 3); }
            ctx.fillStyle = 'rgba(40,20,20,.16)'; ctx.fillRect(0, y - 10, W, 10);
        } else if (use === 'fountain') {
            const size = Math.min(W * 0.76, 370), top = y - size - 70;
            const frame = arch(x, y - 60, size * 0.56, size + 110);
            p.both(frame, city === 'fes' ? '#1f7a5a' : '#2456a6', 10); p.line(frame, '#f7e6c0', 5);
            put(x, y - 64 - size / 2, size * 1.12, new Path2D(arch(x, y - 66, size * 0.5, size + 84)));
            p.both('M' + (x - 18) + ' ' + (top + size * 0.62) + 'h36l-6 24h-24z', '#d9a520', 3);
            // The water runs
            const spout = top + size * 0.62 + 24, basin = y - 72;
            ctx.strokeStyle = 'rgba(190,235,255,.95)'; ctx.lineWidth = 11; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x, spout); ctx.lineTo(x + Math.sin(time * 9) * 1.4, basin); ctx.stroke();
            ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.setLineDash([14, 18]); ctx.lineDashOffset = -time * 190; ctx.beginPath(); ctx.moveTo(x - 2, spout); ctx.lineTo(x - 2, basin); ctx.stroke(); ctx.setLineDash([]);
            p.both('M' + (x - size * 0.62) + ' ' + (y - 78) + 'h' + size * 1.24 + 'l-20 78h' + (40 - size * 1.24) + 'z', '#f1e6cf', 4); p.oval(x, y - 76, size * 0.6, 17, '#7cc9ea', 3.4);
            for (let i = 0; i < 3; i++) { const t = (time * 0.8 + i / 3) % 1; ctx.strokeStyle = 'rgba(255,255,255,' + (0.8 - t * 0.8) + ')'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.ellipse(x, y - 76, 20 + t * size * 0.42, 4 + t * 11, 0, 0, TAU); ctx.stroke(); }
        } else if (use === 'column') {
            const span = Math.min(W * 0.62, 460), wide = 92;
            ctx.fillStyle = mix(s.wall, '#7a4a30', 0.3); ctx.fill(new Path2D(arch(x, y, span * 0.46, y - 230))); ctx.save(); ctx.clip(new Path2D(arch(x, y, span * 0.46, y - 230))); town(p, ctx, x, y, span * 0.6, y - 230, city); ctx.restore();
            p.line(arch(x, y, span * 0.46, y - 230), '#fff6e0', 9);
            [-1, 1].forEach(function (d) {
                const cx = x + d * span * 0.56, top = 330;
                ctx.save(); ctx.beginPath(); ctx.rect(cx - wide / 2, top, wide, y - 34 - top); ctx.clip();
                for (let i = 0; i < 4; i++) ctx.drawImage(pic.canvas, cx - wide / 2, top + i * wide * 1.24, wide, wide * 1.24);
                const round = ctx.createLinearGradient(cx - wide / 2, 0, cx + wide / 2, 0); round.addColorStop(0, 'rgba(30,10,30,.55)'); round.addColorStop(0.35, 'rgba(255,255,255,.22)'); round.addColorStop(1, 'rgba(30,10,30,.6)'); ctx.fillStyle = round; ctx.fillRect(cx - wide / 2, top, wide, y - top); ctx.restore();
                p.line('M' + (cx - wide / 2) + ' ' + top + 'V' + (y - 34) + 'M' + (cx + wide / 2) + ' ' + top + 'V' + (y - 34), INK, 3);
                p.both('M' + (cx - wide * 0.72) + ' ' + (top - 60) + 'h' + wide * 1.44 + 'l-18 60h' + (36 - wide * 1.44) + 'z', '#fff2d6', 4); p.line('M' + (cx - 34) + ' ' + (top - 34) + 'q17 22 34 0q17 22 34 0', '#c9a56a', 4);
                p.both('M' + (cx - wide * 0.66) + ' ' + (y - 34) + 'h' + wide * 1.32 + 'v34h' + -wide * 1.32 + 'z', '#e8d2a6', 4);
            });
        } else if (use === 'table') {
            const r = Math.min(W * 0.44, 230), cy = y - 150, view = arch(x, y - 60, Math.min(W * 0.34, 190), 420);
            ctx.save(); ctx.clip(new Path2D(view)); town(p, ctx, x, y - 60, 230, 420, city); ctx.restore(); p.line(view, INK, 15); p.line(view, '#fff6e0', 9);
            p.line('M' + (x - r * 0.5) + ' ' + (cy + 20) + 'Q' + (x - r * 0.2) + ' ' + (y - 60) + ' ' + (x - r * 0.62) + ' ' + (y + 30) + 'M' + (x + r * 0.5) + ' ' + (cy + 20) + 'Q' + (x + r * 0.2) + ' ' + (y - 60) + ' ' + (x + r * 0.62) + ' ' + (y + 30) + 'M' + x + ' ' + (cy + 20) + 'V' + (y + 46), INK, 11);
            p.oval(x, cy + 18, r * 1.06, r * 0.62, '#3a2a2a', 4); p.oval(x, cy, r * 1.06, r * 0.62, '#5b4a3a', 4);
            ctx.save(); ctx.translate(x, cy); ctx.scale(1, 0.585); ctx.drawImage(pic.canvas, -r * 1.02, -r * 1.02, r * 2.04, r * 2.04); ctx.restore();
            // Mint tea for the guests
            [[-0.3, 0.1], [0.06, 0.2], [0.36, 0.06]].forEach(function (g) { const gx = x + g[0] * r, gy = cy + g[1] * r; p.both('M' + (gx - 13) + ' ' + (gy - 34) + 'h26l-4 34h-18z', '#d98f2f', 2.6); p.oval(gx, gy - 34, 13, 4, '#f7e3a8', 2); p.both('M' + (gx - 2) + ' ' + (gy - 36) + 'q-10 -16 4 -20q12 6 2 20z', '#4f9a4c', 1.8); });
        } else if (use === 'stairs') {
            const n = 5, rise = 62, wide = Math.min(W + 40, 620);
            for (let i = n - 1; i >= 0; i--) { const w = wide - i * 46, top = y + 40 - (i + 1) * rise; p.both('M' + (x - w / 2) + ' ' + top + 'h' + w + 'v' + rise + 'h' + -w + 'z', '#e8d2a6', 3.4); ctx.save(); ctx.beginPath(); ctx.rect(x - w / 2 + 6, top + 12, w - 12, rise - 14); ctx.clip(); for (let j = -2; j <= 2; j++) ctx.drawImage(pic.canvas, 0, pic.canvas.height * 0.25, pic.canvas.width, pic.canvas.height * 0.25, x + (j - 0.5) * 196, top + 12, 196, 49); ctx.restore(); }
            const up = y + 40 - n * rise; p.both(arch(x, up, 74, 210), '#2f6f5a', 7); p.line('M' + x + ' ' + (up - 200) + 'V' + up, INK, 3); p.dot(x - 14, up - 80, 6, '#f0b92a', 2); p.dot(x + 14, up - 80, 6, '#f0b92a', 2);
        } else {
            // The floor of the patio, seen from the front, with a basin at the back
            const depth = H - y + 130, top = y - 130;
            ctx.fillStyle = mix(s.floor, '#ffffff', 0.12); ctx.fillRect(0, top, W, H - top);
            if (panel.round) { ctx.save(); ctx.translate(x, top + depth * 0.52); ctx.scale(1, 0.5); const r = Math.min(W * 0.52, 330); ctx.beginPath(); ctx.arc(0, 0, r * 1.02, 0, TAU); ctx.fillStyle = INK; ctx.fill(); ctx.drawImage(pic.canvas, -r, -r, r * 2, r * 2); ctx.restore(); }
            else { ctx.save(); ctx.beginPath(); ctx.rect(0, top, W, H - top); ctx.clip(); ctx.translate(x, top); ctx.scale(1, 0.55); const size = 300; for (let i = -Math.ceil(W / size / 2); i <= Math.ceil(W / size / 2); i++) for (let j = 0; j < 3; j++) ctx.drawImage(pic.canvas, i * size - size / 2, j * size, size, size); ctx.restore(); }
            ctx.fillStyle = 'rgba(40,20,20,.18)'; ctx.fillRect(0, top, W, 12);
            [-1, 0, 1].forEach(function (d) { const cx = x + d * Math.min(W * 0.4, 330); if (W < 620 && d) return; p.both(arch(cx, top, 96, 330), d ? '#7a4526' : '#5b7f9a', 7); p.line(arch(cx, top, 96, 330), '#fff6e0', 4); if (d) p.line('M' + cx + ' ' + (top - 316) + 'V' + top, INK, 3); else { ctx.save(); ctx.clip(new Path2D(arch(cx, top, 94, 328))); town(p, ctx, cx, top, 110, 320, city); ctx.restore(); } });
        }
    }

    /* ---------- The stamp: this zellige is Moroccan ---------- */
    // lines: [arabic, second line, small line]. on: 0 to 1, the stamp comes down
    function stamp(ctx, x, y, r, lines, on) {
        const grow = 1 + (1 - clamp(on === undefined ? 1 : on, 0, 1)) * 1.6, p = pen(ctx), red = '#b3241c';
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(-0.16);
        ctx.scale(grow, grow);
        ctx.globalAlpha *= clamp((on === undefined ? 1 : on) * 1.5, 0, 1);
        const cut = []; for (let i = 0; i < 32; i++) { const a = i * TAU / 32, d = r * (i % 2 ? 0.95 : 1.05); cut.push([Math.cos(a) * d, Math.sin(a) * d]); }
        p.way(cut, red, r * 0.05, true, 'rgba(255,250,236,.95)');
        ctx.strokeStyle = red; ctx.lineWidth = r * 0.025; ctx.beginPath(); ctx.arc(0, 0, r * 0.84, 0, TAU); ctx.stroke();
        window.RamadanGameArt.star(ctx, 0, -r * 0.47, r * 0.26, '#1d8a4e');
        [-1, 1].forEach(function (d) { window.RamadanGameArt.star(ctx, d * r * 0.46, -r * 0.4, r * 0.1, red); });
        write(ctx, lines[0], 0, r * 0.12, r * 0.33, red, r * 1.5, true);
        write(ctx, lines[1], 0, r * 0.36, r * 0.185, red, r * 1.45);
        write(ctx, lines[2], 0, r * 0.6, r * 0.145, '#1d8a4e', r * 1.1);
        ctx.restore();
    }

    /* ---------- The signature of the pictures: the flag of Morocco laid in zellige ----------
       Real proportions (law 17-05): 3 for 2; the star touches a circle of one sixth of the length, its branches are as wide as one twentieth of their length. Nothing is drawn over the flag.
       x, y: corner of the red field; w: its length. Around it, a white line with small lozenges */
    const RED = '#c1272d', GREEN = '#006233';
    const pentagram = function (x, y, r, wide) { const far = r - wide / 2 / Math.sin(Math.PI / 10), out = []; for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * 0.8 * Math.PI; out.push([x + far * Math.cos(a), y + far * Math.sin(a)]); } return out; };
    function flag(ctx, x, y, w) {
        const n = 12, side = w / n, h = w * 2 / 3, edge = w * 0.028, frame = edge * 3, wide = w * 0.0175, corners = pentagram(x + w / 2, y + h / 2, w / 6, wide);
        ctx.save();
        ctx.save(); ctx.shadowBlur = side * 0.7; ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowOffsetY = side * 0.2; ctx.fillStyle = '#f4efe2'; ctx.fillRect(x - frame, y - frame, w + frame * 2, h + frame * 2); ctx.restore();
        // The lozenges of the frame, the same number on two facing sides, one in each corner
        const wideAll = w + frame, highAll = h + frame, across = 2 * Math.round(wideAll / edge / 3.4), down = 2 * Math.round(highAll / edge / 3.4), lozenge = function (lx, ly, i) { const r = edge * 0.78, path = new Path2D('M' + (lx - r) + ' ' + ly + 'L' + lx + ' ' + (ly - r) + 'L' + (lx + r) + ' ' + ly + 'L' + lx + ' ' + (ly + r) + 'z'); piece(ctx, path, i % 2 ? Z.COLORS.braya : Z.COLORS.khabouri, 'front', 1, i + 3, 0, 0, r); };
        for (let i = 0; i < across; i++) { lozenge(x - frame / 2 + i * wideAll / across, y - frame / 2, i); lozenge(x + w + frame / 2 - i * wideAll / across, y + h + frame / 2, i); }
        for (let i = 0; i < down; i++) { lozenge(x + w + frame / 2, y - frame / 2 + i * highAll / down, i); lozenge(x - frame / 2, y + h + frame / 2 - i * highAll / down, i); }
        const square = new Path2D('M0 0H' + (side + 0.3) + 'V' + (side + 0.3) + 'H0z');
        for (let j = 0; j < n * 2 / 3; j++) for (let i = 0; i < n; i++) { ctx.save(); ctx.translate(x + i * side, y + j * side); piece(ctx, square, RED, 'front', 1, j * 17 + i * 5 + 2, 0, 0, side); ctx.strokeStyle = 'rgba(60,8,12,.5)'; ctx.lineWidth = Math.max(0.5, side * 0.05); ctx.stroke(square); ctx.restore(); }
        // The star: its joint, then each branch in three pieces, cut where the branches cross
        const line = function (list, color, width, closed) { ctx.beginPath(); list.forEach(function (p, i) { ctx[i ? 'lineTo' : 'moveTo'](p[0], p[1]); }); if (closed) ctx.closePath(); ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineJoin = 'miter'; ctx.miterLimit = 10; ctx.stroke(); };
        line(corners, 'rgba(24,10,10,.8)', wide * 1.5, true); line(corners, GREEN, wide, true);
        corners.forEach(function (a, i) { const b = corners[(i + 1) % 5], at = function (t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }; [[0.02, 0.37], [0.4, 0.6], [0.63, 0.98]].forEach(function (cut, j) { line([at(cut[0]), at(cut[1])], uneven(GREEN, i * 7 + j * 3 + 2), wide * 0.96); }); });
        ctx.restore();
    }

    window.ZelligeArt = {
        pen: pen, mix: mix, dice: dice, picture: picture, clamp: clamp, INK: INK, CLAY: CLAY, WET: WET, BACK: BACK, BLANK: BLANK, STYLE: STYLE, FLOOR: FLOOR, bigHand: O.bigHand, finger: O.finger,
        trace: trace, pathOf: pathOf, piece: piece, joint: joint, shape: shape, outline: outline, paint: paint, panelOn: panelOn, panelPicture: panelPicture, fist: fist, reach: reach, hammer: hammer, knife: knife, brush: brush, sieve: sieve, sponge: sponge, bucket: bucket, bowl: bowl, board: board, write: write,
        arch: arch, town: town, workshop: workshop, kiln: kiln, flames: flames, thing: thing, place: place, stamp: stamp, foot: foot, head: head, FOOT: FOOT, HEAD: HEAD, TRIM: TRIM, flag: flag
    };
}());
