/* Tea at the side of the olive tree: grandfather sits next to the brazier, the teapot warms up, and when the lid dances the child touches it.
   Grandfather pours from high above the glasses, so that the foam comes, and everyone has new strength.
   OliveGameTea(S, served) belongs to the step of the tree (js/olive-game-engine.js) */
(function () {
    'use strict';

    const A = window.OliveGameArt, clamp = A.clamp;
    // Seconds: the water warms up, the lid dances, he pours, everyone drinks, it boils over
    const WARM = 20, READY = 14, POUR = 3.3, DRINK = 2.2, OVER = 1.8, GLASSES = [[-22, 4], [0, 9], [22, 4]];

    window.OliveGameTea = function (S, served) {
        const wear = window.RamadanGamePeople.looks(S.place.town, 'elder', 0);
        let x = 0, y = 0, size = 1, now = 'warm', time = 0, heat = 0, call = 0, puff = 0, cups = 0;
        const next = function (name) { now = name; time = 0; };
        // Middle of the teapot on the fire, and of the tray
        const pot = function () { return [x - 72 * size, y - 62 * size]; }, tray = function () { return [x - 116 * size, y + 20 * size]; };
        function steam(at, count, wide) {
            for (let i = 0; i < count; i++) { const r = S.rnd(5, 10) * size; S.bit({ x: at[0] + S.rnd(-wide, wide), y: at[1], vx: S.rnd(-14, 14), vy: S.rnd(-90, -50), g: -30, drag: 0.8, life: S.rnd(0.8, 1.5), draw: function (c) { c.fillStyle = 'rgba(255,255,255,.42)'; c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.fill(); } }); }
        }
        function serve() {
            if (now !== 'ready') return false;
            next('pour');
            cups = 0;
            S.hear('lid');
            return true;
        }
        function update(dt) {
            time += dt;
            puff -= dt * (0.8 + heat * 5);
            if (puff < 0 && (now === 'warm' || now === 'ready') && heat > 0.25) { puff = 1; const at = pot(); steam([at[0] - 44 * size, at[1] - 34 * size], 1, 4); }
            if (now === 'warm') {
                heat = Math.min(1, heat + dt / WARM);
                if (heat >= 1) { next('ready'); call = 0; S.tell('tea'); }
            } else if (now === 'ready') {
                call -= dt;
                if (call < 0) { call = 2.4; S.hear('lid'); const at = pot(); S.text(at[0], at[1] - 66 * size, S.words.tea, '#d8ff9a', 40); steam([at[0], at[1] - 50 * size], 4, 14); }
                if (time > READY) { next('over'); S.hear('hiss'); S.tell('over'); steam(pot(), 16, 34); }
            } else if (now === 'pour') {
                const before = cups;
                cups = clamp((time - 0.6) / 0.75, 0, 3);
                if (time > 0.6 && Math.ceil(cups) > Math.ceil(before)) S.hear('trickle');
                if (time > POUR) { next('drink'); S.hear('sip'); S.tell('served'); S.text(tray()[0], y - 130 * size, S.words.health, '#d8ff9a', 46); S.stars(tray()[0], tray()[1] - 20, 10, '#d8ff9a'); steam(tray(), 6, 30); served(); }
            } else if (now === 'drink') {
                cups = clamp(3 - time / DRINK * 3, 0, 3);
                if (time > DRINK) { next('warm'); heat = 0; }
            } else if (time > OVER) { next('warm'); heat = 0.45; }
        }
        // Where the hand of grandfather is while he pours: the farther from the glasses, the better the foam
        function hand() {
            const t = now === 'pour' ? clamp(Math.min(time / 0.5, (POUR - time) / 0.4), 0, 1) : 0, soft = t * t * (3 - 2 * t);
            return { t: soft, x: x + (-38 + 6 * soft) * size, y: y + (-84 - 92 * soft) * size, tilt: -0.62 * clamp((soft - 0.6) / 0.4, 0, 1) };
        }
        function draw(ctx) {
            const p = A.pen(ctx), h = hand(), fire = pot(), table = tray(), lift = now === 'pour';
            // Small rug, then grandfather sitting on it
            p.oval(x + 2 * size, y + 6 * size, 62 * size, 17 * size, '#b8392c', 2.6);
            p.oval(x + 2 * size, y + 6 * size, 50 * size, 11 * size, '#e8b04a');
            p.at(x, y, 0, size, function () { p.both('M-46 -4Q-44 -30 -20 -34H20Q44 -30 46 -4Q30 10 0 8Q-30 10 -46 -4z', wear.sleeve, 2.6); p.line('M-30 -2Q-6 -16 6 -4M30 -4Q14 -14 4 -4', A.INK, 2); });
            const local = [(h.x - x) / size, (h.y - y) / size - 22];
            // The brazier with its embers. The teapot stands on it, or is in his hand
            A.brazier(ctx, fire[0], y + 6 * size, size, S.time, heat);
            if (!lift) p.at(fire[0], fire[1] + 22 * size, now === 'ready' ? Math.sin(S.time * 30) * 0.02 : 0, size * 0.84, function () { A.teapot(ctx, now === 'ready' ? Math.abs(Math.sin(S.time * 16)) : 0); if (now === 'over') { p.fill('M-24 -46Q-34 -20 -28 4Q-22 10 -18 0Q-16 -22 -12 -44zM8 -48Q22 -24 20 2Q26 10 30 -2Q30 -30 18 -48z', '#f4e6b8'); } });
            ctx.save();
            ctx.translate(x, y + 22 * size);
            ctx.scale(size, size);
            S.people.figure(ctx, {
                place: S.place.town, who: 'elder', look: 0, glow: 1, seated: true, blink: S.blinks(5), mood: now === 'ready' || now === 'drink' || lift ? 'happy' : 'calm', eyes: lift ? [-0.8, 0.7] : now === 'ready' ? [-0.7, 0.4] : [-0.6, -0.4],
                arms: lift ? [{ to: local, turn: 0.2, bend: [-52, -78 - 30 * h.t] }, null] : [null, null],
                hold: lift ? function (c) { c.save(); c.translate(local[0], local[1]); c.rotate(h.tilt); c.scale(0.84, 0.84); c.translate(-47, 30); A.teapot(c, 0); c.restore(); } : null
            });
            ctx.restore();
            // Tray, glasses, and the long stream of tea
            p.oval(table[0], table[1] + 4 * size, 46 * size, 14 * size, '#8f98a8', 2.6); p.oval(table[0], table[1], 46 * size, 14 * size, '#dfe4ec', 2.6); p.oval(table[0], table[1], 34 * size, 9 * size, '#c3cad6');
            GLASSES.forEach(function (at, i) { p.at(table[0] + at[0] * size, table[1] + at[1] * size, 0, size, function () { A.glass(ctx, clamp(cups - i, 0, 1)); }); });
            if (lift && time > 0.6 && time < POUR - 0.45) {
                const one = GLASSES[Math.min(2, Math.floor(cups))], c = Math.cos(h.tilt), s = Math.sin(h.tilt), a = [h.x + (-99 * c + 28 * s) * 0.84 * size, h.y + (-99 * s - 28 * c) * 0.84 * size], b = [table[0] + one[0] * size, table[1] + (one[1] - 14) * size];
                const path = [a, [b[0] - 3 * size, a[1] + 10 * size, b[0], b[1]]];
                p.way(path, A.INK, 7 * size); p.way(path, '#d9a520', 4 * size);
                if (Math.random() < 0.4) S.bit({ x: b[0], y: b[1], vx: S.rnd(-50, 50), vy: S.rnd(-90, -30), g: 700, life: 0.35, draw: function (k) { k.fillStyle = '#f4e6b8'; k.beginPath(); k.arc(0, 0, 2.6, 0, 7); k.fill(); } });
            }
        }
        // A finger shows the teapot when the tea is ready
        function hint(ctx) {
            if (now !== 'ready' || S.game.demo) return false;
            const at = pot();
            if (time > 1.2) A.finger(ctx, at[0], at[1] + 6 * size, 1.05, S.time * 2 % 1 < 0.5);
            return true;
        }
        return {
            layout: function (left, floor, scale) { x = left; y = floor; size = scale; },
            update: update, draw: draw, hint: hint, serve: serve,
            // Is this the teapot? Only when the tea is ready
            hit: function (px, py) { const at = pot(); return now === 'ready' && Math.hypot(px - at[0], py - at[1]) < 58 * size + 26; },
            state: function () { return { now: now, heat: heat, time: time, at: pot(), left: x - 162 * size }; }
        };
    };
}());
