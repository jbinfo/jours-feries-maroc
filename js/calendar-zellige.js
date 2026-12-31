/* Zellige designs of the custom calendar, with the real patterns of the zellige game: js/zellige-game-shapes.js and
   js/zellige-game-designs.js give the pieces, this file gives the colours and lays them around the calendar.
   As on a wall: flat pieces, white joints, and a line of special pieces where the zellige starts and where it stops.
   Load it after the two files of the game and js/calendar-designs.js. Every length is in millimetres. */
(function () {
    'use strict';

    const kit = window.CalendarDesigns.tools, designs = window.CalendarDesigns.list, Z = window.ZelligeShapes;
    const rect = kit.rect, fill = kit.fill, khatam = kit.khatam, clipped = kit.clipped, mix = kit.mix;
    const known = {};

    /* ---------- The pattern ---------- */
    // The pieces of one part of the wall, each one once
    function part(id) {
        if (known[id]) return known[id];
        const panel = Z.panel(id), size = panel.repeat || [panel.half * 2, panel.half * 2], seen = {};
        const tiles = panel.tiles.filter(function (tile) {
            if (panel.round) return true;
            const name = Math.round(tile.x * 40) + ',' + Math.round(tile.y * 40);
            if (seen[name] || tile.x < -size[0] / 2 - 0.001 || tile.x > size[0] / 2 + 0.001 || tile.y < -size[1] / 2 - 0.001 || tile.y > size[1] / 2 + 0.001) return false;
            seen[name] = true;
            return true;
        });
        known[id] = { panel: panel, size: size, tiles: tiles };
        return known[id];
    }
    // The fire gives three tones of each colour
    function tones(color) {
        return Z.TONES[color] || [mix(color, '#000000', 0.09), mix(color, '#ffffff', 0.09), mix(color, '#000000', 0.04)];
    }
    // glaze: colours for the roles W (white), K (dark), M (main), N, A and B
    function lay(ctx, id, glaze, area, unit, center) {
        const wall = part(id), panel = wall.panel, w = wall.size[0] * unit, h = wall.size[1] * unit, groups = {}, cx = center[0], cy = center[1];
        const from = panel.round ? [0, 0] : [Math.floor((area[0] - cx) / w - 0.5), Math.floor((area[1] - cy) / h - 0.5)], to = panel.round ? [0, 0] : [Math.ceil((area[0] + area[2] - cx) / w + 0.5), Math.ceil((area[1] + area[3] - cy) / h + 0.5)];
        const reach = 2.2 * unit;
        wall.tiles.forEach(function (tile, number) {
            const color = panel.role ? glaze[panel.role(tile.key)] : glaze[Z.COLORS[tile.color] || tile.color] || Z.COLORS[tile.color] || tile.color, all = tones(color);
            for (let i = from[0]; i <= to[0]; i++) {
                for (let j = from[1]; j <= to[1]; j++) {
                    const x = cx + i * w, y = cy + j * h, px = x + tile.x * unit, py = y + tile.y * unit;
                    if (!panel.round && (px < area[0] - reach || px > area[0] + area[2] + reach || py < area[1] - reach || py > area[1] + area[3] + reach)) continue;
                    const tone = all[(number * 7 + i * 5 + j * 3 + 99) % all.length];
                    (groups[tone] = groups[tone] || []).push([tile.points, x, y]);
                }
            }
        });
        // A few pieces at a time: one very long path is slow to draw
        const trace = function (list, draw) {
            for (let start = 0; start < list.length; start += 60) {
                ctx.beginPath();
                list.slice(start, start + 60).forEach(function (one) {
                    const points = one[0], last = points[points.length - 1].slice(-2);
                    ctx.moveTo(one[1] + last[0] * unit, one[2] + last[1] * unit);
                    points.forEach(function (p) {
                        if (p.length === 4) ctx.quadraticCurveTo(one[1] + p[0] * unit, one[2] + p[1] * unit, one[1] + p[2] * unit, one[2] + p[3] * unit);
                        else ctx.lineTo(one[1] + p[0] * unit, one[2] + p[1] * unit);
                    });
                    ctx.closePath();
                });
                draw();
            }
        };
        clipped(ctx, function () { ctx.beginPath(); if (panel.round) ctx.arc(cx, cy, panel.half * unit, 0, Math.PI * 2); else ctx.rect(area[0], area[1], area[2], area[3]); }, function () {
            if (!panel.round) rect(ctx, area[0], area[1], area[2], area[3], '#d8d4c8');
            ctx.lineJoin = 'round';
            Object.keys(groups).forEach(function (tone) {
                ctx.fillStyle = tone;
                trace(groups[tone], function () { ctx.fill(); });
            });
            ctx.lineWidth = Math.max(0.12, unit * 0.032);
            ctx.strokeStyle = 'rgba(38,33,30,.62)';
            Object.keys(groups).forEach(function (tone) { trace(groups[tone], function () { ctx.stroke(); }); });
        });
    }

    /* ---------- Special pieces, for the start and the end of the zellige ---------- */
    // Small squares on their corner between two flat bars
    function bar(ctx, x, y, w, size, glaze) {
        const count = Math.max(3, Math.round(w / size)), step = w / count, edge = size * 0.16;
        rect(ctx, x, y, w, size, glaze.W);
        for (let i = 0; i < count; i++) fill(ctx, [[x + (i + 0.5) * step, y + edge], [x + (i + 1) * step - 0.1, y + size / 2], [x + (i + 0.5) * step, y + size - edge], [x + i * step + 0.1, y + size / 2]], i % 2 ? glaze.M : glaze.K);
        rect(ctx, x, y, w, edge * 0.8, glaze.K);
        rect(ctx, x, y + size - edge * 0.8, w, edge * 0.8, glaze.K);
    }
    // The same line, from top to bottom
    function post(ctx, x, y, h, size, glaze) {
        ctx.save();
        ctx.translate(x + size, y);
        ctx.rotate(Math.PI / 2);
        bar(ctx, 0, 0, h, size, glaze);
        ctx.restore();
    }
    // Cherrafa: the merlons that close a wall. way: 1 points down, -1 points up
    function merlons(ctx, x, y, w, size, way, color, ground) {
        const count = Math.round(w / (size * 0.92)), step = w / count, k = way * size;
        if (ground) rect(ctx, x, way > 0 ? y : y - size, w, size, ground);
        for (let i = 0; i < count; i++) {
            const c = x + (i + 0.5) * step, a = step / 2;
            ctx.beginPath();
            ctx.moveTo(c - a * 0.94, y);
            [[0.94, 0.2], [0.6, 0.2], [0.6, 0.42], [0.34, 0.42], [0.34, 0.6]].forEach(function (p) { ctx.lineTo(c - a * p[0], y + k * p[1]); });
            ctx.quadraticCurveTo(c - a * 0.42, y + k * 0.8, c, y + k);
            ctx.quadraticCurveTo(c + a * 0.42, y + k * 0.8, c + a * 0.34, y + k * 0.6);
            [[0.34, 0.42], [0.6, 0.42], [0.6, 0.2], [0.94, 0.2], [0.94, 0]].forEach(function (p) { ctx.lineTo(c + a * p[0], y + k * p[1]); });
            ctx.closePath();
            ctx.fillStyle = color;
            ctx.fill();
        }
    }

    /* ---------- Shapes of the white space ---------- */
    // Corners: hollow (a quarter of a circle), steps (two steps) or straight
    function sheet(ctx, x, y, w, h, corner, r) {
        ctx.beginPath();
        if (corner === 'straight') { ctx.rect(x, y, w, h); return; }
        const turn = [[x, y, 1, 1], [x + w, y, -1, 1], [x + w, y + h, -1, -1], [x, y + h, 1, -1]];
        turn.forEach(function (one, i) {
            const px = one[0], py = one[1], sx = one[2], sy = one[3], along = i % 2 === 0;
            const list = [[0, 1], [0.5, 1], [0.5, 0.5], [1, 0.5], [1, 0]];
            if (!along) list.reverse();
            list.forEach(function (p, n) { const at = [px + sx * p[0] * r, py + sy * p[1] * r]; if (!i && !n) ctx.moveTo(at[0], at[1]); else ctx.lineTo(at[0], at[1]); });
        });
        ctx.closePath();
    }
    function hollow(ctx, x, y, w, h, r) {
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.arc(x + w, y, r, Math.PI, Math.PI / 2, true);
        ctx.arc(x + w, y + h, r, -Math.PI / 2, -Math.PI, true);
        ctx.arc(x, y + h, r, 0, -Math.PI / 2, true);
        ctx.arc(x, y, r, Math.PI / 2, 0, true);
        ctx.closePath();
    }
    // Pointed horseshoe arch standing on the sheet of the months, in one line
    function niche(ctx, box, e) {
        const x = box.x - e, w = box.w + e * 2, y = box.y - e, h = box.h + e * 2, ax = box.ax - e, aw = box.aw + e * 2, half = aw / 2, center = ax + half, top = box.top - e * 1.15, spring = box.spring, belly = aw * 0.035, rise = spring - top;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(ax, y);
        ctx.quadraticCurveTo(ax - belly * 1.5, spring + (y - spring) * 0.3, ax - belly, spring - rise * 0.16);
        ctx.bezierCurveTo(ax - belly * 0.2, spring - rise * 0.62, center - half * 0.42, top + rise * 0.14, center, top);
        ctx.bezierCurveTo(center + half * 0.42, top + rise * 0.14, ax + aw + belly * 0.2, spring - rise * 0.62, ax + aw + belly, spring - rise * 0.16);
        ctx.quadraticCurveTo(ax + aw + belly * 1.5, spring + (y - spring) * 0.3, ax + aw, y);
        ctx.lineTo(x + w, y);
        ctx.lineTo(x + w, y + h);
        ctx.lineTo(x, y + h);
        ctx.closePath();
    }
    function layers(ctx, shape, list) {
        list.forEach(function (one) { shape(one[0]); ctx.fillStyle = one[1]; ctx.fill(); });
    }

    /* ---------- Four ways to lay the zellige around the calendar ----------
       more: height added at the top when the visitor puts a photo there (js/calendar-photo.js) */
    const KINDS = {
        // All around the page
        frame: {
            layout: function (W, H, wide) {
                const side = 20, head = wide ? 25 : 34, foot = wide ? 14 : 17;
                return { head: { x: side, y: side, w: W - side * 2, h: head }, body: { x: side, y: side + head, w: W - side * 2, h: H - side * 2 - head - foot }, foot: { x: side, y: H - side - foot, w: W - side * 2, h: foot } };
            },
            draw: function (ctx, W, H, c, g, o) {
                lay(ctx, o.pattern, g, [0, 0, W, H], o.unit, [W / 2, H / 2]);
                const edge = 14.5, line = 2.6, x = edge, y = edge, w = W - edge * 2, h = H - edge * 2;
                if (o.corner === 'straight') {
                    // A line of special pieces on the four sides, a star where two lines meet
                    rect(ctx, x - line - 0.5, y - line - 0.5, w + line * 2 + 1, h + line * 2 + 1, g.K);
                    bar(ctx, x, y - line, w, line, g); bar(ctx, x, y + h, w, line, g); post(ctx, x - line, y, h, line, g); post(ctx, x + w, y, h, line, g);
                    rect(ctx, x, y, w, h, c.paper);
                    [[x, y], [x + w, y], [x, y + h], [x + w, y + h]].forEach(function (p) { p = [p[0] + (p[0] < W / 2 ? -1 : 1) * line / 2, p[1] + (p[1] < H / 2 ? -1 : 1) * line / 2]; [[3.6, g.K], [3.1, g.B], [2, g.W], [1.2, g.M]].forEach(function (s) { fill(ctx, khatam(p[0], p[1], s[0], 0), s[1]); }); });
                } else {
                    const shape = function (e) { if (o.corner === 'hollow') hollow(ctx, x - e, y - e, w + e * 2, h + e * 2, 6.6); else sheet(ctx, x - e, y - e, w + e * 2, h + e * 2, 'steps', 8); };
                    layers(ctx, shape, [[2, g.K], [1.5, g.B], [0.6, g.K], [0, c.paper]]);
                    [[x, y], [x + w, y], [x, y + h], [x + w, y + h]].forEach(function (p) { [[5, g.K], [4.4, g.B], [3.6, g.W], [2.3, g.M], [1.1, g.W]].forEach(function (s) { fill(ctx, khatam(p[0], p[1], s[0], 0), s[1]); }); });
                }
            }
        },
        // A wall with a great niche: the name stands in the arch
        niche: {
            center: true,
            layout: function (W, H, wide, more) {
                const side = 13, top = wide ? 8 : 10, head = (wide ? 38 : 56) + (more || 0), foot = wide ? 13 : 16, bottom = 14, start = top + head, inner = 4;
                const box = { x: side, y: start, w: W - side * 2, h: H - start - bottom, aw: wide ? 128 : Math.min(148, W - side * 2 - 26), top: top, spring: top + head * 0.72 };
                box.ax = (W - box.aw) / 2;
                return {
                    head: { x: W / 2 - box.aw * 0.4, y: top + head * 0.27, w: box.aw * 0.8, h: head * 0.7 }, niche: box,
                    body: { x: side + inner, y: start + 1, w: box.w - inner * 2, h: box.h - foot - 1 }, foot: { x: side + inner, y: H - bottom - foot, w: box.w - inner * 2, h: foot }
                };
            },
            draw: function (ctx, W, H, c, g, o, wide, more) {
                const box = this.layout(W, H, wide, more).niche;
                lay(ctx, o.pattern, g, [0, 0, W, H], o.unit, [W / 2, box.y]);
                layers(ctx, function (e) { niche(ctx, box, e); }, [[4.6, g.K], [4, g.W], [2.4, g.M], [1.3, g.W], [0.7, g.K], [0, c.paper]]);
                bar(ctx, 0, H - 6.4, W, 3.2, g);
                rect(ctx, 0, H - 3.2, W, 3.2, g.K);
            }
        },
        // The top of the page is a wall of zellige, closed by its merlons, with a white cartouche for the name
        wall: {
            layout: function (W, H, wide, more) {
                const tall = (wide ? 38 : 54) + (more || 0), margin = wide ? 11 : 10, foot = wide ? 13 : 16, bottom = 9, inX = wide ? 34 : 17, inY = wide ? 6.6 : 9;
                return {
                    tall: tall, head: { x: inX + 6, y: inY + 1.6, w: W - inX * 2 - 12, h: tall - inY * 2 - 1.2 }, box: [inX, inY, W - inX * 2, tall - inY * 2 + 2],
                    body: { x: margin, y: tall + 8.6, w: W - margin * 2, h: H - tall - 8.6 - foot - bottom }, foot: { x: margin, y: H - bottom - foot, w: W - margin * 2, h: foot }
                };
            },
            draw: function (ctx, W, H, c, g, o, wide, more) {
                const place = this.layout(W, H, wide, more), tall = place.tall, b = place.box, size = 6.4;
                rect(ctx, 0, 0, W, H, c.paper);
                lay(ctx, o.pattern, g, [0, 0, W, tall], o.unit, [W / 2, tall / 2]);
                bar(ctx, 0, 0, W, 2.8, g);
                bar(ctx, 0, tall - 1, W, 2.8, g);
                merlons(ctx, 0, tall + 1.8, W, size, 1, g.M);
                layers(ctx, function (e) { hollow(ctx, b[0] - e, b[1] - e, b[2] + e * 2, b[3] + e * 2, 5.4); }, [[2.2, g.K], [1.7, g.B], [0.7, g.K], [0, c.paper]]);
                lay(ctx, o.pattern, g, [0, H - 6, W, 6], o.unit, [W / 2, H - 3]);
                bar(ctx, 0, H - 8, W, 2, g);
            }
        },
        // Two great rosettes, one on each side of the name
        rosettes: {
            layout: function (W, H, wide, more) {
                const tall = (wide ? 40 : 56) + (more || 0), margin = wide ? 11 : 10, foot = wide ? 13 : 16, r = wide ? 22.4 : 31.4, side = r + 5;
                return {
                    tall: tall, r: r, head: { x: side, y: wide ? 5.5 : 9, w: W - side * 2, h: tall - (wide ? 9 : 15) },
                    body: { x: margin, y: tall + 8.6, w: W - margin * 2, h: H - tall - 8.6 - foot - 8.5 }, foot: { x: margin, y: H - 8.5 - foot, w: W - margin * 2, h: foot }
                };
            },
            draw: function (ctx, W, H, c, g, o, wide, more) {
                const place = this.layout(W, H, wide, more), tall = place.tall, half = part(o.pattern).panel.half;
                rect(ctx, 0, 0, W, H, c.paper);
                rect(ctx, 0, 0, W, tall, g.G);
                clipped(ctx, function () { ctx.beginPath(); ctx.rect(0, 0, W, tall); }, function () {
                    [0, W].forEach(function (x) {
                        [[2.4, g.B], [1.6, g.K], [0.8, g.W]].forEach(function (one) { kit.disc(ctx, x, tall / 2, place.r + one[0], one[1]); });
                        lay(ctx, o.pattern, g, [0, 0, 0, 0], place.r / half, [x, tall / 2]);
                    });
                });
                bar(ctx, 0, 0, W, 2.8, g);
                bar(ctx, 0, tall - 1, W, 2.8, g);
                merlons(ctx, 0, tall + 1.8, W, 6.4, 1, g.G);
                merlons(ctx, 0, H - 2.4, W, 4.6, -1, g.G);
                bar(ctx, 0, H - 2.8, W, 2.8, g);
            }
        }
    };

    /* ---------- The designs ----------
       glaze: white, dark, main colour, then three others, with the names used in the workshops of Fez */
    function add(o) {
        const kind = KINDS[o.kind], names = o.glaze.split(' ').map(function (name) { return Z.COLORS[name]; }), color = names[2];
        const glazes = function (main) { return { W: names[0], K: names[1], M: main, N: names[3], A: names[4], B: names[5], G: kit.readable(main, 0.09) }; };
        designs.push({
            id: o.id, color: color, center: !!kind.center, picture: o.kind === 'rosettes',
            colors: function (main) {
                const deep = kit.readable(main), dark = o.kind === 'rosettes';
                return { main: main, second: kit.readable(names[4]), paper: '#fffdf8', panel: '#ffffff', ink: '#26231f', headInk: dark ? '#ffffff' : deep, headSoft: dark ? '#f6dc9a' : kit.readable(names[o.soft || 4]), line: mix('#e8dcc0', main, 0.14) };
            },
            group: 'zellige',
            layout: function (W, H, wide) { return kind.layout(W, H, wide); },
            draw: function (ctx, W, H, c, wide) {
                const g = glazes(c.main);
                // Tetouan panels have their own colours: the main one follows the choice of the visitor
                g[color] = c.main;
                kind.draw(ctx, W, H, c, g, o, wide, this.photo ? this.layout(W, H, wide).body.y - kind.layout(W, H, wide).body.y : 0);
            }
        });
    }
    [
        { id: 'zsuns', pattern: 'suns', kind: 'frame', corner: 'hollow', unit: 3.9, glaze: 'byed khel farouzi khabouri tirkwa asli' },
        { id: 'zpetals', pattern: 'petals', kind: 'niche', unit: 4.6, glaze: 'byed khel braya farouzi tin khabouri' },
        { id: 'zktaf', pattern: 'ktaf', kind: 'niche', unit: 2.7, glaze: 'byed khel zenjari tirkwa asli khabouri' },
        { id: 'zcourt', pattern: 'court', kind: 'frame', corner: 'steps', unit: 6.2, glaze: 'byed khezzi zenjari nanai asli khabouri' },
        { id: 'znight', pattern: 'night', kind: 'wall', unit: 5, glaze: 'byed braya farouzi chibi zefzoufi khabouri' },
        { id: 'zmidnight', pattern: 'midnight', kind: 'rosettes', glaze: 'byed khel braya farouzi tirkwa khabouri' },
        { id: 'zorange', pattern: 'orange', kind: 'frame', corner: 'straight', unit: 4.8, glaze: 'byed khezzi limouni zenjari qehwi khabouri' },
        { id: 'zspring', pattern: 'spring', kind: 'wall', unit: 4.6, glaze: 'byed khel zenjari qesbouri tirkwa khabouri' },
        { id: 'zwhite', pattern: 'white', kind: 'niche', unit: 4.6, glaze: 'byed braya farouzi chibi braya khabouri' },
        { id: 'zrose', pattern: 'rose', kind: 'frame', corner: 'hollow', unit: 4.8, glaze: 'byed khel zefzoufi fanidi qehwi khabouri' },
        { id: 'zscales', pattern: 'scales', kind: 'wall', unit: 5, glaze: 'byed braya tirkwa farouzi zenjari khabouri' },
        { id: 'zwheat', pattern: 'wheat', kind: 'frame', corner: 'straight', unit: 4.6, glaze: 'byed khel asli bej qehwi khabouri' },
        { id: 'ztetouan', pattern: 'source', kind: 'niche', unit: 2.7, glaze: 'abyed khel_t zreq khder khder sfer' }
    ].forEach(add);
}());
