/* The colours of the zellige game: the moods that the player chooses, and the surprises.
   A mood or a story is a list of colours seen together in Morocco. A recipe says where they go, as on old walls: stars that trade their colours,
   ribbons in colour and white pieces, light stars on a dark ground, only two colours... Then the places are searched: two pieces that touch are never alike,
   a little white lets the others breathe, black stays in the small pieces.
   ZelligeColors.mood(panelOf, name) gives { way, how, sets }, always the same; ZelligeColors.surprise(panelOf, shuffle, last) gives also { story }.
   panelOf(way): the pattern with its pieces divided in this way, see js/zellige-game-designs.js. Names of the moods, the stories and the recipes: _data/zellige_game.yml */
(function () {
    'use strict';

    const Z = window.ZelligeShapes;
    if (!Z) return;
    const LETTERS = ['W', 'K', 'M', 'N', 'A', 'B'];
    // W ground, K dark, M main, N second, A accent, B small accent; a dash: this mood does without
    const palette = function (text) { const out = {}; text.split(' ').forEach(function (id, i) { if (id !== '-') out[LETTERS[i]] = id; }); return out; };

    /* ---------- The moods: colours, then the recipes for each family of patterns ----------
       star: rosettes; band: rosettes between ribbons; ring: the large rosette; arch: shoulders and steps; row: scales and bricks; shop: the patterns of the workshop */
    const MOODS = {
        old: ['byed khel braya qehwi khabouri zenjari', { star: 'classic', band: 'classic', ring: 'classic', arch: 'classic', row: 'classic', shop: 'classic' }],
        saadi: ['byed khel farouzi asli tirkwa khabouri', { star: 'classic', band: 'ribbon', ring: 'trade', arch: 'arches', row: 'slant', shop: 'trade' }],
        boujloud: ['byed zenjari braya farouzi tin -', { star: 'light', band: 'classic', ring: 'light', arch: 'light', row: 'slant', shop: 'light' }],
        mansour: ['byed khel zenjari tirkwa asli farouzi', { star: 'trade', band: 'classic', ring: 'trade', arch: 'classic', row: 'chance', shop: 'classic' }],
        sea: ['byed - braya farouzi chibi -', { star: 'trade', band: 'trade', ring: 'trade', arch: 'rows', row: 'wave', shop: 'trade' }],
        green: ['byed - zenjari khezzi nanai -', { star: 'light', band: 'trade', ring: 'light', arch: 'classic', row: 'classic', shop: 'light' }],
        ink: ['byed - khel - - -', { star: 'split', band: 'ribbon', ring: 'duo', arch: 'split', row: 'slant', shop: 'duo' }],
        night: ['byed braya khabouri chibi farouzi zefzoufi', { star: 'night', band: 'night', ring: 'night', arch: 'night', row: 'wave', shop: 'night' }],
        emerald: ['byed khezzi zenjari nanai khabouri asli', { star: 'night', band: 'night', ring: 'halo', arch: 'trade', row: 'wave', shop: 'night' }],
        pool: ['byed braya tirkwa chibi farouzi nanai', { star: 'halo', band: 'halo', ring: 'halo', arch: 'rows', row: 'wave', shop: 'classic' }],
        mint: ['byed zenjari qesbouri nanai asli khabouri', { star: 'turn', band: 'turn', ring: 'turn', arch: 'classic', row: 'chance', shop: 'classic' }],
        palm: ['bej khezzi zenjari asli ziti khabouri', { star: 'classic', band: 'trade', ring: 'classic', arch: 'classic', row: 'slant', shop: 'trade' }],
        olive: ['bej denjali ziti qesbouri khabouri -', { star: 'each', band: 'each', ring: 'trade', arch: 'arches', row: 'chance', shop: 'classic' }],
        honey: ['byed khel khabouri asli qehwi -', { star: 'trade', band: 'ribbon', ring: 'halo', arch: 'trade', row: 'wave', shop: 'classic' }],
        dunes: ['bej qehwi asli khabouri limouni byed', { star: 'halo', band: 'halo', ring: 'halo', arch: 'rows', row: 'wave', shop: 'trade' }],
        earth: ['bej zefzoufi tin hmer khabouri byed', { star: 'light', band: 'classic', ring: 'classic', arch: 'classic', row: 'slant', shop: 'light' }],
        caftan: ['byed khel zefzoufi khabouri hmer -', { star: 'trade', band: 'trade', ring: 'light', arch: 'trade', row: 'classic', shop: 'classic' }],
        roses: ['byed zefzoufi fanidi werdi zenjari hmer', { star: 'turn', band: 'turn', ring: 'turn', arch: 'arches', row: 'chance', shop: 'classic' }],
        lavender: ['byed denjali mouf chibi khabouri werdi', { star: 'each', band: 'each', ring: 'trade', arch: 'rows', row: 'wave', shop: 'trade' }],
        orange: ['byed khezzi limouni zenjari khabouri qesbouri', { star: 'trade', band: 'classic', ring: 'classic', arch: 'classic', row: 'chance', shop: 'classic' }],
        villa: ['byed khel rmadi asli bej -', { star: 'each', band: 'trade', ring: 'trade', arch: 'rows', row: 'classic', shop: 'trade' }],
        royal: ['byed khel zefzoufi khabouri braya zenjari', { star: 'turn', band: 'turn', ring: 'turn', arch: 'arches', row: 'chance', shop: 'each' }]
    };
    // Tetouan has five colours only: white, yellow, green, blue and black
    const NORTH_MOODS = {
        old: ['abyed khel_t zreq sfer khder -', 'own'], sea: ['abyed - zreq - - -', 'duo'], green: ['abyed - khder - - -', 'duo'], ink: ['abyed - khel_t - - -', 'duo'], honey: ['abyed khel_t sfer - - -', 'classic'],
        night: ['abyed khel_t sfer zreq - -', 'night'], pool: ['abyed zreq khder - - -', 'trade'], palm: ['abyed khel_t khder sfer - -', 'light'], royal: ['abyed khel_t zreq sfer khder -', 'each']
    };

    /* ---------- The stories of the surprise: calm ones with two or three colours, old walls and towns, and the feast ---------- */
    const STORIES = {
        calm: {
            koutoubia: 'byed - zenjari - - -', courtyard: 'byed - braya - - -', oudayas: 'byed - farouzi braya - -', almondmilk: 'byed - asli bej - -', nous: 'bej qehwi asli byed - -', sardines: 'byed braya rmadi chibi - -', clay: 'byed qehwi tin - - -',
            veil: 'byed braya farouzi - - -', moon: 'khel - byed rmadi - -', tiznit: 'byed khel rmadi zefzoufi - -', rosewater: 'byed zefzoufi fanidi werdi - -', dakhla: 'byed - tirkwa chibi - -', gold: 'khel - khabouri byed - -', argan: 'bej qehwi ziti khabouri - -',
            tea: 'byed zenjari nanai asli - -', snow: 'byed braya chibi - - -', jellaba: 'byed khel bej rmadi - -', beni: 'byed - khel bej - -', honeycomb: 'byed khel khabouri asli - -'
        },
        wall: {
            fez: 'byed khel braya farouzi tirkwa khabouri', nejjarine: 'byed khel braya qehwi zenjari khabouri', boujloud: 'byed braya farouzi tin zenjari -', mansour: 'byed khel zenjari tirkwa asli farouzi', benyoussef: 'byed khel zenjari khabouri farouzi -',
            tombs: 'byed khel asli farouzi tirkwa -', telouet: 'byed khel tirkwa hmer khabouri -', bahia: 'byed khel khabouri zenjari farouzi zefzoufi', volubilis: 'bej khel zefzoufi asli rmadi byed', tannery: 'byed khel khabouri zefzoufi qehwi tirkwa',
            olives: 'byed denjali ziti qesbouri khabouri -', cedar: 'byed khezzi qesbouri qehwi zenjari -', essaouira: 'byed braya farouzi asli chibi -', dates: 'bej qehwi asli ziti khabouri byed', kasbah: 'bej qehwi tin farouzi khabouri -', garden: 'byed khezzi tirkwa khabouri zenjari qesbouri',
            jewels: 'byed khel tirkwa hmer rmadi khabouri', caftan: 'byed denjali zenjari khabouri zefzoufi -'
        },
        feast: {
            saffron: 'byed denjali khabouri mouf hmer -', chaouen: 'byed braya farouzi chibi fanidi khabouri', roses: 'byed zenjari fanidi hmer werdi khabouri', henna: 'byed khezzi limouni qehwi khabouri zenjari', merzouga: 'bej braya limouni khabouri chibi -',
            dyers: 'byed khel farouzi khabouri hmer zenjari', pomegranate: 'byed zefzoufi hmer khabouri zenjari werdi', stork: 'byed khel chibi hmer limouni -', poppies: 'byed khel hmer zenjari qesbouri khabouri', clementine: 'byed khezzi limouni qesbouri khabouri -', peacock: 'byed braya tirkwa zenjari mouf khabouri',
            jamaa: 'khel byed khabouri limouni hmer tirkwa', ouzoud: 'byed khezzi tirkwa tin chibi khabouri', almond: 'byed qehwi fanidi chibi werdi zenjari', ifrane: 'byed qehwi limouni khabouri hmer ziti', spices: 'byed zefzoufi khabouri limouni ziti qehwi', dawn: 'byed denjali fanidi limouni khabouri chibi',
            tbourida: 'byed khel zefzoufi khabouri bej zenjari', gnaoua: 'byed khel hmer khabouri farouzi zenjari', agadir: 'byed braya limouni khabouri fanidi chibi', cherries: 'byed zefzoufi hmer nanai zenjari -', figs: 'byed denjali mouf ziti khabouri nanai', eid: 'braya byed khabouri chibi mouf -', wedding: 'byed zefzoufi zenjari khabouri fanidi hmer', azilal: 'byed khel limouni tirkwa fanidi khabouri'
        }
    };
    const NORTH = {
        dove: 'abyed - zreq - - -', rif: 'abyed khel_t khder sfer - -', martil: 'abyed khel_t zreq sfer - -', sun: 'abyed khel_t sfer zreq - -', medina: 'khel_t - abyed sfer - -', feddan: 'abyed khel_t zreq khder sfer -', dersa: 'abyed zreq khder - - -', sanaa: 'abyed khel_t sfer khder zreq -'
    };

    /* ---------- How the eye sees two colours side by side ---------- */
    const eyes = {}, seen = function (id) {
        if (eyes[id]) return eyes[id];
        const v = [1, 3, 5].map(function (i) { const c = parseInt(Z.COLORS[id].substr(i, 2), 16) / 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); });
        const l = Math.cbrt(0.4122 * v[0] + 0.5363 * v[1] + 0.0514 * v[2]), m = Math.cbrt(0.2119 * v[0] + 0.6807 * v[1] + 0.1074 * v[2]), s = Math.cbrt(0.0883 * v[0] + 0.2817 * v[1] + 0.63 * v[2]);
        // Lightness, then green to red, then blue to yellow (Oklab)
        return (eyes[id] = [0.2105 * l + 0.7936 * m - 0.0041 * s, 1.978 * l - 2.4286 * m + 0.4506 * s, 0.0259 * l + 0.7828 * m - 0.8087 * s]);
    };
    const light = function (id) { return seen(id)[0]; }, CLEAR = 0.22, clashes = {};
    // 0: the line between them is clear; 1: the pieces melt together. Two strong colours of the same lightness tremble
    function clash(a, b) {
        if (a === b) return 1.1;
        const key = a < b ? a + b : b + a;
        if (clashes[key] === undefined) {
            const p = seen(a), q = seen(b), far = Math.hypot((p[0] - q[0]) * 1.2, (p[1] - q[1]) * 0.9, (p[2] - q[2]) * 0.9), strong = Math.min(Math.hypot(p[1], p[2]), Math.hypot(q[1], q[2]));
            clashes[key] = Math.pow(Math.max(0, CLEAR - far) / CLEAR, 1.3) + (strong > 0.07 ? Math.max(0, 0.09 - Math.abs(p[0] - q[0])) * 4 : 0);
        }
        return clashes[key];
    }

    /* ---------- A pattern, read once: its groups of pieces, their size, and what touches what ---------- */
    const WHITE = ['byed', 'abyed'], BLACK = ['khel', 'khel_t'];
    function read(panel) {
        if (panel.seen) return panel.seen;
        const sides = {}, touch = {}, across = {}, areas = [], own = []; let lines = 0, room = 0;
        const name = function (p, q) { return Math.round((p[0] + q[0]) * 200) + ',' + Math.round((p[1] + q[1]) * 200); }, add = function (list, a, b, long) { const key = Math.min(a, b) + '_' + Math.max(a, b); list[key] = (list[key] || 0) + long; };
        panel.tiles.forEach(function (tile) {
            const list = Z.flat(tile.points, 3); let sum = 0;
            own[tile.set] = tile;
            list.forEach(function (p, i) {
                const q = list[(i + 1) % list.length], at = name(p, q), long = Math.hypot(p[0] - q[0], p[1] - q[1]), other = sides[at];
                sum += p[0] * q[1] - q[0] * p[1];
                if (other === undefined) { sides[at] = tile.set; return; }
                lines += long;
                // Pieces of the same group always have the same colour: nothing to compare
                if (other !== tile.set) add(touch, other, tile.set, long);
            });
            areas[tile.set] = (areas[tile.set] || 0) + Math.abs(sum); room += Math.abs(sum);
        });
        // The pieces on both sides of a ribbon
        if (panel.band) panel.tiles.forEach(function (tile) { if (tile.key !== 'band') return; const p = tile.points, one = sides[name(p[1], p[2])], two = sides[name(p[4], p[5])]; if (one !== undefined && two !== undefined && one !== two) add(across, one, two, Math.hypot(p[1][0] - p[2][0], p[1][1] - p[2][1])); });
        const pairs = function (list) { return Object.keys(list).map(function (key) { const ends = key.split('_'); return [+ends[0], +ends[1], list[key] / lines]; }); };
        const groups = [];
        for (let i = 0; i < panel.sets; i++) {
            const text = panel.keys ? panel.keys[i] : '', cut = text.split('#'), letter = /^\D+\d+([abo])/.exec(cut[0]);
            groups.push({ i: i, name: cut[0], n: cut.length > 1 ? +cut[1] : -1, star: letter ? 'abo'.indexOf(letter[1]) : 0, share: (areas[i] || 0) / room, tile: own[i] || null });
        }
        return (panel.seen = { groups: groups, touch: pairs(touch), across: pairs(across) });
    }

    /* ---------- The recipes ----------
       For each group of pieces: [variable, letters]. Groups with the same variable wear the same colour; the first letter is preferred, a clash takes the next one */
    const pick = function (list, i) { return list[((i % list.length) + list.length) % list.length]; };
    // What a piece is in a rosette
    const KINDS = [[/^band/, 'band'], [/^c8$/, 'seed'], [/^p8$/, 'spike'], [/^d8$/, 'gap'], [/^c/, 'heart'], [/^p/, 'petal'], [/^d/, 'dart'], [/^s(8|12)[ab]/, 'big'], [/^s/, 'small'], [/^v/, 'field']];
    const kindOf = function (name) { return KINDS.filter(function (one) { return one[0].test(name); })[0][1]; };
    // A list has one entry for each star (or for each group n, when the way divides them); tint and deep: fields and darts between ribbons
    const STAR = {
        trade: { heart: ['NAB', 'MAB', 'MNB'], petal: ['MN', 'NM', 'AM'], big: ['M', 'N'], dart: 'WK', field: 'WBK', small: 'AKB', spike: 'KM', seed: 'AWB', gap: 'W', tint: 'ANMB', deep: 'KW', band: 'W' },
        each: { way: 'stars', heart: ['NAB', 'AMB', 'MNB', 'NAB'], petal: ['M', 'N', 'A', 'M'], big: ['M', 'N', 'A', 'M'], dart: 'WK', field: 'WBK', small: 'KBA', spike: 'KB', seed: 'WAB', gap: 'W', tint: 'WBK', deep: 'KW', band: 'WK' },
        night: { dark: 0.75, heart: ['BAK', 'AMK'], petal: ['MN', 'NM', 'AW'], big: ['M', 'N'], dart: 'KW', field: 'K', small: 'WAM', spike: 'AW', seed: 'BM', gap: 'KW', tint: 'K', deep: 'KW', band: 'W' },
        light: { heart: ['NAK', 'ANK'], petal: 'W', big: 'W', dart: 'KM', field: 'MNK', small: 'ANB', spike: 'NK', seed: 'WA', gap: 'W', tint: 'MN', deep: 'K', band: 'K' },
        ribbon: { white: 0.75, heart: ['MA', 'NA'], petal: 'W', big: 'W', dart: 'NM', field: 'W', small: 'AN', spike: 'N', seed: 'A', gap: 'W', tint: 'W', deep: 'AN', band: 'KM' },
        split: { heart: ['WN', 'MN'], petal: ['MN', 'W', 'M'], big: ['M', 'W'], dart: ['W', 'MN', 'W'], field: function (g) { const a = /\d[ao]/.test(g.name), b = /\db/.test(g.name); return a && b ? 'WN' : b ? 'M' : 'W'; }, small: 'MNA', spike: 'MK', seed: 'WA', gap: 'W', tint: 'MN', deep: 'W', band: 'W' },
        duo: { heart: ['MW', 'WM'], petal: ['MW', 'MW'], big: ['MW', 'WM'], dart: 'WM', field: 'WM', small: 'MW', spike: 'MW', seed: 'WM', gap: 'WM', tint: 'MW', deep: 'MW', band: 'W' },
        turn: { way: 'turn', heart: ['AK', 'BK'], petal: true, big: ['M', 'N'], dart: ['W', 'K'], field: 'WB', small: 'AKB', spike: 'KA', seed: 'AW', gap: 'W', tint: 'MNAB', deep: ['K', 'W'], band: 'W' },
        halo: { way: 'halo', heart: ['ABK', 'MBK', 'NMK'], petal: ['MN', 'NA', 'AM'], big: ['M', 'N', 'A'], dart: ['W', 'W', 'WK'], field: ['W', 'WN', 'WA'], small: ['AK', 'BK', 'MK'], spike: ['N', 'K', 'K'], seed: ['A', 'A', 'W'], gap: 'W', tint: ['NA', 'AM', 'MN'], deep: ['K', 'K', 'W'], band: 'W' }
    };
    const star = function (name) {
        const plan = STAR[name];
        return function (g, panel) {
            const kind = kindOf(g.name), turn = plan.way === 'turn', key = panel.band && kind === 'field' ? 'tint' : panel.band && kind === 'dart' ? 'deep' : kind, rule = plan[key];
            // Around the star: three colours for twelve petals, two for the others
            if (turn && kind === 'petal') { const list = /12/.test(g.name) ? ['MN', 'NA', 'AM'] : /16/.test(g.name) ? ['MN', 'NM', 'AN', 'NM'] : ['MN', 'NM'], one = pick(list, g.n + g.star); return [kind + one, one]; }
            if (typeof rule === 'function') return [g.name, rule(g)];
            if (typeof rule === 'string') return [kind === 'field' || kind === 'small' ? g.name : kind, rule];
            const at = plan.way && g.n >= 0 ? g.n : g.star; return [(kind === 'field' || kind === 'small' ? g.name : kind) + at % rule.length, pick(rule, at)];
        };
    };
    // The large rosette, ring after ring: core ray dart k1 r1 b1 b2 t1 k2 k3 k4 k5 r2 b3 b4 b5 b6
    const RING = ['core', 'ray', 'dart', 'k1', 'r1', 'b1', 'b2', 't1', 'k2', 'k3', 'k4', 'k5', 'r2', 'b3', 'b4', 'b5', 'b6'];
    const ring = function (letters, way) { return { way: way || '', of: function (g) { const at = RING.indexOf(g.name), list = letters[at]; return Array.isArray(list) ? [g.name + g.n % list.length, pick(list, g.n)] : [g.name, list]; } }; };
    // Shoulders and steps: band arch step shade corner kite roof eye inside petal leaf2 leaf ground stone cup
    const ARCH = ['band', 'arch', 'step', 'shade', 'corner', 'kite', 'roof', 'eye', 'inside', 'petal', 'leaf2', 'leaf', 'ground', 'stone', 'cup'];
    const arches = function (letters, way) { return { way: way || '', of: function (g) { const at = ARCH.indexOf(g.name), list = letters[at]; return Array.isArray(list) ? [g.name + g.n % list.length, pick(list, g.n)] : [g.name, list]; } }; };
    const each = function (text) { return text.split(' ').map(function (one) { return one.indexOf('/') < 0 ? one : one.split('/'); }); };
    const RECIPES = {
        ring: {
            classic: ring(each('A M W B K W M N W A M N W K W M M')), trade: ring(each('M N W A K N W M W N A M W K W N N')), night: Object.assign(ring(each('B M K A K W K N K A M W K M K A A')), { dark: 0.75 }),
            light: ring(each('A W M K M W K N M W N A M W K M M')), duo: ring(each('MW M W MW W M W W M W M W M W M W W')), turn: ring(each('A M/N/A/M/N/A W/K B K W M N M/N/A N/A/M A/M/N M/N/A W K W M M'), 'turn'),
            halo: ring(each('B M W N K W K A W B A N K M W M M'))
        },
        arch: {
            classic: arches(each('M MN N W A AN K AB W NA MN NA W BA W')), trade: arches(each('N M M W NA A K A W MA NM MN W A W')), night: Object.assign(arches(each('M WN N K A N M A K NA WN MN K A K')), { dark: 0.75 }),
            light: arches(each('W W N M A A K A M WA W NA M A M')), split: arches(each('M/M M/W M/W W/M A/A A/A W/M M/W W/M M/W M/W M/W W/M M/W W/M'), 'rows'), duo: arches(each('M M M W W W W M W M M M W M W')),
            rows: arches(each('M/N M/N N/M W/W A/A A/A K/K A/A W/W N/M M/N N/M W/W A/A W/W'), 'rows'), arches: arches(each('M/N/M/A M/N/M/A K/K/K/K W A/A/N/N A/A/N/N K N/A/N/M W A/M/A/N M/N/M/A N/A/N/M W A W'), 'arches')
        }
    };
    // Scales and bricks: a pattern without a middle
    const rows = {
        classic: { way: '', of: function (g, panel) { return [g.name, panel.role(g.name)]; } },
        // From light to dark and back
        wave: { way: 'wave', sorted: true },
        slant: { way: 'slant', of: function (g) { return ['n' + g.n, pick(['M', 'W', 'N', 'WA'], g.n)]; } },
        chance: { way: 'chance', of: function (g) { return ['n' + g.n, pick(['M', 'W', 'N', 'A', 'WM', 'KB'], g.n)]; } }
    };
    // The panels of the workshop: the colours of the craftsman become other ones, from the widest to the smallest. White, black, then the others
    const SHOP = { classic: 'W K M N A B', trade: 'W K N M B A', night: 'K W M N A B', light: 'M K W N A B', duo: 'W M M W M W', split: 'M W W M W M' };

    /* ---------- The search: which colour of the list goes to each variable ---------- */
    const seeded = function (seed) { let v = seed; return function () { v = (v * 16807) % 2147483647; return v / 2147483647; }; };
    // of(group, panel): the recipe. plan.dark: how much of the wall may be dark, plan.white: how much may be white. loose: 0, always the same answer; more: a little luck
    function search(panel, of, colors, plan, any, loose) {
        const map = read(panel), vars = [], index = {}, where = [], near = {}, far = {};
        map.groups.forEach(function (g) {
            const rule = of(g, panel), name = rule[0];
            if (index[name] === undefined) {
                // The letters of the recipe first, then all the other colours, but they cost more
                const list = []; index[name] = vars.length;
                rule[1].split('').concat('-', LETTERS).forEach(function (letter) { if (letter === '-') { list.end = list.length; return; } const id = colors[letter]; if (id && !list.some(function (one) { return one.id === id; })) list.push({ id: id, cost: list.end === undefined ? list.length * 0.014 : 0.1 + list.length * 0.01 }); });
                if (loose) list.forEach(function (one) { one.cost += any() * loose; });
                vars.push({ share: 0, list: list });
            }
            vars[index[name]].share += g.share; where[g.i] = index[name];
        });
        const gather = function (from, to) { from.forEach(function (one) { const a = Math.min(where[one[0]], where[one[1]]), b = Math.max(where[one[0]], where[one[1]]); if (a !== b) to[a + '_' + b] = (to[a + '_' + b] || 0) + one[2]; }); return Object.keys(to).map(function (key) { const ends = key.split('_'); return [+ends[0], +ends[1], to[key]]; }); };
        const pairs = gather(map.touch, near), sides = gather(map.across, far), most = Math.max(0.24, plan.dark || 0);
        // Where the ground between the stars is wide, it may stay white
        const ground = panel.design && !panel.band ? map.groups.reduce(function (sum, g) { return sum + (/^v/.test(g.name) ? g.share : 0); }, 0.04) : 0, white = Math.max(plan.white || 0.52, ground);
        // look: only what the eye sees, without the preferences of the recipe
        const measure = function (now, look) {
            const share = {}, id = function (v) { return vars[v].list[now[v]].id; }; let sum = 0;
            pairs.forEach(function (one) { sum += one[2] * clash(id(one[0]), id(one[1])); });
            sides.forEach(function (one) { if (id(one[0]) === id(one[1])) sum += one[2] * 0.4; });
            vars.forEach(function (v, i) { const own = v.list[now[i]]; if (!look) sum += own.cost; share[own.id] = (share[own.id] || 0) + v.share; });
            const of2 = function (letter) { return share[colors[letter]] || 0; };
            // A little white everywhere, never too much; black in the small pieces; and the first colour is the widest
            sum += Math.max(0, (plan.dark ? 0.08 : 0.2) - of2('W')) + Math.max(0, of2('W') - white) + (colors.K && colors.K !== colors.M ? Math.max(0, of2('K') - most) : 0) + Math.max(0, of2('N') - of2('M')) * 0.3 + Math.max(0, of2('A') - of2('M')) * 0.4;
            [['M', 0.06], ['N', 0.05], ['A', 0.03], ['B', 0.01]].forEach(function (one) { if (colors[one[0]] && !of2(one[0])) sum += one[1]; });
            return sum;
        };
        let best = null, low = 99;
        for (let round = 0; round < 12; round++) {
            const now = vars.map(function (v) { return round ? Math.floor(Math.pow(any(), 2) * v.list.length) : 0; }); let cost = measure(now), moved = true;
            for (let pass = 0; moved && pass < 5; pass++) { moved = false; vars.forEach(function (v, i) { let kept = now[i]; v.list.forEach(function (one, k) { now[i] = k; const value = measure(now); if (value < cost - 1e-9) { cost = value; kept = k; moved = true; } }); now[i] = kept; }); }
            if (cost < low - 1e-9) { low = cost; best = now.slice(); }
        }
        const sets = {}; map.groups.forEach(function (g) { sets[g.i] = vars[where[g.i]].list[best[where[g.i]]].id; });
        return { sets: sets, weak: measure(best, true) };
    }
    const familyOf = function (panel) { return !panel.design ? 'shop' : panel.round ? 'ring' : panel.keys.indexOf('stone') >= 0 || panel.keys.indexOf('stone#0') >= 0 ? 'arch' : /^(scale|brick)/.test(panel.keys[0]) ? 'row' : panel.band ? 'band' : 'star'; };
    // One recipe on one pattern
    function cook(panelOf, name, colors, any, loose) {
        const plain = panelOf(''), family = familyOf(plain);
        if (family === 'shop') {
            const sum = {}, map = read(plain), own = function (g) { return g.tile.color; };
            if (name === 'own') { const sets = {}; map.groups.forEach(function (g) { sets[g.i] = own(g); }); return { way: '', how: 'classic', sets: sets, weak: 0 }; }
            map.groups.forEach(function (g) { sum[own(g)] = (sum[own(g)] || 0) + g.share; });
            const list = (SHOP[name] || SHOP.classic).split(' '), order = Object.keys(sum).sort(function (a, b) { return sum[b] - sum[a]; }), others = order.filter(function (id) { return WHITE.indexOf(id) < 0 && BLACK.indexOf(id) < 0; });
            const letter = function (id) { return WHITE.indexOf(id) >= 0 ? list[0] : BLACK.indexOf(id) >= 0 ? list[1] : list[2 + others.indexOf(id) % 4]; };
            const found = search(plain, function (g) { return name === 'each' ? ['g' + g.i, letter(own(g))] : [own(g), letter(own(g))]; }, colors, name === 'night' ? { dark: 0.7 } : {}, any, loose);
            return { way: '', how: name, sets: found.sets, weak: found.weak };
        }
        let how = name, plan = family === 'row' ? rows[how] : family === 'star' || family === 'band' ? STAR[how] : RECIPES[family][how];
        // Ribbons only where there are some; a pattern without petals does not turn
        if (family === 'star' && how === 'ribbon') plan = STAR[how = 'light'];
        if (family === 'band' && how === 'light') plan = STAR[how = 'ribbon'];
        if (how !== 'classic' && (!plan || (plan.way && plain.ways.indexOf(plan.way) < 0))) { how = family === 'row' ? 'wave' : 'trade'; plan = family === 'row' ? rows[how] : family === 'star' || family === 'band' ? STAR[how] : RECIPES[family][how]; }
        const panel = panelOf(plan && plan.way || '');
        if (plan && plan.sorted) {
            const sets = {}, count = panel.sets, list = ['W', 'M', 'N', 'K', 'A', 'B'].map(function (letter) { return colors[letter]; }).filter(function (id, i, all) { return id && all.indexOf(id) === i; }).slice(0, count).sort(function (a, b) { return light(b) - light(a); });
            read(panel).groups.forEach(function (g) { sets[g.i] = list[list.length < 3 ? g.n % list.length : Math.round(g.n * (list.length - 1) / (count - 1))]; });
            return { way: panel.way, how: how, sets: sets, weak: 0 };
        }
        const of = family === 'star' || family === 'band' ? (how === 'classic' ? function (g) { return [g.name, panel.role(g.name)]; } : star(how)) : plan.of, found = search(panel, of, colors, plan || {}, any, loose);
        return { way: panel.way, how: how, sets: found.sets, weak: found.weak };
    }
    function mood(panelOf, name) {
        const plain = panelOf(''), north = plain.city === 'tetouan', one = (north ? NORTH_MOODS : MOODS)[name] || (north ? NORTH_MOODS : MOODS).old;
        return cook(panelOf, north ? one[1] : one[1][familyOf(plain)], palette(one[0]), seeded(11), 0);
    }
    const moods = function (city) { return Object.keys(city === 'tetouan' ? NORTH_MOODS : MOODS); };

    /* ---------- The surprise ---------- */
    // The recipes that suit each kind of story
    const SUITS = {
        calm: { star: 'duo light split trade', band: 'ribbon trade duo ribbon', ring: 'duo light halo', arch: 'split light classic rows', row: 'wave slant classic', shop: 'duo light split classic' },
        wall: { star: 'classic trade each light', band: 'classic trade ribbon each', ring: 'classic trade light', arch: 'classic trade light arches', row: 'classic slant wave', shop: 'classic trade light' },
        feast: { star: 'each turn halo night trade', band: 'each turn halo night trade', ring: 'turn halo night trade', arch: 'arches rows night trade', row: 'chance wave slant', shop: 'each night trade classic' }
    };
    let bag = [], north = [];
    // The three kinds are mixed: after a feast, something calm. All the stories pass before one comes back
    const mixed = function (shuffle) { const all = []; Object.keys(STORIES).forEach(function (kind) { const list = shuffle(Object.keys(STORIES[kind])); list.forEach(function (story, i) { all.push([(i + Math.random() * 0.8) / list.length, kind, story]); }); }); return all.sort(function (a, b) { return b[0] - a[0]; }); };
    // last: the recipe of the last surprise, not twice in a row
    function surprise(panelOf, shuffle, last) {
        const plain = panelOf(''), family = familyOf(plain), city = plain.city;
        let kind = 'wall', story = '', text = '';
        if (city === 'tetouan') { if (!north.length) north = shuffle(Object.keys(NORTH)); story = north.pop(); text = NORTH[story]; kind = text.split('-').length > 4 ? 'calm' : text.indexOf('- -') > 0 ? 'wall' : 'feast'; }
        else { if (!bag.length) bag = mixed(shuffle); const one = bag.pop(); kind = one[1]; story = one[2]; text = STORIES[kind][story]; }
        const colors = palette(text), names = shuffle(SUITS[kind][family].split(' ')).sort(function (a, b) { return (a === last ? 1 : 0) - (b === last ? 1 : 0); });
        // The main colour gives the story its name: only the other ones change places
        if (colors.A && Math.random() < 0.5) { const other = colors.N; colors.N = colors.A; colors.A = other; }
        // Two colours only for the stories that have two
        const several = Object.keys(colors).length > 2, list = names.filter(function (name) { return name !== 'duo' || !several; });
        let best = null;
        for (let i = 0; i < Math.min(family === 'row' ? 1 : 3, list.length) && (!best || best.weak > 0.1); i++) { const found = cook(panelOf, list[i], colors, Math.random, 0.05); if (!best || found.weak < best.weak - 0.03) best = found; }
        best.story = story; best.kind = kind;
        return best;
    }

    window.ZelligeColors = { MOODS: MOODS, NORTH_MOODS: NORTH_MOODS, STORIES: STORIES, NORTH: NORTH, clash: clash, read: read, light: light, palette: palette, cook: cook, mood: mood, moods: moods, familyOf: familyOf, surprise: surprise };
}());
