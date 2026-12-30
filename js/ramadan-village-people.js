/* Level 2 of the Ramadan sparks game: the children, the grown-ups, the cat and the donkey, in 3D. Everything is modelled here, without any file.
   RamadanVillagePeople(THREE, lit) gives { person, cat, donkey, hen, outfits, looks }. A person looks towards +z and stands on y = 0; lengths are in metres.
   One person = one mesh with a skeleton + its black outline + a face. The hands are real hands: palm, thumb, four fingers, nails. */
(function () {
    'use strict';

    const TAU = Math.PI * 2, RAD = Math.PI / 180;
    const clamp = function (value, from, to) { return value < from ? from : value > to ? to : value; };
    const lerp = function (a, b, t) { return a + (b - a) * t; };
    const smooth = function (from, to, value) { const t = clamp((value - from) / (to - from), 0, 1); return t * t * (3 - 2 * t); };

    /* ---------- Soft shapes: a surface around capsules that melt into each other ---------- */
    // Distance to a capsule from a to b with a radius at each end
    function capsule(a, b, r1, r2) {
        const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], long = dx * dx + dy * dy + dz * dz || 1e-9;
        return function (x, y, z) {
            const px = x - a[0], py = y - a[1], pz = z - a[2], t = clamp((px * dx + py * dy + pz * dz) / long, 0, 1), ex = px - dx * t, ey = py - dy * t, ez = pz - dz * t;
            return Math.sqrt(ex * ex + ey * ey + ez * ez) - (r1 + (r2 - r1) * t);
        };
    }
    function egg(at, size) {
        const least = Math.min(size[0], size[1], size[2]);
        return function (x, y, z) { const px = (x - at[0]) / size[0], py = (y - at[1]) / size[1], pz = (z - at[2]) / size[2]; return (Math.sqrt(px * px + py * py + pz * pz) - 1) * least; };
    }
    const melt = function (a, b, k) { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
    function join(list, k) { return function (x, y, z) { let d = list[0](x, y, z); for (let i = 1; i < list.length; i++) d = melt(d, list[i](x, y, z), k); return d; }; }

    // Surface of f = 0 in the box from..to: one point in each cell that the surface crosses
    function surface(f, from, to, cell) {
        const nx = Math.ceil((to[0] - from[0]) / cell) + 1, ny = Math.ceil((to[1] - from[1]) / cell) + 1, nz = Math.ceil((to[2] - from[2]) / cell) + 1, field = new Float32Array(nx * ny * nz), BLOCK = 4, far = BLOCK * cell * 0.87 + cell;
        const id = function (x, y, z) { return x + nx * (y + ny * z); };
        for (let bz = 0; bz < nz; bz += BLOCK) for (let by = 0; by < ny; by += BLOCK) for (let bx = 0; bx < nx; bx += BLOCK) {
            const middle = f(from[0] + (bx + BLOCK / 2) * cell, from[1] + (by + BLOCK / 2) * cell, from[2] + (bz + BLOCK / 2) * cell), skip = Math.abs(middle) > far;
            for (let z = bz; z < Math.min(nz, bz + BLOCK); z++) for (let y = by; y < Math.min(ny, by + BLOCK); y++) for (let x = bx; x < Math.min(nx, bx + BLOCK); x++) field[id(x, y, z)] = skip ? middle : f(from[0] + x * cell, from[1] + y * cell, from[2] + z * cell);
        }
        const points = [], normals = [], index = [], cells = new Int32Array(nx * ny * nz).fill(-1), corner = new Float32Array(8), e = cell * 0.4;
        for (let z = 0; z < nz - 1; z++) for (let y = 0; y < ny - 1; y++) for (let x = 0; x < nx - 1; x++) {
            let signs = 0;
            for (let c = 0; c < 8; c++) { corner[c] = field[id(x + (c & 1), y + (c >> 1 & 1), z + (c >> 2))]; if (corner[c] < 0) signs |= 1 << c; }
            if (!signs || signs === 255) continue;
            let sx = 0, sy = 0, sz = 0, count = 0;
            for (let c = 0; c < 8; c++) for (let axis = 0; axis < 3; axis++) {
                const o = c | 1 << axis;
                if (o === c || (corner[c] < 0) === (corner[o] < 0)) continue;
                const t = corner[c] / (corner[c] - corner[o]);
                sx += (c & 1) + (axis === 0 ? t : 0); sy += (c >> 1 & 1) + (axis === 1 ? t : 0); sz += (c >> 2) + (axis === 2 ? t : 0);
                count++;
            }
            const px = from[0] + (x + sx / count) * cell, py = from[1] + (y + sy / count) * cell, pz = from[2] + (z + sz / count) * cell;
            const gx = f(px + e, py, pz) - f(px - e, py, pz), gy = f(px, py + e, pz) - f(px, py - e, pz), gz = f(px, py, pz + e) - f(px, py, pz - e), long = Math.sqrt(gx * gx + gy * gy + gz * gz) || 1;
            cells[id(x, y, z)] = points.length / 3;
            points.push(px, py, pz);
            normals.push(gx / long, gy / long, gz / long);
        }
        const quad = function (a, b, c, d, turned) { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (turned) index.push(a, c, b, a, d, c); else index.push(a, b, c, a, c, d); };
        for (let z = 1; z < nz - 1; z++) for (let y = 1; y < ny - 1; y++) for (let x = 1; x < nx - 1; x++) {
            const here = field[id(x, y, z)] < 0;
            if (here !== field[id(x + 1, y, z)] < 0) quad(cells[id(x, y - 1, z - 1)], cells[id(x, y, z - 1)], cells[id(x, y, z)], cells[id(x, y - 1, z)], !here);
            if (here !== field[id(x, y + 1, z)] < 0) quad(cells[id(x - 1, y, z - 1)], cells[id(x - 1, y, z)], cells[id(x, y, z)], cells[id(x, y, z - 1)], !here);
            if (here !== field[id(x, y, z + 1)] < 0) quad(cells[id(x - 1, y - 1, z)], cells[id(x, y - 1, z)], cells[id(x, y, z)], cells[id(x - 1, y, z)], !here);
        }
        return { points: points, normals: normals, index: index };
    }

    /* ---------- The hand ----------
       A left hand with the fingers down (-y), the palm towards +z and the thumb on the side of +x. The wrist is at 0. One unit is about the length of the palm. */
    const FINGERS = [ // knuckle, three bones, thickness
        [[0.32, -0.9, 0], [0.42, 0.27, 0.21], 0.12], [[0.108, -0.95, 0], [0.47, 0.3, 0.22], 0.122], [[-0.104, -0.91, 0], [0.43, 0.28, 0.21], 0.117], [[-0.305, -0.81, 0], [0.33, 0.21, 0.18], 0.102]
    ];
    function handShape(grip) {
        const nails = [], bend = grip ? [80, 98, 62] : [13, 20, 16];
        const fingers = FINGERS.map(function (finger, n) {
            const spread = grip ? 0 : (n - 1.4) * -0.075, bones = [];
            let at = finger[0], angle = 0;
            finger[1].forEach(function (length, i) {
                angle += (bend[i] + (grip ? 0 : n * 3)) * RAD;
                const next = [at[0] + Math.sin(spread) * length, at[1] - Math.cos(angle) * length, at[2] + Math.sin(angle) * length], r = finger[2] * (1 - i * 0.09);
                bones.push(capsule(at, next, r, r * 0.92));
                if (i === 2) nails.push([next[0], next[1] + Math.sin(angle) * -r * 0.72 + Math.cos(angle) * 0.03, next[2] - Math.cos(angle) * r * 0.72, r]);
                at = next;
            });
            return join(bones, 0.05);
        });
        const T = grip ? [[0.24, -0.2, 0.1], [0.5, -0.5, 0.33], [0.32, -0.74, 0.54], [0.09, -0.8, 0.575]] : [[0.24, -0.16, 0.06], [0.54, -0.44, 0.17], [0.68, -0.76, 0.24], [0.73, -1.0, 0.26]];
        const thumb = join([capsule(T[0], T[1], 0.19, 0.145), capsule(T[1], T[2], 0.142, 0.128), capsule(T[2], T[3], 0.128, 0.11)], 0.06);
        nails.push(grip ? [T[3][0] + 0.02, T[3][1] - 0.02, T[3][2] + 0.09, 0.125] : [T[3][0] + 0.075, T[3][1] + 0.02, T[3][2] - 0.06, 0.12]);
        const palm = join(FINGERS.map(function (finger) { return capsule([finger[0][0] * 0.5, -0.02, 0], finger[0], 0.19, 0.145); }).concat(capsule([-0.16, -0.18, 0.06], [-0.27, -0.62, 0.05], 0.15, 0.13), capsule([0, 0.42, 0], [0, 0, 0], 0.215, 0.2)), 0.12);
        // Two neighbouring fingers stay two fingers: they melt much less than the bones of one finger
        const all = join(fingers, 0.018);
        return { nails: nails, f: function (x, y, z) { return melt(melt(palm(x, y, z), all(x, y, z), 0.09), thumb(x, y, z), 0.05); } };
    }

    /* ---------- Clothes, hair and faces to choose from ---------- */
    const GOLD = '#f0b93a', RED = '#c22f2c', STRAW = '#ecc873', INK = '#1d1233';
    const SKINS = ['#e6aa7c', '#d08c5c', '#efc09a', '#b06f45', '#dc9a6c', '#c27f52'], HAIRS = ['#2a1710', '#1b1116', '#4a2a18', '#5f361c', '#24140f'];
    const OUTFITS = {
        // cut, colours to choose from, trim, print; belt, hat, shoes: [kind, colour, second colour]
        boy: [
            { cut: 'djellaba', colors: ['#a8764a', '#5f86b8', '#7f9a5a', '#c9a06a', '#8a5f8f'], trim: '#fbeecb', print: 'lines', shoes: ['babouche', '#f3c24a'], hats: [null, ['taguia', '#fbf3df', '#2c8a63'], null] },
            { cut: 'jabador', colors: ['#f4ead2', '#2f9a6a', '#3f7fc0', '#d8843c'], trim: GOLD, legs: '#f4ead2', shoes: ['babouche', '#f3c24a'], hats: [['tarbouche', RED], ['taguia', '#ffffff', GOLD], null] },
            { cut: 'tee', colors: ['#e5533a', '#2fa5a0', '#f0a92c', '#4f7be0', '#58b368'], trim: '#ffffff', print: 'bands', legs: '#35508f', shoes: ['sneaker', '#ffffff'], hats: [null, ['cap', '#23306b', '#ffcf4a'], null] },
            { cut: 'gandoura', colors: ['#7cc0e8', '#fbf6ea', '#e8c26a', '#9ad0a0'], trim: '#b8452f', legs: '#f4ead2', shoes: ['babouche', '#c8752f'], hats: [null, ['straw', STRAW, '#c8452f']] },
            { cut: 'hoodie', colors: ['#d8432f', '#3f9d6a', '#7a5fd0', '#f08a2c'], trim: '#ffe9b0', legs: '#3a3f5c', shoes: ['sneaker', '#ffe08a'], hats: [null, ['bonnet', '#ffcf4a', '#ffffff']] }
        ],
        girl: [
            { cut: 'kaftan', colors: ['#c23f8f', '#1f9a8a', '#d0463c', '#6a4fd0', '#2f7fd0'], trim: '#ffd35a', print: 'brocade', belt: '#ffd35a', shoes: ['babouche', '#ffd35a'], hats: [['tiara', '#ffd35a', '#e5533a'], null] },
            { cut: 'djellaba', colors: ['#e8609a', '#8d5bd6', '#2fa5a0', '#f0843c'], trim: '#fff0c8', print: 'hem', shoes: ['babouche', '#fff0c8'], hats: [null, ['ribbon', '#ffcf4a']] },
            { cut: 'dress', colors: ['#f0a92c', '#d8432f', '#58a8e8', '#6fbf6a'], trim: '#ffffff', print: 'flowers', belt: '#ffffff', legs: '#ffffff', shoes: ['babouche', '#d8432f'], hats: [['ribbon', '#ffffff'], ['pompoms', STRAW, '#2f62c8']] },
            { cut: 'hoodie', colors: ['#ff8fbf', '#8d5bd6', '#2fbfa0', '#ffb52e'], trim: '#ffffff', legs: '#35508f', shoes: ['sneaker', '#ffd9ea'], hats: [null, ['ribbon', '#ffcf4a']] },
            { cut: 'tee', colors: ['#ffd35a', '#ff7f6a', '#7cc8ff', '#a9e08a'], trim: '#ffffff', print: 'star', legs: '#5a4fa0', shoes: ['sneaker', '#ffffff'], hats: [null, ['ribbon', '#e5533a']] }
        ]
    };
    const CUTS = { boy: ['short', 'curly', 'short', 'wavy'], girl: ['braids', 'tail', 'puffs', 'long', 'curly', 'tail'] };

    window.RamadanVillagePeople = function (T, lit) {
        const rgb = function (color) { const c = new T.Color(color); return [c.r, c.g, c.b]; };
        const shade = function (color, k) { return [color[0] * k, color[1] * k, color[2] * k]; };
        // Four flat tones instead of a soft shade: the look of a cartoon
        const tones = new T.DataTexture(new Uint8Array([88, 130, 205, 255]), 4, 1, T.RedFormat);
        tones.minFilter = tones.magFilter = T.NearestFilter;
        tones.needsUpdate = true;
        const toon = function (values) { return lit(new T.MeshToonMaterial(Object.assign({ gradientMap: tones, vertexColors: true }, values))); };
        const edges = {};
        // The black line around a cartoon: the same shape, a little fatter, seen from inside
        function edge(size) {
            if (edges[size]) return edges[size];
            const material = new T.MeshBasicMaterial({ color: INK, side: T.BackSide });
            material.onBeforeCompile = function (shader) {
                shader.uniforms.uEdge = { value: size };
                shader.vertexShader = 'uniform float uEdge;\n' + shader.vertexShader.replace('#include <skinning_vertex>', '#include <skinning_vertex>\n#ifdef USE_SKINNING\ntransformed += normalize(objectNormal) * uEdge;\n#else\ntransformed += normal * uEdge;\n#endif');
            };
            material.customProgramCacheKey = function () { return 'edge'; };
            return edges[size] = material;
        }

        /* ---------- One mesh made of many parts ---------- */
        // bones: list of { name, matrix (rest position) }. A part belongs to one bone, or to several by weights
        const WHITE = [0.5, 0.03];
        function Model(bones) {
            const P = [], N = [], U = [], C = [], I = [], IN = [], J = [], W = [], number = {}, v = new T.Vector3(), n = new T.Vector3();
            bones.forEach(function (bone, i) { number[bone.name] = i; });
            function point(p, normal, uv, color, weights) {
                P.push(p[0], p[1], p[2]); N.push(normal[0], normal[1], normal[2]); U.push(uv[0], uv[1]); C.push(color[0], color[1], color[2]);
                for (let i = 0; i < 4; i++) { J.push(weights[i] ? number[weights[i][0]] : 0); W.push(weights[i] ? weights[i][1] : 0); }
            }
            // A ready shape, given in the space of its bone. color: one colour or a function of the place
            function solid(shape, bone, color, place) {
                const data = shape.points ? shape : { points: shape.attributes.position.array, normals: shape.attributes.normal.array, index: shape.index ? shape.index.array : null }, first = P.length / 3, matrix = new T.Matrix4(), turn = new T.Matrix4(), count = data.points.length / 3;
                matrix.copy(bones[number[bone]].matrix);
                if (place) matrix.multiply(place);
                turn.copy(matrix).invert().transpose();
                const flip = matrix.determinant() < 0, weights = [[bone, 1]];
                for (let i = 0; i < count; i++) {
                    const x = data.points[i * 3], y = data.points[i * 3 + 1], z = data.points[i * 3 + 2];
                    v.set(x, y, z).applyMatrix4(matrix);
                    n.set(data.normals[i * 3], data.normals[i * 3 + 1], data.normals[i * 3 + 2]).transformDirection(turn);
                    point([v.x, v.y, v.z], [n.x, n.y, n.z], WHITE, typeof color === 'function' ? color(x, y, z) : color, weights);
                }
                const many = data.index ? data.index.length : count;
                for (let i = 0; i < many; i += 3) { const a = data.index ? data.index[i] : i, b = data.index ? data.index[i + 1] : i + 1, c = data.index ? data.index[i + 2] : i + 2; I.push(first + a, first + (flip ? c : b), first + (flip ? b : c)); }
            }
            // A sheet of rows x columns, closed around: robe, sleeve, leg, hair. at(row, column) gives { p, uv, color, weights }, in the rest position
            function sheet(rows, columns, at, inside) {
                const grid = [], first = P.length / 3;
                for (let r = 0; r <= rows; r++) { const line = []; for (let c = 0; c <= columns; c++) line.push(at(r / rows, c / columns)); grid.push(line); }
                for (let r = 0; r <= rows; r++) for (let c = 0; c <= columns; c++) {
                    const up = grid[Math.max(0, r - 1)][c].p, down = grid[Math.min(rows, r + 1)][c].p, left = grid[r][c ? c - 1 : columns - 1].p, right = grid[r][c < columns ? c + 1 : 1].p, item = grid[r][c];
                    const ax = down[0] - up[0], ay = down[1] - up[1], az = down[2] - up[2], bx = right[0] - left[0], by = right[1] - left[1], bz = right[2] - left[2];
                    let x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx;
                    let long = Math.sqrt(x * x + y * y + z * z);
                    if (long < 1e-9) { x = 0; y = r ? -1 : 1; z = 0; long = 1; }
                    point(item.p, [x / long, y / long, z / long], item.uv || WHITE, item.color, item.weights);
                }
                for (let r = 0; r < rows; r++) for (let c = 0; c < columns; c++) {
                    const a = first + r * (columns + 1) + c, b = a + 1, d = a + columns + 1, e = d + 1;
                    I.push(a, d, b, b, d, e);
                    // The inside of a sleeve or of a hem
                    if (inside && r >= rows - 1) IN.push(a, b, d, b, e, d);
                }
            }
            function build() {
                const geometry = new T.BufferGeometry();
                geometry.setAttribute('position', new T.Float32BufferAttribute(P, 3));
                geometry.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
                geometry.setAttribute('uv', new T.Float32BufferAttribute(U, 2));
                geometry.setAttribute('color', new T.Float32BufferAttribute(C, 3));
                geometry.setAttribute('skinIndex', new T.BufferAttribute(new Uint16Array(J), 4));
                geometry.setAttribute('skinWeight', new T.Float32BufferAttribute(W, 4));
                geometry.setIndex(I.concat(IN));
                const outline = new T.BufferGeometry();
                ['position', 'normal', 'skinIndex', 'skinWeight'].forEach(function (name) { outline.setAttribute(name, geometry.attributes[name]); });
                outline.setIndex(I);
                return { geometry: geometry, outline: outline };
            }
            return { solid: solid, sheet: sheet, build: build, at: function (name) { return bones[number[name]].matrix; } };
        }
        const place = function (x, y, z, sx, sy, sz, rx, ry, rz) {
            const m = new T.Matrix4();
            m.compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx || 0, ry || 0, rz || 0)), new T.Vector3(sx === undefined ? 1 : sx, sy === undefined ? (sx === undefined ? 1 : sx) : sy, sz === undefined ? (sx === undefined ? 1 : sx) : sz));
            return m;
        };
        const ball = new T.SphereGeometry(1, 18, 14), bead = new T.SphereGeometry(1, 7, 5);

        /* ---------- Hands, made once: fine for the player, lighter for the others ---------- */
        const hands = {};
        function hand(grip, fine) {
            const name = (grip ? 'grip' : 'open') + (fine ? 1 : 0);
            if (!hands[name]) {
                const made = handShape(grip), result = surface(made.f, [-0.62, -1.95, -0.32], [0.98, 0.5, 0.82], fine ? 0.045 : 0.1);
                result.nails = made.nails;
                hands[name] = result;
            }
            return hands[name];
        }

        /* ---------- Faces: four of them on one picture ---------- */
        const FACES = { smile: [0, 0.5], blink: [0.5, 0.5], laugh: [0, 0], wow: [0.5, 0] };
        function facePicture(look) {
            const sheet = document.createElement('canvas'), size = 256;
            sheet.width = sheet.height = size * 2;
            const c = sheet.getContext('2d'), girl = look.who === 'girl' || look.who === 'woman', old = look.who === 'man' || look.who === 'woman';
            Object.keys(FACES).forEach(function (name) {
                const ox = FACES[name][0] * size * 2, oy = (0.5 - FACES[name][1]) * size * 2, wide = old ? 0.8 : 1;
                c.save();
                c.beginPath(); c.rect(ox, oy, size, size); c.clip();
                c.translate(ox + 128, oy + 128);
                c.lineCap = c.lineJoin = 'round';
                const oval = function (x, y, rx, ry, color, turn) { c.fillStyle = color; c.beginPath(); c.ellipse(x, y, rx, ry, turn || 0, 0, TAU); c.fill(); };
                [-1, 1].forEach(function (side) {
                    c.save();
                    c.scale(side, 1);
                    if (!old) { const pink = c.createRadialGradient(72, 44, 0, 72, 44, 27); pink.addColorStop(0, 'rgba(255,96,96,.5)'); pink.addColorStop(1, 'rgba(255,96,96,0)'); c.fillStyle = pink; c.fillRect(40, 12, 64, 64); }
                    c.strokeStyle = look.brow; c.lineWidth = girl ? 7 : 10;
                    const lift = name === 'wow' ? -13 : name === 'laugh' ? -5 : 0;
                    c.beginPath(); c.moveTo(27, -38 + lift); c.quadraticCurveTo(50, -53 + lift, 74, -36 + lift); c.stroke();
                    c.strokeStyle = INK;
                    if (name === 'blink' || name === 'laugh') {
                        c.lineWidth = 8;
                        c.beginPath();
                        if (name === 'laugh') { c.moveTo(27, 12); c.quadraticCurveTo(48, -20, 71, 12); } else { c.moveTo(27, 0); c.quadraticCurveTo(48, 20, 71, 0); }
                        c.stroke();
                    } else {
                        const tall = (name === 'wow' ? 33 : 29) * wide, broad = 24 * wide;
                        oval(48, 2, broad + 3, tall + 3, INK);
                        oval(48, 3, broad, tall, '#fffdf8');
                        oval(45, 5, broad * 0.84, tall * 0.84, look.eye);
                        oval(45, 5, broad * 0.56, tall * 0.6, '#120a12');
                    }
                    if (girl) { c.lineWidth = 6; [[70, -12, 82, -20], [73, -1, 86, -5]].forEach(function (l) { c.beginPath(); c.moveTo(l[0], l[1]); c.lineTo(l[2], l[3]); c.stroke(); }); }
                    c.restore();
                    // The light in the eyes comes from the same side for both
                    if (name === 'smile' || name === 'wow') { oval(side * 45 - 7, -7, 8, 9, '#ffffff'); oval(side * 45 + 7, 15, 4, 4.5, 'rgba(255,255,255,.85)'); }
                });
                // Mouth
                c.fillStyle = '#7c1f2c'; c.strokeStyle = INK; c.lineWidth = 6;
                const mouth = new Path2D();
                if (name === 'wow') mouth.ellipse(0, 72, 15, 20, 0, 0, TAU);
                else {
                    const open = name === 'laugh' ? 40 : old ? 12 : 25, half = name === 'laugh' ? 38 : 30;
                    mouth.moveTo(-half, 56); mouth.quadraticCurveTo(0, 63, half, 56); mouth.quadraticCurveTo(half * 0.75, 56 + open, 0, 57 + open); mouth.quadraticCurveTo(-half * 0.75, 56 + open, -half, 56); mouth.closePath();
                }
                c.fill(mouth);
                c.save(); c.clip(mouth);
                oval(0, name === 'wow' ? 90 : 96, 20, 15, '#ff7f7c');
                if (name !== 'wow') {
                    c.fillStyle = '#ffffff'; c.fillRect(-40, 50, 80, 17);
                    // At 6 or 7 a front tooth is missing
                    if (look.gap) { c.fillStyle = '#7c1f2c'; c.fillRect(1, 58, 12, 12); }
                }
                c.restore();
                c.stroke(mouth);
                if (look.freckles) [[-66, 32], [-54, 40], [-75, 43], [66, 32], [54, 40], [75, 43]].forEach(function (at) { oval(at[0], at[1], 3, 3, 'rgba(140,70,30,.55)'); });
                c.restore();
            });
            return sheet;
        }

        /* ---------- Cloth: the drawing of a robe or a shirt. The front is in the middle; 0 to 358 the robe, 370 to 450 the sleeves, white below ---------- */
        function clothPicture(o, color) {
            const sheet = document.createElement('canvas');
            sheet.width = sheet.height = 512;
            const c = sheet.getContext('2d'), line = function (x1, y1, x2, y2, width, tint) { c.strokeStyle = tint; c.lineWidth = width; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); };
            const dot = function (x, y, r, tint) { c.fillStyle = tint; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
            const star = function (x, y, r, tint) { c.fillStyle = tint; c.beginPath(); for (let i = 0; i < 16; i++) { const k = i % 2 ? 0.62 : 1; c.lineTo(x + Math.cos(i * TAU / 16) * r * k, y + Math.sin(i * TAU / 16) * r * k); } c.fill(); };
            c.fillStyle = '#fff'; c.fillRect(0, 0, 512, 512);
            c.fillStyle = color; c.fillRect(0, 0, 512, 460);
            const soft = 'rgba(255,255,255,.28)', deep = 'rgba(40,10,40,.2)';
            if (o.print === 'lines') for (let x = 0; x < 512; x += 32) { line(x + 8, 0, x + 8, 460, 7, soft); line(x + 20, 0, x + 20, 460, 3, deep); }
            if (o.print === 'bands') { for (let y = 60; y < 358; y += 74) { c.fillStyle = o.trim; c.fillRect(0, y, 512, 26); } c.fillStyle = o.trim; c.fillRect(0, 418, 512, 14); }
            if (o.print === 'brocade') for (let y = 24, row = 0; y < 460; y += 34, row++) for (let x = row % 2 * 21; x < 512; x += 42) star(x, y, 7, o.trim);
            if (o.print === 'flowers') for (let y = 22, row = 0; y < 460; y += 38, row++) for (let x = row % 2 * 24; x < 512; x += 48) { for (let i = 0; i < 5; i++) dot(x + Math.cos(i * TAU / 5) * 7, y + Math.sin(i * TAU / 5) * 7, 5, o.trim); dot(x, y, 4, '#ffcf4a'); }
            if (o.print === 'star') star(256, 150, 52, o.trim);
            if (o.print === 'hem' || o.print === 'brocade' || o.cut === 'djellaba' || o.cut === 'kaftan') { line(0, 346, 512, 346, 15, o.trim); for (let x = 8; x < 512; x += 22) star(x, 322, 8, o.trim); }
            line(0, 443, 512, 443, 13, o.trim);
            const robe = ['djellaba', 'kaftan', 'jabador', 'gandoura'].indexOf(o.cut) >= 0;
            // Braid and small round buttons down the front
            if (robe) {
                const end = o.cut === 'kaftan' ? 358 : 210;
                line(256, 0, 256, end, 24, o.trim); line(256, 0, 256, end, 5, color);
                for (let y = 14; y < end; y += 17) { dot(256, y, 5.5, o.trim); dot(256, y, 2.4, deep); }
                line(150, 6, 362, 6, 12, o.trim);
                if (o.cut === 'gandoura') { c.strokeStyle = o.trim; c.lineWidth = 7; c.beginPath(); c.arc(256, 150, 34, 0, TAU); c.stroke(); star(256, 150, 20, o.trim); }
            } else line(0, 5, 512, 5, 14, o.trim);
            if (o.cut === 'hoodie') { c.fillStyle = deep; c.beginPath(); c.moveTo(196, 330); c.lineTo(212, 250); c.lineTo(300, 250); c.lineTo(316, 330); c.fill(); line(240, 8, 236, 80, 5, o.trim); line(272, 8, 276, 80, 5, o.trim); }
            return sheet;
        }
        function picture(canvas) {
            const map = new T.CanvasTexture(canvas);
            map.colorSpace = T.SRGBColorSpace;
            map.anisotropy = 4;
            return map;
        }

        /* ---------- A person ----------
           look: { age (5 to 13, or 30), who, skin, hair: [cut, colour], outfit, color, hat, fine } */
        function person(look) {
            const old = look.age > 15, grown = old ? 1 : (look.age - 5) / 8, H = old ? (look.who === 'man' ? 1.76 : 1.64) : lerp(1.06, 1.55, grown), k = H / 1.3, R = old ? 0.178 : lerp(0.2, 0.196, grown);
            const neck = H - R * 1.93, top = neck - 0.03 * k, hip = top * (old ? 0.56 : lerp(0.5, 0.55, grown)), knee = hip * 0.52, ankle = 0.055, half = old ? 0.185 : lerp(0.108, 0.15, grown), upper = top * 0.235, lower = top * 0.225, palm = (old ? 0.105 : lerp(0.082, 0.1, grown)), legX = half * 0.5;
            const o = look.outfit, long = ['djellaba', 'kaftan', 'dress'].indexOf(o.cut) >= 0, skin = rgb(look.skin), cloth = rgb(look.color), legs = o.legs ? rgb(o.legs) : skin, trim = rgb(o.trim), white = [1, 1, 1];

            // Skeleton. The arms rest 40 degrees away from the body
            const REST = 40 * RAD, bones = [], bone = {};
            const add = function (name, parent, x, y, z, turn) {
                const b = new T.Bone();
                b.position.set(x, y, z);
                if (turn) b.rotation.z = turn;
                if (parent) bone[parent].add(b);
                b.updateMatrixWorld(true);
                bone[name] = b;
                bones.push({ name: name, bone: b, matrix: b.matrixWorld.clone() });
            };
            const waist = hip + (top - hip) * 0.35;
            add('hips', null, 0, hip, 0);
            add('chest', 'hips', 0, waist - hip, 0);
            add('head', 'chest', 0, neck - waist, 0);
            [['R', -1], ['L', 1]].forEach(function (side) {
                add('arm' + side[0], 'chest', side[1] * half * 0.92, top - 0.035 * k - waist, 0, side[1] * REST);
                add('fore' + side[0], 'arm' + side[0], 0, -upper, 0);
                add('hand' + side[0], 'fore' + side[0], 0, -lower, 0);
                add('leg' + side[0], 'hips', side[1] * legX, 0, 0);
                add('shin' + side[0], 'leg' + side[0], 0, knee - hip, 0);
                add('foot' + side[0], 'shin' + side[0], 0, ankle - knee, 0);
            });
            const model = Model(bones);

            /* Body and robe: rings from the neck to the hem */
            const hem = long ? 0.075 : o.cut === 'gandoura' ? knee * 0.75 : o.cut === 'jabador' ? knee * 1.12 : hip - 0.045 * k, flare = o.cut === 'dress' || o.cut === 'kaftan' ? 1.2 : 1;
            const rings = [[neck + 0.012, 0.052, 0.05], [neck - 0.012 * k, 0.07, 0.06], [top - 0.012 * k, half * 0.78, 0.078], [top - 0.05 * k, half * 1.02, 0.096 * k], [lerp(top, hip, 0.45), half * 1.02, 0.108 * k], [lerp(top, hip, 0.72), half * (o.belt ? 0.94 : 1.04), (o.belt ? 0.102 : 0.114) * k], [hip, half * 1.12, 0.122 * k]];
            if (long || hem < hip * 0.9) { const wide = (long ? 1.62 : 1.34) * flare; rings.push([lerp(hip, hem, 0.45), half * lerp(1.12, wide, 0.5), 0.122 * k * lerp(1, wide * 0.92, 0.5)], [hem, half * wide, 0.122 * k * wide * 0.92]); }
            else rings.push([hem, half * 1.1, 0.12 * k]);
            const ring = function (t) {
                const n = t * (rings.length - 1), i = Math.min(rings.length - 2, Math.floor(n)), f = n - i, a = rings[Math.max(0, i - 1)], b = rings[i], c = rings[i + 1], d = rings[Math.min(rings.length - 1, i + 2)];
                return [0, 1, 2].map(function (j) { return 0.5 * (2 * b[j] + (c[j] - a[j]) * f + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * f * f + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * f * f * f); });
            };
            model.sheet(26, 30, function (r, c) {
                const at = ring(r), angle = (c - 0.5) * TAU, down = clamp((hip - at[0]) / Math.max(0.01, hip - 0.07), 0, 1), fold = 1 + down * 0.07 * Math.sin(angle * 9 + 0.6) * (long ? 1 : 0.6), x = Math.sin(angle) * at[1] * fold, z = Math.cos(angle) * at[2] * fold;
                const legPart = 0.8 * smooth(0, 0.5, down), left = smooth(-0.8, 0.8, Math.sin(angle)), high = smooth(waist - 0.05 * k, waist + 0.05 * k, at[0]);
                return { p: [x, at[0], z], uv: [c, 1 - r * 0.7], color: white, weights: at[0] > hip ? [['chest', high], ['hips', 1 - high]] : [['hips', 1 - legPart], ['legL', legPart * left], ['legR', legPart * (1 - left)]] };
            }, true);
            // Neck
            model.solid(new T.CylinderGeometry(0.04 * Math.sqrt(k), 0.05 * Math.sqrt(k), 0.1, 12), 'chest', shade(skin, 0.86), place(0, neck - waist + 0.005, 0));
            if (o.belt) { const at = lerp(top, hip, 0.74), belt = rgb(o.belt); model.sheet(3, 26, function (r, c) { const angle = (c - 0.5) * TAU, y = at + (0.5 - r) * 0.055 * k, bulge = 1.05 + 0.03 * Math.sin(r * Math.PI); return { p: [Math.sin(angle) * half * bulge, y, Math.cos(angle) * 0.107 * k * bulge], color: belt, weights: [['chest', 0.5], ['hips', 0.5]] }; }); model.solid(bead, 'chest', rgb('#e5533a'), place(0, at - waist, 0.112 * k, 0.02 * k, 0.02 * k, 0.01)); }

            /* A tube along an arm or a leg. radii: at the start, the joint, the end; from, to: part of the way */
            const tube = function (names, lengths, radii, from, to, color, uv, inside) {
                const m1 = model.at(names[0]), m2 = model.at(names[1]), v = new T.Vector3(), total = lengths[0] + lengths[1];
                model.sheet(uv ? 12 : 9, 14, function (r, c) {
                    const way = lerp(from, to, names[2] ? r * r * 0.45 + r * 0.55 : r) * total, below = way > lengths[0], angle = (c - 0.5) * TAU, t = way / total, bend = lengths[0] / total, round = names[2] ? Math.sqrt(Math.max(0.0004, 1 - Math.pow(1 - clamp((r + 0.0) / 0.17, 0, 1), 2))) : 1, radius = (t < bend ? lerp(radii[0], radii[1], t / bend) : lerp(radii[1], radii[2], (t - bend) / (1 - bend))) * round;
                    v.set(Math.sin(angle) * radius, below ? lengths[0] - way : -way, Math.cos(angle) * radius).applyMatrix4(below ? m2 : m1);
                    const low = smooth(bend - 0.12, bend + 0.12, t), start = names[2] ? smooth(0.12, -0.07, t) * 0.75 : 0;
                    return { p: [v.x, v.y, v.z], uv: uv ? [c, lerp(0.277, 0.122, r)] : undefined, color: color, weights: [[names[0], (1 - low) * (1 - start)], [names[1], low * (1 - start)], [names[2] || names[0], start]] };
                }, inside);
            };
            const sleeve = { djellaba: [0.056, 0.064, 0.074, 0.99], kaftan: [0.052, 0.066, 0.094, 0.97], gandoura: [0.06, 0.082, 0.1, 0.62], jabador: [0.05, 0.05, 0.052, 0.99], dress: [0.058, 0.066, 0.05, 0.42], tee: [0.056, 0.064, 0.064, 0.4], hoodie: [0.056, 0.058, 0.048, 0.98] }[o.cut];
            ['R', 'L'].forEach(function (side) {
                const arm = ['arm' + side, 'fore' + side, 'chest'], leg = ['leg' + side, 'shin' + side], thick = Math.sqrt(k);
                tube(arm, [upper, lower], [0.034 * thick, 0.031 * thick, 0.025 * thick], 0.03, 1.04, skin);
                tube(arm, [upper, lower], [sleeve[0] * k, sleeve[1] * k, sleeve[2] * k], -0.07, sleeve[3], white, true, true);
                const baggy = o.cut === 'jabador' ? 1.5 : o.legs ? 1.18 : 0.9, from = clamp((hip - hem - 0.07 * k) / (hip - ankle), 0, 0.6);
                tube(leg, [hip - knee, knee - ankle], [0.058 * k * baggy, 0.048 * k * baggy, (o.cut === 'jabador' ? 0.036 : 0.04 * Math.max(1, baggy)) * k], from, o.legs ? 0.94 : 1, legs, false, !!o.legs);
                if (o.legs) tube(leg, [hip - knee, knee - ankle], [0.03, 0.03, 0.026 * k], 0.7, 1.04, skin);

                // Hands: a real one on each side. The right one holds the string
                const grip = side === 'R', shape = hand(grip, look.fine), mirror = grip ? -1 : 1, nail = rgb('#ffd9cc');
                model.solid(shape, 'hand' + side, function (x, y, z) {
                    for (let i = 0; i < shape.nails.length; i++) { const m = shape.nails[i], d = Math.hypot(x - m[0], y - m[1], z - m[2]); if (d < m[3] * 0.72) return [lerp(skin[0], nail[0], 0.75), lerp(skin[1], nail[1], 0.75), lerp(skin[2], nail[2], 0.75)]; }
                    return skin;
                }, place(0, -0.004, 0, palm * mirror, palm, palm, 0, grip ? Math.PI / 2 : -Math.PI / 2, 0));
                if (side === 'L' && (look.who === 'girl')) model.solid(new T.TorusGeometry(0.029 * thick, 0.006, 6, 16), 'hand' + side, rgb(GOLD), place(0, 0.02, 0, 1, 1, 1, Math.PI / 2, 0, 0));

                // Shoes
                const shoe = rgb(o.shoes[1]), foot = 'foot' + side, size = lerp(0.9, 1.15, grown);
                if (o.shoes[0] === 'babouche') {
                    const slipper = new T.SphereGeometry(1, 16, 10), p = slipper.attributes.position;
                    for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i); const z = p.getZ(i); if (z > 0.25) { const t = (z - 0.25) / 0.75; x *= 1 - t * 0.55; y += t * t * 0.55; } if (y < -0.55) y = -0.55; p.setXYZ(i, x, y, z); }
                    slipper.computeVertexNormals();
                    model.solid(slipper, foot, shoe, place(0, -0.018, 0.035 * size, 0.046 * size, 0.05 * size, 0.108 * size));
                } else {
                    model.solid(ball, foot, shoe, place(0, -0.012, 0.03 * size, 0.047 * size, 0.045 * size, 0.092 * size));
                    model.solid(ball, foot, rgb('#ffffff'), place(0, -0.04, 0.032 * size, 0.052 * size, 0.02, 0.1 * size));
                    model.solid(bead, foot, rgb('#d8432f'), place(0, 0.022, 0.055 * size, 0.02, 0.008, 0.03));
                }
            });
            // The pointed hood of the djellaba, or the hood of the sweater, on the back
            if (o.cut === 'djellaba' || o.cut === 'hoodie') {
                const point = o.cut === 'djellaba';
                model.solid(new T.TorusGeometry(0.075 * Math.sqrt(k), 0.024 * k, 8, 20), 'chest', cloth, place(0, top - waist + 0.018 * k, -0.016, 1, 1, 0.9, Math.PI / 2 - 0.25, 0, 0));
                model.solid(new T.ConeGeometry(0.088 * k, (point ? 0.27 : 0.13) * k, 14), 'chest', shade(cloth, 0.93), place(0, top - waist - (point ? 0.09 : 0.03) * k, -0.112 * k, 1, 1, 0.6, Math.PI + 0.16, 0, 0));
            }

            /* Head: a soft ball, ears, a small nose, hair, a hat */
            const up = R * 0.98, TALL = 1.09, skull = function (x, y) { return 1 + (y < 0 ? 0.03 * Math.sin(clamp(-y, 0, 1) * Math.PI) * Math.abs(x) * 1.6 : 0); };
            const round = function (rows, columns, radius, color, uv) { // a ball whose radius depends on the direction
                model.sheet(rows, columns, function (r, c) {
                    const a = r * Math.PI, b = (c - 0.5) * TAU, x = Math.sin(a) * Math.sin(b), y = Math.cos(a), z = Math.sin(a) * Math.cos(b), size = R * radius(x, y, z);
                    return { p: [x * size, neck + up + y * size * TALL, z * size], uv: uv, color: typeof color === 'function' ? color(x, y, z) : color, weights: [['head', 1]] };
                });
            };
            const hairColor = rgb(look.hair[1]), onHead = function (shape, color, x, y, z, sx, sy, sz, rx, ry, rz) { model.solid(shape, 'head', color, place(x * R, up + y * R * TALL, z * R, sx * R, (sy === undefined ? sx : sy) * R, (sz === undefined ? sx : sz) * R, rx, ry, rz)); };
            round(18, 26, function (x, y) { return skull(x, y); }, skin);
            [-1, 1].forEach(function (side) { onHead(ball, skin, side * 1.0, -0.12, -0.04, 0.13, 0.22, 0.17); onHead(bead, shade(skin, 0.78), side * 1.09, -0.12, 0.0, 0.05, 0.12, 0.09); });
            onHead(ball, shade(skin, 1.06), 0, -0.2, 0.99, old ? 0.13 : 0.095, old ? 0.12 : 0.085, 0.1);
            // Where the hair begins, by direction
            const line = function (x, y, z) {
                const girl = look.who === 'girl' || look.who === 'woman', wave = Math.sin(Math.atan2(x, z) * 6 + 1) * 0.05;
                return z > 0 ? lerp(girl ? -0.3 : 0.0, girl ? 0.5 : 0.55, Math.pow(z, 0.8)) + wave + (girl ? x * 0.12 : x * 0.08) * z : lerp(girl ? -0.3 : 0.0, girl ? -0.75 : -0.62, -z);
            };
            const cap = function (mask, thick, color, columns) { round(18, columns || 28, function (x, y, z) { return lerp(0.9, 1.02 + thick, smooth(-0.05, 0.05, mask(x, y, z))) * (thick < 0.2 ? skull(x, y) : 1); }, color); };
            const hat = look.hat, covered = hat && ['scarf', 'bonnet'].indexOf(hat[0]) >= 0, cut = look.hair[0], under = hat && ['taguia', 'tarbouche', 'cap', 'straw', 'pompoms', 'bonnet'].indexOf(hat[0]) >= 0;
            if (hat && hat[0] === 'scarf') { cap(function (x, y, z) { return z > 0 ? Math.pow(x / 0.74, 2) + Math.pow((y + 0.05) / 0.8, 2) - 1 : 1; }, 0.07, rgb(hat[1])); model.solid(new T.ConeGeometry(R * 1.02, R * 1.1, 18, 1), 'head', rgb(hat[1]), place(0, up - R * 0.85, -R * 0.05)); }
            else {
                cap(function (x, y, z) { return y - line(x, y, z); }, cut === 'short' ? 0.045 : 0.075, hairColor);
                const curls = function (many, cx, cy, cz, spread, size) { for (let i = 0; i < many; i++) { const y = 1 - (i + 0.5) / many * 2, r = Math.sqrt(1 - y * y), a = i * 2.39996; onHead(bead, shade(hairColor, 0.85 + (i % 3) * 0.18), cx + Math.cos(a) * r * spread, cy + y * spread, cz + Math.sin(a) * r * spread, size); } };
                if (cut === 'curly' || cut === 'wavy') for (let i = 0; i < 70; i++) { const y = 1 - (i + 0.5) / 70 * 1.6, r = Math.sqrt(1 - y * y), a = i * 2.39996, x = Math.cos(a) * r, z = Math.sin(a) * r; if (y > line(x, y, z) + 0.02 && !(under && y > 0.3)) onHead(bead, shade(hairColor, 0.85 + (i % 3) * 0.2), x * 1.05, y * 1.05, z * 1.05, cut === 'curly' ? 0.2 : 0.15); }
                const ribbon = rgb(hat && hat[0] === 'ribbon' ? hat[1] : '#e5533a');
                if (cut === 'braids') [-1, 1].forEach(function (side) { for (let i = 0; i < 6; i++) onHead(bead, shade(hairColor, i % 2 ? 1.25 : 0.95), side * (0.93 + 0.08 * Math.sin(i * 0.7)), -0.42 - i * 0.2, -0.12 + i * 0.055, 0.16 - i * 0.008, 0.145, 0.15); onHead(bead, ribbon, side * 0.94, -1.56, 0.19, 0.13, 0.09, 0.13); onHead(bead, hairColor, side * 0.94, -1.68, 0.2, 0.09, 0.12, 0.09); });
                // A tail on the side, seen from the front too
                if (cut === 'tail') { const low = under ? -0.75 : 0; onHead(ball, ribbon, 0.8, 0.62 + low, -0.2, 0.2); [[1.06, 0.74, 0.26], [1.3, 0.52, 0.29], [1.4, 0.2, 0.27], [1.36, -0.12, 0.22], [1.28, -0.38, 0.14]].forEach(function (at, i) { onHead(ball, shade(hairColor, 1 + (i % 2) * 0.15), at[0] - (under ? 0.12 : 0), at[1] + low * 0.8, -0.24, at[2] * 0.95, at[2] * 1.05, at[2]); }); }
                // Two locks beside the cheeks
                if (look.who === 'girl' && cut !== 'curly') [-1, 1].forEach(function (side) { onHead(ball, hairColor, side * 0.93, -0.18, 0.34, 0.13, 0.46, 0.17, 0.1, 0, side * 0.1); });
                if (cut === 'puffs') [-1, 1].forEach(function (side) { onHead(ball, hairColor, side * 0.82, under ? 0.05 : 0.68, -0.28, 0.4); curls(20, side * 0.82, under ? 0.05 : 0.68, -0.28, 0.35, 0.15); onHead(bead, ribbon, side * 0.62, under ? 0.05 : 0.52, -0.16, 0.17); });
                if (cut === 'long') { onHead(ball, hairColor, 0, -0.55, -0.52, 0.94, 1.02, 0.52); [-1, 1].forEach(function (side) { onHead(ball, hairColor, side * 0.82, -0.72, -0.18, 0.26, 0.72, 0.3); }); }
            }
            if (hat && hat[0] === 'ribbon' && cut !== 'braids' && cut !== 'tail') [-1, 1].forEach(function (side) { onHead(ball, rgb(hat[1]), side * 0.24 + 0.4, 0.98, 0.18, 0.24, 0.15, 0.1, 0, 0, side * 0.5 - 0.35); onHead(bead, shade(rgb(hat[1]), 0.8), 0.4, 0.98, 0.2, 0.1); });
            if (hat && hat[0] === 'taguia') { const a = rgb(hat[1]), b = rgb(hat[2]); round(14, 40, function (x, y, z) { return lerp(0.9, 1.13, smooth(-0.03, 0.03, y - 0.42 - z * 0.1)) * (y > 0.86 ? 0.985 : 1); }, function (x, y, z) { const band = y - 0.42 - z * 0.1; return band < 0.2 && band > 0.08 || Math.sin(Math.atan2(x, z) * 10) > 0.75 && band > 0.24 ? b : a; }); }
            if (hat && hat[0] === 'tarbouche') { const red = rgb(hat[1]); onHead(new T.CylinderGeometry(0.62, 0.82, 0.72, 24), red, 0, 0.98, -0.08, 1, 1, 1, -0.08, 0, 0); onHead(new T.CylinderGeometry(0.03, 0.03, 0.5, 6), rgb('#20131c'), 0.32, 1.2, -0.42, 1, 1, 1, 0.55, 0, -0.75); onHead(bead, rgb('#20131c'), 0.56, 0.98, -0.6, 0.09, 0.2, 0.09); }
            if (hat && hat[0] === 'cap') { cap(function (x, y, z) { return y - 0.28 - z * 0.12; }, 0.12, rgb(hat[1])); onHead(ball, rgb(hat[2]), 0, 0.42, -1.12, 0.62, 0.05, 0.5, 0.28, 0, 0); onHead(bead, rgb(hat[2]), 0, 1.14, 0, 0.09); }
            if (hat && hat[0] === 'bonnet') { const a = rgb(hat[1]), b = rgb(hat[2]); round(16, 30, function (x, y, z) { return lerp(0.9, y - 0.2 - z * 0.14 < 0.2 ? 1.17 : 1.12, smooth(-0.04, 0.04, y - 0.2 - z * 0.14)); }, function (x, y, z) { return y - 0.2 - z * 0.14 < 0.2 ? b : a; }); onHead(ball, b, 0, 1.24, -0.05, 0.22); }
            if (hat && (hat[0] === 'straw' || hat[0] === 'pompoms')) {
                const straw = rgb(hat[1]), second = rgb(hat[2]);
                onHead(new T.CylinderGeometry(1.42, 1.5, 0.06, 30), straw, 0, 0.56, -0.05, 1, 1, 1, -0.14, 0, 0);
                onHead(new T.CylinderGeometry(0.62, 0.95, 0.62, 24), shade(straw, 0.94), 0, 0.86, -0.1, 1, 1, 1, -0.14, 0, 0);
                onHead(new T.CylinderGeometry(0.92, 0.985, 0.14, 24), second, 0, 0.68, -0.07, 1, 1, 1, -0.14, 0, 0);
                if (hat[0] === 'pompoms') for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + 0.4; onHead(bead, second, Math.sin(a) * 1.4, 0.52 + Math.cos(a) * 0.2, Math.cos(a) * 1.4 - 0.05, 0.15); }
            }
            if (hat && hat[0] === 'tiara') { const gold = rgb(hat[1]), red = rgb(hat[2]); for (let i = -5; i <= 5; i++) { const a = i * 0.21, big = i === 0; onHead(bead, i % 2 ? red : gold, Math.sin(a) * 1.06, 0.55 + 0.08 * Math.cos(a * 2) + (big ? 0.06 : 0), Math.cos(a) * 0.98, big ? 0.14 : 0.075); } }
            if (look.beard) cap(function (x, y, z) { return z > -0.1 ? -0.28 - y - (Math.abs(x) < 0.3 && y > -0.62 && z > 0 ? 0.5 : 0) + Math.abs(x) * 0.32 : -1; }, 0.06, rgb(look.beard));
            const built = model.build(), mesh = new T.SkinnedMesh(built.geometry, toon({ map: picture(clothPicture(o, look.color)) })), line2 = new T.SkinnedMesh(built.outline, edge(look.fine ? 0.0065 : 0.0085)), root = new T.Group();
            const skeleton = new T.Skeleton(bones.map(function (item) { return item.bone; }));
            root.add(bone.hips, mesh, line2);
            root.updateMatrixWorld(true);
            mesh.bind(skeleton, new T.Matrix4());
            line2.bind(skeleton, new T.Matrix4());
            mesh.frustumCulled = line2.frustumCulled = false;
            mesh.castShadow = true;

            // The face: a patch on the front of the head, its picture changes with the mood
            const map = picture(facePicture({ who: look.who, brow: look.beard && look.age > 50 ? '#e8e4dc' : look.hair[1], eye: look.eye || '#5a3216', gap: look.age === 6 || look.age === 7, freckles: look.freckles }));
            map.repeat.set(0.5, 0.5);
            const patch = new T.SphereGeometry(R * 1.006, 26, 22, Math.PI / 2 - 1.12, 2.24, 0.75, 1.78), at = patch.attributes.position, uv = patch.attributes.uv;
            for (let i = 0; i < at.count; i++) { const x = at.getX(i) / R, y = at.getY(i) / R, s = skull(x, y); at.setXYZ(i, x * s * R, y * s * R * TALL, at.getZ(i) * s); uv.setXY(i, 0.5 + x / 1.82, 0.5 + y / 1.82); }
            const face = new T.Mesh(patch, lit(new T.MeshToonMaterial({ map: map, transparent: true, gradientMap: tones, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.12, polygonOffset: true, polygonOffsetFactor: -2 })));
            face.position.y = up;
            bone.head.add(face);

            /* ---------- Movement ---------- */
            const q = new T.Quaternion(), m = new T.Matrix4(), va = new T.Vector3(), vb = new T.Vector3(), vc = new T.Vector3(), vd = new T.Vector3();
            // Bends one arm so that the wrist reaches a point given in the space of the chest. pole: side where the elbow goes
            function reach(side, x, y, z, pole, ease) {
                const arm = bone['arm' + side], fore = bone['fore' + side], long2 = upper + lower;
                va.set(x, y, z).sub(arm.position);
                const d = clamp(va.length(), 0.05, long2 * 0.995);
                va.normalize();
                vb.copy(pole).addScaledVector(va, -pole.dot(va)).normalize();
                const turn = Math.acos(clamp((upper * upper + d * d - lower * lower) / (2 * upper * d), -1, 1)), bend = Math.PI - Math.acos(clamp((upper * upper + lower * lower - d * d) / (2 * upper * lower), -1, 1));
                // Direction of the upper arm, then its own axes: -y along the arm, the elbow bends around x
                vc.copy(va).multiplyScalar(Math.cos(turn)).addScaledVector(vb, Math.sin(turn)).negate();
                vd.crossVectors(va, vb).normalize();
                m.makeBasis(vd, vc, new T.Vector3().crossVectors(vd, vc));
                q.setFromRotationMatrix(m);
                arm.quaternion.slerp(q, ease);
                q.setFromAxisAngle(va.set(1, 0, 0), -bend);
                fore.quaternion.slerp(q, ease);
            }
            const state = { phase: Math.random() * 6, blink: 1 + Math.random() * 3, face: '', time: Math.random() * 9 };
            const poleR = new T.Vector3(-0.8, -0.5, -0.5).normalize(), poleL = new T.Vector3(0.8, -0.5, -0.5).normalize(), backR = new T.Vector3(-0.35, -0.25, -1).normalize(), backL = new T.Vector3(0.35, -0.25, -1).normalize(), target = new T.Vector3();
            const mood = function (name) { if (state.face === name) return; state.face = name; map.offset.set(FACES[name][0], FACES[name][1]); };
            /* move: { speed (m/s), hop (0 to 1), hold (height of the right hand when it carries the jex), spin (0 to 1) and aim (world point the right hand goes to),
               cheer, clap, wave (0 to 1), turn and nod (head), sit, face } */
            function pose(dt, move) {
                state.time += dt;
                const speed = move.speed || 0, fast = clamp(speed / 3.2, 0, 1.25), ease = 1 - Math.exp(-dt * 14), slow = 1 - Math.exp(-dt * 9), s = state.phase, time = state.time, cheer = move.cheer || 0, spin = move.spin || 0, sit = move.sit || 0;
                state.phase += dt * speed * 3.6 / Math.sqrt(k) * (1.15 - 0.2 * fast);
                const swing = Math.sin(s), hop = move.hop || 0, breath = Math.sin(time * 1.9) * 0.012;
                bone.hips.position.y = hip + Math.abs(Math.cos(s)) * 0.045 * fast * k - 0.02 * fast + hop - sit * (hip - 0.1);
                bone.hips.rotation.y = swing * 0.12 * fast;
                bone.hips.rotation.z = Math.sin(time * 1.1) * 0.02 * (1 - fast) + spin * Math.sin(time * 9) * 0.05;
                bone.chest.rotation.x = 0.1 * fast + breath - cheer * 0.08 - spin * 0.06;
                bone.chest.rotation.y = -swing * 0.2 * fast + spin * 0.22;
                bone.chest.rotation.z = spin * 0.05;
                bone.head.rotation.y += ((move.turn || 0) - bone.chest.rotation.y - bone.hips.rotation.y - bone.head.rotation.y) * slow;
                bone.head.rotation.x += ((move.nod || 0) - 0.08 * fast - bone.head.rotation.x) * slow;
                bone.head.rotation.z = Math.sin(time * 1.3) * 0.03 + cheer * Math.sin(time * 11) * 0.09;
                [['R', 1], ['L', -1]].forEach(function (side) {
                    const w = swing * side[1], air = hop > 0.02 ? 1 : 0;
                    bone['leg' + side[0]].rotation.x = -w * 0.75 * fast - sit * 1.5 - air * (side[1] > 0 ? 0.35 : -0.1);
                    bone['leg' + side[0]].rotation.z = -side[1] * (0.03 + spin * 0.08 + sit * 0.35);
                    bone['shin' + side[0]].rotation.x = Math.max(0, Math.sin(s * 1 + (side[1] > 0 ? 0 : Math.PI) + 1.9)) * 1.15 * fast + sit * 1.7 + air * 0.7;
                    bone['foot' + side[0]].rotation.x = -0.25 * w * fast;
                });
                // Left arm: swings, or waves, claps, goes up with joy
                const height = top - waist;
                if (move.clap) { const gap = 0.045 + 0.09 * Math.abs(Math.sin(time * 8)); reach('L', gap, height - 0.1, 0.24 * k, poleL, ease); reach('R', -gap, height - 0.1, 0.24 * k, poleR, ease); }
                else {
                    if (cheer) reach('L', half * 1.35 + Math.sin(time * 10) * 0.05, height + (upper + lower) * 0.85, 0.05, poleL, ease);
                    else if (move.wave) reach('L', half * 1.6 + Math.sin(time * 9) * 0.07, height + 0.16 * k, 0.12, poleL, ease);
                    else if (sit) reach('L', half * 0.7, 0.0, 0.2 * k, poleL, ease);
                    else reach('L', half * 1.3 + 0.03 * fast, height - (upper + lower) * (0.93 - 0.12 * fast), swing * 0.2 * fast * k + 0.045 + 0.03 * fast, backL, ease);
                    if (spin && move.aim) { target.copy(move.aim); bone.chest.worldToLocal(target); reach('R', target.x, target.y, target.z, poleR, 1 - Math.exp(-dt * 22)); }
                    else if (cheer) reach('R', -half * 1.3 + Math.sin(time * 10 + 1) * 0.05, height + (upper + lower) * 0.85, 0.05, poleR, ease);
                    else if (move.hold) reach('R', -half * 1.45, height - (upper + lower) * 0.42 + Math.abs(swing) * 0.015 * fast, 0.2 * k + swing * -0.03 * fast, backR, ease);
                    else if (sit) reach('R', -half * 0.7, 0.0, 0.2 * k, poleR, ease);
                    else reach('R', -half * 1.3 - 0.03 * fast, height - (upper + lower) * (0.93 - 0.12 * fast), -swing * 0.2 * fast * k + 0.045 + 0.03 * fast, backR, ease);
                }
                bone.handL.rotation.z = move.wave || cheer ? Math.sin(time * 9 + 0.6) * 0.3 : 0;
                state.blink -= dt;
                if (state.blink < -0.12) state.blink = 1.6 + Math.random() * 3.4;
                mood(move.face && move.face !== 'smile' ? move.face : state.blink < 0 ? 'blink' : 'smile');
            }
            mood('smile');
            // Middle of the right fist, where the string is tied
            const fist = function (out) { return out.set(0, -palm * 0.78, palm * 0.3).applyMatrix4(bone.handR.matrixWorld); };
            function free() { built.geometry.dispose(); built.outline.dispose(); mesh.material.map.dispose(); mesh.material.dispose(); patch.dispose(); map.dispose(); face.material.dispose(); skeleton.dispose(); }
            return { root: root, bone: bone, height: H, top: top, k: k, pose: pose, fist: fist, free: free, mesh: mesh, look: look };
        }

        /* ---------- Animals: a soft body, four legs that move ---------- */
        function animal(parts) {
            const root = new T.Group(), body = new T.Group(), made = [], mesh = function (geometry, parent, x, y, z) {
                const one = new T.Mesh(geometry, parts.material), line = new T.Mesh(geometry, edge(parts.edge));
                one.castShadow = true;
                one.add(line);
                one.position.set(x, y, z);
                parent.add(one);
                made.push(geometry);
                return one;
            };
            root.add(body);
            const shape = function (result, color) {
                const geometry = new T.BufferGeometry(), colors = [];
                for (let i = 0; i < result.points.length; i += 3) { const c = color(result.points[i], result.points[i + 1], result.points[i + 2]); colors.push(c[0], c[1], c[2]); }
                geometry.setAttribute('position', new T.Float32BufferAttribute(result.points, 3));
                geometry.setAttribute('normal', new T.Float32BufferAttribute(result.normals, 3));
                geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
                geometry.setIndex(result.index);
                return geometry;
            };
            return { root: root, body: body, mesh: mesh, shape: shape, free: function () { made.forEach(function (item) { item.dispose(); }); } };
        }
        const painted = function (geometry, color) { const colors = [], many = geometry.attributes.position.count; for (let i = 0; i < many; i++) colors.push(color[0], color[1], color[2]); geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3)); return geometry; };
        const fur = toon({});
        const dark = new T.MeshBasicMaterial({ color: '#140a12' }), shine = new T.MeshBasicMaterial({ color: '#d8ff7a' });
        function eyes(parent, material, x, y, z, r) { [-1, 1].forEach(function (side) { const eye = new T.Mesh(bead, material); eye.scale.setScalar(r); eye.position.set(side * x, y, z); parent.add(eye); }); }

        function cat(color) {
            const a = animal({ material: fur, edge: 0.005 }), coat = rgb(color || '#e8913f'), stripe = shade(coat, 0.55), pale = rgb('#fff3e0');
            const body = join([capsule([0, 0.2, -0.14], [0, 0.2, 0.12], 0.072, 0.07), capsule([0, 0.21, 0.12], [0, 0.29, 0.19], 0.055, 0.05), egg([0, 0.335, 0.215], [0.095, 0.08, 0.08]), egg([0, 0.31, 0.285], [0.04, 0.028, 0.024])], 0.025);
            const ears = join([capsule([0.052, 0.39, 0.205], [0.072, 0.455, 0.2], 0.034, 0.008), capsule([-0.052, 0.39, 0.205], [-0.072, 0.455, 0.2], 0.034, 0.008)], 0.001);
            const torso = a.mesh(a.shape(surface(function (x, y, z) { return melt(body(x, y, z), ears(x, y, z), 0.015); }, [-0.14, 0.08, -0.26], [0.14, 0.5, 0.36], 0.0165), function (x, y, z) { return z > 0.27 && y < 0.328 || y < 0.165 && z > -0.1 || z > 0.17 && y < 0.25 ? pale : Math.sin(z * 75) > 0.55 && y > 0.2 ? stripe : coat; }), a.body, 0, 0, 0);
            eyes(torso, shine, 0.04, 0.352, 0.281, 0.017); eyes(torso, dark, 0.04, 0.352, 0.292, 0.009); eyes(torso, dark, 0, 0.32, 0.308, 0.008);
            const tail = [];
            let parent = a.body;
            for (let i = 0; i < 5; i++) { const part = a.mesh(painted(new T.CapsuleGeometry(0.02 - i * 0.0015, 0.06, 3, 8).translate(0, 0.035, 0), i % 2 ? stripe : coat), parent, 0, i ? 0.065 : 0.23, i ? 0 : -0.19); tail.push(part); parent = part; }
            const legs = [[0.045, 0.12], [-0.045, 0.12], [0.045, -0.13], [-0.045, -0.13]].map(function (at) { return a.mesh(painted(new T.CapsuleGeometry(0.022, 0.13, 3, 8).translate(0, -0.075, 0), coat), a.body, at[0], 0.18, at[1]); });
            let step = 0;
            return { root: a.root, free: a.free, pose: function (dt, speed, time) {
                step += dt * speed * 9;
                legs.forEach(function (leg, i) { leg.rotation.x = Math.sin(step + (i === 0 || i === 3 ? 0 : Math.PI)) * Math.min(0.7, speed * 0.45); });
                tail.forEach(function (part, i) { part.rotation.x = i ? 0.12 : -0.5; part.rotation.z = Math.sin(time * 2.2 - i * 0.7) * 0.22; });
                a.body.position.y = Math.abs(Math.sin(step)) * 0.012 * Math.min(1, speed);
            } };
        }

        function donkey() {
            const a = animal({ material: fur, edge: 0.009 }), coat = rgb('#9a8f8c'), deep = rgb('#4d4550'), pale = rgb('#e9e2d6');
            const body = join([capsule([0, 0.82, -0.42], [0, 0.84, 0.3], 0.235, 0.215), capsule([0, 0.9, 0.36], [0, 1.2, 0.62], 0.165, 0.125), capsule([0, 1.26, 0.63], [0, 1.08, 0.94], 0.125, 0.082)], 0.09);
            const ears = join([capsule([0.07, 1.36, 0.58], [0.13, 1.62, 0.55], 0.045, 0.03), capsule([-0.07, 1.36, 0.58], [-0.13, 1.62, 0.55], 0.045, 0.03)], 0.001);
            const torso = a.mesh(a.shape(surface(function (x, y, z) { return melt(body(x, y, z), ears(x, y, z), 0.05); }, [-0.32, 0.5, -0.76], [0.32, 1.75, 1.12], 0.058), function (x, y, z) { return z > 0.9 || y < 0.7 ? pale : Math.abs(x) < 0.05 && y > 1 && z < 0.6 || y > 1.52 ? deep : coat; }), a.body, 0, 0, 0);
            eyes(torso, dark, 0.108, 1.24, 0.71, 0.026);
            // Two woven baskets on a striped blanket, full of oranges and mint
            const basket = rgb('#d9a55a'), blanket = new T.CylinderGeometry(0.262, 0.262, 0.52, 18, 1, true, -Math.PI / 2 - 0.2, Math.PI + 0.4).rotateX(-Math.PI / 2);
            a.mesh(painted(blanket, rgb('#c23f3f')), a.body, 0, 0.83, -0.06);
            [-1, 1].forEach(function (side) {
                a.mesh(painted(new T.CylinderGeometry(0.2, 0.16, 0.36, 14), basket), a.body, side * 0.4, 0.78, -0.06);
                for (let i = 0; i < 7; i++) a.mesh(painted(new T.SphereGeometry(0.062, 9, 7), side > 0 ? rgb('#ff9a2a') : rgb(i % 2 ? '#3fae5a' : '#2c8a4a')), a.body, side * 0.4 + Math.cos(i * 1.05) * (i ? 0.11 : 0), 0.985 + (i ? 0 : 0.05), -0.06 + Math.sin(i * 1.05) * (i ? 0.11 : 0));
            });
            const tail = a.mesh(painted(new T.CapsuleGeometry(0.022, 0.34, 3, 8).translate(0, -0.2, 0), deep), a.body, 0, 0.93, -0.64);
            const legs = [[0.12, 0.27], [-0.12, 0.27], [0.12, -0.42], [-0.12, -0.42]].map(function (at) { const leg = a.mesh(painted(new T.CylinderGeometry(0.075, 0.048, 0.62, 10).translate(0, -0.31, 0), coat), a.body, at[0], 0.7, at[1]); a.mesh(painted(new T.CylinderGeometry(0.055, 0.066, 0.09, 10), deep), leg, 0, -0.65, 0); return leg; });
            let step = 0;
            return { root: a.root, free: a.free, pose: function (dt, speed, time) {
                step += dt * speed * 4.6;
                legs.forEach(function (leg, i) { leg.rotation.x = Math.sin(step + [0, Math.PI, Math.PI * 1.5, Math.PI * 0.5][i]) * Math.min(0.45, speed * 0.4); });
                tail.rotation.z = Math.sin(time * 2.4) * 0.35;
                tail.rotation.x = 0.15;
                a.body.position.y = Math.abs(Math.sin(step)) * 0.02 * Math.min(1, speed);
            } };
        }

        function hen(color) {
            const a = animal({ material: fur, edge: 0.005 }), coat = rgb(color), red = rgb('#e2302a'), beak = rgb('#ffb52e'), deep = shade(coat, 0.7);
            const body = join([egg([0, 0.17, 0], [0.085, 0.085, 0.12]), capsule([0, 0.2, -0.09], [0, 0.3, -0.16], 0.045, 0.02), capsule([0, 0.22, 0.08], [0, 0.32, 0.12], 0.045, 0.038)], 0.05);
            const torso = a.mesh(a.shape(surface(body, [-0.12, 0.06, -0.22], [0.12, 0.4, 0.2], 0.026), function (x, y, z) { return z < -0.08 || Math.abs(x) > 0.07 ? deep : coat; }), a.body, 0, 0, 0);
            eyes(torso, dark, 0.032, 0.33, 0.14, 0.009);
            [0.1, 0.12, 0.14].forEach(function (z, i) { a.mesh(painted(new T.SphereGeometry(0.017, 7, 6), red), a.body, 0, 0.365 + (i === 1 ? 0.008 : 0), z); });
            a.mesh(painted(new T.ConeGeometry(0.015, 0.045, 7).rotateX(Math.PI / 2), beak), a.body, 0, 0.315, 0.175);
            const legs = [-0.035, 0.035].map(function (x) { return a.mesh(painted(new T.CylinderGeometry(0.008, 0.008, 0.1, 5).translate(0, -0.05, 0), beak), a.body, x, 0.1, 0); });
            let step = Math.random() * 6;
            return { root: a.root, free: a.free, pose: function (dt, speed, time) {
                step += dt * speed * 14;
                legs.forEach(function (leg, i) { leg.rotation.x = Math.sin(step + i * Math.PI) * Math.min(0.9, speed * 0.6); });
                // Standing, a hen pecks at the ground
                a.body.rotation.x = speed > 0.1 ? 0.05 * Math.sin(step * 2) : Math.max(0, Math.sin(time * 1.7 + step)) * 0.75;
            } };
        }

        // A child nobody has seen before. next: random numbers
        function stranger(next, age, who) {
            const choose = function (list) { return list[Math.floor(next() * list.length)]; }, outfit = choose(OUTFITS[who]);
            return { age: age, who: who, skin: choose(SKINS), hair: [choose(CUTS[who]), choose(HAIRS)], outfit: outfit, color: choose(outfit.colors), hat: choose(outfit.hats), eye: choose(['#5a3216', '#3f2412', '#7a4a1e', '#4a5a2a']), freckles: next() < 0.2 };
        }
        return { person: person, cat: cat, donkey: donkey, hen: hen, stranger: stranger, outfits: OUTFITS, toon: toon, edge: edge, hand: hand, tones: tones };
    };
}());
