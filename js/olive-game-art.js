/* Drawings of the olive game: the ten orchards, the old tree with a face, the olives, the animals, the mill, the oil jars. Everything is drawn in code.
   The world is 900 high; its width follows the screen. Uses the tools of js/ramadan-game-art.js; the people come from js/ramadan-game-people.js */
(function () {
    'use strict';

    const base = window.RamadanGameArt, mix = base.mix, dice = base.dice, TAU = Math.PI * 2, INK = '#1d1233';
    const clamp = function (value, low, high) { return Math.max(low, Math.min(high, value)); };

    /* ---------- Pen: filled shapes with an ink line, like the people ---------- */
    const known = {};
    const path = function (d) { return known[d] || (known[d] = new Path2D(d)); };
    function pen(ctx) {
        const p = {
            ctx: ctx,
            fill: function (d, color) { ctx.fillStyle = color; ctx.fill(path(d)); },
            line: function (d, color, width) { ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = ctx.lineJoin = 'round'; ctx.stroke(path(d)); },
            both: function (d, color, width) { p.fill(d, color); p.line(d, INK, width || 2.4); },
            // Points one after the other, for lines that move all the time
            way: function (list, color, width, closed, fill) {
                ctx.beginPath();
                list.forEach(function (at, i) { if (!i) ctx.moveTo(at[0], at[1]); else if (at.length === 4) ctx.quadraticCurveTo(at[0], at[1], at[2], at[3]); else ctx.lineTo(at[0], at[1]); });
                if (closed) ctx.closePath();
                if (fill) { ctx.fillStyle = fill; ctx.fill(); }
                if (color) { ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = ctx.lineJoin = 'round'; ctx.stroke(); }
            },
            // A thick line with an ink border
            limb: function (list, color, width) { p.way(list, INK, width + 4.4); p.way(list, color, width); },
            oval: function (x, y, rx, ry, color, line, turn) { ctx.beginPath(); ctx.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), turn || 0, 0, TAU); if (color) { ctx.fillStyle = color; ctx.fill(); } if (line) { ctx.strokeStyle = INK; ctx.lineWidth = line; ctx.stroke(); } },
            dot: function (x, y, r, color, line) { p.oval(x, y, r, r, color, line); },
            inside: function (d, draw) { ctx.save(); ctx.clip(path(d)); draw(); ctx.restore(); },
            at: function (x, y, turn, size, draw) { ctx.save(); ctx.translate(x, y); if (turn) ctx.rotate(turn); if (size !== 1) ctx.scale(size, Math.abs(size)); draw(); ctx.restore(); }
        };
        return p;
    }
    // A picture painted once. box: [x, y, width, height] in the units of the world
    function picture(box, k, draw) {
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.ceil(box[2] * k));
        canvas.height = Math.max(1, Math.ceil(box[3] * k));
        const ctx = canvas.getContext('2d');
        ctx.scale(k, k);
        ctx.translate(-box[0], -box[1]);
        draw(pen(ctx), ctx);
        return { canvas: canvas, box: box, put: function (to, x, y) { to.drawImage(canvas, (x || 0) + box[0], (y || 0) + box[1], box[2], box[3]); } };
    }

    /* ---------- The orchards ----------
       town: whose clothes the people wear; soil, grass: ground; hill, far: distance; mark: what we see behind; jar: decoration of the oil jar; guests: surprises in the tree */
    const PLACES = [
        { id: 'ouezzane', town: 'chefchaouen', soil: '#c98d55', grass: '#8fa94f', hill: '#7fa05a', far: '#8fb0a8', mark: 'village', jar: 'jbala', guests: ['cat'] },
        { id: 'meknes', town: 'meknes', soil: '#c9874a', grass: '#9aa84c', hill: '#93a656', far: '#9fb4a4', mark: 'columns', jar: 'meknes', guests: ['birds'] },
        { id: 'fes', town: 'fes', soil: '#cf9a62', grass: '#94a350', hill: '#a0a862', far: '#a3b0b4', mark: 'walls', jar: 'fes', guests: ['nest'] },
        { id: 'taounate', town: 'tetouan', soil: '#b9794a', grass: '#86a34e', hill: '#6f9a58', far: '#86aab0', mark: 'lake', jar: 'rif', guests: ['chameleon', 'wind'] },
        { id: 'guercif', town: 'oujda', soil: '#d8ac74', grass: '#aeb060', hill: '#b9b26c', far: '#b8a898', mark: 'rows', jar: 'oriental', guests: ['birds', 'gold'] },
        { id: 'benimellal', town: 'ouzoud', soil: '#b5743f', grass: '#84a94a', hill: '#6d9f55', far: '#7f9fc0', mark: 'castle', jar: 'atlas', guests: ['nest', 'cat'] },
        { id: 'chefchaouen', town: 'chefchaouen', soil: '#c08a5a', grass: '#83a252', hill: '#6f9860', far: '#7f9ab8', mark: 'blue', jar: 'blue', guests: ['chameleon', 'birds'] },
        { id: 'tinghir', town: 'tinghir', soil: '#d59a62', grass: '#8fae55', hill: '#c98a5c', far: '#c98f78', mark: 'kasbah', jar: 'green', guests: ['wind', 'gold'] },
        { id: 'taroudant', town: 'taroudant', soil: '#d28f58', grass: '#a5a552', hill: '#b89a5a', far: '#b79a92', mark: 'ramparts', jar: 'souss', guests: ['goat', 'nest'] },
        { id: 'marrakech', town: 'marrakech', soil: '#c97a4c', grass: '#93a552', hill: '#a6a060', far: '#8fa4c8', mark: 'red', jar: 'red', guests: ['birds', 'cat', 'gold'] },
        { id: 'sraghna', town: 'sraghna', soil: '#c98f50', grass: '#a3a84e', hill: '#b3ae5e', far: '#a9b0a0', mark: 'plain', jar: 'plain', guests: ['nest', 'birds', 'gold'] },
        { id: 'laattaouia', town: 'laattaouia', soil: '#c4804c', grass: '#8fa850', hill: '#8fa65a', far: '#8a9cc4', mark: 'feast', jar: 'feast', guests: ['cat', 'chameleon', 'gold'] },
        { id: 'chiadma', town: 'chiadma', soil: '#d2a068', grass: '#9cab58', hill: '#a9ab64', far: '#5fb2cf', mark: 'ocean', jar: 'ocean', guests: ['wind', 'goat', 'gold'] }
    ];

    /* ---------- Sky ---------- */
    // hour: 0 in the morning, 1 at sunset
    const SKIES = [[0, '#6fbfe6', '#cfeaf0', '#fff1cf'], [0.35, '#4fb0e4', '#a9dcf0', '#eef6e2'], [0.75, '#5fa6d8', '#f3d9a4', '#ffd58a'], [1, '#54639c', '#e79a7c', '#ffc27a'], [1.3, '#1f2a5e', '#54508a', '#c98a86']];
    function skyAt(hour) {
        let i = 1;
        while (i < SKIES.length - 1 && SKIES[i][0] < hour) i++;
        const a = SKIES[i - 1], b = SKIES[i], t = clamp((hour - a[0]) / (b[0] - a[0]), 0, 1);
        return [1, 2, 3].map(function (n) { return mix(a[n], b[n], t); });
    }
    function sky(ctx, w, h, hour, time) {
        const colors = skyAt(hour), blend = ctx.createLinearGradient(0, 0, 0, h);
        blend.addColorStop(0, colors[0]);
        blend.addColorStop(0.6, colors[1]);
        blend.addColorStop(1, colors[2]);
        ctx.fillStyle = blend;
        ctx.fillRect(0, 0, w, h);
        // The sun goes from left to right during the day
        const x = w * (0.1 + 0.8 * clamp(hour, 0, 1)), y = h * (0.62 - Math.sin(clamp(hour, 0, 1) * Math.PI) * 0.46), low = clamp((hour - 0.6) / 0.4, 0, 1), sun = mix('#fff3b0', '#ff9a4a', low);
        const glow = ctx.createRadialGradient(x, y, 10, x, y, 230);
        glow.addColorStop(0, sun);
        glow.addColorStop(0.16, sun + '99');
        glow.addColorStop(1, sun + '00');
        ctx.fillStyle = glow;
        ctx.fillRect(x - 230, y - 230, 460, 460);
        ctx.fillStyle = mix(sun, '#ffffff', 0.4);
        ctx.beginPath(); ctx.arc(x, y, 34, 0, TAU); ctx.fill();
        // Small round clouds
        const next = dice(7);
        for (let i = 0; i < 6; i++) {
            const width = next.between(70, 150), at = (next() * (w + 400) + (time || 0) * (4 + i)) % (w + 400) - 200, top = h * next.between(0.05, 0.34);
            ctx.fillStyle = 'rgba(255,255,255,' + (0.75 - low * 0.35) + ')';
            // One outline, so that nothing shows through
            ctx.beginPath();
            [[-0.32, 0, 0.17], [-0.12, -0.1, 0.24], [0.14, -0.06, 0.21], [0.34, 0.01, 0.15]].forEach(function (part) { const x1 = at + part[0] * width, y1 = top + part[1] * width, r = part[2] * width; ctx.moveTo(x1 + r, y1); ctx.arc(x1, y1, r, 0, TAU); });
            ctx.rect(at - width * 0.34, top - width * 0.03, width * 0.7, width * 0.19);
            ctx.fill();
        }
    }

    /* ---------- Things of the landscape. Foot at 0,0 ---------- */
    function smallTree(p, seed, tint, part) {
        const next = dice(seed), leaf = mix('#74904c', tint, part), dark = mix('#4d6a3a', tint, part), wood = mix('#6b4a36', tint, part);
        p.way([[-3, 0], [-5, -14, -1, -26]], wood, 7);
        p.way([[2, 0], [7, -14, 6, -28]], wood, 5);
        const balls = [[-17, -34, 14], [0, -46, 17], [17, -35, 14], [-7, -30, 12], [9, -30, 12]];
        balls.forEach(function (b) { p.dot(b[0], b[1] + 3, b[2] + 1, dark); });
        balls.forEach(function (b) { p.dot(b[0] - 1, b[1], b[2] - 2, leaf); });
        for (let i = 0; i < 9; i++) p.oval(next.between(-22, 20), next.between(-56, -30), 4.5, 1.7, mix('#b4c690', tint, part), 0, next.between(-0.9, 0.9));
    }
    function palm(p, tall, tint, part) {
        p.way([[0, 0], [tall * 0.06, -tall * 0.5, 2, -tall]], mix('#8a6242', tint, part), 6);
        for (let i = 0; i < 9; i++) { const a = Math.PI * (1.02 + i * 0.12), r = 34; p.way([[2, -tall], [2 + Math.cos(a) * r * 0.6, -tall + Math.sin(a) * r * 0.9 - 6, 2 + Math.cos(a) * r, -tall + Math.sin(a) * r * 0.5 + 12]], mix(i % 2 ? '#5b8a45' : '#79a553', tint, part), 5); }
    }
    function house(p, x, y, w, h, color, door, roof) {
        const c = p.ctx;
        c.fillStyle = color; c.fillRect(x, y - h, w, h);
        c.fillStyle = 'rgba(40,20,60,.13)'; c.fillRect(x + w * 0.68, y - h, w * 0.32, h);
        if (roof) p.way([[x - 3, y - h], [x + w / 2, y - h - w * 0.3], [x + w + 3, y - h]], null, 0, true, roof);
        else { c.fillStyle = mix(color, '#ffffff', 0.35); c.fillRect(x - 1, y - h - 2, w + 2, 4); }
        c.fillStyle = door;
        if (h > 16) { c.beginPath(); c.arc(x + w * 0.35, y - 9, w * 0.13, Math.PI, 0); c.rect(x + w * 0.22, y - 9, w * 0.26, 9); c.fill(); c.fillRect(x + w * 0.62, y - h * 0.7, w * 0.15, w * 0.18); }
    }
    function merlons(p, x, y, w, h, color, step) {
        const c = p.ctx;
        c.fillStyle = color;
        c.fillRect(x, y - h, w, h);
        for (let i = 0; i < w; i += step) c.fillRect(x + i, y - h - step * 0.5, step * 0.55, step * 0.6);
        c.fillStyle = 'rgba(40,20,60,.12)';
        c.fillRect(x, y - h * 0.14, w, h * 0.14);
    }
    const MARKS = {
        // White village with red roofs on its hill
        village: function (p) { const next = dice(5); for (let row = 0; row < 4; row++) for (let i = 0; i < 9 - row * 2; i++) house(p, -150 + row * 34 + i * 36 + next.between(-4, 4), 8 - row * 21, 30, 24, '#f6f0e4', '#4f7f9a', row % 2 ? '#c8694a' : '#b8593c'); p.ctx.fillStyle = '#f6f0e4'; p.ctx.fillRect(-7, -128, 16, 60); p.ctx.fillStyle = '#2f8a6a'; p.ctx.fillRect(-9, -130, 20, 5); p.ctx.fillRect(-3, -140, 8, 10); },
        // The Roman town in the middle of the olive trees
        columns: function (p) {
            const stone = '#e2c79a', dark = '#c3a270', c = p.ctx;
            for (let i = 0; i < 8; i++) { const h = [70, 70, 48, 70, 70, 30, 70, 58][i], x = -140 + i * 26; c.fillStyle = stone; c.fillRect(x, -h, 11, h); c.fillStyle = dark; c.fillRect(x + 7, -h, 4, h); c.fillStyle = stone; c.fillRect(x - 3, -h - 5, 17, 6); }
            c.fillStyle = stone; c.fillRect(-145, -84, 48, 9); c.fillRect(-66, -84, 46, 9);
            // The arch
            c.fillStyle = stone; c.fillRect(84, -92, 96, 92);
            c.fillStyle = dark; c.fillRect(80, -98, 104, 8); c.fillRect(164, -90, 16, 90);
            c.fillStyle = '#a9bca4'; c.beginPath(); c.arc(130, -42, 22, Math.PI, 0); c.rect(108, -43, 44, 43); c.fill();
            p.way([[24, -75], [22, -92, 34, -94]], '#fffaf0', 5); p.way([[34, -94], [44, -90]], '#e8703a', 3); p.oval(20, -84, 11, 6, '#fffaf0', 0, 0.3); p.way([[21, -78], [22, -66]], '#e8703a', 2);
        },
        walls: function (p) { const next = dice(9); for (let i = 0; i < 13; i++) house(p, -190 + i * 30, -36 - next.between(0, 16), 32, 40, ['#ecd9b8', '#e0c79e', '#f3e6cc'][i % 3], '#7a5a48', 0); p.ctx.fillStyle = '#e6cfa2'; p.ctx.fillRect(62, -150, 26, 90); p.ctx.fillStyle = '#2f8a6a'; for (let y = 0; y < 4; y++) for (let x = 0; x < 2; x++) p.ctx.fillRect(66 + x * 11, -142 + y * 14, 7, 8); p.ctx.fillStyle = '#e6cfa2'; p.ctx.fillRect(69, -166, 12, 18); merlons(p, -220, 0, 440, 44, '#d3a86e', 14); [-150, -30, 110].forEach(function (x) { merlons(p, x, 0, 44, 62, '#c99a5e', 11); }); p.ctx.fillStyle = '#7a4f36'; p.ctx.beginPath(); p.ctx.arc(-8, -24, 11, Math.PI, 0); p.ctx.rect(-19, -24, 22, 24); p.ctx.fill(); },
        farm: function (p) { house(p, -60, 6, 74, 44, '#e9d9bd', '#2f6f8a', 0); house(p, 14, 6, 44, 32, '#dcc6a2', '#2f6f8a', 0); p.oval(84, -8, 22, 18, '#e3b85a'); p.oval(84, -14, 16, 10, '#f0cd7a'); [-110, -86, 118, 146].forEach(function (x, i) { p.at(x, 6 + i % 2 * 6, 0, 0.8, function () { smallTree(p, i + 60, '#8fb0a8', 0.1); }); }); },
        lake: function (p) { p.oval(0, 14, 230, 24, '#5fa9cf'); p.oval(-24, 10, 150, 9, '#8fcbe4'); p.oval(60, 20, 70, 4, '#cdeaf3'); [[-190, 4], [-160, 0], [170, 4], [205, 8]].forEach(function (at, i) { p.at(at[0], at[1], 0, 0.7, function () { smallTree(p, i + 3, '#8fb0a8', 0.15); }); }); },
        rows: function (p) { for (let row = 0; row < 3; row++) for (let i = 0; i < 9 - row; i++) p.at(-200 + i * 48 + row * 26, 4 - row * 17, 0, 0.82 - row * 0.17, function () { smallTree(p, i + row * 9 + 1, '#c8c090', 0.12 + row * 0.12); }); p.at(214, 8, 0, 1, function () { p.both('M-26 -8v-20h22v-18h26v18h8v20z', '#d8432f', 2); p.fill('M0 -42h18v13h-18z', '#bfe4f3'); p.dot(-15, -4, 10, '#2b2733', 2); p.dot(14, -9, 16, '#2b2733', 2); p.dot(14, -9, 7, '#f0c040'); p.dot(-15, -4, 4, '#f0c040'); }); },
        // The small castle over the springs
        castle: function (p) { p.fill('M-200 14Q-90 -86 0 -92Q100 -84 200 14z', '#7d9a58'); const c = p.ctx; merlons(p, -46, -84, 92, 42, '#cf9a62', 11); merlons(p, -60, -80, 24, 62, '#c08a54', 8); merlons(p, 38, -80, 24, 62, '#c08a54', 8); c.fillStyle = '#6b442f'; c.beginPath(); c.arc(0, -94, 9, Math.PI, 0); c.rect(-9, -95, 18, 11); c.fill(); p.way([[24, -76], [14, -40, 34, -8], [40, 4, 26, 14]], '#bfe6f3', 9); p.way([[24, -76], [14, -40, 34, -8], [40, 4, 26, 14]], '#ffffff', 3); },
        blue: function (p) { const next = dice(21), tints = ['#5fa3dc', '#83bfe8', '#3f86c8', '#e6f1f8', '#6fb1e2']; for (let row = 0; row < 5; row++) for (let i = 0; i < 11 - row * 2; i++) house(p, -176 + row * 32 + i * 33 + next.between(-4, 4), 10 - row * 20, 31, 25, tints[(i + row * 2) % 5], '#23508a', (i + row) % 3 ? 0 : '#c0683f'); },
        kasbah: function (p) { [[-170, 74, 60], [-96, 104, 70], [-10, 86, 80], [86, 116, 66]].forEach(function (b, n) { const x = b[0], h = b[1], w = b[2], wall = n % 2 ? '#c98352' : '#bd7647', c = p.ctx; p.way([[x + 4, -h], [x + w - 4, -h], [x + w, 0], [x, 0]], null, 0, true, wall); [x, x + w - 16].forEach(function (left) { p.way([[left + 3, -h - 22], [left + 14, -h - 22], [left + 17, 0], [left, 0]], null, 0, true, mix(wall, '#7a3f22', 0.14)); c.fillStyle = '#f0d3a0'; for (let i = 0; i < 3; i++) c.fillRect(left + 5 + i * 3, -h - 14 + i % 2 * 4, 2, 7); }); c.fillStyle = '#6b3820'; for (let i = 0; i < 3; i++) c.fillRect(x + 21 + i * (w - 40) / 3, -h * 0.62, 5, 9); }); [-184, -108, 0, 74, 168, 192].forEach(function (x, i) { p.at(x, 10, 0, 0.8 + i % 3 * 0.12, function () { palm(p, 62, '#c98f78', 0.1); }); }); },
        ramparts: function (p) { merlons(p, -240, 4, 480, 58, '#d59b5e', 15); [-210, -110, -10, 90, 190].forEach(function (x) { merlons(p, x, 6, 38, 82, '#cb8d50', 12); }); const c = p.ctx; c.fillStyle = '#7a4a2c'; c.beginPath(); c.arc(56, -26, 15, Math.PI, 0); c.rect(41, -27, 30, 30); c.fill(); [-160, -60, 140].forEach(function (x, i) { p.at(x, 0, 0, 1.1, function () { palm(p, 84 + i * 8, '#b79a92', 0.05); }); }); },
        // Olive trees in rows on the great plain, and the walls of the old citadel
        plain: function (p) {
            const c = p.ctx;
            merlons(p, -96, -34, 192, 44, '#d29a62', 12); [-112, -30, 6, 88].forEach(function (x) { merlons(p, x, -32, 26, 66, '#c48a54', 9); });
            c.fillStyle = '#6b3f28'; c.beginPath(); c.arc(1, -48, 9, Math.PI, 0); c.rect(-8, -49, 18, 16); c.fill();
            p.fill('M-280 26Q-150 -38 0 -40Q150 -38 280 26z', '#c79a54');
            for (let i = -6; i <= 6; i++) p.way([[i * 13, -39 + Math.abs(i) * 1.4], [i * 44, 24]], '#b08244', 3);
            [[-26, 0.36, 26], [-10, 0.52, 40], [12, 0.74, 60]].forEach(function (row, n) { for (let i = -3; i <= 3; i++) p.at((i + 0.5 * (n % 2)) * row[2], row[0] + Math.abs(i) * 3 * row[1], 0, row[1], function () { smallTree(p, i + n * 7 + 5, '#c8c090', 0.06); }); });
        },
        // The feast of the olive tree: large white tents, flags of all colours and a jar as high as a house
        feast: function (p) {
            const tent = function (x, y, w, h, tint) {
                p.way([[x - w / 2, y], [x - w / 2 + 3, y - h * 0.45], [x + w / 2 - 3, y - h * 0.45], [x + w / 2, y]], null, 0, true, '#f3ead8');
                p.way([[x - w * 0.6, y - h * 0.4], [x - w * 0.18, y - h * 0.62, x, y - h], [x + w * 0.18, y - h * 0.62, x + w * 0.6, y - h * 0.4]], null, 0, true, '#ffffff');
                p.way([[x - w * 0.58, y - h * 0.42], [x + w * 0.58, y - h * 0.42]], tint, 5);
                for (let i = -2; i <= 2; i++) p.at(x + i * w * 0.16, y - h * 0.22, 0, 1, function () { p.way([[-6, 0], [0, -9], [6, 0], [0, 9]], null, 0, true, tint); });
                p.dot(x, y - h - 2, 4, '#ffcf4a');
            };
            tent(-150, 6, 104, 96, '#2f62a8'); tent(150, 6, 104, 96, '#8d4ba8'); tent(-62, 12, 84, 74, '#c8452f'); tent(70, 12, 84, 74, '#2f8a5a');
            const flags = ['#ffcf4a', '#e8609a', '#35b0c8', '#ff8a3c', '#9ac04a'];
            [[-150, -92, 0, -136], [0, -136, 150, -92]].forEach(function (rope) { const at = function (t) { return [rope[0] + (rope[2] - rope[0]) * t, rope[1] + (rope[3] - rope[1]) * t + Math.sin(t * Math.PI) * 26]; }, list = []; for (let i = 0; i <= 10; i++) list.push(at(i / 10)); p.way(list, '#8a6a4a', 2); for (let i = 1; i < 10; i++) { const u = at(i / 10); p.way([[u[0] - 6, u[1]], [u[0] + 6, u[1]], [u[0], u[1] + 14]], null, 0, true, flags[(i + (rope[0] ? 0 : 2)) % 5]); } });
            p.at(0, 14, 0, 0.82, function () { jar(p.ctx, 'feast', {}); });
        },
        // White farms over the Atlantic Ocean, and goats who climb in the argan tree
        ocean: function (p) {
            p.fill('M-270 30Q-60 -34 270 30z', '#b9b26a');
            house(p, -196, 6, 66, 38, '#ffffff', '#2f7fc0', 0); house(p, -132, 6, 40, 28, '#f2f0ea', '#2f7fc0', 0); house(p, -60, 0, 40, 26, '#ffffff', '#2f7fc0', 0);
            p.way([[86, 8], [80, -26, 96, -52]], '#7a5a40', 13); p.way([[92, -34], [112, -48, 132, -66]], '#7a5a40', 8); p.way([[88, -36], [66, -50, 50, -62]], '#7a5a40', 8);
            [[40, -72, 27], [70, -92, 32], [106, -98, 34], [140, -78, 28], [90, -70, 30]].forEach(function (b) { p.oval(b[0], b[1] + 3, b[2] + 2, b[2] * 0.72, '#5d7436'); }); [[40, -74, 24], [70, -95, 29], [106, -101, 31], [140, -80, 25], [90, -74, 27]].forEach(function (b) { p.oval(b[0], b[1], b[2], b[2] * 0.66, '#86a04a'); });
            [[52, -84, 1], [98, -116, -1], [140, -92, 1]].forEach(function (one, i) { p.at(one[0], one[1], 0, one[2] * 0.42, function () { goat(p.ctx, i * 2, false); }); });
            p.at(196, 14, 0, 0.42, function () { goat(p.ctx, 1, false); });
        },
        red: function (p) { p.at(-150, 0, 0, 1.15, function () { palm(p, 96, '#8fa4c8', 0.05); }); p.at(120, 0, 0, 1, function () { palm(p, 110, '#8fa4c8', 0.05); }); p.ctx.fillStyle = '#d38a62'; p.ctx.fillRect(-40, -142, 30, 110); p.ctx.fillRect(-33, -160, 16, 20); p.ctx.fillStyle = '#2f8a7a'; p.ctx.fillRect(-40, -136, 30, 6); p.ctx.fillStyle = '#7a3f2c'; for (let y = 0; y < 3; y++) p.ctx.fillRect(-29, -118 + y * 24, 8, 12); merlons(p, -230, 4, 460, 60, '#cf7a54', 15); [-190, -70, 60, 170].forEach(function (x) { merlons(p, x, 6, 34, 76, '#c26c48', 11); }); p.at(-104, 6, 0, 1, function () { palm(p, 74, '#8fa4c8', 0); }); p.at(178, 6, 0, 1.1, function () { palm(p, 80, '#8fa4c8', 0); }); }
    };
    // Heights that come back after one period: the landscape can turn without end
    function wavy(period, seed, tall, sharp) {
        const next = dice(seed), parts = (sharp ? [2, 3, 5, 9, 14] : [1, 2, 3, 5]).map(function (n) { return [n * TAU / period, next() * TAU, tall / Math.pow(n, 0.75)]; });
        return function (x) { return parts.reduce(function (sum, part) { const wave = Math.sin(x * part[0] + part[1]); return sum + part[2] * (sharp ? 1 - Math.abs(wave) * 1.5 : wave); }, 0) * 0.5; };
    }
    const PERIOD = 1800;
    // Three strips that move at different speeds. Each one: a picture as wide as the period; y = 0 is the line of the ground
    function land(place, k) {
        const soft = k > 1.2 ? 1.2 : k, strip = function (height, draw) { return picture([0, -height, PERIOD, height + 60], soft, draw); };
        const tile = function (p, x, y, size, draw) { [-PERIOD, 0, PERIOD].forEach(function (shift) { if (x + shift > -400 && x + shift < PERIOD + 400) p.at(x + shift, y, 0, size, draw); }); };
        const ridge = function (p, line, color, foot) { const list = [[0, foot]]; for (let x = 0; x <= PERIOD; x += 12) list.push([x, line(x)]); list.push([PERIOD, foot]); p.way(list, null, 0, true, color); };
        const seed = place.id.length * 31 + place.id.charCodeAt(0), high = ['chefchaouen', 'benimellal', 'marrakech', 'tinghir', 'taroudant', 'laattaouia'].indexOf(place.id) >= 0;
        const far = strip(420, function (p, c) {
            // The ocean, with its waves and small blue boats
            if (place.mark === 'ocean') {
                ridge(p, function () { return -178; }, place.far, 60);
                const next = dice(seed); p.way([[0, -178], [PERIOD, -178]], '#d8f0f6', 3);
                for (let i = 0; i < 90; i++) { const x = next() * PERIOD, y = -170 + next() * 120; p.way([[x, y], [x + next.between(8, 16), y - 4, x + next.between(22, 40), y]], 'rgba(255,255,255,.55)', 2.4); }
                for (let i = 0; i < 6; i++) { const x = 130 + i * 300 + next.between(-60, 60), y = -150 + next() * 22; p.at(x, y, 0, next.between(0.8, 1.2), function () { p.way([[-26, -8], [26, -10], [16, 5], [-16, 5]], null, 0, true, '#1f62b8'); p.way([[-24, -4], [23, -6]], '#ffffff', 2); p.way([[0, -8], [0, -34]], '#7a5a40', 2.4); p.way([[2, -34], [20, -13], [2, -12]], null, 0, true, i % 2 ? '#ffffff' : '#ffb84a'); }); }
                return;
            }
            const line = wavy(PERIOD, seed, high ? 150 : 46, high), at = function (x) { return (high ? -190 : -128) - line(x); };
            ridge(p, function (x) { return at(x + 300) * 0.86 - 60; }, mix(place.far, '#e8f0f4', 0.45), 60);
            ridge(p, at, place.far, 60);
            // Snow on the Atlas
            if (place.id === 'marrakech' || place.id === 'benimellal' || place.id === 'laattaouia') {
                c.save(); c.globalCompositeOperation = 'source-atop'; c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(0, -420);
                const edge = wavy(PERIOD, seed + 8, 30, false);
                for (let x = 0; x <= PERIOD; x += 9) c.lineTo(x, -258 + edge(x) + (x / 9 % 2 ? 13 : -9));
                c.lineTo(PERIOD, -420); c.fill(); c.restore();
            }
        });
        const mid = strip(330, function (p) {
            const line = wavy(PERIOD, seed + 3, 26, false), at = function (x) { return -92 - line(x); }, next = dice(seed + 5);
            ridge(p, at, place.hill, 60);
            const list = [];
            for (let i = 0; i < 70; i++) { const x = next() * PERIOD, down = next(); list.push([x, at(x) + 8 + down * 90, 0.3 + down * 0.42, i]); }
            list.sort(function (a, b) { return a[1] - b[1]; });
            const seat = [450, 1350];
            list.forEach(function (one) { if (seat.some(function (x) { return Math.abs(one[0] - x) < 250 && one[1] < -40; })) return; tile(p, one[0], one[1], one[2], function () { smallTree(p, one[3] + 1, place.far, 0.42 - one[2] * 0.4); }); });
            seat.forEach(function (x, i) { tile(p, x, at(x) + 26, i ? 0.8 : 1, function () { if (i) MARKS.farm(p); else MARKS[place.mark](p); }); });
        });
        const near = strip(150, function (p) {
            const line = wavy(PERIOD, seed + 9, 9, false), at = function (x) { return -26 - line(x); }, next = dice(seed + 2);
            ridge(p, at, mix(place.grass, place.soil, 0.25), 60);
            for (let i = 0; i < 9; i++) { const x = 60 + i * 200 + next.between(-40, 40); tile(p, x, at(x) + 14, next.between(0.95, 1.35), function () { smallTree(p, i + 40, place.grass, 0.08); }); }
        });
        return { far: far, mid: mid, near: near, period: PERIOD, seat: 450 };
    }
    // Lays the strips on the screen. shift: how far the world has moved; ground: line of the ground
    function scenery(ctx, strips, w, ground, shift, only) {
        [['far', 0.08], ['mid', 0.28], ['near', 0.6]].forEach(function (one) {
            if (only && only.indexOf(one[0]) < 0) return;
            const from = -(((shift * one[1]) % PERIOD) + PERIOD) % PERIOD;
            for (let x = from; x < w; x += PERIOD) strips[one[0]].put(ctx, x, ground);
        });
    }
    function soil(ctx, place, w, ground, h, shift) {
        const blend = ctx.createLinearGradient(0, ground - 10, 0, h);
        blend.addColorStop(0, mix(place.soil, place.grass, 0.5));
        blend.addColorStop(0.16, place.soil);
        blend.addColorStop(1, mix(place.soil, '#5a2f22', 0.32));
        ctx.fillStyle = blend;
        ctx.fillRect(0, ground - 4, w, h - ground + 4);
        const next = dice(17), p = pen(ctx), turn = w + 160;
        for (let i = 0; i < Math.round(w / 15); i++) {
            const x = (((next() * turn - (shift || 0)) % turn) + turn) % turn - 80, y = ground + 8 + next() * (h - ground), kind = next();
            if (kind < 0.36) { p.way([[x, y], [x - 3, y - 7, x - 6, y - 12]], place.grass, 2.4); p.way([[x + 1, y], [x + 2, y - 8, x + 1, y - 15]], mix(place.grass, '#ffffff', 0.2), 2.4); p.way([[x + 2, y], [x + 6, y - 6, x + 9, y - 10]], place.grass, 2.4); }
            else if (kind < 0.6) p.oval(x, y, 5 + kind * 6, 3 + kind * 3, mix(place.soil, '#ffffff', 0.28));
            else p.oval(x, y, 9, 2, mix(place.soil, '#5a2f22', 0.24));
        }
    }

    /* ---------- The olives ---------- */
    const TINTS = { black: ['#2b1a38', '#5d4678'], turning: ['#7a3f5e', '#c07f8a'], green: ['#8aa632', '#c9da7a'], gold: ['#ffb92e', '#fff0a8'] };
    function olive(ctx, kind, r) {
        const tint = TINTS[kind], p = pen(ctx);
        p.oval(0, 0, r * 0.82, r, tint[0], r * 0.16);
        if (kind === 'turning') { ctx.save(); ctx.beginPath(); ctx.ellipse(0, 0, r * 0.76, r * 0.94, 0, 0, TAU); ctx.clip(); p.oval(r * 0.2, r * 0.75, r, r * 0.72, '#8a9a3a'); ctx.restore(); }
        p.oval(-r * 0.27, -r * 0.34, r * 0.2, r * 0.34, tint[1], 0, 0.35);
    }
    const olives = function (k) { const made = {}; Object.keys(TINTS).forEach(function (kind) { made[kind] = picture([-14, -14, 28, 28], k * 1.4, function (p, c) { olive(c, kind, 10); }); }); return made; };
    function leaf(ctx, long, color, vein) { ctx.beginPath(); ctx.moveTo(-long / 2, 0); ctx.quadraticCurveTo(0, -long * 0.2, long / 2, 0); ctx.quadraticCurveTo(0, long * 0.2, -long / 2, 0); ctx.fillStyle = color; ctx.fill(); if (vein) { ctx.strokeStyle = vein; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-long * 0.4, 0); ctx.lineTo(long * 0.4, 0); ctx.stroke(); } }
    const LEAVES = ['#5f7f3e', '#74944c', '#8aa65e', '#a3ba7c', '#6b8a44'];

    /* ---------- The tree ---------- */
    // One bunch of branches, middle at 0,0
    function bunch(seed, k, shade) {
        const next = dice(seed), balls = [];
        for (let i = 0; i < 9; i++) { const a = i * TAU / 9 + next() * 0.4; balls.push([Math.cos(a) * next.between(44, 62), Math.sin(a) * next.between(34, 48), next.between(30, 40)]); }
        balls.push([0, 0, 52]);
        const deep = shade ? '#3c5231' : '#4c6a38';
        return picture([-125, -115, 250, 230], k, function (p, c) {
            if (!shade) balls.forEach(function (b) { p.dot(b[0], b[1], b[2] + 3.4, '#26341f'); });
            balls.forEach(function (b) { p.dot(b[0], b[1], b[2], deep); });
            for (let i = 0; i < (shade ? 60 : 125); i++) {
                const a = next() * TAU, far = Math.sqrt(next()), x = Math.cos(a) * far * 92, y = Math.sin(a) * far * 78, light = clamp(0.5 - x / 260 - y / 190 + next.between(-0.25, 0.25), 0, 1);
                c.save();
                c.translate(x, y);
                c.rotate(Math.atan2(y - 20, x) + next.between(-0.7, 0.7));
                if (shade) leaf(c, next.between(24, 34), mix('#46603a', '#5b7a44', light));
                else leaf(c, next.between(25, 37), i % 11 === 0 ? '#c3d0a6' : mix(LEAVES[Math.floor(next() * 5)], light > 0.5 ? '#cbd8a0' : '#33502c', Math.abs(light - 0.5) * 0.8), light > 0.45 ? 'rgba(40,64,30,.35)' : '');
                c.restore();
            }
        });
    }
    const TRUNK = 'M-78 24Q-62 6 -66 -40Q-82 -108 -70 -170Q-72 -214 -108 -252L-168 -300L-154 -322L-92 -288Q-60 -262 -46 -262Q-40 -300 -60 -350L-78 -404L-54 -410L-30 -356Q-12 -314 -6 -290Q10 -330 14 -384L16 -430L40 -430L42 -380Q40 -320 34 -290Q64 -296 92 -322L148 -372L164 -352L116 -300Q84 -262 74 -214Q88 -170 78 -104Q70 -44 76 4Q84 18 104 28Q70 20 50 30Q30 14 8 32Q-16 16 -34 32Q-54 18 -78 24z';
    function trunk(k) {
        return picture([-190, -450, 380, 500], k, function (p, c) {
            p.fill(TRUNK, '#8f6a4c');
            p.inside(TRUNK, function () {
                c.fillStyle = 'rgba(40,16,50,.2)';
                c.fill(new Path2D('M30 40Q60 -60 44 -160Q36 -240 110 -330L200 -380V60z'));
                ['M-58 10Q-46 -30 -52 -58', 'M-62 -150Q-60 -200 -86 -238', 'M56 4Q46 -26 54 -56', 'M62 -160Q64 -210 96 -252', 'M-24 26Q-16 0 -22 -24', 'M20 24Q26 4 18 -20', 'M-18 -214Q-22 -250 -40 -290', 'M20 -212Q26 -250 26 -330', 'M4 -226Q-2 -262 2 -284', 'M-120 -276Q-100 -262 -84 -244', 'M112 -318Q92 -300 78 -276', 'M-40 -8Q-34 -34 -42 -52', 'M38 2Q32 -22 38 -46'].forEach(function (d, i) { p.line(d, i % 3 ? '#6b4a34' : '#b18a66', 3); });
                [[-56, -196, 7], [54, -194, 6], [0, 6, 6]].forEach(function (at) { p.oval(at[0], at[1], at[2], at[2] * 1.3, '#5a3a2a'); p.oval(at[0], at[1], at[2] * 0.5, at[2] * 0.7, '#3a2220'); });
                // Moss on the feet
                [[-58, 16], [-40, 24], [52, 22], [70, 14]].forEach(function (at) { p.oval(at[0], at[1], 13, 5, '#7f9a4c'); });
            });
            p.line(TRUNK, INK, 3);
        });
    }
    /* The face of the old tree, between y = -170 and y = -40. o: { look: [x, y], mood: calm, laugh, ouch, sneeze, sleep; laugh: 0 to 1; blink, time } */
    function face(ctx, o) {
        const p = pen(ctx), lx = o.look[0], ly = o.look[1], laugh = o.mood === 'laugh', shut = o.blink || o.mood === 'sleep' || o.mood === 'sneeze', wood = '#8f6a4c', light = '#b18a66';
        ctx.save();
        ctx.translate(0, laugh ? Math.sin(o.time * 34) * 2.4 : 0);
        // Round cheeks
        ctx.globalAlpha = 0.5 + (laugh ? 0.3 : 0);
        p.oval(-45, -98, 14, 9, '#e08a62'); p.oval(45, -98, 14, 9, '#e08a62');
        ctx.globalAlpha = 1;
        [-1, 1].forEach(function (side) {
            const x = side * 27, y = -128;
            p.oval(x, y, 21, 23, '#6b4a34');
            if (laugh) { p.oval(x, y, 18, 19, wood); p.way([[x - 13, y + 5], [x, y - 14, x + 13, y + 5]], INK, 5); }
            else if (shut) { p.oval(x, y, 18, 19, wood); p.way([[x - 13, y], [x, y + 11, x + 13, y]], INK, 4.4); }
            else if (o.mood === 'ouch') { p.oval(x, y, 18, 19, wood); p.way([[x - side * 11, y - 9], [x + side * 8, y], [x - side * 11, y + 9]], INK, 4.6); }
            else {
                p.oval(x, y, 17, 19, '#fffdf4', 2.4);
                p.dot(x + lx * 7, y + ly * 8, 9.5, '#6f8f2c'); p.dot(x + lx * 7.4, y + ly * 8.4, 5.6, '#1b1020'); p.dot(x + lx * 7 - 3, y + ly * 8 - 4, 3, '#ffffff');
                // Heavy lids, he is very old
                ctx.save(); ctx.beginPath(); ctx.ellipse(x, y, 18.4, 20.4, 0, 0, TAU); ctx.clip(); ctx.fillStyle = wood; ctx.fillRect(x - 22, y - 24, 44, 10 + (o.mood === 'calm' ? 4 : 0)); p.way([[x - 20, y - 11], [x, y - 14, x + 20, y - 11]], INK, 2.4); ctx.restore();
            }
            // Eyebrows of leaves
            const up = laugh ? -9 : o.mood === 'ouch' ? 4 : 0;
            for (let i = 0; i < 4; i++) p.at(x + side * (-13 + i * 9), y - 28 + up - Math.sin(i * 0.9) * 5, side * (-0.5 + i * 0.32) + (o.mood === 'ouch' ? side * 0.35 : 0), 1, function () { leaf(ctx, 21, i % 2 ? '#a3ba7c' : '#7f9a55', 'rgba(30,50,20,.4)'); });
        });
        // Nose: a knot of wood, where he is the most ticklish
        const swell = o.mood === 'sneeze' ? 1.25 : 1;
        p.oval(0, -104, 15 * swell, 17 * swell, light, 2.6); p.oval(-4, -109, 5, 6, '#cfa988'); p.oval(-5, -93, 2.6, 2, '#4a2a20'); p.oval(5, -93, 2.6, 2, '#4a2a20');
        // Mouth under a moustache of moss
        const open = laugh ? 0.6 + 0.4 * Math.abs(Math.sin(o.time * 11)) : o.mood === 'sneeze' ? 0.5 : 0;
        if (open) { p.way([[-27, -76], [0, -66, 27, -76], [25, -76 + 46 * open, 0, -72 + 44 * open], [-25, -76 + 46 * open, -27, -76]], INK, 3, true, '#5a1a26'); p.oval(0, -70 + 30 * open, 12, 9 * open, '#e0707a'); ctx.fillStyle = '#fffaf0'; ctx.fillRect(-12, -72.5, 10, 7); ctx.fillRect(4, -72.5, 8, 7); }
        else if (o.mood === 'ouch') p.way([[-16, -64], [-8, -72, 0, -65], [8, -58, 16, -66]], INK, 3.6);
        else p.way([[-22, -72], [0, -54, 22, -72]], INK, 3.6);
        [-1, 1].forEach(function (side) { for (let i = 0; i < 5; i++) p.at(side * (6 + i * 8.5), -82 + i * i * 0.9 - (laugh ? 3 : 0), side * (0.25 + i * 0.13), 1, function () { leaf(ctx, 24 - i * 2, i % 2 ? '#e9ead6' : '#cfd6b4', 'rgba(70,80,50,.35)'); }); });
        ctx.restore();
    }

    /* ---------- The cane. From the hand to the tip, bent by the speed ---------- */
    function cane(ctx, from, to, bend, tail) {
        const p = pen(ctx), dx = to[0] - from[0], dy = to[1] - from[1], long = Math.hypot(dx, dy) || 1, ux = dx / long, uy = dy / long, nx = -uy, ny = ux;
        const root = [from[0] - ux * tail, from[1] - uy * tail], at = function (t) { const push = 4 * t * (1 - t) * bend; return [root[0] + (to[0] - root[0]) * t + nx * push, root[1] + (to[1] - root[1]) * t + ny * push]; };
        const count = Math.max(4, Math.round((long + tail) / 52));
        for (let pass = 0; pass < 2; pass++) for (let i = 0; i < count; i++) {
            const a = at(i / count), b = at((i + 1) / count), width = 11.5 - 6 * (i + 0.5) / count;
            p.way([a, b], pass ? (i % 2 ? '#d9b653' : '#cda746') : INK, pass ? width : width + 4.4);
        }
        for (let i = 1; i < count; i++) { const a = at(i / count), width = 11.5 - 6 * i / count; p.way([[a[0] - nx * width * 0.62, a[1] - ny * width * 0.62], [a[0] + nx * width * 0.62, a[1] + ny * width * 0.62]], '#7f6a2a', 3); }
        // The leaves left at the end
        const end = at(1), turn = Math.atan2(uy, ux);
        [[-0.5, 34], [0.45, 38], [-0.05, 44]].forEach(function (one, i) { p.at(end[0], end[1], turn + one[0], 1, function () { ctx.translate(one[1] / 2 - 4, 0); leaf(ctx, one[1] + 5, '#2f4a24'); leaf(ctx, one[1], i % 2 ? '#8fb04a' : '#a8c25e', 'rgba(50,80,20,.5)'); }); });
    }

    /* ---------- Net, basket, tray ---------- */
    function net(ctx, x, w, y) {
        const p = pen(ctx), half = w / 2, edge = [[x - half, y - 24], [x - half * 0.8, y + 4, x - half * 0.4, y - 4], [x, y - 12, x + half * 0.4, y - 4], [x + half * 0.8, y + 4, x + half, y - 24], [x + half * 0.98, y + 34, x + half * 0.7, y + 50], [x, y + 74, x - half * 0.7, y + 50], [x - half * 0.98, y + 34, x - half, y - 24]];
        p.way(edge, INK, 4, true, '#2f9a86');
        ctx.save();
        p.way(edge, null, 0, true, 'rgba(255,255,255,0)');
        ctx.clip();
        for (let i = -w; i < w; i += 17) { p.way([[x + i, y - 30], [x + i + 90, y + 80]], 'rgba(214,255,238,.38)', 1.6); p.way([[x + i, y - 30], [x + i - 90, y + 80]], 'rgba(10,60,60,.3)', 1.6); }
        p.way([[x - half * 0.9, y + 6], [x, y + 34, x + half * 0.9, y + 6]], 'rgba(10,60,60,.25)', 12);
        ctx.restore();
    }
    // Basket of palm leaves. full: 0 to 1
    function basket(ctx, x, y, size, full, seed) {
        const p = pen(ctx), next = dice(seed || 4);
        p.at(x, y, 0, size, function () {
            if (full > 0) for (let i = 0; i < 9 + full * 16; i++) { const a = next.between(-1, 1), up = (1 - a * a) * 20 * full * next(); p.at(a * 31, -44 - up, next() * 3, 0.8, function () { olive(ctx, ['black', 'turning', 'black', 'green'][i % 4], 9); }); }
            const d = 'M-38 -46L-30 -4Q0 6 30 -4L38 -46Q0 -36 -38 -46z';
            p.both(d, '#d8a657');
            p.inside(d, function () { for (let i = 0; i < 6; i++) p.way([[-40, -39 + i * 8], [0, -31 + i * 8, 40, -39 + i * 8]], i % 2 ? '#b57f38' : '#e9c683', 2.4); p.way([[-38, -26], [0, -18, 38, -26]], '#c8452f', 5); for (let i = -4; i < 5; i++) p.way([[i * 8 - 4, -26], [i * 8, -18], [i * 8 + 4, -26]], '#2f6b8a', 2); });
        });
    }
    // Silver teapot, its foot at 0, 0, the spout on the left. lid: 0 closed, 1 pushed up by the steam
    function teapot(ctx, lid) {
        const p = pen(ctx), up = (lid || 0) * 9;
        p.limb([[-26, -28], [-48, -36, -52, -58]], '#d5dbe4', 8);
        p.limb([[28, -44], [54, -40, 34, -12]], '#d5dbe4', 6);
        p.both('M-28 0Q-40 -34 -14 -50H14Q40 -34 28 0Q0 8 -28 0z', '#d5dbe4');
        p.at(0, -up, up * 0.02, 1, function () { p.both('M-14 -50Q0 -72 14 -50z', '#d5dbe4'); p.dot(0, -66, 5, '#e0a02d', 2); });
        p.line('M-28 -22Q0 -12 28 -22', '#9aa4b4', 3);
        p.line('M-20 -34Q-24 -20 -20 -8', '#ffffff', 3.4);
    }
    // Tea glass. full: 0 to 1, with its foam
    function glass(ctx, full) {
        const p = pen(ctx), d = 'M-9 -26H9L6.5 0H-6.5z';
        p.fill(d, 'rgba(235,248,255,.75)');
        if (full > 0) p.inside(d, function () { const top = -1 - 20 * full; p.fill('M-12 ' + top + 'H12V4H-12z', '#d9a520'); p.fill('M-12 ' + (top - 3) + 'H12V' + (top + 2) + 'H-12z', '#f7edc8'); });
        p.line('M-8 -15H8', '#c8452f', 2);
        p.line(d, INK, 2);
    }
    // Brazier of baked clay with its embers. heat: 0 to 1
    function brazier(ctx, x, y, size, time, heat) {
        const p = pen(ctx);
        p.at(x, y, 0, size, function () {
            const glow = ctx.createRadialGradient(0, -26, 4, 0, -26, 58);
            glow.addColorStop(0, 'rgba(255,150,50,' + (0.45 + 0.12 * Math.sin(time * 7)) + ')'); glow.addColorStop(1, 'rgba(255,150,50,0)');
            ctx.fillStyle = glow; ctx.fillRect(-60, -86, 120, 116);
            p.oval(0, 0, 30, 7, 'rgba(40,15,30,.25)');
            p.both('M-14 -2L-18 -14H18L14 -2Q0 3 -14 -2z', '#a9552f');
            [-15, -5, 6, 16].forEach(function (at, i) { const high = (9 + 7 * Math.sin(time * 9 + i * 2)) * (0.6 + 0.6 * heat); p.fill('M' + (at - 5) + ' -30Q' + (at - 4) + ' ' + (-34 - high) + ' ' + at + ' ' + (-38 - high) + 'Q' + (at + 6) + ' ' + (-34 - high * 0.5) + ' ' + (at + 5) + ' -30z', i % 2 ? '#ffb52e' : '#ff7a2e'); });
            p.both('M-32 -32H32Q30 -12 16 -10H-16Q-30 -12 -32 -32z', '#c4683a');
            [-20, -8, 5, 18].forEach(function (at, i) { p.oval(at, -31, 8, 4.5, i % 2 ? '#e5552a' : '#5a2a22', 1.6); });
            p.line('M-24 -22l6 5l6 -5l6 5l6 -5l6 5l6 -5l6 5l6 -5', '#f3dfb8', 2.2);
        });
    }
    // The large round tray, seen from above. r: half of its width
    const FLAT = 0.4;
    function tray(ctx, x, y, r) {
        const p = pen(ctx);
        ctx.save(); ctx.globalAlpha = 0.18; p.oval(x, y + r * 0.2, r * 1.02, r * FLAT * 1.05, '#2b1030'); ctx.restore();
        p.oval(x, y + 12, r, r * FLAT, '#a8702f', 3);
        p.oval(x, y, r, r * FLAT, '#c98f45', 3);
        [[0.93, '#e3b56a'], [0.8, '#c8452f'], [0.74, '#e8c27c'], [0.58, '#2f7f8a'], [0.52, '#e3b56a'], [0.34, '#c8452f'], [0.28, '#edcb8a'], [0.12, '#2f7f8a']].forEach(function (ring) { p.oval(x, y + 3, r * ring[0], r * FLAT * ring[0], ring[1]); });
        ctx.strokeStyle = 'rgba(110,60,20,.35)'; ctx.lineWidth = 1.6;
        for (let i = 0; i < 40; i++) { const a = i * TAU / 40; ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * r * 0.14, y + 3 + Math.sin(a) * r * FLAT * 0.14); ctx.lineTo(x + Math.cos(a) * r * 0.95, y + 1 + Math.sin(a) * r * FLAT * 0.95); ctx.stroke(); }
    }

    /* ---------- Large hands, seen by the player. looks: { skin, sleeve, trim } ---------- */
    // side: -1 left, 1 right. hold: tray, tap, bread. They come from the bottom of the screen
    function bigHand(ctx, x, y, side, looks, hold, size, from) {
        const p = pen(ctx), skin = looks.skin, dark = mix(skin, '#7a2a1a', 0.42), light = mix(skin, '#ffffff', 0.3);
        const finger = function (list, width, nail) { p.limb(list, skin, width); const a = list[list.length - 1], end = a.length === 4 ? [a[2], a[3]] : a, b = list[list.length - 2], before = a.length === 4 ? [a[0], a[1]] : [b[b.length - 2], b[b.length - 1]], turn = Math.atan2(end[1] - before[1], end[0] - before[0]); if (nail) p.at(end[0], end[1], turn, 1, function () { p.oval(width * 0.12, 0, width * 0.34, width * 0.3, light, 1.1); }); };
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(side * (size || 1), size || 1);
        // Forearm and sleeve
        const reach = from || [46, 190];
        p.limb([[18, 34], [32, 92, reach[0], reach[1]]], skin, 40);
        p.limb([[30, 84], [36, 130, reach[0], reach[1] + 10]], looks.sleeve, 60);
        p.limb([[25.5, 70], [28, 78]], looks.trim, 62);
        if (hold === 'tray') {
            // Fingers under the tray, thumb over its edge
            [[-6, 30], [6, 36], [18, 38]].forEach(function (f) { finger([[f[0] + 16, f[1] - 4], [f[0] - 2, f[1] + 6, f[0] - 16, f[1] - 4]], 14, false); });
            p.both('M-2 -6Q18 -26 38 -8Q48 12 40 38Q26 54 6 44Q-8 30 -2 -6z', skin, 2.6);
            p.line('M30 4Q36 18 30 34', dark, 2);
            finger([[22, -2], [2, -22, -26, -12]], 17, true);
            p.line('M-2 -15Q0 -12 -1 -8', dark, 1.6);
        } else if (hold === 'tap') {
            p.both('M-8 -8Q12 -24 32 -8Q42 12 34 38Q20 52 2 42Q-12 26 -8 -8z', skin, 2.6);
            [[-16, -14, 0], [-20, -1, 1], [-20, 12, 2], [-16, 25, 3]].forEach(function (f) { finger([[14, f[1] + 2], [-6, f[1] - 5, f[0] - 8, f[1] + 3]], 13, true); });
            finger([[16, -8], [2, -30, -18, -30]], 14, true);
        } else {
            // Something small between the thumb and two fingers
            [[8, 12], [14, 22]].forEach(function (f) { finger([[24, f[1]], [6, f[1] - 2, -2, f[1] + 12]], 14, false); });
            p.both('M4 -10Q22 -24 38 -6Q46 14 38 38Q24 50 10 40Q-2 22 4 -10z', skin, 2.6);
            finger([[24, 0], [8, -18, -14, -6]], 14, true);
            finger([[12, 24], [-2, 22, -14, 8]], 15, true);
        }
        ctx.restore();
    }

    // A finger that shows what to do. on: it touches
    function finger(ctx, x, y, size, on) {
        const p = pen(ctx), skin = '#fff6e6';
        p.at(x, y, -0.3, size, function () {
            if (on) { ctx.globalAlpha = 0.85; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(0, 0, 21, 0, TAU); ctx.stroke(); ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(0, 0, 24.5, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }
            ctx.translate(0, on ? 0 : -9);
            p.both('M-7 6Q-8 -5 0 -5Q8 -5 7 6L7 28Q10 22 16 24Q20 24 21 29Q26 26 30 31Q32 34 31 40Q30 62 18 68H-4Q-14 60 -24 44Q-28 36 -20 34Q-13 33 -7 41z', skin, 3);
            p.line('M7 28V38M21 29V39M-3 0Q0 -2 3 0', INK, 2);
        });
    }

    /* ---------- Animals ---------- */
    // Donkey or mule, looking to the right, feet at y = 0, about 150 high. o: { step, hop, mood: calm, happy, shy; full: olives in the baskets, or none; mule, time, blink }
    function donkey(ctx, o) {
        const p = pen(ctx), coat = o.mule ? '#8a5a3c' : '#9a93a8', dark = o.mule ? '#6b4028' : '#7d7690', pale = o.mule ? '#e8cfae' : '#f1ecea', s = o.step || 0, air = (o.hop || 0) > 4, bob = air ? 0 : Math.abs(Math.sin(s)) * 3;
        const leg = function (x, phase, back) {
            const swing = air ? (x > 0 ? 0.75 : -0.75) : Math.sin(s + phase) * 0.46, lift = air ? 10 : Math.max(0, Math.cos(s + phase)) * 9, knee = [x + Math.sin(swing) * 24, -34 - lift * 0.4], foot = [x + Math.sin(swing) * 38 - (air ? (x > 0 ? 8 : -12) : lift), -5 - lift];
            p.limb([[x, -62], knee, foot], back ? dark : coat, 13);
            p.limb([[foot[0] - 1, foot[1]], [foot[0] + 4, foot[1] + 1]], '#3a2c3c', 10);
        };
        ctx.save();
        ctx.translate(0, -(o.hop || 0) - bob);
        leg(-46, 0.4, true); leg(38, 3.5, true);
        // Tail
        p.limb([[-66, -88], [-86, -76 + Math.sin(s * 0.7 + (o.time || 0) * 3) * 6, -84, -44]], coat, 5); p.oval(-84, -38, 7, 13, '#3a2c3c', 2);
        p.both('M-66 -92Q-72 -58 -48 -50Q0 -40 44 -52Q66 -62 60 -92Q34 -104 0 -98Q-40 -106 -66 -92z', coat);
        p.fill('M-52 -55Q0 -42 46 -56Q20 -62 -8 -60Q-40 -62 -52 -55z', pale);
        leg(-50, 3.5, false); leg(42, 0.4, false);
        // Neck and head
        ctx.save();
        ctx.translate(52, -88);
        ctx.rotate((air ? -0.16 : 0) + Math.sin(s * 0.5) * 0.04);
        p.both('M-24 10Q-10 -30 10 -50L42 -34Q30 -6 10 22z', coat);
        p.limb([[-16, -4], [-4, -34, 12, -52]], '#4a3850', 7);
        const shy = o.mood === 'shy', ear = shy ? 1.15 : air ? 0.7 : Math.sin((o.time || 0) * 2.2) * 0.07;
        [[14, -56, -0.32, dark], [28, -58, 0.16, coat]].forEach(function (e, i) { p.at(e[0], e[1], e[2] - ear * (i ? 1 : 1.1), 1, function () { p.both('M-8 4Q-15 -30 0 -52Q15 -30 8 4z', e[3]); p.fill('M-4 -2Q-8 -26 0 -42Q8 -26 4 -2z', '#f0b7a8'); }); });
        p.both('M4 -50Q14 -68 38 -64Q56 -60 66 -36Q80 -26 78 -10Q72 6 54 2Q34 0 20 -18Q2 -30 4 -50z', coat);
        p.both('M54 -34Q74 -32 80 -18Q80 0 64 4Q48 2 46 -14Q46 -28 54 -34z', pale, 2.2);
        p.oval(72, -20, 2.6, 3.6, '#4a2c36'); p.way(shy ? [[56, -6], [64, -11, 72, -6]] : [[56, -9], [64, -1, 74, -8]], INK, 2.4);
        if (o.blink || o.mood === 'happy') p.way([[28, -40], [35, o.mood === 'happy' ? -50 : -34, 43, -40]], INK, 3.2);
        else { p.oval(36, -42, 9.5, 11.5, '#ffffff', 2); p.dot(39, -40, 5.6, '#4a2a18'); p.dot(39.5, -40, 3.2, '#120a10'); p.dot(37, -43.5, 2.1, '#ffffff'); p.way([[27, -50], [35, -57, 45, -50]], INK, 2.8); }
        // Bridle with red pompoms
        p.way([[22, -22], [36, -30, 52, -35]], '#c8452f', 4); p.way([[20, -58], [18, -40, 24, -20]], '#c8452f', 4); p.dot(22, -20, 5, '#ffcf4a', 1.6); p.dot(20, -60, 5, '#2f9ad0', 1.6);
        ctx.restore();
        ctx.restore();
    }
    // The large double basket on the back of the donkey, drawn over the rider. full: 0 to 1
    function saddle(ctx, full, front) {
        const p = pen(ctx);
        if (!front) { p.both('M-46 -104Q-4 -114 36 -104L40 -84Q-4 -78 -50 -84z', '#c8452f'); p.line('M-46 -92Q-4 -86 38 -92', '#ffcf4a', 4); return; }
        const next = dice(3);
        for (let i = 0; i < Math.round(full * 34); i++) { const a = next.between(-1, 1); p.at(-6 + a * 40, -88 - (1 - a * a) * 16 * next(), next() * 3, 0.78, function () { olive(ctx, ['black', 'turning', 'black', 'green'][i % 4], 9); }); }
        const d = 'M-56 -88Q-60 -48 -42 -32Q-6 -22 32 -32Q48 -48 46 -88Q-6 -76 -56 -88z';
        p.both(d, '#d8a657');
        p.inside(d, function () { for (let i = 0; i < 7; i++) p.way([[-62, -82 + i * 8], [-6, -70 + i * 8, 52, -82 + i * 8]], i % 2 ? '#b57f38' : '#e9c683', 2.6); p.way([[-62, -62], [-6, -50, 52, -62]], '#2f7f8a', 7); for (let i = -7; i < 7; i++) p.way([[i * 9 - 8, -60], [i * 9 - 3.5, -50], [i * 9 + 1, -60]], '#ffe08a', 2.2); });
    }
    function hen(ctx, step, color, peck) {
        const p = pen(ctx), coat = color || '#c9683a', swing = Math.sin(step) * 6;
        [-4, 5].forEach(function (x, i) { p.way([[x, -10], [x + (i ? swing : -swing) * 0.6, -1], [x + (i ? swing : -swing) * 0.6 + 5, 0]], '#e8a02c', 2.6); });
        p.at(0, peck ? 2 : 0, peck ? 0.5 : 0, 1, function () {
            p.both('M-20 -30Q-32 -40 -28 -46Q-16 -44 -12 -32Q0 -26 6 -40Q8 -52 16 -52Q24 -50 22 -38Q22 -14 2 -8Q-18 -8 -20 -30z', coat, 2);
            p.line('M-10 -22Q-2 -14 8 -24', mix(coat, '#3a1a10', 0.4), 2.6);
            p.both('M11 -51q0 -7 4 -5q3 -5 5 0q5 -1 3 6z', '#e5392f', 1.5); p.both('M22 -45l9 3l-9 3z', '#ffc23a', 1.5); p.dot(23, -37, 2.6, '#e5392f', 1.1); p.dot(17, -44, 2.4, '#150b12');
        });
    }
    // A starling, dark with small light spots. flap: 0 to 1, or none when it sits
    function starling(ctx, flap, eat) {
        const p = pen(ctx);
        p.at(0, 0, eat ? 0.5 : 0, 1, function () {
            p.both('M-14 2L-30 10L-26 -2Q-14 -14 2 -14Q8 -24 16 -20Q24 -14 18 -6Q12 10 -4 10Q-10 8 -14 2z', '#2f3a56', 2);
            [[-8, -4], [0, -8], [0, 1], [7, -4], [-14, 3], [8, 4]].forEach(function (at) { p.dot(at[0], at[1], 1.4, '#e8e2c8'); });
            p.both('M20 -16l11 3l-11 3z', '#ffc23a', 1.4); p.dot(14, -15, 2.6, '#ffffff'); p.dot(15, -15, 1.5, '#150b12');
            if (flap === undefined) p.line('M-12 -2Q-2 6 6 -4', '#586a92', 2.6);
            else { const y = Math.cos(flap * TAU) * 24; p.way([[-8, -8], [-20, -16 - y, -4, -12 - y * 1.3], [8, -10, 5, -7]], INK, 2, true, '#4a5a82'); }
        });
    }
    function nest(ctx, time, fright) {
        const p = pen(ctx);
        [[-14, 0], [2, -4], [16, 1]].forEach(function (at, i) { const y = at[1] - 14 - Math.abs(Math.sin(time * 5 + i * 2)) * (fright ? 8 : 3); p.dot(at[0], y, 9, ['#ffd98a', '#ffcf6a', '#ffe0a0'][i], 1.8); p.dot(at[0] - 3, y - 2, 1.6, '#150b12'); p.dot(at[0] + 3, y - 2, 1.6, '#150b12'); p.both('M' + (at[0] - 4) + ' ' + Math.round(y + 2) + 'h8l-4 ' + (fright ? 6 : 4) + 'z', '#ff8a3c', 1.2); });
        p.both('M-32 -8Q0 4 32 -8Q30 20 0 22Q-30 20 -32 -8z', '#9a6a3c');
        p.line('M-28 0Q-4 12 26 -2M-26 8Q4 18 22 8M-20 -4L-2 18M4 -2L16 16M-34 -4L-22 6M34 -6L20 8', '#d0a066', 2.4);
    }
    function mother(ctx, flap) {
        const p = pen(ctx), y = flap === undefined ? 0 : Math.cos(flap * TAU) * 20;
        p.both('M-14 2L-28 4L-24 -6Q-12 -14 2 -13Q8 -23 16 -19Q23 -13 18 -6Q12 9 -4 9Q-10 8 -14 2z', '#c98f5a', 2); p.fill('M-4 7Q8 6 14 -4Q4 -2 -4 7z', '#f7e6cc'); p.both('M19 -16l9 3l-9 3z', '#7a4a2c', 1.4); p.dot(14, -14, 2.4, '#150b12');
        if (flap === undefined) p.line('M-12 -2Q-2 5 6 -4', '#7a4a2c', 2.6); else p.way([[-8, -7], [-18, -14 - y, -4, -10 - y * 1.3], [8, -9, 5, -6]], INK, 2, true, '#a86f40');
    }
    // It takes the colour of the leaves, then all the others
    function chameleon(ctx, color, time, tongue) {
        const p = pen(ctx);
        p.limb([[-26, 2], [-48, 8, -44, 24], [-36, 34, -30, 24], [-30, 17, -36, 19]], color, 6);
        [[-14, 12], [12, 12]].forEach(function (at) { p.limb([[at[0], 2], [at[0] + 3, 14]], mix(color, '#1d1233', 0.15), 6); });
        if (tongue) { p.way([[36, -4], [36 + tongue, -10]], '#ff5a7a', 5); p.dot(36 + tongue, -10, 6, '#ff5a7a', 1.6); }
        p.both('M-30 4Q-22 -24 6 -22Q18 -34 32 -24Q46 -10 34 2Q24 8 14 8Q-10 14 -30 4z', color, 2.2);
        for (let i = 0; i < 4; i++) p.oval(-16 + i * 9, -8, 2.6, 6, mix(color, '#ffffff', 0.4), 0, 0.2);
        p.dot(26, -14, 8, mix(color, '#ffffff', 0.25), 1.8); p.dot(26 + Math.cos(time * 1.7) * 3.5, -14 + Math.sin(time * 2.3) * 3.5, 3, '#150b12');
        p.line('M22 0Q30 4 38 -4', INK, 2);
    }
    function goat(ctx, step, eat) {
        const p = pen(ctx), coat = '#f3e6d2', patch = '#8a5232', swing = Math.sin(step);
        [[-26, 1], [-16, -1], [16, 1], [26, -1]].forEach(function (leg, i) { const x = leg[0] + swing * leg[1] * 8; p.limb([[leg[0], -34], [x, -6]], i % 2 ? coat : mix(coat, '#8a5232', 0.25), 8); p.limb([[x, -4], [x + 2, -3]], '#3a2220', 7); });
        p.limb([[-34, -58], [-44, -66]], coat, 6);
        p.both('M-36 -60Q-40 -36 -24 -30Q6 -24 28 -32Q40 -44 32 -62Q0 -70 -36 -60z', coat); p.fill('M-34 -58Q-20 -62 -8 -58Q-10 -38 -26 -34Q-38 -42 -34 -58z', patch);
        p.at(32, -60, eat ? 1.1 : 0, 1, function () {
            p.both('M-10 10Q-6 -18 8 -26L22 -20Q16 2 4 14z', coat); p.limb([[4, -30], [-4, -50, -18, -50]], '#6b5140', 5); p.limb([[10, -31], [6, -52, -6, -58]], '#8a6a52', 5);
            p.both('M2 -32Q12 -40 24 -32Q38 -22 38 -12Q32 -4 22 -8Q4 -12 2 -32z', coat); p.fill('M20 -32Q34 -26 36 -14Q28 -14 22 -20z', patch);
            p.both('M2 -28L-14 -24Q-8 -14 4 -20z', coat, 1.8); p.dot(18, -24, 4, '#ffd36a', 1.6); p.oval(18, -24, 2.8, 1.2, '#150b12'); p.way([[28, -6], [28, 4, 24, 8]], '#fffaf0', 6); p.line('M28 -11Q32 -9 35 -12', INK, 2);
        });
    }

    /* ---------- The oil jars. Foot at 0,0, about 190 high ---------- */
    const JAR = 'M-26 0Q-46 -34 -58 -78Q-66 -124 -36 -150Q-28 -158 -28 -172H28Q28 -158 36 -150Q66 -124 58 -78Q46 -34 26 0Q0 7 -26 0z';
    // body, rim, then the bands: [y, kind, colour, second colour, size]
    const JARS = {
        jbala: ['#e6d3b0', '#b5552f', [-134, 'dots', '#b5552f', '', 5], [-112, 'zigzag', '#7a3a22', '', 9], [-84, 'diamonds', '#b5552f', '#7a3a22', 13], [-52, 'zigzag', '#7a3a22', '', 9], [-30, 'stripe', '#b5552f', '', 4]],
        meknes: ['#f3ead2', '#2f8a5a', [-136, 'stripe', '#2f8a5a', '', 6], [-112, 'arches', '#2f8a5a', '#e0a02d', 12], [-80, 'stars', '#e0a02d', '#2f8a5a', 12], [-50, 'arches', '#2f8a5a', '#e0a02d', 12], [-28, 'stripe', '#2f8a5a', '', 5]],
        fes: ['#f8f6ee', '#1f4f9a', [-138, 'stripe', '#1f4f9a', '', 5], [-116, 'diamonds', '#1f4f9a', '#5f93d8', 12], [-84, 'stars', '#1f4f9a', '#5f93d8', 14], [-52, 'waves', '#1f4f9a', '', 8], [-32, 'stripe', '#5f93d8', '', 5]],
        rif: ['#c9663c', '#fbe9cf', [-136, 'zigzag', '#fbe9cf', '', 7], [-116, 'stripe', '#2b1a20', '', 4], [-90, 'diamonds', '#fbe9cf', '#2b1a20', 15], [-60, 'stripe', '#2b1a20', '', 4], [-42, 'zigzag', '#fbe9cf', '', 7]],
        oriental: ['#e8b878', '#7a4a9a', [-136, 'dots', '#7a4a9a', '', 6], [-108, 'waves', '#c8452f', '', 9], [-80, 'arches', '#7a4a9a', '#c8452f', 13], [-50, 'dots', '#7a4a9a', '', 6], [-30, 'stripe', '#c8452f', '', 5]],
        atlas: ['#d3713f', '#ffcf4a', [-136, 'stripe', '#ffcf4a', '', 4], [-114, 'diamonds', '#2b1a20', '#ffcf4a', 12], [-84, 'cross', '#ffcf4a', '#2b1a20', 11], [-54, 'diamonds', '#2b1a20', '#ffcf4a', 12], [-30, 'zigzag', '#ffcf4a', '', 6]],
        blue: ['#7fbbe8', '#ffffff', [-136, 'dots', '#ffffff', '', 6], [-110, 'waves', '#23508a', '', 9], [-80, 'stars', '#ffffff', '#23508a', 14], [-48, 'waves', '#23508a', '', 9], [-28, 'dots', '#ffffff', '', 5]],
        green: ['#2f8f5f', '#1f5f42', [-138, 'stripe', '#8fd8a4', '', 5], [-108, 'zigzag', '#8fd8a4', '', 11], [-78, 'dots', '#e8f5c8', '', 8], [-48, 'zigzag', '#8fd8a4', '', 11], [-26, 'stripe', '#8fd8a4', '', 4]],
        souss: ['#f0d8a8', '#2f62a8', [-136, 'zigzag', '#c8452f', '', 7], [-112, 'cross', '#2f62a8', '#c8452f', 10], [-84, 'diamonds', '#c8452f', '#2f62a8', 14], [-54, 'cross', '#2f62a8', '#c8452f', 10], [-30, 'zigzag', '#c8452f', '', 7]],
        plain: ['#d8a55a', '#5f7030', [-138, 'stripe', '#5f7030', '', 5], [-114, 'waves', '#5f7030', '', 9], [-82, 'arches', '#8a3f24', '#5f7030', 13], [-50, 'dots', '#5f7030', '', 6], [-28, 'stripe', '#8a3f24', '', 5]],
        feast: ['#fbf3df', '#8d4ba8', [-138, 'dots', '#e8893a', '', 5], [-112, 'zigzag', '#8d4ba8', '', 9], [-82, 'stars', '#e8893a', '#8d4ba8', 15], [-50, 'zigzag', '#8d4ba8', '', 9], [-28, 'dots', '#e8893a', '', 5]],
        ocean: ['#eef6f4', '#1f7f9a', [-138, 'waves', '#1f7f9a', '', 8], [-112, 'dots', '#e8893a', '', 5], [-82, 'diamonds', '#1f7f9a', '#e8893a', 14], [-50, 'waves', '#1f7f9a', '', 10], [-28, 'stripe', '#e8893a', '', 5]],
        red: ['#b8432f', '#ffd98a', [-138, 'stripe', '#ffd98a', '', 5], [-110, 'arches', '#ffd98a', '#6b1f1a', 13], [-78, 'stars', '#ffd98a', '#6b1f1a', 15], [-46, 'diamonds', '#ffd98a', '#6b1f1a', 11], [-26, 'stripe', '#ffd98a', '', 4]]
    };
    const BANDS = {
        stripe: function (p, y, color, second, s) { p.way([[-70, y - 3], [0, y + 7, 70, y - 3]], color, s); },
        dots: function (p, y, color, second, s) { for (let x = -60; x <= 60; x += s * 2.7) p.dot(x, y + 4 - x * x / 700, s * 0.8, color); },
        zigzag: function (p, y, color, second, s) { const list = []; for (let x = -70, i = 0; x <= 70; x += s, i++) list.push([x, y + 4 - x * x / 700 + (i % 2 ? -s * 0.6 : s * 0.6)]); p.way(list, color, 3.6); },
        waves: function (p, y, color, second, s) { const list = []; for (let x = -70; x <= 70; x += 3) list.push([x, y + 4 - x * x / 700 + Math.sin(x / s * 1.6) * s * 0.55]); p.way(list, color, 3.6); },
        diamonds: function (p, y, color, second, s) { for (let x = -s * 5; x <= s * 5; x += s * 2) { const at = y + 4 - x * x / 700; p.way([[x - s, at], [x, at - s], [x + s, at], [x, at + s]], color, 3, true); p.dot(x, at, s * 0.3, second); } },
        arches: function (p, y, color, second, s) { for (let x = -s * 5; x <= s * 5; x += s * 2) { const at = y + 9 - x * x / 700; p.way([[x - s, at], [x - s, at - s * 1.3, x, at - s * 1.4], [x + s, at - s * 1.3, x + s, at]], color, 3); p.dot(x, at - s * 0.45, s * 0.26, second); } },
        stars: function (p, y, color, second, s) { for (let x = -s * 4.6; x <= s * 4.7; x += s * 2.3) { base.star(p.ctx, x, y + 4 - x * x / 700, s * 0.95, color); p.dot(x, y + 4 - x * x / 700, s * 0.34, second); } },
        // Small woven signs, four points around a square
        cross: function (p, y, color, second, s) { for (let x = -s * 4.8; x <= s * 4.9; x += s * 2.4) { const at = y + 4 - x * x / 700; [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]].forEach(function (d) { p.dot(x + d[0] * s, at + d[1] * s, s * 0.27, color); }); p.way([[x - s * 0.42, at], [x, at - s * 0.42], [x + s * 0.42, at], [x, at + s * 0.42]], null, 0, true, second); } }
    };
    // level: show the oil inside, 0 to 1, as if the front was glass
    function jar(ctx, name, o) {
        const p = pen(ctx), style = JARS[name], options = o || {}, c = ctx;
        [-1, 1].forEach(function (side) { p.limb([[side * 34, -146], [side * 74, -156, side * 60, -98]], style[0], 9); });
        p.fill(JAR, options.empty ? '#cdbfae' : style[0]);
        p.inside(JAR, function () {
            if (!options.empty) style.slice(2).forEach(function (band) { BANDS[band[1]](p, band[0], band[2], band[3], band[4]); });
            if (options.level !== undefined) {
                // The window where the oil is seen
                const d = 'M-19 -20Q-34 -52 -40 -82Q-42 -116 -22 -134H22Q42 -116 40 -82Q34 -52 19 -20Q0 -14 -19 -20z', top = -20 - 112 * options.level;
                p.both(d, '#3a2420', 2.4);
                p.inside(d, function () {
                    if (options.level > 0) { const blend = c.createLinearGradient(0, top, 0, -14); blend.addColorStop(0, '#ffe36a'); blend.addColorStop(1, '#b8a01c'); c.fillStyle = blend; c.beginPath(); c.moveTo(-50, 0); for (let x = -50; x <= 50; x += 5) c.lineTo(x, top + Math.sin(x / 9 + (options.time || 0) * 7) * (options.pour ? 3 : 1)); c.lineTo(50, 0); c.fill(); }
                    if (options.mark !== undefined) { const y = -20 - 112 * options.mark; p.way([[-46, y], [46, y]], '#ffffff', 3); c.setLineDash([7, 6]); p.way([[-46, y], [46, y]], '#e5392f', 3); c.setLineDash([]); }
                });
                p.line(d, INK, 2.4);
            }
            c.fillStyle = 'rgba(30,10,50,.16)'; c.fill(path('M18 10Q46 -40 44 -96Q44 -130 24 -172H80V10z'));
            c.fillStyle = 'rgba(255,255,255,.3)'; c.fill(path('M-46 -118Q-54 -84 -40 -52Q-46 -86 -38 -122z'));
        });
        p.line(JAR, INK, 2.8);
        p.oval(0, -172, 29, 7.5, style[1], 2.6); p.oval(0, -172, 20, 4.4, '#3a2420');
    }

    window.OliveGameArt = {
        places: PLACES, pen: pen, picture: picture, mix: mix, dice: dice, clamp: clamp, INK: INK, sky: sky, land: land, scenery: scenery, soil: soil, olives: olives, olive: olive, leaf: leaf, LEAVES: LEAVES,
        bunch: bunch, trunk: trunk, face: face, cane: cane, net: net, basket: basket, teapot: teapot, glass: glass, brazier: brazier, tray: tray, FLAT: FLAT, bigHand: bigHand, finger: finger, donkey: donkey, saddle: saddle, hen: hen, starling: starling, nest: nest, mother: mother,
        chameleon: chameleon, goat: goat, jar: jar, smallTree: smallTree, palm: palm
    };
}());
