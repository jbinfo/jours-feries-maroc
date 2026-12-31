/* Designs of the custom calendar, drawn in code: sharp at any print size, no image rights.
   This file: the drawing tools, ten designs about Morocco, and the base of the designs for businesses
   (js/calendar-food.js, js/calendar-trades.js and js/calendar-school.js). The other Amazigh designs are in js/calendar-amazigh.js.
   Every length is in millimetres. A design gives its colours, its layout and its background;
   js/calendar-maker.js writes the calendar on top. */
(function () {
    'use strict';

    const TAU = Math.PI * 2;

    /* ---------- Colours ---------- */
    function rgb(hex) {
        const value = parseInt(hex.slice(1), 16);
        return [value >> 16, (value >> 8) & 255, value & 255];
    }
    function mix(first, second, part) {
        const a = rgb(first), b = rgb(second);
        return '#' + a.map(function (value, i) {
            return Math.round(value + (b[i] - value) * part).toString(16).padStart(2, '0');
        }).join('');
    }
    function alpha(hex, part) {
        return 'rgba(' + rgb(hex).join(',') + ',' + part + ')';
    }
    function light(hex) {
        const parts = rgb(hex).map(function (value) {
            const part = value / 255;
            return part <= 0.03928 ? part / 12.92 : Math.pow((part + 0.055) / 1.055, 2.4);
        });
        return 0.2126 * parts[0] + 0.7152 * parts[1] + 0.0722 * parts[2];
    }
    // White or dark text, whichever is easier to read on this colour
    function textOn(hex) {
        return light(hex) > 0.36 ? '#22201c' : '#ffffff';
    }
    // The same colour, darkened until it can be read on a light paper
    function readable(hex, limit) {
        let color = hex;
        for (let i = 0; i < 12 && light(color) > (limit || 0.17); i++) color = mix(color, '#000000', 0.12);
        return color;
    }

    /* ---------- Shapes ---------- */
    // Always the same "random" numbers: the preview and the PDF are identical
    function random(seed) {
        let state = seed;
        return function () {
            state = (state * 16807) % 2147483647;
            return state / 2147483647;
        };
    }
    function path(ctx, points, close) {
        ctx.beginPath();
        points.forEach(function (point, i) { if (i) ctx.lineTo(point[0], point[1]); else ctx.moveTo(point[0], point[1]); });
        if (close !== false) ctx.closePath();
    }
    function fill(ctx, points, color) {
        path(ctx, points);
        ctx.fillStyle = color;
        ctx.fill();
    }
    function rect(ctx, x, y, w, h, color) {
        ctx.fillStyle = color;
        ctx.fillRect(x, y, w, h);
    }
    function disc(ctx, x, y, r, color) {
        ctx.beginPath();
        ctx.arc(x, y, r, 0, TAU);
        ctx.fillStyle = color;
        ctx.fill();
    }
    function ring(ctx, x, y, r, width, color) {
        ctx.beginPath();
        ctx.arc(x, y, r, 0, TAU);
        ctx.lineWidth = width;
        ctx.strokeStyle = color;
        ctx.stroke();
    }
    function roundRect(ctx, x, y, w, h, r) {
        const c = Math.min(r, w / 2, h / 2);
        ctx.beginPath();
        ctx.moveTo(x + c, y);
        ctx.arcTo(x + w, y, x + w, y + h, c);
        ctx.arcTo(x + w, y + h, x, y + h, c);
        ctx.arcTo(x, y + h, x, y, c);
        ctx.arcTo(x, y, x + w, y, c);
        ctx.closePath();
    }
    function card(ctx, x, y, w, h, r, color) {
        roundRect(ctx, x, y, w, h, r);
        ctx.fillStyle = color;
        ctx.fill();
    }
    function starPoints(x, y, outer, inner, count, turn) {
        const points = [];
        for (let i = 0; i < count * 2; i++) {
            const radius = i % 2 ? inner : outer, angle = (turn || 0) + i * Math.PI / count;
            points.push([x + Math.cos(angle) * radius, y + Math.sin(angle) * radius]);
        }
        return points;
    }
    // The eight-pointed star of zellige: two squares, one turned by 45 degrees
    function khatam(x, y, radius, turn) {
        return starPoints(x, y, radius, radius * 0.7654, 8, turn);
    }
    function gradient(ctx, x0, y0, x1, y1, stops) {
        const result = ctx.createLinearGradient(x0, y0, x1, y1);
        stops.forEach(function (stop) { result.addColorStop(stop[0], stop[1]); });
        return result;
    }
    function glow(ctx, x, y, r, color, strength) {
        const result = ctx.createRadialGradient(x, y, 0, x, y, r);
        result.addColorStop(0, alpha(color, strength));
        result.addColorStop(0.4, alpha(color, strength * 0.45));
        result.addColorStop(1, alpha(color, 0));
        ctx.fillStyle = result;
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    function clipped(ctx, shape, draw) {
        ctx.save();
        shape();
        ctx.clip();
        draw();
        ctx.restore();
    }
    // Place a drawing: move, resize, mirror
    function place(ctx, x, y, scale, draw, mirror) {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(mirror ? -scale : scale, scale);
        draw();
        ctx.restore();
    }
    // Smooth hills through a list of points, closed at the bottom
    function hill(ctx, points, bottom, color) {
        ctx.beginPath();
        ctx.moveTo(points[0][0], bottom);
        ctx.lineTo(points[0][0], points[0][1]);
        for (let i = 0; i < points.length - 1; i++) {
            const middle = (points[i][0] + points[i + 1][0]) / 2;
            ctx.bezierCurveTo(middle, points[i][1], middle, points[i + 1][1], points[i + 1][0], points[i + 1][1]);
        }
        ctx.lineTo(points[points.length - 1][0], bottom);
        ctx.closePath();
        ctx.fillStyle = color;
        ctx.fill();
    }
    // Pointed horseshoe arch, from the left foot to the right foot
    function archPath(ctx, x, w, foot, spring, top) {
        const half = w / 2, center = x + half, rise = spring - top, belly = w * 0.03;
        ctx.moveTo(x, foot);
        ctx.lineTo(x, spring + rise * 0.14);
        ctx.bezierCurveTo(x - belly * 1.3, spring - rise * 0.3, x + half * 0.12, top + rise * 0.26, center - half * 0.4, top + rise * 0.12);
        ctx.bezierCurveTo(center - half * 0.24, top + rise * 0.07, center - half * 0.09, top + rise * 0.05, center, top - rise * 0.03);
        ctx.bezierCurveTo(center + half * 0.09, top + rise * 0.05, center + half * 0.24, top + rise * 0.07, center + half * 0.4, top + rise * 0.12);
        ctx.bezierCurveTo(x + w - half * 0.12, top + rise * 0.26, x + w + belly * 1.3, spring - rise * 0.3, x + w, spring + rise * 0.14);
        ctx.lineTo(x + w, foot);
    }
    function door(ctx, x, w, foot, height, color, frame) {
        const top = foot - height, spring = top + Math.min(w * 0.62, height * 0.6);
        if (frame) {
            const edge = w * 0.16;
            ctx.beginPath();
            archPath(ctx, x - edge, w + edge * 2, foot, spring, top - edge * 1.3);
            ctx.fillStyle = frame;
            ctx.fill();
        }
        ctx.beginPath();
        archPath(ctx, x, w, foot, spring, top);
        ctx.fillStyle = color;
        ctx.fill();
    }

    /* ---------- Zellige: octagons and squares, white bands between the tiles ---------- */
    function zellige(ctx, x, y, w, h, cell, colors) {
        const half = cell / 2, side = cell / (1 + Math.SQRT2), angle = 67.5 * Math.PI / 180;
        const tan = Math.tan(Math.PI / 8);
        const step = tan * half / (Math.cos(angle) + tan * Math.sin(angle));
        const inner = step * Math.cos(angle) / Math.sin(Math.PI / 8);
        const small = side / 2, smallInner = small / (Math.cos(angle) + Math.sin(angle)) * Math.cos(angle) * Math.SQRT2;
        const columns = Math.ceil(w / cell / 2) + 1, rows = Math.ceil(h / cell / 2) + 1;
        const cx = x + w / 2, cy = y + h / 2, band = cell * 0.05;
        clipped(ctx, function () { ctx.beginPath(); ctx.rect(x, y, w, h); }, function () {
            rect(ctx, x, y, w, h, colors.ground);
            const lines = [];
            for (let i = -columns; i <= columns; i++) {
                for (let j = -rows; j <= rows; j++) {
                    const px = cx + i * cell, py = cy + j * cell, turn = Math.PI / 8;
                    const star = starPoints(px, py, half, inner, 8, 0);
                    fill(ctx, star, (i + j) % 2 ? colors.first : colors.second);
                    lines.push(star);
                    fill(ctx, starPoints(px, py, inner * 0.98, inner * 0.62, 8, turn), colors.white);
                    fill(ctx, starPoints(px, py, inner * 0.8, inner * 0.5, 8, turn), colors.third);
                    fill(ctx, khatam(px, py, inner * 0.46, 0), colors.white);
                    fill(ctx, khatam(px, py, inner * 0.33, 0), (i + j) % 2 ? colors.second : colors.first);
                    const square = starPoints(px + half, py + half, small, smallInner, 4, Math.PI / 4);
                    fill(ctx, square, colors.third);
                    fill(ctx, starPoints(px + half, py + half, small * 0.42, small * 0.42, 2, Math.PI / 4), colors.white);
                    lines.push(square);
                }
            }
            ctx.lineJoin = 'miter';
            [[band * 1.75, colors.joint], [band, colors.white]].forEach(function (pass) {
                ctx.lineWidth = pass[0];
                ctx.strokeStyle = pass[1];
                ctx.beginPath();
                lines.forEach(function (points) {
                    points.forEach(function (point, n) { if (n) ctx.lineTo(point[0], point[1]); else ctx.moveTo(point[0], point[1]); });
                    ctx.closePath();
                });
                ctx.stroke();
            });
        });
    }

    /* ---------- Small drawings ---------- */
    function palm(ctx, x, y, height, trunk, leaf, lean) {
        const tipX = x + (lean || 0) * height, tipY = y - height, width = height * 0.045;
        ctx.beginPath();
        ctx.moveTo(x - width, y);
        ctx.quadraticCurveTo(x - width * 0.4, y - height * 0.5, tipX - width * 0.5, tipY);
        ctx.lineTo(tipX + width * 0.5, tipY);
        ctx.quadraticCurveTo(x + width * 1.1, y - height * 0.5, x + width, y);
        ctx.closePath();
        ctx.fillStyle = trunk;
        ctx.fill();
        const size = height * 0.42;
        for (let i = 0; i < 11; i++) {
            const angle = -Math.PI * (1.18 - i * 0.136), dx = Math.cos(angle), dy = Math.sin(angle);
            const endX = tipX + dx * size, endY = tipY + dy * size * 0.62 + size * 0.34 * Math.abs(dx);
            const bendX = tipX + dx * size * 0.55, bendY = tipY + dy * size * 0.75 - size * 0.1;
            ctx.beginPath();
            ctx.moveTo(tipX, tipY);
            ctx.quadraticCurveTo(bendX, bendY - size * 0.09, endX, endY);
            ctx.quadraticCurveTo(bendX, bendY + size * 0.13, tipX, tipY + size * 0.03);
            ctx.closePath();
            ctx.fillStyle = i % 2 ? leaf : mix(leaf, '#000000', 0.16);
            ctx.fill();
        }
        disc(ctx, tipX - size * 0.06, tipY + size * 0.08, size * 0.055, '#b8642a');
        disc(ctx, tipX + size * 0.07, tipY + size * 0.09, size * 0.05, '#c9762f');
    }

    // One-humped camel looking to the right, 100 wide, feet at y = 0
    function camel(ctx, color, cloth) {
        ctx.fillStyle = color;
        // Far legs, a little lighter
        ctx.save();
        ctx.fillStyle = mix(color, '#d08a4a', 0.18);
        path(ctx, [[66, -42], [74, -40], [72, -22], [76, -2], [77, 0], [71, 0], [69, -20]]);
        ctx.fill();
        path(ctx, [[24, -44], [35, -40], [31, -26], [35, -2], [36, 0], [30, 0], [26, -24]]);
        ctx.fill();
        ctx.restore();
        ctx.beginPath();
        ctx.moveTo(11, -52);
        ctx.bezierCurveTo(13, -62, 22, -66, 30, -68);
        ctx.bezierCurveTo(35, -70, 38, -86, 46, -87);
        ctx.bezierCurveTo(54, -87, 57, -72, 63, -66);
        ctx.bezierCurveTo(69, -62, 75, -62, 78, -68);
        ctx.bezierCurveTo(81, -75, 80, -84, 83, -92);
        ctx.bezierCurveTo(84, -96, 86, -98, 88, -98);
        ctx.lineTo(88.5, -101);
        ctx.lineTo(91, -98);
        ctx.bezierCurveTo(95, -97, 100, -93, 102, -91);
        ctx.bezierCurveTo(104, -89, 103, -86, 100, -86);
        ctx.bezierCurveTo(97, -86, 94, -87, 91, -86);
        ctx.bezierCurveTo(90, -78, 91, -64, 84, -54);
        ctx.bezierCurveTo(80, -48, 74, -45, 70, -43);
        ctx.lineTo(66, -23);
        ctx.lineTo(67, -3);
        ctx.lineTo(69, 0);
        ctx.lineTo(62, 0);
        ctx.lineTo(61, -22);
        ctx.lineTo(60, -41);
        ctx.bezierCurveTo(52, -38, 38, -38, 31, -42);
        ctx.bezierCurveTo(28, -34, 24, -30, 22, -25);
        ctx.lineTo(24, -3);
        ctx.lineTo(26, 0);
        ctx.lineTo(19, 0);
        ctx.lineTo(16, -25);
        ctx.bezierCurveTo(17, -34, 13, -42, 12, -47);
        ctx.lineTo(9, -36);
        ctx.lineTo(7.5, -37);
        ctx.closePath();
        ctx.fill();
        if (cloth) {
            ctx.beginPath();
            ctx.moveTo(34, -73);
            ctx.bezierCurveTo(37, -84, 41, -89, 46, -89);
            ctx.bezierCurveTo(52, -89, 56, -80, 59, -71);
            ctx.lineTo(58, -50);
            ctx.lineTo(35, -50);
            ctx.closePath();
            ctx.fillStyle = cloth;
            ctx.fill();
            rect(ctx, 34.7, -58, 23.6, 2.6, '#f3d9a4');
            for (let i = 0; i < 6; i++) rect(ctx, 36 + i * 4, -50, 1.4, 4, '#f3d9a4');
        }
    }

    // Crenel with steps, as on the walls of Fes, Rabat and Marrakech
    function merlon(ctx, x, y, w, h, color) {
        const s = w / 7, t = h / 4;
        fill(ctx, [[x, y], [x, y - t], [x + s, y - t], [x + s, y - t * 2], [x + s * 2, y - t * 2], [x + s * 2, y - t * 3], [x + s * 3, y - t * 3],
            [x + s * 3, y - h], [x + s * 4, y - h], [x + s * 4, y - t * 3], [x + s * 5, y - t * 3], [x + s * 5, y - t * 2],
            [x + s * 6, y - t * 2], [x + s * 6, y - t], [x + w, y - t], [x + w, y]], color);
    }

    // Net of lozenges carved above the great gates
    function sebka(ctx, x, y, w, h, size, color, width) {
        clipped(ctx, function () { ctx.beginPath(); ctx.rect(x, y, w, h); }, function () {
            ctx.strokeStyle = color;
            ctx.lineWidth = width;
            ctx.lineJoin = 'round';
            ctx.beginPath();
            const rise = size * 1.45;
            for (let row = -1; row * rise / 2 < h + rise; row++) {
                for (let column = -1; column * size < w + size; column++) {
                    const cx = x + column * size + (row % 2 ? size / 2 : 0), cy = y + row * rise / 2;
                    ctx.moveTo(cx, cy - rise / 2);
                    ctx.quadraticCurveTo(cx + size * 0.1, cy - rise * 0.24, cx + size * 0.28, cy - rise * 0.24);
                    ctx.quadraticCurveTo(cx + size * 0.28, cy - rise * 0.06, cx + size / 2, cy);
                    ctx.quadraticCurveTo(cx + size * 0.28, cy + rise * 0.06, cx + size * 0.28, cy + rise * 0.24);
                    ctx.quadraticCurveTo(cx + size * 0.1, cy + rise * 0.24, cx, cy + rise / 2);
                    ctx.quadraticCurveTo(cx - size * 0.1, cy + rise * 0.24, cx - size * 0.28, cy + rise * 0.24);
                    ctx.quadraticCurveTo(cx - size * 0.28, cy + rise * 0.06, cx - size / 2, cy);
                    ctx.quadraticCurveTo(cx - size * 0.28, cy - rise * 0.06, cx - size * 0.28, cy - rise * 0.24);
                    ctx.quadraticCurveTo(cx - size * 0.1, cy - rise * 0.24, cx, cy - rise / 2);
                }
            }
            ctx.stroke();
        });
    }

    /* ---------- Woven and embroidered patterns, stitch by stitch ---------- */
    // color(u, v): colour of the stitch in column u, line v; null leaves the cloth
    function weave(ctx, x, y, columns, lines, size, color, seed) {
        const noise = random(seed);
        for (let v = 0; v < lines; v++) {
            for (let u = 0; u < columns; u++) {
                const value = color(u, v), shade = noise();
                if (!value) continue;
                ctx.fillStyle = mix(value, shade > 0.5 ? '#ffffff' : '#000000', Math.abs(shade - 0.5) * 0.16);
                ctx.fillRect(x + u * size, y + v * size, size * 1.02, size * 1.02);
            }
        }
        ctx.lineWidth = size * 0.09;
        ctx.strokeStyle = 'rgba(40,20,10,.16)';
        ctx.beginPath();
        for (let v = 0; v <= lines; v++) { ctx.moveTo(x, y + v * size); ctx.lineTo(x + columns * size, y + v * size); }
        ctx.stroke();
    }
    function crossStitch(ctx, x, y, columns, lines, size, filled, color) {
        const edge = size * 0.14;
        ctx.strokeStyle = color;
        ctx.lineWidth = size * 0.34;
        ctx.lineCap = 'round';
        ctx.beginPath();
        for (let v = 0; v < lines; v++) {
            for (let u = 0; u < columns; u++) {
                if (!filled(u, v)) continue;
                const left = x + u * size, top = y + v * size;
                ctx.moveTo(left + edge, top + edge); ctx.lineTo(left + size - edge, top + size - edge);
                ctx.moveTo(left + size - edge, top + edge); ctx.lineTo(left + edge, top + size - edge);
            }
        }
        ctx.stroke();
        ctx.lineCap = 'butt';
    }
    function modulo(value, count) {
        return ((value % count) + count) % count;
    }

    /* ---------- Layouts ---------- */
    // A frame all around the page: everything is written inside
    function framed(W, H, sideX, sideY, headHeight, footHeight) {
        const w = W - sideX * 2, h = H - sideY * 2;
        return {
            head: { x: sideX, y: sideY, w: w, h: headHeight },
            body: { x: sideX, y: sideY + headHeight, w: w, h: h - headHeight - footHeight },
            foot: { x: sideX, y: H - sideY - footHeight, w: w, h: footHeight }
        };
    }
    // A picture at the top with the company name in the sky, a coloured band at the bottom
    function scenic(W, H, wide) {
        const margin = wide ? 11 : 10, scene = wide ? 52 : 77, foot = wide ? 17 : 19;
        return {
            scene: scene,
            head: { x: margin, y: wide ? 4.5 : 7, w: W - margin * 2, h: wide ? 23 : 31 },
            body: { x: margin, y: scene + 2, w: W - margin * 2, h: H - scene - 4 - foot },
            foot: { x: margin, y: H - foot, w: W - margin * 2, h: foot, full: true }
        };
    }

    const designs = [];

    /* ---------- 1. Zellige of Fes ---------- */
    designs.push({
        id: 'zellige',
        color: '#14509e',
        colors: function (main) {
            return { main: main, second: '#0f7a5a', paper: '#fffdf8', panel: '#ffffff', ink: '#1d2a3a', headInk: readable(main), headSoft: '#0b6348', line: '#d9b56a' };
        },
        layout: function (W, H, wide) {
            return framed(W, H, 21, 21, wide ? 25 : 34, wide ? 14 : 17);
        },
        draw: function (ctx, W, H, c, wide) {
            const cell = W / Math.round(W / 16.4), tiles = {
                first: c.main, second: '#0f7a5a', third: '#e0a02d', white: '#fbf7ee', joint: '#26303e', ground: mix(c.main, '#121722', 0.8)
            };
            zellige(ctx, 0, 0, W, H, cell, tiles);
            const edge = 14.5;
            [[1.6, '#e0a02d'], [0.8, tiles.ground], [0, c.paper]].forEach(function (layer) {
                const e = edge - layer[0];
                concave(ctx, e, e, W - e * 2, H - e * 2, 6.4);
                ctx.fillStyle = layer[1];
                ctx.fill();
            });
            concave(ctx, edge + 2, edge + 2, W - edge * 2 - 4, H - edge * 2 - 4, 6.4);
            ctx.lineWidth = 0.35;
            ctx.strokeStyle = '#d9b56a';
            ctx.stroke();
            [[edge, edge], [W - edge, edge], [edge, H - edge], [W - edge, H - edge]].forEach(function (corner) {
                [[5.1, tiles.ground], [4.6, '#e0a02d'], [3.8, c.main], [2.1, '#fbf7ee'], [1.35, '#e0a02d']].forEach(function (layer) {
                    fill(ctx, khatam(corner[0], corner[1], layer[0], 0), layer[1]);
                });
            });
        }
    });
    // Rectangle with the corners cut by a quarter of a circle
    function concave(ctx, x, y, w, h, r) {
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.lineTo(x + w - r, y);
        ctx.arc(x + w, y, r, Math.PI, Math.PI / 2, true);
        ctx.lineTo(x + w, y + h - r);
        ctx.arc(x + w, y + h, r, -Math.PI / 2, -Math.PI, true);
        ctx.lineTo(x + r, y + h);
        ctx.arc(x, y + h, r, 0, -Math.PI / 2, true);
        ctx.lineTo(x, y + r);
        ctx.arc(x, y, r, Math.PI / 2, 0, true);
        ctx.closePath();
    }

    /* ---------- 2. The great gate ---------- */
    designs.push({
        id: 'gate',
        color: '#0c6b4f',
        center: true,
        colors: function (main) {
            return { main: main, second: '#a8481f', paper: '#fffaf0', panel: '#ffffff', ink: '#3a2417', headInk: readable(main), headSoft: '#a8481f', line: '#d9a562' };
        },
        layout: function (W, H, wide) {
            const side = wide ? 21 : 20, top = wide ? 19 : 25, head = wide ? 34 : 50, foot = wide ? 14 : 17, bottom = 9;
            return {
                head: { x: W / 2 - (wide ? 52 : 50), y: top + (wide ? 5 : 11), w: wide ? 104 : 100, h: head - (wide ? 6 : 13) },
                body: { x: side, y: top + head, w: W - side * 2, h: H - top - head - foot - bottom },
                foot: { x: side, y: H - foot - bottom, w: W - side * 2, h: foot },
                gate: { top: top, head: head, side: side - 5 }
            };
        },
        // The opening of the arch, also filled by the photo of the visitor (js/calendar-photo.js)
        arch: function (W, box, wide) {
            const w = box.arch || (wide ? 132 : W - box.side * 2 - 20);
            return { x: (W - w) / 2, w: w, foot: box.top + box.head + 12, spring: box.top + box.head * (wide ? 0.88 : 0.86), top: box.top + 7.9 };
        },
        opening: function (ctx, arch) {
            ctx.beginPath();
            archPath(ctx, arch.x, arch.w, arch.foot, arch.spring, arch.top);
        },
        draw: function (ctx, W, H, c, wide) {
            const box = this.layout(W, H, wide).gate, noise = random(41);
            const wallTop = wide ? 10.5 : 13;
            rect(ctx, 0, 0, W, wallTop + 2, gradient(ctx, 0, 0, 0, wallTop, [[0, '#7fc4dc'], [1, '#d6eef2']]));
            rect(ctx, 0, wallTop, W, H, gradient(ctx, 0, 0, 0, H, [[0, '#d98a4e'], [0.5, '#cc7a41'], [1, '#b86632']]));
            const count = Math.round(W / 12), step = W / count;
            for (let i = 0; i < count; i++) merlon(ctx, i * step + step * 0.08, wallTop + 0.1, step * 0.84, wide ? 6.5 : 8, '#d98a4e');
            // Rammed earth: soft lines and small holes
            for (let i = 0; i < 260; i++) {
                rect(ctx, noise() * W, wallTop + noise() * (H - wallTop), 3 + noise() * 14, 0.22, noise() > 0.5 ? 'rgba(90,40,10,.13)' : 'rgba(255,225,180,.16)');
            }
            for (let y = wallTop + 9; y < H; y += 17) {
                for (let x = 5; x < W; x += 13) rect(ctx, x + (Math.round(y) % 2) * 5, y, 1.1, 1.1, 'rgba(70,30,8,.3)');
            }
            // Carved frame with a green tile border
            const left = box.side, width = W - left * 2, top = box.top - 4;
            const edge = 4.6;
            rect(ctx, left - edge - 0.7, top - edge - 0.7, width + edge * 2 + 1.4, H, '#8c3d17');
            const tiles = { first: c.main, second: mix(c.main, '#000000', 0.25), third: '#e6b34a', white: '#f7eedb', joint: '#17382c', ground: mix(c.main, '#0c1512', 0.7) };
            zellige(ctx, left - edge, top - edge, width + edge * 2, edge, edge, tiles);
            zellige(ctx, left - edge, top, edge, H - top, edge, tiles);
            zellige(ctx, left + width, top, edge, H - top, edge, tiles);
            rect(ctx, left - 0.4, top - 0.4, width + 0.8, H, '#8c3d17');
            rect(ctx, left, top, width, H, '#e3a066');
            const opening = this.arch(W, box, wide), spring = opening.spring, arch = opening.w;
            sebka(ctx, left, top, width, box.head + 8, wide ? 7.4 : 8.4, '#b96a35', 0.75);
            sebka(ctx, left, top, width, box.head + 8, wide ? 7.4 : 8.4, '#f3c594', 0.24);
            // Arch: wide band, coloured stones, then the opening
            const ax = opening.x, peak = opening.top - 8.4;
            const layers = [[8.4, '#8c3d17'], [7.8, '#f7e6c8'], [6.6, null], [1.5, '#8c3d17'], [1, '#e6b34a']];
            layers.forEach(function (layer) {
                const e = layer[0];
                ctx.beginPath();
                archPath(ctx, ax - e, arch + e * 2, box.top + box.head + 12, spring, peak + 8.4 - e * 1.05);
                if (layer[1]) {
                    ctx.fillStyle = layer[1];
                    ctx.fill();
                    return;
                }
                ctx.save();
                ctx.clip();
                const cx = W / 2, cy = spring + 5;
                for (let i = 0; i < 58; i++) {
                    const from = Math.PI + (i - 4) * Math.PI / 50, to = from + Math.PI / 50 + 0.002;
                    ctx.beginPath();
                    ctx.moveTo(cx, cy);
                    ctx.lineTo(cx + Math.cos(from) * 220, cy + Math.sin(from) * 220);
                    ctx.lineTo(cx + Math.cos(to) * 220, cy + Math.sin(to) * 220);
                    ctx.closePath();
                    ctx.fillStyle = i % 2 ? c.main : '#f7eedb';
                    ctx.fill();
                }
                ctx.restore();
            });
            this.opening(ctx, opening);
            ctx.fillStyle = c.paper;
            ctx.fill();
            // Two medallions in the corners above the arch
            [left + (wide ? 34 : 12.5), W - left - (wide ? 34 : 12.5)].forEach(function (x) {
                const y = box.top + (wide ? 11 : 9), r = wide ? 9 : 7.6;
                disc(ctx, x, y, r + 0.8, '#8c3d17');
                disc(ctx, x, y, r, '#f7eedb');
                fill(ctx, khatam(x, y, r * 0.92, 0), c.main);
                fill(ctx, khatam(x, y, r * 0.66, Math.PI / 8), '#f7eedb');
                fill(ctx, khatam(x, y, r * 0.52, 0), '#e6b34a');
                fill(ctx, khatam(x, y, r * 0.24, 0), c.main);
            });
            // Panel of the months, with a carved line above it
            const start = box.top + box.head - 1.5;
            [[0, 1.8, '#8c3d17'], [0.4, 0.9, '#e6b34a']].forEach(function (line) {
                rect(ctx, left, start - 1.8 + line[0], (W - arch) / 2 - left, line[1], line[2]);
                rect(ctx, W - (W - arch) / 2, start - 1.8 + line[0], (W - arch) / 2 - left, line[1], line[2]);
            });
            rect(ctx, left, start, width, H - start, c.paper);
            rect(ctx, 0, H - 4.5, W, 4.5, '#8c3d17');
            zellige(ctx, 0, H - 4, W, 4, 4, tiles);
        }
    });

    /* ---------- 3. Amazigh rug ---------- */
    designs.push({
        id: 'rug',
        color: '#a62a22',
        colors: function (main) {
            return { main: main, second: '#23486a', paper: '#fbf3e2', panel: '#fffcf4', ink: '#33231a', headInk: readable(main), headSoft: '#23486a', line: '#d3b483' };
        },
        layout: function (W, H, wide) {
            return framed(W, H, wide ? 16 : 17, wide ? 29 : 39, wide ? 23 : 29, wide ? 14 : 17);
        },
        draw: function (ctx, W, H, c, wide) {
            const size = wide ? 1 : 1.15, columns = Math.floor((W - 4) / size), left = (W - columns * size) / 2;
            const cream = '#f6ead0', black = '#2a1c17', saffron = '#e0962a', indigo = '#23486a', red = c.main, green = '#5f7a3a';
            rect(ctx, 0, 0, W, H, c.paper);
            // Wool threads
            const noise = random(7);
            for (let i = 0; i < 900; i++) rect(ctx, noise() * W, noise() * H, 0.12, 2 + noise() * 4, 'rgba(150,110,60,.10)');
            const middle = (columns - 1) / 2;
            function diamonds(period, half, list) {
                return function (u, v) {
                    const distance = Math.abs(modulo(u - middle + period / 2, period) - period / 2) + Math.abs(v - half) * (period / 2) / (half + 0.5);
                    return list(Math.round(distance), u, v);
                };
            }
            const bands = [
                [2, function () { return black; }],
                [1, function () { return saffron; }],
                [5, function (u, v) { const p = modulo(Math.round(u - middle), 8), d = Math.abs(p - 4); return d <= v ? (d === v ? cream : indigo) : red; }],
                [1, function () { return cream; }],
                [1, function () { return black; }],
                [13, diamonds(22, 6, function (d) { return d < 2 ? saffron : d < 3 ? black : d < 5 ? cream : d < 6 ? black : d < 8 ? red : d < 9 ? cream : d < 10 ? black : null; })],
                [1, function () { return black; }],
                [1, function () { return cream; }],
                [3, function (u, v) { return modulo(Math.round(u - middle) + (v === 1 ? 2 : 0), 4) < 2 ? saffron : red; }],
                [1, function () { return black; }]
            ];
            if (wide) bands.splice(2, 1);
            const total = bands.reduce(function (sum, band) { return sum + band[0]; }, 0);
            function paint(top, flip) {
                let line = 0;
                bands.forEach(function (band, n) {
                    const count = band[0], y = flip ? top + (total - line - count) * size : top + line * size;
                    weave(ctx, left, y, columns, count, size, function (u, v) {
                        const color = band[1](u, flip ? count - 1 - v : v);
                        // Between the big lozenges: small ones, on a red ground
                        if (color || count !== 13) return color;
                        const p = Math.abs(modulo(u - middle, 22) - 11) + Math.abs(v - 6);
                        return p < 1.6 ? saffron : p < 2.6 ? black : p < 3.6 ? green : mix(red, '#000000', 0.12);
                    }, 11 + n);
                    line += count;
                });
            }
            const fringe = 3.4;
            [[0, fringe + 0.4], [H - fringe - 0.4, fringe + 0.4]].forEach(function (row, n) {
                for (let x = left + 0.6; x < W - left; x += 1.55) {
                    ctx.beginPath();
                    ctx.moveTo(x, n ? row[0] : row[0] + row[1]);
                    ctx.quadraticCurveTo(x + (noise() - 0.5) * 1.6, row[0] + row[1] / 2, x + (noise() - 0.5) * 1.4, n ? H - 0.3 : 0.3);
                    ctx.lineWidth = 0.5;
                    ctx.strokeStyle = noise() > 0.5 ? '#cbb083' : '#b99a68';
                    ctx.stroke();
                }
            });
            paint(fringe, false);
            paint(H - fringe - total * size, true);
            // Sides: a woven chain
            const start = fringe + total * size, lines = Math.floor((H - start * 2) / size), sideColumns = 7;
            const centerLine = (lines - 1) / 2;
            function chain(u, v) {
                if (u === 0) return black;
                if (u === sideColumns - 1) return black;
                const d = Math.abs(u - 3) + Math.abs(modulo(v - centerLine + 5, 10) - 5);
                return d < 1 ? cream : d < 2.1 ? saffron : d < 3.1 ? black : modulo(Math.round(v - centerLine), 20) < 10 ? red : red;
            }
            const stretch = (H - start * 2) / lines;
            ctx.save();
            ctx.translate(0, start);
            ctx.scale(1, stretch / size);
            weave(ctx, left, 0, sideColumns, lines, size, chain, 5);
            weave(ctx, W - left - sideColumns * size, 0, sideColumns, lines, size, chain, 6);
            ctx.restore();
        }
    });

    /* ---------- 4. Chefchaouen, the blue town ---------- */
    designs.push({
        id: 'chefchaouen',
        color: '#1f6fb5',
        colors: function (main) {
            return { main: main, second: '#d9772b', paper: '#f1f8fd', panel: '#ffffff', ink: '#17324a', headInk: '#123c62', headSoft: '#1f5f96', line: '#a9cfe9' };
        },
        layout: scenic,
        scene: function (ctx, W, H, c, wide) {
            const h = this.layout(W, H, wide).scene, noise = random(19);
            rect(ctx, 0, 0, W, h, gradient(ctx, 0, 0, 0, h, [[0, '#bfe3f5'], [0.55, '#e6f5fb'], [1, '#fdf3e2']]));
            const far = 0.52;
            fill(ctx, [[0, h], [0, h * (far + 0.12)], [W * 0.12, h * (far + 0.02)], [W * 0.2, h * (far + 0.1)], [W * 0.33, h * far], [W * 0.42, h * (far + 0.12)], [W * 0.55, h * (far + 0.04)], [W * 0.68, h * (far - 0.03)], [W * 0.8, h * (far + 0.1)], [W * 0.92, h * (far + 0.02)], [W, h * (far + 0.08)], [W, h]], '#9fc3d8');
            fill(ctx, [[0, h], [0, h * (far + 0.18)], [W * 0.16, h * (far + 0.12)], [W * 0.3, h * (far + 0.19)], [W * 0.5, h * (far + 0.13)], [W * 0.75, h * (far + 0.17)], [W, h * (far + 0.1)], [W, h]], '#7da98f');
            const blues = ['#3f93cf', '#5aa9dc', '#2f7fbe', '#8cc6e8', '#d8edf8', '#4c9fd6', '#b9dcf0'];
            const doors = ['#0f4c86', '#12609f', '#b3541e', '#0d3f72'];
            // The minaret of the great mosque, behind the last row of houses
            function minaret() {
                const mx = W * (wide ? 0.44 : 0.47), mw = wide ? 6 : 7.4, my = h * 0.55;
                rect(ctx, mx, my, mw, h - my, '#c98a55');
                rect(ctx, mx + mw * 0.68, my, mw * 0.32, h - my, '#b37442');
                [0.05, 0.14].forEach(function (part) { door(ctx, mx + mw * 0.32, mw * 0.34, my + h * (part + 0.065), h * 0.055, '#6d3f1d', '#f2dcb8'); });
                for (let i = 0; i < 4; i++) rect(ctx, mx + mw * (0.02 + i * 0.27), my - 1.1, mw * 0.16, 1.1, '#c98a55');
                rect(ctx, mx + mw * 0.32, my - 3.6, mw * 0.36, 3.6, '#c98a55');
                fill(ctx, [[mx + mw * 0.28, my - 3.6], [mx + mw * 0.5, my - 5.4], [mx + mw * 0.72, my - 3.6]], '#2d7d5a');
            }
            // Three rows of houses going down to the reader
            [[0.67, 0.105, 0.5], [0.81, 0.12, 0.75], [1.0, 0.15, 1]].forEach(function (row, level) {
                let x = -4, n = level * 3;
                if (level === 2) minaret();
                const unit = (wide ? 0.82 : 1) * row[2];
                while (x < W) {
                    const width = (15 + noise() * 11) * unit, height = h * row[1] * (1.1 + noise() * 0.65), y = h * row[0] - height;
                    const color = blues[(n * 3 + level) % blues.length];
                    rect(ctx, x, y, width, h - y, color);
                    rect(ctx, x + width * 0.86, y, width * 0.14, h - y, 'rgba(10,50,90,.13)');
                    // White limewash top, or a tiled edge
                    if (n % 3 === 1) {
                        rect(ctx, x - 0.4, y - 1.5 * unit, width + 0.8, 1.5 * unit, '#c5622b');
                        for (let t = x - 0.2; t < x + width; t += 1.5 * unit) disc(ctx, t + 0.6 * unit, y, 0.62 * unit, '#a94f20');
                    } else {
                        rect(ctx, x - 0.3, y - 0.9 * unit, width + 0.6, 0.9 * unit, '#ffffff');
                    }
                    const windowY = y + height * 0.2;
                    if (width > 11 * unit) {
                        [0.2, 0.62].forEach(function (part, side) {
                            if (side && n % 2) return;
                            const wx = x + width * part, ww = 2.7 * unit;
                            door(ctx, wx, ww, windowY + 4.2 * unit, 4.2 * unit, '#0f4c86', '#eef7fc');
                            ctx.strokeStyle = '#eef7fc';
                            ctx.lineWidth = 0.2 * unit;
                            ctx.beginPath();
                            ctx.moveTo(wx + ww / 2, windowY); ctx.lineTo(wx + ww / 2, windowY + 4.2 * unit);
                            ctx.moveTo(wx, windowY + 2.4 * unit); ctx.lineTo(wx + ww, windowY + 2.4 * unit);
                            ctx.stroke();
                        });
                    }
                    if (level === 2) {
                        const dw = 5.4 * unit, dx = x + width * 0.36, dh = Math.min(11.5 * unit, height * 0.62);
                        door(ctx, dx, dw, h, dh, doors[n % doors.length], n % 2 ? '#ffffff' : '#f0b34c');
                        for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) disc(ctx, dx + dw * (0.27 + i * 0.23), h - dh * (0.12 + j * 0.15), 0.2 * unit, '#f4d28a');
                        // Flower pots along the wall
                        [x + width * 0.12, x + width * 0.82].forEach(function (px, side) {
                            const flower = ['#e2453c', '#f3a72e', '#d9468f'][(n + side) % 3], s = unit * 1.15;
                            disc(ctx, px, h - 3.3 * s, 1.35 * s, '#4d8b4a');
                            [[-0.8, -3.9], [0.7, -4.1], [0, -3.1], [0.1, -4.8]].forEach(function (dot) { disc(ctx, px + dot[0] * s, h + dot[1] * s, 0.42 * s, flower); });
                            fill(ctx, [[px - 1.2 * s, h - 2.4 * s], [px + 1.2 * s, h - 2.4 * s], [px + 0.85 * s, h], [px - 0.85 * s, h]], '#c2612d');
                        });
                    }
                    x += width + (level === 2 ? 0 : -0.5);
                    n++;
                }
                if (level < 2) {
                    ctx.fillStyle = 'rgba(214,238,250,' + (0.22 - level * 0.1) + ')';
                    ctx.fillRect(0, h * 0.4, W, h * 0.6);
                }
            });
            rect(ctx, 0, h, W, 1.1, '#ffffff');
            rect(ctx, 0, h + 1.1, W, 0.5, c.main);
        }
    });

    /* ---------- 5. Sahara ---------- */
    designs.push({
        id: 'sahara',
        color: '#b4501c',
        colors: function (main) {
            return { main: main, second: '#7a2e4d', paper: '#fff6ea', panel: '#ffffff', ink: '#43220f', headInk: '#ffffff', headSoft: '#ffeecb', line: '#efc48c' };
        },
        layout: scenic,
        scene: function (ctx, W, H, c, wide) {
            const h = this.layout(W, H, wide).scene;
            rect(ctx, 0, 0, W, h, gradient(ctx, 0, 0, 0, h, [[0, '#451f56'], [0.28, '#8a2c55'], [0.5, '#c2453f'], [0.7, '#ee8437'], [0.86, '#fbbf5a'], [1, '#fcd989']]));
            const noise = random(23);
            for (let i = 0; i < 40; i++) disc(ctx, noise() * W, noise() * h * 0.3, 0.1 + noise() * 0.2, 'rgba(255,240,210,' + (0.35 + noise() * 0.5) + ')');
            const sx = W * 0.5, sy = h * 0.76, sr = wide ? 9.5 : 12.5;
            glow(ctx, sx, sy, sr * 3.4, '#ffe9a8', 0.75);
            disc(ctx, sx, sy, sr, '#fff0bf');
            hill(ctx, [[0, h * 0.74], [W * 0.16, h * 0.68], [W * 0.34, h * 0.77], [W * 0.52, h * 0.71], [W * 0.72, h * 0.77], [W * 0.88, h * 0.67], [W, h * 0.73]], h, '#eb8f3f');
            // Dunes: a sharp ridge, one side in the light, the other in the shade
            function ridge(peakX, peakY, leftX, rightX, lit, dark) {
                ctx.beginPath();
                ctx.moveTo(leftX, h);
                ctx.bezierCurveTo(leftX + (peakX - leftX) * 0.45, h * 0.99, leftX + (peakX - leftX) * 0.72, peakY + (h - peakY) * 0.12, peakX, peakY);
                ctx.bezierCurveTo(peakX + (rightX - peakX) * 0.3, peakY + (h - peakY) * 0.2, peakX + (rightX - peakX) * 0.5, h * 0.97, rightX, h);
                ctx.closePath();
                ctx.fillStyle = lit;
                ctx.fill();
                ctx.beginPath();
                ctx.moveTo(peakX, peakY);
                ctx.bezierCurveTo(peakX + (rightX - peakX) * 0.3, peakY + (h - peakY) * 0.2, peakX + (rightX - peakX) * 0.5, h * 0.97, rightX, h);
                ctx.lineTo(peakX - (peakX - leftX) * 0.1, h);
                ctx.bezierCurveTo(peakX + (rightX - peakX) * 0.14, h * 0.94, peakX - (peakX - leftX) * 0.1, peakY + (h - peakY) * 0.45, peakX, peakY);
                ctx.fillStyle = dark;
                ctx.fill();
            }
            rect(ctx, 0, h * 0.86, W, h * 0.14, '#dc7a30');
            ridge(W * 0.84, h * 0.6, W * 0.42, W * 1.25, '#e88a38', '#a94a22');
            ridge(W * 0.13, h * 0.64, -W * 0.3, W * 0.62, '#ea9440', '#b25325');
            ridge(W * 0.6, h * 0.8, W * 0.1, W * 1.1, '#f2a651', '#c4662c');
            hill(ctx, [[0, h * 0.94], [W * 0.25, h * 0.9], [W * 0.5, h * 0.93], [W * 0.75, h * 0.905], [W, h * 0.95]], h + 0.4, '#8f3b1c');
            // The caravan on the near dune
            const scale = wide ? 0.112 : 0.138, dark = '#3b1716';
            [0.25, 0.375, 0.5, 0.625].forEach(function (part, i) {
                const x = W * part, y = h * [0.905, 0.917, 0.93, 0.921][i];
                place(ctx, x, y + 0.2, scale, function () { camel(ctx, dark, ['#c23b2e', '#e2a02f', '#2f7d7a', '#c23b2e'][i]); });
                if (i < 3) {
                    ctx.beginPath();
                    ctx.moveTo(x + 101 * scale, y - 88 * scale);
                    ctx.quadraticCurveTo(x + W * 0.0625 + 50 * scale, y - 52 * scale, x + W * 0.125 + 10 * scale, y - 52 * scale);
                    ctx.lineWidth = 0.18;
                    ctx.strokeStyle = dark;
                    ctx.stroke();
                }
            });
            // The guide, with his blue turban
            const gx = W * 0.625 + 118 * scale, gy = h * 0.918, gs = wide ? 0.82 : 1;
            fill(ctx, [[gx - 1.5 * gs, gy + 0.3], [gx - 0.75 * gs, gy - 5.8 * gs], [gx + 0.75 * gs, gy - 5.8 * gs], [gx + 1.6 * gs, gy + 0.3]], '#2a5f9e');
            disc(ctx, gx, gy - 6.6 * gs, 0.85 * gs, dark);
            card(ctx, gx - 1.05 * gs, gy - 7.9 * gs, 2.1 * gs, 1.05 * gs, 0.5, '#2a5f9e');
            ctx.beginPath();
            ctx.moveTo(gx + 1.9 * gs, gy + 0.3); ctx.lineTo(gx + 2.1 * gs, gy - 6.6 * gs);
            ctx.lineWidth = 0.28; ctx.strokeStyle = dark; ctx.stroke();
            palm(ctx, W * 0.93, h * 0.955, h * 0.3, '#4a2217', '#3e5b34', -0.06);
            palm(ctx, W * 0.975, h * 0.965, h * 0.22, '#4a2217', '#4a6b3c', 0.05);
            palm(ctx, W * 0.045, h * 0.96, h * 0.26, '#4a2217', '#3e5b34', 0.05);
            rect(ctx, 0, h, W, 0.8, '#f7c76f');
        }
    });

    /* ---------- 6. Kasbah and Atlas ---------- */
    designs.push({
        id: 'kasbah',
        color: '#9a4a23',
        colors: function (main) {
            return { main: main, second: '#3f6b45', paper: '#fdf5ea', panel: '#ffffff', ink: '#3b2415', headInk: '#4a2413', headSoft: '#8a4a24', line: '#e2bd92' };
        },
        layout: scenic,
        scene: function (ctx, W, H, c, wide) {
            const h = this.layout(W, H, wide).scene, noise = random(31);
            rect(ctx, 0, 0, W, h, gradient(ctx, 0, 0, 0, h, [[0, '#f6d9a8'], [0.45, '#fbe9cb'], [1, '#fdf3e0']]));
            disc(ctx, W * 0.66, h * 0.3, wide ? 7 : 9, 'rgba(255,250,232,.7)');
            // The High Atlas with its snow
            const peaks = [[-0.02, 0.62], [0.06, 0.47], [0.13, 0.57], [0.23, 0.4], [0.31, 0.53], [0.4, 0.44], [0.48, 0.56], [0.6, 0.38], [0.7, 0.54], [0.78, 0.46], [0.88, 0.57], [0.95, 0.48], [1.02, 0.6]];
            peaks.forEach(function (p) { p[1] = 0.51 + (p[1] - 0.38) * 0.75; });
            const line = peaks.map(function (p) { return [W * p[0], h * p[1]]; });
            fill(ctx, [[-W * 0.02, h]].concat(line, [[W * 1.02, h]]), '#8f9fb4');
            peaks.forEach(function (p, i) {
                if (i % 2 === 0) return;
                const x = W * p[0], y = h * p[1], a = line[i - 1], b = line[i + 1], t = 0.52;
                const l = [x + (a[0] - x) * t, y + (a[1] - y) * t], r = [x + (b[0] - x) * t, y + (b[1] - y) * t], drop = h * 0.035;
                fill(ctx, [[x, y], r, [x + (r[0] - x) * 0.6, r[1] - drop * 0.6], [x + (r[0] - x) * 0.3, r[1] + drop * 0.6], [x, r[1] - drop * 0.5], [x + (l[0] - x) * 0.35, l[1] + drop * 0.7], [x + (l[0] - x) * 0.65, l[1] - drop * 0.6], l], '#ffffff');
                fill(ctx, [[x, y], b, [x + (b[0] - x) * 0.35, h * 0.75], [x + (b[0] - x) * 0.12, y + (b[1] - y) * 0.7]], 'rgba(60,72,100,.17)');
            });
            hill(ctx, [[0, h * 0.71], [W * 0.18, h * 0.67], [W * 0.38, h * 0.72], [W * 0.6, h * 0.67], [W * 0.82, h * 0.72], [W, h * 0.67]], h, '#c79a72');
            hill(ctx, [[0, h * 0.78], [W * 0.2, h * 0.76], [W * 0.5, h * 0.74], [W * 0.8, h * 0.78], [W, h * 0.76]], h, '#b9784a');
            // The village: walls and towers narrower at the top, cut patterns, corner points
            function tower(x, base, w, height, color) {
                const lean = w * 0.09, y = base - height, dark = mix(color, '#4a1f0c', 0.34), pale = mix(color, '#ffe6bf', 0.32);
                fill(ctx, [[x, base], [x + lean, y], [x + w - lean, y], [x + w, base]], color);
                fill(ctx, [[x + w * 0.74, base], [x + w * 0.74, y], [x + w - lean, y], [x + w, base]], mix(color, '#4a1f0c', 0.16));
                const inner = w - lean * 2, unit = inner / 7;
                [0, 6].forEach(function (i) { fill(ctx, [[x + lean + i * unit, y], [x + lean + (i + 0.5) * unit, y - unit * 1.7], [x + lean + (i + 1) * unit, y]], color); });
                for (let i = 2; i < 5; i++) rect(ctx, x + lean + i * unit + unit * 0.15, y - unit * 0.6, unit * 0.7, unit * 0.65, color);
                // Lozenge frieze and blind arches
                for (let i = 0; i < 6; i++) {
                    const cx = x + lean + unit * (i + 1), cy = y + unit * 1.5;
                    fill(ctx, [[cx, cy - unit * 0.55], [cx + unit * 0.42, cy], [cx, cy + unit * 0.55], [cx - unit * 0.42, cy]], i % 2 ? dark : pale);
                }
                rect(ctx, x + lean + unit * 0.4, y + unit * 2.4, unit * 6.2, unit * 0.22, dark);
                for (let i = 0; i < 3; i++) door(ctx, x + lean + unit * (1.05 + i * 1.85), unit * 1.05, y + unit * 5.1, unit * 2.1, dark, null);
                if (height > w * 1.5) for (let i = 0; i < 2; i++) rect(ctx, x + w * (0.3 + i * 0.3), y + height * 0.62, unit * 0.7, unit * 1.3, dark);
            }
            function wall(x, base, w, height, color) {
                rect(ctx, x, base - height, w, height, color);
                for (let t = x + 0.4; t < x + w - 1; t += 2) rect(ctx, t, base - height - 0.8, 1.1, 0.85, color);
                for (let t = x + 2.5; t < x + w - 2; t += 4.6) rect(ctx, t, base - height * 0.66, 0.9, 1.5, mix(color, '#4a1f0c', 0.42));
            }
            const u = wide ? 0.72 : 1, base = h * 0.95, m = W / 2;
            [['w', -52, 0.84, 34, 9, '#cf8a56'], ['t', -44, 0.82, 9, 17, '#c67d49'], ['t', 18, 0.81, 9, 19, '#c67d49'], ['w', 6, 0.83, 44, 10, '#cf8a56'], ['t', -22, 0.8, 10, 18, '#cc834e'], ['w', -30, 0.84, 50, 12, '#d6935e'], ['t', -5, 0.8, 11.5, 21.5, '#d18a54']].forEach(function (item) {
                (item[0] === 't' ? tower : wall)(m + item[1] * u, h * item[2], item[3] * u, item[4] * u, item[5]);
            });
            [['w', -66, 40, 10, '#b96d3a'], ['w', 26, 44, 11, '#b96d3a'], ['t', -70, 12, 20, '#b0632f'], ['t', -36, 13, 22, '#bd7340'], ['w', -26, 54, 14, '#c47a45'], ['t', 22, 13, 23, '#bd7340'], ['t', 58, 12, 18, '#b0632f']].forEach(function (item) {
                (item[0] === 't' ? tower : wall)(m + item[1] * u, base, item[2] * u, item[3] * u, item[4]);
            });
            door(ctx, m - 4 * u, 8 * u, base, 10.5 * u, '#5a2a12', '#e7b27c');
            // Oasis in front
            hill(ctx, [[0, h * 0.94], [W * 0.3, h * 0.95], [W * 0.5, h * 0.945], [W * 0.7, h * 0.95], [W, h * 0.93]], h + 0.4, '#5f7d45');
            for (let i = 0; i < 46; i++) disc(ctx, noise() * W, h * (0.955 + noise() * 0.03), 0.8 + noise() * 1.2, ['#4b6b38', '#6f8f4e', '#577a40'][i % 3]);
            [[0.05, 0.32, 0.05], [0.115, 0.25, -0.04], [0.17, 0.19, 0.06], [0.84, 0.21, -0.05], [0.895, 0.27, 0.03], [0.96, 0.33, -0.05]].forEach(function (p) {
                palm(ctx, W * p[0], h * 0.975, h * p[1], '#6b3e20', '#3f6b45', p[2]);
            });
            rect(ctx, 0, h - 0.2, W, 1, c.main);
        }
    });

    /* ---------- 7. The blue garden of Marrakech ---------- */
    designs.push({
        id: 'garden',
        color: '#2438a6',
        colors: function (main) {
            const dark = textOn(mix(main, '#4b6bff', 0.1)) === '#ffffff';
            return { main: main, second: '#2f7d4a', paper: '#fdfbf2', panel: '#ffffff', ink: '#1c2447', headInk: dark ? '#ffffff' : '#1c2447', headSoft: dark ? '#ffd94a' : '#1c2447', line: '#c9cfee' };
        },
        layout: scenic,
        scene: function (ctx, W, H, c, wide) {
            const h = this.layout(W, H, wide).scene, noise = random(53), s = wide ? 0.78 : 1;
            rect(ctx, 0, 0, W, h, gradient(ctx, 0, 0, 0, h, [[0, mix(c.main, '#000000', 0.12)], [1, mix(c.main, '#4b6bff', 0.28)]]));
            for (let i = 0; i < 150; i++) rect(ctx, noise() * W, noise() * h, 2 + noise() * 10, 0.16, 'rgba(255,255,255,.05)');
            const floor = h * 0.93;
            // Pale blue opening with carved screens, in the middle
            const cx = W / 2, ow = 30 * s, ot = h * 0.56;
            rect(ctx, cx - ow * 0.62, ot - 1.6, ow * 1.24, floor - ot + 1.6, '#ffd23f');
            rect(ctx, cx - ow * 0.56, ot, ow * 1.12, floor - ot, '#bfe6ea');
            sebka(ctx, cx - ow * 0.56, ot, ow * 1.12, floor - ot, 3.6 * s, '#5fb3bd', 0.4);
            door(ctx, cx - 5 * s, 10 * s, floor, (floor - ot) * 0.86, '#12206b', '#ffd23f');
            rect(ctx, 0, floor, W, h - floor, '#d9603a');
            for (let x = 0; x < W; x += 4) rect(ctx, x, floor, 0.22, h - floor, 'rgba(90,20,5,.35)');
            rect(ctx, 0, floor, W, 0.5, '#f3a27e');

            function pot(x, w, height, color) {
                fill(ctx, [[x - w * 0.44, floor - height], [x + w * 0.44, floor - height], [x + w * 0.31, floor + 0.9], [x - w * 0.31, floor + 0.9]], color);
                fill(ctx, [[x + w * 0.14, floor - height], [x + w * 0.44, floor - height], [x + w * 0.31, floor + 0.9], [x + w * 0.1, floor + 0.9]], 'rgba(90,40,0,.14)');
                rect(ctx, x - w * 0.5, floor - height - w * 0.13, w, w * 0.17, mix(color, '#ffffff', 0.16));
            }
            function column(x, base, w, height, color) {
                card(ctx, x - w / 2, base - height, w, height + w / 2, w / 2, color);
                ctx.lineWidth = w * 0.07;
                [-0.24, 0, 0.24].forEach(function (part, i) {
                    ctx.strokeStyle = i === 2 ? 'rgba(10,50,25,.4)' : 'rgba(225,250,200,.4)';
                    ctx.beginPath(); ctx.moveTo(x + part * w, base - height + w * 0.35); ctx.lineTo(x + part * w, base); ctx.stroke();
                });
            }
            function arm(x, y, w, reach, up, color) {
                const side = reach > 0 ? 1 : -1;
                ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = color;
                ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + reach - side * w * 0.4, y); ctx.quadraticCurveTo(x + reach, y, x + reach, y - w * 0.5); ctx.lineTo(x + reach, y - up); ctx.stroke();
                ctx.lineCap = 'butt';
            }
            function agave(x, base, size, color) {
                for (let i = 0; i < 11; i++) {
                    const order = [0, 10, 1, 9, 2, 8, 3, 7, 4, 6, 5][i], angle = -Math.PI * (0.06 + order * 0.088), length = size * (0.8 + 0.25 * Math.sin(-angle));
                    const tx = x + Math.cos(angle) * length, ty = base + Math.sin(angle) * length, nx = -Math.sin(angle) * size * 0.09, ny = Math.cos(angle) * size * 0.09;
                    ctx.beginPath(); ctx.moveTo(x - nx * 0.7, base - ny * 0.7);
                    ctx.quadraticCurveTo(x + Math.cos(angle) * length * 0.45 - nx * 1.5, base + Math.sin(angle) * length * 0.45 - ny * 1.5, tx, ty);
                    ctx.quadraticCurveTo(x + Math.cos(angle) * length * 0.45 + nx * 1.5, base + Math.sin(angle) * length * 0.45 + ny * 1.5, x + nx * 0.7, base + ny * 0.7);
                    ctx.closePath(); ctx.fillStyle = i % 2 ? color : mix(color, '#0c3b28', 0.28); ctx.fill();
                }
            }
            function pads(x, base, size, color) {
                [[0, -0.55, 0.36, 0.55, 0], [-0.38, -1.25, 0.3, 0.44, -0.5], [0.4, -1.2, 0.3, 0.46, 0.5], [0.02, -1.55, 0.28, 0.42, 0.05], [-0.72, -1.72, 0.22, 0.32, -0.6], [0.78, -1.72, 0.22, 0.34, 0.5]].forEach(function (p, i) {
                    ctx.beginPath(); ctx.ellipse(x + p[0] * size, base + p[1] * size, p[2] * size, p[3] * size, p[4], 0, TAU);
                    ctx.fillStyle = i % 2 ? color : mix(color, '#0c3b28', 0.18); ctx.fill();
                    for (let d = 0; d < 6; d++) disc(ctx, x + p[0] * size + Math.cos(d) * p[2] * size * 0.55, base + p[1] * size + Math.sin(d) * p[3] * size * 0.6, size * 0.025, 'rgba(240,255,210,.75)');
                });
                [[-0.78, -2.06], [0.9, -2.05], [0.06, -2.0]].forEach(function (p) { disc(ctx, x + p[0] * size, base + p[1] * size, size * 0.1, '#e8457a'); });
            }
            const g1 = '#3f8f55', g2 = '#5aa765', g3 = '#7fb8a0', yellow = '#ffc629', orange = '#f0762b', sky = '#8fd0dc';
            function side(mirror) {
                const X = function (value) { return mirror ? W - value * s : value * s; }, d = mirror ? -1 : 1;
                // Bamboo at the edge, then cacti and pots
                for (let i = 0; i < 4; i++) {
                    const bx = X(1.6 + i * 2.6), top = h * (0.56 + (i % 2) * 0.05);
                    rect(ctx, bx - 0.5 * s, top, 1 * s, floor - top, i % 2 ? '#8fae4a' : '#a8c45c');
                    for (let y = top + 3; y < floor; y += 4.2) rect(ctx, bx - 0.65 * s, y, 1.3 * s, 0.35, '#5f7d2c');
                    for (let n = 0; n < 5; n++) {
                        const ly = top + n * 2.9;
                        ctx.beginPath(); ctx.moveTo(bx, ly); ctx.quadraticCurveTo(bx + d * 2.4 * s, ly - 2.2 * s, bx + d * 5 * s, ly + 0.6 * s); ctx.quadraticCurveTo(bx + d * 2.6 * s, ly - 0.4 * s, bx, ly); ctx.fillStyle = n % 2 ? '#5c8f3c' : '#79ac4b'; ctx.fill();
                    }
                }
                column(X(16.5), floor, 4.2 * s, h * 0.36, g1);
                arm(X(16.5), floor - h * 0.13, 2.6 * s, d * 5 * s, h * 0.13, g1);
                arm(X(16.5), floor - h * 0.2, 2.4 * s, -d * 4.6 * s, h * 0.09, g1);
                column(X(29), floor - 5 * s, 3.4 * s, h * 0.24, g2);
                column(X(32.2), floor - 5 * s, 2.8 * s, h * 0.17, mix(g2, '#0c3b28', 0.15));
                column(X(26.2), floor - 5 * s, 2.6 * s, h * 0.13, mix(g2, '#0c3b28', 0.22));
                pot(X(29), 11 * s, 6.4 * s, yellow);
                agave(X(44), floor - 6 * s, 12.5 * s, g3);
                pot(X(44), 9 * s, 6 * s, orange);
                pads(X(58.5), floor - 4.2 * s, 5.6 * s, mix(g1, '#a5d86a', 0.25));
                pot(X(58.5), 8.4 * s, 5.4 * s, sky);
                disc(ctx, X(70), floor - 6.6 * s, 3.5 * s, g2);
                for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.ellipse(X(70), floor - 6.6 * s, Math.abs(i) * 1.45 * s + 0.05, 3.45 * s, 0, 0, TAU); ctx.lineWidth = 0.22; ctx.strokeStyle = 'rgba(235,255,210,.55)'; ctx.stroke(); }
                disc(ctx, X(70), floor - 10 * s, 0.85 * s, '#e8457a');
                pot(X(70), 7.4 * s, 4 * s, yellow);
                if (wide) {
                    column(X(86), floor - 4 * s, 3.8 * s, h * 0.27, g1);
                    arm(X(86), floor - h * 0.17, 2.3 * s, d * 4.4 * s, h * 0.08, g1);
                    pot(X(86), 9 * s, 5 * s, orange);
                    agave(X(103), floor - 5 * s, 11 * s, g3);
                    pot(X(103), 8.4 * s, 5 * s, yellow);
                    pads(X(119), floor - 4 * s, 5 * s, mix(g1, '#a5d86a', 0.25));
                    pot(X(119), 8 * s, 5 * s, sky);
                }
            }
            side(false);
            side(true);
            rect(ctx, 0, h, W, 0.9, '#ffd23f');
        }
    });

    /* ---------- 8. Night of lanterns ---------- */
    designs.push({
        id: 'lanterns',
        color: '#4a2b7a',
        colors: function (main) {
            return { main: main, second: '#a86a12', paper: '#fff9ec', panel: '#ffffff', ink: '#2c2145', headInk: '#ffffff', headSoft: '#ffd98a', line: '#e4cf9c' };
        },
        layout: scenic,
        scene: function (ctx, W, H, c, wide) {
            const h = this.layout(W, H, wide).scene, noise = random(67), s = wide ? 0.74 : 1;
            const night = mix(c.main, '#0c0a26', 0.62), dusk = mix(c.main, '#c0527a', 0.25);
            rect(ctx, 0, 0, W, H, c.paper);
            rect(ctx, 0, 0, W, h, gradient(ctx, 0, 0, 0, h, [[0, night], [0.6, mix(c.main, '#16103c', 0.35)], [1, dusk]]));
            for (let i = 0; i < 90; i++) disc(ctx, noise() * W, noise() * h * 0.75, 0.08 + noise() * 0.24, 'rgba(255,240,205,' + (0.3 + noise() * 0.6) + ')');
            // Roofs of the medina and minarets in the distance
            const far = mix(night, '#000000', 0.25);
            let x = 0;
            while (x < W) { const w = 7 + noise() * 12; rect(ctx, x, h * (0.84 + noise() * 0.07), w + 0.3, h, far); x += w; }
            [0.3, 0.68].forEach(function (part, i) {
                const mx = W * part, mw = (i ? 6 : 7.5) * s, my = h * (i ? 0.66 : 0.6);
                rect(ctx, mx, my, mw, h - my, far);
                for (let n = 0; n < 4; n++) rect(ctx, mx + mw * (0.02 + n * 0.27), my - 1, mw * 0.15, 1.1, far);
                rect(ctx, mx + mw * 0.32, my - 4.4 * s, mw * 0.36, 4.6 * s, far);
                fill(ctx, [[mx + mw * 0.28, my - 4.3 * s], [mx + mw * 0.5, my - 6.6 * s], [mx + mw * 0.72, my - 4.3 * s]], far);
                [0, 1, 2].forEach(function (n) { disc(ctx, mx + mw * 0.5, my - (7 + n * 0.95) * s, (0.5 - n * 0.1) * s, far); });
                door(ctx, mx + mw * 0.34, mw * 0.32, my + 7 * s, 3.6 * s, '#ffcf6b', null);
            });
            for (let i = 0; i < 26; i++) rect(ctx, noise() * W, h * (0.92 + noise() * 0.05), 0.7, 1.1, 'rgba(255,205,105,' + (0.4 + noise() * 0.5) + ')');

            const brass = '#d99b2b', pale = '#ffe9b0', deep = '#8a5510';
            // A lantern hanging at (0, 0), about 10 wide and 27 high
            function lantern(glass) {
                glow(ctx, 0, 13, 26, '#ffcf6b', 0.62);
                disc(ctx, 0, 0.8, 0.9, brass);
                disc(ctx, 0, 0.8, 0.45, deep);
                ctx.beginPath(); ctx.moveTo(-0.6, 1.5); ctx.bezierCurveTo(-0.8, 4, -4.6, 4.2, -4.8, 7.6); ctx.lineTo(4.8, 7.6); ctx.bezierCurveTo(4.6, 4.2, 0.8, 4, 0.6, 1.5); ctx.closePath(); ctx.fillStyle = brass; ctx.fill();
                for (let i = -2; i <= 2; i++) disc(ctx, i * 1.5, 6.3 - Math.abs(i) * 0.05, 0.36, pale);
                rect(ctx, -5.3, 7.4, 10.6, 0.9, deep);
                // Six-sided body with coloured glass
                const body = [[-5, 8.3], [5, 8.3], [6, 13.5], [4, 19.5], [-4, 19.5], [-6, 13.5]];
                fill(ctx, body, brass);
                const middle = gradient(ctx, 0, 8, 0, 20, [[0, '#ffe08a'], [0.5, '#fff6d2'], [1, '#ffb347']]);
                fill(ctx, [[-1.8, 9], [1.8, 9], [2.2, 13.6], [1.5, 18.9], [-1.5, 18.9], [-2.2, 13.6]], middle);
                fill(ctx, [[-4.5, 9], [-2.4, 9], [-2.8, 13.6], [-2.1, 18.9], [-3.6, 18.9], [-5.4, 13.6]], glass);
                fill(ctx, [[4.5, 9], [2.4, 9], [2.8, 13.6], [2.1, 18.9], [3.6, 18.9], [5.4, 13.6]], glass);
                fill(ctx, khatam(0, 13.6, 1.75, 0), brass);
                fill(ctx, khatam(0, 13.6, 1.05, 0), '#fffbe6');
                [[0, 10.6], [0, 17]].forEach(function (p) { fill(ctx, [[p[0], p[1] - 0.8], [p[0] + 0.8, p[1]], [p[0], p[1] + 0.8], [p[0] - 0.8, p[1]]], brass); });
                [-3.8, 3.8].forEach(function (px) { [11, 13.7, 16.4].forEach(function (py) { disc(ctx, px, py, 0.42, 'rgba(255,248,214,.9)'); }); });
                rect(ctx, -4.4, 19.3, 8.8, 0.8, deep);
                ctx.beginPath(); ctx.moveTo(-3.6, 20.1); ctx.quadraticCurveTo(-2.6, 23, 0, 24); ctx.quadraticCurveTo(2.6, 23, 3.6, 20.1); ctx.closePath(); ctx.fillStyle = brass; ctx.fill();
                disc(ctx, 0, 24.6, 0.7, brass);
                ctx.lineWidth = 0.22; ctx.strokeStyle = brass; ctx.beginPath(); ctx.moveTo(0, 25); ctx.lineTo(0, 27.5); ctx.stroke();
            }
            const glass = ['#d8432f', '#1f8f83', '#2b6fc4', '#b8327a', '#e07a1f'];
            const list = wide
                ? [[0.035, 27, 0.85], [0.12, 31, 0.6], [0.2, 28.5, 0.75], [0.37, 31, 0.6], [0.47, 28, 0.82], [0.56, 31, 0.62], [0.8, 28.5, 0.75], [0.88, 31, 0.6], [0.965, 27, 0.85]]
                : [[0.06, 41, 1.0], [0.19, 46, 0.72], [0.4, 43, 0.8], [0.52, 47, 0.98], [0.62, 43, 0.66], [0.81, 46, 0.72], [0.94, 41, 1.0]];
            list.forEach(function (item, i) {
                const lx = W * item[0];
                ctx.lineWidth = 0.22; ctx.strokeStyle = 'rgba(255,214,130,.55)';
                ctx.beginPath(); ctx.moveTo(lx, 0); ctx.lineTo(lx, item[1]); ctx.stroke();
                place(ctx, lx, item[1], item[2] * (wide ? 0.86 : 1), function () { lantern(glass[i % glass.length]); });
            });
            rect(ctx, 0, h, W, 0.9, brass);
        }
    });

    /* ---------- 9. Mint tea ---------- */
    designs.push({
        id: 'tea',
        color: '#1d7a4f',
        colors: function (main) {
            return { main: main, second: '#b07a1e', paper: '#f7faf0', panel: '#ffffff', ink: '#1f3527', headInk: readable(main, 0.1), headSoft: '#8d5f12', line: '#cfdcb8' };
        },
        layout: scenic,
        scene: function (ctx, W, H, c, wide) {
            const h = this.layout(W, H, wide).scene, s = wide ? 0.68 : 1, table = h * 0.9;
            rect(ctx, 0, 0, W, h, gradient(ctx, 0, 0, 0, h, [[0, '#e4f1cf'], [1, '#f8f3d9']]));
            sebka(ctx, 0, 0, W, table, 12, 'rgba(110,150,80,.15)', 0.45);
            // Carved table
            rect(ctx, 0, table, W, h - table, '#8f5527');
            rect(ctx, 0, table, W, 0.9, '#c07f45');
            for (let x = 3; x < W; x += 6) fill(ctx, khatam(x, table + (h - table) * 0.58, 1.5, 0), '#d8a05e');

            const silver = '#e8ecee', shade = '#9fb0b6', dark = '#5f7178', gold = '#d6a02b';
            // Moroccan teapot, 40 wide, spout to the right, foot at y = 0
            function teapot() {
                ctx.lineJoin = 'round';
                // Handle
                ctx.beginPath(); ctx.moveTo(-9, -20); ctx.bezierCurveTo(-21, -25, -23, -8, -10, -7.5); ctx.lineWidth = 2; ctx.strokeStyle = dark; ctx.stroke();
                ctx.lineWidth = 1.3; ctx.strokeStyle = silver; ctx.stroke();
                // Spout, a long swan neck
                ctx.beginPath(); ctx.moveTo(7, -7); ctx.bezierCurveTo(16, -7, 13, -19, 21.5, -24); ctx.lineTo(23.5, -22.4); ctx.bezierCurveTo(17.5, -17, 19.5, -10, 9.5, -13.5); ctx.closePath(); ctx.fillStyle = shade; ctx.fill();
                ctx.lineWidth = 0.35; ctx.strokeStyle = dark; ctx.stroke();
                // Feet
                [-6, 0, 6].forEach(function (x) { ctx.beginPath(); ctx.moveTo(x - 1.3, -3); ctx.lineTo(x + 1.3, -3); ctx.lineTo(x + 0.7, 0); ctx.lineTo(x - 0.7, 0); ctx.closePath(); ctx.fillStyle = dark; ctx.fill(); });
                // Belly
                ctx.beginPath(); ctx.moveTo(-6, -23.5); ctx.bezierCurveTo(-7, -19, -12.5, -17, -12.5, -10); ctx.bezierCurveTo(-12.5, -5, -8.5, -2.6, 0, -2.6); ctx.bezierCurveTo(8.5, -2.6, 12.5, -5, 12.5, -10); ctx.bezierCurveTo(12.5, -17, 7, -19, 6, -23.5); ctx.closePath();
                ctx.fillStyle = gradient(ctx, -12, 0, 12, 0, [[0, '#a8b8bd'], [0.3, '#ffffff'], [0.62, '#d3dcdf'], [1, '#8a9ca3']]); ctx.fill();
                ctx.lineWidth = 0.4; ctx.strokeStyle = dark; ctx.stroke();
                // Engraving
                ctx.lineWidth = 0.3; ctx.strokeStyle = 'rgba(70,90,98,.75)';
                [-13.4, -7].forEach(function (y) { ctx.beginPath(); ctx.moveTo(y < -10 ? -11.6 : -12, y); ctx.quadraticCurveTo(0, y + 2, y < -10 ? 11.6 : 12, y); ctx.stroke(); });
                for (let i = -3; i <= 3; i++) {
                    const x = i * 3.05, y = -9.2 - Math.abs(i) * 0.24;
                    path(ctx, khatam(x, y, 1.35, 0)); ctx.fillStyle = gold; ctx.fill();
                    disc(ctx, x, y, 0.45, '#ffffff');
                }
                // Lid
                rect(ctx, -6.6, -24.6, 13.2, 1.3, dark);
                ctx.beginPath(); ctx.moveTo(-6, -24.6); ctx.bezierCurveTo(-5.4, -29, -2.2, -28.6, -1, -31.6); ctx.lineTo(1, -31.6); ctx.bezierCurveTo(2.2, -28.6, 5.4, -29, 6, -24.6); ctx.closePath(); ctx.fillStyle = gradient(ctx, -6, 0, 6, 0, [[0, '#b4c2c7'], [0.4, '#ffffff'], [1, '#94a5ab']]); ctx.fill(); ctx.lineWidth = 0.35; ctx.strokeStyle = dark; ctx.stroke();
                disc(ctx, 0, -32.8, 1.35, gold); ring(ctx, 0, -32.8, 1.35, 0.25, '#8a5f12');
            }
            // Tea glass, 8 wide, 11 high
            function glass(color) {
                ctx.beginPath(); ctx.moveTo(-3.9, -11); ctx.lineTo(3.9, -11); ctx.bezierCurveTo(3.2, -7, 2.7, -4, 3, 0); ctx.lineTo(-3, 0); ctx.bezierCurveTo(-2.7, -4, -3.2, -7, -3.9, -11); ctx.closePath();
                ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.fill();
                ctx.save(); ctx.clip();
                rect(ctx, -5, -9.2, 10, 8.4, '#c98a1d'); rect(ctx, -5, -9.2, 10, 1.1, '#f0d58c');
                rect(ctx, -5, -6.6, 10, 3.6, color);
                for (let i = -1; i <= 1; i++) fill(ctx, khatam(i * 2.3, -4.8, 1.05, 0), '#ffe08a');
                rect(ctx, -5, -6.8, 10, 0.32, gold); rect(ctx, -5, -3.1, 10, 0.32, gold);
                rect(ctx, -2.6, -11, 0.8, 11, 'rgba(255,255,255,.5)');
                ctx.restore();
                ctx.lineWidth = 0.28; ctx.strokeStyle = 'rgba(60,90,80,.55)'; ctx.stroke();
                ctx.beginPath(); ctx.moveTo(-3.9, -11); ctx.lineTo(3.9, -11); ctx.lineWidth = 0.5; ctx.strokeStyle = gold; ctx.stroke();
            }
            function leaf(x, y, size, angle, color) {
                ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
                ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(size * 0.2, -size * 0.42, size * 0.75, -size * 0.36, size, 0); ctx.bezierCurveTo(size * 0.75, size * 0.36, size * 0.2, size * 0.42, 0, 0); ctx.fillStyle = color; ctx.fill();
                ctx.lineWidth = size * 0.035; ctx.strokeStyle = 'rgba(235,255,215,.6)'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(size * 0.9, 0);
                [0.3, 0.5, 0.7].forEach(function (p) { ctx.moveTo(size * p, 0); ctx.lineTo(size * (p + 0.13), -size * 0.17); ctx.moveTo(size * p, 0); ctx.lineTo(size * (p + 0.13), size * 0.17); });
                ctx.stroke(); ctx.restore();
            }
            const greens = ['#2f8f4e', '#4aa95e', '#237a42', '#6cbf6a'];
            function sprig(x, y, height, lean) {
                ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + lean * 0.3, y - height * 0.6, x + lean, y - height); ctx.lineWidth = 0.45; ctx.strokeStyle = '#3b7a43'; ctx.stroke();
                for (let i = 0; i < 5; i++) {
                    const part = 0.25 + i * 0.17, px = x + lean * part * part, py = y - height * part, size = height * (0.36 - i * 0.04);
                    leaf(px, py, size, -0.45 - i * 0.12, greens[i % 4]); leaf(px, py, size, Math.PI + 0.45 + i * 0.12, greens[(i + 1) % 4]);
                }
                leaf(x + lean, y - height, height * 0.22, -Math.PI / 2, greens[3]);
            }
            // Sugar loaf in its blue paper, and gazelle horns on a Fes plate
            function sugar(x, y, k) {
                ctx.beginPath(); ctx.moveTo(x - 4.4 * k, y); ctx.bezierCurveTo(x - 4 * k, y - 9 * k, x - 1.9 * k, y - 16 * k, x, y - 17.5 * k); ctx.bezierCurveTo(x + 1.9 * k, y - 16 * k, x + 4 * k, y - 9 * k, x + 4.4 * k, y); ctx.closePath(); ctx.fillStyle = '#fdfdf8'; ctx.fill(); ctx.lineWidth = 0.25; ctx.strokeStyle = '#c9cfc0'; ctx.stroke();
                fill(ctx, [[x - 4.5 * k, y], [x - 4 * k, y - 7 * k], [x - 1.6 * k, y - 5.4 * k], [x + 1 * k, y - 7.4 * k], [x + 4.05 * k, y - 6 * k], [x + 4.5 * k, y]], '#2c55a5');
            }
            function plate(x, y, k) {
                [[-5, 0.2], [0, -0.2], [5, 0.2], [-2.5, -2.4], [2.5, -2.4]].forEach(function (p) {
                    ctx.beginPath(); ctx.moveTo(x + (p[0] - 3) * k, y + (p[1] - 2) * k); ctx.quadraticCurveTo(x + p[0] * k, y + (p[1] - 6.6) * k, x + (p[0] + 3) * k, y + (p[1] - 2) * k); ctx.quadraticCurveTo(x + p[0] * k, y + (p[1] - 3.6) * k, x + (p[0] - 3) * k, y + (p[1] - 2) * k); ctx.fillStyle = '#f0d29a'; ctx.fill(); ctx.lineWidth = 0.22; ctx.strokeStyle = '#c4974f'; ctx.stroke();
                });
                ctx.beginPath(); ctx.moveTo(x - 10 * k, y - 2.6 * k); ctx.lineTo(x + 10 * k, y - 2.6 * k); ctx.quadraticCurveTo(x + 7 * k, y, x + 3.4 * k, y); ctx.lineTo(x - 3.4 * k, y); ctx.quadraticCurveTo(x - 7 * k, y, x - 10 * k, y - 2.6 * k); ctx.closePath(); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.lineWidth = 0.3; ctx.strokeStyle = '#2458a6'; ctx.stroke();
                for (let i = -3; i <= 3; i++) fill(ctx, khatam(x + i * 2.3 * k, y - 1.5 * k, 0.7 * k, 0), '#2458a6');
            }
            const mid = W * 0.5;
            // Tray under the pot and the glasses
            ctx.beginPath(); ctx.ellipse(mid + 4 * s, table - 0.4, 46 * s, 2.3 * s, 0, 0, TAU); ctx.fillStyle = '#b9862a'; ctx.fill();
            ctx.beginPath(); ctx.ellipse(mid + 4 * s, table - 1.1, 46 * s, 2.1 * s, 0, 0, TAU); ctx.fillStyle = '#f0cd74'; ctx.fill();
            place(ctx, mid - 14 * s, table - 1.2, 0.98 * s, teapot);
            const colors = ['#1d7a4f', '#a62a3a', '#23569c', '#7a3f8f'];
            [17, 27, 37].forEach(function (x, i) { place(ctx, mid + x * s, table - 1.2, 0.95 * s, function () { glass(colors[i]); }); });
            // Left and right: mint, sugar, pastries
            [false, true].forEach(function (mirror) {
                const X = function (value) { return mirror ? W - value : value; };
                [[5, 24, -3], [9, 28, 0], [13, 25, 3], [17, 20, 6], [2, 18, -6]].forEach(function (p) { sprig(X(p[0] * s), table - 5 * s, p[1] * s * 0.8, (mirror ? -1 : 1) * p[2] * s); });
                const px = X(9.5 * s);
                fill(ctx, [[px - 7 * s, table - 9 * s], [px + 7 * s, table - 9 * s], [px + 5 * s, table], [px - 5 * s, table]], mirror ? '#2458a6' : '#b4501c');
                for (let i = -2; i <= 2; i++) fill(ctx, khatam(px + i * 2.5 * s, table - 5 * s, 1.1 * s, 0), '#fdf3d8');
                rect(ctx, px - 7.5 * s, table - 9.8 * s, 15 * s, 1.3 * s, mirror ? '#1b4482' : '#8f3c12');
            });
            sugar(28 * s, table, s);
            plate(W - 32 * s, table, 1.05 * s);
            if (wide) {
                [60, 71, 82].forEach(function (x, i) { place(ctx, x * s, table, 0.9 * s, function () { glass(colors[(i + 1) % 4]); }); });
                sugar(W - 56 * s, table, 0.9 * s);
                plate(W - 78 * s, table, 0.95 * s);
            }
            rect(ctx, 0, h, W, 0.9, c.main);
        }
    });

    /* ---------- 10. Embroidery of Fes ---------- */
    designs.push({
        id: 'embroidery',
        color: '#1d3f94',
        colors: function (main) {
            return { main: main, second: main, paper: '#fffefb', panel: '#ffffff', ink: '#232a3d', headInk: readable(main), headSoft: mix(readable(main), '#ffffff', 0.18), line: mix(main, '#ffffff', 0.62) };
        },
        layout: function (W, H, wide) {
            return framed(W, H, 24, 24, wide ? 22 : 31, wide ? 13 : 16);
        },
        draw: function (ctx, W, H, c) {
            rect(ctx, 0, 0, W, H, c.paper);
            // Linen threads
            ctx.lineWidth = 0.07;
            ctx.strokeStyle = 'rgba(120,110,90,.12)';
            ctx.beginPath();
            for (let x = 0; x < W; x += 0.95) { ctx.moveTo(x, 0); ctx.lineTo(x, H); }
            for (let y = 0; y < H; y += 0.95) { ctx.moveTo(0, y); ctx.lineTo(W, y); }
            ctx.stroke();
            // Each side holds a whole number of motifs: every star is identical
            const band = 17, period = 16, margin = 4;
            const across = Math.round(((W - margin * 2) / 0.95 - band * 2 - 1) / period), down = Math.round(((H - margin * 2) / 0.95 - band * 2 - 1) / period);
            const columns = band * 2 + 1 + period * across, lines = band * 2 + 1 + period * down;
            const size = (W - margin * 2) / columns, stretch = (H - margin * 2) / lines / size;
            function starAt(x, y, r) {
                const ax = Math.abs(x), ay = Math.abs(y), square = Math.max(ax, ay), diamond = (ax + ay) / 1.42;
                return Math.min(square, diamond) - r;
            }
            // along: distance to the middle of the side; across: 0 at the outer edge
            function border(along, depthIn) {
                if (depthIn === 0 || depthIn === band - 1) return true;
                if (depthIn === 1 || depthIn === band - 2) return modulo(along, 2) === 0;
                const v = depthIn - (band - 1) / 2, u = modulo(along + period / 2, period) - period / 2;
                const star = Math.round(starAt(u, v, 0) * 10) / 10;
                if (star <= 5.6) {
                    const ax = Math.abs(u), ay = Math.abs(v);
                    if (star > 4.4) return true;
                    if (star > 3.4) return false;
                    if (ax === ay) return true;
                    if (ax < 0.6 || ay < 0.6) return ax + ay > 0.6;
                    return star <= 2.2;
                }
                // Between two stars: a stepped tree on each edge, a small cross in the middle
                const g = Math.abs(Math.abs(u) - period / 2), w = Math.abs(v);
                if (g + w <= 1.6) return true;
                const depth = 6 - w;
                return depth >= 0 && depth <= 3.2 && g <= 3.4 - depth && (g + depth) % 2 < 1.1;
            }
            const mx = (columns - 1) / 2, my = (lines - 1) / 2, sx = across % 2 ? 0 : period / 2, sy = down % 2 ? 0 : period / 2;
            ctx.save();
            ctx.translate(margin, margin);
            ctx.scale(1, stretch);
            crossStitch(ctx, 0, 0, columns, lines, size, function (u, v) {
                const ex = Math.min(u, columns - 1 - u), ey = Math.min(v, lines - 1 - v);
                if (ex < band && ey < band) {
                    // Corner: a large star in a square
                    const cx = ex - (band - 1) / 2, cy = ey - (band - 1) / 2, edge = Math.max(Math.abs(cx), Math.abs(cy));
                    if (edge >= 8) return true;
                    if (edge >= 7) return (ex + ey) % 2 === 0;
                    const star = starAt(cx, cy, 0);
                    if (star > 5.9) return false;
                    if (star > 4.9) return true;
                    if (star > 3.7) return false;
                    return star > 2.4 || Math.abs(cx) === Math.abs(cy) || (cx === 0 || cy === 0);
                }
                if (ey < band) return border(u - mx + sx, ey);
                if (ex < band) return border(v - my + sy, ex);
                return false;
            }, c.main);
            ctx.restore();
        }
    });

    // Scenes: the picture stays inside its band
    designs.forEach(function (design) {
        if (!design.scene) return;
        design.draw = function (ctx, W, H, c, wide) {
            const height = design.layout(W, H, wide).scene;
            rect(ctx, 0, 0, W, H, c.paper);
            clipped(ctx, function () { ctx.beginPath(); ctx.rect(0, 0, W, height + 1.6); }, function () { design.scene(ctx, W, H, c, wide); });
        };
    });

    designs.forEach(function (design) {
        design.group = { rug: 'amazigh', zellige: 'zellige' }[design.id] || 'culture';
        design.picture = Boolean(design.scene);
    });

    /* ---------- Designs for businesses ---------- */
    // Short names for the many small drawings: p path (SVG syntax), r rectangle, c circle, e ellipse, l line, at place
    function pen(ctx) {
        const g = {
            ctx: ctx,
            p: function (d, color, line, width) {
                const shape = new Path2D(d);
                if (color) { ctx.fillStyle = color; ctx.fill(shape); }
                if (line) { ctx.strokeStyle = line; ctx.lineWidth = width || 0.4; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke(shape); ctx.lineCap = 'butt'; }
            },
            l: function (d, color, width) { g.p(d, null, color, width); },
            r: function (x, y, w, h, color, radius) { if (radius) card(ctx, x, y, w, h, radius, color); else rect(ctx, x, y, w, h, color); },
            c: function (x, y, radius, color) { disc(ctx, x, y, radius, color); },
            o: function (x, y, radius, width, color) { ring(ctx, x, y, radius, width, color); },
            e: function (x, y, rx, ry, color, turn) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, turn || 0, 0, TAU); ctx.fillStyle = color; ctx.fill(); },
            at: function (x, y, scale, draw, mirror, turn) {
                ctx.save();
                ctx.translate(x, y);
                if (turn) ctx.rotate(turn);
                ctx.scale(mirror ? -scale : scale, scale);
                draw(g);
                ctx.restore();
            },
            clip: function (d, draw) { ctx.save(); ctx.clip(new Path2D(d)); draw(g); ctx.restore(); },
            star: function (x, y, radius, color) { fill(ctx, khatam(x, y, radius, 0), color); },
            steam: function (x, y, height, color) {
                [-1.6, 1.4].forEach(function (dx, i) {
                    const h = height * (i ? 0.8 : 1);
                    g.l('M' + (x + dx) + ' ' + y + 'q-1.6 ' + (-h * 0.25) + ' 0 ' + (-h * 0.5) + 't0 ' + (-h * 0.5), color || 'rgba(255,255,255,.75)', 0.7);
                });
            }
        };
        return g;
    }
    // One object in the middle, the others on both sides, spread to the edges
    function lineUp(g, W, base, scale, middle, sides) {
        // More air between the small objects of a landscape page
        const half = middle ? middle[1] * scale / 2 : 0, space = (scale < 1 ? 9 : 3.2) * scale;
        if (middle) g.at(W / 2, base, scale, middle[0]);
        if (!sides.length) return;
        [1, -1].forEach(function (way) {
            const chosen = [], room = W / 2 - half - 3 * scale;
            let used = 0;
            for (let i = 0; i < 40; i++) {
                const item = sides[(i * 2 + (way > 0 ? 0 : 1)) % sides.length], width = item[1] * scale;
                if (used + width + space > room) break;
                chosen.push(item);
                used += width + space;
            }
            const gap = (room - used) / Math.max(1, chosen.length) + space;
            let x = half + gap * 0.75;
            chosen.forEach(function (item) {
                const width = item[1] * scale;
                g.at(W / 2 + way * (x + width / 2), base, scale, item[0]);
                x += width + gap;
            });
        });
    }
    // A coloured title band at the top, the objects at the bottom, above the contact details
    function low(W, H, wide) {
        const margin = wide ? 11 : 10, band = wide ? 27 : 38, foot = wide ? 17 : 19;
        return {
            band: band, lower: wide ? 23 : 34,
            head: { x: margin, y: wide ? 2.6 : 4, w: W - margin * 2, h: wide ? 19 : 27 },
            body: { x: margin, y: band + 2, w: W - margin * 2, h: H - band - 4 - foot },
            foot: { x: margin, y: H - foot, w: W - margin * 2, h: foot, full: true }
        };
    }
    const edges = {
        // Valance of a shop awning
        awning: function (g, W, y, h, c) {
            const count = Math.round(W / 11) | 1, w = W / count;
            for (let i = 0; i < count; i++) {
                const color = i % 2 ? '#ffffff' : c.main;
                g.r(i * w, y, w + 0.05, h * 0.5, color);
                g.p('M' + i * w + ' ' + (y + h * 0.48) + 'h' + w + 'a' + w / 2 + ' ' + h * 0.5 + ' 0 0 1 ' + -w + ' 0z', color);
            }
            g.r(0, y - 0.3, W, 0.6, 'rgba(0,0,0,.16)');
        },
        wave: function (g, W, y, h, c) {
            [[c.second, 1], [c.main, 0.55]].forEach(function (layer, n) {
                const count = Math.round(W / 42), w = W / count, a = h * layer[1];
                let d = 'M0 ' + (y - 0.2) + 'V' + (y + a * 0.5);
                for (let i = 0; i < count; i++) d += 'q' + w / 4 + ' ' + (n ? a * 0.9 : -a * 0.6) + ' ' + w / 2 + ' 0t' + w / 2 + ' 0';
                g.p(d + 'V' + (y - 0.2) + 'z', layer[0]);
            });
        },
        flags: function (g, W, y, h, c) {
            const count = Math.round(W / 9), w = W / count, colors = [c.second, '#ffffff', '#ffc93c', '#5bc0be', '#f25f5c'];
            for (let i = 0; i < count; i++) g.p('M' + (i * w + 0.4) + ' ' + y + 'h' + (w - 0.8) + 'l' + -(w - 0.8) / 2 + ' ' + h + 'z', colors[i % 5] === '#ffffff' ? mix(c.main, '#ffffff', 0.55) : colors[i % 5]);
        },
        // Colouring pencils pointing down
        pencils: function (g, W, y, h) {
            const count = Math.round(W / 6), w = W / count, colors = ['#e5383b', '#f4a300', '#2a9d58', '#1d78c1', '#7a4fb5', '#f06fa0'];
            for (let i = 0; i < count; i++) {
                const x = i * w, color = colors[i % colors.length];
                g.r(x, y - 0.2, w + 0.03, h * 0.42, color);
                g.r(x + w * 0.62, y - 0.2, w * 0.38, h * 0.42, 'rgba(0,0,0,.12)');
                g.p('M' + x + ' ' + (y + h * 0.4) + 'h' + w + 'l' + -w / 2 + ' ' + h * 0.6 + 'z', '#f3d6a4');
                g.p('M' + (x + w * 0.34) + ' ' + (y + h * 0.8) + 'h' + w * 0.32 + 'l' + -w * 0.16 + ' ' + h * 0.2 + 'z', color);
            }
        },
        arches: function (g, W, y, h, c) {
            const count = Math.round(W / 7), w = W / count;
            for (let i = 0; i < count; i++) g.p('M' + i * w + ' ' + (y - 0.2) + 'h' + w + 'q' + -w * 0.1 + ' ' + h * 0.6 + ' ' + -w / 2 + ' ' + h + 'q' + -w * 0.4 + ' ' + -h * 0.4 + ' ' + -w / 2 + ' ' + -h + 'z', i % 2 ? c.second : c.main);
        }
    };
    // options: id, group, color, second, paper, ink, line, head (text on the picture), soft, low, edge, base, back, middle, sides
    function trade(options) {
        const design = {
            id: options.id, group: options.group, color: options.color, picture: true, layout: options.low ? low : scenic, edge: options.edge,
            colors: function (main) {
                const ink = options.low || options.mainWall ? textOn(main) : options.head, dark = ink === '#ffffff';
                return {
                    main: main, second: options.second, paper: options.paper, panel: '#ffffff', ink: options.ink || '#2b2622', headInk: ink,
                    headSoft: options.low ? mix(ink, main, 0.14) : options.mainWall && !dark ? ink : options.soft || ink, line: options.line || mix(options.paper, main, 0.28)
                };
            },
            draw: function (ctx, W, H, c, wide, footHeight) {
                const g = pen(ctx), place = design.layout(W, H, wide), scale = wide ? 0.64 : 1;
                rect(ctx, 0, 0, W, H, c.paper);
                if (!options.low) {
                    clipped(ctx, function () { ctx.beginPath(); ctx.rect(0, 0, W, place.scene); }, function () {
                        options.back(g, W, place.scene, c, scale);
                        lineUp(g, W, place.scene * (options.base || 0.92), scale, options.middle, options.sides);
                        if (options.front) options.front(g, W, place.scene, c, scale);
                    });
                    rect(ctx, 0, place.scene, W, 0.9, options.rim || c.main);
                    return;
                }
                // Title band, with the star of zellige as a light pattern
                const edge = wide ? 4.6 : 6.4, solid = place.band - edge;
                rect(ctx, 0, 0, W, solid, c.main);
                clipped(ctx, function () { ctx.beginPath(); ctx.rect(0, 0, W, solid); }, function () {
                    for (let y = 0; y < solid + 7; y += 9) for (let x = (y / 9) % 2 ? 4.5 : 0; x < W + 5; x += 9) { path(ctx, khatam(x, y, 3.6, 0)); ctx.lineWidth = 0.28; ctx.strokeStyle = alpha(textOn(c.main), 0.1); ctx.stroke(); }
                });
                edges[options.edge](g, W, solid, edge, c);
                const height = place.lower, top = H - footHeight - height;
                clipped(ctx, function () { ctx.beginPath(); ctx.rect(0, top, W, height + 0.2); }, function () {
                    ctx.translate(0, top);
                    options.back(g, W, height, c, scale);
                    lineUp(g, W, height * (options.base || 0.93), scale, options.middle, options.sides);
                });
            }
        };
        designs.push(design);
    }

    window.CalendarDesigns = {
        list: designs,
        trade: trade,
        edges: edges,
        tools: {
            mix: mix, alpha: alpha, light: light, textOn: textOn, readable: readable, rect: rect, fill: fill, path: path, disc: disc, ring: ring,
            roundRect: roundRect, card: card, khatam: khatam, starPoints: starPoints, clipped: clipped, gradient: gradient,
            zellige: zellige, sebka: sebka, palm: palm, merlon: merlon, door: door, hill: hill, glow: glow, random: random,
            framed: framed, pen: pen
        }
    };
}());
