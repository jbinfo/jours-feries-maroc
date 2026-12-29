/* The finished rug flies over its region, with a child and the cat on it. Balls of wool to catch on the way.
   Uses the towns and people of the Ramadan game (js/ramadan-game-places.js, js/ramadan-game-art.js), in the golden light of the lamps.
   RugFlight(canvas, options) → { to, key, resize, stop, photo } */
(function () {
    'use strict';

    const H = 900, TIME = 15, BALLS = 14;

    window.RugFlight = function (canvas, options) {
        const art = window.RamadanGameArt, places = window.RamadanGamePlaces;
        if (!art || !places) return null;
        const ctx = canvas.getContext('2d'), rug = options.rug, rugs = window.RugGameRugs, sheet = rugs.draw(document.createElement('canvas'), rug, 4), next = art.dice(options.seed || 5), index = Math.max(0, places.list.indexOf(options.place));
        const land = document.createElement('canvas'), keys = {};
        let W = 1600, length = 3200, scale = 1, time = 0, last = 0, frame = 0, y = 520, wanted = 420, x = 0, caught = 0, stopped = false, over = false, trail = [], sparks = [];
        const balls = Array.from({ length: BALLS }, function (item, i) { return { u: 0.13 + i * 0.8 / BALLS, y: 400 + Math.sin(i * 0.9 + next() * 1.4) * 190, color: rug.colors[i % rug.colors.length], size: next.between(20, 27) }; });
        function resize() {
            const box = options.size ? { width: options.size, height: options.size } : canvas.getBoundingClientRect(), ratio = options.size ? 1 : Math.min(2, window.devicePixelRatio || 1);
            canvas.width = Math.max(1, Math.round(box.width * ratio));
            canvas.height = Math.max(1, Math.round(box.height * ratio));
            scale = canvas.height / H;
            W = canvas.width / scale;
            // The town is wider than the screen: it goes by under the rug
            length = Math.max(2600, W * 1.7);
            const detail = Math.min(scale, 1.2);
            land.width = Math.round(length * detail);
            land.height = Math.round(H * detail);
            const c = land.getContext('2d');
            c.scale(detail, detail);
            places.scene(c, length, options.seed || 5, index, 13, true);
        }
        const camera = function () { return (length - W) * Math.min(1, time / TIME); };
        // The rug seen from the side, cut in thin strips that go up and down like a wave
        function carpet(c, cx, cy, size, moment) {
            const strips = 36, long = size, deep = size * 0.34, skew = size * 0.13, w = sheet.width, h = sheet.height, wave = function (i) { return Math.sin(moment * 5.2 - i * 0.26) * size * (0.012 + i / strips * 0.03) - i / strips * size * 0.045; };
            c.save();
            c.translate(cx, cy);
            c.fillStyle = 'rgba(20,10,30,.28)';
            c.beginPath(); c.ellipse(0, H * 0.955 - cy, long * 0.4, deep * 0.16, 0, 0, Math.PI * 2); c.fill();
            for (let i = 0; i < strips; i++) {
                const a = wave(i), b = wave(i + 1), left = (i / strips - 0.5) * long;
                c.save();
                c.transform(-skew / w, deep / w, long / h, (b - a) * strips / h, left + skew / 2 - i / strips * long, a - deep / 2 - (b - a) * i);
                c.drawImage(sheet, 0, i * h / strips, w, h / strips + 1.5, 0, i * h / strips, w, h / strips + 1.5);
                // Light on the top of the waves
                c.fillStyle = b < a ? 'rgba(255,235,190,.10)' : 'rgba(30,10,30,.16)';
                c.fillRect(0, i * h / strips, w, h / strips + 1);
                c.restore();
            }
            // Fringes at both ends
            c.strokeStyle = '#f4e8cf'; c.lineWidth = 2.4;
            [[0, -1], [strips, 1]].forEach(function (end) { for (let n = 0; n <= 12; n++) { const px = (end[0] / strips - 0.5) * long + skew / 2 - n / 12 * skew, py = wave(end[0]) - deep / 2 + n / 12 * deep; c.beginPath(); c.moveTo(px, py); c.lineTo(px + end[1] * 13, py + 5 + Math.sin(moment * 7 + n) * 3); c.stroke(); } });
            const sit = function (at, down, action, zoom) { c.save(); c.translate((at - 0.5) * long, wave(at * strips) + down * deep); c.scale(zoom, zoom); action(); c.restore(); };
            sit(0.3, -0.1, function () { art.cat(c, 0, 1); }, size / 400);
            sit(0.62, 0.02, function () { art.child(c, [34, -178 + Math.sin(moment * 4) * 8], options.coat || '#2f7f9e', 0, 1, 0); }, size / 430);
            c.restore();
        }
        function ball(c, b, bx) {
            const r = b.size, bob = Math.sin(time * 3 + b.u * 40) * 7;
            c.save();
            c.translate(bx, b.y + bob);
            c.fillStyle = 'rgba(255,240,200,.22)'; c.beginPath(); c.arc(0, 0, r * 1.55, 0, Math.PI * 2); c.fill();
            c.fillStyle = b.color; c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.fill();
            c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 2;
            [-0.5, 0, 0.5].forEach(function (k) { c.beginPath(); c.ellipse(0, 0, r * 0.95, r * (0.35 + Math.abs(k)), 0.6 + k, 0.4, 2.6); c.stroke(); });
            c.restore();
        }
        const sizeOf = function () { return options.size ? W * 0.7 : Math.min(430, W * 0.62); };
        function paint(c, cam) {
            c.drawImage(land, cam / length * land.width, 0, W / length * land.width, land.height, 0, 0, W, H);
            trail.forEach(function (dot) { c.globalAlpha = Math.max(0, dot.life) * 0.8; c.fillStyle = dot.color; c.beginPath(); c.arc(dot.x - cam, dot.y, 5 * dot.life + 1, 0, Math.PI * 2); c.fill(); });
            c.globalAlpha = 1;
            balls.forEach(function (b) { if (!b.gone) ball(c, b, b.u * length - cam); });
            carpet(c, x, y, sizeOf(), time);
            sparks.forEach(function (dot) { c.globalAlpha = Math.max(0, dot.life); c.fillStyle = dot.color; c.fillRect(dot.x - cam, dot.y, 8, 8); });
            c.globalAlpha = 1;
        }
        function tick(now) {
            if (stopped) return;
            frame = requestAnimationFrame(tick);
            const step = Math.min(0.05, (now - (last || now)) / 1000);
            last = now;
            advance(step);
            ctx.setTransform(scale, 0, 0, scale, 0, 0);
            paint(ctx, camera());
        }
        function advance(step) {
            time += step;
            if (keys.up) wanted -= 620 * step;
            if (keys.down) wanted += 620 * step;
            wanted = Math.max(210, Math.min(690, wanted));
            y += (wanted - y) * Math.min(1, step * 6);
            // It arrives from the left, and leaves at the end
            const cam = camera(), size = sizeOf(), home = W * 0.42, leave = Math.max(0, time - TIME);
            x = -size + (home + size) * Math.min(1, time / 1.4) + leave * leave * 900;
            const from = x + cam - size * 0.5;
            if (trail.length < 60) trail.push({ x: from + next() * 20, y: y + (next() - 0.5) * 60, life: 1, color: next.pick(['#ffe9b0', '#ffd36b', '#ffffff']) });
            trail.forEach(function (dot) { dot.life -= step * 0.9; dot.y += step * 26; });
            trail = trail.filter(function (dot) { return dot.life > 0; });
            sparks.forEach(function (dot) { dot.life -= step * 1.5; dot.x += dot.dx * step; dot.y += dot.dy * step; dot.dy += 420 * step; });
            sparks = sparks.filter(function (dot) { return dot.life > 0; });
            balls.forEach(function (b) {
                const far = b.u * length - cam - x;
                if (b.gone || Math.abs(far) > size * 0.52 || b.y < y - size * 0.42 || b.y > y + size * 0.24) return;
                b.gone = true;
                caught++;
                for (let i = 0; i < 12; i++) sparks.push({ x: b.u * length, y: b.y, dx: (next() - 0.5) * 420, dy: -next() * 300, life: 1, color: i % 2 ? b.color : '#fff3c9' });
                if (options.on) options.on('wool', caught);
            });
            if (!over && time > TIME + 0.9) { over = true; if (options.on) options.on('end', caught); }
        }
        resize();
        if (options.still) { time = TIME * 0.45; y = 430; x = W * 0.51; ctx.setTransform(scale, 0, 0, scale, 0, 0); balls.length = 0; paint(ctx, camera()); }
        else frame = requestAnimationFrame(tick);
        return {
            total: BALLS,
            // The rug follows the finger. py: from the top of the screen, in pixels
            to: function (py) { wanted = py / canvas.clientHeight * H + 30; },
            key: function (name, on) { keys[name] = on; },
            resize: resize,
            // For the tests: some seconds at once, always well placed
            run: function (seconds) { for (let t = 0; t < seconds; t += 0.04) { const b = balls.filter(function (item) { return !item.gone && item.u * length - camera() - x > -80; })[0]; if (b) wanted = b.y + 40; advance(0.04); } return { caught: caught, over: over }; },
            stop: function () { stopped = true; cancelAnimationFrame(frame); }
        };
    };
    // One still picture of the rug in the sky, for the souvenir
    window.RugFlight.picture = function (canvas, options) { const flight = window.RugFlight(canvas, Object.assign({ still: true }, options)); if (flight) flight.stop(); return !!flight; };
}());
