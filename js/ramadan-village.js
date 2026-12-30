/* Level 2 of the Ramadan sparks game, in 3D: the player walks in the village, turns the jex, gathers the children of the street, and all of them turn together at the end.
   RamadanVillage(canvas, { calm, touch, lang, colors, words, names, sound, on, shape }) gives { play, dress, start, portrait, down, move, up, key, pause, resize, stop, photo, state, step, look }.
   Needs js/three.min.js, js/ramadan-village-people.js, js/ramadan-village-places.js and js/ramadan-game-art.js (shapes of the fireworks). Metres and seconds. */
(function () {
    'use strict';

    const TAU = Math.PI * 2, FAST = 17, BOX = 0.3, SIZE = 60, WEST = -30, NORTH = -36;
    const clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; }, lerp = function (a, b, t) { return a + (b - a) * t; };
    const smooth = function (from, to, value) { const t = clamp((value - from) / (to - from), 0, 1); return t * t * (3 - 2 * t); };
    const wrap = function (a) { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; };
    const rnd = function (a, b) { return a + (b - a) * Math.random(); }, pick = function (list) { return list[Math.floor(Math.random() * list.length)]; };
    const near = function (a, b) { return Math.hypot(a.x - b.x, a.z - b.z); };
    const dice = function (seed) { let a = seed % 2147483646 + 1; return function () { a = a * 16807 % 2147483647; return (a - 1) / 2147483646; }; };
    const shuffle = function (list, next) { const result = list.slice(); for (let i = result.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)), kept = result[i]; result[i] = result[j]; result[j] = kept; } return result; };
    // What a child asks for before joining: a big wheel, to be caught, or a jex thrown in the sky
    const WISHES = ['wheel', 'chase', 'fly'];
    const LEVELS = { street: { friends: 5, lanterns: 9 }, souk: { friends: 6, lanterns: 10 }, mosque: { friends: 7, lanterns: 11 } };
    const CLOTHES = {
        elder: { outfit: { cut: 'djellaba', trim: '#fff6e0', print: 'lines', shoes: ['babouche', '#f3c24a'] }, color: '#c9b48a', hat: ['taguia', '#fbf3df', '#2c8a63'] },
        seller: { outfit: { cut: 'gandoura', trim: '#ffd35a', legs: '#f4ead2', shoes: ['babouche', '#c8752f'] }, color: '#3f86c8', hat: ['taguia', '#ffffff', '#b8452f'] },
        lady: { outfit: { cut: 'djellaba', trim: '#fff0c8', print: 'hem', shoes: ['babouche', '#fff0c8'] }, color: '#a8508f', hat: ['scarf', '#f0a8c0'] },
        nafar: { outfit: { cut: 'djellaba', trim: '#c9a24a', print: '', shoes: ['babouche', '#f3c24a'] }, color: '#f8f2e2', hat: ['tarbouche', '#c22f2c'] }
    };

    window.RamadanVillage = function (canvas, options) {
        const T = window.THREE, art = window.RamadanGameArt, FIRE = options.colors, words = options.words || {}, sound = options.sound || {};
        const hear = function (name, a, b, c) { if (sound[name]) sound[name](a, b, c); }, tell = function (name, value) { if (options.on) options.on(name, value); };
        const V = function (x, y, z) { return new T.Vector3(x || 0, y || 0, z || 0); }, UP = V(0, 1, 0);

        const renderer = new T.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' }), scene = new T.Scene(), camera = new T.PerspectiveCamera(52, 1, 0.12, 260);
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = T.PCFShadowMap;
        scene.fog = new T.Fog('#2b2f78', 16, 88);
        // Quality goes down by itself when the pictures come too slowly
        let dots = Math.min(window.devicePixelRatio || 1, options.touch ? 1.6 : 2), quality = options.touch ? 1 : 2, slowness = 0, W = 1, H = 1;

        /* ---------- Light: the moon, the fire of the player, and a map seen from above for all the small lamps ---------- */
        scene.add(new T.HemisphereLight('#98a4f4', '#9a7480', 1.9));
        const moon = new T.DirectionalLight('#b4c0ff', 1.7), fire = new T.PointLight('#ffa64a', 0, 15, 1.5);
        moon.castShadow = true;
        moon.shadow.mapSize.set(options.touch ? 1024 : 2048, options.touch ? 1024 : 2048);
        [['left', -15], ['right', 15], ['top', 15], ['bottom', -15], ['near', 1], ['far', 60]].forEach(function (item) { moon.shadow.camera[item[0]] = item[1]; });
        moon.shadow.bias = -0.0012;
        moon.shadow.normalBias = 0.03;
        scene.add(moon, moon.target, fire);

        const CELLS = 160, lightMap = document.createElement('canvas'), fixed = document.createElement('canvas'), blob = document.createElement('canvas');
        lightMap.width = lightMap.height = fixed.width = fixed.height = CELLS;
        blob.width = blob.height = 64;
        const mapCtx = lightMap.getContext('2d'), fixedCtx = fixed.getContext('2d');
        const blobs = {};
        function blobOf(color) {
            if (blobs[color]) return blobs[color];
            const sheet = document.createElement('canvas'), c = sheet.getContext('2d');
            sheet.width = sheet.height = 64;
            const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
            [[0, 'ff'], [0.25, 'b0'], [0.5, '50'], [0.75, '18'], [1, '00']].forEach(function (stop) { g.addColorStop(stop[0], color + stop[1]); });
            c.fillStyle = g;
            c.fillRect(0, 0, 64, 64);
            return blobs[color] = sheet;
        }
        function shine(c, x, z, r, color, power) { const k = CELLS / SIZE; c.globalAlpha = clamp(power, 0, 1); c.drawImage(blobOf(color), (x - r - WEST) * k, (z - r - NORTH) * k, r * 2 * k, r * 2 * k); }
        const lightTexture = new T.CanvasTexture(lightMap);
        lightTexture.flipY = false;
        lightTexture.generateMipmaps = false;
        lightTexture.minFilter = T.LinearFilter;
        lightTexture.colorSpace = T.NoColorSpace;
        const lightUniform = { value: lightTexture };
        // Every surface looks up the light of the lamps around it; the side that faces a lamp gets more
        function lit(material) {
            material.onBeforeCompile = function (shader) {
                shader.uniforms.uLamps = lightUniform;
                shader.vertexShader = 'varying vec3 vPlace;\nvarying vec3 vFace;\n' + shader.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvPlace = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvFace = mat3(modelMatrix) * objectNormal;');
                shader.fragmentShader = 'uniform sampler2D uLamps;\nvarying vec3 vPlace;\nvarying vec3 vFace;\n' + shader.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nvec2 lampAt = (vPlace.xz + normalize(vFace).xz * 0.8 - vec2(' + WEST + '.0, ' + NORTH + '.0)) / ' + SIZE + '.0;\nvec3 lamps = texture2D(uLamps, lampAt).rgb;\nfloat lampHigh = max(0.0, abs(vPlace.y - 1.7) - 0.9) * 0.42;\nreflectedLight.indirectDiffuse += lamps * (0.35 + lamps) * 1.45 * exp(-lampHigh * lampHigh) * (0.8 + 0.35 * abs(vFace.y)) * diffuseColor.rgb;\nvec3 sum = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;\nfloat peak = max(sum.r, max(sum.g, sum.b));\nfloat soft = peak > 0.55 ? (0.55 + 0.45 * (1.0 - exp((0.55 - peak) / 0.7))) / peak : 1.0;\nreflectedLight.directDiffuse *= soft;\nreflectedLight.indirectDiffuse *= soft;');
            };
            material.customProgramCacheKey = function () { return 'lamps'; };
            return material;
        }
        const people = window.RamadanVillagePeople(T, lit), places = window.RamadanVillagePlaces(T, lit);

        /* ---------- Sparks: thin bright lines that fall and bounce ---------- */
        const MOST = options.calm ? 700 : options.touch ? 1700 : 3400;
        const sparks = (function () {
            const p = new Float32Array(MOST * 4), v = new Float32Array(MOST * 4), tint = new Float32Array(MOST * 3), life = new Float32Array(MOST), whole = new Float32Array(MOST), drag = new Float32Array(MOST), fall = new Float32Array(MOST), size = new Float32Array(MOST);
            const geometry = new T.InstancedBufferGeometry();
            geometry.setAttribute('position', new T.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3));
            geometry.setIndex([0, 1, 2, 0, 2, 3]);
            const list = [['aAt', p, 4], ['aGo', v, 4], ['aTint', tint, 3]].map(function (item) { const attribute = new T.InstancedBufferAttribute(item[1], item[2]); attribute.setUsage(T.DynamicDrawUsage); geometry.setAttribute(item[0], attribute); return attribute; });
            const material = new T.ShaderMaterial({
                transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { uView: { value: new T.Vector2(1, 1) } },
                vertexShader: 'attribute vec4 aAt;attribute vec4 aGo;attribute vec3 aTint;uniform vec2 uView;varying vec3 vTint;varying vec2 vAt;varying float vLife;varying float vRound;\nvoid main(){vec4 a=projectionMatrix*viewMatrix*vec4(aAt.xyz,1.);vec4 b=projectionMatrix*viewMatrix*vec4(aAt.xyz-aGo.xyz*.034,1.);vTint=aTint;vLife=aAt.w;vAt=position.xy;if(aAt.w<=0.||a.w<.15||b.w<.15){gl_Position=vec4(2.,2.,2.,1.);return;}if(aGo.w>.03){vRound=1.;vAt=vec2(position.x,position.y*2.-1.);float g=max(uView.y*.004,aGo.w*2.5*uView.y*projectionMatrix[1][1]*.5/a.w);a.xy+=vAt*g/uView*2.*a.w;gl_Position=a;return;}vRound=0.;vec2 d=(a.xy/a.w-b.xy/b.w)*uView*.5;float l=length(d);vec2 n=l>.01?d/l:vec2(1.,0.);float w=max(uView.y*.0011,aGo.w*uView.y*projectionMatrix[1][1]*.5/a.w);vec4 q=position.y<.5?b:a;q.xy+=(vec2(-n.y,n.x)*position.x*w+n*(position.y-.5)*2.*w)/uView*2.*q.w;gl_Position=q;}',
                fragmentShader: 'varying vec3 vTint;varying vec2 vAt;varying float vLife;varying float vRound;\nvoid main(){if(vRound>.5){float d=max(0.,1.-length(vAt));float shine=d*d*.55+smoothstep(.62,.86,d)*1.3;gl_FragColor=vec4(mix(vTint,vec3(1.),smoothstep(.6,.95,d)*.75)*shine*smoothstep(0.,.35,vLife)*1.25,1.);return;}float side=1.-abs(vAt.x);float hot=smoothstep(.45,1.,vLife);vec3 c=mix(vTint,vec3(1.,.96,.86),hot*.75+side*.2);gl_FragColor=vec4(c*(.45+.9*vLife),side*side*(.15+.85*vAt.y)*smoothstep(0.,.25,vLife)*1.5);}'
            });
            const mesh = new T.Mesh(geometry, material);
            mesh.frustumCulled = false;
            mesh.renderOrder = 6;
            scene.add(mesh);
            let next = 0;
            // Drag and fall make the difference between a spark of iron and a star of a firework
            function add(x, y, z, vx, vy, vz, time, big, color, slow, heavy) {
                const i = next;
                next = (next + 1) % MOST;
                p[i * 4] = x; p[i * 4 + 1] = y; p[i * 4 + 2] = z; p[i * 4 + 3] = 1;
                v[i * 4] = vx; v[i * 4 + 1] = vy; v[i * 4 + 2] = vz; v[i * 4 + 3] = big;
                size[i] = big; life[i] = whole[i] = time; drag[i] = slow === undefined ? 0.5 : slow; fall[i] = heavy === undefined ? 7.5 : heavy;
                tint[i * 3] = color[0]; tint[i * 3 + 1] = color[1]; tint[i * 3 + 2] = color[2];
            }
            function tick(dt) {
                let last = 0;
                for (let i = 0; i < MOST; i++) {
                    if (life[i] <= 0) continue;
                    life[i] -= dt;
                    last = i + 1;
                    const n = i * 4;
                    if (life[i] <= 0) { p[n + 3] = 0; continue; }
                    const k = Math.exp(-drag[i] * dt);
                    v[n] *= k; v[n + 1] = v[n + 1] * k - fall[i] * dt; v[n + 2] *= k;
                    p[n] += v[n] * dt; p[n + 1] += v[n + 1] * dt; p[n + 2] += v[n + 2] * dt;
                    if (p[n + 1] < 0.025 && v[n + 1] < 0) { p[n + 1] = 0.025; v[n + 1] *= -0.38; v[n] *= 0.62; v[n + 2] *= 0.62; }
                    p[n + 3] = life[i] / whole[i];
                }
                geometry.instanceCount = last;
                mesh.visible = last > 0;
                list.forEach(function (attribute) { attribute.needsUpdate = true; });
            }
            const clear = function () { life.fill(0); for (let i = 0; i < MOST; i++) p[i * 4 + 3] = 0; };
            return { add: add, tick: tick, clear: clear, view: material.uniforms.uView };
        }());

        /* ---------- Halos around lamps and lanterns ---------- */
        const HALOS = 420, haloAt = new Float32Array(HALOS * 4), haloTint = new Float32Array(HALOS * 3), haloShape = new T.InstancedBufferGeometry();
        haloShape.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
        haloShape.setIndex([0, 1, 2, 0, 2, 3]);
        const haloA = new T.InstancedBufferAttribute(haloAt, 4), haloB = new T.InstancedBufferAttribute(haloTint, 3);
        haloShape.setAttribute('aAt', haloA);
        haloShape.setAttribute('aTint', haloB);
        const halos = new T.Mesh(haloShape, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uTime: { value: 0 } }, vertexShader: 'attribute vec4 aAt;attribute vec3 aTint;uniform float uTime;varying vec2 vAt;varying vec3 vTint;void main(){vAt=position.xy;vTint=aTint*(.88+.12*sin(uTime*7.+aAt.x*5.+aAt.z*3.));vec4 p=viewMatrix*vec4(aAt.xyz,1.);p.xy+=position.xy*aAt.w;p.z+=.12;gl_Position=projectionMatrix*p;}', fragmentShader: 'varying vec2 vAt;varying vec3 vTint;void main(){float d=max(0.,1.-length(vAt));gl_FragColor=vec4(vTint*(d*d*.75+pow(d,7.)*1.4),1.);}' }));
        halos.frustumCulled = false;
        halos.renderOrder = 4;
        scene.add(halos);
        const colorOf = function (hex, k) { const c = new T.Color(hex); return [c.r * (k || 1), c.g * (k || 1), c.b * (k || 1)]; };
        function setHalo(i, x, y, z, r, color) { haloAt.set([x, y, z, r], i * 4); haloTint.set(color, i * 3); haloA.needsUpdate = haloB.needsUpdate = true; }

        /* ---------- The jex: wool on a string tied to the fist, a small flame, and the wheel of fire ---------- */
        const flat = new T.PlaneGeometry(2, 2), wool = (function () {
            const g = new T.SphereGeometry(1, 20, 15), p = g.attributes.position, colors = [], hot = colorOf('#fff0b8'), warm = colorOf('#ff8a2a'), red = colorOf('#d8401a');
            for (let i = 0; i < p.count; i++) { const n = Math.sin(p.getX(i) * 8 + p.getZ(i) * 5) * Math.sin(p.getY(i) * 9 + p.getX(i) * 3), k = 1 + n * 0.13, c = n > 0.25 ? hot : n > -0.3 ? warm : red; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); colors.push(c[0], c[1], c[2]); }
            g.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
            g.computeVertexNormals();
            return g;
        }()), cord = new T.CylinderGeometry(1, 1, 1, 5, 1, true).translate(0, 0.5, 0), hotWool = new T.MeshBasicMaterial({ vertexColors: true }), coldWool = lit(new T.MeshLambertMaterial({ color: '#9aa0ae' })), cordPaint = new T.MeshBasicMaterial({ color: '#f3dcae' });
        const GLSL = 'uniform float uTime,uAngle,uWay,uFast,uSeed;uniform vec3 uHot,uWarm,uDeep;varying vec2 vAt;float hash(float n){return fract(sin(n*91.3458+uSeed)*47453.5453);}\n', PLAIN = 'varying vec2 vAt;void main(){vAt=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
        // Sparks leave the circle in a straight line, as on the photos of real steel wool
        const WHEEL = GLSL + 'void main(){float r=length(vAt)*2.3;float a=atan(vAt.y,vAt.x);float behind=mod((uAngle-a)*uWay,6.28318);float tail=exp(-behind/mix(.5,3.4,uFast));float ring=exp(-pow((r-1.)/(.022+.03*behind/6.28),2.));vec3 c=(uHot*ring*1.5+uWarm*exp(-abs(r-1.)*9.)*.55)*tail;float inside=smoothstep(1.02,.8,r);c+=uWarm*inside*exp(-abs(r-1.)*3.)*.12*tail;if(r>1.){float from=a-uWay*acos(1./r);float s=sqrt(r*r-1.);float gone=mod((uAngle-from)*uWay,6.28318);float fresh=exp(-gone/mix(.6,3.6,uFast));for(int i=0;i<3;i++){float f=float(i);float n=from*(17.+f*9.)+f*3.7;float cell=floor(n);float beat=floor(uTime*(13.+f*3.));float h=hash(cell+beat*7.+f*31.);float edge=abs(fract(n)-.5)*2.;float far=.35+h*1.5*uFast;float line=smoothstep(.34+f*.1,0.,edge)*smoothstep(far,far*.35,s)*step(.38,h);c+=mix(uHot,mix(uWarm,uDeep,smoothstep(.2,1.4,s)),smoothstep(0.,.7,s))*line*fresh*(.95-.2*f);}}c*=smoothstep(2.3,1.7,r)*smoothstep(0.,.25,uFast)*(.7+.5*uFast);gl_FragColor=vec4(c,1.);}';
        // A small flame, no longer than the wool itself
        const FLAME = GLSL + 'void main(){vec2 p=vAt;float up=p.y*.5+.5;float sway=sin(uTime*17.+p.y*4.+uSeed)*.12*up+sin(uTime*29.+p.y*7.)*.05*up;float w=.52*pow(max(0.,1.-up),.6)*smoothstep(0.,.3,up)+.02;float d=abs(p.x+sway)/w;float body=smoothstep(1.,.3,d)*step(up,.98);vec3 c=mix(uDeep,uWarm,smoothstep(1.,.45,d+up*.35));c=mix(c,uHot,smoothstep(.75,.1,d+up*.8));gl_FragColor=vec4(c,body*(.86+.14*sin(uTime*23.+uSeed)));\n#include <colorspace_fragment>\n}';
        const glowing = function (code) { return new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: code === FLAME ? T.NormalBlending : T.AdditiveBlending, uniforms: { uTime: { value: 0 }, uAngle: { value: 0 }, uWay: { value: 1 }, uFast: { value: 0 }, uSeed: { value: Math.random() * 50 }, uHot: { value: new T.Color() }, uWarm: { value: new T.Color() }, uDeep: { value: new T.Color() } }, vertexShader: PLAIN, fragmentShader: code }); };
        function newJex() {
            const g = new T.Group(), ball = new T.Mesh(wool, coldWool), string = new T.Mesh(cord, cordPaint), flame = new T.Mesh(flat, glowing(FLAME)), wheel = new T.Mesh(flat, glowing(WHEEL));
            wheel.renderOrder = 5;
            flame.renderOrder = 7;
            g.add(ball, string, flame, wheel);
            [ball, string, flame, wheel].forEach(function (mesh) { mesh.frustumCulled = false; });
            scene.add(g);
            return { group: g, ball: ball, string: string, flame: flame, wheel: wheel, a: -Math.PI / 2, w: 0, way: 1, fast: 0, spin: 0, r: 0.3, burning: false, away: 0, at: V(), hand: V(), aim: V(), left: 0, free: function () { scene.remove(g); flame.material.dispose(); wheel.material.dispose(); } };
        }
        function paintJex(jex, colors) { [jex.flame, jex.wheel].forEach(function (mesh) { const u = mesh.material.uniforms; u.uHot.value.set(colors[0]); u.uWarm.value.set(colors[2]); u.uDeep.value.set(colors[3]); }); jex.colors = colors; jex.tint = colorOf(colors[1], 1.1); jex.second = colorOf(colors[2]); }

        /* ---------- Small things drawn on canvases: bubbles, arrow, circle of the meeting ---------- */
        function bubble(friend) {
            const sheet = document.createElement('canvas'), c = sheet.getContext('2d');
            sheet.width = 256; sheet.height = 256;
            c.lineCap = c.lineJoin = 'round';
            c.fillStyle = '#ffffff';
            c.beginPath(); c.arc(128, 92, 76, 0, TAU); c.fill();
            c.beginPath(); c.moveTo(106, 156); c.lineTo(150, 156); c.lineTo(128, 190); c.fill();
            c.translate(128, 92);
            if (friend.wish === 'wheel') {
                c.strokeStyle = '#ff8a1f'; c.lineWidth = 11; c.beginPath(); c.arc(0, 0, 33, -0.6, TAU - 1.3); c.stroke();
                c.strokeStyle = '#ffc24d'; c.lineWidth = 6; for (let i = 0; i < 9; i++) { const a = i * TAU / 9, x = Math.cos(a) * 40, y = Math.sin(a) * 40; c.beginPath(); c.moveTo(x, y); c.lineTo(x - Math.sin(a) * 19 + Math.cos(a) * 6, y + Math.cos(a) * 19 + Math.sin(a) * 6); c.stroke(); }
                c.fillStyle = '#e5391a'; c.beginPath(); c.arc(27, -19, 11, 0, TAU); c.fill();
            } else if (friend.wish === 'chase') {
                c.strokeStyle = '#2f56c4'; c.fillStyle = '#2f56c4'; c.lineWidth = 12;
                c.beginPath(); c.arc(16, -38, 13, 0, TAU); c.fill();
                c.beginPath(); c.moveTo(10, -18); c.lineTo(-4, 12); c.lineTo(16, 24); c.lineTo(8, 48); c.moveTo(-4, 12); c.lineTo(-18, 30); c.lineTo(-38, 30); c.moveTo(10, -14); c.lineTo(28, 0); c.lineTo(42, -10); c.moveTo(8, -14); c.lineTo(-14, -14); c.lineTo(-22, 2); c.stroke();
                c.strokeStyle = '#ffb52e'; c.lineWidth = 7; [-26, -8].forEach(function (y) { c.beginPath(); c.moveTo(-50, y); c.lineTo(-32, y); c.stroke(); });
            } else {
                c.strokeStyle = '#ffb52e'; c.lineWidth = 8; for (let i = 0; i < 8; i++) { const a = i * TAU / 8; c.beginPath(); c.moveTo(Math.cos(a) * 13, -18 + Math.sin(a) * 13); c.lineTo(Math.cos(a) * 32, -18 + Math.sin(a) * 32); c.stroke(); }
                c.fillStyle = '#e5391a'; c.beginPath(); c.arc(0, -18, 8, 0, TAU); c.fill();
                c.strokeStyle = '#e5391a'; c.lineWidth = 9; c.beginPath(); c.moveTo(0, 56); c.lineTo(0, 26); c.moveTo(-14, 38); c.lineTo(0, 24); c.lineTo(14, 38); c.stroke();
            }
            c.setTransform(1, 0, 0, 1, 0, 0);
            c.font = '700 34px Cairo, sans-serif';
            c.textAlign = 'center';
            c.direction = options.lang === 'ar' ? 'rtl' : 'ltr';
            const label = friend.label, wide = Math.min(250, c.measureText(label).width + 30);
            c.fillStyle = 'rgba(13,18,54,.9)'; c.beginPath(); c.roundRect(128 - wide / 2, 202, wide, 50, 25); c.fill();
            c.fillStyle = '#ffdf9a'; c.fillText(label, 128, 239, 240);
            const map = new T.CanvasTexture(sheet);
            map.colorSpace = T.SRGBColorSpace;
            const material = new T.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { map: { value: map }, uDone: { value: 0 }, uShow: { value: 1 } }, vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform sampler2D map;uniform float uDone,uShow;varying vec2 vUv;void main(){vec4 c=texture2D(map,vUv);vec2 p=(vUv-vec2(.5,.641))*2.;float r=length(p);float a=mod(atan(p.x,p.y)+6.28318,6.28318)/6.28318;float arc=smoothstep(.5,.53,r)*smoothstep(.68,.65,r);c=mix(c,vec4(.09,.12,.34,.75),arc*step(.001,uDone)*(1.-c.a));if(a<uDone)c=mix(c,vec4(1.,.6,.05,1.),arc);gl_FragColor=vec4(c.rgb,c.a*uShow);\n#include <colorspace_fragment>\n}' });
            const mesh = new T.Mesh(new T.PlaneGeometry(1, 1), material);
            mesh.renderOrder = 20;
            return { mesh: mesh, u: material.uniforms, free: function () { map.dispose(); material.dispose(); mesh.geometry.dispose(); } };
        }
        const arrow = new T.Mesh((function () { const s = new T.Shape(); s.moveTo(0, 0.34); s.lineTo(0.27, 0); s.lineTo(0.1, 0.04); s.lineTo(0.1, -0.24); s.lineTo(-0.1, -0.24); s.lineTo(-0.1, 0.04); s.lineTo(-0.27, 0); s.closePath(); return new T.ShapeGeometry(s).rotateX(-Math.PI / 2).rotateY(Math.PI); }()), new T.MeshBasicMaterial({ color: '#ffcf4a', transparent: true, depthWrite: false, fog: false }));
        arrow.renderOrder = 3;
        const circle = new T.Mesh(new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uTime: { value: 0 }, uDone: { value: 0 }, uTint: { value: new T.Color('#ffb52e') } }, vertexShader: 'varying vec2 vAt;void main(){vAt=vec2(position.x,-position.z);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float uTime,uDone;uniform vec3 uTint;varying vec2 vAt;void main(){float r=length(vAt);float a=atan(vAt.x,vAt.y);float ring=smoothstep(.05,.0,abs(r-.9))+smoothstep(.02,.0,abs(r-.8))*.6;float s=cos(a*8.+uTime*.6)*.06;float star=smoothstep(.025,.0,abs(r-.62-s))*.8+smoothstep(.02,.0,abs(r-.3-s*.7))*.6;float full=step(mod(a+6.28318,6.28318)/6.28318,uDone)*smoothstep(.1,.02,abs(r-.9));vec3 c=uTint*(ring+star)*(.55+.25*sin(uTime*4.))+vec3(1.,.75,.35)*full*.8+uTint*smoothstep(1.,.2,r)*.16;gl_FragColor=vec4(c,1.);}' }));
        const column = new T.Mesh(new T.CylinderGeometry(1, 1, 1, 32, 1, true).translate(0, 0.5, 0), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { uTint: { value: new T.Color('#ffb52e') } }, vertexShader: 'varying float vUp;varying float vSide;void main(){vUp=position.y;vec4 p=modelViewMatrix*vec4(position,1.);vSide=abs(dot(normalize(normalMatrix*normal),normalize(p.xyz)));gl_Position=projectionMatrix*p;}', fragmentShader: 'uniform vec3 uTint;varying float vUp;varying float vSide;void main(){gl_FragColor=vec4(uTint*pow(1.-vUp,2.2)*vSide*vSide*.28,1.);}' }));
        const wet = new T.Mesh(new T.CircleGeometry(1, 36).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#3f9dff', transparent: true, opacity: 0.4, depthWrite: false }));
        [arrow, circle, column, wet].forEach(function (mesh) { mesh.visible = false; scene.add(mesh); });

        /* ---------- Lanterns of the game: dark at first ---------- */
        const lanternFrame = (function () {
            const parts = [new T.ConeGeometry(0.15, 0.16, 8).translate(0, 0.24, 0), new T.CylinderGeometry(0.175, 0.175, 0.035, 8).translate(0, 0.15, 0), new T.CylinderGeometry(0.13, 0.1, 0.04, 8).translate(0, -0.15, 0), new T.TorusGeometry(0.045, 0.012, 5, 10).translate(0, 0.35, 0), new T.ConeGeometry(0.05, 0.1, 8).rotateX(Math.PI).translate(0, -0.21, 0)];
            for (let i = 0; i < 8; i++) { const a = (i + 0.5) * TAU / 8; parts.push(new T.CylinderGeometry(0.011, 0.011, 0.3, 4).translate(Math.sin(a) * 0.15, 0, Math.cos(a) * 0.15)); }
            return T.mergeGeometries(parts);
        }()), lanternGlass = new T.CylinderGeometry(0.155, 0.12, 0.29, 8), brass = lit(new T.MeshLambertMaterial({ color: '#e0a02d' })), glassPaint = new T.MeshBasicMaterial({ color: '#ffffff' });
        const GLASS = ['#ffd27a', '#ffb45e', '#ff9d8a', '#a9e88a', '#8fd8ff', '#ffc2e0'];

        /* ---------- One evening ---------- */
        let night = null, level = null, me = null, frame = 0, last = 0, paused = true, stopped = false, time = 0, drawn = null;
        const input = { stick: null, circle: null, keys: {}, turn: 0, rate: 0, since: 9, goal: null };
        const cam = { yaw: Math.PI, back: 4.6, high: 2.3, at: V(), look: V(), x: V(1, 0, 0), y: V(0, 1, 0), away: V(0, 0, -1), shake: 0, room: 1, sky: 0 };

        function newKid(look, x, z, yaw) {
            const person = people.person(look), jex = newJex();
            person.root.position.set(x, look.y || 0, z);
            person.root.rotation.y = yaw || 0;
            scene.add(person.root);
            const small = look.age ? clamp((look.age - 5) / 8, 0, 1) : 0.5;
            // The wheel of a child of 13 is almost twice as wide as the wheel of a child of 5
            return { person: person, jex: jex, x: x, z: z, y: 0, yaw: yaw || 0, speed: 0, vx: 0, vz: 0, hop: 0, jump: 0, cheer: 0, look: look, k: person.k, big: lerp(0.62, 1.0, small), hang: lerp(0.3, 0.42, small), arm: person.top + lerp(0.2, 0.3, small), move: {}, face: '', seed: Math.random() * 9 };
        }
        function dropKid(kid) { scene.remove(kid.person.root); kid.person.free(); kid.jex.free(); }

        function clearNight() {
            if (!night) return;
            scene.remove(night.place.root, night.place.sky.group);
            night.place.free();
            night.friends.forEach(function (friend) { dropKid(friend); scene.remove(friend.bubble.mesh); friend.bubble.free(); });
            night.crowd.forEach(function (one) { scene.remove(one.person.root); one.person.free(); });
            night.animals.forEach(function (one) { scene.remove(one.body.root); one.body.free(); });
            [night.frames, night.glasses].forEach(function (mesh) { scene.remove(mesh); mesh.dispose(); });
            night.loose.forEach(function (mesh) { scene.remove(mesh); mesh.geometry.dispose(); mesh.material.dispose(); });
            night.flights.forEach(function (flight) { flight.jex.free(); });
            sparks.clear();
            night = null;
        }

        // level: { place, seed, color (name of the fire), who, age }
        function play(values) {
            clearNight();
            level = values;
            const next = dice(level.seed * 31 + 7), place = places(level.place, next), rules = LEVELS[level.place];
            night = { place: place, state: 'wait', time: 0, friends: [], crowd: [], animals: [], loose: [], flights: [], drops: [], lanterns: [], halos: 0, lit: 0, joined: 0, cat: false, found: [], full: 0, trail: [], rainbow: 0, wet: null, dousing: 9, off: 0, told: {}, walked: 0, spun: false, thrown: 0, shown: 0, rockets: 0, bounce: null };
            scene.add(place.root, place.sky.group);
            paintSet();

            // Lanterns: far enough from each other
            const chosen = [];
            shuffle(place.hooks, next).forEach(function (hook) { if (chosen.length < rules.lanterns && chosen.every(function (other) { return near(other, hook) > 2.6; })) chosen.push(hook); });
            night.frames = new T.InstancedMesh(lanternFrame, brass, chosen.length);
            night.glasses = new T.InstancedMesh(lanternGlass, glassPaint, chosen.length);
            night.frames.castShadow = true;
            chosen.forEach(function (hook, i) {
                night.lanterns.push({ x: hook.x, y: hook.y - 0.45, z: hook.z, on: false, glow: 0, color: GLASS[Math.floor(next() * GLASS.length)], halo: night.halos + i, swing: next() * 6 });
                night.glasses.setColorAt(i, new T.Color('#4a55a8'));
                // The iron arm and the chain
                const arm = Math.hypot(hook.bx, hook.bz), iron = new T.MeshBasicMaterial({ color: '#1a1433' }), bar = function (x, y, z, w, h, d) { const mesh = new T.Mesh(new T.BoxGeometry(w, h, d), iron); mesh.position.set(x, y, z); scene.add(mesh); night.loose.push(mesh); };
                bar(hook.x, hook.y - 0.02, hook.z, 0.016, 0.2, 0.016);
                if (arm > 0.05) bar(hook.x + hook.bx / 2, hook.y + 0.08, hook.z + hook.bz / 2, Math.max(0.03, Math.abs(hook.bx)), 0.03, Math.max(0.03, Math.abs(hook.bz)));
            });
            scene.add(night.frames, night.glasses);
            place.halos.slice(0, HALOS - chosen.length - 6).forEach(function (h, i) { setHalo(i, h.x, h.y, h.z, h.r, colorOf(h.color, h.power)); night.halos = i + 1; });
            night.lanterns.forEach(function (lantern, i) { lantern.halo = night.halos + i; });
            haloShape.instanceCount = night.halos + night.lanterns.length;

            // Children between 5 and 13, never twice the same age
            const ages = shuffle([5, 6, 7, 8, 9, 10, 11, 12, 13], next), boys = shuffle(options.names.boys, next), girls = shuffle(options.names.girls, next), used = [];
            let spots = shuffle(place.spots, next);
            for (let i = 0; i < rules.friends; i++) {
                const who = (i + (level.seed % 2)) % 2 ? 'boy' : 'girl', age = ages[i], spot = spots[i];
                let look = people.stranger(next, age, who);
                for (let n = 0; n < 12 && used.indexOf(look.outfit.cut + look.color) + 1; n++) look = people.stranger(next, age, who);
                used.push(look.outfit.cut + look.color);
                const friend = newKid(look, spot[0], spot[1], spot[2]);
                friend.name = who === 'boy' ? boys[i] : girls[i];
                friend.age = age;
                friend.label = options.label(friend.name, age);
                // The smallest ones like to run, the others want to see fire
                friend.wish = i < 3 ? WISHES[i] : pick(WISHES);
                friend.state = 'wait';
                friend.done = 0;
                friend.home = { x: spot[0], z: spot[1] };
                friend.from = place.walks.cat.concat(place.walks.donkey);
                paintJex(friend.jex, FIRE[pick(['gold', 'gold', 'red', 'pink', 'green', 'blue', 'violet'])]);
                friend.bubble = bubble(friend);
                scene.add(friend.bubble.mesh);
                night.friends.push(friend);
            }
            const chasers = night.friends.filter(function (friend) { return friend.wish === 'chase'; }), young = night.friends.slice().sort(function (a, b) { return a.age - b.age; });
            if (chasers.length === 1 && young[0] !== chasers[0]) { const other = young[0].wish; young[0].wish = 'chase'; chasers[0].wish = other; [young[0], chasers[0]].forEach(function (friend) { scene.remove(friend.bubble.mesh); friend.bubble.free(); friend.bubble = bubble(friend); scene.add(friend.bubble.mesh); }); }

            // Grown-ups: sellers, neighbours, the man with the long trumpet
            const grown = function (values, extra) { const dress = CLOTHES[values.outfit], look = Object.assign({ age: values.age, who: values.who, skin: pick(['#d08c5c', '#dc9a6c', '#c27f52']), hair: values.hair, beard: values.beard, outfit: dress.outfit, color: values.color || dress.color, hat: dress.hat }, extra), person = people.person(look); person.root.position.set(values.x, values.y || 0, values.z); person.root.rotation.y = values.turn || 0; scene.add(person.root); const one = { person: person, x: values.x, z: values.z, sit: values.sit || 0, clap: values.clap, turn: values.turn || 0, seed: Math.random() * 9 }; night.crowd.push(one); return one; };
            place.crowd.forEach(function (values, i) { grown(values.outfit === 'lady' ? Object.assign({ color: ['#a8508f', '#3f8f7f', '#c8704a'][i % 3] }, values) : values); });
            if (place.water.length) { const w = place.water[Math.floor(next() * place.water.length)]; night.window = { x: w[0], z: w[1], y: w[2], tx: w[3], tz: w[4] }; const dx = w[3] - w[0], dz = w[4] - w[1], long = Math.hypot(dx, dz); night.lady = grown({ outfit: 'lady', who: 'woman', age: 45, hair: ['long', '#2a1710'], x: w[0] - dx / long * 0.32, z: w[1] - dz / long * 0.32, y: w[2] - 0.2, turn: Math.atan2(dx, dz), color: '#3f8f7f' }); }
            const way = place.walks.nafar.slice().reverse(), nafar = grown({ outfit: 'nafar', who: 'man', age: 45, hair: ['short', '#1b1116'], beard: '#1b1116', x: way[0][0], z: way[0][1] });
            const horn = new T.Mesh(new T.LatheGeometry([[0.012, 0], [0.016, 0.5], [0.022, 1], [0.034, 1.2], [0.085, 1.36]].map(function (p) { return new T.Vector2(p[0], p[1]); }), 12).rotateX(Math.PI / 2), new T.MeshLambertMaterial({ color: '#ffcf4a', side: T.DoubleSide, emissive: '#6a4a10' }));
            horn.position.set(0, 0.05, 0.2);
            nafar.person.bone.head.add(horn);
            night.nafar = Object.assign(nafar, { way: way, step: 1, wait: 0, blow: 0, rest: 0 });

            // Animals
            const animal = function (body, way2, speed, r) { const one = { body: body, x: way2[0][0], z: way2[0][1], yaw: 0, way: way2, step: 1, back: 1, speed: 0, most: speed, r: r, wait: 0, seed: Math.random() * 9 }; body.root.position.set(one.x, 0, one.z); scene.add(body.root); night.animals.push(one); return one; };
            const catWay = next() < 0.5 ? place.walks.cat : place.walks.cat.slice().reverse();
            night.catty = animal(people.cat(pick(['#e8913f', '#8a8f9f', '#f0e4d0', '#4a4048'])), catWay, 1.1, 0.16);
            const small = new T.Group(), body = new T.Mesh(lanternFrame, brass), glass = new T.Mesh(lanternGlass, new T.MeshBasicMaterial({ color: '#4a55a8' }));
            small.add(body, glass); small.scale.setScalar(0.62); small.position.set(0, 0.62, -0.3);
            night.catty.body.root.add(small);
            night.catty.glass = glass;
            night.catty.kind = 'cat';
            night.donkey = animal(people.donkey(), place.walks.donkey, 0.85, 0.75);
            night.donkey.kind = 'donkey';
            place.walks.hens.forEach(function (at, i) { [0, 1].forEach(function (n) { const one = animal(people.hen(['#c8703a', '#f4ead6', '#8a4a2c', '#e8a72c'][i * 2 + n]), [[at[0] + n * 0.8, at[1] + n * 0.5]], 0, 0.14); one.kind = 'hen'; one.home = at; one.yaw = next() * TAU; }); });

            // The ball of the street
            const ballMesh = new T.Mesh(new T.SphereGeometry(0.15, 18, 14), lit(new T.MeshLambertMaterial({ vertexColors: true }))), bp = ballMesh.geometry.attributes.position, bc = [], one2 = colorOf('#ffffff'), two2 = colorOf('#e5391a');
            for (let i = 0; i < bp.count; i++) { const c = Math.sin(Math.atan2(bp.getX(i), bp.getZ(i)) * 3) > 0 ? one2 : two2; bc.push(c[0], c[1], c[2]); }
            ballMesh.geometry.setAttribute('color', new T.Float32BufferAttribute(bc, 3));
            ballMesh.castShadow = true;
            scene.add(ballMesh);
            night.loose.push(ballMesh);
            night.ball = { mesh: ballMesh, x: place.walks.ball[0], y: 0.15, z: place.walks.ball[1], vx: 0, vy: 0, vz: 0 };

            circle.position.set(place.meeting.x, 0.03, place.meeting.z); circle.scale.set(place.meeting.r, 1, place.meeting.r);
            column.position.set(place.meeting.x, 0.02, place.meeting.z); column.scale.set(place.meeting.r * 0.92, 5, place.meeting.r * 0.92);
            circle.visible = column.visible = arrow.visible = wet.visible = false;
            circle.material.uniforms.uDone.value = 0;
            dress(level.who || 'boy', level.age || 9);
            cam.yaw = Math.PI;
            resize();
            tick(0.016);
            draw();
            tell('change', state());
        }
        // The lamps that never change, painted once; the lanterns are added when they are lit
        function paintSet() {
            fixedCtx.globalCompositeOperation = 'source-over';
            fixedCtx.globalAlpha = 1;
            fixedCtx.fillStyle = '#000';
            fixedCtx.fillRect(0, 0, CELLS, CELLS);
            fixedCtx.globalCompositeOperation = 'lighter';
            night.place.lamps.forEach(function (lamp) { shine(fixedCtx, lamp.x, lamp.z, lamp.r * 1.5, lamp.color, lamp.power); });
            night.lanterns.forEach(function (lantern) { if (lantern.on && lantern.glow >= 1) shine(fixedCtx, lantern.x, lantern.z, 5.4, '#ffb95e', 0.85); });
        }

        // The player: boy or girl, from 5 to 13
        const HERO = {
            boy: { who: 'boy', skin: '#dc9a6c', hair: ['curly', '#2a1710'], outfit: { cut: 'djellaba', trim: '#fff0c8', print: 'lines', shoes: ['babouche', '#ffcf4a'] }, color: '#2f7fd0', hat: null, eye: '#5a3216' },
            girl: { who: 'girl', skin: '#dc9a6c', hair: ['puffs', '#2a1710'], outfit: { cut: 'kaftan', trim: '#ffd35a', print: 'brocade', belt: '#ffd35a', shoes: ['babouche', '#ffd35a'] }, color: '#d8306f', hat: null, eye: '#5a3216' }
        };
        function heroLook(who, age) { return Object.assign({ age: age, fine: true }, HERO[who]); }
        function dress(who, age) {
            const start = night.place.start, old = me;
            if (old) dropKid(old);
            me = newKid(heroLook(who, age), start.x, start.z, Math.PI);
            me.jex.burning = true;
            paintJex(me.jex, FIRE[level.color] || FIRE.gold);
            night.trail = [];
        }
        function start() { night.state = 'intro'; night.time = 0; paused = false; run(); }

        /* ---------- Walls and other people ---------- */
        function push(one, r, bodies) {
            const place = night.place;
            for (let pass = 0; pass < 2; pass++) {
                for (let i = 0; i < place.blocks.length; i++) {
                    const b = place.blocks[i], x = clamp(one.x, b[0], b[2]), z = clamp(one.z, b[1], b[3]), dx = one.x - x, dz = one.z - z, d = dx * dx + dz * dz;
                    if (d >= r * r) continue;
                    if (d > 1e-8) { const k = r / Math.sqrt(d); one.x = x + dx * k; one.z = z + dz * k; } else { // inside: out by the nearest side
                        const out = [[one.x - b[0], -1, 0], [b[2] - one.x, 1, 0], [one.z - b[1], 0, -1], [b[3] - one.z, 0, 1]].sort(function (p, q) { return p[0] - q[0]; })[0];
                        one.x += out[1] * (out[0] + r); one.z += out[2] * (out[0] + r);
                    }
                }
                const list = bodies ? place.rounds.concat(bodies) : place.rounds;
                for (let i = 0; i < list.length; i++) { const b = list[i], dx = one.x - b[0], dz = one.z - b[1], d = Math.hypot(dx, dz), far = r + b[2]; if (d < far && d > 1e-5) { one.x = b[0] + dx / d * far; one.z = b[1] + dz / d * far; } }
            }
        }
        // The ways: the ground in squares, and how far each one is from the player, around the walls
        const SIDE = 0.4, MANY = Math.ceil(SIZE / SIDE);
        const cellOf = function (at) { return clamp(Math.floor((at.x - WEST) / SIDE), 0, MANY - 1) + clamp(Math.floor((at.z - NORTH) / SIDE), 0, MANY - 1) * MANY; };
        const middle = function (cell) { return { x: WEST + (cell % MANY + 0.5) * SIDE, z: NORTH + (Math.floor(cell / MANY) + 0.5) * SIDE }; };
        const ROUND = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.42], [1, -1, 1.42], [-1, 1, 1.42], [-1, -1, 1.42]];
        function openGround() {
            const open = new Uint8Array(MANY * MANY), people2 = night.crowd.map(function (one) { return [one.x, one.z, one.person.root.position.y > 1 ? 0 : 0.3]; });
            for (let i = 0; i < open.length; i++) { const at = middle(i), probe = { x: at.x, z: at.z }; push(probe, BOX, people2); open[i] = Math.hypot(probe.x - at.x, probe.z - at.z) < 0.04 ? 1 : 0; }
            return open;
        }
        // The nearest open square to a point
        function openNear(at) {
            const cell = cellOf(at), x0 = cell % MANY, z0 = Math.floor(cell / MANY);
            if (night.open[cell]) return cell;
            let best = -1, least = 1e9;
            for (let z = Math.max(0, z0 - 6); z <= Math.min(MANY - 1, z0 + 6); z++) for (let x = Math.max(0, x0 - 6); x <= Math.min(MANY - 1, x0 + 6); x++) { const i = x + z * MANY, d = (x - x0) * (x - x0) + (z - z0) * (z - z0); if (night.open[i] && d < least) { least = d; best = i; } }
            return best;
        }
        function measure() {
            if (!night.open) night.open = openGround();
            const from = openNear(me);
            if (from < 0 || night.from === from) return;
            night.from = from;
            const far = night.far = new Float32Array(MANY * MANY).fill(1e9), list = [from];
            far[from] = 0;
            for (let n = 0; n < list.length; n++) {
                const i = list[n], x = i % MANY, z = Math.floor(i / MANY);
                for (let k = 0; k < 8; k++) {
                    const w = ROUND[k], x2 = x + w[0], z2 = z + w[1], j = x2 + z2 * MANY;
                    if (x2 < 0 || z2 < 0 || x2 >= MANY || z2 >= MANY || !night.open[j] || k > 3 && !(night.open[x2 + z * MANY] && night.open[x + z2 * MANY])) continue;
                    if (far[i] + w[2] < far[j] - 0.01) { far[j] = far[i] + w[2]; list.push(j); }
                }
            }
        }
        // Nobody leaves the village: whoever squeezes through a corner goes back to the last good place
        function keepIn(one) {
            if (!night.inside) {
                if (!night.far) return;
                night.inside = new Uint8Array(MANY * MANY);
                night.far.forEach(function (d, i) { if (d < 1e8) for (let z = -1; z <= 1; z++) for (let x = -1; x <= 1; x++) night.inside[clamp(i + x + z * MANY, 0, MANY * MANY - 1)] = 1; });
            }
            if (night.inside[cellOf(one)]) { one.good = one.good || { x: 0, z: 0 }; one.good.x = one.x; one.good.z = one.z; } else if (one.good) { one.x = one.good.x; one.z = one.good.z; one.vx = one.vz = 0; }
        }
        const straight = function (a, b) { const l = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(l / 0.2); for (let i = 1; i <= n; i++) if (!night.open[cellOf({ x: lerp(a.x, b.x, i / n), z: lerp(a.z, b.z, i / n) })]) return false; return true; };
        // Where to walk now to reach a point: the farthest point of the way that is in a straight line
        function wayTo(goal) {
            if (!night.far) return goal;
            const end = openNear(goal), here = middle(night.from);
            if (end < 0 || night.far[end] > 1e8) return goal;
            for (let i = end, n = 0; n < 400 && i !== night.from; n++) {
                const at = middle(i);
                if (straight(here, at)) return i === end ? goal : at;
                const x = i % MANY, z = Math.floor(i / MANY);
                let best = i;
                for (let k = 0; k < 8; k++) { const x2 = x + ROUND[k][0], z2 = z + ROUND[k][1], j = x2 + z2 * MANY; if (x2 >= 0 && z2 >= 0 && x2 < MANY && z2 < MANY && night.far[j] < night.far[best]) best = j; }
                if (best === i) break;
                i = best;
            }
            return goal;
        }
        // How far one can see from a to b before a wall: 0 to 1
        function clear(ax, ay, az, bx, by, bz) {
            let best = 1;
            night.place.blocks.concat(night.place.veils).forEach(function (b) {
                const dx = bx - ax, dz = bz - az;
                let from = 0, to = 1;
                for (let axis = 0; axis < 2; axis++) {
                    const p = axis ? az : ax, d = axis ? dz : dx, low = b[axis] - 0.22, high = b[axis + 2] + 0.22;
                    if (Math.abs(d) < 1e-6) { if (p < low || p > high) return; } else { const t1 = (low - p) / d, t2 = (high - p) / d; from = Math.max(from, Math.min(t1, t2)); to = Math.min(to, Math.max(t1, t2)); }
                }
                const y = lerp(ay, by, from);
                if (from <= to && from < best && from > 0 && y < b[4] + 0.2 && y > (b[5] || 0)) best = from;
            });
            return best;
        }

        /* ---------- Fingers, mouse, keys ----------
           On a touch screen the lower left side walks and the rest turns the jex; a short tap anywhere means "go there". */
        function down(id, x, y, touch) {
            if (!night) return;
            const left = touch && x < W * 0.4 && y > H * 0.35;
            if (left && !input.stick) input.stick = { id: id, x0: x, y0: y, x: x, y: y, at: performance.now(), far: 0 };
            else if (!input.circle) { input.circle = { id: id, x0: x, y0: y, x: x, y: y, px: x, py: y, heading: null, at: performance.now(), far: 0, turned: 0 }; input.turn = input.rate = 0; input.since = 0; }
        }
        function move(id, x, y) {
            if (!night) return;
            const s = input.stick, c = input.circle;
            if (s && s.id === id) {
                s.x = x; s.y = y; s.far = Math.max(s.far, Math.hypot(x - s.x0, y - s.y0));
                // The stick follows a thumb that goes too far
                const d = Math.hypot(x - s.x0, y - s.y0), most = 58;
                if (d > most) { s.x0 = x - (x - s.x0) / d * most; s.y0 = y - (y - s.y0) / d * most; }
            } else if (c && c.id === id) {
                c.far = Math.max(c.far, Math.hypot(x - c.x0, y - c.y0));
                const dx = x - c.px, dy = y - c.py, d = Math.hypot(dx, dy);
                if (d < 5) return;
                const heading = Math.atan2(-dy, dx);
                if (c.heading !== null) { const by = wrap(heading - c.heading); if (Math.abs(by) < 2.6) { input.turn += by; c.turned += Math.abs(by); } }
                c.heading = heading; c.px = x; c.py = y;
            }
        }
        function up(id) {
            if (!night) return;
            const s = input.stick, c = input.circle, tap = function (item) { return item.far < 14 && performance.now() - item.at < 420; };
            if (s && s.id === id) { input.stick = null; if (tap(s)) go(s.x, s.y); }
            if (c && c.id === id) { input.circle = null; if (tap(c)) go(c.x, c.y); else release(); }
        }
        // The point of the ground under the finger
        function go(x, y) {
            if (night.state !== 'play' && night.state !== 'gather') return;
            const ray = V(x / W * 2 - 1, 1 - y / H * 2, 0.5).unproject(camera).sub(camera.position).normalize();
            if (ray.y > -0.02) { const f = V(ray.x, 0, ray.z).normalize(); input.goal = { x: me.x + f.x * 7, z: me.z + f.z * 7, time: 4 }; return; }
            const t = Math.min(26, -camera.position.y / ray.y);
            input.goal = { x: camera.position.x + ray.x * t, z: camera.position.z + ray.z * t, time: 12 };
        }
        function key(name, on) {
            const was = input.keys[name];
            input.keys[name] = on;
            if (name === 'turn' && was && !on) release();
        }
        // Letting go sends the jex to the sky, if it was turning fast enough
        function release() {
            if (!night || !me || me.jex.away) return;
            if (me.jex.fast > 0.3 && night.off <= 0 && (night.state === 'play' || night.state === 'gather')) { throwJex(me, me.jex.fast); night.thrown++; tell('throw'); }
        }
        function throwJex(kid, strength, shape) {
            const flying = newJex(), jex = kid.jex;
            paintJex(flying, colorsOf(kid));
            flying.burning = true;
            flying.string.visible = flying.wheel.visible = false;
            const up2 = lerp(7.8, 9.8, strength), side = rnd(-0.8, 0.8);
            night.flights.push({ jex: flying, x: jex.at.x, y: jex.at.y, z: jex.at.z, vx: cam.away.x * 2.2 + cam.x.x * side, vy: up2, vz: cam.away.z * 2.2 + cam.x.z * side, strength: strength, mine: kid === me, shape: shape });
            jex.away = kid === me ? 0.75 : 1.2; jex.w = 0; jex.fast = 0; jex.a = -Math.PI / 2;
            hear('launch', strength);
        }
        const colorsOf = function (kid) { return kid === me && night.rainbow > 0 ? FIRE[['red', 'gold', 'green', 'blue', 'violet', 'pink'][Math.floor(time * 5) % 6]] : kid.jex.colors; };

        function burst(flight) {
            const colors = flight.jex.colors, wanted = flight.shape ? { name: flight.shape, isNew: false } : options.shape(flight.strength), points = art.points(wanted.name), size = lerp(1.8, 2.5, flight.strength), at = V(flight.x, flight.y, flight.z), tints = colors.slice(0, 4).map(function (c) { return colorOf(c, 1.2); }), SLOW = 2.5;
            const send = function (x, y, z, k, big) { const s = SLOW * size, wobble = rnd(0.96, 1.04); sparks.add(at.x, at.y, at.z, (cam.x.x * x + cam.y.x * y + cam.away.x * z) * s * wobble, (cam.x.y * x + cam.y.y * y + cam.away.y * z) * s * wobble + 0.5, (cam.x.z * x + cam.y.z * y + cam.away.z * z) * s * wobble, rnd(1.5, 2.3), big || 0.05, tints[k % tints.length], SLOW, 0.75); };
            if (points) { points.forEach(function (p, i) { send(p[0], -p[1], rnd(-0.05, 0.05), i, 0.05); if (i % 2) send(p[0], -p[1], rnd(-0.05, 0.05), i + 1, 0.035); }); for (let i = 0; i < 26; i++) { const a = rnd(0, TAU), r = rnd(0.1, 0.4); send(Math.cos(a) * r, Math.sin(a) * r, 0, i); } }
            else {
                const many = options.touch ? 130 : 210;
                for (let i = 0; i < many; i++) { const y = 1 - (i + 0.5) / many * 2, r = Math.sqrt(1 - y * y), a = i * 2.39996, k = wanted.name === 'rings' ? (i % 2 ? 1.15 : 0.55) : wanted.name === 'crackle' ? rnd(0.3, 1.2) : 1; if (wanted.name === 'rings') send(Math.cos(a) * k, Math.sin(a) * k * 0.45 + (i % 2 ? 0 : 0.2), Math.sin(a) * k * 0.7, i); else send(Math.cos(a) * r * k, y * k, Math.sin(a) * r * k, i); }
            }
            night.flash = { x: flight.x, y: flight.y, z: flight.z, left: 1, color: colors[1], mine: flight.mine };
            cam.shake = Math.max(cam.shake, 0.05);
            hear('boom', flight.strength, 0.5);
            if (wanted.isNew) { night.found.push(wanted.name); tell('found', wanted.name); }
            if (!flight.mine) return;
            night.lanterns.forEach(function (lantern) { if (Math.hypot(lantern.x - flight.x, lantern.z - flight.z) < 5.5) lightUp(lantern); });
            night.friends.forEach(function (friend) { if (friend.state === 'wait' && friend.wish === 'fly' && near(friend, me) < 9.5) join(friend); });
        }

        /* ---------- What the fire does around it ---------- */
        function lightUp(lantern) {
            if (lantern.on) return;
            lantern.on = true;
            hear('chime', night.lit, 0.5);
            night.lit++;
            for (let i = 0; i < 26; i++) { const a = rnd(0, TAU), v = rnd(0.6, 2.4); sparks.add(lantern.x, lantern.y, lantern.z, Math.cos(a) * v, rnd(-0.4, 2.2), Math.sin(a) * v, rnd(0.4, 0.9), 0.014, colorOf('#ffd27a'), 1, 4); }
            tell('change', state());
            if (night.lit === night.lanterns.length) tell('lanterns');
        }
        function join(friend) {
            if (friend.state !== 'wait') return;
            friend.state = 'joy';
            friend.joy = 1.7;
            friend.done = 1;
            friend.jex.burning = true;
            friend.jex.w = 0;
            night.joined++;
            hear('gift');
            for (let i = 0; i < 34; i++) { const a = rnd(0, TAU), v = rnd(0.8, 2.8); sparks.add(friend.x, friend.person.height + 0.2, friend.z, Math.cos(a) * v, rnd(1, 3.6), Math.sin(a) * v, rnd(0.6, 1.2), 0.016, friend.jex.tint, 1, 5); }
            tell('join', friend);
            tell('change', state());
            if (night.joined === night.friends.length) { night.state = 'gather'; circle.visible = column.visible = true; tell('gather'); }
        }
        const POWER = function () { return me.jex.away || night.off > 0 ? 0 : me.jex.fast; };
        function touchAll(dt) {
            const power = POWER();
            if (power > 0.12) night.lanterns.forEach(function (lantern) { if (!lantern.on && Math.hypot(lantern.x - me.x, lantern.z - me.z) < 1.5 + me.big + power * 1.1) { lantern.warm = (lantern.warm || 0) + dt * (0.6 + power * 2.4); if (lantern.warm > 0.35) lightUp(lantern); } });
            night.friends.forEach(function (friend) {
                if (friend.state !== 'wait') return;
                const d = near(friend, me);
                if (d < 6 && !night.told[friend.name]) { night.told[friend.name] = true; tell('wish', friend); }
                if (friend.wish === 'wheel') { friend.done = d < 4.4 && power > 0.22 ? friend.done + dt * (0.3 + power * 0.65) : Math.max(0, friend.done - dt * 0.12); if (friend.done >= 1) join(friend); }
                else if (friend.wish === 'chase') { friend.done = d < 1.35 ? friend.done + dt * 2.6 : Math.max(0, friend.done - dt * 0.5); if (friend.done >= 1) join(friend); }
            });
            const cat = night.catty;
            if (!night.cat && power > 0.12 && near(cat, me) < 2.2 + power) { night.cat = true; cat.glass.material.color.set('#ffd27a'); hear('meow'); tell('cat'); tell('change', state()); for (let i = 0; i < 30; i++) { const a = rnd(0, TAU), v = rnd(0.6, 2.4); sparks.add(cat.x, 0.7, cat.z, Math.cos(a) * v, rnd(0.6, 3), Math.sin(a) * v, rnd(0.5, 1), 0.015, colorOf('#ffd27a'), 1, 5); } }
        }

        /* ---------- One step of time ---------- */
        function walk(kid, wantX, wantZ, dt, quick) {
            const k = 1 - Math.exp(-dt * (quick || 9));
            kid.vx += (wantX - kid.vx) * k; kid.vz += (wantZ - kid.vz) * k;
            kid.x += kid.vx * dt; kid.z += kid.vz * dt;
        }
        const face = function (kid, yaw, dt, quick) { kid.yaw += wrap(yaw - kid.yaw) * (1 - Math.exp(-dt * (quick || 10))); };

        function turnJex(kid, want, dt) {
            const jex = kid.jex, r = Math.max(0.2, jex.r);
            jex.away = Math.max(0, jex.away - dt);
            if (want > 0) jex.w += (jex.way * want - jex.w) * Math.min(1, dt * 5.5);
            else {
                // Nobody turns it: it slows down, then swings under the hand
                if (Math.abs(jex.w) > 5) jex.w *= Math.exp(-dt * 0.9); else { jex.w += -9 / r * Math.cos(jex.a) * dt - kid.sway * dt; jex.w *= Math.exp(-dt * 2.2); }
            }
            jex.a = wrap(jex.a + jex.w * dt);
            const quick = Math.abs(jex.w);
            jex.fast = jex.burning && !jex.away ? clamp((quick - 4.5) / (FAST - 4.5), 0, 1) : 0;
            jex.spin += (smooth(2.6, 6, quick) - jex.spin) * (1 - Math.exp(-dt * 9));
            if (jex.spin < 0.004) jex.spin = 0;
            jex.r = lerp(kid.hang, kid.big, smooth(2.5, 7, quick));
        }
        const temp = V(), side = V(), aimAt = V();
        function showKid(kid, dt) {
            const jex = kid.jex, p = kid.person, move2 = kid.move, seen = temp.set(kid.x, 1, kid.z).distanceTo(camera.position) > 1.25 || night.state === 'intro';
            kid.speed = Math.hypot(kid.vx, kid.vz);
            if (kid.jump > 0) { kid.jump -= dt * 2.1; kid.hop = Math.max(0, Math.sin(clamp(kid.jump, 0, 1) * Math.PI)) * 0.42; } else kid.hop = 0;
            p.root.visible = seen;
            p.root.position.set(kid.x, 0, kid.z);
            p.root.rotation.y = kid.yaw;
            // The hand goes up beside the head, a little behind it, so that the fire makes a crown around the child
            side.set(-Math.cos(kid.yaw), 0, Math.sin(kid.yaw));
            aimAt.set(kid.x, kid.arm + kid.hop, kid.z).addScaledVector(side, 0.27 * kid.k).addScaledVector(cam.away, 0.2);
            aimAt.addScaledVector(cam.x, Math.cos(jex.a) * 0.05).addScaledVector(cam.y, Math.sin(jex.a) * 0.05);
            move2.speed = kid.speed; move2.hop = kid.hop; move2.hold = 1; move2.spin = jex.spin > 0.25 ? jex.spin : 0; move2.aim = aimAt; move2.cheer = kid.cheer > 0 ? 1 : 0; move2.face = kid.face || (jex.fast > 0.5 && Math.sin(time * 1.1 + kid.seed) > -0.35 ? 'laugh' : '');
            p.pose(dt, move2);
            p.root.updateMatrixWorld(true);
            p.fist(jex.hand);
            // The string starts in the fist
            const c = Math.cos(jex.a), s = Math.sin(jex.a), t = jex.spin;
            jex.at.set(jex.hand.x + (cam.x.x * c + lerp(0, cam.y.x, t) * s) * jex.r, jex.hand.y + lerp(1, cam.y.y, t) * s * jex.r + cam.x.y * c * jex.r, jex.hand.z + (cam.x.z * c + lerp(0, cam.y.z, t) * s) * jex.r);
            jex.at.y = Math.max(0.09, jex.at.y);
            const has = !jex.away, size = 0.062 * lerp(0.9, 1.1, kid.big), u = jex.flame.material.uniforms, wu = jex.wheel.material.uniforms, off = kid === me && night.off > 0;
            jex.group.visible = seen;
            jex.ball.visible = jex.string.visible = has;
            jex.ball.material = jex.burning && !off ? hotWool : coldWool;
            jex.ball.position.copy(jex.at);
            jex.ball.scale.setScalar(size);
            jex.ball.rotation.z = jex.a * 2;
            line(jex.string, jex.hand, jex.at, 0.0075);
            jex.flame.visible = has && jex.burning && !off;
            if (jex.flame.visible) {
                // Small, and pushed back by the movement
                const back = jex.a - jex.way * Math.PI / 2, fast = clamp((Math.abs(jex.w) - 2.5) / 6, 0, 1), fx = Math.cos(back) * fast, fy = Math.sin(back) * fast + (1 - fast), turn = Math.atan2(fy, fx) - Math.PI / 2, long = size * lerp(1.9, 2.5, jex.fast);
                jex.flame.quaternion.copy(camera.quaternion);
                jex.flame.rotateZ(turn);
                jex.flame.scale.set(size * 1.75, long, 1);
                jex.flame.position.copy(jex.at).addScaledVector(cam.x, Math.cos(turn + Math.PI / 2) * long * 0.62).addScaledVector(cam.y, Math.sin(turn + Math.PI / 2) * long * 0.62).addScaledVector(cam.away, -size * 0.9);
                u.uTime.value = time;
            }
            jex.wheel.visible = has && jex.fast > 0.01 && !off;
            if (kid === me && night.rainbow > 0) { const colors = colorsOf(me); if (jex.shown !== colors) { const kept = jex.colors; paintJex(jex, colors); jex.colors = kept; jex.shown = colors; } }
            if (jex.wheel.visible) {
                jex.wheel.position.copy(jex.hand);
                jex.wheel.quaternion.copy(camera.quaternion);
                jex.wheel.scale.setScalar(jex.r * 2.3);
                wu.uTime.value = time; wu.uAngle.value = jex.a; wu.uWay.value = jex.way; wu.uFast.value = jex.fast;
                shed(kid, dt);
            }
        }
        // The string: a thin cylinder from one point to another
        const span = V();
        function line(mesh, from, to, thick) { span.subVectors(to, from); const long = Math.max(0.01, span.length()); mesh.position.copy(from); mesh.quaternion.setFromUnitVectors(UP, span.divideScalar(long)); mesh.scale.set(thick, long, thick); }
        function shed(kid, dt) {
            const jex = kid.jex, mine = kid === me, rate = (mine ? options.touch ? 260 : 620 : options.touch ? 40 : 90) * Math.pow(jex.fast, 1.2) * (options.calm ? 0.4 : 1) * (quality ? 1 : 0.5);
            jex.left += rate * dt;
            const step = jex.w * dt;
            while (jex.left > 1) {
                jex.left--;
                const back = Math.random(), a = jex.a - step * back, c = Math.cos(a), s = Math.sin(a), go2 = Math.abs(jex.w) * jex.r * rnd(0.3, 0.62), tx = -s * jex.way, ty = c * jex.way, out = rnd(-0.2, 1.1), deep = rnd(-1.6, 1.6);
                sparks.add(jex.hand.x + (cam.x.x * c + cam.y.x * s) * jex.r, jex.hand.y + (cam.x.y * c + cam.y.y * s) * jex.r, jex.hand.z + (cam.x.z * c + cam.y.z * s) * jex.r,
                    (cam.x.x * tx + cam.y.x * ty) * go2 + (cam.x.x * c + cam.y.x * s) * out + cam.away.x * deep, (cam.x.y * tx + cam.y.y * ty) * go2 + (cam.y.y * s) * out, (cam.x.z * tx + cam.y.z * ty) * go2 + (cam.x.z * c + cam.y.z * s) * out + cam.away.z * deep, rnd(0.35, 1.05), rnd(0.006, 0.012), Math.random() < 0.5 ? jex.tint : jex.second);
            }
        }

        function movePlayer(dt) {
            const keys = input.keys, s = input.stick, free = night.state === 'play' || night.state === 'gather';
            let x = 0, y = 0, power = 0;
            if (free) {
                if (s) { x = (s.x - s.x0) / 46; y = -(s.y - s.y0) / 46; }
                else { x = (keys.right ? 1 : 0) - (keys.left ? 1 : 0); y = (keys.forward ? 1 : 0) - (keys.back ? 1 : 0); }
                power = Math.hypot(x, y);
                if (power < 0.16) power = x = y = 0;
                else { const k = Math.min(1, power) / power; x *= k; y *= k; power = Math.min(1, power); input.goal = null; }
            }
            const fx = Math.sin(cam.yaw), fz = Math.cos(cam.yaw), most = lerp(3.0, 3.8, clamp(((me.look.age || 9) - 5) / 8, 0, 1)) * (me.jex.spin > 0.5 ? 0.78 : 1);
            let wx = (-fz * x + fx * y) * most, wz = (fx * x + fz * y) * most;
            if (free && input.goal) {
                const goal = input.goal, next = wayTo(goal), dx = next.x - me.x, dz = next.z - me.z, d = Math.hypot(dx, dz);
                goal.time -= dt;
                goal.stuck = (goal.stuck || 0) + (me.speed < 0.5 ? dt : -goal.stuck || 0);
                if (near(goal, me) < 0.35 || goal.time < 0 || goal.stuck > 2) input.goal = null;
                else { const k = Math.min(1, next === goal ? d / 0.8 : 1) * most / Math.max(d, 0.01); wx = dx * k; wz = dz * k; }
            }
            const before = [me.x, me.z];
            walk(me, wx, wz, dt, 10);
            // Shut in between the donkey and the nafar: they let the child through
            const through = night.shut > 0.6;
            push(me, BOX, (through || !night.donkey ? [] : [[night.donkey.x, night.donkey.z, night.donkey.r]]).concat(night.crowd.map(function (one) { return [one.x, one.z, one.person.root.position.y > 1 || through && one === night.nafar ? 0 : 0.3]; })));
            keepIn(me);
            // The real speed, after the walls
            const real = Math.hypot(me.x - before[0], me.z - before[1]) / Math.max(dt, 1e-4);
            if (Math.hypot(wx, wz) < 0.5) night.shut = 0; else if (through) night.shut = night.shut > 1.8 ? 0 : night.shut + dt; else night.shut = real < 0.35 ? (night.shut || 0) + dt : 0;
            if (real < 0.4 * Math.hypot(me.vx, me.vz)) { me.vx *= 0.8; me.vz *= 0.8; }
            night.walked += real * dt;
            if (night.walked > 2.5 && !night.told.walk) { night.told.walk = true; tell('walk'); }
            me.sway = wx * cam.x.x + wz * cam.x.z;
            if (me.speed > 0.35) face(me, Math.atan2(me.vx, me.vz), dt, 11);
            else if (me.jex.spin > 0.4 && night.state !== 'intro') face(me, cam.yaw + Math.PI - 0.35, dt, 6);
            // The camera slowly turns behind somebody who walks to the side
            if (free && me.speed > 0.5) { const by = wrap(Math.atan2(me.vx, me.vz) - cam.yaw); if (Math.abs(by) < 2.5) cam.yaw += clamp(by, -1.2, 1.2) * dt * 1.35 * (me.jex.spin > 0.5 ? 0.3 : 1); }
            const trail = night.trail, lastAt = trail[trail.length - 1];
            if (!lastAt || Math.hypot(lastAt[0] - me.x, lastAt[1] - me.z) > 0.45) { trail.push([me.x, me.z]); if (trail.length > 90) trail.shift(); }

            // Turning: only circles make the jex turn; the space bar turns it by itself
            const c = input.circle;
            input.since += dt;
            if (c && input.since > 0.03) { const speed = input.turn / input.since; input.rate += (clamp(speed, -26, 26) - input.rate) * Math.min(1, input.since * 6.5); input.turn = 0; input.since = 0; }
            if (!c) input.rate = 0;
            let want = keys.turn ? 14.5 : c ? Math.min(FAST + 2, Math.abs(input.rate) * 1.7) : 0;
            if (night.off > 0 || me.jex.away || night.state === 'intro' || night.state === 'show' || night.state === 'end') want = 0;
            if (want > 2.5 && c && Math.abs(input.rate) > 1.5) me.jex.way = Math.sign(input.rate);
            turnJex(me, want > 2.2 ? want : 0, dt);
            if (me.jex.fast > 0.4 && !night.spun) { night.spun = true; tell('spin'); }
        }

        function moveFriends(dt) {
            const n = night.friends.length;
            night.friends.forEach(function (friend, i) {
                const d = near(friend, me);
                friend.cheer = Math.max(0, friend.cheer - dt);
                friend.sway = 0;
                let want = 0, wx = 0, wz = 0, watch = Math.atan2(me.x - friend.x, me.z - friend.z);
                friend.face = '';
                if (friend.state === 'wait') {
                    const back = [friend.home.x - friend.x, friend.home.z - friend.z], far = Math.hypot(back[0], back[1]);
                    if (friend.wish === 'chase' && d < 5.2 && night.state === 'play') {
                        // Runs to the free place that is the farthest from the player, laughing
                        friend.think = (friend.think || 0) - dt;
                        if (friend.think <= 0 || !friend.to) { friend.think = 0.7; let best = -1e9; for (let k = 0; k < 12; k++) { const a = k * TAU / 12, x = friend.x + Math.sin(a) * 2.6, z = friend.z + Math.cos(a) * 2.6, probe = { x: x, z: z }; push(probe, 0.35); const open = Math.hypot(probe.x - x, probe.z - z), score = Math.hypot(probe.x - me.x, probe.z - me.z) * 1.5 - open * 2.5 - Math.hypot(probe.x - friend.home.x, probe.z - friend.home.z) * 0.22 + clear(friend.x, 0.5, friend.z, x, 0.5, z) * 2; if (score > best) { best = score; friend.to = probe; } } }
                        const dx = friend.to.x - friend.x, dz = friend.to.z - friend.z, l = Math.hypot(dx, dz) || 1, tired = 0.5 + 0.5 * Math.sin(time * 0.9 + friend.seed), v = lerp(2.0, 2.9, tired) * (l < 0.3 ? 0 : 1);
                        wx = dx / l * v; wz = dz / l * v; friend.face = 'laugh';
                    } else if (far > 0.5) { wx = back[0] / far * 1.2; wz = back[1] / far * 1.2; }
                    if (d < 7 && friend.wish !== 'chase') { friend.move.wave = d > 2.6 && Math.sin(time * 1.1 + friend.seed) > 0 ? 1 : 0; if (friend.done > 0.1) { friend.face = 'wow'; if (friend.jump <= 0 && Math.random() < dt * 1.4) friend.jump = 1; } } else friend.move.wave = 0;
                } else if (friend.state === 'joy') {
                    friend.joy -= dt; friend.cheer = 0.1; friend.face = 'laugh'; friend.move.wave = 0;
                    if (friend.jump <= 0) friend.jump = 1;
                    if (friend.joy <= 0) { friend.state = 'follow'; friend.cheer = 0; }
                } else if (friend.state === 'follow') {
                    // On both sides of the player, never between the player and the camera
                    const sideOf = i % 2 ? 1 : -1, row = Math.floor(i / 2), out = sideOf * (1.45 + row * 0.75), ahead = 0.25 - row * 0.5 + (i % 3) * 0.2, slot = { x: me.x + cam.x.x * out + Math.sin(cam.yaw) * ahead, z: me.z + cam.x.z * out + Math.cos(cam.yaw) * ahead };
                    push(slot, 0.4);
                    let dx = slot.x - friend.x, dz = slot.z - friend.z, l = Math.hypot(dx, dz);
                    if (l > 4 && night.trail.length) {
                        // Far behind: along the steps of the player. Lost: comes back behind the camera
                        let best = 0, least = 1e9;
                        night.trail.forEach(function (at, k) { const e = Math.hypot(at[0] - friend.x, at[1] - friend.z); if (e < least) { least = e; best = k; } });
                        const to = night.trail[Math.min(night.trail.length - 1, best + 3)];
                        dx = to[0] - friend.x; dz = to[1] - friend.z; l = Math.max(Math.hypot(dx, dz), 1);
                        friend.lost = friend.speed < 0.6 || least > 6 ? (friend.lost || 0) + dt : 0;
                        if (friend.lost > 1.6) { const at = night.trail[Math.max(0, night.trail.length - 14)]; friend.x = at[0]; friend.z = at[1]; friend.lost = 0; }
                    }
                    if (l > 0.35) { const v = Math.min(4.7, l * 2.4); wx = dx / l * v; wz = dz / l * v; }
                    want = me.jex.fast > 0.12 && me.jex.spin > 0.4 ? 9.5 + 4.5 * me.jex.fast + Math.sin(friend.seed * 7) : 0;
                    if (me.jex.fast > 0.75 && friend.jump <= 0 && Math.random() < dt * 0.5) friend.jump = 1;
                } else if (friend.state === 'ring') {
                    const dx = friend.slot.x - friend.x, dz = friend.slot.z - friend.z, l = Math.hypot(dx, dz);
                    if (l > 0.12) { const v = Math.min(4, l * 3); wx = dx / l * v; wz = dz / l * v; }
                    want = night.state === 'together' ? me.jex.fast > 0.1 ? 10 + 5 * me.jex.fast : 4 : 0;
                    watch = friend.slot.turn;
                    if (night.state === 'show' && !friend.jex.away && !friend.threw) want = 14;
                    if (night.state === 'show' && friend.threw) { friend.cheer = 0.1; friend.face = 'laugh'; if (friend.jump <= 0 && Math.random() < dt * 3) friend.jump = 1; }
                }
                // Not on top of each other
                night.friends.forEach(function (other) { if (other === friend) return; const dx = friend.x - other.x, dz = friend.z - other.z, l = Math.hypot(dx, dz); if (l < 0.62 && l > 1e-4) { const k = (0.62 - l) * 0.5; friend.x += dx / l * k; friend.z += dz / l * k; } });
                if (d < 0.62 && d > 1e-4 && friend.state !== 'ring') { friend.x += (friend.x - me.x) / d * (0.62 - d); friend.z += (friend.z - me.z) / d * (0.62 - d); }
                walk(friend, wx, wz, dt, 8);
                push(friend, 0.27, [[night.donkey.x, night.donkey.z, night.donkey.r]]);
                keepIn(friend);
                if (friend.speed > 0.6) face(friend, Math.atan2(friend.vx, friend.vz), dt, 9);
                else if (friend.state === 'follow' && friend.jex.spin > 0.3) face(friend, cam.yaw + Math.PI + (i % 2 ? -0.3 : 0.3), dt, 5);
                else if (friend.state === 'ring' || d < 9) face(friend, watch, dt, 5);
                friend.move.turn = 0;
                turnJex(friend, friend.jex.burning && friend.state !== 'joy' ? want : 0, dt);
                showKid(friend, dt);

                const b = friend.bubble, high = friend.person.height + friend.hop, far2 = temp.set(friend.x, high, friend.z).distanceTo(camera.position), show = friend.state === 'wait' && (night.state === 'play') || friend.state === 'joy';
                b.mesh.visible = show;
                if (show) { const size = clamp(far2 * 0.115, 0.62, 2.1); b.mesh.position.set(friend.x, high + size * 0.42 + 0.1 + Math.sin(time * 2.4 + friend.seed) * 0.03, friend.z); b.mesh.quaternion.copy(camera.quaternion); b.mesh.scale.setScalar(size); b.u.uDone.value = clamp(friend.done, 0, 1); b.u.uShow.value = friend.state === 'joy' ? clamp(friend.joy, 0, 1) : 1; }
            });
            return n;
        }

        // Follows its way, point after point
        function wander(one, dt, speed, loop) {
            const to = one.way[one.step];
            if (!to) return;
            const dx = to[0] - one.x, dz = to[1] - one.z, d = Math.hypot(dx, dz);
            if (d < 0.35) { if (loop) one.step = (one.step + 1) % one.way.length; else { if (one.step + one.back < 0 || one.step + one.back >= one.way.length) one.back *= -1; one.step += one.back; } if (Math.random() < 0.4) one.wait = rnd(0.6, 2.4); return; }
            if (one.wait > 0) { one.wait -= dt; one.speed += (0 - one.speed) * Math.min(1, dt * 5); return; }
            one.speed += (speed - one.speed) * Math.min(1, dt * 4);
            one.yaw += wrap(Math.atan2(dx, dz) - one.yaw) * (1 - Math.exp(-dt * 3.5));
            one.x += Math.sin(one.yaw) * one.speed * dt; one.z += Math.cos(one.yaw) * one.speed * dt;
        }
        // Out of the circle where the children meet: true while still walking away
        function aside(one, dt, far) {
            const at = night.place.meeting, dx = one.x - at.x, dz = one.z - at.z, d = Math.hypot(dx, dz) || 1;
            if (night.state === 'play' || d > far) return false;
            const a = Math.atan2(dx, dz), before = [one.x, one.z];
            one.x += dx / d * 1.7 * dt; one.z += dz / d * 1.7 * dt;
            push(one, one.r || 0.3);
            one.yaw += wrap(a - one.yaw) * Math.min(1, dt * 5);
            one.speed = Math.hypot(one.x - before[0], one.z - before[1]) / Math.max(dt, 1e-4);
            return true;
        }
        function moveStreet(dt) {
            night.animals.forEach(function (one) {
                const d = near(one, me);
                if (one.kind === 'cat') { if (d < 3 && !night.cat) one.wait = 0; wander(one, dt, night.cat ? 0.9 : d < 3.4 ? 2.3 : 1.1, false); }
                else if (one.kind === 'donkey') { const ahead = (me.x - one.x) * Math.sin(one.yaw) + (me.z - one.z) * Math.cos(one.yaw); if (aside(one, dt, 5.4)) one.wait = 0; else if (d < 2 && ahead > 0.3 || night.state !== 'play' && near(one, night.place.meeting) < 6) one.speed *= Math.exp(-dt * 6); else wander(one, dt, 0.85, true); }
                else {
                    // Hens run away from everybody, then forget
                    if (d < 1.9) { one.fear = 1.1; one.yaw += wrap(Math.atan2(one.x - me.x, one.z - me.z) + Math.sin(time * 9 + one.seed) * 0.6 - one.yaw) * Math.min(1, dt * 12); }
                    one.fear = Math.max(0, (one.fear || 0) - dt);
                    if (!one.fear && Math.random() < dt * 0.3) { one.stroll = rnd(0.4, 1.2); one.yaw = Math.hypot(one.x - one.home[0], one.z - one.home[1]) > 2 ? Math.atan2(one.home[0] - one.x, one.home[1] - one.z) : one.yaw + rnd(-1.5, 1.5); }
                    one.stroll = Math.max(0, (one.stroll || 0) - dt);
                    one.speed = one.fear ? 2.7 : one.stroll ? 0.45 : 0;
                    one.x += Math.sin(one.yaw) * one.speed * dt; one.z += Math.cos(one.yaw) * one.speed * dt;
                    push(one, 0.2);
                }
                one.body.root.position.set(one.x, 0, one.z);
                one.body.root.rotation.y = one.yaw;
                one.body.pose(dt, one.speed, time + one.seed);
            });
            // The man with the trumpet
            const man = night.nafar, close = near(man, me);
            man.rest -= dt; man.blow = Math.max(0, man.blow - dt);
            if (close < 3.4 && man.rest <= 0 && night.state === 'play') { man.rest = 26; man.blow = 2.4; night.rainbow = 14; hear('horn'); tell('nafar'); }
            const was = [man.x, man.z];
            if (man.blow > 0) { man.speed = 0; man.yaw += wrap(Math.atan2(me.x - man.x, me.z - man.z) + 0.5 - man.yaw) * Math.min(1, dt * 4); }
            else if (aside(man, dt, 4.6)) man.wait = 0;
            else if (close < 1.2 || night.state !== 'play' && near(man, night.place.meeting) < 5) man.speed = 0;
            else { man.back = man.back || 1; man.yaw = man.yaw || 0; man.speed = man.speed || 0; wander(man, dt, 0.8, false); }
            man.now = Math.hypot(man.x - was[0], man.z - was[1]) / Math.max(dt, 1e-4);
            night.crowd.forEach(function (one) {
                const p = one.person, d = near(one, me), turn = clamp(wrap(Math.atan2(me.x - one.x, me.z - one.z) - (one === man ? man.yaw : one.turn)), -1, 1);
                if (one === man) { p.root.position.set(man.x, 0, man.z); p.root.rotation.y = man.yaw; }
                p.pose(dt, { speed: one === man ? man.now : 0, sit: one.sit, clap: one.clap || !one.sit && one !== man && one !== night.lady && d < 6 && me.jex.fast > 0.5 ? 1 : 0, wave: one === night.lady && night.wet ? 1 : 0, turn: d < 8 && one !== man ? turn : 0, face: me.jex.fast > 0.5 && d < 7 ? 'laugh' : one === man && man.blow > 0 ? 'wow' : '', nod: one === night.lady ? 0.45 : one === man && man.blow > 0 ? -0.25 : 0 });
            });
            if (night.rainbow > 0) { night.rainbow -= dt; if (night.rainbow <= 0) { paintJex(me.jex, FIRE[level.color] || FIRE.gold); me.jex.shown = null; } }

            // The ball
            const ball = night.ball;
            [me].concat(night.friends).forEach(function (kid) {
                const dx = ball.x - kid.x, dz = ball.z - kid.z, d = Math.hypot(dx, dz);
                if (d < 0.42 && d > 1e-4 && ball.y < 0.6) { const v = 1.6 + kid.speed * 1.25; ball.vx = dx / d * v + kid.vx * 0.3; ball.vz = dz / d * v + kid.vz * 0.3; if (kid.speed > 1) ball.vy = 1.6 + kid.speed * 0.5; ball.x = kid.x + dx / d * 0.43; ball.z = kid.z + dz / d * 0.43; if (kid === me && kid.speed > 1) hear('kick'); }
            });
            ball.vy -= 11 * dt; ball.y += ball.vy * dt;
            if (ball.y < 0.15) { ball.y = 0.15; ball.vy = Math.abs(ball.vy) > 0.8 ? -ball.vy * 0.55 : 0; }
            const rub = Math.exp(-dt * (ball.y > 0.16 ? 0.2 : 0.9));
            ball.vx *= rub; ball.vz *= rub;
            const bx = ball.x + ball.vx * dt, bz = ball.z + ball.vz * dt, probe = { x: bx, z: bz };
            push(probe, 0.17);
            if (Math.abs(probe.x - bx) > 1e-4) ball.vx *= -0.65;
            if (Math.abs(probe.z - bz) > 1e-4) ball.vz *= -0.65;
            ball.mesh.rotation.x += (probe.z - ball.z) / 0.15; ball.mesh.rotation.z -= (probe.x - ball.x) / 0.15;
            ball.x = probe.x; ball.z = probe.z;
            ball.mesh.position.set(ball.x, ball.y, ball.z);

            // The neighbour and her bucket: a blue circle warns, then the water falls
            night.off = Math.max(0, night.off - dt);
            night.dousing -= dt;
            if (!night.wet && night.window && night.state === 'play' && night.dousing < 0 && Math.hypot(me.x - night.window.tx, me.z - night.window.tz) < 4.2) { night.wet = { x: clamp(me.x, night.window.tx - 3, night.window.tx + 3), z: clamp(me.z, night.window.tz - 3, night.window.tz + 3), left: 1.9, fell: false }; hear('grumble'); tell('water'); }
            if (night.wet) {
                const w = night.wet;
                w.left -= dt;
                wet.visible = !w.fell;
                wet.position.set(w.x, 0.035, w.z);
                wet.scale.setScalar(1.35 * (1 + 0.05 * Math.sin(time * 14)));
                if (w.left < 0.45 && !w.poured) { w.poured = true; for (let i = 0; i < 90; i++) { const t = 0.5; sparks.add(night.window.x, night.window.y + 1, night.window.z, (w.x + rnd(-0.8, 0.8) - night.window.x) / t, rnd(-1, 1.5) - (night.window.y + 1) / t + 0.5 * 9 * t, (w.z + rnd(-0.8, 0.8) - night.window.z) / t, rnd(0.6, 1), 0.022, colorOf('#4fb0ff', 0.8), 0, 9); } }
                if (w.left < 0 && !w.fell) {
                    w.fell = true; hear('splash');
                    for (let i = 0; i < 80; i++) { const a = rnd(0, TAU), v = rnd(0.5, 3); sparks.add(w.x, 0.1, w.z, Math.cos(a) * v, rnd(1, 4), Math.sin(a) * v, rnd(0.4, 0.8), 0.02, colorOf('#6fc0ff', 0.8), 0.4, 9); }
                    const hit = Math.hypot(me.x - w.x, me.z - w.z) < 1.35;
                    if (hit) { night.off = 2.6; me.jex.w = 0; hear('out'); }
                    tell(hit ? 'wet' : 'dry');
                }
                if (w.left < -0.6) { night.wet = null; wet.visible = false; night.dousing = 15; }
            }
            // Water of the fountain, steam of the soup
            if (night.place.jet && Math.random() < dt * 40) { const j = night.place.jet; for (let i = 0; i < 2; i++) { const a = rnd(0, TAU); sparks.add(j[0], j[1], j[2], Math.cos(a) * 0.55, rnd(1.4, 2), Math.sin(a) * 0.55, 0.75, 0.012, [0.25, 0.55, 0.75], 0, 7); } }
        }

        function moveFlights(dt) {
            night.flights = night.flights.filter(function (f) {
                f.vy -= 8.6 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt;
                const jex = f.jex;
                jex.ball.material = hotWool; jex.ball.position.set(f.x, f.y, f.z); jex.ball.scale.setScalar(0.075); jex.at.set(f.x, f.y, f.z);
                jex.flame.visible = false;
                for (let i = 0; i < 4; i++) sparks.add(f.x, f.y, f.z, rnd(-0.7, 0.7), rnd(-1.6, 0.4), rnd(-0.7, 0.7), rnd(0.35, 0.8), 0.014, Math.random() < 0.5 ? jex.tint : jex.second, 1, 4);
                if (f.vy > 0.6) return true;
                burst(f);
                jex.free();
                return false;
            });
        }

        // The circle: everybody turns the jex together
        function meeting(dt) {
            const at = night.place.meeting;
            if (night.state === 'gather' && near(me, at) < at.r * 0.95) {
                night.state = 'together';
                night.time = 0;
                input.goal = null;
                // Small ones in front, tall ones behind, all looking to the south
                const list = night.friends.slice().sort(function (a, b) { return a.age - b.age; }), n = list.length;
                const tall = W / H < 0.8, first2 = tall ? 1.12 : 1.55, wide = tall ? 0.5 : 1.05, deep = tall ? 1.0 : 0.55;
                list.forEach(function (friend, i) { const s = i % 2 ? 1 : -1, row = Math.floor(i / 2); friend.state = 'ring'; friend.slot = { x: at.x + s * (first2 + row * wide), z: at.z + 0.35 - row * deep, turn: -s * 0.16 }; if (n % 2 && i === n - 1) friend.slot = { x: at.x + 0.05, z: at.z - 2.1, turn: 0 }; });
                tell('together');
            }
            if (night.state === 'together') {
                const dx = at.x - me.x, dz = at.z + 0.75 - me.z, l = Math.hypot(dx, dz);
                if (l > 0.08) { me.x += dx * Math.min(1, dt * 3); me.z += dz * Math.min(1, dt * 3); }
                if (night.time > 0.6) face(me, 0, dt, 6);
                night.full = clamp(night.full + dt * (me.jex.fast > 0.15 ? 0.06 + me.jex.fast * 0.17 : -0.02), 0, 1);
                circle.material.uniforms.uDone.value = night.full;
                tell('full', night.full);
                if (night.full >= 1) { night.state = 'show'; night.time = 0; column.visible = false; tell('show'); hear('party'); }
            }
            if (night.state === 'show') {
                // The jex go up one after the other, then more fireworks
                const order = [me].concat(night.friends), i = Math.floor(night.time / 0.28), shapes = art.shapes;
                if (i > night.shown && night.shown < order.length) { const kid = order[night.shown++]; kid.threw = true; throwJex(kid, rnd(0.6, 1), pick(shapes)); }
                if (night.time > 3.2 && night.rockets < (options.calm ? 4 : 9) && night.time > 3.2 + night.rockets * 0.42) { night.rockets++; const fake = newJex(); paintJex(fake, FIRE[pick(Object.keys(FIRE))]); fake.burning = true; fake.string.visible = fake.wheel.visible = fake.flame.visible = false; night.flights.push({ jex: fake, x: at.x + rnd(-5, 5), y: 0.5, z: at.z - rnd(1, 4), vx: rnd(-0.6, 0.6), vy: rnd(9, 11), vz: rnd(-1, 0), strength: rnd(0.6, 1), mine: false, shape: pick(shapes) }); }
                me.cheer = night.time > 0.6 ? 0.1 : 0;
                me.face = 'laugh';
                if (me.jump <= 0 && night.time > 0.6 && Math.random() < dt * 3) me.jump = 1;
                if (night.time > 9) { night.state = 'end'; me.cheer = 0; tell('end', state()); }
            }
        }

        /* ---------- Camera ---------- */
        const wantAt = V(), wantLook = V(), first = V(), firstLook = V();
        // In front of the circle, as far as the walls allow
        function stage(out, sway, back, high) {
            const at = night.place.meeting;
            if (at.high) back = Math.min(back, 7.6);
            out.set(at.x + Math.sin(sway) * back, at.high || high, at.z + Math.cos(sway) * back);
            const free = clear(at.x, 1.6, at.z, out.x, out.y, out.z);
            if (free < 1) out.lerpVectors(first.set(at.x, 1.6, at.z), out, Math.max(0.35, free - 0.04));
            return out;
        }
        function moveCamera(dt) {
            const tall = W / H < 0.8, spin = me.jex.spin, at = night.place.meeting;
            let quick = 7;
            if (night.state === 'together' || night.state === 'show' || night.state === 'end') {
                const up = night.state === 'together' ? 0 : smooth(0, 1.6, night.time);
                stage(wantAt, Math.sin(night.time * 0.35) * 0.3, (tall ? 9.4 : 7.6) + up * 1.6, lerp(2.3, 1.6, up));
                wantLook.set(at.x, lerp(1.4, tall ? 4.4 : 2.7, up), at.z);
                quick = 2.6;
                cam.yaw = Math.PI;
            } else {
                const flying = night.flights.some(function (f) { return f.mine; }) || night.flash && night.flash.mine;
                cam.sky += ((flying ? 1 : 0) - cam.sky) * (1 - Math.exp(-dt * (flying ? 3.4 : 2)));
                const grown = clamp(((me.look.age || 9) - 5) / 8, 0, 1), back = (lerp(tall ? 4.9 : 4.2, tall ? 6.4 : 5.2, spin) + cam.sky * 1.9) * lerp(0.9, 1.06, grown), high = lerp(1.95, 1.75, spin) + grown * 0.2, ahead = lerp(2.4, 0.9, spin) * smooth(0.1, 0.8, cam.room);
                wantLook.set(me.x + Math.sin(cam.yaw) * ahead, me.person.height * lerp(1.02, 1.12, spin) + cam.sky * (tall ? 1.9 : 2.5), me.z + Math.cos(cam.yaw) * ahead);
                wantAt.set(me.x - Math.sin(cam.yaw) * back, high, me.z - Math.cos(cam.yaw) * back);
                const free = clear(me.x, 1.5, me.z, wantAt.x, wantAt.y, wantAt.z);
                cam.room += (free - cam.room) * Math.min(1, dt * 6);
                if (free < 1) {
                    // A wall behind: the camera comes closer and turns to the side where there is more room
                    const k = Math.max(0.2, free - 0.07), see = function (turn) { return clear(me.x, 1.5, me.z, me.x - Math.sin(cam.yaw + turn) * back, high, me.z - Math.cos(cam.yaw + turn) * back); };
                    wantAt.set(lerp(me.x, wantAt.x, k), lerp(high + 0.55, high, k), lerp(me.z, wantAt.z, k));
                    quick = 13;
                    if (free < 0.72 && night.state !== 'wait' && night.state !== 'intro') { const left = see(-0.55), right = see(0.55); if (Math.max(left, right) > free + 0.12) cam.yaw += (right > left ? 1 : -1) * dt * 1.1; }
                }
                // Never through the low roof of a passage
                night.place.veils.forEach(function (v) { if (v[5] > 0 && wantAt.x > v[0] - 0.2 && wantAt.x < v[2] + 0.2 && wantAt.z > v[1] - 0.2 && wantAt.z < v[3] + 0.2) wantAt.y = Math.min(wantAt.y, v[5] - 0.25); });
                if (night.state === 'wait') { // Behind the card: a slow look at the place
                    const a = Math.sin(time * 0.12) * 0.5; wantAt.set(me.x + Math.sin(a) * 1.4, 3.1, me.z + 1.2); wantLook.set(me.x + Math.sin(a) * 2, 2.4, me.z - 9); quick = 60;
                }
                if (night.state === 'intro') {
                    // From the fist that holds the string to the whole street
                    const t = smooth(1.3, 3, night.time), jex = me.jex, close = lerp(0.62, 0.85, smooth(0, 1.3, night.time));
                    first.copy(jex.hand).add(temp.set(close * 0.9, 0.12, -close * 0.42));
                    firstLook.copy(jex.hand).lerp(jex.at, 0.42);
                    wantAt.lerpVectors(first, wantAt, t); wantLook.lerpVectors(firstLook, wantLook, t); quick = 60;
                    if (night.time > 3.05) { night.state = 'play'; tell('ready'); }
                }
            }
            const k = 1 - Math.exp(-dt * quick);
            if (!cam.set) { cam.at.copy(wantAt); cam.look.copy(wantLook); cam.set = true; }
            cam.at.lerp(wantAt, k); cam.look.lerp(wantLook, 1 - Math.exp(-dt * Math.max(quick, 9)));
            cam.shake *= Math.exp(-dt * 7);
            camera.position.copy(cam.at);
            if (!options.calm) camera.position.y += Math.sin(time * 60) * cam.shake * 0.4;
            camera.lookAt(cam.look);
            camera.updateMatrixWorld();
            cam.x.setFromMatrixColumn(camera.matrixWorld, 0); cam.y.setFromMatrixColumn(camera.matrixWorld, 1); cam.away.setFromMatrixColumn(camera.matrixWorld, 2).negate();
        }

        function tick(dt) {
            time += dt;
            night.time += dt;
            movePlayer(dt);
            moveCamera(dt);
            me.face = night.off > 0 ? 'wow' : night.state === 'show' ? 'laugh' : '';
            showKid(me, dt);
            moveFriends(dt);
            moveStreet(dt);
            if (night.state === 'play') touchAll(dt);
            else if (night.state === 'gather') touchAll(dt);
            meeting(dt);
            moveFlights(dt);
            sparks.tick(dt);
            if (me.jex.fast || me.jex.w) hear('fizz', POWER(), me.jex.a);

            // Where to go: the nearest child who waits, or the circle
            let goal = null, best = 1e9;
            measure();
            const steps = function (at) { const cell = openNear(at), d = cell < 0 || !night.far ? 1e9 : night.far[cell] * SIDE; return d > 1e6 ? near(at, me) : Math.max(d, near(at, me)); };
            if (night.state === 'play') night.friends.forEach(function (friend) { if (friend.state === 'wait') { const d = steps(friend); if (d < best) { best = d; goal = friend; } } });
            if (night.state === 'gather') { goal = night.place.meeting; best = steps(goal); }
            arrow.visible = !!goal && best > 4.6;
            if (arrow.visible) { const next = wayTo(goal), a = Math.atan2(next.x - me.x, next.z - me.z); arrow.yaw = arrow.yaw === undefined ? a : arrow.yaw + wrap(a - arrow.yaw) * Math.min(1, dt * 7); }
            if (arrow.visible) { const a = arrow.yaw, r = 0.95 + Math.sin(time * 5) * 0.07; arrow.position.set(me.x + Math.sin(a) * r, 0.05, me.z + Math.cos(a) * r); arrow.rotation.y = a; arrow.scale.setScalar(0.95); }
            circle.material.uniforms.uTime.value = halos.material.uniforms.uTime.value = time;

            // Lights
            const jex = me.jex, power = POWER(), on = !jex.away && night.off <= 0;
            // Between the child and the camera, so that the light falls on the face
            fire.position.copy(jex.hand).lerp(jex.at, 0.45).addScaledVector(cam.away, -0.85 - jex.spin * 0.35);
            fire.position.y = Math.max(0.5, fire.position.y);
            fire.color.set(jex.shown && night.rainbow > 0 ? jex.shown[1] : jex.colors[1]).lerp(PALE, 0.38);
            fire.intensity = on ? (0.8 + power * 11) * (0.88 + 0.12 * Math.sin(time * 31) * Math.sin(time * 17)) : 0;
            if (night.flash) { const f = night.flash; f.left -= dt * 0.8; if (f.left > 0 && power < 0.4) { fire.position.set(f.x, Math.min(f.y, 6.5), f.z); fire.color.set(f.color); fire.intensity = 60 * f.left * f.left; } if (f.left <= 0) night.flash = null; }
            let change = false;
            night.lanterns.forEach(function (lantern, i) {
                if (lantern.on && lantern.glow < 1) { lantern.glow = Math.min(1, lantern.glow + dt * 1.6); if (lantern.glow >= 1) change = true; night.glasses.setColorAt(i, new T.Color('#4a55a8').lerp(new T.Color(lantern.color), lantern.glow)); night.glasses.instanceColor.needsUpdate = true; }
                const swing = Math.sin(time * 1.3 + lantern.swing) * 0.05;
                matrix.makeRotationZ(swing).setPosition(lantern.x + swing * 0.3, lantern.y, lantern.z);
                night.frames.setMatrixAt(i, matrix); night.glasses.setMatrixAt(i, matrix);
                const shy = 0.16 + 0.1 * Math.sin(time * 3 + lantern.swing), c = lantern.on ? colorOf(lantern.color, 0.3 + 0.42 * lantern.glow) : [shy * 0.55, shy * 0.65, shy];
                setHalo(lantern.halo, lantern.x, lantern.y, lantern.z, lantern.on ? 0.95 : 0.5, c);
            });
            night.frames.instanceMatrix.needsUpdate = night.glasses.instanceMatrix.needsUpdate = true;
            if (change) paintSet();
            mapCtx.globalCompositeOperation = 'copy';
            mapCtx.globalAlpha = 1;
            mapCtx.drawImage(fixed, 0, 0);
            mapCtx.globalCompositeOperation = 'lighter';
            night.lanterns.forEach(function (lantern) { if (lantern.on && lantern.glow < 1) shine(mapCtx, lantern.x, lantern.z, 5.4 * lantern.glow, '#ffb95e', 0.85 * lantern.glow); });
            night.friends.forEach(function (friend) { if (friend.jex.burning && !friend.jex.away) shine(mapCtx, friend.x, friend.z, 2 + friend.jex.fast * 2.4, friend.jex.colors[2], 0.22 + friend.jex.fast * 0.45 * (0.85 + 0.15 * Math.sin(time * 27 + friend.seed))); });
            if (night.cat) shine(mapCtx, night.catty.x, night.catty.z, 2.6, '#ffb95e', 0.6);
            if (circle.visible) shine(mapCtx, circle.position.x, circle.position.z, 4.4, '#ffb52e', 0.5);
            lightTexture.needsUpdate = true;
            moon.target.position.set(me.x, 0, me.z - 3);
            moon.position.set(me.x + 9, 24, me.z + 10);
            night.place.sky.group.position.set(camera.position.x, 0, camera.position.z);
            night.place.sky.tick(time, dots * Math.max(1, H / 800));
        }
        const matrix = new T.Matrix4(), PALE = new T.Color('#ffe6c4');
        function draw() { renderer.render(scene, camera); }

        function resize() {
            const w = canvas.clientWidth, h = canvas.clientHeight;
            if (!w || !h) return;
            W = w; H = h;
            const most = [1.5e6, 2.1e6, 3.4e6][quality], ratio = Math.min(dots, Math.sqrt(most / (w * h)));
            renderer.setPixelRatio(ratio);
            renderer.setSize(w, h, false);
            camera.aspect = w / h;
            camera.fov = w / h < 0.8 ? 62 : w / h > 1.9 ? 44 : 50;
            camera.updateProjectionMatrix();
            sparks.view.value.set(w * ratio, h * ratio);
            if (paused && night) draw();
        }
        function watchSpeed(ms) {
            // Half a second too slow, again and again: fewer dots, then no shadows
            slowness = slowness * 0.96 + (ms > 27 ? 1 : 0) * 0.04;
            if (slowness < 0.62 || night.time < 2) return;
            slowness = 0;
            if (quality > 0) quality--; else if (dots > 1) dots = Math.max(1, dots - 0.35); else if (renderer.shadowMap.enabled && moon.castShadow) moon.castShadow = false; else return;
            if (quality === 0) moon.castShadow = false;
            resize();
        }
        function loop(now) {
            frame = 0;
            if (paused || stopped || !night) return;
            const ms = last ? now - last : 16;
            last = now;
            let dt = Math.min(0.09, ms / 1000);
            watchSpeed(ms);
            while (dt > 0) { const step = Math.min(dt, 1 / 30); tick(step); dt -= step; }
            draw();
            run();
        }
        function run() { if (!frame && !paused && !stopped) frame = requestAnimationFrame(loop); }
        function pause(on) { paused = on; last = 0; if (on) { hear('fizz', 0, 0); input.stick = input.circle = null; input.keys = {}; } else run(); }
        function stop() {
            stopped = true;
            if (frame) cancelAnimationFrame(frame);
            hear('fizz', 0, 0);
            clearNight();
            if (me) dropKid(me);
            me = null;
            renderer.dispose();
            if (renderer.forceContextLoss) renderer.forceContextLoss();
        }
        const state = function () { return { place: level.place, friends: night.friends.length, joined: night.joined, lanterns: night.lanterns.length, lit: night.lit, cat: night.cat, won: night.state === 'show' || night.state === 'end', found: night.found.slice(), now: night.state }; };

        /* ---------- Pictures ---------- */
        function shoot(target, w, h, view) {
            const size = [W, H, renderer.getPixelRatio(), camera.aspect, camera.fov];
            renderer.setPixelRatio(1);
            renderer.setSize(w, h, false);
            camera.aspect = w / h;
            camera.updateProjectionMatrix();
            sparks.view.value.set(w, h);
            view();
            const c = target.getContext('2d');
            c.drawImage(canvas, 0, 0, w, h, 0, 0, w, h);
            renderer.setPixelRatio(size[2]);
            renderer.setSize(size[0], size[1], false);
            camera.aspect = size[3]; camera.fov = size[4];
            camera.updateProjectionMatrix();
            sparks.view.value.set(size[0] * size[2], size[1] * size[2]);
        }
        // The child of the choice card, alone, with the burning jex in the hand
        const studio = new T.Scene();
        studio.background = new T.Color('#36439e');
        studio.add(new T.HemisphereLight('#cfd6ff', '#a88a90', 2.5));
        const lampA = new T.DirectionalLight('#ffe9c8', 2.6), lampB = new T.PointLight('#ffa64a', 2.6, 4, 1.2);
        lampA.position.set(1.5, 3, 4);
        studio.add(lampA, lampB);
        function portrait(target, who, age) {
            const kid = newKid(heroLook(who, age), 0, 0, 0.12), kept = [cam.x.clone(), cam.y.clone(), cam.away.clone(), camera.position.clone(), camera.quaternion.clone()], jex = kid.jex, was = night;
            studio.add(kid.person.root, jex.group);
            jex.burning = true;
            paintJex(jex, FIRE[level.color] || FIRE.gold);
            kid.sway = 0;
            shoot(target, target.width, target.height, function () {
                camera.fov = 24;
                camera.updateProjectionMatrix();
                // A child of 13 is still taller than one of 5, but both fill the picture
                const tall = 0.5 + 0.74 * kid.person.height, mid = kid.person.height / 2 + 0.02;
                camera.position.set(-0.1, mid + 0.14, tall * 2.352);
                camera.lookAt(-0.04, mid, 0);
                camera.updateMatrixWorld();
                cam.x.setFromMatrixColumn(camera.matrixWorld, 0); cam.y.setFromMatrixColumn(camera.matrixWorld, 1); cam.away.setFromMatrixColumn(camera.matrixWorld, 2).negate();
                kid.move.wave = 1;
                for (let i = 0; i < 40; i++) showKid(kid, 1 / 30);
                lampB.position.copy(jex.at); lampB.position.z += 0.3;
                const env = lightUniform.value;
                renderer.render(studio, camera);
                lightUniform.value = env;
            });
            studio.remove(kid.person.root, jex.group);
            dropKid(kid);
            camera.position.copy(kept[3]); camera.quaternion.copy(kept[4]); camera.updateMatrixWorld();
            cam.x.copy(kept[0]); cam.y.copy(kept[1]); cam.away.copy(kept[2]);
            night = was;
            draw();
        }
        // Everybody together with the wheels of fire: the souvenir of the night. below: room kept for the text.
        // tall and half (metres on each side of the circle) serve only to make the pictures of the site
        function photo(target, w, below, tall, half) {
            const h = tall || Math.round(w * 0.98), at = night.place.meeting;
            target.width = w; target.height = h + below;
            const all = [me].concat(night.friends), kept = cam.yaw;
            shoot(target, w, h, function () {
                stage(camera.position, 0.05, 7.4, 2);
                // Wide enough for the last child on each side
                camera.fov = clamp(Math.atan((half || 4.35) * h / w / Math.max(3, camera.position.z - at.z)) * 360 / Math.PI, 30, 84);
                camera.updateProjectionMatrix();
                camera.lookAt(at.x, tall ? 2.0 : 2.5, at.z);
                camera.updateMatrixWorld();
                cam.x.setFromMatrixColumn(camera.matrixWorld, 0); cam.y.setFromMatrixColumn(camera.matrixWorld, 1); cam.away.setFromMatrixColumn(camera.matrixWorld, 2).negate();
                all.forEach(function (kid, i) { kid.jump = kid.hop = kid.cheer = 0; kid.vx = kid.vz = 0; kid.jex.away = 0; kid.jex.burning = true; kid.jex.way = i % 2 ? 1 : -1; kid.jex.w = kid.jex.way * 15; kid.jex.spin = 1; kid.jex.a = i * 1.7; kid.face = i % 3 === 1 ? 'smile' : 'laugh'; if (kid.slot) { kid.x = kid.slot.x; kid.z = kid.slot.z; kid.yaw = kid.slot.turn; } });
                sparks.clear();
                if (!tall) [[-2.1, 5.3, 'moon', 'gold'], [2.2, 5.5, pick(night.found.length ? night.found : ['zellige', 'fanous', 'teapot']), 'pink']].forEach(function (item) { const fake = newJex(); paintJex(fake, FIRE[item[3]]); burst({ jex: fake, x: at.x + item[0], y: item[1], z: at.z - 1, strength: 0, mine: false, shape: item[2] }); fake.free(); });
                for (let i = 0; i < 24; i++) { all.forEach(function (kid) { turnJex(kid, 15, 1 / 40); showKid(kid, 1 / 40); }); sparks.tick(1 / 40); }
                night.friends.forEach(function (friend) { friend.bubble.mesh.visible = false; });
                circle.visible = column.visible = arrow.visible = false;
                fire.position.copy(me.jex.at); fire.intensity = 18;
                draw();
            });
            cam.yaw = kept;
        }
        return {
            play: play, dress: function (who, age) { dress(who, age); cam.set = false; }, start: start, portrait: portrait, down: down, move: move, up: up, key: key, pause: pause, resize: resize, stop: stop, photo: photo, state: state,
            // Where the thumb is, to draw the stick on the screen
            stick: function () { return input.stick; },
            // For the tests: time without waiting, and the things of the street
            step: function (seconds, shown) { for (let t = 0; t < seconds; t += 1 / 30) if (night) tick(1 / 30); if (shown !== false) draw(); }, look: function () { return { night: night, me: me, cam: cam, camera: camera, input: input, info: renderer.info, quality: quality, dots: dots, scene: scene, push: push, join: join }; }, join: join
        };
    };
    window.RamadanVillage.places = Object.keys(LEVELS);
}());
