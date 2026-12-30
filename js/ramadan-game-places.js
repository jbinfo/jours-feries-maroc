/* The 30 streets of the Ramadan sparks game: a trip around Morocco, one place each night.
   Everything is drawn in code with the tools of js/ramadan-game-art.js; names and short texts: _data/ramadan_game.yml (places).
   Each place says what is far away (back), what closes the street (end), how the houses look and what stands in front. */
(function () {
    'use strict';

    const art = window.RamadanGameArt, tools = art.tools, H = art.H, GROUND = art.GROUND, TAU = Math.PI * 2, mix = art.mix;
    const shape = tools.shape, rect = tools.rect, disc = tools.disc, arch = tools.arch, star = art.star;
    const SKIES = {
        night: ['#050a26', '#1b2357', '#4a3a74'], purple: ['#070820', '#231b52', '#6b3a6e'], sea: ['#03101f', '#0d3350', '#2f6278'],
        red: ['#0a0719', '#2b1642', '#7a3b52'], cold: ['#040b1c', '#14284f', '#4f6796'], sand: ['#0b0820', '#33204a', '#8a5148'], green: ['#04121c', '#103a44', '#3d6b62']
    };

    /* ---------- Things that can be drawn far away. p holds the canvas, the sizes and the colours of the moment ---------- */
    // Runs a drawing at a place, larger or smaller, turned to the left or not
    function at(p, x, y, size, draw, flip) { p.ctx.save(); p.ctx.translate(x, y); p.ctx.scale(flip ? -size : size, size); draw(p.ctx); p.ctx.restore(); }
    // The same thing several times on a wide screen, once on a phone
    function along(p, every, draw) { const count = Math.max(1, Math.round(p.inner / every)); for (let i = 0; i < count; i++) draw(p.side + p.inner * (i + 0.5) / count, i, count); }

    function skyline(p, colors, set) {
        const o = Object.assign({ top: [520, 610], wide: [46, 96], roof: 'flat', lit: 0.5 }, set), next = p.next;
        for (let x = -20; x < p.W + 20;) {
            const w = next.between(o.wide[0], o.wide[1]), top = next.between(o.top[0], o.top[1]), color = p.far(next.pick(colors));
            rect(p.ctx, x, top, w + 1, H - top, color);
            rect(p.ctx, x + w * 0.8, top, w * 0.2, H - top, p.far(mix(colors[0], '#000000', 0.25)));
            if (o.roof === 'gable') shape(p.ctx, 'M' + (x - 4) + ' ' + (top + 1) + 'l' + (w / 2 + 4) + ' ' + -w * 0.62 + 'l' + (w / 2 + 4) + ' ' + w * 0.62 + 'z', p.far(o.cap || '#b5442f'));
            if (o.roof === 'tile') shape(p.ctx, 'M' + (x - 3) + ' ' + (top + 1) + 'l8 -12h' + (w - 10) + 'l8 12z', p.far(o.cap || '#2c8a63'));
            if (o.roof === 'dome' && next() > 0.5) { p.ctx.fillStyle = color; p.ctx.beginPath(); p.ctx.arc(x + w / 2, top + 2, w * 0.32, Math.PI, 0); p.ctx.fill(); }
            for (let i = 0; i < 3; i++) if (next() > 1 - o.lit) arch(p.ctx, x + 8 + i * w * 0.28, top + next.between(30, 58), 8, 14, next() > 0.4 || p.warm ? p.warm ? '#ffd98c' : '#f7b955' : '#8a6a6a');
            if (o.roof === 'flat' && next() > 0.65) { p.ctx.fillStyle = p.far('#d8d8e0'); p.ctx.beginPath(); p.ctx.ellipse(x + w * 0.4, top - 9, 10, 7, -0.6, 0, TAU); p.ctx.fill(); rect(p.ctx, x + w * 0.4, top - 6, 2, 8, p.far('#d8d8e0')); }
            x += w;
        }
    }
    function minaret(p, x, set) {
        const o = Object.assign({ foot: 660, h: 265, w: 42, color: '#c98f5a', tile: '#2c8a63' }, set), w = o.w, top = o.foot - o.h, color = p.far(o.color, 0.7), side = p.far(mix(o.color, '#000000', 0.28), 0.7);
        rect(p.ctx, x - w / 2, top, w, o.h, color);
        rect(p.ctx, x + w * 0.2, top, w * 0.3, o.h, side);
        rect(p.ctx, x - w / 2, top + 6, w, w * 0.18, p.far(o.tile, 0.62));
        for (let i = 0; i < 4; i++) rect(p.ctx, x - w / 2 + i * w * 0.27, top - w * 0.2, w * 0.17, w * 0.22, color);
        rect(p.ctx, x - w * 0.22, top - w * 0.9, w * 0.44, w * 0.92, color);
        disc(p.ctx, x, top - w * 0.92, w * 0.21, p.far(o.tile, 0.62));
        rect(p.ctx, x - 0.9, top - w * 1.65, 1.8, w * 0.6, color);
        [0, 0.18, 0.33].forEach(function (up, i) { disc(p.ctx, x, top - w * (1.27 + up), 3.4 - i * 0.8, p.far('#f0c04a', 0.5)); });
        arch(p.ctx, x - w * 0.14, top + w * 1.75, w * 0.28, w * 0.7, p.lamp);
        for (let i = 0; i < 3; i++) star(p.ctx, x - w * 0.28 + i * w * 0.28, top + w * 2.5, w * 0.1, side);
    }
    function mountains(p, y, height, color, snow) {
        const next = p.next, tops = [];
        let d = 'M-40 ' + H, x = -40;
        d += 'L-40 ' + (y - height * 0.3);
        while (x < p.W + 60) {
            const w = next.between(90, 170), top = y - height * next.between(0.55, 1);
            d += 'L' + (x + w * 0.5) + ' ' + top + 'L' + (x + w) + ' ' + (y - height * next.between(0.2, 0.45));
            tops.push([x + w * 0.5, top, w]);
            x += w;
        }
        shape(p.ctx, d + 'L' + (p.W + 80) + ' ' + H + 'z', p.far(color));
        if (snow) tops.forEach(function (at1) { const s = at1[2] * 0.2; shape(p.ctx, 'M' + at1[0] + ' ' + at1[1] + 'l' + s + ' ' + s * 1.3 + 'l' + -s * 0.45 + ' ' + -s * 0.25 + 'l' + -s * 0.4 + ' ' + s * 0.5 + 'l' + -s * 0.5 + ' ' + -s * 0.4 + 'l' + -s * 0.6 + ' ' + s * 0.15 + 'z', p.far('#ffffff', 0.45)); });
    }
    function hills(p, y, height, color) {
        let d = 'M-60 ' + H + 'L-60 ' + y;
        for (let x = -60; x < p.W + 60;) { const w = p.next.between(130, 260); d += 'q' + w / 2 + ' ' + -height * p.next.between(0.7, 1.5) + ' ' + w + ' 0'; x += w; }
        shape(p.ctx, d + 'V' + H + 'z', p.far(color));
    }
    function sea(p, from, color) {
        const water = p.ctx.createLinearGradient(0, from, 0, 822);
        water.addColorStop(0, p.far(color, 0.7));
        water.addColorStop(1, p.far(mix(color, '#06283a', 0.4), 0.78));
        rect(p.ctx, 0, from, p.W, 822 - from, water);
        for (let i = 0; i < p.W / 9; i++) { const y = from + 6 + p.next() * p.next() * 150, w = 8 + (y - from) * 0.25; rect(p.ctx, p.next() * p.W, y, w, 1.6, p.warm ? 'rgba(255,215,160,.35)' : 'rgba(150,190,240,.22)'); }
        // The path of the moon on the water
        for (let y = from + 4; y < 800; y += 9) { const w = 10 + (y - from) * 0.3 * p.next.between(0.5, 1); rect(p.ctx, p.mx - w / 2 + p.next.between(-6, 6), y, w, 2.2, 'rgba(255,240,200,' + (0.4 - (y - from) / 500).toFixed(2) + ')'); }
    }
    function boat(p, x, y, size, color, flip) {
        at(p, x, y, size, function (c) {
            rect(c, -2, -52, 3, 46, p.near('#8a5a34', 0.6));
            shape(c, 'M-1 -50L30 -14H-1zM-4 -44L-24 -14H-4z', null, p.near('#d8d8e0', 0.6), 1.2);
            shape(c, 'M-40 -12Q-34 8 -20 12H22Q36 8 44 -20Q30 -10 0 -10Q-24 -10 -40 -12z', p.near(color, 0.55));
            shape(c, 'M-40 -12Q-24 -10 0 -10Q30 -10 44 -20', null, p.near('#fff3da', 0.45), 3);
        }, flip);
    }
    function lighthouse(p, x, foot, h) {
        const beam = p.ctx.createLinearGradient(x, 0, x + 260, 0);
        beam.addColorStop(0, 'rgba(255,240,190,.34)');
        beam.addColorStop(1, 'rgba(255,240,190,0)');
        shape(p.ctx, 'M' + x + ' ' + (foot - h - 13) + 'l260 -46v72z', beam);
        shape(p.ctx, 'M' + (x - 17) + ' ' + foot + 'L' + (x - 10) + ' ' + (foot - h) + 'h20l7 ' + h + 'z', p.far('#ffffff', 0.55));
        [0.2, 0.55].forEach(function (up) { rect(p.ctx, x - 15 + up * 5, foot - h * up - h * 0.14, 30 - up * 10, h * 0.13, p.far('#c8452f', 0.5)); });
        rect(p.ctx, x - 13, foot - h - 4, 26, 5, p.far('#ffffff', 0.5));
        rect(p.ctx, x - 7, foot - h - 20, 14, 16, '#ffe493');
        shape(p.ctx, 'M' + (x - 10) + ' ' + (foot - h - 19) + 'l10 -12l10 12z', p.far('#c8452f', 0.5));
    }
    function fir(p, x, foot, h, snow) {
        rect(p.ctx, x - h * 0.03, foot - h * 0.16, h * 0.06, h * 0.17, p.near('#5a3a22'));
        [0, 1, 2, 3].forEach(function (i) {
            const y = foot - h * (0.12 + i * 0.21), w = h * (0.27 - i * 0.055), top = h * 0.32;
            shape(p.ctx, 'M' + (x - w) + ' ' + y + 'L' + x + ' ' + (y - top) + 'L' + (x + w) + ' ' + y + 'z', p.near(i % 2 ? '#2c6b46' : '#245a3c', 0.68));
            if (snow) shape(p.ctx, 'M' + (x - w * 0.55) + ' ' + (y - top * 0.42) + 'L' + x + ' ' + (y - top) + 'L' + (x + w * 0.55) + ' ' + (y - top * 0.42) + 'q' + -w * 0.25 + ' 7 ' + -w * 0.5 + ' 0t' + -w * 0.6 + ' 0z', p.near('#ffffff', 0.4));
        });
    }
    // Towers of earth, narrower at the top, with their patterns
    function earthTower(p, x, foot, w, h, color, paint) {
        const c = paint || p.far, top = foot - h, cut = w * 0.07;
        shape(p.ctx, 'M' + (x - w / 2) + ' ' + foot + 'L' + (x - w / 2 + cut) + ' ' + top + 'h' + (w - cut * 2) + 'L' + (x + w / 2) + ' ' + foot + 'z', c(color));
        shape(p.ctx, 'M' + (x + w / 2) + ' ' + foot + 'L' + (x + w / 2 - cut) + ' ' + top + 'h' + -w * 0.2 + 'V' + foot + 'z', c(mix(color, '#000000', 0.25)));
        [-1, 1].forEach(function (way) { shape(p.ctx, 'M' + (x + way * (w / 2 - cut)) + ' ' + (top + 2) + 'v-13l' + -way * w * 0.11 + ' 5v9z', c(color)); });
        rect(p.ctx, x - w * 0.07, top - 6, w * 0.14, 8, c(color));
        const dark = c(mix(color, '#1a0d08', 0.6));
        for (let i = 0; i < 4; i++) { rect(p.ctx, x - w * 0.31 + i * w * 0.17, top + h * 0.09, w * 0.09, w * 0.09, dark); shape(p.ctx, 'M' + (x - w * 0.27 + i * w * 0.17) + ' ' + (top + h * 0.09 + w * 0.16) + 'l' + w * 0.06 + ' ' + w * 0.09 + 'l' + -w * 0.06 + ' ' + w * 0.09 + 'l' + -w * 0.06 + ' ' + -w * 0.09 + 'z', dark); }
        rect(p.ctx, x - w * 0.09, top + h * 0.42, w * 0.16, w * 0.24, p.lamp);
    }
    function kasbah(p, x, foot, size, color, paint) {
        const c = paint || p.far;
        rect(p.ctx, x - size * 0.5, foot - size * 0.52, size, size * 0.52, c(mix(color, '#000000', 0.1)));
        for (let i = 0; i < 9; i++) shape(p.ctx, 'M' + (x - size * 0.45 + i * size * 0.105) + ' ' + (foot - size * 0.51) + 'l' + size * 0.03 + ' ' + -size * 0.05 + 'l' + size * 0.03 + ' ' + size * 0.05 + 'z', c(color));
        earthTower(p, x - size * 0.42, foot, size * 0.25, size * 0.86, color, paint);
        earthTower(p, x + size * 0.42, foot, size * 0.25, size * 0.78, color, paint);
        earthTower(p, x + size * 0.02, foot, size * 0.3, size * 0.98, mix(color, '#fff0d0', 0.08), paint);
    }
    function dunes(p, from) {
        [[from, 150, '#b8683c'], [from + 62, 118, '#cf7f45'], [from + 122, 78, '#dd9452']].forEach(function (row, n) {
            for (let x = -140 + n * 90; x < p.W + 160;) {
                const w = p.next.between(300, 460), h = row[1] * p.next.between(0.7, 1), y = row[0] + h * 0.75, peak = x + w * p.next.between(0.45, 0.62);
                shape(p.ctx, 'M' + x + ' ' + (y + 4) + 'Q' + (x + w * 0.3) + ' ' + (y - h * 0.15) + ' ' + peak + ' ' + (y - h) + 'Q' + (peak + w * 0.16) + ' ' + (y - h * 0.35) + ' ' + (x + w) + ' ' + (y + 4) + 'V' + 830 + 'H' + x + 'z', p.far(row[2], 0.72 - n * 0.03));
                shape(p.ctx, 'M' + peak + ' ' + (y - h) + 'Q' + (peak + w * 0.16) + ' ' + (y - h * 0.35) + ' ' + (x + w) + ' ' + (y + 4) + 'H' + (peak - w * 0.14) + 'Q' + (peak + w * 0.06) + ' ' + (y - h * 0.45) + ' ' + peak + ' ' + (y - h) + 'z', p.far(mix(row[2], '#3a1230', 0.42), 0.76));
                x += w * 0.62;
            }
        });
        rect(p.ctx, 0, from + 178, p.W, 200, p.far('#dd9452', 0.68));
    }
    function camel(p, x, foot, size, flip, color) {
        at(p, x, foot, size, function (c) {
            const skin = p.near(color || '#c98f5a', 0.6), dark = p.near('#8a5a34', 0.66);
            [[-22, -34], [22, -34]].forEach(function (leg) { rect(c, leg[0], leg[1], 5, 34, dark); });
            shape(c, 'M-34 -46Q-26 -62 -10 -60Q0 -84 12 -60Q28 -60 32 -48L28 -32Q0 -26 -28 -32z', skin);
            shape(c, 'M28 -48Q48 -40 48 -72', null, skin, 9);
            shape(c, 'M44 -78q10 -6 20 2q2 5 -4 6h-14z', skin);
            [[-28, -36], [16, -36]].forEach(function (leg) { rect(c, leg[0], leg[1], 6, 36, skin); });
            shape(c, 'M-34 -46q-6 8 -3 18', null, skin, 2.4);
            shape(c, 'M-12 -60Q0 -80 13 -60L16 -46H-14z', p.near('#c8452f', 0.55));
            shape(c, 'M-13 -52H15', null, p.near('#f3c24a', 0.5), 2.4);
        }, flip);
    }
    function tent(p, x, foot, w, color) {
        const h = w * 0.42, y = foot;
        shape(p.ctx, 'M' + (x - w / 2) + ' ' + y + 'L' + (x - w * 0.3) + ' ' + (y - h * 0.62) + 'Q' + x + ' ' + (y - h * 1.2) + ' ' + (x + w * 0.3) + ' ' + (y - h * 0.62) + 'L' + (x + w / 2) + ' ' + y + 'z', p.near(color, 0.62));
        for (let i = -2; i < 3; i++) shape(p.ctx, 'M' + (x + i * w * 0.115) + ' ' + (y - h * (0.88 - Math.abs(i) * 0.1)) + 'L' + (x + i * w * 0.2) + ' ' + y, null, p.near(i % 2 ? '#c8452f' : '#f0dcb4', 0.55), 3);
        shape(p.ctx, 'M' + (x - w * 0.09) + ' ' + y + 'L' + x + ' ' + (y - h * 0.62) + 'L' + (x + w * 0.09) + ' ' + y + 'z', p.lamp);
    }
    function columns(p, x, foot, h, count, gap, paint) {
        const c = paint || p.far;
        for (let i = 0; i < count; i++) {
            const left = x + i * gap, tall = h * (p.next() > 0.7 ? 0.55 : 1);
            rect(p.ctx, left - 6, foot - tall, 12, tall, c('#d8c4a0', 0.62));
            rect(p.ctx, left + 2, foot - tall, 4, tall, c('#8a7458', 0.66));
            rect(p.ctx, left - 10, foot - 7, 20, 8, c('#d8c4a0', 0.6));
            if (tall === h) shape(p.ctx, 'M' + (left - 11) + ' ' + (foot - tall - 9) + 'h22l-4 10h-14z', c('#d8c4a0', 0.56));
        }
    }
    function stork(p, x, y, size, flip) {
        at(p, x, y, size, function (c) {
            shape(c, 'M-22 0q22 14 44 0l-5 -7h-34z', p.near('#7a5a34', 0.6));
            shape(c, 'M-2 -8v-14M4 -8v-14', null, p.near('#e0573a', 0.45), 2);
            shape(c, 'M-20 -24Q-4 -40 12 -30Q18 -34 16 -46L20 -48Q26 -30 10 -20Q-6 -16 -20 -24z', p.near('#ffffff', 0.4));
            shape(c, 'M-22 -23l14 -5l4 8z', p.near('#22242c', 0.6));
            disc(c, 18, -49, 4.6, p.near('#ffffff', 0.4));
            shape(c, 'M21 -49l20 5', null, p.near('#e0573a', 0.4), 2.6);
        }, flip);
    }
    function wheel(p, x, y, r, fair) {
        const c = p.ctx, wood = fair ? p.far('#dfe4ff', 0.45) : p.far('#8a5a34', 0.5);
        c.strokeStyle = wood; c.lineWidth = fair ? 3 : 6;
        [r, r * 0.8].forEach(function (size) { c.beginPath(); c.arc(x, y, size, 0, TAU); c.stroke(); });
        c.lineWidth = fair ? 1.6 : 3.4;
        for (let i = 0; i < 12; i++) {
            const a = i * TAU / 12, ex = x + Math.cos(a) * r, ey = y + Math.sin(a) * r;
            c.beginPath(); c.moveTo(x, y); c.lineTo(ex, ey); c.stroke();
            if (fair) disc(c, ex, ey, r * 0.085, ['#ffb52e', '#ff5a3c', '#35c98a', '#3f9dff', '#ff6fae', '#b07bff'][i % 6]);
            else { c.save(); c.translate(ex, ey); c.rotate(a); rect(c, -3, -9, 9, 18, wood); c.restore(); }
        }
        disc(c, x, y, r * 0.1, wood);
        if (fair) shape(c, 'M' + x + ' ' + y + 'L' + (x - r * 0.5) + ' ' + (y + r * 1.25) + 'M' + x + ' ' + y + 'L' + (x + r * 0.5) + ' ' + (y + r * 1.25), null, wood, 4);
    }
    function kite(p, x, y, size, color) {
        shape(p.ctx, 'M' + (x - size) + ' ' + y + 'Q' + x + ' ' + (y - size * 0.95) + ' ' + (x + size) + ' ' + y + 'Q' + x + ' ' + (y - size * 0.36) + ' ' + (x - size) + ' ' + y + 'z', p.far(color, 0.35));
        shape(p.ctx, 'M' + (x - size) + ' ' + y + 'L' + (x + size * 0.3) + ' 690M' + (x + size) + ' ' + y + 'L' + (x + size * 0.3) + ' 690', null, 'rgba(220,225,255,.16)', 1);
    }
    function boulders(p, foot, size, color) {
        for (let x = -30; x < p.W + 40;) {
            const r = size * p.next.between(0.45, 1), up = p.next.between(0.5, 1.15);
            [[0, 1], [r * 0.5, 0.62]].forEach(function (part, i) {
                const y = foot - (i ? r * 1.1 * up : 0), w = r * part[1];
                p.ctx.fillStyle = p.far(i ? mix(color, '#fff0e0', 0.12) : color, 0.68);
                p.ctx.beginPath(); p.ctx.ellipse(x + part[0], y - w * 0.6, w, w * 0.8 * up, p.next.between(-0.25, 0.25), 0, TAU); p.ctx.fill();
                p.ctx.fillStyle = p.far(mix(color, '#3a1230', 0.45), 0.74);
                p.ctx.beginPath(); p.ctx.ellipse(x + part[0] + w * 0.32, y - w * 0.4, w * 0.6, w * 0.55 * up, 0, 0, TAU); p.ctx.fill();
            });
            x += r * 1.25;
        }
    }
    function tree(p, x, foot, h, leaf, flower) {
        shape(p.ctx, 'M' + x + ' ' + foot + 'q' + h * 0.05 + ' ' + -h * 0.25 + ' ' + -h * 0.02 + ' ' + -h * 0.45 + 'm0 ' + h * 0.08 + 'q' + h * 0.12 + ' ' + -h * 0.08 + ' ' + h * 0.2 + ' ' + -h * 0.2 + 'm' + -h * 0.2 + ' ' + h * 0.22 + 'q' + -h * 0.12 + ' ' + -h * 0.08 + ' ' + -h * 0.2 + ' ' + -h * 0.2, null, p.near('#6b4a30', 0.66), h * 0.055);
        for (let i = 0; i < 14; i++) { const a = p.next() * TAU, r = Math.sqrt(p.next()) * h * 0.32; disc(p.ctx, x + Math.cos(a) * r * 1.2, foot - h * 0.7 + Math.sin(a) * r * 0.75, h * p.next.between(0.09, 0.15), p.near(leaf, 0.62 + p.next() * 0.1)); }
        if (flower) for (let i = 0; i < 26; i++) { const a = p.next() * TAU, r = Math.sqrt(p.next()) * h * 0.36; disc(p.ctx, x + Math.cos(a) * r * 1.2, foot - h * 0.7 + Math.sin(a) * r * 0.75, h * 0.022, p.near(flower, 0.3)); }
    }
    function goat(p, x, y, size, flip) {
        at(p, x, y, size, function (c) {
            const skin = p.near('#2b2320', 0.3), pale = p.near('#e9dcc8', 0.45);
            [-9, -5, 7, 11].forEach(function (leg) { rect(c, leg, -9, 2.6, 10, skin); });
            shape(c, 'M-13 -20Q0 -25 13 -20L14 -9H-13z', skin);
            shape(c, 'M11 -20L18 -32l10 6l-3 5l-7 1l-4 9z', skin);
            shape(c, 'M19 -31q-1 -8 -7 -9M23 -30q1 -7 -3 -11', null, pale, 1.8);
            shape(c, 'M-13 -19l-5 -5', null, skin, 2.4);
        }, flip);
    }

    /* ---------- What closes the street ---------- */
    function wall(p, color, set) {
        const o = Object.assign({ top: 668, merlons: true, gate: true, band: true, door: '#5a2c18', tile: ['#1f7a6b', '#e0a02d', '#2660a8'] }, set), c = p.ctx, face = p.near(color), light = p.near(mix(color, '#fff0d0', 0.45), 0.66);
        rect(c, 0, o.top, p.W, 826 - o.top, face);
        if (o.merlons) for (let x = 4; x < p.W; x += 30) shape(c, 'M' + x + ' ' + (o.top + 2) + 'v-12h5v-6h10v6h5v12z', face);
        rect(c, 0, o.top + 22, p.W, 5, light);
        if (!o.gate) return;
        const x = p.gate;
        arch(c, x - 47, 822, 94, 142, light);
        arch(c, x - 38, 822, 76, 128, p.warm ? o.door : '#070920');
        if (o.band) for (let i = 0; i < 7; i++) star(c, x - 60 + i * 20, o.top + 12, 5, p.near(o.tile[i % o.tile.length], 0.5));
    }
    // A great gate, with tiles and sometimes a roof of green tiles
    function greatGate(p, x, w, h, color, tile, roof) {
        const c = p.ctx, foot = 822, top = foot - h, face = p.near(color, 0.7), light = p.near(mix(color, '#fff0d0', 0.45), 0.62);
        rect(c, x - w / 2, top, w, h, face);
        for (let i = 0; i * 26 < w; i++) shape(c, 'M' + (x - w / 2 + i * 26 + 2) + ' ' + (top + 1) + 'v-9h5v-6h10v6h5v9z', face);
        rect(c, x - w / 2 + 8, top + 12, w - 16, h - 12, p.near(tile, 0.6));
        for (let i = 0; i * 17 < w - 30; i++) for (let j = 0; j < Math.floor((h - 150) / 17); j++) star(c, x - w / 2 + 20 + i * 17, top + 24 + j * 17, 6, p.near((i + j) % 2 ? mix(tile, '#ffffff', 0.55) : '#e0a02d', 0.55));
        arch(c, x - w * 0.27, foot, w * 0.54, Math.min(h - 26, w * 0.86), light);
        arch(c, x - w * 0.22, foot, w * 0.44, Math.min(h - 40, w * 0.76), p.warm ? '#4a2416' : '#060818');
        [-1, 1].forEach(function (way) { rect(c, x + way * w * 0.4 - 6, top + h * 0.4, 12, h * 0.6, light); rect(c, x + way * w * 0.4 - 10, top + h * 0.38, 20, 9, light); });
        if (roof) shape(c, 'M' + (x - w * 0.6) + ' ' + (top + 2) + 'l' + w * 0.14 + ' -24h' + w * 0.92 + 'l' + w * 0.14 + ' 24z', p.near(roof, 0.55), p.near(mix(roof, '#ffffff', 0.4), 0.55), 2);
    }
    function arcade(p, color, top, dark) {
        rect(p.ctx, 0, top, p.W, 826 - top, p.near(color));
        rect(p.ctx, 0, top - 7, p.W, 9, p.near(mix(color, '#ffffff', 0.4), 0.64));
        const h = 806 - top;
        for (let x = p.cx % 74 - 74; x < p.W + 74; x += 74) { arch(p.ctx, x - 29, 822, 58, h, p.near(mix(color, '#ffffff', 0.4), 0.66)); arch(p.ctx, x - 24, 822, 48, h - 8, p.warm ? dark || '#5a3420' : '#080a22'); disc(p.ctx, x, 822 - h * 0.62, 4, p.lamp); }
    }
    function quay(p, color, top) {
        rect(p.ctx, 0, top, p.W, 826 - top, p.near(color));
        rect(p.ctx, 0, top, p.W, 6, p.near(mix(color, '#ffffff', 0.35), 0.62));
        for (let y = top + 24, n = 0; y < 820; y += 20, n++) for (let x = n % 2 ? -20 : 0; x < p.W; x += 46) rect(p.ctx, x, y, 44, 1.4, p.near('#000000', 0.55));
    }
    function rampart(p, color, top, cannons) {
        quay(p, color, top);
        for (let x = 10; x < p.W; x += 62) rect(p.ctx, x, top - 26, 40, 28, p.near(color));
        if (cannons) along(p, 330, function (x, i) { at(p, x + 40, top - 4, 1, function (c) { shape(c, 'M-34 -3Q-38 -14 -26 -15L30 -11V-3L-20 2z', p.near('#4d5a52', 0.42)); disc(c, -14, 4, 8, p.near('#6b4a30', 0.5)); }, i % 2); });
    }
    function ground(p, kind, color) {
        const c = p.ctx, floor = c.createLinearGradient(0, GROUND, 0, H);
        floor.addColorStop(0, p.near(color, 0.68));
        floor.addColorStop(1, p.near(mix(color, '#1a0d18', 0.45), 0.82));
        rect(c, 0, GROUND, p.W, H - GROUND, floor);
        const line = p.warm ? mix(color, '#2a0f08', 0.5) : mix(color, '#141a4c', 0.62);
        c.strokeStyle = line; c.lineWidth = 1.4;
        c.beginPath();
        if (kind === 'stones') [832, 850, 875].forEach(function (y, row) {
            c.moveTo(0, y); c.lineTo(p.W, y);
            const step = 34 + row * 14, end = [850, 875, H][row];
            for (let x = p.cx % step - step - (row % 2) * step / 2; x < p.W + step; x += step) { c.moveTo(x + (x - p.cx) * 0.03, y); c.lineTo(x + (x - p.cx) * 0.09, end); }
        });
        if (kind === 'sand' || kind === 'snow') for (let i = 0; i < p.W / 34; i++) { const x = p.next() * p.W, y = p.next.between(832, 892), w = p.next.between(20, 60); c.moveTo(x, y); c.quadraticCurveTo(x + w / 2, y - 6, x + w, y); }
        if (kind === 'wet') for (let i = 0; i < p.W / 16; i++) { const x = p.next() * p.W, y = p.next.between(828, 896); c.moveTo(x, y); c.lineTo(x + p.next.between(12, 50), y); }
        c.stroke();
        if (kind === 'tiles') [[824, 14], [838, 18], [856, 24], [880, 32]].forEach(function (row, n) { for (let i = -1; i < p.W / row[1] + 1; i++) if ((i + n) % 2) rect(c, i * row[1] + (p.cx % row[1]), row[0], row[1], row[1] * 0.82, p.near(mix(color, '#ffffff', 0.5), 0.72)); });
        if (kind === 'wet') { const shine = c.createLinearGradient(0, GROUND, 0, H); shine.addColorStop(0, p.warm ? 'rgba(255,190,110,.35)' : 'rgba(140,170,255,.16)'); shine.addColorStop(1, 'rgba(255,255,255,0)'); rect(c, 0, GROUND, p.W, H - GROUND, shine); }
    }

    /* ---------- The two houses. The window stays at the same place: the neighbour lives there ---------- */
    function house(p, right, set) {
        const o = Object.assign({ style: 'merlon', color: '#c9713c', trim: null, door: '#1f6b57', frame: 'arch', band: null, top: 0 }, set), c = p.ctx, next = p.next, side = p.side;
        const x = right ? p.W - side : 0, top = (right ? next.between(250, 300) : next.between(270, 330)) + o.top, mid = x + side / 2;
        const face = p.near(o.color, 0.8), light = p.near(o.trim || mix(o.color, '#fff0d0', 0.5), 0.66), dark = p.near(mix(o.color, '#000000', 0.35), 0.84), roof = p.near(o.roof || '#b5442f', 0.6);
        if (o.style === 'kasbah') { shape(c, right ? 'M' + (x + 8) + ' ' + top + 'H' + (p.W + 4) + 'V' + H + 'H' + x + 'z' : 'M-4 ' + top + 'H' + (side - 8) + 'L' + side + ' ' + H + 'H-4z', face); } else rect(c, x, top, side, H - top, face);
        if (o.style === 'merlon' || o.style === 'kasbah') for (let i = 0; i < Math.ceil(side / 26); i++) shape(c, 'M' + (x + i * 26 + 3) + ' ' + (top + 1) + (o.style === 'kasbah' ? 'l10 -16l10 16z' : 'v-9h5v-6h10v6h5v9z'), face);
        if (o.style === 'flat') { rect(c, x - 5, top - 8, side + 10, 10, light); rect(c, x - 2, top + 8, side + 4, 3, dark); }
        if (o.style === 'deco') { [0, 14, 28].forEach(function (y, i) { rect(c, x - 6 + i * 2, top + y, side + 12 - i * 4, 6, light); }); [360, 520, 615].forEach(function (y) { rect(c, x, y, side, 4, light); }); rect(c, mid - side * 0.18, top - 34, side * 0.36, 36, face); rect(c, mid - side * 0.2, top - 38, side * 0.4, 6, light); }
        if (o.style === 'tile') { shape(c, 'M' + (x - 12) + ' ' + (top + 4) + 'l14 -30h' + (side - 4) + 'l14 30z', roof, p.near(mix(o.roof || '#2c8a63', '#ffffff', 0.35), 0.55), 1.6); for (let i = 1; i * 14 < side; i++) rect(c, x + i * 14, top - 24, 1.4, 26, dark); }
        if (o.style === 'gable') { shape(c, 'M' + (x - 20) + ' ' + (top + 14) + 'L' + mid + ' ' + (top - side * 0.85) + 'L' + (x + side + 20) + ' ' + (top + 14) + 'z', roof); if (o.snow) shape(c, 'M' + (x - 20) + ' ' + (top + 14) + 'L' + mid + ' ' + (top - side * 0.85) + 'L' + (x + side + 20) + ' ' + (top + 14) + 'l-10 2L' + mid + ' ' + (top - side * 0.58) + 'L' + (x - 10) + ' ' + (top + 16) + 'z', p.near('#ffffff', 0.35)); rect(c, mid + side * 0.16, top - side * 0.78, 14, 34, dark); }
        if (o.style === 'stone' || o.stones) for (let y = top + 14, n = 0; y < 820; y += 19, n++) for (let at1 = n % 2 ? 6 : 18; at1 < side; at1 += 34) rect(c, x + at1, y, 24, 1.6, dark);
        if (o.style === 'kasbah') for (let i = 0; i < 5; i++) { const w = side / 6.5; rect(c, x + w * 0.9 + i * w, top + 24, w * 0.5, w * 0.5, dark); shape(c, 'M' + (x + w * 1.15 + i * w) + ' ' + (top + 48) + 'l' + w * 0.33 + ' 12l' + -w * 0.33 + ' 12l' + -w * 0.33 + ' -12z', dark); }
        rect(c, right ? x : x + side - 6, top, 6, H - top, light);
        // Window with a balcony
        const w = Math.min(46, side * 0.5), y = 470, glass = p.warm ? '#3a1a10' : '#04050f';
        if (o.frame === 'arch') { arch(c, mid - w / 2 - 5, y + 5, w + 10, 84, light); arch(c, mid - w / 2, y, w, 74, glass); } else {
            rect(c, mid - w / 2 - 4, y - 74, w + 8, 78, light);
            rect(c, mid - w / 2, y - 70, w, 70, glass);
            [-1, 1].forEach(function (way) { const left = mid + way * (w / 2 + 4) - (way < 0 ? w * 0.36 : 0); rect(c, left, y - 74, w * 0.36, 78, p.near(o.door, 0.6)); for (let i = 0; i < 7; i++) rect(c, left + 2, y - 68 + i * 10, w * 0.36 - 4, 1.6, dark); });
        }
        for (let i = 1; i < 4; i++) rect(c, mid - w / 2 + i * w / 4 - 0.8, y - 62, 1.6, 62, light);
        rect(c, mid - w * 0.75, y, w * 1.5, 7, light);
        for (let i = 0; i < 6; i++) rect(c, mid - w * 0.7 + i * w * 0.27, y + 7, 2.4, 22, light);
        rect(c, mid - w * 0.75, y + 28, w * 1.5, 4, light);
        // Door with its nails
        const dw = Math.min(58, side * 0.62), leaf = p.near(o.door, 0.68);
        if (o.frame === 'arch') { arch(c, mid - dw / 2 - 7, GROUND + 2, dw + 14, 136, light); arch(c, mid - dw / 2, GROUND + 2, dw, 126, leaf); } else { rect(c, mid - dw / 2 - 6, 696, dw + 12, 126, light); rect(c, mid - dw / 2, 703, dw, 119, leaf); rect(c, mid - 0.8, 703, 1.6, 119, dark); }
        for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) disc(c, mid - dw * 0.34 + i * dw * 0.226, 742 + j * 16, 1.7, p.near('#f3c668', 0.6));
        disc(c, mid + dw * 0.26, 770, 4, p.near('#f3c668', 0.5));
        if (o.band) for (let i = 0; i * 14 < side; i++) rect(c, x + i * 14, 640, Math.min(12.6, side - i * 14), 12.6, p.near(o.band[i % o.band.length], 0.62));
        if (o.low) { rect(c, x, 700, side, 122, 'rgba(0,0,0,0)'); shape(c, 'M' + x + ' 684h' + side + 'v3h' + -side + 'z', p.near(o.low, 0.6)); [[x, mid - dw / 2 - 7], [mid + dw / 2 + 7, x + side]].forEach(function (part) { rect(c, part[0], 687, part[1] - part[0], 135, p.near(o.low, 0.66)); }); }
    }

    /* ---------- Things in the street, near the wall ---------- */
    function carpet(p, x, y, w, h, colors) {
        rect(p.ctx, x, y, w, h, p.near(colors[0], 0.58));
        rect(p.ctx, x + 4, y + 5, w - 8, h - 10, p.near(colors[1], 0.55));
        for (let i = 0; i < Math.floor(h / 24); i++) { const cy = y + 18 + i * 24; shape(p.ctx, 'M' + (x + w / 2) + ' ' + (cy - 10) + 'l' + w * 0.3 + ' 10l' + -w * 0.3 + ' 10l' + -w * 0.3 + ' -10z', p.near(colors[2], 0.5)); }
        for (let i = 0; i < w / 5; i++) rect(p.ctx, x + i * 5 + 1, y + h, 1.6, 7, p.near('#fff3da', 0.55));
    }
    function pot(p, x, foot, size, color, plant) {
        at(p, x, foot, size, function (c) {
            if (plant) { shape(c, 'M0 -26Q-16 -44 -20 -56M0 -26Q-2 -48 0 -64M0 -26Q16 -44 20 -54', null, p.near('#3f8a4a', 0.55), 4); [[-20, -58], [0, -66], [20, -56], [-9, -48], [10, -50]].forEach(function (f) { disc(c, f[0], f[1], 6, p.near(plant, 0.4)); }); }
            shape(c, 'M-15 -28H15L10 0H-10z', p.near(color, 0.5));
            rect(c, -17, -32, 34, 7, p.near(mix(color, '#ffffff', 0.25), 0.5));
        });
    }
    function jar(p, x, foot, size, color) {
        at(p, x, foot, size, function (c) {
            shape(c, 'M-8 -46H8L6 -38Q24 -26 14 0H-14Q-24 -26 -6 -38z', p.near(color, 0.5));
            shape(c, 'M-17 -20Q0 -13 17 -20M-15 -8Q0 -2 15 -8', null, p.near('#fff6e2', 0.42), 2.6);
        });
    }
    function plate(p, x, y, r, color) {
        disc(p.ctx, x, y, r, p.near('#fff6e2', 0.5));
        disc(p.ctx, x, y, r * 0.84, p.near(color, 0.5));
        star(p.ctx, x, y, r * 0.6, p.near('#fff6e2', 0.5));
        disc(p.ctx, x, y, r * 0.2, p.near('#e0a02d', 0.45));
    }
    function stall(p, x, foot, w, colors) {
        const c = p.ctx, top = foot - 104;
        [-1, 1].forEach(function (way) { rect(c, x + way * w * 0.46 - 2, top, 4, 104, p.near('#8a5a34', 0.6)); });
        for (let i = 0; i < 6; i++) shape(c, 'M' + (x - w / 2 + i * w / 6) + ' ' + top + 'h' + w / 6 + 'v18q' + -w / 12 + ' 12 ' + -w / 6 + ' 0z', p.near(i % 2 ? '#fff3da' : colors[0], 0.52));
        rect(c, x - w / 2, foot - 40, w, 40, p.near('#8a5a34', 0.7));
        for (let i = 0; i < 4; i++) shape(c, 'M' + (x - w * 0.46 + i * w * 0.235) + ' ' + (foot - 40) + 'l' + w * 0.11 + ' -26l' + w * 0.11 + ' 26z', p.near(colors[(i + 1) % colors.length], 0.4));
        disc(c, x, top + 30, 5, '#ffe493');
        const glow = c.createRadialGradient(x, top + 30, 2, x, top + 30, 70);
        glow.addColorStop(0, 'rgba(255,215,130,.4)'); glow.addColorStop(1, 'rgba(255,215,130,0)');
        rect(c, x - 70, top - 40, 140, 144, glow);
    }
    function lampPost(p, x, foot, h) {
        const c = p.ctx;
        rect(c, x - 2, foot - h, 4, h, p.near('#3c4279', 0.4));
        shape(c, 'M' + (x - 9) + ' ' + (foot - h) + 'h18l-4 -20h-10z', '#ffdf9a');
        const glow = c.createRadialGradient(x, foot - h - 10, 2, x, foot - h - 10, 62);
        glow.addColorStop(0, 'rgba(255,215,130,.42)'); glow.addColorStop(1, 'rgba(255,215,130,0)');
        rect(c, x - 62, foot - h - 72, 124, 124, glow);
    }
    function tram(p, x, foot, w, color) {
        const c = p.ctx, top = foot - 84;
        shape(c, 'M' + (x - w / 2) + ' ' + (foot - 8) + 'L' + (x - w / 2 + 8) + ' ' + (top + 26) + 'Q' + (x - w / 2 + 14) + ' ' + top + ' ' + (x - w / 2 + 40) + ' ' + top + 'H' + (x + w / 2 - 40) + 'Q' + (x + w / 2 - 14) + ' ' + top + ' ' + (x + w / 2 - 8) + ' ' + (top + 26) + 'L' + (x + w / 2) + ' ' + (foot - 8) + 'z', p.near('#f3f3f5', 0.5));
        rect(c, x - w / 2 + 4, foot - 30, w - 8, 16, p.near(color, 0.42));
        for (let i = 0; i < Math.floor((w - 40) / 40); i++) rect(c, x - w / 2 + 24 + i * 40, top + 16, 32, 28, p.warm ? '#ffe7b0' : '#d9b765');
        rect(c, x - w / 2, foot - 8, w, 4, p.near('#22242c', 0.5));
        shape(c, 'M' + x + ' ' + top + 'l-14 -16l28 -8', null, p.near('#9a9fb8', 0.5), 2);
        rect(c, 0, top - 25, p.W, 1.2, p.near('#9a9fb8', 0.6));
    }
    function mural(p, x, y, w, h, n) {
        const c = p.ctx, colors = [['#f3b32f', '#2f7f9e', '#e0573a'], ['#35a37c', '#fff3da', '#7a4f9a'], ['#e88aa8', '#23508a', '#f3c24a']][n % 3];
        c.save();
        c.beginPath(); c.rect(x, y, w, h); c.clip();
        rect(c, x, y, w, h, p.near(colors[0], 0.5));
        for (let i = 0; i < 4; i++) shape(c, 'M' + (x - 10) + ' ' + (y + h * (0.55 + i * 0.14)) + 'q' + w * 0.2 + ' -24 ' + w * 0.4 + ' 0t' + w * 0.4 + ' 0t' + w * 0.4 + ' 0v90h' + -w * 1.3 + 'z', p.near(i % 2 ? colors[0] : colors[1], 0.5));
        disc(c, x + w * 0.7, y + h * 0.3, h * 0.17, p.near(colors[2], 0.42));
        shape(c, 'M' + (x + w * 0.12) + ' ' + (y + h * 0.36) + 'q' + w * 0.12 + ' -18 ' + w * 0.2 + ' 2q' + w * 0.1 + ' -20 ' + w * 0.2 + ' -4', null, p.near(colors[2], 0.42), 5);
        c.restore();
    }
    // Signs of the craftsmen
    function brooch(p, x, y, size) { at(p, x, y, size, function (c) { const silver = p.near('#e4e8f2', 0.36); shape(c, 'M0 34L-22 0H22z', silver, p.near('#8f97ad', 0.4), 2); disc(c, 0, 10, 5, p.near('#c8452f', 0.4)); c.strokeStyle = silver; c.lineWidth = 4; c.beginPath(); c.arc(0, -13, 12, 0.35, Math.PI - 0.35, true); c.stroke(); [-12, 0, 12].forEach(function (d) { disc(c, d, 40 - Math.abs(d) * 1.4, 2.8, silver); }); }); }
    function oud(p, x, y, size) { at(p, x, y, size, function (c) { shape(c, 'M0 -20Q26 -8 22 20Q16 40 0 40Q-16 40 -22 20Q-26 -8 0 -20z', p.near('#c98a4a', 0.45), p.near('#5a2c18', 0.5), 2); disc(c, 0, 10, 7, p.near('#3a1a10', 0.5)); rect(c, -3, -58, 6, 40, p.near('#5a2c18', 0.5)); shape(c, 'M-3 -57l14 -14h5l-13 17z', p.near('#5a2c18', 0.5)); }); }
    function gulls(p, count) { for (let i = 0; i < count; i++) { const x = p.next.between(p.side, p.W - p.side), y = p.next.between(210, 420), s = p.next.between(7, 13); shape(p.ctx, 'M' + (x - s) + ' ' + (y - s * 0.3) + 'q' + s * 0.6 + ' ' + -s * 0.5 + ' ' + s + ' ' + s * 0.3 + 'q' + s * 0.4 + ' ' + -s * 0.8 + ' ' + s + ' ' + -s * 0.3, null, p.near('#ffffff', 0.4), 2); } }
    const palms = function (p, foot, sizes, color) { sizes.forEach(function (item) { tools.palm(p.ctx, p.at(item[0]), foot, item[1], p.far(color || '#3f7a4a', 0.68), p.next); }); };

    /* ---------- The trip: 30 places, in the order of the nights ---------- */
    const WHITE = '#e9e4da', TILES = ['#1f7a6b', '#fff3da', '#2660a8', '#e0a02d'];
    const PLACES = [
        { id: 'casablanca', sky: 'sea', houses: [{ style: 'deco', color: WHITE, door: '#31518f', frame: 'square' }, { style: 'deco', color: '#dcd3c0', door: '#7a3a1c', frame: 'square' }], ground: ['tiles', '#a9a6a0'],
            back: function (p) { sea(p, 590, '#2a6f96'); minaret(p, p.away, { h: 420, w: 56, color: '#e3d3b4', foot: 680 }); skyline(p, [WHITE, '#d6d0c4'], { top: [560, 630], wide: [50, 90] }); palms(p, 690, [[0.1, 150], [0.9, 170]]); },
            end: function (p) { arcade(p, '#d9d0c0', 690); tram(p, p.cx + p.next.between(-0.1, 0.1) * p.inner, 824, Math.min(420, p.inner * 0.9), '#c8372d'); } },
        { id: 'rabat', sky: 'night', houses: [{ style: 'flat', color: '#eef0f2', door: '#2f6fb0', frame: 'arch', low: '#2f78c0' }, { style: 'flat', color: '#e6ebf0', door: '#2f6fb0', low: '#2f78c0' }], ground: ['stones', '#a8a29a'],
            back: function (p) { sea(p, 600, '#2f7391'); const x = p.away; rect(p.ctx, x - 48, 392, 96, 300, p.far('#b5674a', 0.62)); rect(p.ctx, x + 22, 392, 26, 300, p.far('#7d4030', 0.66)); for (let i = 0; i < 3; i++) arch(p.ctx, x - 38 + i * 24, 500, 18, 62, p.far('#7d4030', 0.66)); arch(p.ctx, x - 12, 590, 24, 50, p.lamp); columns(p, p.side + 8, 700, 74, Math.ceil(p.inner / 40), 40); },
            end: function (p) { wall(p, '#e6e2da', { top: 716, merlons: false, gate: false }); rect(p.ctx, 0, 772, p.W, 54, p.near('#2f78c0', 0.64)); along(p, 210, function (x, i) { pot(p, x + (i % 2 ? 40 : -60), 823, 1, '#c9713c', '#ff6fae'); }); } },
        { id: 'meknes', sky: 'purple', houses: [{ color: '#d9a45a', door: '#1f6b57', band: TILES }, { color: '#cf9448', door: '#7a3a1c', band: TILES }], ground: ['stones', '#c08a50'],
            back: function (p) { skyline(p, ['#d0a060', '#c08c50'], { roof: 'tile' }); minaret(p, p.away, { color: '#d8ae6a' }); },
            end: function (p) { wall(p, '#cf9a52', { top: 690, gate: false }); greatGate(p, p.cx, Math.min(300, p.inner * 0.86), 250, '#cf9a52', '#1f7a5a'); } },
        { id: 'volubilis', sky: 'sand', houses: [{ style: 'stone', color: '#b89a70', door: '#4f6b35' }, { style: 'stone', color: '#c2a67c', door: '#7a3a1c' }], ground: ['sand', '#b8955e'],
            back: function (p) { hills(p, 640, 70, '#6b7a48'); tree(p, p.at(0.1), 700, 120, '#6b8a4a'); tree(p, p.at(0.92), 706, 130, '#6b8a4a'); },
            end: function (p) { rect(p.ctx, 0, 700, p.W, 126, p.near('#a98a58', 0.76)); columns(p, p.side + 20, 822, 190, Math.max(3, Math.round(p.inner / 90)), Math.max(84, p.inner / Math.max(3, Math.round(p.inner / 90))), p.near); const x = p.away, c = p.ctx, stone = p.near('#d8c4a0', 0.64); rect(c, x - 80, 612, 160, 210, stone); rect(c, x - 92, 600, 184, 16, p.near('#eadbbb', 0.6)); c.fillStyle = p.warm ? '#6d4a3a' : '#10133a'; c.beginPath(); c.arc(x, 712, 42, Math.PI, 0); c.lineTo(x + 42, 822); c.lineTo(x - 42, 822); c.fill(); stork(p, x, 598, 1, p.mx < p.cx); } },
        { id: 'fes', sky: 'night', houses: [{ color: '#d0a878', door: '#23508a', band: ['#23508a', '#fff3da', '#1f7a6b'] }, { style: 'tile', color: '#c99a66', door: '#7a3a1c', roof: '#2c8a63', band: ['#23508a', '#fff3da', '#1f7a6b'] }], ground: ['stones', '#a98458'],
            back: function (p) { hills(p, 610, 80, '#4a6048'); skyline(p, ['#d8b88a', '#c8a474'], { roof: 'tile', top: [510, 600] }); minaret(p, p.away, { color: '#e0c89a', h: 280 }); wheel(p, p.at(p.mx < p.cx ? 0.1 : 0.9), 640, 62); },
            end: function (p) { wall(p, '#c8a070', { top: 706, gate: false }); greatGate(p, p.cx, Math.min(270, p.inner * 0.8), 226, '#d2ae7c', '#2660a8'); along(p, 560, function (x, i, n) { if (n > 1) plate(p, x + 130, 760, 22, '#2660a8'); }); } },
        { id: 'ifrane', sky: 'cold', air: 'snow', houses: [{ style: 'gable', color: '#d8cdbd', door: '#7a3a1c', frame: 'square', snow: true, top: 60 }, { style: 'gable', color: '#cfc0aa', door: '#1f6b57', frame: 'square', snow: true, top: 70 }], ground: ['snow', '#dfe8f4'],
            back: function (p) { mountains(p, 620, 170, '#6a7da8', true); skyline(p, ['#cfc3b2'], { roof: 'gable', top: [585, 630], wide: [60, 100], cap: '#c0503a' }); },
            end: function (p) { rect(p.ctx, 0, 720, p.W, 106, p.near('#cdd8ea', 0.62)); for (let i = 0; i < p.W / 58; i++) fir(p, p.next.between(0, p.W), p.next.between(790, 822), p.next.between(120, 210), true); lampPost(p, p.at(0.72), 824, 130); } },
        { id: 'oujda', sky: 'purple', houses: [{ color: '#c88a5a', door: '#7a3a1c', band: ['#c8452f', '#fff3da'] }, { style: 'flat', color: '#d8b08a', door: '#1f6b57' }], ground: ['stones', '#b88a62'],
            back: function (p) { skyline(p, ['#c89a72', '#b88660'], { top: [540, 615] }); minaret(p, p.away, { color: '#c8784a', h: 240 }); palms(p, 680, [[p.mx < p.cx ? 0.55 : 0.45, 170]]); },
            end: function (p) { wall(p, '#bd7a4c', { tile: ['#c8452f', '#e0a02d'] }); along(p, 300, function (x, i) { oud(p, p.gate + (i % 2 ? -1 : 1) * (100 + i * 50), 752, 0.8); }); lampPost(p, p.at(0.08), 824, 120); } },
        { id: 'al-hoceima', sky: 'sea', houses: [{ style: 'flat', color: '#eef2f4', door: '#2f7fb8', frame: 'square' }, { style: 'flat', color: '#f0e8d8', door: '#2f7fb8', frame: 'square' }], ground: ['tiles', '#9fb0ba'],
            back: function (p) { sea(p, 560, '#2389a6'); const c = p.ctx, left = p.mx > p.cx, x = left ? 0 : p.W, way = left ? 1 : -1; shape(c, 'M' + x + ' 420L' + (x + way * p.W * 0.36) + ' 450L' + (x + way * p.W * 0.43) + ' 520L' + (x + way * p.W * 0.5) + ' 640H' + x + 'z', p.far('#a8735a', 0.68)); shape(c, 'M' + x + ' 412L' + (x + way * p.W * 0.36) + ' 442l' + way * 8 + ' 16L' + x + ' 446z', p.far('#5f8a4a', 0.66)); for (let i = 0; i < 5; i++) rect(c, x + way * (p.side + 6 + i * 26) - 9, 418 + i * 3, 18, 22, p.far(WHITE, 0.55)); boat(p, p.at(0.66), 650, 0.8, '#c8452f'); boat(p, p.at(0.35), 690, 0.9, '#2f7fb8', true); },
            end: function (p) { quay(p, '#b8b0a0', 772); gulls(p, 6); } },
        { id: 'chefchaouen', sky: 'cold', houses: [{ style: 'flat', color: '#5aa6e0', door: '#1f4f9c', trim: '#d6ecfb', low: '#2f78c8' }, { style: 'flat', color: '#74b8ea', door: '#1f4f9c', trim: '#e6f4fd', low: '#2f78c8' }], ground: ['stones', '#7ab0dc'],
            back: function (p) { mountains(p, 560, 220, '#4d6a80'); skyline(p, ['#6fb4e6', '#e6f1f8', '#4a97d6'], { top: [470, 600], wide: [40, 70], roof: 'tile', cap: '#b86a44' }); },
            end: function (p) { wall(p, '#4f9cd9', { top: 676, merlons: false, gate: false }); const c = p.ctx, x = p.gate; for (let i = 0; i < 8; i++) rect(c, x - 74 + i * 5, 806 - i * 17, 148 - i * 10, 18, p.near(i % 2 ? '#8cc8f2' : '#6fb4e6', 0.6)); arch(c, x - 28, 690, 56, 92, p.near('#d6ecfb', 0.6)); arch(c, x - 22, 690, 44, 82, p.warm ? '#1f4f9c' : '#0a1236'); along(p, 130, function (at1, i) { if (Math.abs(at1 - x) > 88) { pot(p, at1, 730 + i % 2 * 34, 0.7, ['#e0a02d', '#c8452f', '#fff3da'][i % 3], ['#ff6fae', '#ff5a3c', '#ffd35a'][i % 3]); rect(c, at1 - 16, 730 + i % 2 * 34, 32, 4, p.near('#d6ecfb', 0.6)); } }); } },
        { id: 'tetouan', sky: 'green', houses: [{ style: 'flat', color: '#f0eee6', door: '#2c7a52', frame: 'square' }, { style: 'tile', color: '#e8e4d8', door: '#2c7a52', frame: 'square', roof: '#2c8a63' }], ground: ['tiles', '#a8a498'],
            back: function (p) { mountains(p, 570, 210, '#4f6a5e'); skyline(p, ['#f0eee6', '#e0dccf'], { top: [500, 610], wide: [40, 76], roof: 'flat' }); minaret(p, p.away, { color: '#f0eadb', h: 250 }); },
            end: function (p) { arcade(p, '#e6e2d6', 700, '#2c5a42'); along(p, 420, function (x) { pot(p, x + 37, 824, 1.1, '#2c7a52', '#ff9a2e'); }); } },
        { id: 'tangier', sky: 'sea', houses: [{ style: 'deco', color: '#f0e2c4', door: '#2f7f9e', frame: 'square' }, { style: 'flat', color: '#e9e4da', door: '#c98a1e', frame: 'square' }], ground: ['stones', '#9a9aa2'],
            back: function (p) { hills(p, 590, 40, '#4a5a78'); sea(p, 590, '#26708f'); lighthouse(p, p.away, 640, 190); const x = p.at(p.mx < p.cx ? 0.22 : 0.74), c = p.ctx; shape(c, 'M' + (x - 90) + ' 612h190l-22 26h-150z', p.far('#ffffff', 0.5)); [0, 1].forEach(function (i) { rect(c, x - 60 + i * 12, 596 - i * 14, 120 - i * 30, 15, p.far('#ffffff', 0.55)); }); for (let i = 0; i < 9; i++) rect(c, x - 54 + i * 12, 600, 6, 5, '#ffd98c'); boat(p, p.at(0.5), 706, 1, '#c8452f'); boat(p, p.at(0.86), 730, 1.1, '#2c8a63', true); },
            end: function (p) { quay(p, '#a89a8a', 780); gulls(p, 7); lampPost(p, p.at(0.06), 824, 150); } },
        { id: 'asilah', sky: 'purple', houses: [{ style: 'flat', color: '#f4f2ea', door: '#2f78c0', frame: 'square', low: '#5aa6e0' }, { style: 'flat', color: '#f0ece0', door: '#2c8a63', frame: 'square', low: '#4fb08a' }], ground: ['stones', '#a8a8ae'],
            back: function (p) { sea(p, 600, '#2b7896'); rampart({ ctx: p.ctx, W: p.W, near: p.far, inner: p.inner, side: p.side }, '#c8a47a', 650); rect(p.ctx, p.away - 40, 500, 80, 200, p.far('#c8a47a', 0.7)); for (let i = 0; i < 4; i++) rect(p.ctx, p.away - 40 + i * 22, 484, 14, 18, p.far('#c8a47a', 0.7)); },
            end: function (p) { wall(p, '#f2efe6', { top: 664, merlons: false, gate: false }); along(p, 230, function (x, i, n) { const w = Math.min(190, p.inner / n - 24); mural(p, x - w / 2, 696, w, 112, i + Math.floor(p.next() * 3)); }); gulls(p, 4); } },
        { id: 'merzouga', sky: 'sand', air: 'sand', houses: [{ style: 'kasbah', color: '#c0814e', door: '#7a3a1c' }, { style: 'kasbah', color: '#b87444', door: '#1f6b57' }], ground: ['sand', '#d8904e'],
            back: function (p) { dunes(p, 560); },
            end: function (p) { along(p, 420, function (x, i) { if (i % 2) { tent(p, x, 812, 190, '#5a4030'); } else { camel(p, x - 50, 800, 0.9, false); camel(p, x + 50, 806, 1, false, '#d8a46a'); } }); if (p.inner < 500) tent(p, p.at(0.86), 770, 110, '#5a4030'); } },
        { id: 'tinghir', sky: 'red', houses: [{ style: 'kasbah', color: '#b86a4a', door: '#1f6b57' }, { style: 'kasbah', color: '#c0785a', door: '#7a3a1c' }], ground: ['sand', '#b57a58'],
            back: function (p) { const c = p.ctx, slit = p.gate, cliff = function (way) { let d = 'M' + (way < 0 ? -10 : p.W + 10) + ' 200', x = way < 0 ? -10 : p.W + 10; const edge = slit + way * 34; for (let i = 0; i < 6; i++) { const tx = x + (edge - x) * (i + 1) / 6; d += 'L' + tx + ' ' + (190 + p.next.between(-26, 26) + i * 10); } return d + 'L' + (edge + way * 12) + ' 420L' + (edge - way * 10) + ' 560L' + (edge + way * 6) + ' 830H' + (way < 0 ? -10 : p.W + 10) + 'z'; }; shape(c, cliff(-1), p.far('#b0603f', 0.7)); shape(c, cliff(1), p.far('#9c5236', 0.72)); for (let i = 0; i < p.W / 26; i++) { const x = p.next() * p.W, y = p.next.between(270, 640); if (Math.abs(x - slit) > 60) rect(c, x, y, p.next.between(26, 80), 2.4, p.far('#6d3322', 0.72)); } },
            end: function (p) { const c = p.ctx; shape(c, 'M' + (p.gate - 16) + ' 640Q' + (p.gate + 30) + ' 720 ' + (p.gate - 50) + ' 826H' + (p.gate + 74) + 'Q' + (p.gate + 70) + ' 720 ' + (p.gate + 14) + ' 640z', p.near('#4aa3b8', 0.55)); along(p, 90, function (x, i) { if (Math.abs(x - p.gate) > 50) tools.palm(c, x, 824, p.next.between(130, 200), p.near('#3f8a4a', 0.6), p.next); }); } },
        { id: 'kelaa', sky: 'red', air: 'petals', houses: [{ style: 'kasbah', color: '#c07a58', door: '#a83a5e' }, { style: 'kasbah', color: '#b56e50', door: '#1f6b57' }], ground: ['sand', '#b87c5c'],
            back: function (p) { mountains(p, 600, 190, '#7a5a68', true); kasbah(p, p.away, 690, 170, '#c48058'); hills(p, 670, 40, '#4f7048'); },
            end: function (p) { rect(p.ctx, 0, 738, p.W, 90, p.near('#3a5a3a', 0.72)); [752, 786, 820].forEach(function (y, row) { for (let x = row * 17; x < p.W; x += 38) { disc(p.ctx, x, y - 10, 19, p.near(row % 2 ? '#3f7a46' : '#356a3e', 0.62)); for (let i = 0; i < 3; i++) { const fx = x - 10 + i * 10, fy = y - 18 + (i % 2) * 11; disc(p.ctx, fx, fy, 5.4, p.near('#ff7fae', 0.32)); disc(p.ctx, fx, fy, 2.4, p.near('#c8356e', 0.32)); } } }); } },
        { id: 'ouarzazate', sky: 'sand', houses: [{ style: 'kasbah', color: '#c4804e', door: '#7a3a1c' }, { style: 'kasbah', color: '#b87648', door: '#23508a' }], ground: ['sand', '#c48a58'],
            back: function (p) { mountains(p, 610, 130, '#8a6a70', true); palms(p, 700, [[0.06, 170], [0.94, 180]]); along(p, 520, function (x) { kasbah(p, x, 700, Math.min(300, p.inner * 0.72), '#cc8a54'); }); },
            end: function (p) { wall(p, '#bd7a48', { top: 726, tile: ['#e0a02d', '#c8452f'], gate: false }); along(p, 200, function (x, i) { carpet(p, x - 32, 740, 56, 68, [['#c8452f', '#f3e2c0', '#23508a'], ['#23508a', '#f3b32f', '#c8452f'], ['#4f6b35', '#f3e2c0', '#c8452f']][i % 3]); }); } },
        { id: 'ait-ben-haddou', sky: 'red', houses: [{ style: 'kasbah', color: '#b8683c', door: '#7a3a1c' }, { style: 'kasbah', color: '#c47848', door: '#1f6b57' }], ground: ['sand', '#b87448'],
            back: function (p) { const c = p.ctx; shape(c, 'M' + (p.cx - p.inner * 0.62) + ' 760Q' + (p.cx - p.inner * 0.2) + ' 480 ' + p.cx + ' 440Q' + (p.cx + p.inner * 0.22) + ' 480 ' + (p.cx + p.inner * 0.62) + ' 760z', p.far('#a86040', 0.72)); earthTower(p, p.cx, 470, 34, 90, '#c07a4c'); [[560, 0.24, 5], [630, 0.42, 7], [706, 0.56, 9]].forEach(function (row) { const count = Math.max(row[2], Math.round(p.inner * row[1] * 2 / 70)); for (let i = 0; i < count; i++) earthTower(p, p.cx + (i / (count - 1) - 0.5) * p.inner * row[1] * 2, row[0] + p.next.between(-8, 10), p.next.between(34, 48), p.next.between(66, 110), p.next.pick(['#c07a4c', '#cc8a5a', '#b56c42'])); }); },
            end: function (p) { wall(p, '#b87044', { top: 720, tile: ['#e0a02d'], band: false }); } },
        { id: 'ouzoud', sky: 'green', houses: [{ style: 'stone', color: '#b8805c', door: '#1f6b57' }, { style: 'stone', color: '#a87450', door: '#7a3a1c' }], ground: ['sand', '#8a7a58'],
            back: function (p) { const c = p.ctx, x = p.gate, r = p.next; rect(c, 0, 330, p.W, 500, p.far('#9c5a3c', 0.72)); for (let i = -1; i < p.W / 60; i++) { c.fillStyle = p.far('#4f7a48', 0.66); c.beginPath(); c.ellipse(i * 60 + 30, 334, 50, r.between(18, 34), 0, 0, TAU); c.fill(); } for (let i = 0; i < p.W / 22; i++) rect(c, r() * p.W, r.between(370, 690), r.between(20, 70), 2.4, p.far('#6d3a28', 0.74)); [[-46, 44], [4, 34], [44, 22]].forEach(function (fall) { const g = c.createLinearGradient(0, 330, 0, 760); g.addColorStop(0, p.far('#ffffff', 0.35)); g.addColorStop(1, p.far('#bfe4f2', 0.5)); shape(c, 'M' + (x + fall[0]) + ' 332h' + fall[1] + 'l8 430h' + -(fall[1] + 16) + 'z', g); for (let i = 0; i < 5; i++) rect(c, x + fall[0] + r() * fall[1], r.between(350, 600), 2, r.between(50, 120), p.far('#8fc4da', 0.5)); });
                along(p, 240, function (at1, i, n) { if (n > 2 && Math.abs(at1 - x) > 110) shape(c, 'M' + (at1 - 9) + ' ' + (346 + i * 9 % 40) + 'h15l7 ' + 400 + 'h-29z', p.far('#cfe8f4', 0.55)); }); },
            end: function (p) { const c = p.ctx; c.fillStyle = p.near('#4aa3b8', 0.6); c.beginPath(); c.ellipse(p.gate, 790, Math.min(260, p.inner * 0.6), 44, 0, 0, TAU); c.fill(); for (let i = 0; i < 9; i++) disc(c, p.gate - 90 + i * 22, 758 + (i % 2) * 6, 17, 'rgba(230,245,255,.16)'); tree(p, p.at(0.04), 824, 150, '#6b8a4a'); tree(p, p.at(0.96), 824, 165, '#6b8a4a'); } },
        { id: 'imlil', sky: 'cold', houses: [{ style: 'stone', color: '#a08672', door: '#7a3a1c', frame: 'square' }, { style: 'stone', color: '#94796a', door: '#23508a', frame: 'square' }], ground: ['stones', '#8f8478'],
            back: function (p) { mountains(p, 600, 400, '#5f6f9a', true); mountains(p, 640, 180, '#4a5878'); along(p, 90, function (x, i) { if (i % 2 || p.inner < 500) { rect(p.ctx, x - 20, 610 + (i % 3) * 14, 40, 60, p.far('#a08672', 0.66)); arch(p.ctx, x - 5, 640 + (i % 3) * 14, 9, 14, p.lamp); } }); },
            end: function (p) { wall(p, '#8f7a68', { top: 730, merlons: false, gate: false }); for (let y = 750, n = 0; y < 820; y += 18, n++) for (let x = n % 2 ? 0 : 20; x < p.W; x += 40) rect(p.ctx, x, y, 30, 1.6, p.near('#4a3a30', 0.7)); along(p, 190, function (x, i) { tree(p, x, 824, 150 + i % 2 * 30, '#5a8a4a', '#e0573a'); }); at(p, p.at(0.5), 822, 1, function () { goat(p, 0, 0, 1.3); }); } },
        { id: 'taroudant', sky: 'red', houses: [{ color: '#c9824a', door: '#1f6b57' }, { color: '#d29058', door: '#7a3a1c' }], ground: ['stones', '#bd8252'],
            back: function (p) { mountains(p, 570, 210, '#6f6284', true); palms(p, 690, [[0.08, 210], [0.3, 170], [0.72, 190], [0.95, 220]]); },
            end: function (p) { wall(p, '#c98848', { top: 640 }); along(p, 280, function (x, i) { if (Math.abs(x - p.gate) > 70) { rect(p.ctx, x - 36, 596, 72, 230, p.near('#d29454', 0.72)); for (let n = 0; n < 3; n++) shape(p.ctx, 'M' + (x - 34 + n * 25) + ' 597v-11h5v-6h9v6h5v11z', p.near('#d29454', 0.72)); } }); along(p, 380, function (x) { stall(p, x + 90, 824, 96, ['#e0a02d', '#c8452f', '#4f8f3a', '#8a4a2c']); }); } },
        { id: 'tafraout', sky: 'purple', houses: [{ style: 'stone', color: '#e0907a', door: '#1f6b57', trim: '#fff3ea' }, { style: 'flat', color: '#e59a84', door: '#7a3a1c', trim: '#fff3ea' }], ground: ['sand', '#cf8f78'],
            back: function (p) { boulders(p, 610, 92, '#c97a68'); boulders(p, 700, 64, '#d98a74'); },
            end: function (p) { rect(p.ctx, 0, 716, p.W, 110, p.near('#c4806a', 0.74)); along(p, 170, function (x, i) { tree(p, x, 824, 150 + i % 2 * 34, '#f0b8c8', '#ffffff'); }); palms(p, 740, [[0.5, 160]]); } },
        { id: 'tiznit', sky: 'night', houses: [{ color: '#d08a5e', door: '#2f6fb0' }, { color: '#c67e52', door: '#2f6fb0' }], ground: ['stones', '#bb8460'],
            back: function (p) { skyline(p, ['#cf9068', '#c08058'], { top: [560, 620] }); minaret(p, p.away, { color: '#c8906a', h: 250, w: 36 }); palms(p, 690, [[p.mx < p.cx ? 0.5 : 0.5, 200]]); },
            end: function (p) { wall(p, '#c47c50', { top: 676, door: '#2f6fb0' }); along(p, 190, function (x) { if (Math.abs(x - p.gate) > 72) { rect(p.ctx, x - 38, 706, 76, 84, p.near('#1c2a52', 0.4)); brooch(p, x, 742, 1); } }); } },
        { id: 'sidi-ifni', sky: 'red', houses: [{ style: 'deco', color: '#f0f2f4', door: '#2f78c0', frame: 'square' }, { style: 'deco', color: '#e6ecf2', door: '#2f78c0', frame: 'square' }], ground: ['sand', '#c98a62'],
            back: function (p) { sea(p, 590, '#2f7f9a'); const c = p.ctx, x = p.away, way = x < p.cx ? -1 : 1, far1 = way < 0 ? -20 : p.W + 20; shape(c, 'M' + far1 + ' 420L' + x + ' 440Q' + (x - way * 120) + ' 430 ' + (x - way * 128) + ' 560L' + (x - way * 124) + ' 762h' + way * 52 + 'Q' + (x - way * 82) + ' 540 ' + (x - way * 8) + ' 540Q' + (x + way * 46) + ' 560 ' + (x + way * 44) + ' 762H' + far1 + 'z', p.far('#c8603c', 0.6)); for (let i = 0; i < 6; i++) rect(c, x - 40 + p.next.between(-20, 60) * way, 460 + i * 13, p.next.between(30, 70), 2.4, p.far('#7d3a28', 0.64)); },
            end: function (p) { shape(p.ctx, 'M0 770Q' + p.W * 0.25 + ' 754 ' + p.W * 0.5 + ' 768T' + p.W + ' 762V826H0z', p.near('#d69a6c', 0.68)); shape(p.ctx, 'M0 768Q' + p.W * 0.25 + ' 752 ' + p.W * 0.5 + ' 766T' + p.W + ' 760', null, 'rgba(235,245,255,.4)', 4); gulls(p, 4); } },
        { id: 'laayoune', sky: 'sand', houses: [{ style: 'flat', color: '#e0a07a', door: '#7a3a1c' }, { style: 'flat', color: '#e8b08a', door: '#1f6b57' }], ground: ['tiles', '#c89a74'],
            back: function (p) { hills(p, 660, 60, '#c88a5a'); skyline(p, ['#dfa07c', '#e8b896'], { roof: 'dome', top: [560, 620], wide: [60, 100] }); palms(p, 690, [[0.16, 170], [0.84, 180]]); },
            end: function (p) { wall(p, '#d8966e', { top: 712, merlons: false, gate: false }); along(p, 300, function (x) { tent(p, x, 822, Math.min(210, p.inner * 0.66), '#efe6d4'); }); lampPost(p, p.at(0.04), 824, 140); lampPost(p, p.at(0.96), 824, 140); } },
        { id: 'dakhla', sky: 'green', houses: [{ style: 'flat', color: '#f0ece2', door: '#2f9aa8', frame: 'square' }, { style: 'flat', color: '#e6dcc8', door: '#c8603c', frame: 'square' }], ground: ['sand', '#dcb98c'],
            back: function (p) { hills(p, 600, 26, '#c8a070'); sea(p, 604, '#2fa8b0'); [['#ff5a3c', 0.18, 330, 34], ['#ffb52e', 0.52, 260, 40], ['#35c98a', 0.82, 370, 30]].forEach(function (item) { kite(p, p.at(item[1]), item[2], item[3], item[0]); }); },
            end: function (p) { shape(p.ctx, 'M0 744Q' + p.W * 0.3 + ' 722 ' + p.W * 0.55 + ' 742T' + p.W + ' 734V826H0z', p.near('#e0c090', 0.66)); along(p, 340, function (x, i) { for (let n = 0; n < 5; n++) { const bx = x - 70 + n * 32, by = 738 + (n * 7 + i * 5) % 16; shape(p.ctx, 'M' + bx + ' ' + by + 'v-24M' + bx + ' ' + (by - 24) + 'q-14 -2 -13 -10q12 -6 17 2q8 -10 2 -18q4 -8 10 0', null, p.near('#ff9ab4', 0.36), 4); } }); camel(p, p.at(0.86), 818, 0.95, true); } },
        { id: 'agadir', sky: 'sea', houses: [{ style: 'deco', color: '#f4f4f2', door: '#2f8fb8', frame: 'square' }, { style: 'flat', color: '#ece6da', door: '#c98a1e', frame: 'square' }], ground: ['sand', '#e0b880'],
            back: function (p) { const c = p.ctx, x = p.mx < p.cx ? p.W : 0, way = x ? -1 : 1; shape(c, 'M' + x + ' 380Q' + (x + way * p.W * 0.3) + ' 400 ' + (x + way * p.W * 0.52) + ' 640H' + x + 'z', p.far('#8a6a58', 0.74)); for (let i = 0; i < 12; i++) disc(c, x + way * (p.side + 4 + i * p.inner * 0.024), 388 + i * i * 0.7, 2, '#ffdf9a'); sea(p, 620, '#2585a8'); wheel(p, p.at(p.mx < p.cx ? 0.3 : 0.7), 590, Math.min(110, p.inner * 0.3), true); },
            end: function (p) { shape(p.ctx, 'M0 756Q' + p.W * 0.3 + ' 740 ' + p.W * 0.55 + ' 754T' + p.W + ' 748V826H0z', p.near('#e8c48c', 0.66)); along(p, 190, function (x, i) { const c = p.ctx, color = ['#c8452f', '#2f7f9e', '#f3b32f'][i % 3]; rect(c, x - 2, 734, 4, 88, p.near('#fff3da', 0.55)); shape(c, 'M' + (x - 52) + ' 742Q' + x + ' 684 ' + (x + 52) + ' 742z', p.near(color, 0.5)); shape(c, 'M' + (x - 18) + ' 742Q' + x + ' 690 ' + (x + 18) + ' 742z', p.near('#fff6e2', 0.5)); }); palms(p, 800, [[0.03, 210], [0.97, 200]]); } },
        { id: 'essaouira', sky: 'sea', houses: [{ style: 'flat', color: '#f2f2ee', door: '#1f5fb0', frame: 'square', low: '#e0c27a' }, { style: 'flat', color: '#ecebe4', door: '#1f5fb0', frame: 'square' }], ground: ['wet', '#9a938a'],
            back: function (p) { sea(p, 570, '#2a7ea0'); hills(p, 584, 18, '#6a6058'); sea(p, 600, '#2a7ea0'); rect(p.ctx, p.away - 34, 470, 68, 250, p.far('#d0b088', 0.66)); for (let i = 0; i < 3; i++) rect(p.ctx, p.away - 34 + i * 26, 456, 16, 16, p.far('#d0b088', 0.66)); arch(p.ctx, p.away - 7, 560, 14, 28, p.lamp); },
            end: function (p) { rampart(p, '#c8a880', 726, true); along(p, 230, function (x, i) { boat(p, x, 816, 1.35, '#1f6fc0', i % 2); }); gulls(p, 9); tree(p, p.at(p.mx < p.cx ? 0.04 : 0.96), 822, 170, '#7a9a4a'); goat(p, p.at(p.mx < p.cx ? 0.04 : 0.96) - 24, 712, 1.1, false); goat(p, p.at(p.mx < p.cx ? 0.04 : 0.96) + 26, 696, 1, true); } },
        { id: 'safi', sky: 'purple', houses: [{ color: '#c88a62', door: '#23508a', band: ['#23508a', '#fff3da', '#e0a02d'] }, { style: 'flat', color: '#d8a47c', door: '#1f6b57', band: ['#1f7a6b', '#fff3da', '#c8452f'] }], ground: ['stones', '#b07a58'],
            back: function (p) { sea(p, 610, '#2b7390'); hills(p, 640, 90, '#a86a4a'); [0.2, 0.5, 0.8].forEach(function (u) { const x = p.at(u), c = p.ctx; shape(c, 'M' + (x - 34) + ' 690Q' + (x - 32) + ' 560 ' + x + ' 548Q' + (x + 32) + ' 560 ' + (x + 34) + ' 690z', p.far('#b8764e', 0.66)); arch(c, x - 10, 690, 20, 34, '#ff9a3c'); [0, 1, 2].forEach(function (i) { disc(c, x + i * 9, 530 - i * 20, 9 + i * 6, 'rgba(200,205,235,.08)'); }); }); },
            end: function (p) { wall(p, '#c08058', { top: 686, merlons: false, gate: false }); along(p, 84, function (x, i) { plate(p, x, 730 + i % 2 * 26, 26, ['#23508a', '#1f7a6b', '#c8452f', '#e0a02d'][i % 4]); }); along(p, 150, function (x, i) { jar(p, x + 30, 824, 1 + i % 2 * 0.3, ['#23508a', '#1f7a6b', '#c98a1e'][i % 3]); }); } },
        { id: 'el-jadida', sky: 'green', houses: [{ style: 'stone', color: '#c8b088', door: '#7a3a1c' }, { style: 'flat', color: '#e6dcc4', door: '#2f7f9e', frame: 'square' }], ground: ['wet', '#8a8268'],
            back: function (p) { sea(p, 540, '#2a7890'); lighthouse(p, p.away, 610, 130); },
            end: function (p) { const c = p.ctx, stone = '#c0a880'; rect(c, 0, 566, p.W, 260, p.near(stone, 0.78)); rect(c, 0, 560, p.W, 9, p.near('#e0cca4', 0.66)); const step = Math.max(76, p.inner / Math.round(p.inner / 96)); for (let x = p.cx % step - step; x < p.W + step; x += step) { c.fillStyle = p.warm ? '#6b5230' : '#0a0f2c'; c.beginPath(); c.moveTo(x - step / 2 + 9, 822); c.lineTo(x - step / 2 + 9, 676); c.quadraticCurveTo(x - step / 2 + 9, 604, x, 596); c.quadraticCurveTo(x + step / 2 - 9, 604, x + step / 2 - 9, 676); c.lineTo(x + step / 2 - 9, 822); c.fill(); rect(c, x + step / 2 - 14, 672, 28, 9, p.near('#e0cca4', 0.6)); } const light = c.createRadialGradient(p.cx, 600, 10, p.cx, 720, 190); light.addColorStop(0, 'rgba(255,240,190,.34)'); light.addColorStop(1, 'rgba(255,240,190,0)'); rect(c, p.cx - 190, 566, 380, 256, light); } },
        { id: 'marrakech', sky: 'red', houses: [{ color: '#d0603c', door: '#1f6b57', band: TILES }, { color: '#c85636', door: '#7a3a1c', band: TILES }], ground: ['stones', '#c07050'],
            back: function (p) { mountains(p, 560, 190, '#6f6284', true); palms(p, 680, [[0.06, 200], [0.94, 210], [0.5, 150]]); skyline(p, ['#cc6a48', '#b85a3c'], { top: [570, 625] }); minaret(p, p.away, { color: '#d8926a', h: 330, w: 56, tile: '#2c9a8a' }); },
            end: function (p) { wall(p, '#c25a3a', { top: 700, gate: p.inner > 700 }); along(p, 170, function (x, i) { if (p.inner <= 700 || Math.abs(x - p.gate) > 90) stall(p, x, 824, Math.min(120, p.inner * 0.42), [['#c8452f', '#e0a02d', '#8a4a2c', '#4f8f3a'], ['#2f7f9e', '#ff9a2e', '#c8452f', '#e0c23a'], ['#4f6b35', '#c98a1e', '#e0573a', '#7a4f9a']][i % 3]); }); [0, 1, 2, 3].forEach(function (i) { disc(p.ctx, p.at(0.3 + i * 0.13), 676 - i * 22, 22 + i * 9, 'rgba(255,220,190,.05)'); }); } }
    ];

    // Draws a place. warm: the same street, lit by the fire. seed moves the moon, the stars and the small things
    function scene(ctx, W, seed, index, night, warm) {
        const place = PLACES[index % PLACES.length], next = art.dice(seed + 77), side = art.sideOf(W), inner = W - side * 2, sky = SKIES[place.sky];
        const mx = side + inner * next.between(0.2, 0.8), my = next.between(105, 150);
        const p = {
            ctx: ctx, W: W, next: next, side: side, inner: inner, cx: W / 2, mx: mx, warm: warm, lamp: warm ? '#ffdf9a' : '#ffce73', gate: W / 2 + next.between(-0.07, 0.07) * inner,
            // The tall things stand on the other side of the moon
            away: side + inner * (mx < W / 2 ? next.between(0.7, 0.8) : next.between(0.2, 0.3)), at: function (u) { return side + inner * u; },
            near: function (color, dark) { return warm ? mix(color, '#ff9d45', 0.12) : mix(color, '#0b0e30', dark === undefined ? 0.77 : dark); },
            far: function (color, dark) { return warm ? mix(color, '#6b4560', 0.3) : mix(color, '#141949', dark === undefined ? 0.76 : dark); }
        };
        const air = ctx.createLinearGradient(0, 0, 0, 640);
        [0, 0.55, 1].forEach(function (stop, i) { air.addColorStop(stop, sky[i]); });
        rect(ctx, 0, 0, W, H, air);
        for (let i = 0; i < W / 5; i++) { const size = next.between(0.6, 1.9); disc(ctx, next() * W, next() * next() * 560, size, 'rgba(255,250,230,' + next.between(0.25, 0.95).toFixed(2) + ')'); }
        const halo = ctx.createRadialGradient(mx, my, 10, mx, my, 170);
        halo.addColorStop(0, 'rgba(255,240,200,' + (0.10 + 0.22 * (1 - Math.abs(night - 14.5) / 14.5)).toFixed(3) + ')');
        halo.addColorStop(1, 'rgba(255,240,200,0)');
        rect(ctx, mx - 170, my - 170, 340, 340, halo);
        tools.moon(ctx, mx, my, 34, night);
        if (next() > 0.55) for (let i = 0; i < 3; i++) { ctx.fillStyle = 'rgba(190,190,235,.07)'; ctx.beginPath(); ctx.ellipse(next() * W, next.between(90, 330), next.between(90, 210), next.between(8, 16), 0, 0, TAU); ctx.fill(); }
        place.back(p);
        place.end(p);
        house(p, 0, place.houses[0]);
        house(p, 1, place.houses[1]);
        ground(p, place.ground[0], place.ground[1]);
    }

    window.RamadanGamePlaces = { list: PLACES.map(function (place) { return place.id; }), air: function (index) { return PLACES[index % PLACES.length].air; }, scene: scene };
}());
