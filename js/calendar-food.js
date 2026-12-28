/* Designs of the custom calendar for cafés and restaurants. Objects stand on y = 0, about 30 mm high at most.
   The drawing tools and trade() are in js/calendar-designs.js */
(function () {
    'use strict';

    const kit = window.CalendarDesigns.tools, trade = window.CalendarDesigns.trade, mix = kit.mix;
    const steel = '#c9d1d6', dark = '#3a3f45', wood = '#9a6236';

    function wall(g, W, h, top, bottom) {
        g.r(0, 0, W, h, kit.gradient(g.ctx, 0, 0, 0, h, [[0, top], [1, bottom]]));
    }
    function counter(g, W, h, from, color, edge) {
        g.r(0, h * from, W, h, color);
        g.r(0, h * from, W, 0.9, edge || mix(color, '#ffffff', 0.35));
        for (let x = 7; x < W; x += 19) g.r(x, h * from + 1.2, 0.25, h, 'rgba(0,0,0,.18)');
    }
    function tiles(g, W, y, h, color, line) {
        g.r(0, y, W, h, color);
        for (let row = 0; row * 4 < h; row++) {
            g.r(0, y + row * 4, W, 0.22, line);
            for (let x = row % 2 ? 0 : 4.5; x < W; x += 9) g.r(x, y + row * 4, 0.22, 4, line);
        }
    }

    /* ---------- Objects used by several places ---------- */
    function cup(color) {
        return function (g) {
            g.steam(0, -10, 7, 'rgba(120,90,70,.35)');
            g.e(0, -0.7, 8.4, 0.9, mix(color, '#000000', 0.15));
            g.e(0, -1.1, 8.4, 0.9, color);
            g.l('M5.4 -7.6c3.6 -1 4 3.4 0.2 3.9', color, 1.1);
            g.p('M-6 -9h12c0 5 -1.8 7.8 -4 7.8h-4c-2.2 0 -4 -2.8 -4 -7.8z', color);
            g.p('M2.4 -9h3.6c0 5 -1.8 7.8 -4 7.8h-1c1.4 -1.4 1.6 -4.6 1.4 -7.8z', 'rgba(0,0,0,.10)');
            g.e(0, -9, 6, 1, '#4a2817');
            g.e(-0.6, -9.05, 3.4, 0.5, '#c98f5a');
        };
    }
    // Olive oil: a square glass jug with a handle and an olive on the label
    function oil(g) {
        g.l('M4.6 -15.4c4.6 -0.6 4.6 -8 -2 -8', '#cfd8c0', 1.1);
        g.r(-6, -17, 12, 17, 'rgba(255,255,255,.8)', 1.6); g.r(-5.2, -14, 10.4, 13.2, '#c9b52e', 1.2); g.p('M-5.2 -14h10.4v2h-10.4z', '#dfcf5a');
        g.r(-2.2, -22, 4.4, 5.6, 'rgba(255,255,255,.8)', 0.6); g.r(-2.6, -24.4, 5.2, 3, '#a8763f', 0.6); g.l('M-6 -15.4v13.8q0 1.6 1.6 1.6h8.8q1.6 0 1.6 -1.6v-13.8', 'rgba(90,100,40,.4)', 0.3);
        g.r(-4, -10.6, 8, 7, '#fbf6e2', 0.6); g.e(-0.8, -6.6, 1.5, 2, '#6f8427', 0.5); g.p('M0.4 -8.6q2.4 -1.4 3 0.6q-1.8 0.8 -3 -0.6z', '#3f7a35');
    }
    function bread(g) {
        [[-1, -3.2, 9.5], [1.4, -8.4, 8.8], [-0.6, -13.2, 8]].forEach(function (b) {
            g.e(b[0], b[1], b[2], 3.3, '#c98440');
            g.e(b[0], b[1] - 0.6, b[2] * 0.94, 2.6, '#e3a65e');
            [-0.4, 0, 0.4].forEach(function (d) { g.c(b[0] + d * b[2], b[1] - 0.9, 0.3, '#a5652b'); });
        });
    }
    function lemon(g) {
        g.e(-3, -3, 3.9, 3, '#f4c62f'); g.e(4, -3, 3.9, 3, '#f7d556'); g.c(7.9, -3, 0.6, '#e2b01f');
        g.e(0.6, -7, 3.5, 2.8, '#f4c62f'); g.p('M2 -9.6q3 -2.6 5 -0.6q-2.6 1.8 -5 0.6z', '#4f9a47');
    }
    function basil(g) {
        [[-4, -11, -0.6], [4, -11.5, 0.6], [0, -14.5, 0], [-2.6, -16.5, -0.4], [3, -17, 0.5], [-5.5, -14.5, -0.9], [6, -15, 0.9]].forEach(function (l, i) { g.e(l[0], l[1], 2.2, 3.4, i % 2 ? '#3f9a4b' : '#57b35c', l[2]); });
        g.p('M-5.4 -9h10.8l-1.2 9h-8.4z', '#c65f34'); g.r(-6, -10, 12, 2, '#d97a4c', 0.5);
    }
    function tomato(g) {
        [[-4, -3.7], [4, -3.7], [0, -9.3]].forEach(function (t, i) { g.e(t[0], t[1], 4.2, 3.7, i % 2 ? '#e0402f' : '#cf3325'); g.e(t[0] - 1.3, t[1] - 1.4, 1.1, 0.7, 'rgba(255,255,255,.4)'); g.star(t[0], t[1] - 3.2, 1.2, '#3f8a3c'); });
    }

    /* ---------- Café ---------- */
    trade({
        id: 'cafe', group: 'food', color: '#6b3f22', second: '#b5701f', paper: '#fcf5ea', ink: '#3a2618', head: '#4a2a16', soft: '#8a5327',
        back: function (g, W, h, c, s) {
            wall(g, W, h, '#f6e3c8', '#efd2ab');
            tiles(g, W, h * 0.56, h * 0.4, '#fbf6ee', '#e3d5c2');
            g.r(0, h * 0.555, W, 0.8, c.main);
            for (let x = W * 0.06; x < W; x += W * 0.11) { g.e(x, h * 0.61, 1.1 * s, 0.7 * s, 'rgba(107,63,34,.14)', 0.6); }
            counter(g, W, h, 0.9, c.main);
        },
        middle: [function (g) {
            [-10, -4, 2].forEach(function (x) { g.p('M' + x + ' -28.4h5c0 2.6 -0.8 3.6 -1.6 3.6h-1.8c-0.8 0 -1.6 -1 -1.6 -3.6z', '#ffffff'); });
            g.r(-17, -25, 34, 6.4, steel, 1.4); g.r(-17, -20.6, 34, 1.8, '#8d989f'); g.r(-15, -19, 30, 13, '#a5302a');
            g.r(-15, -19, 30, 1.6, 'rgba(0,0,0,.2)'); g.r(-17, -5.4, 34, 5.4, dark, 1); g.r(-15, -5.8, 30, 1.1, steel);
            [-8.4, 3.6].forEach(function (x) { g.r(x - 2.6, -19, 5.2, 3.2, dark, 0.6); g.r(x - 1.2, -16, 2.4, 1.3, steel); g.l('M' + (x + 2) + ' -16.4l4.6 1.6', '#4b2a16', 1.3); g.p('M' + (x - 2.4) + ' -10h4.8c0 3 -1 4.2 -1.8 4.2h-1.2c-0.8 0 -1.8 -1.2 -1.8 -4.2z', '#ffffff'); g.r(x - 0.7, -14.6, 0.5, 4.6, '#5a3018'); g.r(x + 0.3, -14.6, 0.5, 4.6, '#5a3018'); });
            g.c(12, -22, 1.8, '#ffffff'); g.l('M12 -22l0.9 -0.9', '#a5302a', 0.4); [-13, -9.6, -6.2].forEach(function (x) { g.c(x, -22, 0.8, '#ffffff'); });
            g.l('M15.4 -18.6q2 5 0.6 9.6', '#8d989f', 0.9);
        }, 36],
        sides: [[cup('#ffffff'), 18], [function (g) {
            g.p('M-4.6 -26h9.2l-2 8h-5.2z', 'rgba(120,80,50,.55)'); g.p('M-4 -23h8l-1.4 5h-5.2z', '#4a2817'); g.r(-5.2, -27, 10.4, 1.4, dark, 0.5);
            g.r(-4.6, -18, 9.2, 15, '#2f3438', 1); g.r(-3, -12, 6, 5, steel, 0.6); g.r(-5.8, -3, 11.6, 3, dark, 0.8); g.c(0, -15, 1, '#d9a13b'); g.l('M-1.6 -7v2.6h3.2V-7', '#4b2a16', 0.9);
        }, 13], [function (g) {
            // Nous-nous: half coffee, half milk
            g.p('M-4 -15h8l-0.9 15h-6.2z', 'rgba(255,255,255,.7)'); g.p('M-3.6 -11.6h7.2l-0.3 5h-6.6z', '#8a5230'); g.p('M-3.4 -7h6.8l-0.5 6.2h-5.8z', '#f1dcc0'); g.p('M-3.8 -13.4h7.6l-0.1 2.2h-7.4z', '#fff7ea'); g.l('M-4 -15h8l-0.9 15h-6.2z', 'rgba(90,60,40,.35)', 0.3); g.l('M5 -18l-2.6 13', steel, 0.6);
        }, 10], [function (g) {
            g.p('M-7 0c-1 -6 -1 -12 0.4 -16h13.2c1.4 4 1.4 10 0.4 16z', '#b98552'); g.p('M-6.6 -16l1.6 -4h10l1.6 4z', '#a5703f'); g.r(-5, -21, 10, 1.6, '#6b3f22', 0.4);
            g.c(0, -8, 4.4, '#f6e3c8'); g.e(0, -8, 2.1, 3, '#5a3018', 0.5); g.l('M-0.9 -10.4q1.8 2.4 0.6 5', '#f6e3c8', 0.45);
            [[-6, -0.9], [-3.4, -0.8], [6.4, -0.8]].forEach(function (b) { g.e(b[0], b[1], 1.4, 0.9, '#4a2817', 0.3); });
        }, 16], [function (g) {
            g.e(0, -0.8, 9, 1, '#ffffff'); g.p('M-8 -2c0 -5 4 -8 8 -8s8 3 8 8c-1.4 1 -3 0 -4 -1.6c-2.4 -1.2 -5.6 -1.2 -8 0c-1 1.6 -2.6 2.6 -4 1.6z', '#dc9440');
            g.l('M-4.6 -8.6l1 5M-1.6 -9.8l0.4 6M1.6 -9.8l-0.4 6M4.6 -8.6l-1 5', '#b06c25', 0.5);
        }, 19], [function (g) {
            g.p('M-4.6 -1l1.4 -8h6.4l1.4 8z', steel); g.p('M-3.2 -9l-1.6 -9h9.6l-1.6 9z', '#dfe5e8'); g.p('M-4.8 -18l4.8 -3.4l4.8 3.4z', steel); g.c(0, -22, 1, dark); g.r(-4.8, -10, 9.6, 1.4, '#8d989f'); g.r(-5, -1.2, 10, 1.2, dark); g.l('M5 -17.4c4.4 0 4 7 0 7', dark, 1.3); g.p('M-4.8 -18l-2.4 0.6l2.8 4z', steel);
        }, 14], [cup('#c8442f'), 18]]
    });

    /* ---------- Moroccan restaurant ---------- */
    function tajine(g) {
        g.steam(-13, -12, 9, 'rgba(255,255,255,.8)'); g.steam(13, -12, 9, 'rgba(255,255,255,.8)');
        g.p('M-17 -6.6h34c-0.8 4 -4.6 6.6 -8.4 6.6h-17.2c-3.8 0 -7.6 -2.6 -8.4 -6.6z', '#a8421c'); g.r(-17.6, -7.8, 35.2, 1.8, '#c65a2a', 0.8);
        g.p('M-15 -7.8c2 -7.4 9.6 -10 12 -18h6c2.4 8 10 10.6 12 18z', '#cf6330'); g.p('M3 -25.8c2.4 8 10 10.6 12 18h-7c-0.6 -6.6 -4 -10 -7 -18z', 'rgba(90,25,0,.16)');
        g.c(0, -27.4, 2.5, '#a8421c'); g.l('M-12.4 -12.6q12.4 3.4 24.8 0M-7.4 -17.4q7.4 2 14.8 0', '#f6dda6', 0.6);
        for (let i = -3; i <= 3; i++) g.p('M' + i * 3.4 + ' -11.6l1.1 1.5l-1.1 1.5l-1.1 -1.5z', '#f6dda6');
        for (let i = -4; i <= 4; i++) g.c(i * 3.3, -3.6 + Math.abs(i) * 0.12, 0.6, '#f6dda6');
    }
    trade({
        id: 'moroccan', group: 'food', color: '#a63f17', second: '#1f6e6a', paper: '#fdf4e6', ink: '#42220f', head: '#5d220a', soft: '#8f3a14',
        back: function (g, W, h, c, s) {
            wall(g, W, h, '#f9d79c', '#fbe9c8');
            const n = Math.round(W / (30 * s)), w = W / n;
            for (let i = 0; i < n; i++) { kit.door(g.ctx, i * w + w * 0.16, w * 0.68, h, h * 0.44, 'rgba(255,248,232,.75)', 'rgba(214,137,66,.28)'); }
            kit.zellige(g.ctx, 0, h * 0.9, W, h * 0.1 + 1, h * 0.1, { first: c.main, second: '#1f6e6a', third: '#e6a52f', white: '#fbf3e0', joint: '#40210f', ground: '#4b2410' });
            g.r(0, h * 0.89, W, 1, '#7a3a16');
        },
        base: 0.892,
        middle: [tajine, 38],
        sides: [[function (g) {
            g.p('M-13 -5h26c-1 3.4 -5 5 -8 5h-10c-3 0 -7 -1.6 -8 -5z', '#2f64a8'); g.r(-13.6, -5.8, 27.2, 1.2, '#f4f1e6', 0.5); for (let i = -3; i <= 3; i++) g.star(i * 3.2, -2.6, 0.9, '#f4f1e6');
            g.p('M-12 -5.8c2.4 -8 8 -11 12 -11s9.6 3 12 11z', '#f0ce7c'); [['#e8792c', -5, -9, 0.5], ['#e8792c', 4, -11.6, -0.6], ['#6a9e3f', 0.4, -8, 0], ['#6a9e3f', -1.6, -13.4, 0.9], ['#d9b73c', 7, -7.6, 0.6]].forEach(function (v) { g.e(v[1], v[2], 3.2, 1.05, v[0], v[3]); });
            [[-8, -6.8], [-2, -11], [3, -7], [8.6, -9]].forEach(function (p) { g.c(p[0], p[1], 0.7, '#b9813c'); });
        }, 28], [oil, 15], [bread, 21], [function (g) {
            [['#d9531e', -6.4], ['#e6a51f', 0], ['#8a3324', 6.4]].forEach(function (k) { g.p('M' + (k[1] - 3) + ' -4h6l-3 -8.4z', k[0]); g.p('M' + (k[1] - 3.2) + ' -4h6.4l-0.9 4h-4.6z', '#f4ead2'); g.r(k[1] - 3.2, -2.6, 6.4, 0.6, '#1f6e6a'); });
        }, 21], [function (g) {
            g.p('M-8.4 -7h16.8c0 4.6 -3 7 -6 7h-4.8c-3 0 -6 -2.4 -6 -7z', '#c4572b'); g.e(0, -7, 8.4, 1.4, '#d98650'); g.e(0, -7, 7.2, 1, '#b8431b'); g.e(-2, -7.1, 1, 0.5, '#f0d089'); g.e(2.6, -6.9, 1, 0.5, '#5f8d3c'); g.steam(0, -9, 7, 'rgba(255,255,255,.8)'); g.l('M7 -8l4.6 -5.4', '#8a5527', 1);
        }, 20], [lemon, 17]]
    });

    /* ---------- Pizzeria ---------- */
    function pizza(g) {
        g.r(-1.4, -4, 2.8, 4, wood); g.r(-6, -1.2, 12, 1.2, wood, 0.5);
        g.c(0, -14, 11.6, '#d08a3f'); g.c(0, -14, 10, '#c93a22'); g.c(0, -14, 9.3, '#f3c65c');
        for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + 0.3; g.c(Math.cos(a) * 6.2, -14 + Math.sin(a) * 6.2, 1.55, '#bf2f22'); g.c(Math.cos(a) * 6 - 0.3, -14 + Math.sin(a) * 6 - 0.3, 0.5, '#e4604a'); }
        for (let i = 0; i < 5; i++) { const a = i * 1.257; g.e(Math.cos(a) * 3, -14 + Math.sin(a) * 3, 1.3, 0.7, '#3f8f45', a); }
        for (let i = 0; i < 4; i++) { const a = i * Math.PI / 4; g.l('M' + Math.cos(a) * 11 + ' ' + (-14 + Math.sin(a) * 11) + 'L' + -Math.cos(a) * 11 + ' ' + (-14 - Math.sin(a) * 11), 'rgba(140,70,20,.35)', 0.3); }
    }
    trade({
        id: 'pizzeria', group: 'food', color: '#b32a1f', second: '#2e7d46', paper: '#fff8ee', ink: '#3b1f16', head: '#ffffff', soft: '#ffe0b0', mainWall: true,
        back: function (g, W, h, c) {
            wall(g, W, h, mix(c.main, '#000000', 0.18), c.main);
            for (let row = 0; row < 40 && row * 3.4 < h * 0.6; row++) for (let x = row % 2 ? -4 : 0; x < W; x += 8) g.r(x + 0.25, h * 0.5 + row * 3.4 + 0.25, 7.5, 2.9, row * 7 % 5 === 1 && x % 24 === 0 ? 'rgba(0,0,0,.10)' : 'rgba(255,255,255,.07)');
            counter(g, W, h, 0.9, '#7a4a28', '#b57b46');
            const third = W / 3;
            ['#2e7d46', '#ffffff', '#c8352a'].forEach(function (color, i) { g.r(i * third, h * 0.972, third + 0.1, h * 0.03, color); });
        },
        middle: [function (g) {
            g.p('M-24 0v-11c0 -26 48 -26 48 0v11z', '#d9b38a'); g.l('M-24 -11c0 -26 48 -26 48 0', '#b98a5c', 1);
            for (let i = 0; i < 9; i++) { const a = Math.PI * (1.06 + i * 0.11); g.l('M' + Math.cos(a) * 15 + ' ' + (-9 + Math.sin(a) * 13) + 'L' + Math.cos(a) * 18.4 + ' ' + (-9 + Math.sin(a) * 16), '#a8764a', 1.6); }
            g.p('M-14 -3v-6c0 -15.6 28 -15.6 28 0v6z', '#2a1712'); g.p('M-10 -3.4c-1 -6 3 -6.6 2.4 -12c4 2.6 3.4 5.4 5.4 6.6c-0.4 -4.4 2.8 -5.6 2.4 -9.6c5 3.6 3.6 7.6 5.8 9c0 -2 0.8 -3 1.8 -3.8c2.4 4 2 7.2 1 9.8z', '#f0862a');
            g.p('M-6.6 -3.4c-0.6 -4 2 -4.4 2.2 -8c2.4 2 2.2 4 3.8 5c0.4 -3 1.8 -4 2 -6c3 3 2 6 3 9z', '#ffd35a'); g.e(0, -3.4, 9, 1.2, '#e8b45c'); g.e(0, -3.7, 7.6, 0.8, '#d1452e'); g.r(-16, -3, 32, 3, '#b98a5c', 0.6);
        }, 50],
        sides: [[pizza, 25], [basil, 14], [tomato, 18], [oil, 15], [function (g) {
            g.p('M-9 0l3 -8h14l-1.6 8z', '#f6d15e'); g.p('M-6 -8l11 -4l3 4z', '#fbe08a'); [[-3, -3, 1.3], [2, -5, 1], [5, -2.4, 1.2]].forEach(function (k) { g.c(k[0], k[1], k[2], '#dcae35'); });
        }, 19], [function (g) { [[-3.4, -3], [3.4, -3], [0, -6.6]].forEach(function (k) { g.p('M' + (k[0] - 3) + ' ' + k[1] + 'c0 -4.4 6 -4.4 6 0z', '#efe2cf'); g.r(k[0] - 1, k[1], 2, 3, '#fbf5ea', 0.5); }); }, 14]]
    });

    /* ---------- Snack, burger, tacos ---------- */
    function fries(g) {
        [-6, -4.2, -2.4, -0.6, 1.2, 3, 4.8].forEach(function (x, i) { g.r(x, -21 + (i * 5 % 4) * 1.3, 1.5, 14, i % 2 ? '#f6c440' : '#ffd966', 0.2); });
        g.p('M-7.6 -13q7.6 4 15.2 0l-1.8 13h-11.6z', '#d1312a'); g.p('M-1.8 -6.6a2.6 2.6 0 1 0 5 0a2.6 2.6 0 1 0 -5 0', '#ffd34a');
    }
    function soda(g) {
        g.l('M1.6 -20l1.8 -8h3.4', '#ffffff', 1); g.p('M-5.6 -18h11.2l-1.4 18h-8.4z', '#d1312a'); g.p('M-5.2 -13h10.4l-0.5 6h-9.4z', '#ffffff'); g.r(-6.4, -20, 12.8, 2.4, '#f2f2f2', 0.7); g.c(0, -10, 1.9, '#d1312a');
    }
    function sauce(color) { return function (g) { g.p('M-3 0c-0.6 0 -0.9 -0.4 -0.9 -1v-11c0 -2 1.2 -2.8 2.4 -3.6h3c1.2 0.8 2.4 1.6 2.4 3.6v11c0 0.6 -0.3 1 -0.9 1z', color); g.p('M-1.6 -15.6l1.2 -5h0.8l1.2 5z', color); g.r(-3.9, -9.4, 7.8, 5, 'rgba(255,255,255,.85)'); }; }
    trade({
        id: 'snack', group: 'food', color: '#d2371f', second: '#b86a00', paper: '#fffaf0', ink: '#3a1b10', head: '#8f1d0c', soft: '#b03312',
        back: function (g, W, h, c) {
            wall(g, W, h, '#ffd24a', '#ffc02e');
            for (let i = 0; i < 24; i += 2) { const a = Math.PI + i * Math.PI / 23, b = a + Math.PI / 23; g.p('M' + W / 2 + ' ' + h * 0.9 + 'L' + (W / 2 + Math.cos(a) * W) + ' ' + (h * 0.9 + Math.sin(a) * W) + 'L' + (W / 2 + Math.cos(b) * W) + ' ' + (h * 0.9 + Math.sin(b) * W) + 'z', 'rgba(255,238,170,.55)'); }
            const q = h * 0.05;
            for (let row = 0; row < 2; row++) for (let i = 0; i * q < W; i++) g.r(i * q, h * 0.9 + row * q, q + 0.05, q + 0.05, (i + row) % 2 ? '#ffffff' : c.main);
        },
        base: 0.9,
        middle: [function (g) {
            g.p('M-15 -4.6h30c0 3.4 -2 4.6 -4 4.6h-22c-2 0 -4 -1.2 -4 -4.6z', '#d98f3d'); g.r(-15.6, -8.6, 31.2, 4.4, '#6a3218', 2); g.p('M-15 -8.8h30l-3 3.4l-3.4 -2.8l-4 4l-4.4 -3.8l-4 2.6l-3.6 -2.6l-3 2z', '#ffc62e');
            g.p('M-16 -9.6c2 -2.4 4 0.6 6 -0.8s3.4 1 5.4 -0.4s3.6 1 5.6 -0.2s3.6 0.8 5.4 -0.4s3.6 1 5 0s3 0 4.4 1.6c-3 1.8 -28 1.8 -31.8 0.2z', '#6fb23f');
            [-9, 0, 9].forEach(function (x) { g.r(x - 4, -12.8, 8, 2, '#d93a2b', 0.8); }); g.p('M-15 -12.6c0 -8.4 7 -12.4 15 -12.4s15 4 15 12.4z', '#e4a04a'); g.p('M6 -23.6c5.4 1.8 9 5.4 9 11h-5c0 -5 -1.4 -8.4 -4 -11z', 'rgba(140,70,10,.18)');
            [[-8, -18], [-3, -21.4], [3, -18.6], [7.6, -20], [-1, -16.4], [10, -15.6], [-11, -14.6]].forEach(function (k) { g.e(k[0], k[1], 0.9, 0.5, '#fff0cf', 0.4); });
        }, 34],
        sides: [[fries, 17], [soda, 15], [function (g) {
            // Wrapped sandwich
            g.at(0, 0, 1, function () { g.p('M-6 -26q6 -3.6 12 0l-2 26h-8z', '#f1d3a0'); g.p('M-5.4 -25.4q5.4 -2.6 10.8 0q-1.4 4.4 -5.4 4.4t-5.4 -4.4z', '#7a3f1c'); [[-3, -24.6, '#6fb23f'], [0.4, -23.8, '#d93a2b'], [3, -24.8, '#ffd34a'], [-1, -22.6, '#6fb23f']].forEach(function (k) { g.c(k[0], k[1], 1.1, k[2]); }); g.p('M-5.4 -17l10.4 -2.4l-1.3 19.4h-7.6z', '#ffffff'); g.l('M-4.8 -12l9 -2M-4.4 -7.4l8.4 -1.8M-4 -3l7.6 -1.6', '#d2371f', 0.8); });
        }, 14], [sauce('#c92a20'), 9], [function (g) {
            g.p('M-12 -3c0 -3 2 -4 4 -4h16c2 0 4 1 4 4s-2 3 -4 3h-16c-2 0 -4 0 -4 -3z', '#d98f3d'); g.r(-13.4, -8.6, 26.8, 4, '#b5402a', 2); g.p('M-12 -7c0 -4 2 -4.6 4 -4.6h16c2 0 4 0.6 4 4.6q-12 -2 -24 0z', '#e4a04a'); g.l('M-10 -7.6q2 -2.4 4 0t4 0t4 0t4 0t4 0', '#ffd34a', 0.9);
        }, 27], [sauce('#f0b323'), 9]]
    });

    /* ---------- Fish and seafood ---------- */
    function boat(color) {
        return function (g) {
            g.r(-0.6, -27, 1.2, 19, '#7a5230'); g.l('M0 -26.6L-16 -9M0 -26.6L16 -9', '#8a6a4a', 0.35); g.p('M0.8 -26l6 2.2l-6 2.2z', '#d9402f'); g.r(-7, -14, 9, 6.4, '#f4efe2', 0.8); g.r(-5.6, -12.4, 2.6, 2.4, '#3a6f96'); g.r(-1.8, -12.4, 2.6, 2.4, '#3a6f96'); g.r(-7.8, -14.8, 10.6, 1.3, '#d9402f', 0.4);
            g.p('M-21 -10c3 2 7 2.6 11 2.6h20c4 0 8 -0.8 11.6 -4c-0.8 6 -4 11.4 -8 11.4h-26c-4 0 -7.4 -4 -8.6 -10z', color); g.p('M-20.4 -7.6c4 1.8 7 2.2 10.4 2.2h20c4 0 7.4 -0.6 11 -3l0.5 -2.8c-3.4 3 -7.5 3.8 -11.5 3.8h-20c-4 0 -8 -0.6 -11 -2.6z', '#ffffff'); g.c(-13, -2.8, 1, '#ffffff'); g.c(12, -2.8, 1, '#ffffff');
        };
    }
    function fishBox(g) {
        g.p('M-12 -7h24l-1.4 7h-21.2z', '#b9803f'); g.r(-12.4, -4.6, 24.8, 0.6, '#8a5a28');
        [[-6, -8.6, '#8fb3c9'], [2, -9.4, '#e58a6c'], [7, -8, '#8fb3c9'], [-1, -11.6, '#a9c6d6']].forEach(function (f) { g.e(f[0], f[1], 5, 1.8, f[2], -0.15); g.p('M' + (f[0] + 4.2) + ' ' + (f[1] - 0.6) + 'l3 -2.2l-0.6 4.4z', f[2]); g.c(f[0] - 3.2, f[1] + 0.1, 0.42, '#22303a'); });
    }
    trade({
        id: 'seafood', group: 'food', color: '#0d5f8c', second: '#cf4a2c', paper: '#f3fafd', ink: '#12313f', head: '#0b3f5e', soft: '#0d5f8c',
        back: function (g, W, h, c, s) {
            wall(g, W, h, '#bfe6f5', '#eaf7fa');
            [[0.36, 0.4], [0.42, 0.46], [0.6, 0.38], [0.7, 0.47]].forEach(function (b) { g.l('M' + W * b[0] + ' ' + h * b[1] + 'q1.6 -1.8 2.8 0q1.4 -1.8 3 -0.2', '#5c7f92', 0.5); });
            // Ramparts of Essaouira
            [[0, W * 0.24], [W * 0.8, W * 0.2]].forEach(function (w) { g.r(w[0], h * 0.62, w[1], h, '#d8b98d'); for (let x = w[0]; x < w[0] + w[1] - 2; x += 5.4 * s) g.r(x, h * 0.62 - 2.6 * s, 3.4 * s, 2.7 * s, '#d8b98d'); for (let x = w[0] + 4; x < w[0] + w[1]; x += 11 * s) g.r(x, h * 0.68, 1.2 * s, 2.4 * s, '#a5804f'); });
            g.r(W * 0.1, h * 0.53, 11 * s, h, '#cdab7c'); for (let i = 0; i < 3; i++) g.r(W * 0.1 + i * 4.1 * s, h * 0.53 - 2.4 * s, 2.8 * s, 2.5 * s, '#cdab7c');
            g.r(0, h * 0.78, W, h, '#2f93b8'); for (let i = 0; i < 34; i++) g.l('M' + (i * 37 % 100) / 100 * W + ' ' + h * (0.8 + (i * 13 % 10) / 100) + 'q2 -1.1 4 0t4 0', 'rgba(255,255,255,.45)', 0.4);
        },
        front: function (g, W, h, c, s) { g.r(0, h * 0.925, W, h, '#8f6238'); g.r(0, h * 0.925, W, 0.8, '#c08c55'); for (let x = 5; x < W; x += 12 * s) g.r(x, h * 0.935, 0.3, h, 'rgba(0,0,0,.2)'); lineFish(g, W, h, s); },
        middle: [boat('#1f6fae'), 46], sides: [[boat('#1f6fae'), 46], [boat('#2a8a9c'), 46]], base: 0.9
    });
    function lineFish(g, W, h, s) {
        [[0.2, fishBox], [0.335, function (k) { k.o(0, -5, 3.9, 2.2, '#ffffff'); [0, 1, 2, 3].forEach(function (i) { const a = i * Math.PI / 2 + 0.78; k.c(Math.cos(a) * 3.9, -5 + Math.sin(a) * 3.9, 1.2, '#d9402f'); }); }], [0.665, lemon], [0.8, fishBox]].forEach(function (item) { g.at(W * item[0], h * 0.965, 0.8 * s, item[1]); });
    }

    /* ---------- Bakery and pastry ---------- */
    trade({
        id: 'bakery', group: 'food', color: '#b5651d', second: '#c2417a', paper: '#fff8ef', ink: '#40260f', low: true, edge: 'awning',
        back: function (g, W, h) { g.r(0, h * 0.92, W, h, '#a36a3b'); g.r(0, h * 0.92, W, 0.8, '#d39a63'); },
        middle: [function (g) {
            g.p('M-14 -1.6h28l-1 1.6h-26z', '#e9e4da'); g.r(-11.5, -11, 23, 9.6, '#f7c8d6', 1); g.r(-11.5, -7, 23, 1.6, '#ffffff'); g.r(-8, -20, 16, 9.4, '#fbe3ea', 1); g.r(-8, -16.2, 16, 1.4, '#e58aab');
            for (let i = -2; i <= 2; i++) g.c(i * 4.6, -11, 1.5, '#ffffff'); for (let i = -1; i <= 1; i++) { g.c(i * 5, -20.6, 1.5, '#ffffff'); g.c(i * 5, -22.6, 1.3, '#d1263f'); g.l('M' + i * 5 + ' -23.8q0.4 -1.8 1.6 -2.2', '#4f8a3a', 0.4); }
        }, 30],
        sides: [[function (g) {
            [[-5.4, -0.2], [-2, -0.05], [1.6, 0.08], [5, 0.22]].forEach(function (b, i) { g.at(b[0], -4, 1, function () { g.r(-1.9, -23 + (i % 2) * 2, 3.8, 24, '#d99544', 1.9); for (let y = 0; y < 5; y++) g.l('M-1.2 ' + (-19.4 + y * 4.2) + 'l2.4 -1.6', '#f6d8a0', 0.8); }, false, b[1]); });
            g.p('M-9 -11h18l-1.8 11h-14.4z', '#9a6236'); g.l('M-8.6 -7.6h17.2M-8.2 -4h16.4', '#c48a55', 0.7); for (let i = -3; i <= 3; i++) g.l('M' + i * 2.6 + ' -10.6v10', '#7c4a24', 0.5);
        }, 21], [function (g) { [[-5.6, 0], [5.6, 0], [0, -6]].forEach(function (k) { g.p('M' + (k[0] - 6) + ' ' + (k[1] - 0.6) + 'c0 -4.4 3 -6.6 6 -6.6s6 2.2 6 6.6c-1 0.8 -2.4 0 -3 -1.2c-1.8 -0.9 -4.2 -0.9 -6 0c-0.6 1.2 -2 2 -3 1.2z', '#dc9440'); g.l('M' + (k[0] - 2.6) + ' ' + (k[1] - 6.4) + 'l0.6 3.8M' + (k[0] + 2.6) + ' ' + (k[1] - 6.4) + 'l-0.6 3.8M' + k[0] + ' ' + (k[1] - 7) + 'v4', '#b06c25', 0.45); }); }, 24], [bread, 21], [function (g) {
            ['#f2a7bd', '#b9d98a', '#f6d07a', '#c9a0dc', '#e98f6a'].forEach(function (color, i) { const y = -1.2 - i * 4.3; g.r(-4.6, y - 1.5, 9.2, 2.6, color, 1.3); g.r(-4.2, y - 2.1, 8.4, 0.9, '#fff6ec'); g.r(-4.6, y - 3.4, 9.2, 1.9, mix(color, '#ffffff', 0.2), 1); });
        }, 11], [function (g) { g.p('M-5 -7h10l-1.6 7h-6.8z', '#8a4a2a'); g.l('M-3 -6.6l0.8 6M0 -6.6v6M3 -6.6l-0.8 6', '#b9784f', 0.5); g.e(0, -8.4, 6, 2.6, '#f7b6ca'); g.e(0, -11.4, 4.4, 2.2, '#fbd0dd'); g.e(0, -13.8, 2.6, 1.6, '#f7b6ca'); g.c(0, -16, 1.3, '#d1263f'); }, 14], [function (g) {
            g.p('M-2 -3l-9 3h22l-9 -3z', '#e9e4da'); g.e(0, -3.4, 11, 1.4, '#ffffff'); [[-7, -5], [-2.4, -5], [2.4, -5], [7, -5], [-4.6, -8.4], [0, -8.4], [4.6, -8.4], [-2.3, -11.6], [2.3, -11.6]].forEach(function (k) { g.p('M' + (k[0] - 2.4) + ' ' + (k[1] + 1.4) + 'q2.4 -5 4.8 0q-2.4 1.4 -4.8 0z', '#efd2a0', '#c99a57', 0.25); });
        }, 24]]
    });

    /* ---------- Grill and butcher ---------- */
    function skewer(g) { g.l('M-12 0h25', '#c9d1d6', 0.6); [['#8a3a22', -8], ['#d9402f', -4.4], ['#8a3a22', -0.8], ['#5f9a3f', 2.8], ['#8a3a22', 6.4]].forEach(function (k) { g.r(k[1] - 1.7, -1.9, 3.4, 3.8, k[0], 0.9); }); }
    trade({
        id: 'grill', group: 'food', color: '#8c1c1c', second: '#a5560d', paper: '#fdf5ee', ink: '#2f1713', head: '#ffffff', soft: '#ffc987',
        back: function (g, W, h, c, s) {
            wall(g, W, h, '#241a1a', '#43201c'); kit.glow(g.ctx, W / 2, h * 0.72, h * 0.75, '#ff8a2a', 0.55);
            const noise = kit.random(17); for (let i = 0; i < 46; i++) g.c(noise() * W, h * (0.3 + noise() * 0.5), 0.2 + noise() * 0.4 * s, 'rgba(255,170,70,' + (0.3 + noise() * 0.6) + ')');
            counter(g, W, h, 0.92, '#5b3620', '#9a6236');
        },
        middle: [function (g) {
            g.p('M-19 -14c-2 -5 2 -6 1 -11c4 2 3.4 5 5.6 6.4c-0.4 -4.4 3 -6 2.4 -10c5 3 4 7.6 6 9.4c0.6 -4 3 -5.6 2.6 -10c5 3.4 4.6 7.6 6.4 10c0.4 -3 2.4 -4.6 2.4 -7.6c4 3 3.4 6 4.6 8c0.8 -1.8 2 -2.6 2.6 -4.4c2.6 3 2 6.4 1.4 9.2z', '#f0762a'); g.p('M-14 -14c-1 -3.4 1.6 -4 1.4 -7c3 2 2.4 4 4.4 5.4c0 -3 2 -4.4 2.4 -7c3 2.6 2.6 5 4.4 7c0.8 -2.4 2.4 -3.4 2.8 -6c3 2.8 2.4 5 3.8 7.6z', '#ffd35a');
            [-9, 2, 13].forEach(function (x, i) { g.at(x - 2, -16.4, 0.9, skewer, false, i % 2 ? 0.04 : -0.04); }); g.r(-23, -14.6, 46, 1.4, '#c9d1d6', 0.5); g.p('M-21 -13.4h42c-1 6 -6 8 -12 8h-18c-6 0 -11 -2 -12 -8z', '#2d2f33'); for (let i = -4; i <= 4; i++) g.c(i * 4, -10, 0.8, '#f0762a'); g.l('M-12 -5.6l-4 5.6M12 -5.6l4 5.6M0 -5.6v5.6', '#4b4f55', 1.3);
        }, 48],
        sides: [[function (g) { g.r(-12, -1.8, 24, 1.8, wood, 0.8); g.p('M-9 -2c-2 -6 3 -8.6 8 -7.6c4 0.8 5 -1 8 0.6c3.4 2 2 7 -1 7z', '#c4453a'); g.p('M-9 -2c-1.6 -5 2 -7.6 6 -7.4c-3 1.4 -4.4 4 -3.4 7.4z', '#f3ded0'); g.c(4, -5.4, 1.4, '#f6ece2'); }, 25], [function (g) { g.p('M-9 -6h18c0 4 -3 6 -6 6h-6c-3 0 -6 -2 -6 -6z', '#f4efe6'); [['#6fb23f', -5], ['#d9402f', -1.6], ['#8cc653', 2], ['#d9402f', 5.4], ['#6fb23f', 0]].forEach(function (k, i) { g.e(k[1], -7 - (i === 4 ? 2 : 0), 3, 1.8, k[0], i * 0.5); }); }, 20], [sauce('#c92a20'), 9], [function (g) { g.at(0, -2, 0.9, skewer); g.at(0, -6, 0.9, skewer); g.e(0, -0.6, 13, 0.9, '#f4efe6'); }, 27], [bread, 21], [function (g) { g.p('M-5 0v-16c0 -7 3.6 -10 4.4 -10v26z', '#dfe5e8'); g.r(-5.2, -6, 4.8, 6, '#5b3620', 0.8); g.r(3, -7, 2.4, 7, '#5b3620', 0.8); g.l('M4.2 -7v-9M2.2 -24v6q2 3 4 0v-6M4.2 -24v7', '#dfe5e8', 0.9); }, 13]]
    });

    /* ---------- Juice and ice cream ---------- */
    function drink(color, top, garnish) {
        return function (g) {
            g.l('M1 -14l4 -13', '#ffffff', 1.4); g.l('M1 -14l4 -13', '#e24a6a', 0.7); g.p('M-5.4 -20h10.8l-1.6 20h-7.6z', 'rgba(255,255,255,.8)'); g.p('M-4.9 -16.6h9.8l-1.3 15.6h-7.2z', color); g.p('M-5 -17.6h10l-0.2 2.2h-9.6z', top); g.r(-3.4, -15, 1, 12, 'rgba(255,255,255,.35)', 0.5); g.l('M-5.4 -20h10.8l-1.6 20h-7.6z', 'rgba(120,120,120,.35)', 0.25);
            if (garnish) { g.c(-5.2, -20, 3.2, '#f59a1b'); g.c(-5.2, -20, 2.6, '#ffd07a'); for (let i = 0; i < 3; i++) g.l('M' + (-5.2 - Math.cos(i * 1.05) * 2.4) + ' ' + (-20 - Math.sin(i * 1.05) * 2.4) + 'L' + (-5.2 + Math.cos(i * 1.05) * 2.4) + ' ' + (-20 + Math.sin(i * 1.05) * 2.4), '#f59a1b', 0.3); }
        };
    }
    function orange(g) { [[-5, -4.2], [5, -4.2], [0, -11]].forEach(function (k) { g.c(k[0], k[1], 4.4, '#f28c1c'); g.c(k[0] - 1.4, k[1] - 1.5, 1.1, 'rgba(255,255,255,.35)'); }); g.p('M0 -15q3.4 -3.4 6 -0.8q-3 2 -6 0.8z', '#4f9a47'); }
    function cone(g) { g.p('M-4.2 -14h8.4l-4.2 14z', '#dca25a'); g.l('M-3.4 -11.4l5 5.6M-1 -13.6l3.6 4M3.4 -11.4l-5 5.6M1 -13.6l-3.6 4', '#b97c38', 0.35); g.c(-2.6, -16, 3.6, '#f7b1c6'); g.c(2.8, -16, 3.6, '#fff0cf'); g.c(0, -20.4, 3.6, '#a5dcc2'); g.c(0.6, -24.4, 1.2, '#d1263f'); }
    trade({
        id: 'juice', group: 'food', color: '#ea7414', second: '#3f9a4b', paper: '#fffaf0', ink: '#40240c', low: true, edge: 'wave',
        back: function (g, W, h) { g.r(0, h * 0.92, W, h, '#8cc653'); g.r(0, h * 0.92, W, 0.7, '#b9e08a'); },
        middle: [function (g) {
            g.p('M-8.4 -28h16.8l-2 17h-12.8z', 'rgba(255,255,255,.75)', '#c9ced2', 0.3); g.p('M-7.6 -23h15.2l-1.3 11.6h-12.6z', '#f7a325'); g.r(-8.8, -30, 17.6, 2.4, dark, 0.8); [[-3, -20, '#ffd07a'], [3, -17, '#ffd07a'], [0, -14.4, '#ef6a4a']].forEach(function (k) { g.c(k[0], k[1], 1.7, k[2]); }); g.l('M8 -26c5.4 0 4.6 10 -1.4 10', '#c9ced2', 1.3); g.p('M-8 -11h16l2.4 11h-20.8z', '#e9ecee'); g.c(0, -5, 2.4, '#ea7414'); g.c(-6, -5, 0.9, dark); g.c(6, -5, 0.9, dark);
        }, 24],
        sides: [[drink('#f7961e', '#ffc45e', true), 15], [cone, 12], [orange, 20], [drink('#8fbf5a', '#dff0b8'), 13], [function (g) {
            g.e(0, -8, 5.8, 8, '#dfa032'); for (let i = -2; i <= 2; i++) { g.l('M' + (i * 2.6 - 3) + ' -14l6 12M' + (i * 2.6 + 3) + ' -14l-6 12', 'rgba(130,80,10,.4)', 0.35); } [[-5, -21, -0.6], [5, -21, 0.6], [-2.6, -24, -0.3], [2.6, -24, 0.3], [0, -25.6, 0]].forEach(function (l) { g.e(l[0] * 0.7, l[1], 1.5, 5, '#3f9a4b', l[2]); });
        }, 14], [function (g) { g.p('M-11 -4c2 6 20 6 22 0z', '#3f9a4b'); g.p('M-10 -4.4c2 4.8 18 4.8 20 0z', '#f2f6df'); g.p('M-9 -4.6l9 -17l9 17c-3 3.4 -15 3.4 -18 0z', '#ef4f5a'); [[-3, -8], [2, -11], [4, -6], [-1, -14], [0, -5.4]].forEach(function (k) { g.e(k[0], k[1], 0.5, 0.85, '#3a1b1b'); }); }, 24], [drink('#e2566f', '#f9c2cd'), 13], [function (g) { g.r(-0.9, -7, 1.8, 7, '#e7c08a', 0.6); g.r(-4.4, -24, 8.8, 18, '#e2566f', 4); g.r(-4.4, -14, 8.8, 8, '#ffd34a', 1); g.r(-2.6, -21.6, 1.1, 12, 'rgba(255,255,255,.35)', 0.5); }, 11]]
    });

    /* ---------- Sushi and Asian food ---------- */
    function maki(x, y, core, k) { return function (g) { g.at(x, y, k || 1, function () { g.r(-4, -6.4, 8, 6.4, '#1f3a34', 0.6); g.e(0, -6.4, 4, 1.7, '#1f3a34'); g.e(0, -6.5, 3.4, 1.35, '#ffffff'); g.e(0, -6.5, 1.7, 0.75, core); }); }; }
    function nigiri(color) { return function (g) { g.r(-7, -4, 14, 4, '#ffffff', 1.8); g.p('M-8 -3.6c0 -4.6 3 -6 8 -6s8 1.4 8 6c-3 -1.4 -13 -1.4 -16 0z', color); g.l('M-4 -8.8l-1.4 4M0 -9.4l-1 5M4 -8.8l-0.4 4', 'rgba(255,255,255,.6)', 0.6); }; }
    trade({
        id: 'sushi', group: 'food', color: '#b3202a', second: '#2c5b50', paper: '#fdf8f2', ink: '#2b1c1c', head: '#7d1019', soft: '#b3202a',
        back: function (g, W, h, c, s) {
            wall(g, W, h, '#fbeee2', '#f6dccb'); g.c(W / 2, h * 0.76, 17.5 * s, '#e25745');
            [0, 1].forEach(function (m) { g.at(m ? W : 0, 0, 1, function () { g.l('M-2 ' + h * 0.6 + 'q' + 14 * s + ' ' + -6 * s + ' ' + 30 * s + ' ' + -3 * s + 'M' + 10 * s + ' ' + (h * 0.6 - 4 * s) + 'q' + 6 * s + ' ' + -7 * s + ' ' + 13 * s + ' ' + -8 * s, '#6d4433', 0.9 * s); [[6, -2], [14, -5], [22, -5], [28, -3], [16, -10], [22, -12], [10, -1]].forEach(function (f) { for (let i = 0; i < 5; i++) g.c(f[0] * s + Math.cos(i * 1.257) * 1.3 * s, h * 0.6 + f[1] * s + Math.sin(i * 1.257) * 1.3 * s, 1.05 * s, '#f4a3b5'); g.c(f[0] * s, h * 0.6 + f[1] * s, 0.6 * s, '#fff2cc'); }); }, Boolean(m)); });
            counter(g, W, h, 0.92, '#3a2420', '#a5302a');
        },
        middle: [function (g) {
            g.l('M8 -14l9 -13M10 -13l9.6 -12', '#7a3f1c', 1); g.p('M-14 -13h28c0 8 -5 13 -9 13h-10c-4 0 -9 -5 -9 -13z', '#b3202a'); g.l('M-12.6 -8q12.6 4 25.2 0', '#ffd98a', 0.8); g.e(0, -13, 14, 2.6, '#f3e3c8'); g.e(0, -13, 12.4, 2, '#e0a24c'); g.l('M-10 -13q2 -1.6 4 0t4 0t4 0t4 0', '#fbeab8', 0.8); g.e(-5, -14.2, 3, 1.9, '#ffffff'); g.e(-5, -14.2, 1.4, 1, '#f7a325'); g.r(2, -18, 5, 5.4, '#1f3a34', 0.4); g.e(8.6, -13.8, 1.6, 0.8, '#5f9a3f'); g.steam(-1, -18, 8, 'rgba(255,255,255,.85)');
        }, 32],
        sides: [[function (g) { g.r(-13, -2, 26, 2, wood, 0.6); g.r(-10, 0, 2, 0.1, wood); [[-8, '#f2805a'], [0, '#5f9a3f'], [8, '#f7c23c']].forEach(function (k) { maki(k[0], -2, k[1])(g); }); }, 27], [nigiri('#f2805a'), 17], [function (g) { g.p('M-4 0c-0.6 0 -1 -0.6 -1 -1.4l1.4 -11h7.2l1.4 11c0 0.8 -0.4 1.4 -1 1.4z', '#3b1d16'); g.r(-3, -15.4, 6, 3.4, '#c8352a', 0.8); g.r(-4, -8, 8, 4.6, '#f6ead6', 0.4); }, 11], [function (g) { maki(-5, 0, '#f7c23c')(g); maki(5, 0, '#f2805a')(g); maki(0, -7.6, '#5f9a3f')(g); }, 19], [function (g) { g.p('M-6.6 0l-1.6 -13h16.4l-1.6 13z', '#ffffff'); g.p('M-8.2 -13l2.6 -4h11.2l2.6 4z', '#f1ece4'); g.l('M-6 -16.6q6 -8 12 0', '#9aa3a8', 0.6); g.c(0, -6.4, 3, '#b3202a'); g.l('M4 -16l4 -9M6 -16l3.6 -8', '#7a3f1c', 0.9); }, 18], [nigiri('#f7b0a0'), 17]]
    });

    // Any restaurant: a silver dish cover, a set table
    trade({
        id: 'restaurant', group: 'food', color: '#7a1f2b', second: '#9a6b1e', paper: '#fdf9f3', ink: '#33211d', head: '#ffffff', soft: '#f0cf8c', mainWall: true,
        back: function (g, W, h, c, s) {
            g.r(0, 0, W, h, kit.gradient(g.ctx, 0, 0, 0, h, [[0, mix(c.main, '#000000', 0.42)], [1, mix(c.main, '#000000', 0.06)]]));
            const n = Math.round(W / (30 * s)) | 1, w = W / n;
            for (let i = 0; i < n; i++) { const x = (i + 0.5) * w; g.r(x - 0.15, h * 0.42, 0.3, h * 0.1, 'rgba(240,207,140,.7)'); g.p('M' + (x - 3.4 * s) + ' ' + h * 0.555 + 'q' + 3.4 * s + ' ' + -5.4 * s + ' ' + 6.8 * s + ' 0z', '#d9ab42'); kit.glow(g.ctx, x, h * 0.58, 13 * s, '#ffdf9a', 0.5); }
            g.r(0, h * 0.9, W, h, '#fbf6ee'); g.r(0, h * 0.9, W, 0.8, '#ffffff'); for (let x = 0; x < W; x += 8 * s) g.p('M' + x + ' ' + h * 0.93 + 'q' + 4 * s + ' ' + h * 0.05 + ' ' + 8 * s + ' 0', 'rgba(122,31,43,.08)');
        },
        base: 0.9,
        middle: [function (g) { g.e(0, -1, 19, 1.4, '#c3ccd3'); g.p('M-17 -2.4a17 16 0 0 1 34 0z', '#dfe5e9'); g.p('M4 -17.6a17 16 0 0 1 13 15.2h-6c0 -7 -3 -12 -7 -15.2z', 'rgba(60,80,95,.18)'); g.p('M-12.6 -6c1 -5 4 -8.4 8 -10l1 1.4c-3.4 1.8 -6 4.8 -7 8.8z', 'rgba(255,255,255,.8)'); g.r(-18, -3, 36, 1.4, '#aab4bc', 0.7); g.c(0, -20, 1.9, '#d9ab42'); g.r(-0.7, -19, 1.4, 1.6, '#aab4bc'); g.steam(-6, -21, 7, 'rgba(255,255,255,.35)'); g.steam(6, -21, 7, 'rgba(255,255,255,.35)'); }, 40],
        sides: [[function (g) { g.l('M-5 0v-13', '#cfd6db', 1.2); g.p('M-7.6 -22h1v5.4h1v-5.4h1.2v5.4h1v-5.4h1c0.4 4.6 0.2 8.8 -2.6 9.6c-2.8 -0.8 -3 -5 -2.6 -9.6z', '#cfd6db'); g.p('M4.4 0v-22c3.4 1.6 4.4 8 2.6 12.6h-1.2v9.4z', '#cfd6db'); g.e(0, -0.6, 3.4, 0.6, '#ffffff'); }, 16], [function (g) { g.p('M-3.6 -19h7.2l-0.5 7c-0.3 2 -1.6 3 -3.1 3s-2.8 -1 -3.1 -3z', 'rgba(255,255,255,.75)'); g.p('M-3.3 -15.4h6.6l-0.3 3.4c-0.3 2 -1.5 2.8 -3 2.8s-2.7 -0.8 -3 -2.8z', '#e88a3a'); g.r(-0.4, -9.4, 0.8, 8.6, 'rgba(255,255,255,.8)'); g.e(0, -0.6, 3, 0.7, 'rgba(255,255,255,.85)'); g.c(3.2, -19, 1.7, '#f6c343'); }, 9], [function (g) { g.r(-1.1, -13, 2.2, 10, '#fdf6e4', 0.4); g.p('M-4.6 0c0 -2 2 -3 4.6 -3s4.6 1 4.6 3z', '#d9ab42'); g.e(0, -15.4, 1.1, 2.3, '#ffb52e'); g.e(0, -14.8, 0.5, 1.2, '#fff2b8'); kit.glow(g.ctx, 0, -15, 9, '#ffcf6b', 0.55); }, 11], [function (g) { g.e(0, -1, 11, 1.3, '#ffffff'); g.p('M-9 -1.8c0 -3 4 -5 9 -5s9 2 9 5z', '#5f9a3f'); g.c(-4, -5.6, 2, '#e2432f'); g.c(2, -6.6, 2, '#e2432f'); g.c(5.6, -4.6, 1.7, '#f0b323'); g.e(-1, -7.6, 3, 1.2, '#84bf52', -0.4); }, 23], [function (g) { g.p('M-3.6 -9h7.2l-1 9h-5.2z', '#ffffff'); [[-3, -14, '#e2658a'], [0, -17, '#f4b8c8'], [3, -14, '#e2658a']].forEach(function (f) { g.l('M0 -8L' + f[0] + ' ' + f[1], '#5f9a3f', 0.6); for (let i = 0; i < 5; i++) g.c(f[0] + Math.cos(i * 1.257) * 1.5, f[1] + Math.sin(i * 1.257) * 1.5, 1.2, f[2]); g.c(f[0], f[1], 0.8, '#ffe08a'); }); }, 11]]
    });

    // Moroccan pastries, caterers, ice cream
    trade({
        id: 'pastry', group: 'food', color: '#b5476b', second: '#a5661b', paper: '#fff8f6', ink: '#472431', low: true, edge: 'arches',
        back: function (g, W, h) { g.r(0, h * 0.92, W, h, '#f0c9d3'); g.r(0, h * 0.92, W, 0.8, '#ffffff'); },
        middle: [function (g) { g.r(-1, -5, 2, 5, '#d9ab42'); g.e(0, -0.7, 7, 0.9, '#d9ab42'); g.r(-15, -6.4, 30, 1.6, '#e9c46a', 0.8); [[11, 8, '#fbe3ea'], [8, 7, '#f4a9c0'], [5, 6, '#fbe3ea']].reduce(function (y, l) { g.r(-l[0], y - l[1], l[0] * 2, l[1], l[2], 1); for (let x = -l[0] + 1.4; x < l[0]; x += 2.8) g.c(x, y - l[1] + 0.8, 1.4, '#ffffff'); return y - l[1]; }, -6.4); g.c(0, -28.6, 1.9, '#d1263f'); g.l('M0 -30q0.4 -1.6 1.8 -2', '#4f9a47', 0.5); }, 31],
        sides: [[function (g) { g.p('M-12 -4h24l-3 4h-18z', '#2458a6'); g.r(-12.6, -5, 25.2, 1.4, '#ffffff', 0.6); for (let i = -2; i <= 2; i++) g.star(i * 4, -2.2, 0.9, '#ffffff'); [[-7, -6], [0, -6], [7, -6], [-3.6, -9.4], [3.6, -9.4], [0, -12.8]].forEach(function (p) { g.p('M' + (p[0] - 3.8) + ' ' + p[1] + 'c0.6 -4.4 7 -4.4 7.6 0c-2 -1.8 -5.6 -1.8 -7.6 0z', '#e6b56e'); g.p('M' + (p[0] - 3.8) + ' ' + p[1] + 'c2 -1.8 5.6 -1.8 7.6 0q-3.8 1.6 -7.6 0z', '#cf9548'); }); }, 27], [function (g) { [[-4, -3.6, '#c96a1c'], [4, -3.6, '#c96a1c'], [0, -9, '#d97f2a']].forEach(function (f) { for (let i = 0; i < 6; i++) { const a = i * 1.047; g.ctx.beginPath(); g.ctx.ellipse(f[0] + Math.cos(a) * 1.9, f[1] + Math.sin(a) * 1.9, 2, 1.1, a, 0, 7); g.ctx.lineWidth = 0.9; g.ctx.strokeStyle = f[2]; g.ctx.stroke(); } [[0, 0], [1.6, 1], [-1.4, 1.2], [0.6, -1.6]].forEach(function (d) { g.c(f[0] + d[0], f[1] + d[1], 0.3, '#fff3d6'); }); }); }, 18], [function (g) { g.p('M-4.4 -12.6h8.8l-4.4 12.6z', '#e0a860'); g.l('M-3 -8.6l4.6 -4M-1.6 -4.6l5 -5M3 -8.6l-4.6 -4M1.6 -4.6l-5 -5', '#b97a35', 0.4); g.c(-2.6, -14.6, 3.3, '#f7b6c9'); g.c(2.6, -14.6, 3.3, '#fff3d6'); g.c(0, -18.6, 3.3, '#8a4f2a'); g.c(0, -21.8, 1, '#d1263f'); }, 13], [function (g) { g.p('M-5 -7h10l-1.4 7h-7.2z', '#d9ab42'); g.l('M-2.4 -6.6l0.6 6.2M0 -6.6v6.2M2.4 -6.6l-0.6 6.2', '#a87c20', 0.4); g.p('M-6 -7c-1 -3 1.4 -4 2 -4c0 -3 2.4 -3.6 4 -5.4c1.6 1.8 4 2.4 4 5.4c0.6 0 3 1 2 4z', '#f4a9c0'); g.c(0, -16.6, 1.4, '#d1263f'); }, 14], [function (g) { g.p('M-8 0c-2 0 -3 -2 -2 -3.4l1.4 -1.6h17.2l1.4 1.6c1 1.4 0 3.4 -2 3.4z', '#b5476b'); [[-5.4, '#f0c27a'], [0, '#9fcf7a'], [5.4, '#f4a9c0']].forEach(function (m) { g.r(m[0] - 2.5, -7, 5, 2, m[1], 1); g.r(m[0] - 2.2, -8.2, 4.4, 1.3, '#fff8ec'); g.r(m[0] - 2.5, -10.8, 5, 2.7, m[1], 1.3); }); }, 22]]
    });
}());
