/* The people of the Ramadan sparks game, drawn as cartoons: the boy or the girl who plays, the little ones who watch, the nafar, the neighbour, the cat.
   Their clothes follow the town (WARDROBE). Everybody stands on y = 0; a child is about 150 high.
   RamadanGamePeople.cast() gives { figure, nafar, neighbour, cat, clear }. Clothes and heads are painted once by night and once by firelight, then mixed.
   The olive game (js/olive-game-art.js) uses them too, with arms that hold something in real hands (arms and hold of figure, hand). */
(function () {
    'use strict';

    const art = window.RamadanGameArt, mix = art.mix, TAU = Math.PI * 2, INK = '#1d1233', HEAD = -118;
    const GOLD = '#f0b93a', SILVER = '#dfe5ee', RED = '#c22f2c', STRAW = '#ecc873', HAIR = '#2a1710';
    const SKINS = ['#e0a273', '#c98454', '#eab78c', '#a8683f', '#d99466', '#b97648'];

    /* ---------- What people wear in each town ----------
       robe: cut of the clothes; colors: the player first, then the others in the street; trim: braid and embroidery; print: pattern;
       over: cape or shawl; belt; hat: [kind, colour, second colour]; shoes: [kind, colour]; neck: necklace, scarf or brooches */
    const babouche = function (color) { return ['babouche', color || '#f3c24a']; };
    const WARDROBE = {
        casablanca: {
            boy: { robe: 'hoodie', colors: ['#e5533a', '#2f7f9e', '#f0a92c'], trim: '#ffffff', legs: '#35508f', hat: ['cap', '#23306b', '#ffffff'], shoes: ['sneaker', '#ffffff'] },
            girl: { robe: 'hoodie', colors: ['#8d5bd6', '#e8609a', '#2f9a8a'], trim: '#ffe08a', legs: '#35508f', hat: ['ribbon', '#ffcf4a'], shoes: ['sneaker', '#ffd9ea'] }
        },
        rabat: {
            boy: { robe: 'jabador', colors: ['#f4ead2', '#b9d3e6', '#e8c9a0'], trim: GOLD, hat: ['tarbouche', RED], shoes: babouche() },
            girl: { robe: 'kaftan', colors: ['#2b8fae', '#d0567c', '#e0a02d'], trim: GOLD, belt: GOLD, hat: ['tiara', GOLD, '#e5533a'], shoes: babouche() }
        },
        meknes: {
            boy: { robe: 'djellaba', colors: ['#6f8f3f', '#c8a26a', '#8a4a2c'], trim: '#f6e7b8', hat: ['taguia', '#fbf3df', '#2c8a63'], shoes: babouche() },
            girl: { robe: 'kaftan', colors: ['#1f8a5e', '#b8452f', '#7a4fb0'], trim: '#ffb04a', print: ['brocade', '#ffb04a'], belt: '#ffb04a', hat: ['scarfband', '#ffb04a', '#c8452f'], shoes: babouche('#c8452f') }
        },
        volubilis: {
            boy: { robe: 'djellaba', colors: ['#a8764a', '#7f8f5a', '#c9a06a'], trim: '#5a3820', print: ['lines', '#6f4a2c'], hat: ['straw', STRAW, '#a8542a'], shoes: babouche() },
            girl: { robe: 'dress', colors: ['#e8a72c', '#d8613c', '#6aa06a'], trim: '#c8452f', print: ['flowers', '#c8452f'], belt: '#2c8a63', hat: ['scarf', '#e5533a', '#ffe08a'], shoes: babouche('#c8452f') }
        },
        fes: {
            boy: { robe: 'djellaba', colors: ['#f8f2e2', '#e3d3ae', '#b8cfe0'], trim: '#c9a24a', hat: ['tarbouche', RED], shoes: babouche() },
            girl: { robe: 'kaftan', colors: ['#2f56c4', '#c23f63', '#2c8a63'], trim: GOLD, print: ['brocade', GOLD], belt: GOLD, hat: ['tiara', GOLD, '#2fbf8a'], shoes: babouche() }
        },
        ifrane: {
            boy: { robe: 'djellaba', colors: ['#8a5f45', '#5f6f8a', '#7a7a5a'], trim: '#f1e6cf', print: ['wide', '#6b4630'], hat: ['bonnet', '#d8432f', '#ffffff'], neck: ['muffler', '#f1e6cf', '#d8432f'], shoes: ['boot', '#5a3820'] },
            girl: { robe: 'dress', colors: ['#d8432f', '#3f7fc0', '#e8a72c'], trim: '#ffffff', over: ['handira', '#fbf5e6', '#c8452f'], hat: ['bonnet', '#ffffff', '#3f9dff'], shoes: ['boot', '#7a4a2c'] }
        },
        oujda: {
            boy: { robe: 'gandoura', colors: ['#fbf6ea', '#d9c7a2', '#bcd0c4'], trim: '#c8452f', belt: '#c8452f', hat: ['turban', '#fff6de', '#e0a02d'], shoes: babouche('#c8452f') },
            girl: { robe: 'blouza', colors: ['#f08fb4', '#8fc7e8', '#c9a4ea'], trim: '#fff4fa', print: ['lace', '#fff4fa'], belt: GOLD, neck: ['pearls', '#fff4fa'], hat: ['scarfband', '#fff4fa', GOLD], shoes: babouche('#fff0c8') }
        },
        'al-hoceima': {
            boy: { robe: 'djellaba', colors: ['#7fa07a', '#b98a5a', '#6f8fae'], trim: '#fbf3df', hat: ['turban', '#fbf3df', '#c9a24a'], shoes: babouche() },
            girl: { robe: 'dress', colors: ['#1fa7a0', '#e8609a', '#f0a92c'], trim: '#ffe08a', print: ['hem', '#ffe08a'], belt: SILVER, hat: ['scarf', '#d8432f', '#ffe08a'], shoes: babouche('#d8432f') }
        },
        chefchaouen: {
            boy: { robe: 'djellaba', colors: ['#96643c', '#5f86b8', '#c9a06a'], trim: '#f4e4c0', print: ['lines', '#7b4e2c'], hat: ['pompoms', STRAW, '#2f62c8'], shoes: babouche() },
            girl: { robe: 'mendil', colors: ['#fdf7ea', '#a9d2f0', '#ffd9a0'], trim: '#2f62c8', hat: ['pompoms', STRAW, '#2f62c8'], shoes: babouche('#c8452f') }
        },
        tetouan: {
            boy: { robe: 'jabador', colors: ['#2f9a6a', '#f4ead2', '#b8452f'], trim: GOLD, hat: ['taguia', '#ffffff', GOLD], shoes: babouche() },
            girl: { robe: 'kaftan', colors: ['#7a35a0', '#b8452f', '#1f7a8a'], trim: GOLD, print: ['hem', GOLD], belt: GOLD, hat: ['scarfband', '#ffd0e0', GOLD], neck: ['pearls', '#ffffff'], shoes: babouche() }
        },
        tangier: {
            boy: { robe: 'djellaba', colors: ['#a9cfe8', '#f4ead2', '#8fb08a'], trim: '#2f62a8', print: ['lines', '#7fb0d2'], hat: ['tarbouche', RED], shoes: babouche() },
            girl: { robe: 'mendil', colors: ['#2f7fb8', '#f08a5a', '#fdf7ea'], trim: '#ffe08a', hat: ['pompoms', STRAW, '#c8452f'], shoes: babouche() }
        },
        asilah: {
            boy: { robe: 'jabador', colors: ['#fdfaf0', '#d9ecf4', '#fbe3c4'], trim: '#2f9ad0', print: ['splash'], hat: ['straw', STRAW, '#2f9ad0'], shoes: babouche('#2f9ad0') },
            girl: { robe: 'dress', colors: ['#fdfaf0', '#ffe3ee', '#dff2e4'], trim: '#ff7a5a', print: ['splash'], belt: '#2fb0a0', hat: ['ribbon', '#ff7a5a'], shoes: babouche('#ff7a5a') }
        },
        merzouga: {
            boy: { robe: 'gandoura', colors: ['#2f58d0', '#f4ead2', '#d9882e'], trim: '#ffe08a', hat: ['cheche', '#f58a22', '#c8641a'], shoes: ['sandal', '#8a5a2c'] },
            girl: { robe: 'dress', colors: ['#2b2350', '#4a2360', '#1f3a6a'], trim: '#ff8a3c', print: ['hem', '#ff8a3c'], belt: '#e8417a', hat: ['veil', '#2b2350', 'mixed'], neck: ['beads', '#ffb52e'], shoes: ['sandal', '#8a5a2c'] }
        },
        tinghir: {
            boy: { robe: 'gandoura', colors: ['#fdf7ea', '#9fc0d8', '#d8b078'], trim: '#c9762e', hat: ['cheche', '#f2cc3c', '#c99a1e'], shoes: babouche() },
            girl: { robe: 'dress', colors: ['#b8332f', '#5a3f9a', '#1f7a6a'], trim: '#ffe08a', print: ['bands', '#ffe08a'], belt: '#f0a92c', over: ['shawl', '#3a2f5a', '#f0a92c'], hat: ['band', '#d8432f', SILVER], shoes: babouche('#c8452f') }
        },
        kelaa: {
            boy: { robe: 'gandoura', colors: ['#f7cdd6', '#fdf7ea', '#c9d8a0'], trim: '#d0466f', hat: ['turban', '#ffffff', '#f3b3c4'], shoes: babouche() },
            girl: { robe: 'dress', colors: ['#ec5f92', '#ff9d7a', '#b86ad0'], trim: '#ffe6ef', print: ['flowers', '#ffe6ef'], belt: '#4f9a4a', hat: ['roses', '#ff7fae', '#4f9a4a'], shoes: babouche('#ffd0de') }
        },
        ouarzazate: {
            boy: { robe: 'gandoura', colors: ['#fdf7ea', '#e3c79a', '#b8cfe0'], trim: '#c8641a', over: ['akhnif', '#3b2620', '#f0702a'], hat: ['turban', '#ffffff', '#e0d2b8'], shoes: babouche() },
            girl: { robe: 'dress', colors: ['#fdf7ea', '#ffd98a', '#f7c4b0'], trim: '#c8452f', print: ['hem', '#c8452f'], belt: 'mixed', hat: ['band', '#c8452f', SILVER], neck: ['beads', '#f0a92c'], shoes: babouche('#c8452f') }
        },
        'ait-ben-haddou': {
            boy: { robe: 'gandoura', colors: ['#e2933a', '#fdf7ea', '#a8542a'], trim: '#fff0c8', hat: ['cheche', '#2f78d0', '#1f55a0'], shoes: ['sandal', '#7a4a2c'] },
            girl: { robe: 'dress', colors: ['#e0632c', '#b8334f', '#2f8a8a'], trim: '#ffe08a', belt: '#5a2f8a', over: ['shawl', '#f7c83c', '#c8332f'], hat: ['scarf', '#f7c83c', '#c8332f'], shoes: babouche() }
        },
        ouzoud: {
            boy: { robe: 'djellaba', colors: ['#d9a95f', '#8fae7a', '#b98a6a'], trim: '#7a4a2c', print: ['wide', '#a8743a'], hat: ['bonnet', '#2f9a7a', '#ffe08a'], shoes: babouche() },
            girl: { robe: 'dress', colors: ['#2f9a5a', '#e8609a', '#e0a02d'], trim: '#ffe08a', belt: '#d8432f', over: ['handira', '#fbf5e6', '#2f62a8'], hat: ['scarf', '#ff8a3c', '#ffffff'], shoes: babouche('#c8452f') }
        },
        imlil: {
            boy: { robe: 'djellaba', colors: ['#6f7f96', '#9a7a5a', '#5a7a6a'], trim: '#f1e6cf', print: ['wide', '#56647a'], hat: ['bonnet', '#2f62c8', '#ffffff'], shoes: ['boot', '#5a3820'] },
            girl: { robe: 'dress', colors: ['#d63f86', '#2fa0a8', '#e8a72c'], trim: '#ffe08a', print: ['flowers', '#ffe08a'], belt: '#2f62c8', over: ['shawl', '#fbf5e6', '#c8332f'], hat: ['scarf', '#ffd04a', '#d63f86'], shoes: ['boot', '#7a4a2c'] }
        },
        taroudant: {
            boy: { robe: 'djellaba', colors: ['#fbf1d8', '#c8d0b0', '#e0b88a'], trim: '#a8542a', hat: ['taguia', '#c8452f', '#ffe08a'], shoes: babouche() },
            girl: { robe: 'dress', colors: ['#2f5fc4', '#c8452f', '#2f9a7a'], trim: SILVER, print: ['hem', '#ffe08a'], belt: '#f0a92c', hat: ['band', '#f0a92c', SILVER], neck: ['beads', '#ff7a3c'], shoes: babouche() }
        },
        tafraout: {
            boy: { robe: 'gandoura', colors: ['#f0e6cc', '#e8b8b0', '#a9c0c8'], trim: '#b8452f', hat: ['turban', '#f7b9c6', '#d98a9c'], shoes: babouche() },
            girl: { robe: 'dress', colors: ['#28212e', '#4a2340', '#23364a'], trim: '#ff5a4a', print: ['braid'], belt: '#d8432f', hat: ['scarf', '#28212e', '#ff5a4a'], neck: ['brooches', SILVER], shoes: babouche('#e0392f') }
        },
        tiznit: {
            boy: { robe: 'jabador', colors: ['#28a8b0', '#f4ead2', '#5f78b8'], trim: SILVER, hat: ['taguia', '#ffffff', '#28a8b0'], shoes: babouche() },
            girl: { robe: 'dress', colors: ['#fdf7ea', '#b8dfe4', '#ffcfa8'], trim: '#c8332f', print: ['hem', '#c8332f'], belt: '#c8332f', hat: ['band', '#c8332f', SILVER], neck: ['brooches', SILVER], shoes: babouche('#c8332f') }
        },
        'sidi-ifni': {
            boy: { robe: 'daraa', colors: ['#fbf8ee', '#8fc0e8', '#e3cfa0'], trim: '#d9a62c', hat: ['cheche', '#3a3f55', '#23273a'], shoes: ['sandal', '#7a4a2c'] },
            girl: { robe: 'melhfa', colors: ['#ff9a3c', '#e8508a', '#3fb0a0'], trim: '#ffe08a', shoes: ['sandal', '#8a5a2c'] }
        },
        laayoune: {
            boy: { robe: 'daraa', colors: ['#62b2ee', '#fbf8ee', '#3f68c0'], trim: '#ffd04a', hat: ['cheche', '#2a2f48', '#181c30'], shoes: ['sandal', '#7a4a2c'] },
            girl: { robe: 'melhfa', colors: ['#d0489a', '#7a5ad0', '#f08a3c'], trim: '#ffd0f0', shoes: ['sandal', '#8a5a2c'] }
        },
        dakhla: {
            boy: { robe: 'daraa', colors: ['#2a5fd0', '#62b2ee', '#fbf8ee'], trim: '#ffd04a', hat: ['cheche', '#fbf8ee', '#cfd6e6'], shoes: ['sandal', '#7a4a2c'] },
            girl: { robe: 'melhfa', colors: ['#22b8b4', '#ff7a6a', '#8a68e0'], trim: '#d8fff6', shoes: ['sandal', '#8a5a2c'] }
        },
        agadir: {
            boy: { robe: 'tshirt', colors: ['#ffc83c', '#ff7a5a', '#3fb0d0'], trim: '#2f8fb8', legs: '#2f8fb8', hat: ['cap', '#ff6a3c', '#ffffff'], shoes: ['sandal', '#7a4a2c'] },
            girl: { robe: 'dress', colors: ['#ff7a6a', '#3fb8c8', '#ffc83c'], trim: '#fff4d8', print: ['bands', '#fff4d8'], hat: ['band', '#fff4d8', '#ffc83c'], shoes: ['sandal', '#8a5a2c'] }
        },
        essaouira: {
            boy: { robe: 'gandoura', colors: ['#2468e0', '#d8332f', '#f0b52c'], trim: '#ffe08a', print: ['gnawa'], belt: '#f0b52c', hat: ['gnawa', '#1f1a2c', '#d8332f'], shoes: babouche() },
            girl: { robe: 'gandoura', colors: ['#f0b52c', '#2f9a5a', '#d8332f'], trim: '#d8332f', print: ['gnawa'], belt: '#d8332f', hat: ['gnawa', '#b8242c', '#2468e0'], shoes: babouche('#d8332f') }
        },
        safi: {
            boy: { robe: 'jabador', colors: ['#2f62b8', '#f4ead2', '#2f9a8a'], trim: '#ffffff', print: ['pottery', '#ffffff'], hat: ['taguia', '#ffffff', '#2f62b8'], shoes: babouche() },
            girl: { robe: 'kaftan', colors: ['#fbfaf4', '#ffe0a8', '#c8e6dc'], trim: '#2f62b8', print: ['pottery', '#2f62b8'], belt: '#2f62b8', hat: ['scarfband', '#2f62b8', '#ffffff'], shoes: babouche('#2f62b8') }
        },
        'el-jadida': {
            boy: { robe: 'gandoura', colors: ['#fdf7ea', '#c8a878', '#a9c0b0'], trim: '#c9a24a', belt: '#b8332f', over: ['cape', '#f0e2c0', '#c9a24a'], hat: ['turban', '#ffffff', '#f0c04a'], shoes: ['boot', '#a8542a'] },
            girl: { robe: 'kaftan', colors: ['#a82f4a', '#2f7a6a', '#3f5fb0'], trim: GOLD, belt: GOLD, over: ['cape', '#f7e6b8', GOLD], hat: ['turban', '#f7e6b8', '#a82f4a'], shoes: ['boot', '#7a3a1c'] }
        },
        marrakech: {
            boy: { robe: 'gandoura', colors: ['#d8332f', '#e0843c', '#3f8f6a'], trim: '#ffe08a', print: ['hem', '#ffe08a'], belt: '#ffd04a', hat: ['guerrab', '#d8332f', '#ffd04a'], neck: ['cups', '#f0b93a'], shoes: babouche() },
            girl: { robe: 'kaftan', colors: ['#f07a2c', '#c23f63', '#2f9a8a'], trim: GOLD, print: ['brocade', '#ffe08a'], belt: GOLD, hat: ['tiara', GOLD, '#d8332f'], shoes: babouche() }
        },
        // The countryside of the olive game
        sraghna: {
            boy: { robe: 'djellaba', colors: ['#f4ead2', '#b98a5a', '#8f9a6a'], trim: '#8a5a34', print: ['lines', '#c9a878'], hat: ['turban', '#ffd98a', '#e0a02d'], shoes: babouche() },
            girl: { robe: 'dress', colors: ['#d8432f', '#3f8f6a', '#e0a02d'], trim: '#ffe08a', print: ['flowers', '#ffe08a'], belt: GOLD, over: ['shawl', '#fdf7ea', '#c8452f'], hat: ['scarf', '#9ab03e', '#fff4d8'], shoes: babouche('#c8452f') }
        },
        laattaouia: {
            boy: { robe: 'gandoura', colors: ['#7fb8dc', '#fdf7ea', '#c9b0dc'], trim: '#ffffff', belt: '#8d4ba8', hat: ['turban', '#ffffff', '#b07ad8'], shoes: babouche() },
            girl: { robe: 'kaftan', colors: ['#8d4ba8', '#e8893a', '#2f9a8a'], trim: '#ffd98a', print: ['flowers', '#ffd98a'], belt: '#ffd98a', hat: ['scarf', '#e8893a', '#ffffff'], shoes: babouche('#8d4ba8') }
        },
        chiadma: {
            boy: { robe: 'djellaba', colors: ['#e9dcc0', '#6f8fae', '#a8764a'], trim: '#5a3820', hat: ['taguia', '#1f7f9a', '#ffffff'], shoes: babouche() },
            girl: { robe: 'dress', colors: ['#2fa0b8', '#e8609a', '#e8893a'], trim: '#ffffff', print: ['bands', '#ffffff'], belt: '#e8893a', over: ['cape', '#fdfaf0', '#c9b48a'], hat: ['scarf', '#fdfaf0', '#2fa0b8'], shoes: babouche() }
        }
    };

    /* ---------- Drawing tools ---------- */
    const known = {};
    const path = function (d) { return known[d] || (known[d] = new Path2D(d)); };
    const night = function (color) { return mix(color, '#0d1033', 0.5); }, fire = function (color) { return mix(color, '#ffc070', 0.07); };
    // tone turns a colour of the clothes into the colour of the moment. fresh: this outline changes all the time, it is not worth keeping
    function pen(ctx, tone) {
        const p = {
            ctx: ctx, tone: tone,
            fill: function (d, color, fresh) { ctx.fillStyle = tone(color); ctx.fill(fresh ? new Path2D(d) : path(d)); },
            line: function (d, color, width, fresh) { ctx.strokeStyle = color === INK ? INK : tone(color); ctx.lineWidth = width; ctx.lineCap = ctx.lineJoin = 'round'; ctx.stroke(fresh ? new Path2D(d) : path(d)); },
            both: function (d, color, width, fresh) { p.fill(d, color, fresh); p.line(d, INK, width || 2.2, fresh); },
            oval: function (x, y, rx, ry, color, line, turn) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, turn || 0, 0, TAU); ctx.fillStyle = tone(color); ctx.fill(); if (line) { ctx.strokeStyle = INK; ctx.lineWidth = line; ctx.stroke(); } },
            dot: function (x, y, r, color, line) { p.oval(x, y, r, r, color, line); },
            // Paints only inside an outline
            inside: function (d, draw) { ctx.save(); ctx.clip(path(d)); draw(); ctx.restore(); }
        };
        return p;
    }
    const MIXED = ['#ffb52e', '#e8417a', '#35c98a', '#3f9dff', '#ff6a3c', '#ffffff'];
    const colorOf = function (color, i) { return color === 'mixed' ? MIXED[i % MIXED.length] : color; };

    /* ---------- Patterns, painted inside the clothes ---------- */
    const PRINTS = {
        lines: function (p, color) { for (let x = -44; x <= 44; x += 7) p.line('M' + x * 0.72 + ' -92L' + x + ' -4', color, 2); },
        wide: function (p, color) { for (let x = -42; x <= 42; x += 14) p.line('M' + x * 0.75 + ' -92L' + x + ' -4', color, 5.5); },
        bands: function (p, color) { [-24, -33, -42].forEach(function (y, i) { p.line('M-44 ' + (y - 2) + 'Q0 ' + (y + 7) + ' 44 ' + (y - 2), i === 1 ? color : mix(color, '#e8417a', 0.6), 3.4); }); },
        brocade: function (p, color) { for (let y = -84, row = 0; y < -8; y += 9, row++) for (let x = -40 + row % 2 * 5; x < 42; x += 10) p.fill('M' + x + ' ' + (y - 2.6) + 'l2 2.6l-2 2.6l-2 -2.6z', color); },
        flowers: function (p, color) { const next = art.dice(11); for (let i = 0; i < 16; i++) { const x = -36 + i % 5 * 17 + next.between(-3, 3), y = -84 + Math.floor(i / 4) * 19 + next.between(-3, 3); for (let n = 0; n < 5; n++) p.dot(x + Math.cos(n * 1.257) * 2.7, y + Math.sin(n * 1.257) * 2.7, 1.9, color); p.dot(x, y, 1.5, '#ffd04a'); } },
        hem: function (p, color) {
            [-13, -26].forEach(function (y, i) { let d = 'M-44 ' + y; for (let x = -44; x < 44; x += 8) d += 'l4 -5l4 5'; p.line(d, i ? mix(color, '#ffffff', 0.35) : color, 2); });
            p.line('M-44 -20Q0 -14 44 -20', color, 2.4);
            for (let x = -36; x <= 36; x += 9) p.dot(x, -34, 1.6, MIXED[Math.abs(x) / 9 % 4]);
        },
        lace: function (p, color) { for (let y = -86, row = 0; y < -58; y += 5, row++) for (let x = -24 + row % 2 * 2.5; x < 26; x += 5) p.dot(x, y, 1.3, color); for (let x = -36; x <= 36; x += 6) { p.dot(x, -15, 2.4, color); p.dot(x + 3, -22, 1.5, color); } p.line('M-26 -57Q0 -50 26 -57', color, 2); },
        splash: function (p) { const next = art.dice(29); for (let i = 0; i < 22; i++) { const x = next.between(-34, 34), y = next.between(-84, -12), r = next.between(1.6, 5); p.dot(x, y, r, MIXED[i % 5]); if (i % 3 === 0) p.line('M' + x + ' ' + y + 'v' + (r + 6), MIXED[i % 5], 1.8); } },
        pottery: function (p, color) { [[-14, -26], [14, -26], [0, -40], [-22, -44], [22, -44], [-13, -62], [13, -62]].forEach(function (at) { p.line('M' + (at[0] - 5) + ' ' + at[1] + 'a5 5 0 1 0 10 0a5 5 0 1 0 -10 0', color, 1.5); for (let n = 0; n < 6; n++) p.dot(at[0] + Math.cos(n * TAU / 6) * 2.4, at[1] + Math.sin(n * TAU / 6) * 2.4, 1, color); }); p.line('M-44 -15Q0 -9 44 -15', color, 2.6); },
        gnawa: function (p) { [['#d8332f', -15], ['#ffe08a', -20], ['#2f9a5a', -25]].forEach(function (band) { p.line('M-44 ' + band[1] + 'Q0 ' + (band[1] + 7) + ' 44 ' + band[1], band[0], 4); }); for (let x = -30; x <= 30; x += 7.5) p.oval(x, -33 + (1 - Math.abs(x) / 30) * 3, 1.9, 2.7, '#ffffff'); },
        braid: function (p) { [['#ff5a4a', -14], ['#ffd04a', -19], ['#35c98a', -24]].forEach(function (band) { let d = 'M-44 ' + band[1]; for (let x = -44; x < 44; x += 6) d += 'q3 -4 6 0'; p.line(d, band[0], 2.4); }); }
    };

    /* ---------- Clothes: feet at y = 0, shoulders at y = -86 ---------- */
    const CUTS = {
        long: 'M-11 -91Q-25 -89 -26 -76L-32 -13Q0 -6 32 -13L26 -76Q25 -89 11 -91z',
        flared: 'M-11 -91Q-23 -89 -23 -78Q-23 -66 -17 -57Q-31 -34 -39 -13Q0 -4 39 -13Q31 -34 17 -57Q23 -66 23 -78Q23 -89 11 -91z',
        wide: 'M-11 -91Q-27 -90 -33 -76Q-42 -44 -45 -17Q0 -6 45 -17Q42 -44 33 -76Q27 -90 11 -91z',
        tunic: 'M-11 -91Q-25 -89 -25 -76L-29 -33Q0 -26 29 -33L25 -76Q25 -89 11 -91z',
        short: 'M-11 -91Q-25 -89 -25 -76L-26 -44Q0 -38 26 -44L25 -76Q25 -89 11 -91z'
    };
    const CUT_OF = { djellaba: 'long', gandoura: 'long', blouza: 'long', kaftan: 'flared', dress: 'flared', mendil: 'flared', melhfa: 'wide', daraa: 'wide', jabador: 'tunic', hoodie: 'short', tshirt: 'short' };
    // Length of the sleeve (part of the arm) and its width
    const SLEEVES = { djellaba: [0.74, 17], gandoura: [0.5, 17], blouza: [0.42, 14], kaftan: [0.72, 18], dress: [0.66, 14], mendil: [0.7, 14], melhfa: [0.6, 15], daraa: [0.56, 20], jabador: [0.76, 14], hoodie: [0.82, 14], tshirt: [0.36, 14] };

    function overBack(p, over) {
        const long = over[0] !== 'shawl', d = long ? 'M-14 -93Q-38 -86 -43 -52L-47 -19Q-36 -10 -24 -15H24Q36 -10 47 -19L43 -52Q38 -86 14 -93z' : 'M-14 -93Q-36 -86 -39 -62L-41 -34Q-32 -28 -22 -36H22Q32 -28 41 -34L39 -62Q36 -86 14 -93z';
        p.fill(d, mix(over[1], '#1d1233', 0.18));
        p.inside(d, function () { overPrint(p, over); });
        p.line(d, INK, 2.2);
    }
    function overPrint(p, over) {
        if (over[0] === 'handira') { for (let y = -84; y < -8; y += 11) p.line('M-50 ' + y + 'Q0 ' + (y + 8) + ' 50 ' + y, over[2], 2.2); for (let y = -78; y < -8; y += 11) for (let x = -46; x < 48; x += 6) p.dot(x, y + 5 - Math.abs(x) * 0.09, 1.5, '#ffffff'); }
        if (over[0] === 'shawl') { [-40, -47].forEach(function (y, i) { let d = 'M-46 ' + y; for (let x = -46; x < 46; x += 7) d += 'l3.5 -4l3.5 4'; p.line(d, i ? '#ffffff' : over[2], 2.2); }); }
        if (over[0] === 'cape') p.line('M-45 -22Q0 -14 45 -22', over[2], 3);
        // The large eye woven at the bottom of the akhnif
        if (over[0] === 'akhnif') { p.fill('M-52 -46Q-44 -20 -20 -8H-60zM52 -46Q44 -20 20 -8H60z', over[2]); [[-39, -24], [39, -24]].forEach(function (at) { p.oval(at[0], at[1], 6, 4, '#ffe08a'); p.oval(at[0], at[1], 2.6, 2.4, '#3b2620'); }); }
    }
    // The two sides of the cape that fall over the chest
    function overFront(p, over) {
        const low = over[0] === 'shawl' ? -40 : -17, sides = ['M-9 -92Q-30 -90 -37 -70L' + (low === -40 ? '-38 ' : '-44 ') + low + 'Q-34 ' + (low + 6) + ' -24 ' + (low + 3) + 'Q-22 -62 -9 -92z', 'M9 -92Q30 -90 37 -70L' + (low === -40 ? '38 ' : '44 ') + low + 'Q34 ' + (low + 6) + ' 24 ' + (low + 3) + 'Q22 -62 9 -92z'];
        sides.forEach(function (d) { p.fill(d, over[1]); p.inside(d, function () { overPrint(p, over); }); p.line(d, INK, 2.2); });
        p.dot(0, -87, 3.6, over[0] === 'handira' || over[0] === 'shawl' ? SILVER : over[2], 1.6);
    }
    function clothes(p, wear, color) {
        const cut = CUTS[CUT_OF[wear.robe]], trim = wear.trim, robe = wear.robe;
        if (wear.over) overBack(p, wear.over);
        p.fill(cut, color);
        p.inside(cut, function () {
            if (robe === 'mendil') {
                // The striped cloth of the north, tied around the waist
                p.fill('M-46 -58Q0 -50 46 -58V0H-46z', '#fff8ec');
                for (let x = -46; x <= 46; x += 9) p.line('M' + x * 0.5 + ' -57L' + x + ' -4', '#d8332f', 4);
                p.line('M-46 -13Q0 -4 46 -13', '#d8332f', 4);
            }
            if (robe === 'melhfa') {
                [[-22, -34, 13], [16, -22, 11], [20, -58, 10], [-8, -68, 9], [-30, -62, 8]].forEach(function (at) { [1, 0.62, 0.28].forEach(function (part, i) { p.dot(at[0], at[1], at[2] * part, i % 2 ? color : mix(color, trim, 0.62)); }); });
                [['M-40 -14Q-6 -44 30 -84', 5], ['M-22 -8Q14 -36 40 -70', 3]].forEach(function (fold) { p.line(fold[0], mix(color, '#1d1233', 0.2), fold[1]); });
            }
            if (wear.print) PRINTS[wear.print[0]](p, wear.print[1]);
            // Shade on one side, light on the other
            p.ctx.fillStyle = 'rgba(20,8,50,.2)';
            p.ctx.fill(path('M12 -94Q26 -50 16 0H60V-94z'));
            p.ctx.fillStyle = 'rgba(255,255,255,.13)';
            p.ctx.fill(path('M-60 -94H-17Q-26 -50 -26 0H-60z'));
        });
        p.line(cut, INK, 2.4);
        if (robe === 'djellaba') {
            // The hood behind the neck, the braid and the small knots
            p.both('M-21 -90Q-25 -78 0 -74Q25 -78 21 -90Q12 -97 0 -97Q-12 -97 -21 -90z', mix(color, '#1d1233', 0.14));
            p.line('M0 -74V-12', trim, 3.2);
            for (let y = -68; y > -40; y -= -7) p.dot(0, y, 2.1, mix(trim, '#1d1233', 0.35));
            p.line('M-30 -15Q0 -8 30 -15', trim, 2);
        }
        if (robe === 'gandoura') { p.both('M-11 -91L-11 -64Q0 -52 11 -64V-91Q0 -84 -11 -91z', mix(color, trim, 0.28), 1.6); p.line('M0 -84V-62M-6 -86V-66M6 -86V-66', trim, 1.8); p.dot(0, -56, 2.2, trim); p.line('M-30 -15Q0 -8 30 -15', trim, 2.2); }
        if (robe === 'daraa') {
            p.line('M-9 -91L0 -68L9 -91', trim, 3);
            p.both('M8 -72Q20 -70 24 -74L25 -54Q16 -48 8 -52z', mix(color, trim, 0.45), 1.5);
            p.line('M11 -67Q16 -64 21 -68M11 -61Q16 -58 21 -62M16 -70V-52', trim, 1.7);
            p.line('M-28 -74Q-30 -44 -26 -16M30 -50Q32 -34 28 -16M-12 -50Q-14 -30 -10 -13', mix(color, '#1d1233', 0.24), 2);
        }
        if (robe === 'jabador') { p.line('M-9 -91Q0 -78 9 -91', trim, 3); p.line('M0 -84V-31', trim, 4); p.line('M-5 -80V-48M5 -80V-48', trim, 1.5); for (let y = -78; y < -46; y += 7) p.line('M-8 ' + y + 'H8', trim, 1.4); p.line('M-27 -36Q0 -29 27 -36', trim, 2.4); }
        if (robe === 'kaftan') { p.line('M-9 -91Q0 -76 9 -91', trim, 3); p.line('M0 -82V-8', trim, 5); p.line('M0 -82V-8', mix(trim, '#ffffff', 0.5), 1.4); p.line('M-36 -14Q0 -5 36 -14', trim, 3); }
        if (robe === 'dress' || robe === 'mendil') { p.line('M-10 -91Q0 -74 10 -91', trim, 3); p.line('M-5 -78Q0 -72 5 -78', trim, 1.8); if (robe === 'dress' && !wear.print) p.line('M-36 -15Q0 -6 36 -15', trim, 3); }
        if (robe === 'blouza') p.line('M-10 -91Q0 -78 10 -91', trim, 2.6);
        if (robe === 'hoodie') { p.both('M-20 -90Q-24 -79 0 -76Q24 -79 20 -90Q0 -98 -20 -90z', mix(color, '#1d1233', 0.12)); p.line('M-5 -77V-66M5 -77V-67', trim, 2.2); p.both('M-15 -58H15L18 -46Q0 -43 -18 -46z', mix(color, '#1d1233', 0.1), 1.6); }
        if (robe === 'tshirt') { p.line('M-10 -91Q0 -81 10 -91', trim, 3); p.dot(0, -64, 8.5, '#ff8a3c'); p.fill('M-15 -60q4 -5 7.5 0t7.5 0t7.5 0t7.5 0v7h-30z', trim); }
        if (robe === 'mendil') { p.line('M-18 -58Q0 -50 18 -58', '#d8332f', 6); p.line('M14 -56L20 -38', '#d8332f', 3.5); }
        if (wear.belt) {
            const at = robe === 'kaftan' || robe === 'dress' ? 'M-18 -59Q0 -52 18 -59' : 'M-28 -52Q0 -45 28 -52';
            p.line(at, INK, 10);
            p.line(at, colorOf(wear.belt, 0), 7);
            if (wear.belt === 'mixed') [-14, -7, 0, 7, 14].forEach(function (x, i) { p.line('M' + x + ' ' + (-58 + (1 - Math.abs(x) / 18) * 4) + 'v5', MIXED[i + 1], 3); });
            else p.dot(0, robe === 'kaftan' || robe === 'dress' ? -55.5 : -48.5, 4.2, mix(wear.belt, '#ffffff', 0.4), 1.4);
        }
        if (wear.over) overFront(p, wear.over);
        if (wear.neck) NECKS[wear.neck[0]](p, wear.neck[1], wear.neck[2]);
    }
    const NECKS = {
        pearls: function (p, color) { for (let i = 0; i < 7; i++) { const a = Math.PI * (0.12 + i * 0.127); p.dot(Math.cos(a) * 14, -88 + Math.sin(a) * 13, 2.1, color); } },
        beads: function (p, color) { for (let i = 0; i < 9; i++) { const a = Math.PI * (0.08 + i * 0.105); p.dot(Math.cos(a) * 16, -90 + Math.sin(a) * 20, 2.7, i % 2 ? color : MIXED[i / 2 % 4 + 1], 0.9); } },
        // Two silver brooches joined by a chain
        brooches: function (p, color) { p.line('M-15 -74Q0 -56 15 -74', color, 2.2); [-15, 15].forEach(function (x) { p.both('M' + (x - 7) + ' -73L' + x + ' -84L' + (x + 7) + ' -73z', color, 1.5); p.dot(x, -76, 2, '#e5392f'); }); p.dot(0, -65, 3.2, '#2fbf8a', 1.2); },
        muffler: function (p, color, second) { p.both('M10 -84L18 -52L7 -50L2 -82z', color, 2); p.line('M8 -57L17 -59M7 -64L15 -66', second, 3); p.both('M-20 -93Q0 -78 20 -93Q25 -84 18 -79Q0 -70 -18 -79Q-25 -84 -20 -93z', color, 2); p.line('M-11 -86L-13 -77M0 -84V-75M11 -86L13 -77', second, 3); },
        // The brass cups of the water seller
        cups: function (p, color) { p.line('M-19 -88L16 -50', '#7a3a1c', 3.4); [[-10, -72], [1, -61], [11, -50]].forEach(function (at) { p.both('M' + (at[0] - 5.5) + ' ' + (at[1] - 4) + 'h11q0 9 -5.5 9t-5.5 -9z', color, 1.4); }); }
    };

    /* ---------- Heads: the middle of the face is at 0,0 ---------- */
    const FACE = 'M-29 -4Q-30 -29 0 -29Q30 -29 29 -4Q28 27 0 28Q-28 27 -29 -4z';
    function hairBoy(p, style) {
        if (style % 3 === 1) { [[-26, -8], [-25, -19], [-16, -28], [-5, -33], [7, -33], [18, -27], [26, -18], [27, -7]].forEach(function (at) { p.dot(at[0], at[1], 8.5, HAIR); }); p.fill('M-27 -12Q-24 -34 0 -34Q24 -34 27 -12Q10 -22 0 -19Q-12 -22 -27 -12z', HAIR); return; }
        p.both('M-31 1Q-35 -36 0 -37Q35 -36 31 1Q29 -9 24 -15Q15 -8 6 -16Q-3 -7 -13 -15Q-20 -8 -26 -13Q-29 -6 -31 1z', HAIR, 1.6);
        if (style % 3 === 2) p.both('M-6 -33Q-2 -46 8 -45Q3 -40 8 -33z', HAIR, 1.6);
        p.line('M-20 -26Q-10 -33 2 -32', '#5a3626', 2.4);
    }
    const hairBack = function (p) { p.both('M-33 -2Q-37 -38 0 -39Q37 -38 33 -2Q34 14 28 21H-28Q-34 14 -33 -2z', HAIR, 1.6); };
    function hairGirl(p, style, ribbon) {
        p.fill('M0 -34Q-30 -34 -31 2Q-25 -14 0 -22Q25 -14 31 2Q30 -34 0 -34z', HAIR);
        p.line('M-8 -30Q-20 -28 -25 -14M8 -30Q19 -28 24 -16', '#5a3626', 2);
        if (style % 3 === 1) { [-1, 1].forEach(function (side) { p.dot(side * 31, -22, 11, HAIR, 1.6); p.dot(side * 27, -16, 3.6, ribbon, 1.2); }); return; }
        // Two braids over the shoulders
        [-1, 1].forEach(function (side) {
            for (let i = 0; i < 4; i++) p.oval(side * (30 + i * 0.8), 14 + i * 9, 6.2 - i * 0.5, 6.4, HAIR, 1.4, side * (i % 2 ? 0.4 : -0.4));
            p.dot(side * 33, 45, 4, ribbon, 1.3);
            p.fill('M' + (side * 33 - 4) + ' 48h8l-2 8h-4z', HAIR);
        });
    }
    const pompom = function (p, x, y, r, color) { p.dot(x, y, r, color, 1.4); p.dot(x - r * 0.25, y - r * 0.3, r * 0.4, mix(color, '#ffffff', 0.4)); };
    function straw(p, color, band, crown) {
        p.oval(0, -21, 49, 11, color, 2.2);
        p.line('M-41 -22Q0 -8 41 -22M-32 -26Q0 -17 32 -26', mix(color, '#8a5a1c', 0.4), 1.4);
        p.both(crown, color, 2.2);
        p.line('M-13 -37Q0 -33 13 -37M-15 -31Q0 -26 15 -31', mix(color, '#8a5a1c', 0.4), 1.4);
        p.line('M-17 -25Q0 -18 17 -25', band, 5);
    }
    const HATS = {
        tarbouche: function (p, color) { p.both('M-20 -17L-16 -47Q0 -52 16 -47L20 -17Q0 -9 -20 -17z', color); p.oval(0, -47.5, 16, 3.6, mix(color, '#ffffff', 0.12), 1.6); p.line('M0 -48Q22 -52 23 -34', '#1d1620', 2.4); p.both('M20 -35h6l2 13h-10z', '#1d1620', 1); },
        taguia: function (p, color, second) { p.both('M-30 -9Q-30 -38 0 -39Q30 -38 30 -9Q0 -20 -30 -9z', color); let d = 'M-28 -15'; for (let i = 0; i < 8; i++) d += 'l3.5 -5l3.5 ' + (i < 4 ? 4 : 6); p.line(d, second, 2.2); p.line('M-22 -27Q0 -36 22 -27', second, 1.8); p.dot(0, -39, 2.6, second, 1); },
        turban: function (p, color, second) { p.both('M-33 -6Q-39 -32 -20 -40Q0 -49 20 -40Q39 -32 33 -6Q0 -21 -33 -6z', color); p.line('M-34 -14Q-8 -36 25 -37M-31 -22Q-6 -24 34 -13M-20 -39Q10 -34 35 -20', mix(second, '#1d1233', 0.12), 2.2); p.both('M-5 -43Q4 -37 12 -44Q8 -51 1 -50Q-5 -49 -5 -43z', second, 1.6); },
        cheche: function (p, color, second) {
            p.both('M17 22Q37 36 31 72L17 69Q21 46 5 32z', mix(color, second, 0.4), 2);
            p.both('M-29 11Q0 36 29 11Q36 26 23 35Q0 45 -23 35Q-36 26 -29 11z', color);
            p.line('M-26 22Q0 40 26 21', second, 2);
            HATS.turban(p, color, second);
        },
        bonnet: function (p, color, second) { p.both('M-30 -10Q-31 -41 0 -42Q31 -41 30 -10z', color); p.inside('M-30 -10Q-31 -41 0 -42Q31 -41 30 -10z', function () { let d = 'M-32 -26'; for (let i = 0; i < 9; i++) d += 'l3.6 -6l3.6 6'; p.line(d, second, 3); }); p.both('M-32 -17Q0 -27 32 -17L32 -7Q0 -17 -32 -7z', mix(second, color, 0.12)); for (let x = -26; x <= 26; x += 6.5) p.line('M' + x + ' ' + (-19 - (1 - Math.abs(x) / 32) * 3) + 'v8', mix(second, '#1d1233', 0.22), 1.4); pompom(p, 0, -46, 8.5, second); },
        straw: function (p, color, band) { straw(p, color, band, 'M-18 -18Q-18 -46 0 -47Q18 -46 18 -18Q0 -11 -18 -18z'); },
        // The hat of the Jbala mountains with its wool pompoms
        pompoms: function (p, color, wool) { straw(p, color, wool, 'M-17 -18Q-13 -48 0 -49Q13 -48 17 -18Q0 -11 -17 -18z'); [[-34, -20], [34, -20], [-16, -18], [16, -18]].forEach(function (at) { p.line('M0 -49L' + at[0] + ' ' + at[1], wool, 1.8); }); [[-47, -20], [-34, -12], [34, -12], [47, -20]].forEach(function (at, i) { pompom(p, at[0], at[1], 5, i % 3 ? '#d8432f' : wool); }); pompom(p, 0, -51, 7, wool); },
        guerrab: function (p, color, second) { p.oval(0, -21, 50, 11.5, color, 2.2); p.line('M-43 -21Q0 -6 43 -21', second, 2.6); p.line('M-35 -24Q0 -12 35 -24', '#35c98a', 2.2); p.both('M-21 -18Q-10 -50 0 -57Q10 -50 21 -18Q0 -10 -21 -18z', color); p.line('M-17 -25Q0 -17 17 -25', second, 3); p.line('M-12 -36Q0 -30 12 -36', '#35c98a', 3); p.line('M-7 -45Q0 -41 7 -45', '#3f9dff', 2.6); for (let i = 0; i < 6; i++) { const x = [-47, -36, -24, 24, 36, 47][i]; pompom(p, x, -13 + (1 - Math.abs(x) / 47) * 5, 4.4, MIXED[i % 5]); } pompom(p, 0, -59, 6, second); },
        // Cap with shells and a long tassel
        gnawa: function (p, color, second) { p.line('M0 -39Q14 -64 37 -46', INK, 5); p.line('M0 -39Q14 -64 37 -46', second, 2.8); p.both('M33 -47h8l3 15h-14z', second, 1.4); p.both('M-30 -8Q-31 -39 0 -40Q31 -39 30 -8Q0 -19 -30 -8z', color); [[-24, -15], [-15, -18.5], [-5, -20.5], [5, -20.5], [15, -18.5], [24, -15], [-15, -29], [0, -32], [15, -29]].forEach(function (at) { p.oval(at[0], at[1], 2.6, 3.7, '#fffaf0', 0.9); p.line('M' + at[0] + ' ' + (at[1] - 2) + 'v4', '#8a7a68', 0.9); }); p.line('M-27 -24Q0 -32 27 -24', second, 2.4); },
        scarf: function (p, color, second) { p.both('M24 0Q42 14 35 42L22 38Q29 20 18 8z', mix(color, '#1d1233', 0.12), 2); p.both('M-34 5Q-39 -39 0 -40Q39 -39 34 5Q28 -12 0 -20Q-28 -12 -34 5z', color); p.line('M-32 0Q-26 -15 0 -23Q26 -15 32 0', second, 2.4); [[-20, -23], [-8, -32], [8, -32], [20, -23], [0, -27.5]].forEach(function (at) { p.dot(at[0], at[1], 2.6, second); p.dot(at[0], at[1], 1, color); }); },
        veil: function (p, color, second) {
            const d = 'M-34 34Q-44 -40 0 -42Q44 -40 34 34Q29 46 17 40Q31 12 28 -6Q22 -24 0 -26Q-22 -24 -28 -6Q-31 12 -17 40Q-29 46 -34 34z';
            p.both(d, color);
            for (let i = 0; i < 13; i++) { const a = Math.PI * (0.94 + i * 0.0934); p.dot(Math.cos(a) * 33.5, 2 + Math.sin(a) * 34, 2.7, colorOf(second, i), 0.8); }
            p.line('M-27 10Q-32 -26 0 -27Q32 -26 27 10', colorOf(second, 0), 1.8);
        },
        band: function (p, color, metal) { p.both('M-31 -12Q0 -31 31 -12L31 -3Q0 -22 -31 -3z', color, 1.8); for (let i = 0; i < 9; i++) { const x = -26 + i * 6.5; p.dot(x, -5 - (1 - x * x / 961) * 9.5, 2.7, metal, 0.9); } [-1, 1].forEach(function (side) { p.line('M' + side * 30 + ' -4V14', metal, 1.8); p.dot(side * 30, 5, 3, '#e5392f', 1); p.dot(side * 30, 15, 3.6, metal, 1); }); p.dot(0, -18, 3.4, '#2fbf8a', 1.1); },
        // A silk scarf knotted around the hair
        scarfband: function (p, color, second) { p.both('M28 -8Q44 -2 42 22L33 20Q34 6 24 -2z', color, 1.8); p.both('M-31 -8Q-28 -33 0 -34Q28 -33 31 -8Q26 -20 0 -24Q-26 -20 -31 -8z', color, 1.8); p.line('M-27 -17Q0 -36 27 -17', second, 2.4); p.dot(29, -9, 4.2, second, 1.3); },
        tiara: function (p, color, gem) { p.both('M-25 -17Q0 -31 25 -17L24 -26L16 -31L10 -29L0 -43L-10 -29L-16 -31L-24 -26z', color, 1.8); p.dot(0, -31, 3.4, gem, 1); [-13, 13].forEach(function (x) { p.dot(x, -25.5, 2.2, '#ffffff', 0.8); }); [-1, 1].forEach(function (side) { p.dot(side * 30, 9, 3.2, color, 1.2); p.dot(side * 30, 15, 2.2, gem, 0.8); }); },
        roses: function (p, color, leaf) { [[-29, -11], [-22, -22], [-12, -30], [0, -33], [12, -30], [22, -22], [29, -11]].forEach(function (at, i) { p.oval(at[0] + (at[0] < 0 ? -6 : 6), at[1] - 3, 5, 2.6, leaf, 0.9, at[0] / 30); const tint = i % 2 ? mix(color, '#ffffff', 0.4) : color; p.dot(at[0], at[1], 6.6, tint, 1.3); p.line('M' + (at[0] - 2.5) + ' ' + at[1] + 'a2.5 2.5 0 1 1 3 2.6', mix(tint, '#8a1f56', 0.5), 1.3); }); },
        ribbon: function (p, color) { p.line('M-30 -10Q-24 -32 0 -33Q24 -32 30 -10', INK, 7.5); p.line('M-30 -10Q-24 -32 0 -33Q24 -32 30 -10', color, 4.6); p.both('M14 -31L4 -40L6 -26zM14 -31L26 -37L22 -22z', color, 1.4); p.dot(14, -31, 3.2, mix(color, '#ffffff', 0.35), 1.1); },
        cap: function (p, color, second) { p.both('M-30 -10Q-31 -39 0 -40Q31 -39 30 -10Q0 -22 -30 -10z', color); p.both('M-26 -13Q-52 -16 -53 -5Q-34 -4 -16 -15z', mix(color, second, 0.2)); p.dot(0, -40, 2.6, second, 1); p.line('M0 -39V-17', mix(color, '#1d1233', 0.3), 1.4); }
    };
    // The girls who wear a melhfa have it on the head too
    const hatOf = function (wear, color) { return wear.robe === 'melhfa' ? ['veil', color, mix(color, wear.trim, 0.7)] : wear.hat; };
    // The hats that hide the hair
    const COVERS = ['cheche', 'turban', 'veil', 'bonnet', 'cap', 'gnawa', 'taguia'];
    function headOf(p, who, wear, color, skin, style) {
        const hat = hatOf(wear, color), girl = who === 'girl', covered = hat && COVERS.indexOf(hat[0]) >= 0;
        if (girl) hairBack(p);
        [-1, 1].forEach(function (side) { p.oval(side * 29.5, 1, 5.5, 6.5, skin, 1.8); p.oval(side * 30, 1, 2.4, 3.2, mix(skin, '#8a3a2a', 0.4)); });
        p.fill(FACE, skin);
        p.inside(FACE, function () { p.ctx.fillStyle = 'rgba(90,20,40,.13)'; p.ctx.fill(path('M12 -34Q30 0 6 34H44V-34z')); });
        p.line(FACE, INK, 2.2);
        if (girl) hairGirl(p, hat && (hat[0] === 'veil' || hat[0] === 'scarf') ? 0 : style, wear.trim === SILVER ? '#f0a92c' : wear.trim);
        else if (who === 'boy') hairBoy(p, covered ? 0 : style);
        if (who === 'elder') {
            p.both('M-29 2Q-27 14 -19 14Q-10 7 0 10Q10 7 19 14Q27 14 29 2Q32 34 0 39Q-32 34 -29 2z', '#e9e6e2', 1.8);
            p.line('M-12 33Q-10 26 -11 21M0 36V27M12 33Q10 26 11 21', '#b9b6b8', 1.6);
        }
        if (hat && HATS[hat[0]]) HATS[hat[0]](p, hat[1], hat[2]);
    }
    // Eyes, brows and mouth move all the time. look: -1 to 1 both ways; mood: calm, happy, wow
    function faceOf(p, o, skin) {
        const lx = o.look[0], ly = o.look[1], blink = o.blink ? 0.12 : 1, mood = o.mood, up = mood === 'calm' ? 0 : mood === 'wow' ? -4 : -2.5, c = p.ctx;
        c.save();
        c.translate(lx * 2.4, ly * 1.6);
        p.ctx.globalAlpha = 0.45;
        p.oval(-18, 11, 5.5, 3.6, '#ff7a6a');
        p.oval(18, 11, 5.5, 3.6, '#ff7a6a');
        p.ctx.globalAlpha = 1;
        [-1, 1].forEach(function (side) {
            const x = side * 11.5, sad = mood === 'wet';
            if (sad || blink < 1) p.line('M' + (x - 6) + ' 2Q' + x + ' ' + (sad ? -4 : 7) + ' ' + (x + 6) + ' 2', INK, 2.6);
            else {
                c.fillStyle = '#ffffff'; c.beginPath(); c.ellipse(x, 1, 7.6, 9.2, 0, 0, TAU); c.fill(); c.strokeStyle = INK; c.lineWidth = 1.6; c.stroke();
                c.fillStyle = '#5b3018'; c.beginPath(); c.arc(x + lx * 2.8, 1.5 + ly * 3.2, 5.5, 0, TAU); c.fill();
                c.fillStyle = '#160b12'; c.beginPath(); c.arc(x + lx * 2.9, 1.5 + ly * 3.3, 3.3, 0, TAU); c.fill();
                c.fillStyle = '#fff'; c.beginPath(); c.arc(x + lx * 2.8 - 1.9, -0.8 + ly * 3.2, 2, 0, TAU); c.fill(); c.beginPath(); c.arc(x + lx * 2.8 + 1.8, 3.4 + ly * 3.2, 0.9, 0, TAU); c.fill();
                p.line('M' + (x - 7.5) + ' -3Q' + x + ' -11 ' + (x + 7.5) + ' -3', INK, 2.6);
                if (o.who === 'girl') p.line('M' + (x + side * 7) + ' -4l' + side * 4.5 + ' -3.5M' + (x + side * 8) + ' -0.5l' + side * 4.5 + ' -1.5', INK, 1.8);
            }
            p.line('M' + (x - 6.5) + ' ' + (-13 + up + (side < 0 ? 1 : -1)) + 'Q' + x + ' ' + (-17 + up) + ' ' + (x + 6.5) + ' ' + (-13 + up + (side < 0 ? -1 : 1)), o.who === 'elder' ? '#c9c6c8' : HAIR, 2.8, true);
        });
        p.line('M-2.5 9.5Q0 12 2.5 9.5', mix(skin, '#7a2a1a', 0.55), 2);
        if (mood === 'happy') { p.both('M-10 14Q0 17 10 14Q9 25 0 25.5Q-9 25 -10 14z', '#7a1f2a', 1.8); p.fill('M-7.5 15.5Q0 18 7.5 15.5L7 18.5Q0 20 -7 18.5z', '#ffffff'); p.oval(0, 23, 4.5, 2, '#ff7a7a'); }
        else if (mood === 'wow') { p.oval(0, 19, 5.5, 6.5, '#7a1f2a', 1.8); p.oval(0, 23, 3, 2, '#ff7a7a'); }
        else if (mood === 'wet') p.line('M-7 20q3.5 -4 7 0t7 0', INK, 2.2);
        else p.line('M-8 16Q0 23 8 16', INK, 2.4);
        c.restore();
    }
    const SHOES = {
        babouche: function (p, x, y, color) { p.oval(x, y - 5, 10, 6.2, color, 1.8); p.line('M' + (x - 6) + ' ' + (y - 8) + 'q6 4.5 12 0', mix(color, '#1d1233', 0.35), 1.6, true); },
        sneaker: function (p, x, y, color) { p.oval(x, y - 6, 10, 6.5, color, 1.8); p.line('M' + (x - 9) + ' ' + (y - 2) + 'h18', '#e5533a', 3, true); p.line('M' + (x - 3.5) + ' ' + (y - 9) + 'h7', '#8a90a8', 1.5, true); },
        boot: function (p, x, y, color) { p.both('M' + (x - 7) + ' ' + (y - 21) + 'h14v11q5 1 4 9h-22q-1 -8 4 -9z', color, 1.8, true); p.line('M' + (x - 7) + ' ' + (y - 19) + 'h14', '#fff3da', 3.4, true); },
        sandal: function (p, x, y, color, skin) { p.oval(x, y - 4.5, 9, 5, skin, 1.6); p.line('M' + (x - 8) + ' ' + (y - 1) + 'h16', color, 3, true); p.line('M' + (x - 7) + ' ' + (y - 6) + 'q7 4 14 0', color, 3, true); }
    };

    /* ---------- The actors ---------- */
    // Point of a bent arm, and its first part alone
    const lerp = function (a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; };
    function arm(p, from, bend, to, sleeve, color, trim, skin) {
        const c = p.ctx, half = lerp(from, bend, sleeve[0]), end = lerp(half, lerp(bend, to, sleeve[0]), sleeve[0]), near = lerp(from, bend, sleeve[0] - 0.1), cuff = lerp(near, lerp(bend, to, sleeve[0] - 0.1), sleeve[0] - 0.1);
        const curve = function (a, b, d, width, tint) { c.beginPath(); c.moveTo(a[0], a[1]); c.quadraticCurveTo(b[0], b[1], d[0], d[1]); c.lineWidth = width; c.strokeStyle = tint; c.stroke(); };
        c.lineCap = c.lineJoin = 'round';
        curve(from, bend, to, 12.5, INK);
        curve(from, bend, to, 8.8, p.tone(skin));
        c.lineCap = 'butt';
        curve(from, half, end, sleeve[1] + 4, INK);
        curve(cuff, lerp(cuff, end, 0.5), lerp(cuff, end, 1.16), sleeve[1] + 4, INK);
        curve(from, half, end, sleeve[1], p.tone(color));
        curve(cuff, lerp(cuff, end, 0.5), end, sleeve[1] + 0.5, p.tone(trim));
        c.lineCap = 'round';
        p.dot(from[0], from[1], sleeve[1] / 2 - 0.5, color);
    }
    /* A real hand, with four fingers and a thumb, around something that passes along its own vertical line. at: middle; turn: angle of what it holds;
       back: the palm, drawn before the thing; otherwise the fingers, drawn after it. pose: grip or open */
    function hand(p, at, turn, skin, back, pose, size) {
        const c = p.ctx, dark = mix(skin, '#7a2a1a', 0.45), finger = function (x, y, x2, y2, width) {
            c.lineCap = 'round';
            c.beginPath(); c.moveTo(x, y); c.lineTo(x2, y2);
            c.strokeStyle = INK; c.lineWidth = width + 2.6; c.stroke();
            c.strokeStyle = p.tone(skin); c.lineWidth = width; c.stroke();
        };
        c.save();
        c.translate(at[0], at[1]);
        c.rotate(turn || 0);
        c.scale(size || 1, Math.abs(size || 1));
        if (pose === 'open') {
            if (!back) {
                [[-6.5, -5, -10.5, -13], [-2.4, -7, -3.6, -17], [2, -7, 3, -17.5], [6, -5.5, 8.6, -14.5]].forEach(function (f) { finger(f[0], f[1], f[2], f[3], 4.4); });
                finger(6.5, 2, 13, -3.5, 4.8);
                p.oval(0, 0, 8.6, 8.2, skin, 1.6);
                p.line('M-4 3Q0 -1 5 1', dark, 1.1);
            }
        } else if (back) p.oval(1.5, 0, 7.6, 10, skin, 1.7);
        else {
            [-7.4, -2.6, 2.2, 7].forEach(function (y, i) { finger(-5.4 + (i === 3 ? 1.4 : 0), y + 0.6, 5.6, y, 3.9); });
            finger(6, -8.5, -2.4, -11.6, 4.3);
            p.line('M-2 -5V6.5', dark, 0.9);
        }
        c.restore();
    }
    // The middle of a bent arm: outwards and a little down
    const elbow = function (from, to, side) { const far = Math.hypot(to[0] - from[0], to[1] - from[1]), out = Math.max(6, 34 - far * 0.3); return [(from[0] + to[0]) / 2 + side * out, (from[1] + to[1]) / 2 + 12]; };
    const wearOf = function (place, who) { const town = WARDROBE[place] || WARDROBE.fes; return town[who === 'girl' ? 'girl' : 'boy']; };
    // The nafar wears the clothes of the men of the town, always long
    function elderWear(place) {
        const boy = wearOf(place, 'boy'), long = CUT_OF[boy.robe] === 'long' || boy.robe === 'daraa', hat = boy.hat[0] === 'cap' || boy.hat[0] === 'bonnet' ? ['taguia', '#ffffff', '#2c8a63'] : boy.hat;
        return Object.assign({}, boy, { robe: long ? boy.robe : 'djellaba', colors: ['#f7eedb', long ? boy.colors[1] : '#e3d3ae'], print: null, neck: null, over: boy.over, hat: hat, shoes: babouche() });
    }

    function cast() {
        let kept = {};
        // Paints once by night and once by firelight, then lays the second over the first
        function both(ctx, name, box, draw, glow) {
            const at = ctx.getTransform ? ctx.getTransform() : { a: 1, b: 0 }, size = Math.min(4, Math.max(0.5, Math.ceil(Math.hypot(at.a, at.b) * 8) / 8)), key = name + '|' + size;
            if (!kept[key]) kept[key] = [night, fire].map(function (tone) {
                const canvas = document.createElement('canvas'), c = canvas.getContext('2d');
                canvas.width = Math.ceil(box[2] * size); canvas.height = Math.ceil(box[3] * size);
                c.scale(size, size);
                c.translate(-box[0], -box[1]);
                draw(pen(c, tone));
                return canvas;
            });
            const alpha = ctx.globalAlpha;
            ctx.drawImage(kept[key][0], box[0], box[1], box[2], box[3]);
            if (glow > 0.02) { ctx.globalAlpha = alpha * Math.min(1, glow); ctx.drawImage(kept[key][1], box[0], box[1], box[2], box[3]); ctx.globalAlpha = alpha; }
        }
        const toneOf = function (glow) { const part = Math.max(0, Math.min(1, glow)), done = {}; return function (color) { return done[color] || (done[color] = mix(night(color), fire(color), part)); }; };

        /* A child. o: { place, who, look: number that changes the colours, skin and hair, hand: [x, y] raised or none, up: both arms in the air (0 to 1),
           step: walk, hop: height of the jump, sway: lean of the head, eyes: [x, y], mood, blink, glow }
           who can be elder: a grandfather. arms: [left, right], each { to: [x, y], bend, turn, pose, size } with a real hand, or null for an arm that hangs;
           hold: draws what the hands hold, between the palms and the fingers; seated: no legs */
        function figure(ctx, o) {
            const look = o.look || 0, who = o.who === 'girl' || o.who === 'elder' ? o.who : 'boy', wear = who === 'elder' ? elderWear(o.place) : wearOf(o.place, who), color = wear.colors[look % wear.colors.length], skin = SKINS[look % SKINS.length], p = pen(ctx, toneOf(o.glow));
            const name = [o.place, who, look].join(), swing = Math.sin(o.step || 0), sway = o.sway || 0, sleeve = SLEEVES[wear.robe], cut = CUT_OF[wear.robe], up = o.up || 0;
            ctx.save();
            ctx.translate(0, -(o.hop || 0));
            // Legs
            if (!o.seated) [-1, 1].forEach(function (side) {
                const x = side * 12 + swing * side * 5, y = -Math.max(0, swing * side) * 7;
                if (cut === 'tunic' || cut === 'short') p.both('M' + (side * 12 - 8.5) + ' -44h17L' + (x + 7) + ' ' + (y - 9) + 'h-14z', wear.legs || color, 2, true);
                else p.both('M' + (x - 5) + ' -24h10V' + (y - 6) + 'h-10z', skin, 1.8, true);
                SHOES[wear.shoes[0]](p, x, y, wear.shoes[1], skin);
            });
            const hang = up > 0.05 ? [47 + 3 * Math.sin(up * 30), -143] : o.hand ? [42, -58 - swing * 5] : [37 + swing * 4, -45];
            both(ctx, 'body' + name, [-62, -104, 124, 106], function (q) { clothes(q, wear, color); }, o.glow);
            if (!o.arms || !o.arms[1]) {
                arm(p, [21, -79], up > 0.05 ? [52, -96] : [41, -68], hang, sleeve, color, wear.trim, skin);
                if (o.arms) hand(p, hang, 0.3, skin, false, 'grip', 0.72); else p.dot(hang[0], hang[1], 5.8, skin, 1.8);
            }
            if (!o.hand && (!o.arms || !o.arms[0])) {
                const other = up > 0.05 ? [-47 - 3 * Math.sin(up * 30), -143] : [-37 + swing * 4, -45];
                arm(p, [-21, -79], up > 0.05 ? [-52, -96] : [-41, -68], other, sleeve, color, wear.trim, skin);
                if (o.arms) hand(p, other, -0.3, skin, false, 'grip', -0.72); else p.dot(other[0], other[1], 5.8, skin, 1.8);
            }
            // The head
            ctx.save();
            ctx.translate(sway * 3, HEAD + Math.abs(sway));
            ctx.rotate(sway * 0.05);
            both(ctx, 'head' + name, [-62, -72, 124, 146], function (q) { headOf(q, who, wear, color, skin, look); }, o.glow);
            faceOf(p, { look: o.eyes || [0, 0], blink: o.blink, mood: o.mood || 'calm', who: who }, skin);
            ctx.restore();
            ctx.restore();
            if (o.arms) {
                const list = o.arms.map(function (one, i) { return one && { from: [i ? 21 : -21, -79 - (o.hop || 0)], side: i ? 1 : -1, one: one }; }).filter(Boolean);
                list.forEach(function (item) { arm(p, item.from, item.one.bend || elbow(item.from, item.one.to, item.side), item.one.to, sleeve, color, wear.trim, skin); hand(p, item.one.to, item.one.turn, skin, true, item.one.pose, item.one.size); });
                if (o.hold) o.hold(ctx);
                list.forEach(function (item) { hand(p, item.one.to, item.one.turn, skin, false, item.one.pose, item.one.size); });
            }
            // The arm that turns the jex passes in front of everything
            if (o.hand) {
                const hop = o.hop || 0, from = [-21, -80 - hop];
                arm(p, from, [-62, -104 - hop], o.hand, sleeve, color, wear.trim, skin);
                p.dot(o.hand[0], o.hand[1], 7, skin, 1.9);
                p.line('M' + (o.hand[0] - 4) + ' ' + (o.hand[1] - 1.5) + 'h7M' + (o.hand[0] - 4) + ' ' + (o.hand[1] + 2) + 'h7', mix(skin, '#7a2a1a', 0.45), 1.3, true);
            }
        }

        /* The nafar walks through the streets with his long horn to wake people up before dawn */
        function nafar(ctx, o) {
            const wear = elderWear(o.place), color = wear.colors[0], skin = SKINS[1], p = pen(ctx, toneOf(o.glow)), swing = Math.sin(o.step), sleeve = SLEEVES[wear.robe];
            [-1, 1].forEach(function (side) { const x = side * 13 + swing * side * 7; SHOES.babouche(p, x, -Math.max(0, swing * side) * 6, '#f3c24a'); });
            ctx.save();
            ctx.translate(0, 6);
            ctx.scale(1.12, 1.54);
            both(ctx, 'elder' + o.place, [-62, -104, 124, 106], function (q) { clothes(q, wear, color); }, o.glow);
            ctx.restore();
            ctx.save();
            ctx.translate(2, -158);
            ctx.scale(0.94, 0.94);
            both(ctx, 'old' + o.place, [-62, -72, 124, 146], function (q) { headOf(q, 'elder', wear, color, skin, 0); }, o.glow);
            faceOf(p, { look: [0.7, o.blowing ? -0.6 : 0], blink: o.blowing, mood: 'calm', who: 'elder' }, skin);
            ctx.restore();
            // The horn, held with both hands
            const turn = o.blowing ? -0.6 : 0.42, mouth = [16, -142], hold = [mouth[0] + Math.cos(turn) * 44, mouth[1] + Math.sin(turn) * 44], far = [mouth[0] + Math.cos(turn) * 70, mouth[1] + Math.sin(turn) * 70];
            arm(p, [-20, -120], [10, -84], hold, sleeve, color, wear.trim, skin);
            ctx.save();
            ctx.translate(mouth[0], mouth[1]);
            ctx.rotate(turn);
            p.both('M0 -3h128q14 -4 24 -15v36q-10 -11 -24 -15h-128z', '#f3c24a', 2.2);
            p.line('M40 -3v6M78 -3v6M116 -3v6', '#a8641a', 3);
            ctx.restore();
            p.dot(hold[0], hold[1], 6.5, skin, 1.8);
            arm(p, [24, -118], [48, -96], far, sleeve, color, wear.trim, skin);
            p.dot(far[0], far[1], 6.5, skin, 1.8);
        }

        /* The neighbour at her window, in her night clothes, with a bucket. side: 1 when the house is on the left */
        function neighbour(ctx, side, angry, place, time) {
            const p = pen(ctx, fire), robe = wearOf(place, 'girl').colors[1], skin = SKINS[2];
            ctx.save();
            ctx.scale(side, 1);
            p.both('M-34 4Q-32 -26 -12 -29H12Q32 -26 34 4z', robe);
            p.line('M-9 -28Q0 -17 9 -28', '#ffffff', 3);
            ctx.save();
            ctx.translate(0, -50 + (angry ? Math.sin(time * 40) * 0.8 : 0));
            ctx.scale(0.86, 0.86);
            p.both('M-31 6Q-36 -36 0 -37Q36 -36 31 6Q30 20 24 22H-24Q-30 20 -31 6z', '#5a3140', 1.8);
            p.fill(FACE, skin); p.line(FACE, INK, 2.2);
            p.both('M-31 0Q-33 -36 0 -37Q33 -36 31 0Q24 -16 0 -20Q-24 -16 -31 0z', '#8a5ac0', 2);
            // Curlers
            [[-24, -24, -0.8], [-12, -34, -0.35], [2, -37, 0], [15, -33, 0.4], [26, -23, 0.8]].forEach(function (at) { p.oval(at[0], at[1], 7, 5, '#ff9fc4', 1.6, at[2]); p.line('M' + (at[0] - 3) + ' ' + at[1] + 'h6', '#d8608f', 1.6); });
            p.oval(-18, 11, 5.5, 3.6, '#f08a80'); p.oval(18, 11, 5.5, 3.6, '#f08a80');
            [-11, 11].forEach(function (x) { p.oval(x, 1, 7, angry ? 8.5 : 4.5, '#ffffff', 1.6); p.dot(x + 2, 2, 3.4, '#160b12'); });
            p.line('M-19 -13L-5 -7M19 -13L5 -7', HAIR, 3.4);
            p.line('M-2.5 9Q0 11.5 2.5 9', '#a8583c', 2);
            if (angry) { p.both('M-9 15Q0 11 9 15Q11 27 0 27Q-11 27 -9 15z', '#7a1f2a', 1.8); p.fill('M-6 15.5Q0 13 6 15.5V18H-6z', '#ffffff'); } else p.line('M-7 19Q0 14 7 19', INK, 2.4);
            ctx.restore();
            // Curved hands around the bucket
            ctx.translate(32, -22);
            ctx.rotate(angry ? 0.95 : 0);
            p.line('M-13 -14Q0 -36 13 -14', '#cfe0ee', 2.4);
            p.both('M-16 -14h32l-5 30h-22z', '#3f9dff');
            p.oval(0, -14, 16, 4.5, '#bfe4ff', 1.8);
            p.line('M-12 -2h24', '#a8d6ff', 3);
            p.dot(-14, 2, 5.5, skin, 1.6); p.dot(13, 2, 5.5, skin, 1.6);
            ctx.restore();
        }

        // The cat holds its lantern with the tail, whose end is at -38, -58
        function cat(ctx, step, glow) {
            const p = pen(ctx, toneOf(glow)), fur = '#ef9440', stripe = '#c8662a', swing = Math.sin(step) * 6;
            p.line('M-21 -22Q-42 -20 -38 -56', INK, 10); p.line('M-21 -22Q-42 -20 -38 -56', fur, 6); p.line('M-39 -46L-38 -57', '#fff3e0', 6);
            [[-18, swing], [-9, -swing], [10, swing], [18, -swing]].forEach(function (leg, i) { const x = leg[0] + leg[1]; p.line('M' + leg[0] + ' -16L' + x + ' -4', INK, 10.5, true); p.line('M' + leg[0] + ' -16L' + x + ' -4', i % 2 ? fur : stripe, 6.5, true); p.oval(x + 1.5, -2.5, 5, 3.2, '#fff3e0', 1.5); });
            p.oval(-2, -22, 26, 13.5, fur, 2.2);
            p.line('M-14 -34q2 5 -1 9M-5 -35q2 6 -1 10M4 -35q2 6 -1 10', stripe, 3.2);
            ctx.save();
            ctx.translate(25, -38);
            ctx.rotate(Math.sin(step) * 0.04);
            p.both('M-16 -7L-17 -25L-4 -15zM16 -7L17 -25L4 -15z', fur, 2); p.fill('M-13 -11L-14 -20L-7 -14zM13 -11L14 -20L7 -14z', '#ffb0a0');
            p.oval(0, 0, 19, 16.5, fur, 2.2);
            p.oval(0, 7, 10, 7, '#fff3e0');
            p.line('M0 -15v6M-6 -14l1 5M6 -14l-1 5', stripe, 2.6);
            [-8, 8].forEach(function (x) { p.oval(x, -2, 5.2, 6.2, '#e6ff9a', 1.5); p.oval(x + 1, -1.5, 2.2, 4.6, '#160b12'); p.dot(x - 0.5, -4, 1.3, '#ffffff'); });
            p.fill('M-2.5 4h5l-2.5 3z', '#d8506a');
            p.line('M0 7Q-3 11 -6 8M0 7Q3 11 6 8', INK, 1.7); p.line('M-12 5L-25 3M-12 8L-24 11M12 5L25 3M12 8L24 11', '#fff3e0', 1.2);
            ctx.restore();
            p.line('M13 -26Q22 -19 34 -23', '#2f9ad0', 4.5); p.dot(23, -20, 3.6, '#ffd04a', 1.4);
        }
        return { figure: figure, nafar: nafar, neighbour: neighbour, cat: cat, clear: function () { kept = {}; } };
    }

    // A child alone on a small canvas, for the choice before the game
    function portrait(canvas, o) {
        const c = canvas.getContext('2d'), k = canvas.height / 200;
        c.setTransform(k, 0, 0, k, canvas.width / 2 + 16 * k, canvas.height - 9 * k);
        c.fillStyle = 'rgba(0,0,0,.28)';
        c.beginPath(); c.ellipse(0, -1, 36, 6, 0, 0, TAU); c.fill();
        cast().figure(c, Object.assign({ glow: 1, mood: 'happy', eyes: [0, 0], step: 0 }, o));
        if (o.hand) art.jex(c, o.hand, [o.hand[0] - 17, o.hand[1] + 74], { r: 9, colors: o.fire });
    }
    window.RamadanGamePeople = {
        cast: cast, portrait: portrait, towns: Object.keys(WARDROBE),
        // For the large hands of the olive game: skin, colour of the sleeve and its braid
        looks: function (place, who, look) { const wear = who === 'elder' ? elderWear(place) : wearOf(place, who); return { skin: SKINS[(look || 0) % SKINS.length], sleeve: wear.colors[(look || 0) % wear.colors.length], trim: wear.trim }; }
    };
}());
