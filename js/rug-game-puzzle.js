/* Rules of the rug puzzle (js/rug-game.js): one rug, seven ways to mend it.
   swap: pieces to put back · turn: pieces to turn · bands: stripes in the wrong order · slide: rows that slid sideways
   holes: the moths have eaten · weave: colours to weave · differences: find the mistakes of the copy
   Two surprises can be added: sand to wipe away, a cat that lies down on the work.
   RugPuzzle({ area, board, tray }, options) → { fit, help, stop, state, solve }. The board is always read from left to right */
(function () {
    'use strict';

    const rugs = window.RugGameRugs;
    if (!rugs) return;
    const W = rugs.W, H = rugs.H, K = 10;
    const SIZES = {
        swap: { small: [2, 3], kid: [3, 4], big: [6, 6] }, turn: { small: [2, 3], kid: [4, 6], big: [4, 6] }, holes: { small: [3, 4], kid: [4, 6], big: [6, 9] },
        // Number of bands; number of rows and knots of one step
        bands: { small: 4, kid: 6, big: 12 }, slide: { small: [4, 18], kid: [6, 12], big: [9, 6] }
    };
    const HOLES = { small: [3, 0], kid: [6, 2], big: [10, 4] }, MISTAKES = { small: 4, kid: 6, big: 9 };
    // Part of the rug to weave. With half: the right side of a mirror [columns, first row, rows]; ready: colours that are not asked, the first is the ground
    const LOOMS = {
        fes: { ready: { small: [0, 2, 3], kid: [0, 3], big: [0, 3] }, half: { small: [5, 49, 10], kid: [8, 46, 16], big: [11, 44, 20] } },
        azemmour: { ready: { small: [0], kid: [0], big: [0] }, half: { small: [6, 8, 10], kid: [9, 8, 18], big: [12, 8, 28] } },
        boucherouite: { block: 3, from: [12, 60], size: [8, 10], missing: { small: 8, kid: 18, big: 34 } }
    };
    // The ground of the rugs with signs on it, for the differences
    const GROUNDS = { azilal: [0], chichaoua: [0, 1, 6] };
    const CAT = '<svg viewBox="0 0 120 90" aria-hidden="true" focusable="false"><ellipse cx="62" cy="80" rx="50" ry="8" fill="rgba(40,20,10,.28)"/><path d="M14 62q0-38 48-38t48 36q0 20-46 20t-50-18z" fill="#e8933f"/><path d="M52 25q4 9 0 17M66 24q5 10 1 19M80 27q6 8 3 17" fill="none" stroke="#b9621f" stroke-width="5" stroke-linecap="round"/><path d="M106 56q10 22-18 25-26 2-40-6" fill="none" stroke="#d57d2c" stroke-width="12" stroke-linecap="round"/><path d="M12 44l1-20 12 9q8-2 14 0l12-9 2 20q3 22-20 22T12 44z" fill="#f0a04c"/><path d="M17 45q4 4 8 0M36 45q4 4 8 0M27 53q4 3 8 0" fill="none" stroke="#5a2c12" stroke-width="2.4" stroke-linecap="round"/><path d="M29 50h4l-2 3z" fill="#c1554d"/></svg>';
    const MOTH = '<svg viewBox="0 0 40 30" aria-hidden="true" focusable="false"><path d="M20 16Q8-2 2 8t16 10zM20 16Q32-2 38 8T22 18z" fill="#c9b48e" stroke="#8b7452"/><path d="M20 10v14M20 10l-4-6M20 10l4-6" stroke="#6d5738" stroke-width="2.4" stroke-linecap="round" fill="none"/></svg>';

    const range = function (count) { return Array.from({ length: count }, function (item, i) { return i; }); };
    const rgb = function (color) { const n = parseInt(color.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
    function el(tag, name, attributes, html) {
        const node = document.createElement(tag);
        node.className = name;
        if (tag === 'button') node.type = 'button';
        Object.keys(attributes || {}).forEach(function (key) { node.setAttribute(key, attributes[key]); });
        if (html) node.innerHTML = html;
        return node;
    }
    // A square piece turned to the right, "times" quarter turns
    function turned(part, size, times) {
        let result = part;
        for (let t = 0; t < times; t++) { const from = result; result = from.map(function (value, i) { const x = i % size, y = Math.floor(i / size); return from[(size - 1 - x) * size + y]; }); }
        return result;
    }

    window.RugPuzzle = function (host, options) {
        const rug = options.rug, level = options.level, kind = options.kind, dice = rugs.dice(options.seed || 1), words = options.words || {}, calm = !!options.calm;
        const area = host.area, board = host.board, tray = host.tray, sheet = rugs.draw(document.createElement('canvas'), rug, K);
        const tints = rug.colors.map(rgb), timers = [], sound = options.sound || {};
        const state = { kind: kind, right: 0, total: 0, moves: 0, faults: 0, helps: 0, over: false };
        let blocked = false, game = null, stopped = false, picked = null, again = options.twist === 'sand' && level !== 'small';
        const hear = function (name, value) { if (sound[name]) sound[name](value); };
        const tell = function (name, value) { if (!stopped && options.on) options.on(name, value); };
        const later = function (action, time) { timers.push(setTimeout(function () { if (!stopped) action(); }, time)); };
        const label = function (name, count) { return (words[name] || name).replace('COUNT', count); };
        const shuffle = function (list) { for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(dice() * (i + 1)), item = list[i]; list[i] = list[j]; list[j] = item; } return list; };

        /* ---------- Pieces: their knots, their picture, and which ones look the same ---------- */
        function cut(x, y, w, h, knots) {
            const from = knots || rug.knots, part = new Uint8Array(w * h);
            for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) part[j * w + i] = from[(y + j) * W + (x + i) % W];
            return part;
        }
        const apart = tints.map(function (a) { return tints.map(function (b) { return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) > 60; }); });
        // Two pieces that nobody can tell apart are both right. Pieces less than 11% different look the same, all the others are clearly different
        function alike(a, b) {
            let far = 0;
            for (let i = 0; i < a.length; i++) if (apart[a[i]][b[i]]) far++;
            return far <= a.length * 0.11;
        }
        function families(parts) {
            const family = range(parts.length);
            parts.forEach(function (a, i) { for (let j = 0; j < i; j++) if (family[i] !== family[j] && alike(a, parts[j])) { const old = family[i]; family.forEach(function (value, n) { if (value === old) family[n] = family[j]; }); } });
            return family;
        }
        function picture(x, y, w, h, from) {
            const canvas = document.createElement('canvas');
            canvas.width = w * K;
            canvas.height = h * K;
            canvas.getContext('2d').drawImage(from || sheet, x * K, y * K, w * K, h * K, 0, 0, w * K, h * K);
            return canvas;
        }
        function place(node, x, y, w, h) { node.style.left = x / W * 100 + '%'; node.style.top = y / H * 100 + '%'; node.style.width = w / W * 100 + '%'; node.style.height = h / H * 100 + '%'; }
        function glide(node, dx, dy, time, scale) { if (!calm && node.animate && (dx || dy || scale)) node.animate([{ transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + (scale || 1) + ')' }, { transform: 'none' }], { duration: time || 220, easing: 'cubic-bezier(.2,.8,.3,1)' }); }
        function shake(node) { node.classList.remove('is-wrong'); void node.offsetWidth; node.classList.add('is-wrong'); }
        // An order in which nothing is at its place
        function mess(count, isRight) {
            let list = range(count), best = null, fewest = 1e9;
            for (let n = 0; n < 300 && fewest; n++) { shuffle(list); const right = list.filter(function (value, i) { return isRight(value, i); }).length; if (right < fewest) { fewest = right; best = list.slice(); } }
            return best;
        }
        function count(right, total) {
            const more = right > state.right;
            state.right = right;
            state.total = total;
            tell('progress', state);
            if (more) tell('right', state);
            // Half of the work done: the wind comes back once
            if (more && again && right >= total / 2 && right < total) { again = false; later(function () { if (!state.over && !held) storm(); }, 900); }
            if (right === total && !state.over) end();
        }
        function fault(node) { state.faults++; hear('fault'); if (node) shake(node); tell('fault', state); }
        function pick(node) { if (picked) picked.classList.remove('is-picked'); picked = node; if (node) { node.classList.add('is-picked'); hear('pick'); } }
        // The mended rug covers the pieces
        function end() {
            state.over = true;
            pick(null);
            board.classList.add('is-done');
            chase();
            later(function () {
                const whole = picture(0, 0, W, H);
                whole.className = 'rz-whole';
                if (game.ending) game.ending(whole);
                board.append(whole);
                tell('end', state);
            }, calm ? 200 : 480);
        }
        // Arrow keys: from one piece to the next
        function walk(event, nodes, index, cols) {
            const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -cols, ArrowDown: cols }[event.key];
            if (!step || (Math.abs(step) === 1 && cols > 1 && Math.floor((index + step) / cols) !== Math.floor(index / cols))) return false;
            if (nodes[index + step]) { nodes[index + step].focus({ preventScroll: true }); return true; }
            return false;
        }

        /* ---------- Pieces to put back, pieces to turn ---------- */
        function tiles(turning) {
            // The last rug is made of squares: one piece for each
            const size = rug.id === 'maroc' && level !== 'small' ? [4, 6] : SIZES[turning ? 'turn' : 'swap'][level], cols = size[0], rows = size[1], w = W / cols, h = H / rows, total = cols * rows, mixing = !turning || level === 'big', locking = !turning || level === 'small';
            const x = function (i) { return i % cols * w; }, y = function (i) { return Math.floor(i / cols) * h; };
            const parts = range(total).map(function (i) { return cut(x(i), y(i), w, h); }), family = turning ? null : families(parts), spin = parts.map(function () { return 0; });
            const fits = function (piece, cell) { return turning ? alike(turned(parts[piece], w, spin[piece] % 4), parts[cell]) : family[piece] === family[cell]; };
            const at = mixing ? mess(total, function (piece, cell) { return family ? family[piece] === family[cell] : piece === cell; }) : range(total);
            if (turning) parts.forEach(function (part, i) { const wrong = [1, 2, 3].filter(function (t) { return !alike(turned(part, w, t), part); }); spin[i] = wrong.length ? dice.pick(wrong) : 0; });
            const sewn = [], bits = parts.map(function (part, i) { const bit = el('span', 'rz-bit'); bit.append(picture(x(i), y(i), w, h)); bit.firstChild.style.transform = spin[i] ? 'rotate(' + spin[i] * 90 + 'deg)' : ''; return bit; });
            const cells = range(total).map(function (i) { const cell = el('button', 'rz-cell', { 'data-grab': i, 'aria-label': label('piece', i + 1) }); place(cell, x(i), y(i), w, h); cell.append(bits[at[i]]); board.append(cell); return cell; });
            const right = function (cell) { return fits(at[cell], cell); };
            function check(changed) {
                if (locking) changed.forEach(function (i) { if (!sewn[i] && right(i)) { sewn[i] = true; cells[i].classList.add('is-sewn'); cells[i].setAttribute('aria-label', label('piece', i + 1) + ', ' + words.placed); } });
                count(range(total).filter(right).length, total);
            }
            function exchange(a, b, dx, dy) {
                const from = cells[a].getBoundingClientRect(), to = cells[b].getBoundingClientRect(), piece = at[a];
                at[a] = at[b];
                at[b] = piece;
                cells[a].append(bits[at[a]]);
                cells[b].append(bits[at[b]]);
                glide(bits[at[b]], from.left - to.left + (dx || 0), from.top - to.top + (dy || 0));
                glide(bits[at[a]], to.left - from.left, to.top - from.top);
                state.moves++;
                hear('put');
                check([a, b]);
            }
            function turn(cell, times) {
                const piece = at[cell];
                spin[piece] += times || 1;
                bits[piece].firstChild.style.transform = 'rotate(' + spin[piece] * 90 + 'deg)';
                state.moves++;
                hear('turn');
                check([cell]);
            }
            const under = function (px, py) { const box = board.getBoundingClientRect(), i = Math.floor((px - box.left) / box.width * cols), j = Math.floor((py - box.top) / box.height * rows); return i < 0 || j < 0 || i >= cols || j >= rows ? -1 : j * cols + i; };
            check(range(total));
            return {
                spots: function () { return range(total).filter(function (i) { return !sewn[i] && !right(i); }).map(function (i) { return [x(i) + w / 2, y(i) + h / 2]; }); },
                grab: function (node) { return !sewn[node.dataset.grab]; },
                drag: function (node, dx, dy) { if (mixing) { node.classList.add('is-held'); node.firstChild.style.transform = 'translate(' + dx + 'px,' + dy + 'px) scale(1.06)'; } },
                drop: function (node, dx, dy, px, py) {
                    const a = Number(node.dataset.grab), b = mixing ? under(px, py) : -1;
                    node.classList.remove('is-held');
                    node.firstChild.style.transform = '';
                    pick(null);
                    if (b < 0 || b === a || sewn[b]) { glide(node.firstChild, mixing ? dx : 0, mixing ? dy : 0); return; }
                    exchange(a, b, dx, dy);
                },
                tap: function (node, byKey) {
                    const i = Number(node.dataset.grab);
                    if (sewn[i]) return;
                    if (turning && !(byKey === ' ' && mixing) && !(picked && picked !== node)) { turn(i); return; }
                    if (!picked) pick(node);
                    else { const first = picked; pick(null); if (first !== node) exchange(Number(first.dataset.grab), i); }
                },
                key: function (event, node) { return walk(event, cells, Number(node.dataset.grab), cols); },
                help: function () {
                    const wrong = range(total).filter(function (i) { return !right(i); }), cell = wrong[0];
                    if (cell === undefined) return;
                    // A turned corner can look like another corner: any piece that fits here is good
                    const turns = function (i) { return [0, 1, 2, 3].filter(function (t) { return alike(turned(parts[at[i]], w, (spin[at[i]] + t) % 4), parts[cell]); }); };
                    const from = mixing ? wrong.filter(function (i) { return turning ? turns(i).length : family[at[i]] === family[cell]; }).concat(at.indexOf(cell))[0] : cell;
                    if (from !== cell) exchange(from, cell);
                    if (turning && !right(cell)) turn(cell, turns(cell)[0]);
                    cells[cell].classList.add('is-helped');
                }
            };
        }

        /* ---------- Stripes in the wrong order ---------- */
        function bands() {
            const total = SIZES.bands[level], h = H / total, family = families(range(total).map(function (i) { return cut(0, i * h, W, h); })), order = mess(total, function (band, at) { return family[band] === family[at]; });
            const nodes = range(total).map(function (i) { const node = el('button', 'rz-cell rz-band', { 'data-grab': i, 'aria-label': label('band', i + 1) }), bit = el('span', 'rz-bit'); bit.append(picture(0, i * h, W, h)); node.append(bit); place(node, 0, 0, W, h); return node; });
            const lay = function () { order.forEach(function (band, at) { nodes[band].style.top = at * 100 / total + '%'; }); };
            const isRight = function (at) { return family[order[at]] === family[at]; };
            const check = function () { count(range(total).filter(isRight).length, total); };
            function move(band, to) { const from = order.indexOf(band); if (from === to || to < 0 || to >= total) return false; order.splice(from, 1); order.splice(to, 0, band); lay(); return true; }
            order.forEach(function (band) { board.append(nodes[band]); });
            lay();
            check();
            let first = 0;
            return {
                grab: function (node) { first = order.indexOf(Number(node.dataset.grab)); return true; },
                drag: function (node, dx, dy) {
                    const band = Number(node.dataset.grab), size = board.clientHeight / total, to = Math.max(0, Math.min(total - 1, first + Math.round(dy / size)));
                    node.classList.add('is-held');
                    if (move(band, to)) hear('step');
                    node.firstChild.style.transform = 'translateY(' + (dy + (first - to) * size) + 'px) scale(1.03)';
                },
                drop: function (node) { node.classList.remove('is-held'); node.firstChild.style.transform = ''; pick(null); if (order.indexOf(Number(node.dataset.grab)) !== first) state.moves++; hear('put'); check(); },
                tap: function (node) {
                    if (!picked) { pick(node); return; }
                    const band = Number(picked.dataset.grab), same = picked === node;
                    pick(null);
                    if (!same) { move(band, order.indexOf(Number(node.dataset.grab))); state.moves++; hear('put'); }
                    check();
                },
                key: function (event, node) {
                    const step = { ArrowUp: -1, ArrowDown: 1 }[event.key], band = Number(node.dataset.grab), at = order.indexOf(band);
                    if (!step) return false;
                    if (picked === node) { if (move(band, at + step)) { state.moves++; hear('step'); } } else if (nodes[order[at + step]]) nodes[order[at + step]].focus({ preventScroll: true });
                    return true;
                },
                help: function () { const at = range(total).filter(function (i) { return !isRight(i); })[0]; if (at === undefined) return; const band = order.filter(function (item, i) { return i > at && family[item] === family[at]; })[0]; move(band, at); nodes[band].classList.add('is-helped'); hear('put'); check(); }
            };
        }

        /* ---------- Rows that slid sideways: what leaves on one side comes back on the other ---------- */
        function slide() {
            const size = SIZES.slide[level], total = size[0], step = size[1], h = H / total, places = W / step, locking = level !== 'big', sewn = [];
            const parts = range(total).map(function (i) { return cut(0, i * h, W, h); });
            const good = parts.map(function (part, i) { return range(places).map(function (n) { return alike(cut((W - n * step) % W, i * h, W, h), part); }); });
            const at = good.map(function (list) { const wrong = range(places).filter(function (n) { return !list[n]; }); return wrong.length ? dice.pick(wrong) : 0; });
            const nodes = range(total).map(function (i) {
                const node = el('button', 'rz-cell rz-row', { 'data-grab': i, 'aria-label': label('row', i + 1) }), strip = el('span', 'rz-strip');
                strip.append(picture(0, i * h, W, h), picture(0, i * h, W, h));
                node.append(strip);
                place(node, 0, i * h, W, h);
                board.append(node);
                return node;
            });
            const show = function (i, shift) { const off = ((shift % W) + W) % W; nodes[i].firstChild.style.transform = 'translateX(' + (off - W) / (2 * W) * 100 + '%)'; };
            const check = function () { good.forEach(function (list, i) { if (locking && list[at[i]] && !sewn[i]) { sewn[i] = true; nodes[i].classList.add('is-sewn'); nodes[i].setAttribute('aria-label', label('row', i + 1) + ', ' + words.placed); } }); count(good.filter(function (list, i) { return list[at[i]]; }).length, total); };
            const push = function (i, by) { at[i] = ((at[i] + by) % places + places) % places; show(i, at[i] * step); state.moves++; hear('step'); check(); };
            at.forEach(function (n, i) { show(i, n * step); });
            check();
            return {
                spots: function () { return range(total).filter(function (i) { return !sewn[i]; }).map(function (i) { return [W * dice(), i * h + h / 2]; }); },
                grab: function (node) { return !sewn[node.dataset.grab]; },
                drag: function (node, dx) { const i = Number(node.dataset.grab); node.classList.add('is-held'); show(i, at[i] * step + dx / board.clientWidth * W); },
                drop: function (node, dx) { const i = Number(node.dataset.grab); node.classList.remove('is-held'); at[i] = ((Math.round(at[i] + dx / board.clientWidth * W / step) % places) + places) % places; show(i, at[i] * step); state.moves++; hear('put'); check(); },
                tap: function (node, byKey, px) { const box = board.getBoundingClientRect(); if (!sewn[node.dataset.grab]) push(Number(node.dataset.grab), px !== undefined && px < box.left + box.width / 2 ? -1 : 1); },
                key: function (event, node) { const i = Number(node.dataset.grab), way = { ArrowLeft: -1, ArrowRight: 1 }[event.key]; if (way) { if (!sewn[i]) push(i, way); return true; } return walk(event, nodes, i, 1); },
                help: function () { const i = range(total).filter(function (n) { return !good[n][at[n]]; })[0]; if (i === undefined) return; at[i] = 0; show(i, 0); nodes[i].classList.add('is-helped'); hear('put'); check(); }
            };
        }

        /* ---------- Holes: the missing pieces wait in the basket, with a few pieces of another rug ---------- */
        function holes() {
            const size = SIZES.holes[level], cols = size[0], rows = size[1], w = W / cols, h = H / rows, wanted = HOLES[level];
            const x = function (i) { return i % cols * w; }, y = function (i) { return Math.floor(i / cols) * h; };
            const parts = range(cols * rows).map(function (i) { return cut(x(i), y(i), w, h); });
            // The most interesting pieces: many changes of colour
            const rich = parts.map(function (part, i) { let changes = 0; part.forEach(function (value, n) { if (n % w && part[n - 1] !== value) changes++; }); return { cell: i, changes: changes }; }).sort(function (a, b) { return b.changes - a.changes; });
            const chosen = shuffle(rich.slice(0, Math.max(wanted[0] + wanted[1], Math.ceil(rich.length * 0.6))).map(function (item) { return item.cell; }));
            const empty = chosen.slice(0, wanted[0]), odd = chosen.slice(wanted[0], wanted[0] + wanted[1]);
            // Pieces that do not belong here: the same drawing in other colours
            const strange = rug.knots.slice();
            odd.forEach(function (cell) {
                const tally = {};
                parts[cell].forEach(function (value) { tally[value] = (tally[value] || 0) + 1; });
                const most = Object.keys(tally).map(Number).sort(function (a, b) { return tally[b] - tally[a]; }), one = most[0], two = most.filter(function (value) { return apart[value][one]; })[0];
                // For the older players only two colours are exchanged: they must look closely
                for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const n = (y(cell) + j) * W + x(cell) + i, value = strange[n]; strange[n] = level === 'big' && two !== undefined ? value === one ? two : value === two ? one : value : (value + 1 + cell % 2) % rug.colors.length; }
            });
            const strangeSheet = odd.length ? rugs.draw(document.createElement('canvas'), { id: rug.id, knots: strange, colors: rug.colors, texture: rug.texture }, K) : null;
            const under = picture(0, 0, W, H), c = under.getContext('2d'), filled = {}, holeOf = {};
            // Threads that hang around each hole
            empty.forEach(function (cell) {
                const px = x(cell) * K, py = y(cell) * K, pw = w * K, ph = h * K;
                c.fillStyle = '#3a2a20';
                c.fillRect(px, py, pw, ph);
                c.lineWidth = 3;
                for (let n = 0; n < (w + h) * 1.6; n++) { const side = Math.floor(dice() * 4), t = dice(), len = 8 + dice() * 26, sx = side < 2 ? px + t * pw : side === 2 ? px : px + pw, sy = side < 2 ? side ? py + ph : py : py + t * ph; c.strokeStyle = rug.colors[dice.pick(parts[cell])]; c.beginPath(); c.moveTo(sx, sy); c.quadraticCurveTo(sx + (dice() - 0.5) * 20, sy + (dice() - 0.5) * 20, sx + (side === 2 ? len : side === 3 ? -len : (dice() - 0.5) * 24), sy + (side === 0 ? len : side === 1 ? -len : (dice() - 0.5) * 24)); c.stroke(); }
            });
            under.className = 'rz-whole is-under';
            board.append(under);
            empty.forEach(function (cell, n) { const node = el('button', 'rz-cell rz-hole', { 'data-grab': cell, 'data-set': 'hole', 'aria-label': label('hole', n + 1) }); place(node, x(cell), y(cell), w, h); holeOf[cell] = node; board.append(node); });
            const loose = shuffle(empty.concat(odd)).map(function (cell, n) {
                const node = el('button', 'rz-loose', { 'data-grab': cell, 'data-set': 'loose', 'aria-label': label('loose', n + 1) }), isOdd = odd.indexOf(cell) >= 0;
                node.style.setProperty('--ratio', w / h);
                node.append(picture(x(cell), y(cell), w, h, isOdd ? strangeSheet : sheet));
                node.family = isOdd ? null : parts[cell];
                tray.append(node);
                return node;
            });
            // Pieces in one line of the basket: beside the rug, or under it on phones
            tray.style.setProperty('--loose', Math.max(3, Math.ceil(loose.length / 2)));
            tray.style.setProperty('--line', loose.length > 8 ? Math.ceil(loose.length / 2) : Math.max(5, loose.length));
            tray.classList.add('is-basket');
            if (!calm) [0, 1, 2].forEach(function (n) { const moth = el('span', 'rz-moth', { style: 'left:' + (12 + n * 32) + '%;top:' + (18 + n * 24) + '%;animation-delay:' + -n * 2.3 + 's' }, MOTH); board.append(moth); });
            const right = function (node, cell) { return node.family && alike(node.family, parts[cell]); };
            function sew(node, cell, from) {
                const hole = holeOf[cell], bit = el('span', 'rz-bit'), to = hole.getBoundingClientRect();
                bit.append(node.firstChild);
                filled[cell] = true;
                hole.replaceChildren(bit);
                hole.classList.add('is-sewn');
                hole.setAttribute('aria-label', words.placed);
                if (from) glide(bit, from.left + from.width / 2 - to.left - to.width / 2, from.top + from.height / 2 - to.top - to.height / 2, 260);
                node.remove();
                loose.splice(loose.indexOf(node), 1);
                state.moves++;
                hear('put');
                count(Object.keys(filled).length, empty.length);
            }
            function attempt(node, cell, from) { if (right(node, cell)) sew(node, cell, from); else { state.moves++; fault(holeOf[cell]); } }
            count(0, empty.length);
            return {
                spots: function () { return empty.filter(function (cell) { return !filled[cell]; }).map(function (cell) { return [x(cell) + w / 2, y(cell) + h / 2]; }); },
                grab: function (node) { return !filled[node.dataset.grab] || node.dataset.set === 'loose'; },
                drag: function (node, dx, dy) { if (node.dataset.set !== 'loose') return; node.classList.add('is-held'); node.style.transform = 'translate(' + dx + 'px,' + dy + 'px) scale(' + board.clientWidth * w / W / node.offsetWidth + ')'; },
                drop: function (node, dx, dy, px, py) {
                    if (node.dataset.set !== 'loose') return;
                    const from = node.getBoundingClientRect(), box = board.getBoundingClientRect();
                    let best = null, near = 1e9;
                    empty.forEach(function (cell) { if (filled[cell]) return; const far = Math.hypot((px - box.left) / box.width * W - x(cell) - w / 2, (py - box.top) / box.height * H - y(cell) - h / 2); if (far < near) { near = far; best = cell; } });
                    node.classList.remove('is-held');
                    node.style.transform = '';
                    pick(null);
                    if (best !== null && near < Math.max(w, h) * 0.75) attempt(node, best, from);
                    if (node.isConnected) glide(node, dx, dy, 260);
                },
                tap: function (node) {
                    if (node.dataset.set === 'loose') { pick(picked === node ? null : node); return; }
                    if (picked && !filled[node.dataset.grab]) { const piece = picked; pick(null); attempt(piece, Number(node.dataset.grab), piece.getBoundingClientRect()); } else if (!filled[node.dataset.grab]) shake(tray);
                },
                key: function (event, node) { const inTray = node.dataset.set === 'loose', list = inTray ? loose : empty.map(function (cell) { return holeOf[cell]; }), way = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[event.key], next = way && list[list.indexOf(node) + way]; if (next) next.focus({ preventScroll: true }); return !!way; },
                help: function () { const cell = empty.filter(function (item) { return !filled[item]; })[0], node = loose.filter(function (item) { return right(item, cell); })[0]; if (node) { const from = node.getBoundingClientRect(); sew(node, cell, from); holeOf[cell].classList.add('is-helped'); } }
            };
        }

        /* ---------- Weaving: a part of the rug, very large, and balls of wool ---------- */
        function weave() {
            const loom = LOOMS[rug.id] || LOOMS.fes, block = loom.block || 1, half = loom.half && loom.half[level], S = 30;
            const cols = half ? half[0] * 2 : loom.size[0], rows = half ? half[2] : loom.size[1], x0 = half ? W / 2 - half[0] : loom.from[0], y0 = half ? half[1] : loom.from[1], ready = half ? loom.ready[level] : [];
            const goal = function (i, j) { return rug.knots[(y0 + j * block + (block > 1 ? 1 : 0)) * W + x0 + i * block + (block > 1 ? 1 : 0)]; };
            const all = []; for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) all.push(goal(i, j));
            // What the player must weave: the right side of the mirror, or a few rags here and there
            const missing = {}, gone = half ? range(cols * rows).filter(function (n) { return n % cols >= half[0]; }) : shuffle(range(cols * rows)).slice(0, loom.missing[level]);
            gone.forEach(function (n) { if (ready.indexOf(all[n]) < 1) missing[n] = true; });
            const todo = gone.filter(function (n) { return ready.indexOf(all[n]) < 0; }), done = {}, canvas = document.createElement('canvas'), c = canvas.getContext('2d');
            canvas.width = cols * S;
            canvas.height = rows * S;
            canvas.className = 'rz-loom-canvas';
            const pad = el('div', 'rz-weave', { 'data-grab': 0, 'data-set': 'loom', tabindex: 0, role: 'application', 'aria-label': label('loom') });
            pad.append(canvas);
            board.append(pad);
            // Wool balls: the colours needed, then one or two that are not
            const needed = range(rug.colors.length).filter(function (color) { return todo.some(function (n) { return all[n] === color; }); }), others = range(rug.colors.length).filter(function (color) { return needed.indexOf(color) < 0 && ready.indexOf(color) < 0 && needed.every(function (other) { return apart[color][other]; }); });
            const balls = (block > 1 ? needed : shuffle(needed.concat(others.slice(0, level === 'small' ? 0 : 2)))).map(function (color, n) {
                const ball = el('button', 'rz-ball', { 'data-grab': color, 'data-set': 'ball', 'aria-label': label('color', n + 1), style: '--c:' + rug.colors[color] });
                tray.append(ball);
                return ball;
            });
            tray.classList.add('is-wool');
            let color = null, painting = false, last = null, cursor = null;
            const choose = function (value) { color = value; balls.forEach(function (ball) { const on = Number(ball.dataset.grab) === value; ball.classList.toggle('is-chosen', on); ball.setAttribute('aria-pressed', on ? 'true' : 'false'); }); };
            function knot(i, j, value) {
                const tint = tints[value], tone = function (by) { return 'rgb(' + tint.map(function (part) { return Math.min(255, Math.round(part * by)); }).join() + ')'; }, px = i * S, py = j * S;
                c.fillStyle = tone(0.82); c.fillRect(px, py, S, S);
                c.lineCap = 'round'; c.lineWidth = S * 0.3;
                c.strokeStyle = tone(0.96); c.beginPath(); c.moveTo(px + S * 0.22, py + S * 0.22); c.lineTo(px + S * 0.78, py + S * 0.78); c.stroke();
                c.strokeStyle = tone(1.08); c.beginPath(); c.moveTo(px + S * 0.78, py + S * 0.22); c.lineTo(px + S * 0.22, py + S * 0.78); c.stroke();
            }
            // Not woven yet: the threads of the loom
            function bare(i, j) {
                c.fillStyle = half ? '#efe3cb' : '#4a372a'; c.fillRect(i * S, j * S, S, S);
                c.strokeStyle = half ? '#d4c09a' : '#7d6248'; c.lineWidth = 2;
                [0.25, 0.75].forEach(function (at) { c.beginPath(); c.moveTo((i + at) * S, j * S); c.lineTo((i + at) * S, (j + 1) * S); c.stroke(); });
                c.fillStyle = half ? '#cbb48b' : '#8d7052'; c.fillRect(i * S, j * S, S, 1.5); c.fillRect(i * S, j * S, 1.5, S);
            }
            function paint() {
                all.forEach(function (value, n) { const i = n % cols, j = Math.floor(n / cols); if (!missing[n] || done[n]) knot(i, j, value); else bare(i, j); });
                if (half) { c.strokeStyle = '#c23a2a'; c.lineWidth = 4; c.setLineDash([12, 9]); c.beginPath(); c.moveTo(cols * S / 2, 0); c.lineTo(cols * S / 2, rows * S); c.stroke(); c.setLineDash([]); }
                if (cursor) { c.strokeStyle = '#1b6fd8'; c.lineWidth = 5; c.strokeRect(cursor[0] * S + 3, cursor[1] * S + 3, S - 6, S - 6); }
            }
            const left = function () { return todo.filter(function (n) { return !done[n]; }); };
            function put(n) { done[n] = true; if (half) knot(n % cols, Math.floor(n / cols), all[n]); else paint(); }
            // first: the finger has just touched the loom
            function work(i, j, first) {
                if (i < 0 || j < 0 || i >= cols || j >= rows) return true;
                const n = j * cols + i;
                if (!missing[n] || done[n]) return true;
                if (all[n] === color) { put(n); hear('knot', Object.keys(done).length); count(todo.length - left().length, todo.length); return true; }
                if (level === 'small' && !first) return true;
                if (first) { state.moves++; fault(pad); } else hear('snap');
                return false;
            }
            const spot = function (px, py) { const box = canvas.getBoundingClientRect(); return [Math.floor((px - box.left) / box.width * cols), Math.floor((py - box.top) / box.height * rows)]; };
            choose(Number(balls[0].dataset.grab));
            paint();
            count(0, todo.length);
            if (!todo.length) end();
            return {
                ratio: cols / rows,
                part: [x0, y0, cols * block, rows * block],
                ending: function (whole) { tray.replaceChildren(); board.classList.add('is-zoomed'); whole.style.setProperty('--part', 'scale(' + W / (cols * block) + ')'); whole.style.transformOrigin = ((x0 + cols * block / 2) / W * 100) + '% ' + ((y0 + rows * block / 2) / H * 100) + '%'; },
                grab: function (node, px, py) { if (node.dataset.set === 'ball') return true; if (cursor) { cursor = null; paint(); } last = spot(px, py); painting = work(last[0], last[1], true); return true; },
                drag: function (node, dx, dy, px, py) {
                    if (node.dataset.set !== 'loom' || !painting || state.over) return;
                    const now = spot(px, py), steps = Math.max(Math.abs(now[0] - last[0]), Math.abs(now[1] - last[1]));
                    for (let s = 1; s <= steps && painting && !state.over; s++) painting = work(Math.round(last[0] + (now[0] - last[0]) * s / steps), Math.round(last[1] + (now[1] - last[1]) * s / steps), false);
                    last = now;
                },
                drop: function () { painting = false; },
                tap: function (node, byKey) { painting = false; if (node.dataset.set === 'ball') { choose(Number(node.dataset.grab)); hear('pick'); } else if (byKey) { if (!cursor) cursor = [half ? half[0] : 0, 0]; work(cursor[0], cursor[1], true); paint(); } },
                key: function (event, node) {
                    const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key], number = Number(event.key);
                    if (number && balls[number - 1]) { choose(Number(balls[number - 1].dataset.grab)); return true; }
                    if (!step || node.dataset.set !== 'loom') return false;
                    cursor = cursor ? [Math.max(0, Math.min(cols - 1, cursor[0] + step[0])), Math.max(0, Math.min(rows - 1, cursor[1] + step[1]))] : [half ? half[0] : 0, 0];
                    paint();
                    return true;
                },
                help: function () { const rest = left(), some = rest.slice(0, block > 1 ? 2 : Math.max(4, Math.ceil(todo.length / 8))); some.forEach(put); paint(); hear('knot', 3); count(todo.length - left().length, todo.length); }
            };
        }

        /* ---------- The copy with mistakes ---------- */
        function differences() {
            const ground = GROUNDS[rug.id] || [rug.knots[0]], isGround = function (value) { return ground.indexOf(value) >= 0; }, copy = rug.knots.slice(), seen = new Uint8Array(W * H), signs = [];
            // The signs of the rug: groups of knots that touch, or nearly
            for (let n = 0; n < W * H; n++) {
                if (seen[n] || isGround(rug.knots[n])) continue;
                const group = [n];
                seen[n] = 1;
                for (let at = 0; at < group.length; at++) { const gx = group[at] % W, gy = Math.floor(group[at] / W); for (let j = -2; j < 3; j++) for (let i = -2; i < 3; i++) { const x = gx + i, y = gy + j, m = y * W + x; if (x >= 0 && y >= 0 && x < W && y < H && !seen[m] && !isGround(rug.knots[m])) { seen[m] = 1; group.push(m); } } }
                const xs = group.map(function (m) { return m % W; }), ys = group.map(function (m) { return Math.floor(m / W); }), box = [Math.min.apply(null, xs), Math.min.apply(null, ys), Math.max.apply(null, xs), Math.max.apply(null, ys)];
                if (group.length > 11 && group.length < 190 && box[2] - box[0] < 26 && box[3] - box[1] < 24) signs.push({ group: group, box: box });
            }
            const wool = function (m) { for (let far = 1; far < W; far++) { const row = Math.floor(m / W) * W, x = m % W; if (x - far >= 0 && isGround(rug.knots[row + x - far])) return rug.knots[row + x - far]; if (x + far < W && isGround(rug.knots[row + x + far])) return rug.knots[row + x + far]; } return ground[0]; };
            const erase = function (sign) { sign.group.forEach(function (m) { copy[m] = wool(m); }); };
            function mirrored(sign, down) {
                const values = sign.group.map(function (m) { const x = m % W, y = Math.floor(m / W); return [down ? x : sign.box[0] + sign.box[2] - x, down ? sign.box[1] + sign.box[3] - y : y, rug.knots[m]]; });
                const changed = values.filter(function (v) { return apart[v[2]][rug.knots[v[1] * W + v[0]]]; }).length;
                if (changed < 9 || changed < sign.group.length * 0.3) return false;
                erase(sign);
                values.forEach(function (v) { copy[v[1] * W + v[0]] = v[2]; });
                return true;
            }
            function recolor(sign) {
                const tally = {};
                sign.group.forEach(function (m) { tally[rug.knots[m]] = (tally[rug.knots[m]] || 0) + 1; });
                const main = Number(Object.keys(tally).sort(function (a, b) { return tally[b] - tally[a]; })[0]), choices = range(rug.colors.length).filter(function (value) { return apart[value][main] && !tally[value] && ground.every(function (g) { return apart[value][g]; }); });
                if (!choices.length) return false;
                const other = dice.pick(choices);
                sign.group.forEach(function (m) { if (rug.knots[m] === main) copy[m] = other; });
                return true;
            }
            const wanted = MISTAKES[level], found = [], list = [], ways = [recolor, function (sign) { return mirrored(sign, false); }, function (sign) { erase(sign); return true; }, function (sign) { return mirrored(sign, true); }];
            shuffle(signs).forEach(function (sign, n) { if (list.length < wanted) for (let i = 0; i < 4; i++) if (ways[(n + i) % 4](sign)) { list.push(sign.box); break; } });
            const copySheet = rugs.draw(document.createElement('canvas'), { id: rug.id, knots: copy, colors: rug.colors, texture: rug.texture }, K);
            const sides = [sheet, copySheet].map(function (from, n) {
                const side = el('div', 'rz-side', { 'data-grab': n, 'data-set': 'side', tabindex: 0, role: 'application', 'aria-label': n ? words.copy : words.model });
                side.append(picture(0, 0, W, H, from), el('b', 'rz-tag', {}));
                side.lastChild.textContent = n ? words.copy : words.model;
                board.append(side);
                return side;
            });
            board.classList.add('is-double');
            const cursor = [W / 2, H / 2];
            let pointer = null;
            function mark(box, name) { sides.forEach(function (side) { const ring = el('span', 'rz-ring ' + (name || '')); place(ring, box[0] - 2.5, box[1] - 2.5, box[2] - box[0] + 6, box[3] - box[1] + 6); side.append(ring); }); }
            function look(kx, ky, side) {
                const near = 3, hit = list.filter(function (box, i) { return found.indexOf(i) < 0 && kx > box[0] - near && kx < box[2] + near + 1 && ky > box[1] - near && ky < box[3] + near + 1; })[0];
                if (hit) { found.push(list.indexOf(hit)); mark(hit); state.moves++; hear('put'); count(found.length, list.length); return; }
                if (list.some(function (box) { return kx > box[0] - near && kx < box[2] + near && ky > box[1] - near && ky < box[3] + near; })) return;
                const cross = el('span', 'rz-miss');
                place(cross, kx - 3, ky - 3, 6, 6);
                side.append(cross);
                later(function () { cross.remove(); }, 700);
                state.moves++;
                fault();
            }
            count(0, list.length);
            return {
                double: true,
                ending: function (whole) { whole.classList.add('is-one'); },
                grab: function () { return true; },
                drag: function () { return; },
                drop: function (node, dx, dy) { if (Math.hypot(dx, dy) < 24) look(cursor[0], cursor[1], node); },
                tap: function (node, byKey, px, py) { if (px !== undefined) { const box = node.getBoundingClientRect(); cursor[0] = (px - box.left) / box.width * W; cursor[1] = (py - box.top) / box.height * H; } look(cursor[0], cursor[1], node); },
                key: function (event) {
                    const step = { ArrowLeft: [-4, 0], ArrowRight: [4, 0], ArrowUp: [0, -4], ArrowDown: [0, 4] }[event.key];
                    if (!step) return false;
                    cursor[0] = Math.max(0, Math.min(W, cursor[0] + step[0]));
                    cursor[1] = Math.max(0, Math.min(H, cursor[1] + step[1]));
                    if (!pointer) pointer = sides.map(function (side) { const node = el('span', 'rz-ring is-cursor'); side.append(node); return node; });
                    pointer.forEach(function (node) { place(node, cursor[0] - 3, cursor[1] - 3, 6, 6); });
                    return true;
                },
                help: function () { const i = range(list.length).filter(function (n) { return found.indexOf(n) < 0; })[0]; if (i === undefined) return; found.push(i); mark(list[i], 'is-helped'); hear('put'); count(found.length, list.length); }
            };
        }

        /* ---------- Surprises ---------- */
        let sand = null, cat = null, visits = 0;
        function storm() {
            const canvas = document.createElement('canvas'), c = canvas.getContext('2d'), wiped = {}, need = 12 * 18 * 0.68;
            canvas.width = 360;
            canvas.height = 540;
            canvas.className = 'rz-sand';
            canvas.tabIndex = 0;
            canvas.setAttribute('role', 'button');
            canvas.setAttribute('aria-label', words.sand);
            const fade = c.createLinearGradient(0, 0, 360, 540);
            fade.addColorStop(0, '#e3b26c'); fade.addColorStop(1, '#cf944b');
            c.fillStyle = fade; c.fillRect(0, 0, 360, 540);
            for (let y = -20; y < 560; y += 13) { c.strokeStyle = y % 2 ? 'rgba(255,232,180,.5)' : 'rgba(140,84,34,.3)'; c.lineWidth = 3; c.beginPath(); for (let x = 0; x <= 360; x += 12) c.lineTo(x, y + Math.sin(x * 0.035 + y * 0.05) * 9); c.stroke(); }
            for (let n = 0; n < 1500; n++) { c.fillStyle = n % 3 ? 'rgba(120,70,25,.25)' : 'rgba(255,240,200,.45)'; c.fillRect(dice() * 360, dice() * 540, 2, 2); }
            c.globalCompositeOperation = 'destination-out';
            c.lineCap = 'round';
            blocked = true;
            sand = canvas;
            board.append(canvas);
            let last = null;
            const clear = function () { if (sand !== canvas) return; sand = null; blocked = false; canvas.classList.add('is-gone'); hear('gust'); setTimeout(function () { canvas.remove(); }, 700); };
            canvas.wipe = function (x, y) {
                const from = last || [x, y];
                c.lineWidth = 84; c.beginPath(); c.moveTo(from[0], from[1]); c.lineTo(x + 0.1, y); c.stroke();
                const steps = Math.ceil(Math.hypot(x - from[0], y - from[1]) / 20) + 1;
                for (let s = 0; s <= steps; s++) { const px = from[0] + (x - from[0]) * s / steps, py = from[1] + (y - from[1]) * s / steps; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const gx = Math.floor(px / 30) + i, gy = Math.floor(py / 30) + j; if (gx >= 0 && gy >= 0 && gx < 12 && gy < 18) wiped[gy * 12 + gx] = true; } }
                last = [x, y];
                hear('wipe');
                if (Object.keys(wiped).length > need) clear();
            };
            const at = function (event) { const box = canvas.getBoundingClientRect(); canvas.wipe((event.clientX - box.left) / box.width * 360, (event.clientY - box.top) / box.height * 540); };
            canvas.addEventListener('pointerdown', function (event) { last = null; if (canvas.setPointerCapture) canvas.setPointerCapture(event.pointerId); at(event); event.preventDefault(); });
            canvas.addEventListener('pointermove', function (event) { if (last && (event.buttons || event.pointerType === 'touch')) at(event); });
            ['pointerup', 'pointercancel'].forEach(function (name) { canvas.addEventListener(name, function () { last = null; }); });
            canvas.addEventListener('keydown', function (event) { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); event.stopPropagation(); clear(); const first = board.querySelector('.rz-cell'); if (first) first.focus({ preventScroll: true }); } });
            canvas.clear = clear;
            tell('sand', state);
        }
        // The cat goes away when touched, and comes back a little later
        function chase() { if (!cat) return; const gone = cat; cat = null; gone.disabled = true; gone.classList.add('is-gone'); setTimeout(function () { gone.remove(); }, 500); }
        function visit() {
            const spots = !state.over && !cat && game.spots ? game.spots() : [];
            if (!spots.length || visits > 3) return;
            const at = dice.pick(spots), size = level === 'big' ? 24 : 30;
            visits++;
            cat = el('button', 'rz-cat', { 'aria-label': words.cat }, CAT);
            place(cat, Math.max(0, Math.min(W - size, at[0] - size / 2)), Math.max(0, Math.min(H - size * 0.75, at[1] - size * 0.38)), size, size * 0.75);
            cat.addEventListener('click', function () { hear('meow'); chase(); later(visit, 8000 + dice() * 6000); });
            board.append(cat);
            tell('cat', state);
        }

        /* ---------- One finger at a time ---------- */
        let held = null;
        const down = function (event) {
            if (held || blocked || state.over || event.button > 0) return;
            const node = event.target.closest && event.target.closest('[data-grab]');
            if (!node || !area.contains(node) || !game.grab(node, event.clientX, event.clientY)) return;
            held = { id: event.pointerId, node: node, x: event.clientX, y: event.clientY, moved: false };
            if (area.setPointerCapture) try { area.setPointerCapture(event.pointerId); } catch (error) { held.free = true; }
            event.preventDefault();
        };
        const move = function (event) {
            if (!held || event.pointerId !== held.id) return;
            const dx = event.clientX - held.x, dy = event.clientY - held.y;
            if (!held.moved && Math.hypot(dx, dy) < 7) return;
            held.moved = true;
            if (!state.over) game.drag(held.node, dx, dy, event.clientX, event.clientY);
        };
        const up = function (event) {
            if (!held || event.pointerId !== held.id) return;
            const was = held;
            held = null;
            if (state.over) return;
            if (was.moved) game.drop(was.node, event.type === 'pointercancel' ? 0 : event.clientX - was.x, event.type === 'pointercancel' ? 0 : event.clientY - was.y, event.type === 'pointercancel' ? -1e4 : event.clientX, event.type === 'pointercancel' ? -1e4 : event.clientY);
            else if (event.type !== 'pointercancel') game.tap(was.node, null, event.clientX, event.clientY);
        };
        const press = function (event) {
            const node = event.target.closest && event.target.closest('[data-grab]');
            if (!node || blocked || state.over || held) return;
            if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); if (!event.repeat) game.tap(node, event.key); } else if (game.key(event, node)) event.preventDefault();
        };
        // A click without a finger or a mouse: screen readers
        const click = function (event) { const node = event.detail === 0 && event.target.closest && event.target.closest('[data-grab]'); if (node && !blocked && !state.over && !held) game.tap(node, 'click'); };
        const events = { pointerdown: down, pointermove: move, pointerup: up, pointercancel: up, keydown: press, click: click };
        Object.keys(events).forEach(function (name) { area.addEventListener(name, events[name]); });

        board.replaceChildren();
        tray.replaceChildren();
        board.className = 'rz-board is-' + kind;
        tray.className = 'rz-tray';
        game = { swap: function () { return tiles(false); }, turn: function () { return tiles(true); }, bands: bands, slide: slide, holes: holes, weave: weave, differences: differences }[kind]();
        if (options.twist === 'sand' && !state.over) storm();
        if (options.twist === 'cat') later(visit, 2500);

        return {
            part: game.part || null,
            // Size of the board in the room that is left: [width, height], and whether two rugs stand one above the other
            fit: function (wide, high) {
                if (game.double) {
                    const gap = 14, beside = Math.min((wide - gap) / 2, high * W / H), above = Math.min(wide, (high - gap) / 2 * W / H);
                    board.classList.toggle('is-above', above > beside);
                    return above > beside ? [Math.floor(above), Math.floor(above * H / W) * 2 + gap] : [Math.floor(beside) * 2 + gap, Math.floor(beside * H / W)];
                }
                const ratio = state.over || !game.ratio ? W / H : game.ratio, w = Math.min(wide, high * ratio);
                return [Math.floor(w), Math.floor(w / ratio)];
            },
            help: function () { if (state.over) return; if (sand) { sand.clear(); return; } state.helps++; pick(null); game.help(); tell('help', state); },
            // For the tests: ends the puzzle without counting the helps
            solve: function () { if (sand) sand.clear(); for (let n = 0; n < 400 && !state.over; n++) game.help(); return state; },
            state: function () { return state; },
            stop: function () { stopped = true; timers.forEach(clearTimeout); Object.keys(events).forEach(function (name) { area.removeEventListener(name, events[name]); }); board.replaceChildren(); tray.replaceChildren(); }
        };
    };
}());
