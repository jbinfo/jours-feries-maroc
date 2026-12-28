/* Designs of the custom calendar for schools, institutes, language classes, Quran schools and driving schools.
   Objects stand on y = 0, about 30 mm high at most. The drawing tools and trade() are in js/calendar-designs.js */
(function () {
    'use strict';

    const kit = window.CalendarDesigns.tools, trade = window.CalendarDesigns.trade, parts = window.CalendarDesigns.parts, mix = kit.mix;
    const wall = parts.wall, floor = parts.floor, plant = parts.plant, car = parts.car;
    const steel = '#c9d1d6', dark = '#3a3f45', wood = '#9a6236', white = '#ffffff';

    // Letters and formulas drawn with the font of the calendar
    function letters(g, value, x, y, size, color, weight) {
        const ctx = g.ctx;
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(size / 100, size / 100);
        ctx.font = (weight || 800) + ' 100px "Cairo",Arial,sans-serif';
        ctx.textAlign = 'center';
        ctx.direction = /[\u0600-\u06ff]/.test(value) ? 'rtl' : 'ltr';
        ctx.fillStyle = color;
        ctx.fillText(value, 0, 0);
        ctx.restore();
    }

    /* ---------- Objects used several times ---------- */
    function tree(leaf) {
        return function (g) {
            g.p('M-1.3 0l0.5 -11h1.6l0.5 11z', '#8a5a34');
            [[0, -21, 7], [-5, -15.4, 5.4], [5, -15.4, 5.4], [0, -14, 6]].forEach(function (p, i) { g.c(p[0], p[1], p[2], i % 2 ? leaf : mix(leaf, '#000000', 0.07)); });
            g.c(-2.4, -23.4, 2.6, 'rgba(255,255,255,.18)'); g.c(-6, -16.6, 1.8, 'rgba(255,255,255,.16)');
        };
    }
    function backpack(color, pocket) {
        return function (g) {
            g.l('M-3 -21c0 -3 6 -3 6 0', mix(color, '#000000', 0.35), 1.2); g.r(-10.4, -9, 2.4, 8, mix(color, '#000000', 0.18), 1); g.r(8, -9, 2.4, 8, mix(color, '#000000', 0.18), 1);
            g.p('M-8.6 0v-13c0 -6 3 -8.6 8.6 -8.6s8.6 2.6 8.6 8.6v13z', color); g.r(-6.4, -9, 12.8, 8, mix(color, '#000000', 0.16), 1.4); g.r(-6.4, -6.8, 12.8, 0.7, pocket); g.r(-1, -7.6, 2, 2.2, pocket, 0.4); g.r(-4.4, -15.6, 8.8, 0.7, 'rgba(255,255,255,.5)'); g.p('M-6.6 -13c0 -4 1.6 -6 4 -6.8l0.4 1c-2 0.8 -3.2 2.6 -3.2 5.8z', 'rgba(255,255,255,.25)');
        };
    }
    function globe(sea) {
        return function (g) {
            g.r(-5.6, -1.3, 11.2, 1.3, '#a8763f', 0.6); g.l('M0 -1.4v-3', '#a8763f', 1.4); g.c(0, -13.4, 8, sea);
            g.clip('M-8 -13.4a8 8 0 1 0 16 0a8 8 0 1 0 -16 0', function () { g.p('M-6 -20c3 -2 6 0 5 3s-4 2 -4 5s-4 1 -5 -2s1 -4.6 4 -6z', '#6fb84f'); g.p('M1 -16c3 -2 7 0 7 3s-3 7 -5 6s0 -4 -2 -5s-2 -3 0 -4z', '#6fb84f'); g.e(4, -21, 4, 1.2, '#eef6f8'); g.e(-3, -16, 2, 5, 'rgba(255,255,255,.18)', 0.5); });
            g.l('M-6 -21.4a9.8 9.8 0 0 1 12 15.6', '#d9a13b', 0.9);
        };
    }
    function pencils(cup) {
        return function (g) {
            [[-3, -0.14, '#f0b323'], [0, 0.02, '#d9402f'], [3, 0.14, '#2a9d8f']].forEach(function (p) { g.at(p[0], -8, 1, function () { g.r(-1.1, -12, 2.2, 13, p[2]); g.r(0.2, -12, 0.9, 13, 'rgba(0,0,0,.12)'); g.p('M-1.1 -12l1.1 -3.4l1.1 3.4z', '#f6e0b8'); g.p('M-0.4 -14.2l0.4 -1.2l0.4 1.2z', dark); }, false, p[1]); });
            g.r(-5, -11, 10, 11, cup, 0.8); g.r(-5, -9, 10, 1, 'rgba(255,255,255,.35)'); g.star(0, -4.8, 2.3, '#ffd98a');
        };
    }
    function books(list, top) {
        return function (g) {
            let y = 0;
            list.forEach(function (b, i) { const x = [0, 0.9, -0.7, 0.5][i % 4]; y -= 4.4; g.r(x - b[1] / 2, y, b[1], 4.2, b[0], 0.7); g.r(x - b[1] / 2 + 1.4, y + 0.9, b[1] - 1.4, 2.4, '#fdf8ec'); g.r(x - b[1] / 2 + 3, y, 1.2, 4.2, 'rgba(255,255,255,.35)'); });
            if (top) g.at(0.6, y, 0.72, top);
        };
    }
    function apple(g) { g.p('M0 -11.6c-6 -3.4 -8.6 1.4 -7.6 6c0.8 3.8 3.4 6 5.4 5.6c1.2 -0.2 3.2 -0.2 4.4 0c2 0.4 4.6 -1.8 5.4 -5.6c1 -4.6 -1.6 -9.4 -7.6 -6z', '#d1263f'); g.l('M0 -11.4q0 -2.6 1.4 -4', '#7a4a28', 0.9); g.e(3, -14.6, 2.6, 1.2, '#4f9a47', -0.4); g.e(-4, -8, 1.1, 1.8, 'rgba(255,255,255,.4)', 0.3); }
    function laptop(screen, draw) {
        return function (g) { g.r(-9, -14.6, 18, 12.4, dark, 1); g.r(-8, -13.6, 16, 10.4, screen, 0.4); draw(g); g.p('M-11.6 0l1.6 -2.2h20l1.6 2.2z', '#aeb7bd'); g.r(-11.6, -0.5, 23.2, 0.7, '#8d989f', 0.3); };
    }
    function trophy(g) {
        g.r(-4.4, -3, 8.8, 3, '#5b3a24', 0.5); g.r(-2.6, -1.9, 5.2, 0.9, '#f2cf70', 0.2); g.r(-0.9, -8, 1.8, 5.2, '#d9a13b'); g.l('M-4.6 -18c-4.4 -0.4 -4 5.4 1 5.8M4.6 -18c4.4 -0.4 4 5.4 -1 5.8', '#d9a13b', 1.1);
        g.p('M-5.4 -20h10.8c0 7 -1.4 12 -5.4 12.4c-4 -0.4 -5.4 -5.4 -5.4 -12.4z', '#f0b93a'); g.p('M1.8 -20h3.6c0 7 -1.4 12 -5.4 12.4c2 -2 2 -7 1.8 -12.4z', 'rgba(140,80,0,.18)'); g.r(-6, -20.8, 12, 1.5, '#ffdc80', 0.6); g.star(0, -15, 2.2, '#fff3cf');
    }
    function hoop(g) {
        g.r(-1, -24, 2, 24, '#8d989f'); g.r(-4, -1.2, 8, 1.2, '#6b757c', 0.5); g.r(-7.4, -29, 14.8, 10, white, 0.6); g.l('M-7.4 -29h14.8v10h-14.8z', '#c23b22', 0.6); g.l('M-2.8 -25.4h5.6v4.4h-5.6z', '#c23b22', 0.5);
        g.l('M-3.6 -20h7.2', '#e4622e', 1); g.l('M-3.4 -19.6l1.2 5h4.4l1.2 -5M-1.4 -19.6l2 5M1.4 -19.6l-2 5M-2.8 -17.2h5.6', 'rgba(120,130,138,.8)', 0.3); g.c(6.4, -3, 3, '#e8792b'); g.l('M3.4 -3h6M6.4 -6v6M4.4 -5.2q2 2.2 0 4.4M8.4 -5.2q-2 2.2 0 4.4', '#8a3f10', 0.35);
    }
    function clouds(g, W, h, s, list) {
        list.forEach(function (p) { const x = W * p[0], y = h * p[1], k = p[2] * s; g.e(x, y, 9 * k, 2.6 * k, 'rgba(255,255,255,.85)'); g.c(x - 3 * k, y - 1.6 * k, 3 * k, 'rgba(255,255,255,.85)'); g.c(x + 2 * k, y - 2.6 * k, 3.8 * k, 'rgba(255,255,255,.85)'); });
    }

    /* ---------- Public school: ochre walls, green tiles, arched door ---------- */
    trade({
        id: 'publicschool', group: 'school', color: '#17695a', second: '#ab4e16', paper: '#fcf8ef', ink: '#23392f', head: '#0f4a3f', soft: '#8a4513',
        back: function (g, W, h, c, s) {
            wall(g, W, h, '#cfe9f7', '#fdf3dc'); clouds(g, W, h, s, [[0.1, 0.56, 0.9], [0.87, 0.5, 1], [0.7, 0.62, 0.6]]);
            // Wall of the playground, with its row of arches
            const top = h * 0.92 - 11 * s, step = 11 * s;
            g.r(0, top, W, 11 * s, '#f0d3a2'); g.r(0, top - 1.4 * s, W, 1.8 * s, c.main);
            for (let x = step * 0.1; x < W; x += step) g.p('M' + (x + step * 0.22) + ' ' + h * 0.92 + 'v' + -5.4 * s + 'a' + step * 0.28 + ' ' + step * 0.28 + ' 0 0 1 ' + step * 0.56 + ' 0v' + 5.4 * s + 'z', 'rgba(171,78,22,.17)');
            floor(g, W, h, 0.92, '#dcb581', '#f6dfb8');
        },
        middle: [function (g) {
            const green = '#2c8a6b', blue = '#2f7fa8';
            g.r(-31, -19, 62, 19, '#f6e0b7'); g.r(-31, -2, 62, 2, '#c97b45'); g.r(-32, -21, 64, 2.4, green, 0.5); for (let x = -31; x < 31; x += 2) g.c(x + 1, -18.6, 1, mix(green, '#000000', 0.12));
            [-26.6, -19.4, 13.2, 20.4].forEach(function (x) { [-16, -8.4].forEach(function (y) { g.r(x, y, 6, 5.4, white, 0.3); g.r(x + 0.7, y + 0.7, 4.6, 4, '#bfe0ee'); g.r(x + 2.8, y + 0.7, 0.4, 4, white); g.r(x - 1.2, y, 1.5, 5.4, blue, 0.2); g.r(x + 5.7, y, 1.5, 5.4, blue, 0.2); }); });
            g.r(-10, -27, 20, 27, '#fdefd2'); g.r(-11, -29, 22, 2.4, green, 0.5); for (let x = -10; x < 10; x += 2) g.c(x + 1, -26.6, 1, mix(green, '#000000', 0.12));
            g.c(0, -21.6, 3.2, '#ab4e16'); g.c(0, -21.6, 2.5, white); g.l('M0 -21.6v-1.6M0 -21.6l1.2 0.7', dark, 0.45);
            g.p('M-6 0v-10a6 6 0 0 1 12 0v10z', '#e2b678'); g.p('M-4.6 0v-9.8a4.6 4.6 0 0 1 9.2 0v9.8z', blue); g.r(-0.2, -14.2, 0.4, 14.2, 'rgba(255,255,255,.6)'); [-3.4, 1].forEach(function (x) { g.r(x, -5, 2.4, 3.6, 'rgba(255,255,255,.18)', 0.2); g.r(x, -9.6, 2.4, 3.6, 'rgba(255,255,255,.18)', 0.2); }); g.c(-0.9, -5.6, 0.35, '#ffd98a'); g.c(0.9, -5.6, 0.35, '#ffd98a'); g.r(-7, -0.9, 14, 0.9, '#c9a06a');
        }, 66],
        sides: [[tree('#5fa04a'), 20], [backpack('#e4622e', '#ffd98a'), 22], [function (g) {
            // Bench and table in one piece
            g.l('M-9 0l1.6 -10M5 0l-1.6 -10M9.4 0v-5.4', '#4f7d8c', 1); g.l('M-9 -0.5h18.4', '#4f7d8c', 0.9); g.p('M-11 -11.6l15.6 -1v1.9l-15.6 1z', '#c98a4d'); g.r(6, -6.4, 6.8, 1.3, '#c98a4d', 0.4); g.at(-4, -12, 1, function () { g.p('M-4.4 0q2.2 -1.4 4.4 0q2.2 -1.4 4.4 0v-0.8q-2.2 -1.4 -4.4 0q-2.2 -1.4 -4.4 0z', white, '#a9b6bd', 0.2); });
        }, 26], [books([['#1c5a9c', 18], ['#d9402f', 16], ['#f0b323', 17]], apple), 20], [globe('#4fb0d9'), 19]]
    });

    /* ---------- Private school: a yellow bus in front of a modern building ---------- */
    trade({
        id: 'privateschool', group: 'school', color: '#1d4f91', second: '#c2410c', paper: '#f8fafd', ink: '#1d2f49', head: '#12386b', soft: '#c2410c',
        back: function (g, W, h, c, s) {
            wall(g, W, h, '#c4e2f7', '#f3f9fd'); clouds(g, W, h, s, [[0.08, 0.5, 0.9], [0.62, 0.46, 0.7], [0.94, 0.55, 1]]);
            const base = h * 0.88, colors = ['#f0a323', '#3f9a5b', '#d9552f', '#2f8fc4'];
            g.r(0, base - 21 * s, W, 21 * s, '#eef2f6'); g.r(0, base - 22.4 * s, W, 1.6 * s, c.main);
            for (let x = 2 * s, i = 0; x < W; x += 9 * s, i++) [0, 1].forEach(function (row) {
                const y = base - 19 * s + row * 9.4 * s;
                g.r(x, y, 7 * s, 7.6 * s, '#a9d3ea', 0.4); g.p('M' + x + ' ' + (y + 7.6 * s) + 'l' + 5 * s + ' ' + -7.6 * s + 'h' + 2 * s + 'l' + -5 * s + ' ' + 7.6 * s + 'z', 'rgba(255,255,255,.4)'); g.r(x + 3.4 * s, y, 0.3 * s, 7.6 * s, white);
                if ((i + row * 2) % 5 === 1) g.r(x, y, 7 * s, 7.6 * s, colors[(i + row) % 4], 0.4);
            });
            g.r(0, base, W, h, '#8bbf5a'); g.r(0, h * 0.905, W, h, '#6a737b'); g.r(0, h * 0.905, W, 0.7, '#e8ecef'); for (let x = 2; x < W; x += 12) g.r(x, h * 0.965, 6.4, 0.7, '#ffe08a');
        },
        base: 0.935,
        middle: [function (g) {
            const yellow = '#f8b718';
            g.p('M-29 -4v-7.6c0 -1.6 1 -2.4 2.4 -2.4l5.6 -0.6v-9.4c0 -2 1.2 -3.2 3.2 -3.2h43c2.4 0 3.8 1.4 3.8 3.8v19.4z', yellow); g.r(-20, -28.4, 47, 1.6, mix(yellow, '#ffffff', 0.35), 0.8); g.p('M-19 -24h6v9.6h-6z', '#cfe7f3'); g.p('M-19 -17l4 -7h2l-4 7z', 'rgba(255,255,255,.6)');
            for (let i = 0; i < 5; i++) { g.r(-10.4 + i * 7.6, -24, 6.4, 6.6, dark, 0.6); g.r(-9.8 + i * 7.6, -23.4, 5.2, 5.4, '#cfe7f3', 0.4); }
            g.r(-29, -12.4, 58, 1, dark); g.r(-20.6, -8.8, 49.6, 0.8, dark); g.r(-29.8, -4.8, 59.4, 1.6, dark, 0.6); g.r(-29, -10, 2.6, 2, '#fff6d2', 0.6); g.r(27.6, -15.6, 1.6, 2.4, '#d9402f', 0.3); g.c(-17.4, -27.8, 0.9, '#d9402f'); g.c(24.6, -27.8, 0.9, '#d9402f');
            [-17.6, 17.4].forEach(function (x) { g.c(x, -4, 5.2, mix(yellow, '#000000', 0.2)); g.c(x, -4, 4.4, '#25282c'); g.c(x, -4, 2.4, '#cfd6da'); g.c(x, -4, 0.9, '#6b757c'); });
            g.r(-3.4, -16.4, 11, 3, white, 0.4); letters(g, 'ABC', 2.1, -14.1, 2.5, '#1d4f91');
        }, 62],
        sides: [[tree('#4f9a47'), 20], [hoop, 18], [backpack('#2f6fc0', '#ffc93c'), 22], [trophy, 16], [laptop('#e6f2fb', function (g) { g.r(-6.4, -12, 5, 7, '#f0a323', 0.4); g.r(-0.4, -12, 7, 0.9, '#1d4f91'); g.r(-0.4, -10, 5.4, 0.8, '#a9bdd2'); g.r(-0.4, -8.4, 6.4, 0.8, '#a9bdd2'); g.r(-0.4, -6.4, 3.4, 1.6, '#3f9a5b', 0.4); }), 24]]
    });

    /* ---------- Primary school: Arabic, French and Amazigh letters ---------- */
    function yaz(g, x, y, k, color) { g.at(x, y, k, function () { g.l('M0 -3v6M-2.2 -3q0.2 2.4 2.2 2.4t2.2 -2.4M-2.2 3q0.2 -2.4 2.2 -2.4t2.2 2.4', color, 0.95); }); }
    trade({
        id: 'primary', group: 'school', color: '#1f7a8c', second: '#c8501a', paper: '#fffdf7', ink: '#1f3a44', low: true, edge: 'pencils',
        back: function (g, W, h, c, s) { for (let i = 0; i < 24; i++) { const x = (i * 41 % 100) / 100 * W, y = h * (0.12 + (i * 29 % 56) / 100), k = (0.6 + i % 3 * 0.25) * s, color = ['#f9d79a', '#bfe0e6', '#f6c3b4', '#cfe6bd'][i % 4]; if (i % 2) g.star(x, y, k * 1.3, color); else g.c(x, y, k, color); } g.r(0, h * 0.92, W, h, '#d9a566'); g.r(0, h * 0.92, W, 0.8, '#f3d3a4'); },
        middle: [function (g) {
            g.p('M-21 -2v-19.4q10.5 -4 21 0q10.5 -4 21 0v19.4q-10.5 -4 -21 0q-10.5 -4 -21 0z', '#1f7a8c'); g.p('M-19.6 -4v-18.6q9.8 -3.4 19.6 0v18.6q-9.8 -3.4 -19.6 0z', white); g.p('M19.6 -4v-18.6q-9.8 -3.4 -19.6 0v18.6q9.8 -3.4 19.6 0z', '#fffaf0'); g.r(-0.25, -22.4, 0.5, 18.4, 'rgba(0,0,0,.14)');
            [['A', -15, '#d9402f'], ['B', -9.6, '#2a9d58'], ['C', -4.4, '#1d78c1']].forEach(function (p) { letters(g, p[0], p[1], -14.6, 7, p[2]); }); [['أ', 15, '#d9402f'], ['ب', 9.6, '#2a9d58'], ['ت', 4, '#1d78c1']].forEach(function (p) { letters(g, p[0], p[1], -14.8, 7, p[2]); });
            [-1, 1].forEach(function (side) { [-11.4, -9.4, -7.4].forEach(function (y, i) { g.r(side < 0 ? -17 : 3, y, i === 2 ? 9 : 14, 0.5, '#bcd3da'); }); });
        }, 46],
        sides: [[function (g) {
            [[-5.6, 0, '#d9402f'], [5.6, 0, '#1d78c1'], [0, -10.8, '#f0a323']].forEach(function (b) { g.r(b[0] - 5.2, b[1] - 10.4, 10.4, 10.4, b[2], 1.3); g.r(b[0] - 4, b[1] - 9.2, 8, 8, 'rgba(255,255,255,.22)', 0.9); });
            letters(g, 'A', -5.6, -2.7, 7.4, white); letters(g, 'ب', 5.6, -3.7, 7, white); yaz(g, 0, -16, 0.95, white);
        }, 24], [pencils('#7a4fb5'), 14], [function (g) {
            // Counting frame
            g.r(-9.4, -18, 1.6, 18, wood, 0.4); g.r(7.8, -18, 1.6, 18, wood, 0.4); g.r(-10.4, -1.6, 20.8, 1.6, wood, 0.5); g.r(-9.4, -19, 18.8, 1.6, wood, 0.5);
            [['#d9402f', 5, 0], ['#f0a323', 3, 2], ['#2a9d58', 4, 1], ['#1d78c1', 2, 3]].forEach(function (row, i) { const y = -15 + i * 3.6; g.r(-8, y - 0.2, 16, 0.4, '#8d989f'); for (let n = 0; n < row[1]; n++) g.c(-6.4 + n * 2.4, y, 1.3, row[0]); for (let n = 0; n < row[2]; n++) g.c(6.4 - n * 2.4, y, 1.3, row[0]); });
        }, 23], [function (g) {
            g.p('M-11 -7c-1 -7 5 -11 12 -10.6c7 0.4 11 5 10 9.6c-0.6 3 -4 2.6 -6 2.6c-2.4 0 -2.4 1.8 -1.4 3.2c1 1.6 -0.6 3.2 -3.6 3.2c-6 0 -10.4 -3 -11 -8z', '#e8bb7e'); [['#d9402f', -7, -7.6], ['#f0a323', -4.6, -12.4], ['#2a9d58', 1, -14.2], ['#1d78c1', 6.4, -11.6], ['#7a4fb5', -3.4, -3]].forEach(function (p) { g.e(p[1], p[2], 2, 1.7, p[0]); });
        }, 25], [books([['#2a9d58', 17], ['#7a4fb5', 15], ['#d9402f', 16]], apple), 19]]
    });

    /* ---------- Middle and high school: the blackboard ---------- */
    trade({
        id: 'highschool', group: 'school', color: '#2c4654', second: '#a84a12', paper: '#fafaf7', ink: '#22323b', mainWall: true, soft: '#ffe39a',
        back: function (g, W, h, c, s) {
            wall(g, W, h, mix(c.main, '#000000', 0.12), mix(c.main, '#ffffff', 0.05)); const chalk = 'rgba(255,255,255,.42)', y = h * 0.55;
            for (let i = 0; i < 6; i++) g.e(W * (0.08 + i * 0.17), h * (0.4 + i % 3 * 0.14), 24 * s, 5 * s, 'rgba(255,255,255,.035)', -0.12);
            const drawings = [
                function () { letters(g, 'a² + b² = c²', 0, 0, 5.4, chalk, 600); },
                function () { g.l('M-7 3h12l-12 -9zM-7 1h2v2', chalk, 0.5); },
                function () { [0, 1.047, 2.094].forEach(function (turn) { g.ctx.beginPath(); g.ctx.ellipse(0, -2, 7, 2.6, turn, 0, 6.2832); g.ctx.lineWidth = 0.45; g.ctx.strokeStyle = chalk; g.ctx.stroke(); }); g.c(0, -2, 1.1, chalk); },
                function () { letters(g, 'E = mc²', 0, 0, 5.8, chalk, 600); },
                function () { g.l('M-10 -2h20M-9 5v-14', chalk, 0.4); g.l('M-9 -2q2.5 -9 5 0t5 0t5 0', chalk, 0.6); },
                function () { g.l('M0 -8l5.2 3v6l-5.2 3l-5.2 -3v-6zM0 -6l3.5 2v4M-3.5 0v-4', chalk, 0.5); },
                function () { letters(g, '3x + 5 = 20', 0, 0, 5, chalk, 600); }
            ], step = 27 * s, count = Math.floor(W / step);
            // Nothing behind the flask
            for (let i = 0; i < count; i++) if (Math.abs((i + 0.5) * W / count - W / 2) > 14 * s) g.at((i + 0.5) * W / count, y + (i % 2 ? -1 : 1.5) * s, s, drawings[i % drawings.length]);
            g.r(0, h * 0.9, W, h, '#8a5a34'); g.r(0, h * 0.9, W, 0.9, '#c98f5b'); g.r(0, h * 0.965, W, h, '#74482a');
        },
        base: 0.915,
        middle: [function (g) {
            // Round flask on its stand, between two test tubes
            g.r(-7.6, -1.4, 15.2, 1.4, '#5b3a24', 0.5); g.p('M-2 -26h4v8.6a9.4 9.4 0 1 1 -4 0z', 'rgba(236,248,252,.88)'); g.clip('M-2 -26h4v8.6a9.4 9.4 0 1 1 -4 0z', function () { g.r(-11, -11, 22, 12, '#f0a323'); g.e(0, -11, 9.6, 1.4, '#ffc45c'); [[-3, -5, 1.2], [2.6, -7, 0.9], [4, -3.6, 1.3], [-0.6, -8.6, 0.7]].forEach(function (b) { g.c(b[0], b[1], b[2], 'rgba(255,255,255,.55)'); }); }); g.r(-3, -27, 6, 1.7, white, 0.7); g.l('M-6.4 -12.4q0.6 -2.6 2.6 -3.8', white, 0.9); g.c(0.6, -29.4, 0.9, 'rgba(255,255,255,.5)');
            [[-14, '#e2658a', 8], [14, '#5bc0de', 10]].forEach(function (t) { g.r(t[0] - 4.4, -7.4, 8.8, 1.4, wood, 0.4); g.r(t[0] - 4.4, -1.4, 8.8, 1.4, wood, 0.4); g.r(t[0] - 4, -7, 0.9, 6.4, wood); g.r(t[0] + 3.1, -7, 0.9, 6.4, wood); g.r(t[0] - 1.7, -17, 3.4, 15.4, 'rgba(236,248,252,.9)', 1.7); g.r(t[0] - 1.3, -t[2] - 1.8, 2.6, t[2], t[1], 1.3); g.r(t[0] - 2.3, -17.6, 4.6, 1.2, white, 0.5); });
        }, 40],
        sides: [[books([['#d9402f', 18], ['#1c5a9c', 16], ['#f0b323', 17], ['#7a4fb5', 15]]), 20], [globe('#4fa9d6'), 19], [function (g) {
            // Microscope
            g.r(-8, -2.4, 16, 2.4, '#dfe5e8', 0.8); g.l('M4 -2.4c6 -4 5 -13 -1.4 -15', '#dfe5e8', 2.2); g.r(-6, -7.4, 10, 1.4, steel); g.at(-1.6, -14, 1, function () { g.r(-2, -9, 4, 12, white, 0.8); g.r(-1.4, 3, 2.8, 3, '#8d989f'); g.r(-1.6, -12, 3.2, 3.4, '#25282c', 0.6); g.r(-2, -5, 4, 1.2, '#f0a323'); }, false, -0.28); g.c(3.4, -9.4, 1.5, '#f0a323');
        }, 18], [function (g) {
            // Calculator
            g.r(-6, -18, 12, 18, '#2b3440', 1.3); g.r(-4.6, -16.4, 9.2, 4, '#cfe6c4', 0.4); letters(g, '20', 2.3, -13.2, 3.4, '#2b3440', 700); for (let i = 0; i < 12; i++) g.r(-4.6 + i % 3 * 3.2, -11 + Math.floor(i / 3) * 2.6, 2.6, 1.9, i === 11 ? '#f0a323' : '#dfe5e8', 0.4);
        }, 14], [function (g) {
            // Compass and set square
            g.p('M-9.6 0v-15l15 15z', 'rgba(124,198,234,.92)'); g.p('M-7 -2.6v-6.4l6.4 6.4z', '#2c4654'); g.l('M5.6 -20l-3.4 19M5.6 -20l4 18', '#dfe5e8', 1.1); g.c(5.6, -20.4, 1.7, '#f0a323'); g.r(5.1, -24, 1, 2.6, '#dfe5e8', 0.3); g.l('M9.5 -2.2l0.4 2.1', '#f0b323', 1);
        }, 22]]
    });

    /* ---------- Institute: the graduate's cap ---------- */
    trade({
        id: 'institute', group: 'school', color: '#2f3c7e', second: '#96650f', paper: '#fbfaf6', ink: '#262b4a', head: '#232d63', soft: '#96650f',
        back: function (g, W, h, c, s) {
            wall(g, W, h, '#e4e6f4', '#fbf6e9'); const base = h * 0.92, stone = 'rgba(47,60,126,.11)', w = 92 * s;
            // Front with columns on each side of the page
            [W * 0.17, W * 0.83].forEach(function (x) {
                g.p('M' + (x - w * 0.36) + ' ' + (base - 24 * s) + 'l' + w * 0.36 + ' ' + -10 * s + 'l' + w * 0.36 + ' ' + 10 * s + 'z', stone); g.r(x - w * 0.36, base - 23.4 * s, w * 0.72, 2.6 * s, stone); for (let i = 0; i < 6; i++) g.r(x - w * 0.32 + i * w * 0.117, base - 20 * s, 4.6 * s, 17 * s, stone, 0.4); g.r(x - w * 0.38, base - 2.4 * s, w * 0.76, 2.4 * s, stone);
            });
            const noise = kit.random(17), confetti = ['#f0b93a', '#5bc0be', '#e2658a', c.main]; for (let i = 0; i < 34; i++) g.at(noise() * W, h * (0.42 + noise() * 0.34), s, function () { g.r(-0.9, -0.4, 1.8, 0.8, kit.alpha(confetti[i % 4], 0.6), 0.2); }, false, noise() * 3);
            floor(g, W, h, 0.92, c.main, '#c5cbe8');
        },
        middle: [function (g) {
            books([['#96650f', 27], ['#3f8f7c', 24], ['#b8352c', 25]])(g);
            g.at(0, -12.6, 1, function () { g.p('M-8 -4.6v-5h16v5c-3 3 -13 3 -16 0z', '#1b234d'); g.p('M0 -16.8l17 6.4l-17 6.4l-17 -6.4z', '#27326b'); g.p('M0 -16.8l17 6.4l-17 6.4z', 'rgba(255,255,255,.07)'); g.c(0, -10.5, 0.9, '#f0b93a'); g.l('M0 -10.5q8 0.4 12.4 2.2v5.5', '#f0b93a', 0.7); g.p('M11.4 -3.2h2l0.6 5.2h-3.2z', '#f0b93a'); });
        }, 38],
        sides: [[function (g) {
            // Diploma, with its ribbon
            g.r(-10, -17, 20, 14.6, '#fffaf0', 0.6); g.l('M-8.8 -15.8h17.6v12.2h-17.6z', '#d9b56a', 0.4); g.r(-4.6, -14, 9.2, 1.2, '#2f3c7e', 0.3); g.r(-6.6, -11.4, 13.2, 0.6, '#b9bfd4'); g.r(-6.6, -9.8, 13.2, 0.6, '#b9bfd4'); g.r(-6.6, -8.2, 7, 0.6, '#b9bfd4'); g.p('M4.2 -5l-1.2 5.4l2 -1.2l2 1.2l-1.2 -5.4z', '#b8352c'); g.star(5, -6, 2.5, '#e0a92e');
        }, 23], [laptop('#1e2848', function (g) { [['#5bc0be', 5], ['#f0b93a', 8], ['#e2658a', 6], ['#9fb3e8', 9]].forEach(function (l, i) { g.r(-6.6 + (i % 2) * 1.6, -12 + i * 2.2, l[1], 0.9, l[0], 0.4); }); }), 24], [trophy, 16], [function (g) {
            // Cog wheels: training for a trade
            const cog = function (x, y, r, color) { for (let i = 0; i < 8; i++) g.at(x, y, 1, function () { g.r(-r * 0.19, -r * 1.28, r * 0.38, r * 0.5, color, 0.2); }, false, i * 0.785); g.c(x, y, r, color); g.c(x, y, r * 0.42, '#f4f3ee'); };
            cog(-2.6, -7.7, 6, '#8b95c2'); cog(6.4, -14.6, 3.9, '#d9a13b');
        }, 21], [pencils('#3f8f7c'), 14], [function (g) {
            // Board with a rising chart
            g.l('M-6 0l3 -8M6 0l-3 -8', '#8d989f', 1); g.r(-10, -22, 20, 14.4, white, 0.6); g.l('M-10 -22h20v14.4h-20z', '#96650f', 0.7); [[-7, 3, '#9fb3e8'], [-3.4, 5, '#5bc0be'], [0.2, 7, '#f0b93a'], [3.8, 9.4, '#2f3c7e']].forEach(function (b) { g.r(b[0], -9.4 - b[1], 2.6, b[1], b[2], 0.3); });
        }, 23]]
    });

    /* ---------- Languages and tutoring: hello in several languages ---------- */
    function bubble(x, y, w, h, color, tail, value, size, ink) {
        return function (g) { g.r(x - w / 2, y - h, w, h, color, h * 0.32); g.p('M' + (x + tail * w * 0.12) + ' ' + (y - 1) + 'h' + tail * w * 0.2 + 'l' + tail * 1.2 + ' 4.6z', color); if (value) letters(g, value, x, y - h / 2 + size * 0.34, size, ink || white); };
    }
    trade({
        id: 'languages', group: 'school', color: '#6b2f7a', second: '#b4530a', paper: '#fefcfd', ink: '#3a2142', low: true, edge: 'wave',
        back: function (g, W, h, c, s) { const list = ['A', 'ع', 'é', 'ñ', 'ض', 'W', 'ب', 'ü', 'Z']; list.forEach(function (value, i) { letters(g, value, (i + 0.5) * W / list.length, h * (i % 2 ? 0.2 : 0.3), 6.4 * s, 'rgba(107,47,122,.13)'); }); g.r(0, h * 0.92, W, h, '#d7b7de'); g.r(0, h * 0.92, W, 0.7, white); },
        middle: [function (g) { bubble(-15.5, -12.5, 23, 10, '#d9552f', -1, 'Bonjour', 4.9)(g); bubble(15, -13.5, 21, 10.5, '#1d8a86', 1, 'مرحبا', 6)(g); bubble(0, -3.8, 22, 9.4, '#f0b323', -1, 'Hello', 5.2, '#3a2142')(g); }, 56],
        sides: [[function (g) {
            // Headphones
            g.ctx.beginPath(); g.ctx.arc(0, -10, 8, Math.PI, 0); g.ctx.lineWidth = 2; g.ctx.strokeStyle = '#3a2142'; g.ctx.stroke(); [-8, 8].forEach(function (x) { g.r(x - 2.3, -11, 4.6, 9.6, '#6b2f7a', 1.8); g.r(x < 0 ? x + 1 : x - 2.4, -9.8, 1.4, 7.2, '#e6a5f2', 0.6); });
        }, 22], [globe('#4fb0d9'), 19], [function (g) {
            // Dictionary standing up
            g.r(-7, -19, 14, 19, '#1d8a86', 1); g.r(-7, -19, 2.6, 19, 'rgba(0,0,0,.18)', 1); g.r(-7, -1.8, 14, 1, white); g.r(-3, -16, 8.4, 7, 'rgba(255,255,255,.92)', 0.6); letters(g, 'A–Z', 1.2, -11.1, 4, '#1d8a86'); g.r(-3, -7, 8.4, 0.8, 'rgba(255,255,255,.6)');
        }, 16], [bubble(0, -5, 15, 8.5, '#2f6fc0', 1, 'Hola', 4.6), 17], [pencils('#b4530a'), 14], [laptop('#fdf1f7', function (g) { g.c(0, -8.4, 3.5, '#d9552f'); g.p('M-1.1 -10.3l3.2 1.9l-3.2 1.9z', white); }), 24]]
    });

    /* ---------- Quran school: the wooden board, ink and reed pen. No verse is written on it, only lines ---------- */
    trade({
        id: 'quran', group: 'school', color: '#14694f', second: '#95620f', paper: '#fbf8ee', ink: '#20392f', mainWall: true, soft: '#ffe3a0',
        back: function (g, W, h, c, s) {
            wall(g, W, h, mix(c.main, '#000000', 0.3), mix(c.main, '#ffffff', 0.06)); const n = Math.round(W / (36 * s)) | 1, w = W / n;
            for (let i = 0; i < n; i++) { kit.door(g.ctx, i * w + w * 0.15, w * 0.7, h, h * 0.44, 'rgba(255,240,205,.15)', 'rgba(255,255,255,.1)'); g.star(i * w + w * 0.5, h * 0.55, 1.7 * s, 'rgba(255,227,160,.55)'); }
            kit.zellige(g.ctx, 0, h * 0.92, W, h * 0.09, h * 0.08, { first: c.main, second: '#e0a92e', third: '#2c7fa0', white: '#f7eedb', joint: '#0c3d2e', ground: '#0c3d2e' }); g.r(0, h * 0.912, W, 0.8, '#f0d9a0');
        },
        base: 0.912,
        middle: [function (g) {
            // Open book on its folding stand
            g.p('M-14 -14l25 14h-4.6l-23.4 -12z', '#8a5429'); g.p('M14 -14l-25 14h4.6l23.4 -12z', '#a86a37'); kit.glow(g.ctx, 0, -18, 19, '#ffe9a8', 0.4);
            g.p('M-17 -14.5l1 -8.5q8.5 -3.5 16 0.6q7.5 -4.1 16 -0.6l1 8.5q-9 -3 -17 1q-8 -4 -17 -1z', '#95620f'); g.p('M-15.6 -15.8l0.8 -7.6q7.8 -2.7 14.6 1v7.7q-7 -3.7 -15.4 -1.1z', '#fffaf0'); g.p('M15.6 -15.8l-0.8 -7.6q-7.8 -2.7 -14.6 1v7.7q7 -3.7 15.4 -1.1z', '#fffdf6');
            [0, 1, 2].forEach(function (i) { const y = -21.8 + i * 1.9; g.l('M-13 ' + y + 'q5.5 -1.2 11 1.1M13 ' + y + 'q-5.5 -1.2 -11 1.1', '#b8a888', 0.4); });
        }, 38],
        sides: [[function (g) {
            // Writing board of the pupils
            g.at(0, 0, 1, function () { g.p('M-6 0v-19.4q0 -2 2 -2h2.2q0.3 -3.6 1.8 -3.6t1.8 3.6h2.2q2 0 2 2v19.4q-6 1 -12 0z', '#b57a42'); g.p('M-4.9 -1.4v-17.6q0 -1.2 1.2 -1.2h7.4q1.2 0 1.2 1.2v17.6q-4.9 0.7 -9.8 0z', '#f3e4c3'); g.c(0, -23, 0.7, '#7a4a22'); for (let i = 0; i < 7; i++) g.l('M3.7 ' + (-17.6 + i * 2.3) + 'q-1.2 -0.9 -2.4 0t-2.4 0t-2.4 0', '#5a3a1c', 0.45); }, false, -0.04);
        }, 15], [function (g) {
            // Ink pot and reed pens
            g.at(1.6, -7, 1, function () { g.r(-0.7, -15, 1.4, 16, '#d9a55b', 0.4); g.p('M-0.7 -15l0.7 -2.6l0.7 2.6z', '#5a3a1c'); }, false, 0.3); g.at(-1.2, -7, 1, function () { g.r(-0.6, -13, 1.2, 14, '#c08a45', 0.4); }, false, -0.16); g.p('M-6 0c-1.5 -4.5 -0.5 -7.5 2.5 -8.5h7c3 1 4 4 2.5 8.5z', '#2c7fa0'); g.r(-3.9, -10, 7.8, 1.9, '#f7eedb', 0.6); [-3, 0, 3].forEach(function (x) { g.star(x, -4.2, 1.2, '#f7eedb'); });
        }, 16], [books([['#14694f', 17], ['#95620f', 15], ['#7d2430', 16]]), 19], [function (g) {
            // Lantern
            kit.glow(g.ctx, 0, -9, 13, '#ffcf6b', 0.55); g.r(-4.4, -1.8, 8.8, 1.8, '#d9a13b', 0.4); g.p('M-4 -2l-1.2 -9h10.4l-1.2 9z', '#ffdf94'); g.l('M-4 -2l-1.2 -9h10.4l-1.2 9zM0 -11v9M-2.3 -11l0.5 9M2.3 -11l-0.5 9', '#b57f1e', 0.6); g.p('M-5.8 -11q1 -5.5 5.8 -7q4.8 1.5 5.8 7z', '#d9a13b'); g.o(0, -19.6, 1.5, 0.6, '#d9a13b'); g.star(0, -13.3, 1.3, '#fff3cf');
        }, 14], [plant('#c4643a', '#5fae6e'), 15]]
    });

    /* ---------- Driving school ---------- */
    function post(g, height) { g.r(-0.6, -height, 1.2, height, '#8d989f'); g.r(-2.6, -0.9, 5.2, 0.9, '#6b757c', 0.4); }
    trade({
        id: 'driving', group: 'school', color: '#1a5fa8', second: '#b3261e', paper: '#f8fafc', ink: '#1f2f42', head: '#123f73', soft: '#b3261e',
        back: function (g, W, h, c, s) {
            wall(g, W, h, '#cde7f8', '#f7f3e6'); clouds(g, W, h, s, [[0.12, 0.5, 1], [0.8, 0.46, 0.8]]); kit.hill(g.ctx, [[0, h * 0.76], [W * 0.24, h * 0.68], [W * 0.5, h * 0.75], [W * 0.78, h * 0.66], [W, h * 0.74]], h, '#bcd9a0'); kit.hill(g.ctx, [[0, h * 0.82], [W * 0.35, h * 0.78], [W * 0.7, h * 0.83], [W, h * 0.79]], h, '#95c06c');
            g.r(0, h * 0.89, W, h, '#5b646c'); g.r(0, h * 0.89, W, 0.8, '#eef1f3'); for (let x = 1; x < W; x += 13) g.r(x, h * 0.955, 7, 0.9, white);
        },
        base: 0.925,
        middle: [function (g) { car('#f4f6f8')(g); g.r(-22, -8.2, 44, 1.3, '#1a5fa8'); g.r(-7.4, -23, 18.8, 4.4, '#b3261e', 0.7); g.r(-3, -18.8, 1.2, 1, dark); g.r(6, -18.8, 1.2, 1, dark); letters(g, 'AUTO-ÉCOLE', 2, -19.7, 2.9, white); }, 52],
        sides: [[function (g) { post(g, 17); g.p('M-3.3 -28h6.6l4.7 4.7v6.6l-4.7 4.7h-6.6l-4.7 -4.7v-6.6z', white); g.p('M-3 -27.2h6l4.2 4.2v6l-4.2 4.2h-6l-4.2 -4.2v-6z', '#c6281f'); letters(g, 'قف', 0, -18.2, 7, white); }, 18], [function (g) { g.p('M-5.6 -1.6l4.2 -15h2.8l4.2 15z', '#ee6c1f'); g.p('M-4.3 -6.2l1.1 -4h6.4l1.1 4z', white); g.r(-7.6, -1.8, 15.2, 1.8, '#d95a10', 0.5); }, 17], [function (g) {
            // Traffic lights
            post(g, 12); g.r(-3.9, -28, 7.8, 18, '#2b3036', 1.6); [['#e5383b', -24.6], ['#f6b72c', -19], ['#38b25c', -13.4]].forEach(function (l) { g.c(0, l[1], 2.2, l[0]); g.c(-0.6, l[1] - 0.7, 0.6, 'rgba(255,255,255,.55)'); });
        }, 11], [function (g) {
            // Roundabout: three arrows turning
            post(g, 16); g.c(0, -20, 7.4, white); g.c(0, -20, 6.7, '#1a5fa8'); [0, 2.094, 4.189].forEach(function (turn) { g.at(0, -20, 1, function () { g.ctx.beginPath(); g.ctx.arc(0, 0, 3.7, -1.9, -0.5); g.ctx.lineWidth = 1.2; g.ctx.strokeStyle = white; g.ctx.stroke(); g.at(3.3, -1.7, 1, function () { g.p('M-1.7 -0.3h3.4l-1.7 2.7z', white); }, false, -0.45); }, false, turn); });
        }, 17], [function (g) {
            // Priority road, then the key of the car
            post(g, 17); g.at(0, -20.5, 1, function () { g.r(-5.2, -5.2, 10.4, 10.4, white, 0.8); g.r(-3.4, -3.4, 6.8, 6.8, '#f6b72c', 0.4); }, false, Math.PI / 4);
        }, 17], [function (g) {
            // Book of the highway code
            g.r(-7, -17.5, 14, 17.5, '#b3261e', 0.9); g.r(-7, -17.5, 2.3, 17.5, 'rgba(0,0,0,.2)', 0.9); g.r(-7, -1.7, 14, 0.9, white); letters(g, 'CODE', 1.2, -12.2, 3.5, white); g.p('M1.2 -10l4 6.9h-8z', white); g.p('M1.2 -8.3l2.5 4.3h-5z', '#f6b72c');
        }, 16]]
    });
}());
