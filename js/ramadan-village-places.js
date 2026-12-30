/* Level 2 of the Ramadan sparks game: the three places in 3D, the street of the village, the souk and the square of the mosque.
   RamadanVillagePlaces(THREE, lit)(name, next) builds one place; next gives random numbers, so walls, goods and plants change every time.
   It gives { root, blocks, rounds, hooks, spots, lamps, halos, start, meeting, walks, water, crowd, free }. Metres; the player begins in the south (+z) and looks north (-z).
   Everything that does not move is joined into one mesh for each kind of surface. */
(function () {
    'use strict';

    const TAU = Math.PI * 2;
    const lerp = function (a, b, t) { return a + (b - a) * t; }, clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
    const smooth = function (from, to, value) { const t = clamp((value - from) / (to - from), 0, 1); return t * t * (3 - 2 * t); };
    const WARM = '#ffb95e', NIGHT = '#0d1440';

    window.RamadanVillagePlaces = function (T, lit) {
        const rgb = function (color) { const c = new T.Color(color); return [c.r, c.g, c.b]; };
        const dim = function (c, k) { return [c[0] * k, c[1] * k, c[2] * k]; };

        /* ---------- Surfaces, painted once on small canvases ---------- */
        let surfaces = null;
        function paintSurfaces() {
            let a = 7;
            const rnd = function () { a = (a * 16807) % 2147483647; return a / 2147483647; };
            const sheet = function (w, h, draw, smoothColor) {
                const canvas = document.createElement('canvas');
                canvas.width = w; canvas.height = h;
                draw(canvas.getContext('2d'), w, h);
                const map = new T.CanvasTexture(canvas);
                map.colorSpace = T.SRGBColorSpace;
                map.wrapS = map.wrapT = T.RepeatWrapping;
                map.anisotropy = 8;
                return map;
            };
            const speckle = function (c, w, h, many, light, dark) { for (let i = 0; i < many; i++) { c.fillStyle = rnd() < 0.5 ? light : dark; const r = 1 + rnd() * 5; c.beginPath(); c.ellipse(rnd() * w, rnd() * h, r * 2, r, rnd() * 3, 0, TAU); c.fill(); } };
            const star = function (c, x, y, r, inner, turn) { c.beginPath(); for (let i = 0; i < 16; i++) { const k = i % 2 ? inner : 1, b = i * TAU / 16 + (turn || 0); c.lineTo(x + Math.cos(b) * r * k, y + Math.sin(b) * r * k); } c.closePath(); };
            const maps = {
                // Earth and lime, with the strokes of the hand
                wall: sheet(256, 256, function (c, w, h) {
                    c.fillStyle = '#ececec'; c.fillRect(0, 0, w, h);
                    speckle(c, w, h, 260, 'rgba(255,255,255,.35)', 'rgba(90,70,70,.1)');
                    c.lineWidth = 3;
                    for (let i = 0; i < 60; i++) { c.strokeStyle = rnd() < 0.5 ? 'rgba(255,255,255,.3)' : 'rgba(90,70,70,.12)'; const x = rnd() * w, y = rnd() * h; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 20, y - 10 + rnd() * 20, x + 34 + rnd() * 30, y); c.stroke(); }
                }),
                stones: sheet(512, 512, function (c, w, h) {
                    c.fillStyle = '#8d8787'; c.fillRect(0, 0, w, h);
                    for (let row = 0; row < 11; row++) for (let i = 0; i < 9; i++) for (let wrap = -1; wrap < 1; wrap++) {
                        const x = (i + row % 2 / 2) * w / 9 + wrap * w * (i > 6 ? 1 : 0), y = row * h / 11, g = 186 + Math.floor(((row * 37 + i * 91) % 13) * 5);
                        c.fillStyle = 'rgb(' + g + ',' + (g - 5) + ',' + (g - 8) + ')';
                        c.beginPath(); c.roundRect(x + 4, y + 4, w / 9 - 8, h / 11 - 8, 14); c.fill();
                        c.fillStyle = 'rgba(255,255,255,.22)'; c.beginPath(); c.roundRect(x + 9, y + 7, w / 9 - 24, 8, 4); c.fill();
                    }
                    speckle(c, w, h, 90, 'rgba(255,255,255,.12)', 'rgba(60,50,60,.14)');
                }),
                slabs: sheet(512, 512, function (c, w, h) {
                    c.fillStyle = '#a9a3a0'; c.fillRect(0, 0, w, h);
                    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
                        const g = 214 + (x * 5 + y * 7) % 4 * 9;
                        c.fillStyle = 'rgb(' + g + ',' + (g - 6) + ',' + (g - 14) + ')';
                        c.fillRect(x * 128 + 3, y * 128 + 3, 122, 122);
                        if ((x + y) % 2) { c.fillStyle = (x + y * 3) % 4 === 1 ? '#5f8fb8' : '#c9784a'; star(c, x * 128 + 64, y * 128 + 64, 26, 0.72); c.fill(); c.fillStyle = '#f4ecd8'; star(c, x * 128 + 64, y * 128 + 64, 11, 0.72); c.fill(); }
                    }
                }),
                // Eight-pointed stars, the most Moroccan of all patterns
                zellige: sheet(256, 256, function (c, w) {
                    c.fillStyle = '#f7f1e2'; c.fillRect(0, 0, w, w);
                    for (let y = 0; y <= 4; y++) for (let x = 0; x <= 4; x++) {
                        const px = x * 64, py = y * 64;
                        c.fillStyle = (x + y) % 2 ? '#1f7f6a' : '#2456a8'; star(c, px, py, 30, 0.72); c.fill();
                        c.fillStyle = '#f7f1e2'; star(c, px, py, 17, 0.72); c.fill();
                        c.fillStyle = '#e0a02d'; star(c, px, py, 10, 0.72); c.fill();
                        if (x < 4 && y < 4) { c.fillStyle = '#b8452f'; c.save(); c.translate(px + 32, py + 32); c.rotate(Math.PI / 4); c.fillRect(-8, -8, 16, 16); c.restore(); }
                    }
                }),
                wood: sheet(256, 256, function (c, w, h) {
                    for (let i = 0; i < 6; i++) {
                        const g = 200 + (i * 29) % 40;
                        c.fillStyle = 'rgb(' + g + ',' + g + ',' + g + ')'; c.fillRect(i * w / 6, 0, w / 6, h);
                        c.strokeStyle = 'rgba(60,30,20,.2)'; c.lineWidth = 2;
                        for (let n = 0; n < 5; n++) { const x = i * w / 6 + 6 + rnd() * 30; c.beginPath(); c.moveTo(x, 0); c.quadraticCurveTo(x + 6, h / 2, x, h); c.stroke(); }
                        c.fillStyle = 'rgba(40,20,20,.55)'; c.fillRect(i * w / 6, 0, 4, h);
                    }
                }),
                // The lace of bricks on a minaret
                lace: sheet(256, 256, function (c, w) {
                    c.fillStyle = '#c98a55'; c.fillRect(0, 0, w, w);
                    c.lineWidth = 13; c.lineJoin = 'round';
                    for (let y = -1; y < 5; y++) for (let x = -1; x < 5; x++) {
                        const px = x * 64 + (y % 2 ? 32 : 0), py = y * 64;
                        c.fillStyle = '#8f5230'; c.beginPath(); c.moveTo(px + 32, py + 4); c.quadraticCurveTo(px + 60, py + 26, px + 54, py + 44); c.quadraticCurveTo(px + 50, py + 60, px + 32, py + 66); c.quadraticCurveTo(px + 14, py + 60, px + 10, py + 44); c.quadraticCurveTo(px + 4, py + 26, px + 32, py + 4); c.fill();
                        c.strokeStyle = '#f0d8ac'; c.stroke();
                    }
                }),
                // Eight rugs on one sheet
                rugs: sheet(1024, 512, function (c) {
                    const sets = [['#b8302f', '#f7e6c0', '#22335f', '#f0a92c'], ['#f4ead6', '#3a2a2a', '#b8452f', '#3a2a2a'], ['#1f5fae', '#fff3d8', '#ffb52e', '#d8432f'], ['#e08a2c', '#5a1f3f', '#fff0c8', '#1f7f6a'], ['#7a2f6f', '#ffd98a', '#e8609a', '#fff3d8'], ['#2c8a63', '#fff3d8', '#e0a02d', '#8a2f22'], ['#c23f5f', '#ffe3c0', '#2f3f8f', '#ffcf4a'], ['#3a2a4f', '#ffb52e', '#e5533a', '#7cc8c0']];
                    sets.forEach(function (set, i) {
                        const ox = i % 4 * 256, oy = Math.floor(i / 4) * 256;
                        c.save(); c.beginPath(); c.rect(ox, oy, 256, 256); c.clip(); c.translate(ox, oy);
                        c.fillStyle = set[0]; c.fillRect(0, 0, 256, 256);
                        c.strokeStyle = set[1]; c.lineWidth = 12; c.strokeRect(20, 20, 216, 216);
                        c.fillStyle = set[3]; for (let n = 0; n < 14; n++) { [[n * 18 + 4, 2], [n * 18 + 4, 244]].forEach(function (at) { c.fillRect(at[0], at[1], 9, 10); }); }
                        for (let row = 0; row < 3; row++) for (let n = 0; n < 3; n++) {
                            const x = 64 + n * 64, y = 64 + row * 64;
                            c.fillStyle = (n + row) % 2 ? set[2] : set[1];
                            if (i % 2) { c.beginPath(); c.moveTo(x, y - 28); c.lineTo(x + 28, y); c.lineTo(x, y + 28); c.lineTo(x - 28, y); c.fill(); c.fillStyle = set[3]; c.beginPath(); c.moveTo(x, y - 13); c.lineTo(x + 13, y); c.lineTo(x, y + 13); c.lineTo(x - 13, y); c.fill(); }
                            else { star(c, x, y, 27, 0.68); c.fill(); c.fillStyle = set[3]; star(c, x, y, 12, 0.7); c.fill(); }
                        }
                        c.restore();
                    });
                })
            };
            const make = function (values) { return lit(new T.MeshLambertMaterial(Object.assign({ vertexColors: true }, values))); };
            surfaces = { plain: make({}), cloth: make({ side: T.DoubleSide }), glow: new T.MeshBasicMaterial({ vertexColors: true }), rugs: make({ map: maps.rugs, side: T.DoubleSide }) };
            ['wall', 'stones', 'slabs', 'zellige', 'wood', 'lace'].forEach(function (name) { surfaces[name] = make({ map: maps[name] }); });
        }

        /* ---------- Collects shapes, then joins them ---------- */
        function Site(next) {
            const bins = {}, stack = [new T.Matrix4()], root = new T.Group(), v = new T.Vector3(), n = new T.Vector3(), full = new T.Matrix4(), turn = new T.Matrix4(), local = new T.Matrix4(), at = new T.Vector3(), size = new T.Vector3(), q = new T.Quaternion(), e = new T.Euler();
            const site = { root: root, blocks: [], rounds: [], veils: [], hooks: [], spots: [], lamps: [], halos: [], water: [], crowd: [], walks: {}, next: next };
            const pick = function (list) { return list[Math.floor(next() * list.length)]; }, between = function (a, b) { return a + (b - a) * next(); };
            const bin = function (name) { return bins[name] = bins[name] || { P: [], N: [], U: [], C: [], I: [] }; };
            const spot = function (x, y, z) { return v.set(x, y, z).applyMatrix4(stack[stack.length - 1]).clone(); };
            // Everything drawn by action stands in a frame of its own: x to the right, y up, z towards the street
            function within(x, y, z, ry, action) {
                const m = new T.Matrix4().makeRotationY(ry || 0).setPosition(x, y, z).premultiply(stack[stack.length - 1]);
                stack.push(m); action(); stack.pop();
            }
            // One shape. color: linear colour or a function of the place in the world
            function put(name, geometry, color, x, y, z, sx, sy, sz, rx, ry, rz) {
                const b = bin(name), first = b.P.length / 3, a = geometry.attributes, count = a.position.count;
                local.compose(at.set(x || 0, y || 0, z || 0), q.setFromEuler(e.set(rx || 0, ry || 0, rz || 0)), size.set(sx === undefined ? 1 : sx, sy === undefined ? (sx === undefined ? 1 : sx) : sy, sz === undefined ? (sx === undefined ? 1 : sx) : sz));
                full.multiplyMatrices(stack[stack.length - 1], local);
                turn.copy(full).invert().transpose();
                for (let i = 0; i < count; i++) {
                    v.fromBufferAttribute(a.position, i).applyMatrix4(full);
                    n.fromBufferAttribute(a.normal, i).transformDirection(turn);
                    b.P.push(v.x, v.y, v.z); b.N.push(n.x, n.y, n.z);
                    if (a.uv) b.U.push(a.uv.getX(i), a.uv.getY(i)); else b.U.push(0, 0);
                    const c = typeof color === 'function' ? color(v.x, v.y, v.z) : color;
                    b.C.push(c[0], c[1], c[2]);
                }
                if (geometry.index) for (let i = 0; i < geometry.index.count; i++) b.I.push(first + geometry.index.getX(i)); else for (let i = 0; i < count; i++) b.I.push(first + i);
            }
            // A box standing on y, with a darker foot. bands: [[height, colour]] from the ground up
            function box(name, x, y, z, w, h, d, color, options) {
                const o = options || {}, b = bin(name), m = stack[stack.length - 1], hw = w / 2, hd = d / 2, scale = 1 / (o.tile || 3), rows = o.bands ? null : [0, h];
                const levels = o.bands ? [] : rows.slice();
                if (o.bands) o.bands.forEach(function (band, i) { levels.push(i ? o.bands[i - 1][0] : 0, band[0]); });
                else if (o.foot && h > 1.2) { levels.splice(1, 0, 0.7); }
                const colorAt = function (level, i) { const c = o.bands ? o.bands[Math.floor(i / 2)][1] : color, low = o.foot ? lerp(0.58, 1, smooth(0, 1, level)) : 1; return dim(c, low); };
                const side = function (ax, az, bx, bz, nx, nz, long) {
                    const first = b.P.length / 3, step = o.bands ? 2 : 1;
                    n.set(nx, 0, nz).transformDirection(m);
                    levels.forEach(function (level, i) { [[ax, az, 0], [bx, bz, long]].forEach(function (p) { v.set(x + p[0], y + level, z + p[1]).applyMatrix4(m); b.P.push(v.x, v.y, v.z); b.N.push(n.x, n.y, n.z); b.U.push(p[2] * scale + x, (y + level) * scale); const c = colorAt(level, i); b.C.push(c[0], c[1], c[2]); }); });
                    for (let i = 0; i + 1 < levels.length; i += step) { const f = first + i * 2; b.I.push(f, f + 1, f + 2, f + 1, f + 3, f + 2); }
                };
                side(-hw, hd, hw, hd, 0, 1, w); side(hw, -hd, -hw, -hd, 0, -1, w); side(hw, hd, hw, -hd, 1, 0, d); side(-hw, -hd, -hw, hd, -1, 0, d);
                [[1, h], [-1, 0]].forEach(function (cap) {
                    if (cap[0] < 0 && y < 0.02) return;
                    const first = b.P.length / 3, c = cap[0] > 0 ? (o.top || colorAt(h, levels.length - 1)) : dim(color, 0.7);
                    n.set(0, cap[0], 0).transformDirection(m);
                    [[-hw, hd], [hw, hd], [-hw, -hd], [hw, -hd]].forEach(function (p) { v.set(x + p[0], y + cap[1], z + p[1]).applyMatrix4(m); b.P.push(v.x, v.y, v.z); b.N.push(n.x, n.y, n.z); b.U.push(p[0] * scale, p[1] * scale); b.C.push(c[0], c[1], c[2]); });
                    if (cap[0] > 0) b.I.push(first, first + 1, first + 2, first + 1, first + 3, first + 2); else b.I.push(first, first + 2, first + 1, first + 1, first + 2, first + 3);
                });
            }
            // Where nobody can walk: a box around the frame, with its height for the camera
            function solid(x0, z0, x1, z1, h) {
                const a = spot(x0, 0, z0), b = spot(x1, 0, z1);
                site.blocks.push([Math.min(a.x, b.x), Math.min(a.z, b.z), Math.max(a.x, b.x), Math.max(a.z, b.z), h === undefined ? 9 : h]);
            }
            // Where the camera cannot go although people can: from low to high
            function veil(x0, z0, x1, z1, low, high) { const a = spot(x0, 0, z0), b = spot(x1, 0, z1); site.veils.push([Math.min(a.x, b.x), Math.min(a.z, b.z), Math.max(a.x, b.x), Math.max(a.z, b.z), high, low]); }
            const pillar = function (x, z, r, h) { const a = spot(x, 0, z); site.rounds.push([a.x, a.z, r, h === undefined ? 1 : h]); };
            const lamp = function (x, y, z, r, power, color) { const a = spot(x, y, z); site.lamps.push({ x: a.x, z: a.z, r: r, power: power, color: color || WARM }); };
            const halo = function (x, y, z, r, color, power) { const a = spot(x, y, z); site.halos.push({ x: a.x, y: a.y, z: a.z, r: r, color: color || WARM, power: power || 0.5 }); };
            // arm: from the lantern back to its wall
            const hook = function (x, y, z, arm) { const a = spot(x, y, z), b = spot(x, y, z - (arm || 0)); site.hooks.push({ x: a.x, y: a.y, z: a.z, bx: b.x - a.x, bz: b.z - a.z }); };
            const stand = function (x, z, turnTo) { const a = spot(x, 0, z), b = spot(x + Math.sin(turnTo || 0), 0, z + Math.cos(turnTo || 0)); site.spots.push([a.x, a.z, Math.atan2(b.x - a.x, b.z - a.z)]); };
            const grown = function (values, x, z, turnTo, y) { const a = spot(x, y || 0, z), b = spot(x + Math.sin(turnTo || 0), 0, z + Math.cos(turnTo || 0)); site.crowd.push(Object.assign({ x: a.x, y: a.y, z: a.z, turn: Math.atan2(b.x - a.x, b.z - a.z) }, values)); };
            function finish() {
                Object.keys(bins).forEach(function (name) {
                    const b = bins[name], geometry = new T.BufferGeometry();
                    geometry.setAttribute('position', new T.Float32BufferAttribute(b.P, 3));
                    geometry.setAttribute('normal', new T.Float32BufferAttribute(b.N, 3));
                    geometry.setAttribute('uv', new T.Float32BufferAttribute(b.U, 2));
                    geometry.setAttribute('color', new T.Float32BufferAttribute(b.C, 3));
                    geometry.setIndex(b.I);
                    const mesh = new T.Mesh(geometry, surfaces[name]);
                    mesh.matrixAutoUpdate = false;
                    mesh.receiveShadow = name !== 'glow';
                    mesh.castShadow = ['glow', 'stones', 'slabs'].indexOf(name) < 0;
                    root.add(mesh);
                });
                site.free = function () { root.children.forEach(function (mesh) { mesh.geometry.dispose(); }); };
                return site;
            }
            return Object.assign(site, { put: put, box: box, within: within, solid: solid, veil: veil, pillar: pillar, lamp: lamp, halo: halo, hook: hook, stand: stand, grown: grown, pick: pick, between: between, finish: finish, spot: spot });
        }

        /* ---------- Shapes used many times ---------- */
        const ball = new T.SphereGeometry(1, 8, 6), big = new T.SphereGeometry(1, 12, 8), tube = new T.CylinderGeometry(1, 1, 1, 8), cone = new T.ConeGeometry(1, 1, 10), ring = new T.TorusGeometry(1, 0.12, 4, 14), disc = new T.CircleGeometry(1, 16);
        // The pattern keeps its size on a round or on a flat side
        const tiled = function (geometry, across, up) { const uv = geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * across, uv.getY(i) * up); return geometry; };
        // Outline of a horseshoe arch, w wide and h high at the inside
        function archLine(path, w, h, back) {
            const r = w / 2 * 1.09, cy = h - r, open = Math.acos(clamp(w / 2 / r, -1, 1)), foot = cy - Math.sin(open) * r, points = [];
            points.push([-w / 2, 0], [-w / 2, foot]);
            for (let i = 0; i <= 14; i++) { const a = Math.PI + open - (Math.PI + 2 * open) * i / 14; points.push([Math.cos(a) * r, cy + Math.sin(a) * r]); }
            points.push([w / 2, 0]);
            if (back) points.reverse();
            points.forEach(function (p, i) { if (i) path.lineTo(p[0], p[1]); else path.moveTo(p[0], p[1]); });
            return path;
        }
        const arches = {};
        const flatUV = function (geometry, tile) { const p = geometry.attributes.position, uv = geometry.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / tile, p.getY(i) / tile); return geometry; };
        function archPane(w, h) { const name = 'pane' + w + '/' + h; return arches[name] = arches[name] || flatUV(new T.ShapeGeometry(archLine(new T.Shape(), w, h), 6), 0.9); }
        function archBand(w, h, band, deep) {
            const name = [w, h, band, deep].join('/');
            if (!arches[name]) {
                const shape = archLine(new T.Shape(), w + band * 2, h + band);
                shape.holes.push(archLine(new T.Path(), w, h, true));
                arches[name] = flatUV(new T.ExtrudeGeometry(shape, { depth: deep, bevelEnabled: false, curveSegments: 6 }), 0.8);
            }
            return arches[name];
        }
        // A straight wall with an arch through it
        function archWall(w, h, open, high, deep) {
            const name = ['wall', w, h, open, high, deep].join('/');
            if (!arches[name]) {
                const shape = new T.Shape();
                shape.moveTo(-w / 2, 0); shape.lineTo(w / 2, 0); shape.lineTo(w / 2, h); shape.lineTo(-w / 2, h); shape.closePath();
                shape.holes.push(archLine(new T.Path(), open, high, true));
                arches[name] = flatUV(new T.ExtrudeGeometry(shape, { depth: deep, bevelEnabled: false }), 3);
            }
            return arches[name];
        }

        /* ---------- Parts of a village ---------- */
        function parts(s) {
            const put = s.put, box = s.box, pick = s.pick, between = s.between, C = {};
            const col = function (hex) { return C[hex] = C[hex] || rgb(hex); };
            const pot = function (x, z, size, plant) {
                const k = size || 1, clay = col(pick(['#c8703a', '#b85f35', '#2f62c8', '#1f8a8a'])), y = plant && plant.y || 0;
                put('plain', new T.CylinderGeometry(0.19, 0.13, 0.32, 12), clay, x, y + 0.16 * k, z, k); put('plain', new T.CylinderGeometry(0.215, 0.205, 0.06, 12), clay, x, y + 0.33 * k, z, k);
                const leaf = col(pick(['#3f9a4f', '#2f7f55', '#5fae4a'])), flower = col(pick(['#e8437a', '#ff7f3f', '#ffd35a', '#c85fd8', '#ff5a4a']));
                for (let i = 0; i < 7; i++) { const a = i * 2.4, r = i ? 0.13 : 0; put('plain', ball, dim(leaf, 0.8 + i % 3 * 0.16), x + Math.cos(a) * r * k, y + (0.47 + i % 3 * 0.07) * k, z + Math.sin(a) * r * k, 0.13 * k); }
                for (let i = 0; i < 6; i++) { const a = i * 1.9 + 0.4; put('plain', ball, flower, x + Math.cos(a) * 0.2 * k, y + (0.5 + i % 3 * 0.09) * k, z + Math.sin(a) * 0.2 * k, 0.045 * k); }
            };
            const jar = function (x, y, z, k, color) { put('plain', new T.LatheGeometry([[0.001, 0], [0.1, 0], [0.19, 0.12], [0.21, 0.24], [0.13, 0.38], [0.08, 0.44], [0.11, 0.5]].map(function (p) { return new T.Vector2(p[0], p[1]); }), 14), color, x, y, z, k); };

            function door(x, w, h, colors) {
                put('zellige', archBand(w, h, 0.17, 0.08), [1, 1, 1], x, 0, 0);
                put('wood', archPane(w, h), col(colors.door), x, 0, 0.025);
                box('plain', x, 0, 0.16, w + 0.5, 0.13, 0.34, col('#b8a692'));
                // Nails and a ring to knock
                const metal = col('#e8c26a');
                for (let row = 0; row < 4; row++) for (let i = 0; i < 4; i++) put('plain', ball, metal, x + (i - 1.5) * w * 0.23, 0.45 + row * 0.42, 0.045, 0.026, 0.026, 0.018);
                put('plain', ring, metal, x + w * 0.14, h * 0.55, 0.06, 0.07);
                box('plain', x, 0.13, 0.03, 0.025, h - 0.35, 0.02, dim(col(colors.door), 0.45));
            }
            function windowAt(x, y, w, h, colors, open) {
                const light = next(s) < 0.72, tint = light ? col(pick(['#ffc873', '#ffb558', '#ffd998'])) : col('#1b2656');
                put('wall', archBand(w, h, 0.09, 0.07), col(colors.frame), x, y, 0);
                put('glow', archPane(w, h), light ? function (px, py) { return dim(tint, 0.72 + 0.3 * smooth(y, y + h, py)); } : tint, x, y, 0.012);
                const iron = col('#22203a');
                for (let i = -2; i <= 2; i++) box('plain', x + i * w / 5, y, 0.05, 0.018, h * (Math.abs(i) === 2 ? 0.82 : 0.97), 0.018, iron);
                for (let i = 1; i < 4; i++) box('plain', x, y + h * i * 0.2, 0.05, w * 0.98, 0.018, 0.018, iron);
                if (open) [-1, 1].forEach(function (side) { box('wood', x + side * (w * 0.75 + 0.1), y, 0.035, w * 0.44, h * 0.92, 0.05, col(colors.shutter), { tile: 0.6 }); });
                box('wall', x, y - 0.09, 0.07, w + 0.3, 0.09, 0.2, col(colors.frame));
                if (light) { s.lamp(x, y, 0.7, 2.1, 0.2); }
                if (next(s) < 0.4) pot(x + (next(s) - 0.5) * 0.3, 0.12, 0.5, { y: y });
            }
            // Small windows without glass, in rows, on the houses of earth
            const vents = function (x, y, many, color) { for (let i = 0; i < many; i++) put('plain', cone, dim(color, 0.42), x + (i - (many - 1) / 2) * 0.27, y + (i % 2 ? 0.05 : 0), 0.005, 0.085, 0.17, 0.012, i % 2 ? Math.PI : 0); };
            const rug = function (x, y, w, h, which) {
                const geometry = new T.PlaneGeometry(w, h, 1, 5), uv = geometry.attributes.uv, p = geometry.attributes.position, n = which === undefined ? Math.floor(next(s) * 8) : which;
                for (let i = 0; i < uv.count; i++) { uv.setXY(i, (n % 4 + 0.01 + uv.getX(i) * 0.98) / 4, ((n < 4 ? 1 : 0) + 0.02 + uv.getY(i) * 0.96) / 2); p.setZ(i, 0.04 * Math.sin(uv.getY(i) * 40)); }
                put('rugs', geometry, [1, 1, 1], x, y - h / 2, 0.07);
                const fringe = col('#fff0d0'); for (let i = 0; i < 12; i++) box('plain', x + (i / 11 - 0.5) * w * 0.94, y - h - 0.09, 0.07, 0.02, 0.09, 0.01, fringe);
            };
            // Striped cloth leaning over a door or a stall
            function awning(x, y, w, deep, one, two, drop) {
                const many = Math.max(4, Math.round(w / 0.28)), a = col(one), b = col(two), fall = drop === undefined ? 0.45 : drop;
                for (let i = 0; i < many; i++) {
                    const c = i % 2 ? a : b, px = x + (i + 0.5) / many * w - w / 2, wide = w / many;
                    put('cloth', new T.PlaneGeometry(wide, Math.hypot(deep, fall)), c, px, y - fall / 2, deep / 2, 1, 1, 1, -Math.atan2(deep, fall));
                    put('cloth', disc, dim(c, 0.92), px, y - fall, deep + 0.004, wide / 2, 0.13, 1);
                }
            }
            // A cord of small lights from one point to another
            function garland(a, b, sag, many, flags) {
                const points = [], colors = ['#ffd35a', '#ff8f4a', '#7fe0b0', '#7cc8ff', '#ff97cd'];
                for (let i = 0; i <= many; i++) { const t = i / many; points.push(new T.Vector3(lerp(a[0], b[0], t), lerp(a[1], b[1], t) - sag * 4 * t * (1 - t), lerp(a[2], b[2], t))); }
                for (let i = 0; i < many; i++) {
                    const p = points[i], q = points[i + 1], d = new T.Vector3().subVectors(q, p), long = d.length(), m = p.clone().add(q).multiplyScalar(0.5);
                    // A piece of cord, turned from one lamp to the next
                    put('plain', new T.CylinderGeometry(0.008, 0.008, long, 4, 1, true).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize())), col('#2a2440'), m.x, m.y, m.z);
                    if (i && !flags) { const c = colors[i % 5]; put('glow', ball, col(c), p.x, p.y - 0.07, p.z, 0.05); s.halo(p.x, p.y - 0.07, p.z, 0.32, c, 0.45); }
                    if (i && flags) { const g = new T.BufferGeometry(); const along = new T.Vector3().subVectors(b2(b), b2(a)).normalize().multiplyScalar(0.13); g.setAttribute('position', new T.Float32BufferAttribute([-along.x, 0, -along.z, along.x, 0, along.z, 0, -0.34, 0], 3)); g.setAttribute('normal', new T.Float32BufferAttribute([along.z / 0.13, 0, -along.x / 0.13, along.z / 0.13, 0, -along.x / 0.13, along.z / 0.13, 0, -along.x / 0.13], 3)); put('cloth', g, col(colors[i % 5]), p.x, p.y, p.z); }
                }
            }
            const b2 = function (p) { return new T.Vector3(p[0], 0, p[2]); };
            function palm(x, z, h) {
                const trunk = col('#8a6240'), leaf = col('#3f9a4f'), lean = between(-0.5, 0.5);
                for (let i = 0; i < 9; i++) put('plain', new T.CylinderGeometry(0.16, 0.21, 1, 9), dim(trunk, i % 2 ? 1 : 0.8), x + lean * Math.pow(i / 9, 2), (i + 0.5) * h / 9, z, 1 - i * 0.03, h / 9 * 1.08, 1 - i * 0.03);
                for (let i = 0; i < 11; i++) {
                    const a = i * TAU / 11 + next(s) * 0.3, g = new T.PlaneGeometry(0.62, 2.7, 2, 6), p = g.attributes.position;
                    for (let n = 0; n < p.count; n++) { const t = 0.5 - p.getY(n) / 2.7, side = p.getX(n); p.setXYZ(n, side * (1 - Math.pow(Math.abs(t * 2 - 0.85), 2) * 0.75), 0.55 * Math.sin(t * 2.1) - t * t * 1.9 - Math.abs(side) * 0.5, t * 2.35); }
                    g.computeVertexNormals();
                    put('cloth', g, dim(leaf, 0.75 + i % 3 * 0.18), x + lean, h, z, 1, 1, 1, 0, a, 0);
                }
                for (let i = 0; i < 9; i++) put('plain', ball, col('#d8842c'), x + lean + Math.cos(i * 2.4) * 0.26, h - 0.25 - i % 3 * 0.12, z + Math.sin(i * 2.4) * 0.26, 0.09);
                s.pillar(x, z, 0.42, 3);
            }
            function tree(x, z, h, fruit) {
                const leaf = col(pick(['#3d8a4a', '#2f7a50', '#5a9a45']));
                put('plain', new T.CylinderGeometry(0.13, 0.22, h, 9), col('#7a5236'), x, h / 2, z);
                for (let i = 0; i < 16; i++) { const y = 1 - (i + 0.5) / 16 * 2, r = Math.sqrt(1 - y * y), a = i * 2.4; put('plain', big, dim(leaf, 0.72 + (y + 1) * 0.2), x + Math.cos(a) * r * 0.95, h + 0.65 + y * 0.72, z + Math.sin(a) * r * 0.95, 0.62, 0.52, 0.62); }
                if (fruit) for (let i = 0; i < 16; i++) { const y = 0.9 - i / 16 * 1.5, r = Math.sqrt(1 - y * y), a = i * 2.7; put('plain', ball, col(fruit), x + Math.cos(a) * r * 1.42, h + 0.62 + y * 1.1, z + Math.sin(a) * r * 1.42, 0.1); }
                s.pillar(x, z, 0.34, 1);
                s.veil(x - 1.35, z - 1.35, x + 1.35, z + 1.35, h - 0.62, h + 1.9);
            }
            // The round bench around a tree
            const ringBench = function (x, z, r) { put('zellige', tiled(new T.CylinderGeometry(r, r, 0.42, 24, 1, true), Math.round(r * 7.8), 0.52), [1, 1, 1], x, 0.21, z); put('plain', new T.CylinderGeometry(r + 0.06, r + 0.06, 0.08, 24), col('#efe3cc'), x, 0.45, z); s.pillar(x, z, r + 0.08, 0.5); };
            function fountain(x, z) {
                const stone = col('#f4ead6'), water = col('#4fb8d8');
                put('zellige', tiled(new T.CylinderGeometry(1.7, 1.78, 0.55, 8, 1, true), 14, 0.7), [1, 1, 1], x, 0.275, z, 1, 1, 1, 0, Math.PI / 8);
                put('plain', new T.TorusGeometry(1.68, 0.11, 6, 8), stone, x, 0.56, z, 1, 1, 1, Math.PI / 2, 0, Math.PI / 8);
                put('plain', new T.CircleGeometry(1.62, 8), water, x, 0.46, z, 1, 1, 1, -Math.PI / 2, 0, Math.PI / 8);
                put('plain', new T.CylinderGeometry(0.16, 0.24, 0.8, 10), stone, x, 0.6, z);
                put('plain', new T.CylinderGeometry(0.68, 0.22, 0.24, 16), stone, x, 1.08, z);
                put('plain', new T.CircleGeometry(0.6, 16), water, x, 1.205, z, 1, 1, 1, -Math.PI / 2);
                put('plain', new T.CylinderGeometry(0.05, 0.09, 0.4, 8), stone, x, 1.35, z);
                s.pillar(x, z, 1.85, 0.6);
                const at = s.spot(x, 1.55, z);
                s.jet = [at.x, at.y, at.z];
                s.lamp(x, 1, z, 3.2, 0.35, '#7fd0ff');
            }
            // A wall fountain where people fill their jars
            function tap(x) {
                put('zellige', archBand(1.5, 2.2, 0.2, 0.12), [1, 1, 1], x, 0, 0); put('zellige', archPane(1.5, 2.2), [0.95, 0.95, 0.95], x, 0, 0.03);
                box('plain', x, 0, 0.42, 1.7, 0.5, 0.75, col('#efe3cc')); box('plain', x, 0.5, 0.42, 1.4, 0.02, 0.52, col('#4fb8d8'));
                put('plain', tube, col('#e8c26a'), x, 1.05, 0.12, 0.03, 0.22, 0.03, Math.PI / 2);
                s.solid(x - 0.9, 0, x + 0.9, 0.85, 1);
                jar(x + 1.15, 0, 0.4, 1, col('#c8703a')); jar(x + 1.5, 0, 0.3, 0.75, col('#b85f35'));
            }
            const bench = function (x, z, ry) { s.within(x, 0, z, ry, function () { box('wood', 0, 0.38, 0, 1.5, 0.07, 0.42, col('#9a6238')); [-0.6, 0.6].forEach(function (p) { box('plain', p, 0, 0, 0.09, 0.38, 0.36, col('#5a3820')); }); s.solid(-0.78, -0.24, 0.78, 0.24, 0.5); }); };
            // The cart of the mint seller
            function cart(x, z, ry, load) {
                s.within(x, 0, z, ry, function () {
                    const wood = col('#3f7fc0');
                    box('wood', 0, 0.62, 0, 1.7, 0.12, 1, wood, { tile: 1 });
                    [[0, 0.5, 1.7, 0.06], [0, -0.5, 1.7, 0.06], [0.85, 0, 0.06, 1], [-0.85, 0, 0.06, 1]].forEach(function (p) { box('wood', p[0], 0.74, p[1], p[2], 0.2, p[3], col('#e5533a'), { tile: 1 }); });
                    [-1, 1].forEach(function (side) { put('plain', ring, col('#2a2440'), 0.1, 0.4, side * 0.58, 0.38, 0.38, 0.5); put('plain', ball, col('#ffcf4a'), 0.1, 0.4, side * 0.6, 0.08); for (let i = 0; i < 5; i++) box('plain', 0.1 + Math.cos(i * TAU / 5) * 0.18, 0.4 + Math.sin(i * TAU / 5) * 0.18 - 0.012, side * 0.58, 0.36, 0.025, 0.025, col('#ffcf4a')); box('wood', -1.3, 0.66, side * 0.34, 1, 0.06, 0.06, wood); });
                    for (let i = 0; i < 26; i++) put('plain', ball, dim(col(load), 0.8 + i % 4 * 0.1), -0.66 + i % 9 * 0.165, 0.86 + Math.floor(i / 9) * 0.1, (i * 7 % 5 - 2) * 0.17, 0.115);
                    s.solid(-0.95, -0.62, 0.95, 0.62, 1);
                });
            }

            /* A house: walls, terrace, and what is on the side of the street. x0, z0, x1, z1: its corners; side: n, s, e or w; style: colours */
            const SIDES = { s: 0, n: Math.PI, e: Math.PI / 2, w: -Math.PI / 2 };
            function house(x0, z0, x1, z1, h, side, style, options) {
                const o = options || {}, w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, wall = col(o.wall || pick(style.walls)), colors = { door: pick(style.doors), frame: style.frame, shutter: pick(style.shutters) };
                const bands = style.dado ? [[1.15, col(style.dado)], [h, wall]] : null;
                box('wall', cx, 0, cz, w, h, d, wall, { foot: true, bands: bands, top: dim(wall, 0.8) });
                s.solid(x0, z0, x1, z1, h);
                // Terrace: a low wall, with steps at the corners
                const edge = style.crest ? 0.3 : 0.42;
                [[cx, z1 - 0.1, w, 0.2], [cx, z0 + 0.1, w, 0.2], [x0 + 0.1, cz, 0.2, d], [x1 - 0.1, cz, 0.2, d]].forEach(function (p) { box('wall', p[0], h, p[1], p[2], edge, p[3], dim(wall, 1.06)); });
                if (style.crest) [[x0, z0], [x1, z0], [x0, z1], [x1, z1]].forEach(function (p) { const px = p[0] + (p[0] < cx ? 0.3 : -0.3), pz = p[1] + (p[1] < cz ? 0.3 : -0.3); box('wall', px, h, pz, 0.62, 0.62, 0.62, wall); box('wall', px, h + 0.62, pz, 0.4, 0.3, 0.4, wall); box('wall', px, h + 0.92, pz, 0.2, 0.24, 0.2, wall); });
                const roof = next(s);
                if (roof < 0.3) { put('plain', new T.SphereGeometry(0.42, 12, 6, 0, TAU, 0, 0.9), col('#dfe5ee'), cx, h + 0.95, cz, 1, 1, 1, 2.2, next(s) * 6, 0); put('plain', tube, col('#8a93a8'), cx, h + 0.45, cz, 0.03, 0.9, 0.03); }
                else if (roof < 0.6) { // Washing on the terrace
                    const y = h + 1.25, clothes = ['#e5533a', '#ffffff', '#3f9dff', '#ffcf4a', '#58b368'];
                    [-1, 1].forEach(function (p) { put('plain', tube, col('#7a5236'), cx + p * w * 0.34, h + 0.7, cz, 0.03, 1.4, 0.03); });
                    for (let i = 0; i < 4; i++) box('cloth', cx - w * 0.24 + i * w * 0.16, y - 0.55, cz, w * 0.12, 0.6, 0.02, col(clothes[(i + Math.floor(roof * 50)) % 5]));
                }
                // The front
                const long = side === 'e' || side === 'w' ? d : w, px = side === 'e' ? x1 : side === 'w' ? x0 : cx, pz = side === 's' ? z1 : side === 'n' ? z0 : cz;
                s.within(px, 0, pz, SIDES[side], function () {
                    if (o.front) { o.front(long, colors, wall); return; }
                    const at = o.door === undefined ? between(-long * 0.2, long * 0.2) : o.door;
                    if (o.door !== null) {
                        door(at, 1.15, 2.15, colors);
                        const lampSide = next(s) < 0.5 ? -1 : 1, lx = at + lampSide * 1.02;
                        if (Math.abs(lx) < long / 2 - 0.2) s.hook(lx, 2.35, 0.42, 0.42);
                        if (!o.bare && next(s) < 0.4) awning(at, 2.95, 1.9, 0.8, colors.shutter, '#fff3d8', 0.35);
                        if (next(s) < 0.7) pot(at - lampSide * 0.95, 0.3, between(0.8, 1.15));
                    }
                    const free = at > 0 ? -1 : 1, wx = at + free * Math.min(2.1, long * 0.36);
                    if (long > 3.4) { if (next(s) < 0.62) windowAt(clamp(wx, -long / 2 + 0.7, long / 2 - 0.7), 1.25, 0.72, 1.05, colors, true); else rug(clamp(wx, -long / 2 + 0.8, long / 2 - 0.8), 2.5, 1.15, 1.8); }
                    if (h > 4.4) { const many = Math.max(1, Math.round(long / 2.1)); for (let i = 0; i < many; i++) windowAt((i - (many - 1) / 2) * long / many, 3.15, 0.62, 0.95, colors, next(s) < 0.5); }
                    if (style.crest) vents(0, h - 0.55, Math.floor(long / 0.42), wall);
                    if (style.beams && h > 3.2) for (let i = 0; i < long / 0.7 - 1; i++) put('plain', tube, col('#6b4328'), -long / 2 + 0.55 + i * 0.7, h - 0.95, 0.12, 0.055, 0.3, 0.055, Math.PI / 2);
                });
            }

            /* A stall of the market. It faces +z; w: its length */
            const GOODS = {
                spices: function (w) {
                    const tints = ['#e8a01f', '#c8302a', '#8a4a22', '#e5662a', '#6f8a3a', '#f0d04a', '#a8623a', '#d8432f', '#4a2a4a', '#f4e4b8'];
                    for (let row = 0; row < 2; row++) for (let i = 0; i < Math.floor(w / 0.42); i++) { const x = -w / 2 + 0.28 + i * 0.42, z = 0.62 + row * -0.42, y = 0.78 + (1 - row) * 0 + row * 0.16; put('plain', new T.CylinderGeometry(0.18, 0.15, 0.3, 12), col('#e6cfa0'), x, y, z); put('plain', cone, col(tints[(i + row * 4) % 10]), x, y + 0.29, z, 0.175, 0.3, 0.175); }
                },
                fruit: function (w) {
                    const tints = ['#ff9a2a', '#ffd93f', '#d8303a', '#8fc83f', '#7a3a1f'];
                    for (let i = 0; i < Math.floor(w / 0.62); i++) { const x = -w / 2 + 0.36 + i * 0.62, c = col(tints[i % 5]); box('wood', x, 0.8, 0.42, 0.56, 0.14, 0.72, col('#c8985a'), { tile: 0.8 }); for (let layer = 0; layer < 3; layer++) for (let a = 0; a < 3 - layer; a++) for (let b = 0; b < 4 - layer; b++) put('plain', ball, dim(c, 0.88 + (a + b) % 3 * 0.1), x + (a - (2 - layer) / 2) * 0.16, 0.99 + layer * 0.12, 0.42 + (b - (3 - layer) / 2) * 0.165, 0.086); }
                },
                pots: function (w) {
                    for (let i = 0; i < Math.floor(w / 0.55); i++) { const x = -w / 2 + 0.32 + i * 0.55, c = col(['#c8703a', '#2f62c8', '#1f8a6a', '#e8a72c'][i % 4]); put('plain', new T.CylinderGeometry(0.22, 0.17, 0.09, 16), c, x, 0.85, 0.5); put('plain', new T.LatheGeometry([[0.2, 0], [0.13, 0.1], [0.06, 0.24], [0.03, 0.3], [0.055, 0.34], [0.001, 0.38]].map(function (p) { return new T.Vector2(p[0], p[1]); }), 16), dim(c, 1.1), x, 0.9, 0.5); jar(x, 0.8, 0.12, 0.8, col(['#1f8a6a', '#e8a72c', '#c8703a'][i % 3])); }
                    for (let i = 0; i < 4; i++) { const x = (i - 1.5) * w * 0.23; put('plain', disc, col(['#f4ead6', '#2f62c8', '#ffcf4a', '#1f8a6a'][i]), x, 1.75, -0.38, 0.24); put('plain', disc, col(['#2f62c8', '#fff3d8', '#c8302a', '#fff3d8'][i]), x, 1.75, -0.372, 0.15); put('plain', disc, col(['#ffcf4a', '#e5533a', '#fff3d8', '#e8a72c'][i]), x, 1.75, -0.364, 0.07); }
                },
                lamps: function (w) {
                    const tints = ['#ff9a4a', '#5fd0ff', '#ff6fa8', '#8fe07a', '#ffd35a', '#b08aff'];
                    for (let i = 0; i < Math.floor(w / 0.4); i++) { const x = -w / 2 + 0.24 + i * 0.4, y = 1.75 - i % 2 * 0.28, c = tints[i % 6]; put('plain', tube, col('#2a2440'), x, y + 0.36, 0.3, 0.008, 0.45, 0.008); put('glow', ball, col(c), x, y, 0.3, 0.13, 0.17, 0.13); put('plain', cone, col('#c98a1e'), x, y + 0.2, 0.3, 0.11, 0.12, 0.11); put('plain', cone, col('#c98a1e'), x, y - 0.19, 0.3, 0.07, 0.09, 0.07, Math.PI); s.halo(x, y, 0.36, 0.5, c, 0.5); }
                    for (let i = 0; i < 4; i++) { const x = (i - 1.5) * w * 0.23; put('plain', new T.CylinderGeometry(0.1, 0.13, 0.3, 6), col('#c98a1e'), x, 0.95, 0.5); put('glow', new T.CylinderGeometry(0.104, 0.12, 0.16, 6), col(tints[(i * 2 + 1) % 6]), x, 0.95, 0.5); }
                    s.lamp(0, 1.6, 0.9, 3.4, 0.5);
                },
                rugs: function (w) { const many = Math.max(2, Math.floor(w / 1.05)); s.within(0, 0, -0.46, 0, function () { for (let i = 0; i < many; i++) rug((i - (many - 1) / 2) * w / many, 2.3, w / many * 0.88, 1.45); }); for (let i = 0; i < 7; i++) put('plain', tube, col(['#b8302f', '#e0a02d', '#1f5fae', '#2c8a63', '#7a2f6f', '#e5533a', '#f4ead6'][i]), (i % 4 - 1.5 + (i > 3 ? 0.5 : 0)) * 0.3, 0.92 + (i > 3 ? 0.24 : 0), 0.4, 0.135, 0.75, 0.135, Math.PI / 2); },
                shoes: function (w) { const tints = ['#ffcf4a', '#ffffff', '#e5533a', '#3f9dff', '#ff8fbf', '#58b368', '#8d5bd6']; for (let row = 0; row < 3; row++) for (let i = 0; i < Math.floor(w / 0.27); i++) { const x = -w / 2 + 0.2 + i * 0.27, c = col(tints[(i + row * 2) % 7]); [-0.05, 0.05].forEach(function (g) { put('plain', ball, c, x + g, 0.84 + row * 0.14, 0.7 - row * 0.27, 0.043, 0.04, 0.115); }); } },
                sweets: function (w) {
                    for (let i = 0; i < Math.floor(w / 0.6); i++) { const x = -w / 2 + 0.36 + i * 0.6; put('plain', new T.CylinderGeometry(0.26, 0.24, 0.04, 18), col('#e8edf4'), x, 0.83, 0.45); for (let n = 0; n < 18; n++) { const layer = n < 10 ? 0 : n < 16 ? 1 : 2, r = [0.18, 0.1, 0.03][layer], a = n * 2.4; put('plain', ring, dim(col(i % 2 ? '#d8762a' : '#f0c070'), 0.85 + n % 3 * 0.12), x + Math.cos(a) * r, 0.89 + layer * 0.07, 0.45 + Math.sin(a) * r, 0.05, 0.05, 0.12, Math.PI / 2 + a * 0.2); } }
                    put('plain', new T.SphereGeometry(0.3, 16, 10, 0, TAU, 0.9, 2.3), col('#8a93a8'), w / 2 - 0.45, 1.05, 0.05); put('plain', disc, col('#d8622a'), w / 2 - 0.45, 1.2, 0.05, 0.24, 0.24, 1, -Math.PI / 2);
                    s.steam = s.steam || []; const at = s.spot(w / 2 - 0.45, 1.3, 0.05); s.steam.push([at.x, at.y, at.z]);
                },
                baskets: function (w) { for (let i = 0; i < Math.floor(w / 0.5); i++) { const x = -w / 2 + 0.3 + i * 0.5; put('plain', new T.CylinderGeometry(0.2, 0.15, 0.24, 14), col('#d9a55a'), x, 0.92, 0.55); put('plain', ring, col('#b8452f'), x, 1.04, 0.55, 0.2, 0.2, 0.25, Math.PI / 2); put('plain', new T.TorusGeometry(0.14, 0.015, 5, 12, Math.PI), col('#8a5a30'), x, 1.05, 0.55); put('plain', cone, col('#ecc873'), x, 1.0 + 0.8, -0.32, 0.23, 0.06, 0.23, Math.PI / 2 - 0.2); put('plain', ball, col('#e8c06a'), x, 1.8, -0.28, 0.11, 0.11, 0.09); } }
            };
            const KINDS = Object.keys(GOODS), CLOTHS = [['#e5533a', '#fff3d8'], ['#2f8f6a', '#fff3d8'], ['#2f62c8', '#ffffff'], ['#f0a92c', '#8a2f22'], ['#8d3f8f', '#ffd98a']];
            function stall(kind, w, seller) {
                const cloth = pick(CLOTHS);
                box('wood', 0, 0, 0.4, w, 0.8, 0.85, col(pick(['#a86a3c', '#8f5a35', '#b87a45'])), { foot: true, tile: 1.3 });
                rugFront(w);
                GOODS[kind](w - 0.1);
                [-1, 1].forEach(function (side) { box('wood', side * (w / 2 - 0.05), 0, 0.8, 0.08, 2.5, 0.08, col('#7a4a2c')); });
                awning(0, 2.95, w + 0.25, 1.25, cloth[0], cloth[1], 0.5);
                s.hook(w / 2 - 0.05, 2.12, 1.12, 0.3);
                s.lamp(0, 1.5, 1.2, 3, 0.42);
                s.solid(-w / 2, -0.4, w / 2, 0.92, 1); s.veil(-w / 2 - 0.1, -0.4, w / 2 + 0.1, 1.3, 0, 3.1);
                if (seller) s.grown(seller, 0, -0.14, 0);
            }
            const rugFront = function (w) { if (next(s) < 0.45) s.within(0, 0, 0.8, 0, function () { rug(0, 0.76, Math.min(1.3, w * 0.6), 0.6); }); };
            // A roof of reeds over the lanes of the market
            const reeds = function (x0, x1, z0, z1, y) { const a = col('#c9a062'); for (let z = z0; z < z1; z += 0.42) box('plain', (x0 + x1) / 2, y + Math.sin(z * 5) * 0.03, z, x1 - x0, 0.045, 0.11, dim(a, 0.7 + Math.abs(Math.sin(z * 9)) * 0.4)); [x0 + 0.4, (x0 + x1) / 2, x1 - 0.4].forEach(function (x) { box('wood', x, y - 0.1, (z0 + z1) / 2, 0.1, 0.1, z1 - z0, col('#6b4328')); }); };
            function sail(a, b, c, color) { const g = new T.BufferGeometry(), P = [], many = 6; for (let i = 0; i <= many; i++) for (let j = 0; j <= many - i; j++) { const u = i / many, v = j / many, w = 1 - u - v; P.push([a[0] * w + b[0] * u + c[0] * v, a[1] * w + b[1] * u + c[1] * v - 4 * (u * v + v * w + w * u) * 0.32, a[2] * w + b[2] * u + c[2] * v]); } const index = []; let first = 0; for (let i = 0; i < many; i++) { const row = many - i + 1; for (let j = 0; j < row - 1; j++) { index.push(first + j, first + row + j, first + j + 1); if (j < row - 2) index.push(first + j + 1, first + row + j, first + row + j + 1); } first += row; } g.setAttribute('position', new T.Float32BufferAttribute([].concat.apply([], P), 3)); g.setIndex(index); g.computeVertexNormals(); put('cloth', g, col(color)); }
            return { pot: pot, jar: jar, door: door, windowAt: windowAt, rug: rug, awning: awning, garland: garland, palm: palm, tree: tree, ringBench: ringBench, fountain: fountain, tap: tap, bench: bench, cart: cart, house: house, stall: stall, reeds: reeds, sail: sail, KINDS: KINDS, col: col, vents: vents };
        }
        const next = function (s) { return s.next(); };

        /* ---------- Ground, far houses, sky ---------- */
        function ground(s, name, tint, x0, z0, x1, z1) {
            const g = new T.PlaneGeometry(x1 - x0, z1 - z0, Math.round((x1 - x0) / 2), Math.round((z1 - z0) / 2)).rotateX(-Math.PI / 2), p = g.attributes.position, uv = g.attributes.uv, c = rgb(tint);
            const tile = name === 'slabs' ? 4 : 2.9;
            for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / tile, p.getZ(i) / tile);
            s.put(name, g, function (x, y, z) { return dim(c, 0.86 + 0.14 * Math.sin(x * 0.9 + Math.sin(z * 0.6)) * Math.cos(z * 0.5)); }, (x0 + x1) / 2, 0, (z0 + z1) / 2);
        }
        // The roofs behind the houses of the street, with their small lit windows
        function far(s, p, x0, z0, x1, z1, walls) {
            for (let i = 0; i < 46; i++) {
                const side = i % 4, away = 7 + s.next() * 16, w = 4 + s.next() * 4, h = 4.5 + s.next() * 4.5, x = side < 2 ? lerp(x0 - 12, x1 + 12, s.next()) : side === 2 ? x0 - away : x1 + away, z = side === 0 ? z0 - away : side === 1 ? z1 + away : lerp(z0 - 12, z1 + 12, s.next()), c = dim(p.col(s.pick(walls)), 0.62);
                s.box('wall', x, 0, z, w, h, w, c);
                s.box('wall', x + w * 0.2, h, z, w * 0.45, 1.6, w * 0.45, c);
                for (let n = 0; n < 5; n++) { const turn = Math.floor(s.next() * 4), a = turn * Math.PI / 2; if (s.next() < 0.7) s.within(x, 0, z, a, function () { s.put('glow', archPane(0.62, 0.95), rgb(s.pick(['#e8a04a', '#c97f3a', '#ffc873'])), (s.next() - 0.5) * w * 0.7, h - 1.6 - s.next() * 1.4, w / 2 + 0.01); }); }
            }
        }
        function sky(s, seed) {
            const group = new T.Group(), dome = new T.SphereGeometry(120, 32, 20), p = dome.attributes.position, colors = [], top = rgb('#070b2c'), middle = rgb('#1d2a72'), low = rgb('#7a4f9a'), glow = rgb('#d98a6a');
            for (let i = 0; i < p.count; i++) { const y = clamp(p.getY(i) / 120, -0.1, 1), a = smooth(0.02, 0.24, y), b = smooth(0.18, 0.8, y), c = smooth(0.1, -0.02, y) * 0.5; [0, 1, 2].forEach(function (n) { colors.push(lerp(lerp(lerp(low[n], middle[n], a), top[n], b), glow[n], c)); }); }
            dome.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
            const back = new T.Mesh(dome, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide, fog: false, depthWrite: false }));
            back.renderOrder = -10;
            group.add(back);
            // Stars
            const stars = [], sizes = [];
            for (let i = 0; i < 700; i++) { const y = Math.pow(s.next(), 0.7) * 0.95 + 0.06, a = s.next() * TAU, r = Math.sqrt(Math.max(0, 1 - y * y)); stars.push(Math.cos(a) * r * 110, y * 110, Math.sin(a) * r * 110); sizes.push(0.6 + Math.pow(s.next(), 4) * 2.6); }
            const cloud = new T.BufferGeometry();
            cloud.setAttribute('position', new T.Float32BufferAttribute(stars, 3));
            cloud.setAttribute('size', new T.Float32BufferAttribute(sizes, 1));
            const twinkle = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uTime: { value: 0 }, uDots: { value: 1 } }, vertexShader: 'attribute float size;uniform float uTime,uDots;varying float vA;void main(){vA=.55+.45*sin(uTime*(1.+size)+position.x);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=(1.4+size*1.3)*uDots;}', fragmentShader: 'varying float vA;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(.92,.95,1.,smoothstep(1.,.1,d)*vA);}' });
            const points = new T.Points(cloud, twinkle);
            points.renderOrder = -9;
            points.frustumCulled = false;
            group.add(points);
            // A thin moon
            const size = 256, sheet = document.createElement('canvas');
            sheet.width = sheet.height = size;
            const c = sheet.getContext('2d'), g = c.createRadialGradient(128, 128, 20, 128, 128, 128);
            g.addColorStop(0, 'rgba(255,240,200,.42)'); g.addColorStop(0.45, 'rgba(255,230,180,.14)'); g.addColorStop(1, 'rgba(255,230,180,0)');
            c.fillStyle = g; c.fillRect(0, 0, size, size);
            c.fillStyle = '#fff3cf'; c.beginPath(); c.arc(128, 128, 46, -Math.PI * 0.62, Math.PI * 0.62); c.arc(128 - 24, 128, 48, Math.PI * 0.44, -Math.PI * 0.44, true); c.fill();
            const moonMap = new T.CanvasTexture(sheet);
            moonMap.colorSpace = T.SRGBColorSpace;
            const moon = new T.Mesh(new T.PlaneGeometry(26, 26), new T.MeshBasicMaterial({ map: moonMap, transparent: true, fog: false, depthWrite: false }));
            moon.position.set(s.moon[0], s.moon[1], s.moon[2]);
            moon.lookAt(0, 0, 0);
            moon.rotateZ(-0.5);
            moon.renderOrder = -8;
            group.add(moon);
            // The Atlas, two lines of mountains, snow on the higher one
            [[104, 15, '#3a3f86', 1], [96, 9, '#232a63', 0]].forEach(function (range, line) {
                const many = 120, P = [], K = [], I = [], base = rgb(range[2]), snow = rgb('#cfd8f4'), shift = s.next() * 9;
                for (let i = 0; i <= many; i++) {
                    const a = i / many * TAU, peak = range[1] * (0.45 + 0.32 * Math.sin(a * 5 + shift) * Math.sin(a * 3 + 1) + 0.22 * Math.abs(Math.sin(a * 17 + shift)) + 0.1 * Math.abs(Math.sin(a * 41)));
                    [[-2, base], [peak * 0.72, base], [peak, range[3] && peak > 8 ? snow : dim(base, 1.25)]].forEach(function (row) { P.push(Math.cos(a) * range[0], row[0], Math.sin(a) * range[0]); K.push(row[1][0], row[1][1], row[1][2]); });
                    if (i < many) { const f = i * 3; I.push(f, f + 3, f + 1, f + 1, f + 3, f + 4, f + 1, f + 4, f + 2, f + 2, f + 4, f + 5); }
                }
                const mountain = new T.BufferGeometry();
                mountain.setAttribute('position', new T.Float32BufferAttribute(P, 3)); mountain.setAttribute('color', new T.Float32BufferAttribute(K, 3)); mountain.setIndex(I);
                const mesh = new T.Mesh(mountain, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, fog: false }));
                mesh.renderOrder = -7 + line;
                group.add(mesh);
            });
            return { group: group, tick: function (time, dots) { twinkle.uniforms.uTime.value = time; twinkle.uniforms.uDots.value = dots; }, free: function () { group.children.forEach(function (mesh) { mesh.geometry.dispose(); if (mesh.material.map) mesh.material.map.dispose(); mesh.material.dispose(); }); } };
        }

        const EARTH = { walls: ['#d0905c', '#c27f4f', '#dba06e', '#b8744a', '#d08a68'], doors: ['#2f6fb8', '#1f8a7a', '#9a5a2c', '#3f7f4a'], shutters: ['#2f6fb8', '#1f8a7a', '#c8452f'], frame: '#f7ead0', crest: true, beams: true };
        const PINK = { walls: ['#d9785a', '#cf6d52', '#e08a66', '#c8664a'], doors: ['#1f8a6a', '#8a4a2c', '#2f62a8'], shutters: ['#1f8a6a', '#8a4a2c', '#ffcf4a'], frame: '#fbe6c8', beams: true };
        const WHITE = { walls: ['#f2ecdf', '#e9e4da', '#f7efe0', '#dfe6ee'], doors: ['#1f62c0', '#2f86d8', '#1f8a7a', '#9a5a2c'], shutters: ['#1f62c0', '#2f86d8', '#1f8a7a'], frame: '#cfe0f0', dado: '#3f86d0' };
        const MEN = [{ who: 'man', age: 40, hair: ['short', '#1b1116'], beard: '#1b1116' }, { who: 'man', age: 60, hair: ['short', '#d8d4cc'], beard: '#e8e4dc' }], WOMEN = [{ who: 'woman', age: 38, hair: ['long', '#2a1710'] }];

        /* ---------- 1. The street of the village ---------- */
        function street(s) {
            const p = parts(s), between = s.between;
            ground(s, 'stones', '#d9a878', -12, -32, 12, 22);
            // First part, from the south to the covered passage
            const row = function (from, to, x, side) { let z = from; while (z - to > 0.5) { const long = z - to < 7.5 ? z - to : between(4.2, 5.4), out = between(0, 0.45), h = between(3.9, 6.4); if (side === 'e') p.house(x - 5, z - long, x - out, z, h, 'e', EARTH); else p.house(x + out, z - long, x + 5, z, h, 'w', EARTH); z -= long; } };
            row(19, 6, -3, 'e'); row(19, 6, 3, 'w');
            p.house(-6, 19, 6, 23, 4.6, 'n', EARTH, { door: 0, bare: true });
            // The covered passage: a room built over the street
            const wall = p.col('#c9875a');
            [6, 2.6].forEach(function (z) { s.put('wall', archWall(6.4, 6, 3.9, 3.2, 0.5), wall, 0, 0, z - 0.5); });
            s.put('zellige', archBand(3.9, 3.2, 0.2, 0.06), [1, 1, 1], 0, 0, 6); s.put('zellige', archBand(3.9, 3.2, 0.2, 0.06), [1, 1, 1], 0, 0, 2.04);
            s.box('wood', 0, 3.3, 4.05, 6.4, 0.25, 3.4, p.col('#7a4a2c')); s.box('wall', 0, 3.5, 4.05, 6.4, 2.5, 3.9, wall);
            [-1, 1].forEach(function (side) { s.box('wall', side * 4.2, 0, 4.05, 2.4, 6.3, 3.9, wall, { foot: true }); s.solid(side * 4.2 - 1.2, 2.1, side * 4.2 + 1.2, 6, 6); s.solid(side * 2.6 - 0.65, 5.5, side * 2.6 + 0.65, 6, 6); s.solid(side * 2.6 - 0.65, 2.1, side * 2.6 + 0.65, 2.6, 6); });
            s.within(0, 0, 6, 0, function () { p.windowAt(0, 4.1, 0.9, 1.1, { frame: EARTH.frame, shutter: '#2f6fb8' }, true); p.vents(0, 5.6, 12, wall); });
            s.within(0, 0, 2.1, Math.PI, function () { p.windowAt(-1.2, 4.1, 0.7, 1, { frame: EARTH.frame, shutter: '#1f8a7a' }, true); p.windowAt(1.2, 4.1, 0.7, 1, { frame: EARTH.frame, shutter: '#1f8a7a' }, true); });
            s.hook(0, 2.75, 4); s.lamp(0, 2, 4, 3.2, 0.5); s.veil(-1.95, 2, -1.25, 6.1, 1.9, 6); s.veil(1.25, 2, 1.95, 6.1, 1.9, 6); s.veil(-1.25, 2, 1.25, 6.1, 2.75, 6);
            // The small square
            p.house(-9, 2.1, -3, 7, 5.4, 'n', EARTH); p.house(3, 2.1, 9, 7, 4.6, 'n', EARTH);
            p.house(-14, -3.2, -9, 2.1, 5.8, 'e', EARTH); p.house(-14, -8.4, -9.3, -3.2, 4.2, 'e', EARTH, { door: -0.8 }); p.house(-14, -13, -9, -8.4, 6.2, 'e', EARTH);
            p.house(8.6, -4, 14, 2.1, 4.8, 'w', EARTH, { front: function (long) { p.tap(0.4); p.windowAt(-2, 1.4, 0.72, 1.05, { frame: EARTH.frame, shutter: '#2f6fb8' }, true); s.hook(1.95, 2.35, 0.42, 0.42); p.vents(0, 4.2, Math.floor(long / 0.42), p.col('#c27f4f')); } });
            p.house(8.6, -9, 14, -4, 5.9, 'w', EARTH); p.house(8.6, -13, 14, -9, 4.4, 'w', EARTH);
            p.house(-9, -17.5, -3, -13, 4.7, 's', EARTH); p.house(3.2, -17.5, 9, -13, 6, 's', EARTH);
            p.ringBench(-4.8, -5.4, 1.25); p.tree(-4.8, -5.4, 2.6);
            p.cart(5.6, -10.6, 0.5, '#4fae4a'); p.pot(-8.4, 1.4, 1.3); p.pot(8, 1.4, 1.2); p.jar(-8.4, 0, -12.3, 1.3, p.col('#b85f35')); p.jar(-7.8, 0, -12.5, 1, p.col('#c8703a'));
            s.within(0, 0, 0, 0, function () { p.garland([-8.9, 4.4, -1], [8.5, 4.3, -3], 0.9, 18); p.garland([-9, 4.3, -11.5], [8.5, 4.5, -8], 0.8, 18); p.garland([-2.9, 4.2, 14], [2.9, 4.1, 12.5], 0.35, 7); p.garland([-2.9, 3.9, 9.5], [2.9, 4, 10.5], 0.3, 12, true); p.garland([-2.7, 4, -19], [2.9, 4.1, -20.5], 0.35, 7); p.garland([-2.7, 4, -23], [2.9, 3.9, -22], 0.3, 12, true); });
            // Second part of the street, up to the great gate
            row(-17.5, -27.5, -2.8, 'e'); row(-17.5, -27.5, 3, 'w');
            s.put('wall', archWall(12, 7, 3, 4.2, 0.9), p.col('#d59a63'), 0, 0, -28.9); s.put('zellige', archBand(3, 4.2, 0.42, 0.1), [1, 1, 1], 0, 0, -28); s.put('wood', archPane(3, 4.2), p.col('#8a5230'), 0, 0, -28.4);
            for (let i = -5; i <= 5; i++) s.box('wall', i * 1.05, 7, -28.45, 0.6, 0.6, 0.9, p.col('#d59a63'));
            s.solid(-6, -29, 6, -28.05, 7); s.hook(-2.15, 2.8, -27.55, 0.45); s.hook(2.15, 2.8, -27.55, 0.45); p.palm(-4.4, -31, 8); p.palm(5, -32, 9.4);
            far(s, p, -14, -30, 14, 22, EARTH.walls);
            // The minaret of the village, far away behind the roofs
            minaret(s, p, 17, -30, 3, 11, true);
            [[-1.5, 12.5, 0.3], [1.6, 9, -0.5], [-6.6, -1.2, 0.8], [-1.6, -11.4, 0.2], [6.4, -1.6, -0.9], [6.8, -7.4, -1.2], [-7.2, -10.4, 0.9], [1.7, -18.2, -0.4], [-1.5, -21.6, 0.4], [1.2, -25.4, -0.1], [0.2, -1.2, 0]].forEach(function (at) { s.stand(at[0], at[1], at[2]); });
            s.start = { x: 0, z: 13.6 }; s.meeting = { x: 1.6, z: -5.6, r: 2.7 };
            s.walks = { cat: [[-2.2, 10], [-1.6, 3.6], [-6.8, 0.6], [-7.8, -7], [-2, -9], [1.8, -14], [-1.6, -20]], donkey: [[0.8, -24], [0.4, -15], [5.6, -7.6], [6.8, -1], [0.6, 0.2], [-7.4, -1.6], [-7.4, -11], [0, -12.4]], hens: [[-6.5, -9], [4.5, -2.5], [-2.6, -1]], ball: [3.2, -2.4], nafar: [[1.8, 14], [0.2, 4], [5, -1.6], [6.4, -6], [1, -12], [0.6, -24]] };
            s.water = [[-6, 2.2, 5.6, -6, -0.6], [-9, -10.7, 6, -6.4, -10.7]];
            s.grown(Object.assign({ outfit: 'elder', sit: 1 }, MEN[1]), -4.8, -4.1, 0.2, 0.42);
            s.grown(Object.assign({ outfit: 'lady', clap: 1 }, WOMEN[0]), 7.9, -10, -1.2);
        }

        /* ---------- The minaret: a square tower, brick lace, a green band, a small tower on top and three golden balls ---------- */
        function minaret(s, p, x, z, w, h, simple) {
            const wall = p.col('#d8a06a'), pale = p.col('#f4e2bd');
            s.box('wall', x, 0, z, w, h, w, wall, { foot: true, tile: 3 });
            [0, 1, 2, 3].forEach(function (turn) {
                s.within(x, 0, z, turn * Math.PI / 2, function () {
                    const g = new T.PlaneGeometry(w * 0.74, h * 0.4), uv = g.attributes.uv;
                    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w * 0.74 / 1.6, uv.getY(i) * h * 0.4 / 1.6);
                    s.box('wall', 0, h * 0.43, w / 2 + 0.02, w * 0.84, h * 0.44, 0.06, pale); s.put('lace', g, [1, 1, 1], 0, h * 0.65, w / 2 + 0.06);
                    [h * 0.12, h * 0.27].forEach(function (y) { s.put('zellige', archBand(w * 0.2, w * 0.36, 0.09, 0.06), [1, 1, 1], 0, y, w / 2); s.put('glow', archPane(w * 0.2, w * 0.36), rgb('#ffcf7a'), 0, y, w / 2 + 0.02); });
                    const band = new T.PlaneGeometry(w + 0.02, h * 0.075), buv = band.attributes.uv;
                    for (let i = 0; i < buv.count; i++) buv.setXY(i, buv.getX(i) * w, buv.getY(i) * h * 0.075);
                    s.put('zellige', band, [0.8, 1.15, 0.9], 0, h * 0.945, w / 2 + 0.03);
                });
            });
            const many = Math.max(4, Math.round(w / 0.72));
            for (let i = 0; i < many; i++) [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(function (d) { const along = (i / (many - 1) - 0.5) * (w - 0.4), px = d[0] ? x + d[0] * (w / 2 - 0.2) : x + along, pz = d[1] ? z + d[1] * (w / 2 - 0.2) : z + along; s.box('wall', px, h, pz, 0.42, 0.42, 0.42, pale); s.box('wall', px, h + 0.42, pz, 0.24, 0.24, 0.24, pale); });
            const t = w * 0.46, th = h * 0.21;
            s.box('wall', x, h, z, t, th, t, wall);
            [0, 1, 2, 3].forEach(function (turn) { s.within(x, h, z, turn * Math.PI / 2, function () { s.put('zellige', archBand(t * 0.4, th * 0.66, 0.1, 0.05), [1, 1, 1], 0, th * 0.1, t / 2); s.put('glow', archPane(t * 0.4, th * 0.66), rgb('#ffcf7a'), 0, th * 0.1, t / 2 + 0.02); }); });
            s.put('plain', new T.SphereGeometry(t * 0.5, 18, 10, 0, TAU, 0, Math.PI / 2), p.col('#2f9a6a'), x, h + th, z, 1, 0.95, 1);
            const gold = p.col('#ffcf4a');
            let y = h + th + t * 0.5;
            [0.2, 0.15, 0.1].forEach(function (r) { const k = w / 4; s.put('plain', ball, gold, x, y + r * k, z, r * k); y += r * k * 2.1; });
            s.put('plain', cone, gold, x, y + 0.12, z, 0.04, 0.28, 0.04);
            s.halo(x, h + th * 0.5, z, simple ? 3 : 5, '#ffcf7a', 0.4);
            // Cords of light, as in the nights of Ramadan
            if (!simple) [[-1, 1], [1, 1], [1, -1], [-1, -1]].forEach(function (d) { for (let i = 1; i < 15; i++) { const yy = h * i / 15, c = ['#ffd35a', '#7fe0b0'][i % 2]; s.put('glow', ball, rgb(c), x + d[0] * (w / 2 + 0.04), yy, z + d[1] * (w / 2 + 0.04), 0.075); s.halo(x + d[0] * (w / 2 + 0.06), yy, z + d[1] * (w / 2 + 0.06), 0.42, c, 0.5); } });
        }

        /* ---------- 2. The souk ---------- */
        function souk(s) {
            const p = parts(s), kinds = p.KINDS.slice().sort(function () { return s.next() - 0.5; });
            let k = 0;
            const kind = function () { return kinds[k++ % kinds.length]; }, sellers = [Object.assign({ outfit: 'seller' }, MEN[0]), Object.assign({ outfit: 'lady' }, WOMEN[0]), Object.assign({ outfit: 'elder' }, MEN[1])];
            ground(s, 'stones', '#e0a888', -14, -22, 14, 22);
            // Shops on both sides
            [[-11.5, Math.PI / 2, 'e'], [11.5, -Math.PI / 2, 'w']].forEach(function (side) {
                [11.2, 6.2, 1.2, -3.8, -8.8].forEach(function (z, i) {
                    const h = s.between(4.6, 6.6);
                    if (side[2] === 'e') p.house(-17, z - 2.5, -11.5, z + 2.5, h, 'e', PINK, { front: function (long, colors) { p.windowAt(0, 3.4, 0.8, 1, colors, true); } }); else p.house(11.5, z - 2.5, 17, z + 2.5, h, 'w', PINK, { front: function (long, colors) { p.windowAt(0, 3.4, 0.8, 1, colors, true); } });
                    s.within(side[0], 0, z, side[1], function () { if (i % 2 === (side[2] === 'e' ? 0 : 1) || i === 2) s.within(0, 0, 0.45, 0, function () { p.stall(kind(), 3.6, i % 2 ? sellers[(i + 1) % 3] : null); }); else { p.door(0.9, 1.2, 2.2, { door: s.pick(PINK.doors) }); p.rug(-1, 2.5, 1.2, 1.8); p.pot(1.95, 0.35, 1); s.hook(-0.05, 2.4, 0.42, 0.42); } });
                });
            });
            // The island in the middle: stalls back to back
            [[5.6, 4.4], [-2.6, 2.8]].forEach(function (at, i) { [[-1, -Math.PI / 2], [1, Math.PI / 2]].forEach(function (side, j) { s.within(side[0] * 0.5, 0, at[0], side[1], function () { p.stall(kind(), at[1], (i + j) % 2 ? sellers[i] : null); }); }); s.within(0, 0, at[0], 0, function () { s.box('wood', 0, 0, 0, 0.1, 3, at[1], p.col('#8a5a35'), { tile: 1.4 }); }); });
            p.reeds(-11.4, -1.6, 3.2, 8, 4.5); p.reeds(1.6, 11.4, -2.9, 1.2, 4.5);
            p.sail([-11.3, 4.7, 1.5], [-1, 3.3, 2.6], [-1, 3.4, -5], '#e5533a'); p.sail([11.3, 4.8, 9], [1, 3.4, 7.5], [11.3, 4.6, 1.6], '#f0a92c'); p.sail([-11.3, 4.6, -9], [-11.3, 4.8, -3], [-1, 3.4, -5.6], '#2f8f8a'); p.sail([-11.3, 5, 13], [-3, 4.6, 14.5], [-1, 3.5, 7.8], '#8d5bb8');
            // South: the gate; north: the small square with the tent
            p.house(-17, 13.7, -11.5, 18, 5.6, 'e', PINK); p.house(11.5, 13.7, 17, 18, 5, 'w', PINK);
            s.put('wall', archWall(30, 6.6, 3.6, 4, 0.9), p.col('#d9785a'), 0, 0, 18); s.put('zellige', archBand(3.6, 4, 0.4, 0.08), [1, 1, 1], 0, 0, 17.92); s.put('wood', archPane(3.6, 4), p.col('#7a4a2c'), 0, 0, 18.35);
            s.solid(-15, 18, 15, 18.9, 7); s.hook(-2.5, 2.9, 17.55, -0.45); s.hook(2.5, 2.9, 17.55, -0.45);
            p.house(-11.5, -21, -5.4, -16.4, 5.8, 's', PINK); p.house(-5.4, -21, 1, -16.8, 4.6, 's', PINK); p.house(1, -21, 6.2, -16.2, 6.4, 's', PINK); p.house(6.2, -21, 11.5, -16.6, 5, 's', PINK); p.house(-17, -16.4, -11.5, -11.3, 5, 'e', PINK); p.house(11.5, -16.4, 17, -11.3, 5.6, 'w', PINK);
            s.within(-8.2, 0, -13.4, 0.35, function () { p.stall('sweets', 2.6, sellers[1]); });
            p.cart(8.2, -13.6, 2.6, '#ff9a2a'); p.pot(5, -15.6, 1.2); p.pot(-3, -15.8, 1.3); p.jar(9.6, 0, -15.4, 1.3, p.col('#c8703a')); p.jar(10.2, 0, -14.7, 1, p.col('#1f8a6a')); p.palm(10.2, 16.4, 7); p.pot(-10.4, 16.8, 1.4); p.pot(-9.2, 17.2, 1.1);
            p.garland([-11.4, 4.6, -9.6], [-4.8, 4.3, -7], 0.5, 9); p.garland([-4.8, 4.3, -7], [11.4, 4.7, -8.2], 0.9, 18); p.garland([-5, 4.4, -16.4], [11.4, 4.7, -10.5], 1, 16); p.garland([-11.4, 4.4, 10.5], [11.4, 4.6, 11], 1.1, 22);
            // The mast that holds the lights
            s.box('wood', -4.8, 0, -7, 0.13, 4.4, 0.13, p.col('#7a4a2c')); s.put('plain', ball, p.col('#ffcf4a'), -4.8, 4.5, -7, 0.14); s.pillar(-4.8, -7, 0.16, 3);
            s.lamp(0, 2, -11, 5, 0.35); s.lamp(0, 2, 11, 5, 0.35);
            far(s, p, -17, -21, 17, 19, PINK.walls); minaret(s, p, -20, -28, 3.6, 13, true);
            [[-6, 10.6, 0.6], [6.4, 10.8, -0.6], [-5.2, 5, 0.9], [5.6, 4.6, -0.9], [-5.6, 0.2, 1], [5.8, -0.4, -1], [-0.2, 1.1, 0], [-6, -5.4, 0.7], [6.2, -6.4, -0.7], [-3.6, -14, 0.3], [4.4, -14, -0.4], [9.4, -10.4, -1]].forEach(function (at) { s.stand(at[0], at[1], at[2]); });
            s.start = { x: 0, z: 12.2 }; s.meeting = { x: 0.4, z: -11.6, r: 2.7, high: 4.2 };
            s.walks = { cat: [[-9.2, 11], [-9, 3], [-4, 1], [4, 1], [9, -1], [8.6, -9.5], [-3, -9]], donkey: [[-6.4, 10], [-6.6, 0], [-6, -8.4], [5.6, -8.6], [6.6, 0], [6.2, 10]], hens: [[8.8, -12.2], [-2.6, 11.4]], ball: [3.4, -13], nafar: [[-7.4, 11.4], [-7.6, 0.6], [0, 0.8], [7.4, 0.4], [7.4, 11]] };
            s.water = [[-11.5, 1.2, 5.4, -7.6, 1.2], [11.5, -3.8, 5.4, 7.4, -3.8]];
        }

        /* ---------- 3. The square of the mosque ---------- */
        function mosque(s) {
            const p = parts(s), white = p.col('#f7f0e0'), green = p.col('#2f9a6a');
            ground(s, 'slabs', '#d8c8c0', -20, -20, 20, 22);
            // The mosque: a white wall, three arches, a roof of green tiles
            s.box('wall', 3, 0, -16.4, 21, 6.2, 7, white, { bands: [[1.3, p.col('#2f8a6a')], [6.2, white]], foot: true }); s.solid(-7.5, -20, 13.5, -12.9, 6.5);
            for (let i = 0; i < 52; i++) { s.put('plain', tube, dim(green, 0.8 + i % 3 * 0.14), -7.4 + i * 0.41, 6.55, -12.95, 0.17, 1.5, 0.17, -1.05); }
            s.box('wood', 3, 5.75, -12.78, 21.2, 0.35, 0.3, p.col('#8a5230'));
            s.within(3, 0, -12.9, 0, function () {
                s.put('zellige', archBand(2.6, 4.3, 0.5, 0.16), [1, 1, 1], 0, 0.3, 0); s.put('wood', archPane(2.6, 4.3), p.col('#9a5a2c'), 0, 0.3, 0.05);
                for (let row = 0; row < 6; row++) for (let i = 0; i < 6; i++) s.put('plain', ball, p.col('#ffcf4a'), (i - 2.5) * 0.38, 0.9 + row * 0.5, 0.07, 0.045, 0.045, 0.03);
                s.box('plain', 0, 0.3, 0.06, 0.03, 3.9, 0.03, p.col('#4a2a18'));
                s.box('plain', 0, 0, 0.7, 5, 0.15, 1.5, p.col('#efe3cc')); s.box('plain', 0, 0.15, 0.5, 4.2, 0.15, 1, p.col('#f7eedd')); s.solid(-2.5, 0, 2.5, 1.45, 0.4);
                [-7, -4.2, 4.2, 7].forEach(function (x) { s.put('zellige', archBand(1.3, 2.5, 0.2, 0.08), [1, 1, 1], x, 1.6, 0); s.put('glow', archPane(1.3, 2.5), function (px, py) { return dim(rgb('#ffc56a'), 0.75 + 0.1 * Math.sin(px * 24) * Math.sin(py * 24) + py * 0.04); }, x, 1.6, 0.02); for (let i = -2; i <= 2; i++) s.box('wood', x + i * 0.24, 1.6, 0.05, 0.05, i ? 2.2 : 2.45, 0.05, p.col('#6b4328')); for (let i = 0; i < 6; i++) s.box('wood', x, 1.85 + i * 0.33, 0.05, 1.25, 0.05, 0.05, p.col('#6b4328')); s.lamp(x, 2, 1.4, 3.4, 0.34); });
                s.hook(-2.3, 2.9, 0.5, 0.5); s.hook(2.3, 2.9, 0.5, 0.5); s.lamp(0, 2, 2, 5, 0.6);
            });
            minaret(s, p, -10.4, -15.6, 4.6, 15.5); s.solid(-12.7, -17.9, -8.1, -13.3, 16); s.lamp(-10.4, 2, -12, 4.5, 0.5);
            // A small door in the corner, and the wall between the minaret and the mosque: the square is closed
            s.put('wall', archWall(2.5, 3.5, 1.4, 2.5, 0.5), p.col('#eef2f6'), -13.85, 0, -13.55); s.put('zellige', archBand(1.4, 2.5, 0.2, 0.06), [1, 1, 1], -13.85, 0, -13.28); s.put('wood', archPane(1.4, 2.5), p.col('#1f62c0'), -13.85, 0, -13.42); s.solid(-15.1, -14, -12.6, -13.25, 3.5);
            s.box('wall', -7.8, 0, -13.5, 0.7, 5, 0.5, white); s.solid(-8.2, -14, -7.4, -13.2, 5);
            p.garland([-10.4, 14, -13.2], [-15, 5.4, 2], 2.2, 26); p.garland([-10.4, 14, -13.2], [4, 7.3, -12.7], 2.4, 24); p.garland([-14.8, 5.3, 8], [14.8, 5.5, 7], 1.6, 30); p.garland([13, 7, -12.7], [14.8, 5.4, 3], 1.2, 18);
            // Houses in white and blue around the square
            p.house(-21, 7, -15, 13, 5.6, 'e', WHITE); p.house(-21, -13.3, -15, -7.8, 4.8, 'e', WHITE); p.house(15, 7.4, 21, 13, 5, 'w', WHITE); p.house(15, 2, 21, 7.4, 6.4, 'w', WHITE); p.house(15, -3.4, 21, 2, 4.8, 'w', WHITE); p.house(15, -8.6, 21, -3.4, 5.8, 'w', WHITE); p.house(13.5, -14, 21, -8.6, 4.6, 'w', WHITE, { door: null });
            p.house(-15, 13, -9, 18, 5.4, 'n', WHITE); p.house(-9, 13, -3, 18, 4.6, 'n', WHITE); p.house(3, 13, 9, 18, 5.8, 'n', WHITE); p.house(9, 13, 15, 18, 4.7, 'n', WHITE);
            s.put('wall', archWall(6, 5, 3.2, 3.6, 0.8), p.col('#eef2f6'), 0, 0, 14.8); s.put('zellige', archBand(3.2, 3.6, 0.3, 0.07), [1, 1, 1], 0, 0, 14.74); s.put('wood', archPane(3.2, 3.6), p.col('#1f62c0'), 0, 0, 15.2); s.solid(-3, 14.8, 3, 15.6, 5); s.hook(-2.2, 2.7, 14.3, -0.5); s.hook(2.2, 2.7, 14.3, -0.5);
            // The arches of the cafe, on the left
            for (let i = 0; i < 4; i++) { const z = -5.95 + i * 3.7; s.put('wall', archWall(3.7, 4.4, 2.5, 3.2, 0.5), p.col('#f2ecdf'), -15.4, 0, z, 1, 1, 1, 0, Math.PI / 2); s.put('zellige', archBand(2.5, 3.2, 0.13, 0.05), [1, 1, 1], -14.9, 0, z, 1, 1, 1, 0, Math.PI / 2); s.solid(-15.5, z - 1.9, -14.8, z - 1.2, 4.4); s.solid(-15.5, z + 1.2, -14.8, z + 1.9, 4.4); s.box('glow', -17.6, 0.4, z, 0.05, 2.4, 1.7, dim(rgb('#e8963f'), 0.55)); s.lamp(-15.6, 2, z, 2.8, 0.5); s.hook(-14.35, 2.6, z + 1.62, 0); }
            s.box('wall', -17.7, 0, -0.4, 0.1, 4.4, 15, p.col('#e0b88a')); s.box('wall', -16.4, 4.4, -0.4, 3, 0.5, 15, p.col('#f2ecdf')); s.solid(-18, -8, -15.7, 7, 5);
            [[-12.6, -3.6], [-12.4, 0.4], [-12.6, 4.4]].forEach(function (at, i) {
                s.put('plain', new T.CylinderGeometry(0.46, 0.46, 0.05, 18), p.col('#e8edf4'), at[0], 0.62, at[1]); s.put('plain', tube, p.col('#5a4a6a'), at[0], 0.3, at[1], 0.05, 0.62, 0.05); s.pillar(at[0], at[1], 0.55, 0.7);
                // A teapot and glasses of mint tea
                const metal = p.col('#dfe5ee'); s.put('plain', ball, metal, at[0], 0.76, at[1], 0.11, 0.1, 0.11); s.put('plain', cone, metal, at[0], 0.9, at[1], 0.07, 0.12, 0.07); s.put('plain', cone, metal, at[0] + 0.14, 0.79, at[1], 0.03, 0.17, 0.03, 0, 0, -0.9);
                [[0.22, 0.2], [-0.24, 0.12], [0.02, -0.28]].forEach(function (g) { s.put('plain', new T.CylinderGeometry(0.035, 0.028, 0.1, 9), p.col('#c8862a'), at[0] + g[0], 0.7, at[1] + g[1]); });
                [[0, 0.95], [0, -0.95]].forEach(function (c, n) { s.put('plain', new T.CylinderGeometry(0.2, 0.2, 0.05, 14), p.col('#c8452f'), at[0] + c[0], 0.42, at[1] + c[1]); [0, 1, 2].forEach(function (l) { s.put('plain', tube, p.col('#5a4a6a'), at[0] + c[0] + Math.cos(l * 2.1) * 0.15, 0.21, at[1] + c[1] + Math.sin(l * 2.1) * 0.15, 0.018, 0.42, 0.018); }); s.pillar(at[0] + c[0], at[1] + c[1], 0.26, 0.5); if ((i + n) % 2 === 0) s.grown(Object.assign({ outfit: n ? 'elder' : 'seller', sit: 1 }, MEN[n]), at[0] + c[0], at[1] + c[1], n ? 0 : Math.PI, 0.4); });
            });
            p.fountain(-5.4, 2.4);
            [[8.6, 3.4], [8.6, -2], [8.6, 8.4], [-9.4, 9.2]].forEach(function (at) { p.ringBench(at[0], at[1], 0.95); p.tree(at[0], at[1], 2.1, '#ff9a2a'); });
            p.palm(-7.2, -11.6, 7.4); p.palm(12.4, -11.4, 8.2); p.bench(12.6, 0.6, -Math.PI / 2); p.bench(12.6, 5.8, -Math.PI / 2);
            s.within(12.4, 0, -6.6, -Math.PI / 2, function () { p.stall('sweets', 2.8, Object.assign({ outfit: 'lady' }, WOMEN[0])); });
            far(s, p, -21, -20, 21, 18, WHITE.walls);
            [[-3.4, 11, 0.3], [4.4, 10.8, -0.3], [-10.6, 6.8, 0.9], [11, 9.8, -0.8], [-9, -1.4, 0.8], [-8.6, -7.4, 0.6], [5.6, 5.8, -0.5], [10.6, -9.6, -0.6], [5.8, -4.4, -0.4], [-1.2, 6.4, 0], [-3.6, -9.6, 0.3], [11, 2.6, -1]].forEach(function (at) { s.stand(at[0], at[1], at[2]); });
            s.start = { x: 0.6, z: 8.4 }; s.meeting = { x: 2.2, z: -5.8, r: 2.8 };
            s.walks = { cat: [[-13.6, 7.4], [-8, 6], [-8.4, -4], [-3, -10.6], [6, -10.4], [6, 0.4], [3, 9]], donkey: [[-6.8, 11.2], [6.6, 11.2], [6, 1.6], [6.2, -9.4], [-6.4, -9.2], [-9.6, -4], [-9.6, 5.4]], hens: [[11, 11], [-11.4, 10.6]], ball: [3, 4], nafar: [[2.6, 10], [12, 11], [11.4, -4], [4, -10], [-5, -8.6], [-9.4, 0]] };
            s.water = [[15, 4.7, 5.6, 11.2, 4.7], [-6, 13, 4.4, -6, 9.2]];
        }

        const PLACES = { street: street, souk: souk, mosque: mosque };
        return function build(name, random) {
            if (!surfaces) paintSurfaces();
            const s = Site(random);
            s.moon = name === 'mosque' ? [34, 40, -92] : name === 'souk' ? [-26, 38, -96] : [-20, 34, -98];
            PLACES[name](s);
            const heaven = sky(s);
            const done = s.finish();
            const tidy = done.free;
            done.sky = heaven;
            done.free = function () { tidy(); heaven.free(); };
            return done;
        };
    };
}());
