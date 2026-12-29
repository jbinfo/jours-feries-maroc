/* Drawings of the Ramadan sparks game: the moon, the lanterns, the people, the shapes of the fireworks.
   Everything is drawn in code. The world is 900 high; its width follows the screen. Street level: 820 */
(function () {
    'use strict';

    const TAU = Math.PI * 2, H = 900, GROUND = 820;

    // Always the same numbers for the same seed: every player of a challenge gets the same street
    function dice(seed) {
        let state = (seed % 2147483646) + 1;
        const next = function () { state = state * 16807 % 2147483647; return (state - 1) / 2147483646; };
        next.between = function (from, to) { return from + (to - from) * next(); };
        next.pick = function (list) { return list[Math.floor(next() * list.length)]; };
        return next;
    }
    function shape(ctx, d, color, line, width) {
        const path = new Path2D(d);
        if (color) { ctx.fillStyle = color; ctx.fill(path); }
        if (line) { ctx.strokeStyle = line; ctx.lineWidth = width || 1; ctx.lineCap = ctx.lineJoin = 'round'; ctx.stroke(path); }
    }
    function rect(ctx, x, y, w, h, color) { ctx.fillStyle = color; ctx.fillRect(x, y, w, h); }
    function disc(ctx, x, y, r, color) { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); }
    function arch(ctx, x, foot, w, h, color) {
        const spring = foot - h + w * 0.62;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(x, foot);
        ctx.lineTo(x, spring);
        ctx.bezierCurveTo(x - w * 0.06, spring - w * 0.38, x + w * 0.26, foot - h + w * 0.1, x + w / 2, foot - h);
        ctx.bezierCurveTo(x + w * 0.74, foot - h + w * 0.1, x + w * 1.06, spring - w * 0.38, x + w, spring);
        ctx.lineTo(x + w, foot);
        ctx.fill();
    }
    function star(ctx, x, y, r, color) {
        ctx.fillStyle = color;
        ctx.beginPath();
        for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, far = i % 2 ? r * 0.72 : r; ctx.lineTo(x + Math.cos(a) * far, y + Math.sin(a) * far); }
        ctx.fill();
    }

    /* ---------- The moon and the palm tree; the streets are in js/ramadan-game-places.js ---------- */
    // The moon of each night: a thin crescent on night 1, full on night 14 or 15, thin again at the end of the month
    function moon(ctx, x, y, r, night) {
        const age = (night - 0.2) / 29.5, growing = age < 0.5, part = Math.cos(age * TAU);
        disc(ctx, x, y, r, '#1c2352');
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(growing ? 0.5 : -0.5);
        ctx.fillStyle = '#fff6d8';
        ctx.beginPath();
        ctx.arc(0, 0, r, -Math.PI / 2, Math.PI / 2, !growing);
        ctx.ellipse(0, 0, Math.abs(part) * r, r, 0, Math.PI / 2, Math.PI * 1.5, growing ? part > 0 : part < 0);
        ctx.fill();
        ctx.restore();
    }
    function palm(ctx, x, foot, size, color, next) {
        ctx.strokeStyle = color;
        ctx.lineCap = 'round';
        ctx.lineWidth = size * 0.055;
        ctx.beginPath();
        ctx.moveTo(x, foot);
        ctx.quadraticCurveTo(x + size * 0.1, foot - size * 0.5, x + size * 0.02, foot - size);
        ctx.stroke();
        for (let i = 0; i < 11; i++) {
            const a = -Math.PI * (0.02 + i * 0.096), reach = size * next.between(0.36, 0.46), ex = x + Math.cos(a) * reach, ey = foot - size + Math.sin(a) * reach * 0.62 + reach * 0.42;
            ctx.lineWidth = size * 0.036;
            ctx.beginPath();
            ctx.moveTo(x + size * 0.02, foot - size);
            ctx.quadraticCurveTo(x + Math.cos(a) * reach * 0.6, foot - size + Math.sin(a) * reach * 0.8, ex, ey);
            ctx.stroke();
        }
    }
    // Width of the houses on both sides
    function sideOf(W) { return Math.max(58, Math.min(230, W * 0.17)); }

    /* ---------- Lanterns: 46 wide, 74 high, hung by the top at 0,0 ---------- */
    const GLASS = ['#ffb52e', '#ff5a3c', '#35c98a', '#3f9dff', '#ff6fae', '#b07bff'];
    function lantern(ctx, color, lit) {
        const metal = lit ? '#8a5a1c' : '#3c4279', line = lit ? '#ffe9b0' : '#565da3';
        ctx.strokeStyle = metal;
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(0, 5, 4, 0, TAU); ctx.stroke();
        shape(ctx, 'M-15 24Q-12 10 0 9Q12 10 15 24z', metal, line, 1.2);
        shape(ctx, 'M-15 24h30l5 27-9 13h-22l-9-13z', lit ? color : '#1a1e4d', line, 1.6);
        if (lit) { shape(ctx, 'M-9 27h18l3 22-6 10h-12l-6-10z', 'rgba(255,255,235,.72)'); }
        shape(ctx, 'M-6 24l-3 27 4 13M6 24l3 27-4 13M-20 51h40', null, line, 1.2);
        shape(ctx, 'M-10 64h20l-3 6h-14z', metal, line, 1);
        if (lit) disc(ctx, 0, 47, 5, '#fff');
    }

    /* ---------- People. All are drawn standing on y = 0 ---------- */
    // The child who turns the jex. hand: position of the hand, step: walk, glow: 0 to 1
    function child(ctx, hand, coat, step, glow, joy) {
        const dark = function (part) { return mix(coat, '#0a0c26', part - glow * 0.42); }, body = dark(0.5), shade = dark(0.7), swing = Math.sin(step) * 7, hop = joy ? -Math.abs(Math.sin(joy * 9)) * 12 : 0;
        ctx.save();
        ctx.translate(0, hop);
        shape(ctx, 'M' + (-14 + swing) + ' -14h13q2 9 8 13h-21zM' + (2 - swing) + ' -14h13q2 9 8 13h-21z', mix('#f3c24a', '#0a0c26', 0.45 - glow * 0.35));
        // Arm behind, then the djellaba with its pointed hood
        shape(ctx, 'M10 -98q20 14 16 40l-12 2q0-18-12-26z', shade);
        shape(ctx, 'M-26 -10q2-60 8-92q8-14 18-14t18 14q8 32 10 92z', body, null);
        shape(ctx, 'M-9 -116L0 -100L9 -116M0 -100V-5', null, mix(coat, '#fff3da', 0.55), 2);
        shape(ctx, 'M-22 -112q-6-36 16-48q14-8 6-22q24 14 22 44q-1 16-6 26q-18 8-38 0z', body);
        ctx.fillStyle = mix('#d99a6a', '#1b1433', 0.42 - glow * 0.38);
        ctx.beginPath(); ctx.ellipse(1, -128, 14, 16, 0, 0, TAU); ctx.fill();
        disc(ctx, -4, -131, 2.3, '#1a1020'); disc(ctx, 7, -131, 2.3, '#1a1020');
        disc(ctx, -3.3, -131.8, 0.8, '#fff'); disc(ctx, 7.7, -131.8, 0.8, '#fff');
        shape(ctx, joy || glow > 0.45 ? 'M-5 -122q6 9 12 0z' : 'M-4 -121q5 4 10 0', joy || glow > 0.45 ? '#fff' : null, '#3a1a18', 1.5);
        ctx.restore();
        // The raised arm
        ctx.lineCap = 'round';
        ctx.strokeStyle = body;
        ctx.lineWidth = 15;
        ctx.beginPath(); ctx.moveTo(-12, -100 + hop); ctx.quadraticCurveTo(-26, -140, hand[0], hand[1] + 9); ctx.stroke();
        disc(ctx, hand[0], hand[1], 7.5, mix('#d99a6a', '#1b1433', 0.35 - glow * 0.33));
    }
    // The little ones who watch, sitting or jumping
    function small(ctx, coat, jump, glow) {
        const body = mix(coat, '#0a0c26', 0.55 - glow * 0.4);
        ctx.save();
        ctx.translate(0, -Math.abs(Math.sin(jump)) * 22);
        if (jump) { ctx.strokeStyle = body; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-11, -34); ctx.lineTo(-21, -58); ctx.moveTo(11, -34); ctx.lineTo(21, -58); ctx.stroke(); }
        shape(ctx, 'M-17 0q1-30 7-42h20q6 12 7 42z', body);
        disc(ctx, 0, -51, 12, mix('#d99a6a', '#1b1433', 0.45 - glow * 0.4));
        shape(ctx, 'M-13 -51q-2-15 13-15t13 15q-6-7-13-7t-13 7z', mix('#22130c', '#0a0c26', 0.4));
        disc(ctx, -4, -51, 1.7, '#140c18'); disc(ctx, 4, -51, 1.7, '#140c18');
        shape(ctx, jump ? 'M-3.5 -46q3.5 6 7 0z' : 'M-3 -45q3 2.4 6 0', jump ? '#fff' : null, '#3a1a18', 1);
        ctx.restore();
    }
    function cat(ctx, step, glow) {
        const fur = mix('#e08a3c', '#0a0c26', 0.5 - glow * 0.4), swing = Math.sin(step) * 6;
        shape(ctx, 'M-22 -20q-16-6-13-36', null, fur, 6);
        shape(ctx, 'M-20 -14l' + swing + ' 14M-12 -14l' + -swing + ' 14M12 -14l' + swing + ' 14M19 -14l' + -swing + ' 14', null, fur, 5.5);
        ctx.fillStyle = fur;
        ctx.beginPath(); ctx.ellipse(0, -20, 26, 11, 0, 0, TAU); ctx.fill();
        shape(ctx, 'M17 -24l1-20 8 7h7l8-7 1 20q-3 11-12 11t-13-11z', fur);
        disc(ctx, 26, -28, 2, '#d8ff9a'); disc(ctx, 34, -28, 2, '#d8ff9a');
    }
    // The nafar: he walks through the streets with his long horn to wake people up before dawn
    function nafar(ctx, step, blowing, glow) {
        const cloth = mix('#f4ead6', '#0a0c26', 0.5 - glow * 0.4), swing = Math.sin(step) * 8;
        shape(ctx, 'M' + (-12 + swing) + ' -12h12l5 12h-19zM' + (2 - swing) + ' -12h12l5 12h-19z', mix('#f3c24a', '#0a0c26', 0.5));
        shape(ctx, 'M-26 -9q4-90 10-122q16-14 32 0q8 32 12 122z', cloth);
        disc(ctx, 0, -150, 17, mix('#c98a5a', '#1b1433', 0.45 - glow * 0.4));
        shape(ctx, 'M-15 -156l3-22h24l3 22q-15-6-30 0z', mix('#b3262a', '#0a0c26', 0.35 - glow * 0.3));
        shape(ctx, 'M-14 -143q14 22 28 0q-2 16-14 18t-14-18z', '#e8e2da');
        disc(ctx, 7, -153, 2, '#140c18');
        ctx.save();
        ctx.translate(12, -142);
        ctx.rotate(blowing ? -0.62 : 0.5);
        shape(ctx, 'M0 -2.5h122q10-3 18-10v25q-8-7-18-10h-122z', mix('#f3c24a', '#0a0c26', 0.3 - glow * 0.25));
        ctx.restore();
        shape(ctx, 'M12 -122Q34 -118 ' + (blowing ? '44 -160' : '46 -122'), null, cloth, 11);
    }
    // The neighbour at the window, with a bucket. side: 1 when the house is on the left
    function neighbour(ctx, side, angry) {
        ctx.save();
        ctx.scale(side, 1);
        shape(ctx, 'M-24 0q2-34 22-36t24 36z', '#c2568c');
        disc(ctx, 0, -46, 17, '#e0a878');
        shape(ctx, 'M-19 -46q-4-24 19-24t19 24q-8-10-19-10t-19 10z', '#7d4ab0');
        [[-14, -62], [-5, -69], [6, -69], [15, -62]].forEach(function (at) { disc(ctx, at[0], at[1], 5, '#f7a8c8'); });
        shape(ctx, 'M-10 -53l8 4M11 -53l-8 4', null, '#3a1a18', 2.4);
        disc(ctx, -5, -46, 2.2, '#1a1020'); disc(ctx, 6, -46, 2.2, '#1a1020');
        ctx.fillStyle = '#7c2418';
        ctx.beginPath(); ctx.ellipse(1, -36, angry ? 6 : 4, angry ? 5 : 1.5, 0, 0, TAU); ctx.fill();
        ctx.translate(30, -24);
        ctx.rotate(angry ? 0.9 : 0);
        shape(ctx, 'M-15 -14h30l-5 28h-20z', '#3f9dff', '#cfe6ff', 2);
        ctx.restore();
    }
    function mix(first, second, part) {
        const p = Math.max(0, Math.min(1, part)), a = parseInt(first.slice(1), 16), b = parseInt((second.length === 4 ? '#ffffff' : second).slice(1), 16);
        return '#' + [16, 8, 0].map(function (shift) { return Math.round(((a >> shift) & 255) * (1 - p) + ((b >> shift) & 255) * p).toString(16).padStart(2, '0'); }).join('');
    }

    /* ---------- Shapes of the fireworks: outlines in a square of 100 ---------- */
    const curve = function (count, at) { return Array.from({ length: count }, function (none, i) { return at(i / count); }); };
    const OUTLINES = {
        moon: 'M66 12A40 40 0 1 0 66 88A33 33 0 1 1 66 12Z',
        heart: 'M50 88C8 56 12 16 34 16C45 16 50 27 50 33C50 27 55 16 66 16C88 16 92 56 50 88Z',
        teapot: 'M30 84H70C84 66 78 46 62 40H38C22 46 16 66 30 84ZM77 66C90 64 84 40 97 37M23 50C3 44 3 76 24 72M40 40C42 27 58 27 60 40M50 28V19',
        fanous: 'M50 4A6 6 0 1 0 50.1 4M32 34L50 16L68 34ZM32 34H68L76 70H24ZM36 70V86H64V70M50 34V70',
        glass: 'M30 24H70L63 92H37ZM33 46H67M42 15Q37 8 42 1M58 15Q53 8 58 1',
        slipper: 'M4 40C8 58 22 60 34 50C52 36 74 38 94 52V76H30C12 76 2 62 4 40ZM52 42C56 56 74 60 90 50',
        palm: 'M52 96C47 72 47 56 52 40M52 40C40 20 20 22 10 40M52 40C32 32 18 46 16 64M52 40C64 20 84 22 94 40M52 40C72 32 86 46 88 64M52 40C48 24 54 12 64 6',
        cat: 'M18 42L20 10L38 25H62L80 10L82 42C88 72 66 90 50 90C34 90 12 72 18 42ZM35 48V55M65 48V55M44 66L50 71L56 66M4 60L24 64M96 60L76 64',
        butterfly: 'M50 32C40 4 4 6 8 32C10 48 34 52 50 50C32 54 16 66 24 82C34 96 48 78 50 58C52 78 66 96 76 82C84 66 68 54 50 50C66 52 90 48 92 32C96 6 60 4 50 32Z',
        smile: 'M50 6A44 44 0 1 0 50.1 6M34 34V44M66 34V44M27 58C36 78 64 78 73 58',
        crown: 'M14 80L8 28L32 50L50 16L68 50L92 28L86 80Z',
        fish: 'M8 50C26 18 60 18 76 48L96 26V74L76 52C60 82 26 82 8 50ZM27 42V47',
        bird: 'M6 38C24 44 34 36 42 18C46 38 60 44 74 32C84 26 92 32 96 37L85 42C80 68 58 80 36 74L12 88L27 65C14 60 6 50 6 38Z',
        date: 'M50 26C74 28 78 88 50 96C22 88 26 28 50 26ZM50 26C50 14 58 6 68 4M50 44V78',
        drum: 'M50 6A44 44 0 1 0 50.1 6M50 22A28 28 0 1 0 50.1 22M24 50H76',
        kasbah: 'M8 90V34H18V24H28V34H38V52H62V34H72V24H82V34H92V90ZM41 90V74A9 9 0 0 1 59 74V90'
    };
    const DRAWN = {
        zellige: curve(80, function (t) { const n = t * 16, i = Math.floor(n), f = n - i, p = function (k) { const r = k % 2 ? 0.72 : 1; return [Math.cos(k * TAU / 16) * r, Math.sin(k * TAU / 16) * r]; }, a = p(i), b = p(i + 1); return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; }),
        chebakia: curve(110, function (t) { const a = t * TAU, r = 0.52 + 0.48 * Math.cos(6 * a); return [Math.cos(a) * r, Math.sin(a) * r]; }),
        spiral: curve(90, function (t) { return [Math.cos(t * TAU * 3) * t, Math.sin(t * TAU * 3) * t]; }),
        saturn: curve(100, function (t) { if (t < 0.45) { const a = t / 0.45 * TAU; return [Math.cos(a) * 0.55, Math.sin(a) * 0.55]; } const b = (t - 0.45) / 0.55 * TAU; return [Math.cos(b) - Math.sin(b) * 0.1, Math.sin(b) * 0.26 + Math.cos(b) * 0.3]; })
    };
    // Free bursts, without outline: ball, willow, crackling flower, double ring
    const FREE = ['ball', 'willow', 'crackle', 'rings'], NAMES = FREE.concat(Object.keys(DRAWN), Object.keys(OUTLINES));
    const known = {};
    function points(name) {
        if (known[name]) return known[name];
        if (DRAWN[name]) return known[name] = DRAWN[name];
        if (!OUTLINES[name]) return null;
        const line = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        line.setAttribute('d', OUTLINES[name]);
        const total = line.getTotalLength(), count = Math.round(Math.max(76, Math.min(130, total / 3.4)));
        return known[name] = curve(count, function (t) { const at = line.getPointAtLength(t * total); return [(at.x - 50) / 48, (at.y - 50) / 48]; });
    }

    window.RamadanGameArt = {
        H: H, GROUND: GROUND, dice: dice, mix: mix, tools: { shape: shape, rect: rect, disc: disc, arch: arch, palm: palm, moon: moon }, sideOf: sideOf, lantern: lantern, GLASS: GLASS,
        child: child, small: small, cat: cat, nafar: nafar, neighbour: neighbour, shapes: NAMES, points: points, star: star
    };
}());
