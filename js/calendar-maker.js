/*! Feries.ma custom calendar. Everything happens in the browser: the logo, the photo and the details are never sent. */
(function () {
    'use strict';

    const root = document.getElementById('calendar-maker'), node = document.getElementById('calendar-maker-data');
    if (!root || !node || !window.CalendarPage) return;
    const data = JSON.parse(node.textContent), ui = data.ui, donation = data.donation;
    const designs = window.CalendarDesigns.list, page = window.CalendarPage(data);
    const form = root.querySelector('form'), preview = root.querySelector('[data-preview]'), status = root.querySelector('[data-status]');
    const STORE = 'feries-calendar', find = function (selector) { return root.querySelector(selector); };
    const all = function (selector) { return Array.prototype.slice.call(root.querySelectorAll(selector)); };
    const say = function (sentence, values) {
        return Object.keys(values || {}).reduce(function (text, key) { return text.split('{' + key + '}').join(values[key]); }, sentence);
    };

    // Google Analytics: only the choices, never what the visitor writes
    function track(name, values) {
        if (window.gtag) window.gtag('event', name, values || {});
    }

    let logo = null, photo = null, logoColor = null, ownColor = false, ownLang = false, month = 0, waiting = false, busy = false, file = null, pending = null, zoomed = false, saving = 0, schoolTicked = false;

    /* ---------- What the visitor chose ---------- */
    function field(name) {
        const item = form.elements[name];
        if (!item) return '';
        return item.type === 'checkbox' ? item.checked : String(item.value).trim();
    }
    function ownDates() {
        return all('[data-own-row]').map(function (row) {
            const part = function (name) { return row.querySelector('[data-own="' + name + '"]').value.trim(); };
            return { d: part('d'), e: part('e'), t: part('t') };
        });
    }
    function currentDesign() {
        return designs.find(function (design) { return design.id === field('design'); }) || designs[0];
    }
    function read() {
        // "2027", or "2026-2027" for a school year, from September to August
        const years = field('year').split('-');
        return {
            design: currentDesign().id, color: ownColor ? field('color') : null, lang: field('lang'), year: +years[0] || data.years[0], from: years[1] ? 8 : 0,
            format: field('format') || 'wall', size: field('size') || 'a4', wide: field('direction') === 'landscape', columns: [field('column1'), field('column2'), field('column3')],
            name: field('name'), slogan: field('slogan'), note: field('note'), phone1: field('phone1'), phone2: field('phone2'),
            address: field('address').replace(/\s+/g, ' '), website: field('website').replace(/\s+/g, ''), email: field('email').replace(/\s+/g, ''),
            photo: photo && { image: photo, x: +field('photox'), y: +field('photoy'), zoom: +field('photozoom') },
            logo: logo, plate: field('plate'), logoSize: field('logosize'), qr: field('qr'), qrCode: null,
            list: field('list'), school: field('school'), kind: field('kind'), exams: field('exams'), hijri: field('hijri'), weeks: field('weeks'), mawlid: field('mawlid'), credit: field('credit'), own: ownDates()
        };
    }
    // Kept in the browser for the next visit, a moment after the last change
    function save() {
        window.clearTimeout(saving);
        saving = window.setTimeout(saveNow, 250);
    }
    function saveNow() {
        const fields = {};
        Array.prototype.forEach.call(form.elements, function (item) {
            if (!item.name || item.type === 'file' || (item.type === 'radio' && !item.checked)) return;
            fields[item.name] = item.type === 'checkbox' ? item.checked : item.value;
        });
        const saved = { fields: fields, own: ownDates(), color: ownColor, lang: ownLang, school: schoolTicked };
        try {
            localStorage.setItem(STORE, JSON.stringify(saved));
        } catch (error) { /* Private window or full storage: the calendar still works */ }
    }
    function saveLogo() {
        try {
            localStorage.removeItem(STORE + '-logo');
            if (!logo) return;
            let picture = logo.toDataURL('image/png');
            if (picture.length > 1500000) picture = logo.toDataURL('image/webp', 0.9);
            // The photo gives its place to the logo, then comes back smaller if needed
            try {
                localStorage.setItem(STORE + '-logo', picture);
            } catch (error) {
                localStorage.removeItem(STORE + '-photo');
                localStorage.setItem(STORE + '-logo', picture);
                savePhoto();
            }
        } catch (error) { /* Same */ }
    }
    // The largest copy that the browser accepts, with some room left for the fields
    function savePhoto() {
        try { localStorage.removeItem(STORE + '-photo'); } catch (error) { return; }
        if (!photo) return;
        [[2200, 0.84], [1700, 0.8], [1300, 0.76], [900, 0.72]].some(function (size) {
            try {
                const picture = resized(photo, size[0]).toDataURL('image/jpeg', size[1]);
                if (picture.length > 2200000) return false;
                localStorage.setItem(STORE + '-photo', picture);
                localStorage.setItem(STORE + '-room', new Array(20000).join(' '));
                localStorage.removeItem(STORE + '-room');
                return true;
            } catch (error) {
                try { localStorage.removeItem(STORE + '-photo'); } catch (other) { /* Same */ }
                return false;
            }
        });
    }
    function restore() {
        let saved = null, picture = null, header = null;
        try {
            saved = JSON.parse(localStorage.getItem(STORE));
            picture = localStorage.getItem(STORE + '-logo');
            header = localStorage.getItem(STORE + '-photo');
        } catch (error) { return; }
        if (header) openPhoto(header).then(update).catch(function () { });
        if (picture) openLogo(picture).then(update).catch(function () { });
        if (!saved) return;
        if (saved.fields && ui['format_' + saved.fields.format]) form.elements.format.value = saved.fields.format;
        papers();
        Object.keys(saved.fields || {}).forEach(function (name) {
            const item = form.elements[name], value = saved.fields[name];
            // The language of the page, unless the visitor chose another one
            if (!item || (name === 'lang' && !saved.lang)) return;
            if (item.type === 'checkbox') item.checked = value;
            else if (item.tagName !== 'SELECT' || Array.prototype.some.call(item.options, function (option) { return option.value === value; })) item.value = value;
        });
        if (!field('design')) form.elements.design[0].checked = true;
        if (!field('format')) form.elements.format[0].checked = true;
        ownColor = Boolean(saved.color);
        ownLang = Boolean(saved.lang);
        schoolTicked = Boolean(saved.school);
        (saved.own || []).forEach(function (item) { if (item.d || item.t) addOwn(item); });
    }

    /* ---------- Photo at the top ---------- */
    function resized(image, most) {
        const w = image.naturalWidth || image.width, h = image.naturalHeight || image.height, scale = Math.min(1, most / Math.max(w, h));
        const canvas = document.createElement('canvas'), context = canvas.getContext('2d');
        canvas.width = Math.max(1, Math.round(w * scale));
        canvas.height = Math.max(1, Math.round(h * scale));
        // The empty parts of a PNG become white, as on the paper
        context.fillStyle = '#ffffff';
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.imageSmoothingQuality = 'high';
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        return canvas;
    }
    function openPhoto(source) {
        return new Promise(function (resolve, reject) {
            const image = new Image();
            image.onload = function () {
                if (!image.naturalWidth) { reject(new Error('photo')); return; }
                photo = resized(image, 3000);
                resolve();
            };
            image.onerror = reject;
            image.src = source;
        });
    }
    // In the middle, without zoom
    function centerPhoto() {
        form.elements.photox.value = form.elements.photoy.value = 50;
        form.elements.photozoom.value = 100;
    }
    const strip = find('[data-photo-view]');
    let held = null;
    // The top of the calendar, next to the button: on a phone the whole preview is far below
    function drawPhoto(state) {
        find('[data-photo-tools]').hidden = !photo;
        if (!photo) return;
        const size = page.size(state), frame = page.photo(state).frame, ratio = Math.min(2, window.devicePixelRatio || 1);
        const width = Math.round(Math.max(260, strip.parentNode.clientWidth) * ratio), scale = width / size[0];
        strip.width = width;
        strip.height = Math.round((frame.y + frame.h + (frame.hem || 0) + (frame.y ? 5 : 1)) * scale);
        page.draw(strip.getContext('2d'), scale, state, sheet(state));
    }
    // The finger or the mouse moves the photo, as far as its edges
    strip.addEventListener('pointerdown', function (event) {
        if (!photo || event.button) return;
        const state = read(), fit = page.photo(state).fit, scale = strip.clientWidth / page.size(state)[0];
        held = { id: event.pointerId, x: event.clientX, y: event.clientY, startX: state.photo.x, startY: state.photo.y, spareX: fit.spareX * scale, spareY: fit.spareY * scale };
        strip.setPointerCapture(event.pointerId);
        event.preventDefault();
    });
    strip.addEventListener('pointermove', function (event) {
        if (!held || held.id !== event.pointerId) return;
        const move = function (name, start, way, spare) {
            if (spare > 1) form.elements[name].value = Math.min(100, Math.max(0, start - way / spare * 100));
        };
        move('photox', held.startX, event.clientX - held.x, held.spareX);
        move('photoy', held.startY, event.clientY - held.y, held.spareY);
        render();
    });
    ['pointerup', 'pointercancel'].forEach(function (name) {
        strip.addEventListener(name, function () { if (held) { held = null; save(); } });
    });

    /* ---------- Logo ---------- */
    function openLogo(source) {
        return new Promise(function (resolve, reject) {
            const image = new Image();
            image.onload = function () {
                const w = image.naturalWidth || 800, h = image.naturalHeight || 800, scale = Math.min(1, 1200 / Math.max(w, h));
                let canvas = document.createElement('canvas');
                canvas.width = Math.max(1, Math.round(w * scale));
                canvas.height = Math.max(1, Math.round(h * scale));
                const context = canvas.getContext('2d', { willReadFrequently: true });
                context.imageSmoothingQuality = 'high';
                context.drawImage(image, 0, 0, canvas.width, canvas.height);
                const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
                logoColor = mainColor(pixels);
                logo = trim(canvas, pixels);
                resolve();
            };
            image.onerror = reject;
            image.src = source;
        });
    }
    // Cut the empty margins around the logo (transparent, or the colour of the four corners)
    function trim(canvas, pixels) {
        const w = pixels.width, h = pixels.height, bytes = pixels.data;
        const at = function (x, y) { return (y * w + x) * 4; };
        const corners = [at(0, 0), at(w - 1, 0), at(0, h - 1), at(w - 1, h - 1)], base = corners[0];
        const empty = function (i) {
            return bytes[i + 3] < 12 || (bytes[base + 3] > 243 && Math.abs(bytes[i] - bytes[base]) + Math.abs(bytes[i + 1] - bytes[base + 1]) + Math.abs(bytes[i + 2] - bytes[base + 2]) < 24);
        };
        if (!corners.every(empty)) return canvas;
        let left = w, right = -1, top = h, bottom = -1;
        for (let y = 0; y < h; y++) {
            for (let x = 0; x < w; x++) {
                if (empty(at(x, y))) continue;
                if (x < left) left = x;
                if (x > right) right = x;
                if (y < top) top = y;
                if (y > bottom) bottom = y;
            }
        }
        if (right < left) return canvas;
        const result = document.createElement('canvas');
        result.width = right - left + 1;
        result.height = bottom - top + 1;
        result.getContext('2d').drawImage(canvas, -left, -top);
        return result;
    }
    // The most frequent real colour: no white, no black, no grey
    function mainColor(pixels) {
        const bytes = pixels.data, groups = {}, step = Math.max(1, Math.round(pixels.width * pixels.height / 20000)) * 4;
        let best = null;
        for (let i = 0; i < bytes.length; i += step) {
            const r = bytes[i], g = bytes[i + 1], b = bytes[i + 2], high = Math.max(r, g, b), low = Math.min(r, g, b);
            if (bytes[i + 3] < 200 || high < 50 || (high - low) / high < 0.3) continue;
            const key = (r >> 5) + '.' + (g >> 5) + '.' + (b >> 5), group = groups[key] || (groups[key] = { count: 0, r: 0, g: 0, b: 0 });
            group.count++; group.r += r; group.g += g; group.b += b;
            if (!best || group.count > best.count) best = group;
        }
        return best && '#' + [best.r, best.g, best.b].map(function (sum) { return Math.round(sum / best.count).toString(16).padStart(2, '0'); }).join('');
    }

    /* ---------- Checks: website, email, phones ---------- */
    // Letters of every alphabet: www.exemple.ma, facebook.com/shop, https://…
    const HOST = '(?:[\\p{L}\\d](?:[\\p{L}\\d-]*[\\p{L}\\d])?\\.)+\\p{L}{2,}';
    const WEBSITE = new RegExp('^(?:https?://)?' + HOST + '(?::\\d{2,5})?(?:[/?#]\\S*)?$', 'iu'), EMAIL = new RegExp('^[^\\s@,;:<>()"\\[\\]]+@' + HOST + '$', 'iu');
    const valid = {
        // www.exemple alone has no ending
        website: function (value) { return WEBSITE.test(value) && !/^(https?:\/\/)?www\.[^./]+([/?#:]|$)/i.test(value); },
        email: function (value) { return EMAIL.test(value) && !/^\.|\.\.|\.@/.test(value); },
        // Morocco: 10 digits, or +212 and 9 digits. Other countries: 8 to 15 digits. Short numbers: 3 to 5 digits
        phone: function (value) {
            const digits = value.replace(/\(0\)/, '').replace(/[\s().\/-]/g, '').replace(/^00/, '+');
            if (!/^\+?\d+$/.test(digits)) return false;
            if (/^\+212/.test(digits)) return /^\+2120?[5-8]\d{8}$/.test(digits);
            if (digits[0] === '+') return digits.length >= 9 && digits.length <= 16;
            if (digits[0] === '0') return /^0[5-8]\d{8}$/.test(digits);
            return digits.length <= 5 ? digits.length >= 3 : digits.length >= 8 && digits.length <= 15;
        }
    };
    const MAILS = ['gmail.com', 'hotmail.com', 'hotmail.fr', 'outlook.com', 'outlook.fr', 'yahoo.com', 'yahoo.fr', 'icloud.com', 'live.fr', 'menara.ma'];
    const REAL = ['mail.com', 'ymail.com', 'live.com', 'live.ma', 'gmx.com', 'gmx.fr', 'aol.com', 'mac.com'];
    // Number of letters to change to go from one word to the other
    function distance(a, b) {
        let row = Array.from({ length: b.length + 1 }, function (item, i) { return i; });
        for (let i = 1; i <= a.length; i++) {
            const next = [i];
            for (let j = 1; j <= b.length; j++) next.push(Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)));
            row = next;
        }
        return row[b.length];
    }
    // gmial.com, gmail.con… : the address probably wanted
    function betterEmail(value) {
        const parts = value.split('@'), host = (parts[1] || '').toLowerCase();
        if (parts.length !== 2 || !parts[0] || host.length < 5 || MAILS.concat(REAL).indexOf(host) >= 0) return '';
        const close = MAILS.map(function (name) { return [distance(host, name), name]; }).sort(function (a, b) { return a[0] - b[0]; })[0];
        return close[0] <= 2 && host[0] === close[1][0] ? parts[0] + '@' + close[1] : '';
    }
    // show: false while the visitor is still writing, unless the field is already red
    function check(input, show) {
        const kind = input.dataset.check, value = kind === 'phone' ? input.value.trim() : input.value.replace(/\s+/g, ''), wrong = Boolean(value) && !valid[kind](value);
        if (!show && !input.classList.contains('is-invalid')) return !wrong;
        const box = input.parentNode, better = kind === 'email' ? betterEmail(value) : '', suggest = box.querySelector('[data-suggest]');
        input.classList.toggle('is-invalid', wrong);
        input.setAttribute('aria-invalid', String(wrong));
        box.querySelector('[data-error]').textContent = wrong ? ui['error_' + kind] : '';
        suggest.hidden = !better;
        suggest.textContent = '';
        if (better) {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'btn btn-link btn-sm p-0';
            button.dataset.better = better;
            button.textContent = say(ui.suggest, { value: better });
            suggest.appendChild(button);
        }
        return !wrong;
    }
    // Before the download: all the fields; the first wrong one comes back on the screen
    function checkAll() {
        const wrong = all('[data-check]').filter(function (input) { return !check(input, true); });
        if (!wrong.length) return true;
        status.textContent = ui.error_fields;
        status.classList.add('text-danger');
        wrong.forEach(function (input) { track('calendar_invalid', { field: input.name }); });
        wrong[0].scrollIntoView({ block: 'center' });
        wrong[0].focus({ preventScroll: true });
        return false;
    }

    /* ---------- QR code ---------- */
    let qrLoading = null;
    const qrCodes = {};
    function loadQr() {
        qrLoading = qrLoading || new Promise(function (resolve, reject) {
            const script = document.createElement('script');
            script.src = root.dataset.qr;
            script.onload = resolve;
            script.onerror = function () { qrLoading = null; reject(new Error('qr')); };
            document.head.appendChild(script);
        });
        return qrLoading;
    }
    function qrText(state) {
        if (state.qr === 'site') return state.website && valid.website(state.website) ? (/^https?:\/\//i.test(state.website) ? state.website : 'https://' + state.website) : '';
        if (state.qr !== 'contact' || !(state.name && (state.phone1 || state.phone2 || state.email))) return '';
        const clean = function (value) { return value.replace(/([\\;,])/g, '\\$1').replace(/\s*\n\s*/g, ' '); };
        return ['BEGIN:VCARD', 'VERSION:3.0', 'N:;' + clean(state.name) + ';;;', 'FN:' + clean(state.name), 'ORG:' + clean(state.name)]
            .concat([state.phone1, state.phone2].filter(Boolean).map(function (phone) { return 'TEL:' + phone.replace(/[^\d+]/g, ''); }))
            .concat(state.email ? ['EMAIL:' + state.email] : [], state.website ? ['URL:' + state.website] : [], state.address ? ['ADR:;;' + clean(state.address) + ';;;;'] : [], ['END:VCARD']).join('\n');
    }
    function makeQr(value) {
        if (qrCodes[value]) return qrCodes[value];
        window.qrcode.stringToBytes = window.qrcode.stringToBytesFuncs['UTF-8'];
        let code = null;
        ['M', 'L'].some(function (level) {
            try {
                code = window.qrcode(0, level);
                code.addData(value);
                code.make();
                return true;
            } catch (error) { code = null; return false; }
        });
        if (!code) return null;
        const count = code.getModuleCount(), rows = [];
        for (let r = 0; r < count; r++) {
            rows.push([]);
            for (let i = 0; i < count; i++) rows[r].push(code.isDark(r, i));
        }
        qrCodes[value] = rows;
        return rows;
    }

    /* ---------- Fonts ---------- */
    function fonts(state) {
        if (!document.fonts || !document.fonts.load) return Promise.resolve();
        const typed = [state.name, state.slogan, state.note, state.address].concat(state.own.map(function (item) { return item.t; })).join(' ');
        const words = 'Abc é 2027 يومية ' + typed;
        return Promise.all(['700 20px "El Messiri"', '600 20px Cairo', '800 20px Cairo'].map(function (font) { return document.fonts.load(font, words); })).catch(function () { });
    }

    /* ---------- Preview ---------- */
    // Only the paper sizes that suit the format
    function papers() {
        const select = form.elements.size, format = field('format'), before = select.value;
        if (select.dataset.format === format) return;
        select.dataset.format = format;
        select.textContent = '';
        page.papers(format).forEach(function (name) { select.appendChild(new Option(ui['paper_' + name], name)); });
        if (page.papers(format).indexOf(before) >= 0) select.value = before;
    }
    // One month, or the first or second half of the year
    function sheet(state) {
        const count = page.count(state);
        return count === 12 ? month : count === 2 ? Math.floor(month / 6) : 0;
    }
    function complete(state) {
        const value = qrText(state);
        if (value && window.qrcode) state.qrCode = makeQr(value);
        return state;
    }
    function draw() {
        waiting = false;
        const state = complete(read()), size = page.size(state), count = page.count(state);
        const box = preview.parentNode.clientWidth * (zoomed ? 2.4 : 1), ratio = Math.min(2, window.devicePixelRatio || 1);
        const width = Math.round(Math.min(zoomed ? 2400 : 1500, Math.max(300, box) * ratio)), scale = width / size[0];
        preview.width = width;
        preview.height = Math.round(size[1] * scale);
        preview.parentNode.classList.toggle('is-zoomed', zoomed);
        page.draw(preview.getContext('2d'), scale, state, sheet(state));
        drawPhoto(state);
        find('[data-pager]').hidden = count === 1;
        const half = Math.floor(month / 6) * 6, name = function (index) { return page.month(state, data.lang, index); };
        find('[data-month]').textContent = (count === 2 ? name(half) + ' – ' + name(half + 5) : name(month)) + (state.from ? '' : ' ' + state.year);
        find('[data-image-month]').hidden = count === 1;
    }
    function render() {
        if (waiting) return;
        waiting = true;
        window.requestAnimationFrame(draw);
    }
    // A school finds its holidays and exams already ticked; they go away with another kind of design, unless the visitor ticked them
    function schoolDates() {
        const school = currentDesign().group === 'school', boxes = [form.elements.school, form.elements.exams];
        if (school && !field('school')) { boxes.forEach(function (box) { box.checked = true; }); schoolTicked = true; }
        else if (!school && schoolTicked) { boxes.forEach(function (box) { box.checked = false; }); schoolTicked = false; }
    }
    // Everything that depends on a choice: colour, hints, limits of the dates
    function update() {
        papers();
        const design = currentDesign(), state = read(), text = qrText(state);
        if (!ownColor) form.elements.color.value = design.color;
        find('[data-color-reset]').hidden = !ownColor;
        find('[data-logo-tools]').hidden = !logo;
        find('[data-logo-color]').hidden = !logoColor;
        find('[data-swatch]').style.backgroundColor = logoColor || '';
        find('[data-plate]').hidden = !design.picture && !photo;
        find('[data-photo-small]').hidden = !photo || photo.width >= 1000;
        find('[data-list]').hidden = state.format !== 'wall' && state.format !== 'desk';
        find('[data-hijri]').hidden = !page.hasHijri(state);
        find('[data-school-options]').hidden = !state.school;
        all('[data-kind]').forEach(function (part) { part.hidden = (part.dataset.kind === 'ministry') !== (state.kind === 'ministry'); });
        find('[data-unlisted]').hidden = !(data.schools[state.kind] || {}).u;
        words(design.group === 'school');
        find('[data-direction]').hidden = ['wall', 'half', 'months'].indexOf(state.format) < 0;
        find('[data-format-help]').textContent = ui['help_' + state.format];
        // Titles of the columns to write in: three on the yearly desk pad, one on the monthly one
        const text2 = data.text[state.lang === 'fr+ar' ? 'fr' : state.lang], titles = text2[page.deskTitles(design.id)], span = page.span(state);
        find('[data-columns]').hidden = state.format !== 'desk' && state.format !== 'pad';
        all('[data-column]').forEach(function (part, i) {
            part.hidden = state.format === 'pad' && i < 2;
            part.querySelector('input').placeholder = titles[i];
        });
        const hint = find('[data-qr-hint]');
        hint.hidden = state.qr === 'none' || Boolean(text);
        hint.textContent = state.qr === 'site' ? ui.qr_missing_site : ui.qr_missing_contact;
        all('[data-own-row]').forEach(function (row) {
            const first = row.querySelector('[data-own="d"]'), last = row.querySelector('[data-own="e"]');
            first.min = span[0];
            first.max = last.max = span[1];
            last.min = first.value || first.min;
            if (last.value && first.value && last.value < first.value) last.value = first.value;
        });
        find('[data-own-add]').hidden = all('[data-own-row]').length >= 12;
        if (text && !window.qrcode) loadQr().then(render).catch(function () { });
        fonts(state).then(render);
        render();
        save();
    }
    // "Your company" becomes "Your school"
    function words(school) {
        all('[data-school-text]').forEach(function (part) {
            const field = part.hasAttribute('placeholder') ? 'placeholder' : 'textContent';
            if (part.dataset.usual === undefined) part.dataset.usual = part[field];
            part[field] = school ? part.dataset.schoolText : part.dataset.usual;
        });
    }
    function addOwn(item) {
        const row = find('[data-own-template]').content.firstElementChild.cloneNode(true);
        row.querySelectorAll('[data-own]').forEach(function (input) { input.value = (item && item[input.dataset.own]) || ''; });
        find('[data-own-list]').appendChild(row);
        return row;
    }
    // Small calendars of the chosen category, one after the other so that the page stays quick
    let turn = 0;
    function gallery(group) {
        all('[data-group]').forEach(function (button) { button.setAttribute('aria-pressed', String(button.dataset.group === group)); });
        all('[data-group-panel]').forEach(function (panel) { panel.hidden = panel.dataset.groupPanel !== group; });
        const canvases = all('[data-group-panel="' + group + '"] [data-design]').filter(function (canvas) { return !canvas.dataset.drawn; }), mine = ++turn;
        const sample = { format: 'wall', size: 'a4', columns: [], lang: data.lang, year: data.years[0], name: '', slogan: '', note: '', phone1: '', phone2: '', address: '', website: '', email: '', logo: null, list: true, credit: false, own: [] };
        (function next(i) {
            if (i >= canvases.length || mine !== turn) return;
            const canvas = canvases[i], scale = Math.min(2, window.devicePixelRatio || 1) * 170 / 210;
            canvas.width = Math.round(210 * scale);
            canvas.height = Math.round(297 * scale);
            canvas.dataset.drawn = '1';
            page.draw(canvas.getContext('2d'), scale, Object.assign({}, sample, { design: canvas.dataset.design }), 0);
            window.setTimeout(function () { next(i + 1); }, 0);
        }(0));
    }

    /* ---------- PDF: one JPEG image per page, with the links on top ---------- */
    function ascii(value) {
        const bytes = new Uint8Array(value.length);
        for (let i = 0; i < value.length; i++) bytes[i] = value.charCodeAt(i) & 255;
        return bytes;
    }
    function unicode(value) {
        let hex = 'FEFF';
        for (let i = 0; i < value.length; i++) hex += value.charCodeAt(i).toString(16).padStart(4, '0');
        return '<' + hex.toUpperCase() + '>';
    }
    function address(url) {
        let safe = url;
        try { safe = encodeURI(decodeURI(url)); } catch (error) { safe = encodeURI(url); }
        return '(' + safe.replace(/([()\\])/g, '\\$1') + ')';
    }
    function writePdf(pages, title, lang) {
        const parts = [], offsets = [];
        let length = 0;
        const add = function (part) {
            const bytes = typeof part === 'string' ? ascii(part) : part;
            parts.push(bytes);
            length += bytes.length;
        };
        const object = function (number, before, stream) {
            offsets[number] = length;
            add(number + ' 0 obj\n' + before);
            if (stream) { add('\nstream\n'); add(stream); add('\nendstream'); }
            add('\nendobj\n');
        };
        add('%PDF-1.4\n%\u00e2\u00e3\u00cf\u00d3\n');
        object(1, '<< /Type /Catalog /Pages 2 0 R /Lang (' + lang + ') /ViewerPreferences << /DisplayDocTitle true >> >>');
        object(2, '<< /Type /Pages /Count ' + pages.length + ' /Kids [' + pages.map(function (item, i) { return (4 + i * 3) + ' 0 R'; }).join(' ') + '] >>');
        object(3, '<< /Title ' + unicode(title) + ' /Creator ' + unicode('Feries.ma') + ' >>');
        pages.forEach(function (item, i) {
            const number = 4 + i * 3, w = item.w.toFixed(2), h = item.h.toFixed(2);
            const links = item.links.map(function (link) {
                const box = [link.x, item.h - link.y - link.h, link.x + link.w, item.h - link.y].map(function (value) { return value.toFixed(2); }).join(' ');
                return '<< /Type /Annot /Subtype /Link /Rect [' + box + '] /Border [0 0 0] /A << /S /URI /URI ' + address(link.url) + ' >> >>';
            }).join(' ');
            const content = 'q ' + w + ' 0 0 ' + h + ' 0 0 cm /Im Do Q';
            object(number, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + w + ' ' + h + '] /Resources << /XObject << /Im ' + (number + 2) + ' 0 R >> >> /Contents ' + (number + 1) + ' 0 R /Annots [' + links + '] >>');
            object(number + 1, '<< /Length ' + content.length + ' >>', ascii(content));
            object(number + 2, '<< /Type /XObject /Subtype /Image /Width ' + item.pw + ' /Height ' + item.ph + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + item.bytes.length + ' >>', item.bytes);
        });
        const start = length, total = offsets.length;
        let table = 'xref\n0 ' + total + '\n0000000000 65535 f \n';
        for (let i = 1; i < total; i++) table += String(offsets[i]).padStart(10, '0') + ' 00000 n \n';
        add(table + 'trailer\n<< /Size ' + total + ' /Root 1 0 R /Info 3 0 R >>\nstartxref\n' + start + '\n%%EOF\n');
        return new Blob(parts, { type: 'application/pdf' });
    }

    /* ---------- Files ---------- */
    // Phones refuse a picture of more than 16.7 million dots
    const phone = /android|iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /mac/i.test(navigator.userAgent));
    // Dots for one unit of the drawing: the wanted sharpness on paper, within the limit
    function sharpness(state, most, dpi) {
        const size = page.size(state);
        return Math.min(Math.sqrt(most / (size[0] * size[1])), dpi / 25.4 * page.paper(state)[0] / size[0]);
    }
    function picture(state, index, scale, quality, links) {
        const size = page.size(state), canvas = document.createElement('canvas');
        canvas.width = Math.round(size[0] * scale);
        canvas.height = Math.round(size[1] * scale);
        const context = canvas.getContext('2d', { alpha: false });
        page.draw(context, scale, state, index, links);
        // Not enough memory: the picture stays black
        const dot = context.getImageData(Math.round(canvas.width / 2), 3, 1, 1).data;
        return new Promise(function (resolve, reject) {
            if (dot[0] + dot[1] + dot[2] === 0) { reject(new Error('canvas')); return; }
            canvas.toBlob(function (blob) {
                const result = { blob: blob, pw: canvas.width, ph: canvas.height };
                canvas.width = canvas.height = 1;
                if (blob && blob.size > 5000) resolve(result); else reject(new Error('canvas'));
            }, 'image/jpeg', quality);
        });
    }
    // An old phone may refuse a very large picture: try again, smaller
    function safePicture(state, index, scale, quality, links) {
        return picture(state, index, scale, quality, links).catch(function (error) {
            if (scale * page.size(state)[0] < 900) throw error;
            links.length = 0;
            return safePicture(state, index, scale * 0.72, quality, links);
        });
    }
    function bytesOf(blob) {
        return new Response(blob).arrayBuffer().then(function (buffer) { return new Uint8Array(buffer); });
    }
    async function makePdf(state) {
        const count = page.count(state), pages = [], many = count > 2, factor = page.paper(state)[0] / page.size(state)[0] * 72 / 25.4;
        const scale = many ? sharpness(state, phone ? 8e6 : 14e6, 220) : sharpness(state, phone ? 16.5e6 : 36e6, 300);
        for (let i = 0; i < count; i++) {
            if (count > 1) status.textContent = say(ui.working_page, { n: i + 1, total: count });
            const links = [], result = await safePicture(state, i, scale, many ? 0.88 : 0.92, links), size = page.size(state);
            pages.push({
                bytes: await bytesOf(result.blob), pw: result.pw, ph: result.ph, w: size[0] * factor, h: size[1] * factor,
                links: links.map(function (link) { return { x: link.x * factor, y: link.y * factor, w: link.w * factor, h: link.h * factor, url: link.url }; })
            });
            await new Promise(function (resolve) { window.setTimeout(resolve, 0); });
        }
        const text = data.text[state.lang === 'fr+ar' ? 'fr' : state.lang];
        return writePdf(pages, text.calendar + ' ' + page.year(state) + (state.name ? ' - ' + state.name : ''), state.lang === 'fr+ar' ? 'fr' : state.lang);
    }
    function fileName(state, extension) {
        const name = state.name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
        const part = page.count(state) > 1 && extension === 'jpg' ? '-' + String(sheet(state) + 1).padStart(2, '0') : '';
        return ui.file + '-' + page.year(state) + part + (name ? '-' + name : '') + '.' + extension;
    }
    async function make(kind) {
        if (busy) return false;
        let made = false;
        busy = true;
        all('[data-download]').forEach(function (button) { button.disabled = true; });
        find('[data-done]').hidden = true;
        status.textContent = ui.working;
        status.classList.remove('text-danger');
        const state = read();
        try {
            await fonts(state);
            page.forget();
            if (qrText(state) && !window.qrcode) await loadQr();
            complete(state);
            // The sentence above must be on screen before the heavy work
            await new Promise(function (resolve) { window.setTimeout(resolve, 60); });
            const image = kind === 'image';
            const blob = image ? (await safePicture(state, sheet(state), (page.size(state)[0] > 400 ? 3200 : 2200) / Math.max.apply(null, page.size(state)), 0.92, [])).blob : await makePdf(state);
            if (file) URL.revokeObjectURL(file);
            file = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = file;
            link.download = fileName(state, image ? 'jpg' : 'pdf');
            document.body.appendChild(link);
            link.click();
            link.remove();
            status.textContent = '';
            find('[data-open]').href = file;
            find('[data-share]').href = 'https://wa.me/?text=' + encodeURIComponent(say(ui.share_text, { year: page.year(state) }) + ' ' + location.origin + location.pathname);
            find('[data-done]').hidden = false;
            made = true;
            remember('count', String((+remember('count') || 0) + 1));
            track('calendar_download', { design: state.design, category: currentDesign().group, format: state.format, paper: state.size, file: kind, calendar_lang: state.lang, hijri: state.hijri && page.hasHijri(state) ? 'yes' : 'no', period: state.from ? 'school_year' : 'year', school_dates: state.school ? state.kind : 'no', with_photo: state.photo ? 'yes' : 'no', with_logo: state.logo ? 'yes' : 'no' });
            // Meta Pixel: a finished download is a "Lead", so the ads can look for people who really make a calendar. Nothing the visitor wrote
            if (window.fbq) window.fbq('track', 'Lead', { content_name: 'calendar_download', content_category: currentDesign().group, file: kind });
        } catch (error) {
            status.textContent = ui.error;
            track('calendar_error', { design: state.design, format: state.format, paper: state.size, file: kind });
            if (window.console) console.error(error);
        }
        busy = false;
        all('[data-download]').forEach(function (button) { button.disabled = false; });
        return made;
    }

    /* ---------- The donation: a question before the first download, a glass of tea after the next ones, never an obligation ---------- */
    const dialog = document.getElementById('calendar-donation'), tea = document.getElementById('calendar-tea');
    const memory = {};
    // Kept in the browser; in a private window, until the page is closed
    function remember(name, value) {
        try {
            if (value !== undefined) localStorage.setItem(STORE + '-' + name, value);
            const kept = localStorage.getItem(STORE + '-' + name);
            if (kept !== null) return kept;
        } catch (error) { /* Below */ }
        if (value !== undefined) memory[name] = value;
        return memory[name];
    }
    async function download(kind) {
        if (!checkAll()) return;
        if (donation && dialog && window.bootstrap && !remember('asked')) {
            remember('asked', '1');
            ask(kind);
            return;
        }
        if (tea) tea.hidden = true;
        if (await make(kind)) serveTea();
    }
    let teaTimer = 0;
    // The glass fills up in the corner of the screen, then goes away by itself
    function serveTea() {
        if (!tea) return;
        const made = +remember('count') || 0;
        tea.querySelector('[data-tea-count]').textContent = made > 1 ? say(ui.tea_count, { n: made }) : '';
        tea.hidden = false;
        track('donation_view', { place: 'notification' });
        clearTea();
        teaTimer = window.setTimeout(hideTea, 25000);
    }
    function clearTea() { window.clearTimeout(teaTimer); }
    function hideTea() { clearTea(); tea.hidden = true; }
    if (tea) {
        // It stays while the visitor is reading or using it
        ['pointerenter', 'focusin'].forEach(function (name) { tea.addEventListener(name, clearTea); });
        tea.querySelector('[data-tea-close]').addEventListener('click', function () { hideTea(); track('donation_close', { place: 'notification' }); });
        const code = tea.querySelector('[data-tea-qr]');
        if (code) code.addEventListener('click', function () { hideTea(); ask(null); });
    }
    // kind: the file to download afterwards; null when the visitor opens the window again to give
    function ask(kind) {
        pending = kind;
        dialog.querySelector('[data-continue-row]').hidden = !kind;
        window.bootstrap.Modal.getOrCreateInstance(dialog).show();
        track('donation_view', { place: kind ? 'before_download' : 'after_download' });
        const box = dialog.querySelector('[data-donate-qr]');
        if (box && box.hidden) loadQr().then(function () { drawQr(box.querySelector('canvas'), makeQr(donation.qr)); box.hidden = false; }).catch(function () { });
    }
    // Whole dots only, with the white margin that the phones need
    function drawQr(canvas, rows) {
        const dot = 8, margin = 4, context = canvas.getContext('2d');
        canvas.width = canvas.height = (rows.length + margin * 2) * dot;
        context.fillStyle = '#ffffff';
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.fillStyle = '#000000';
        rows.forEach(function (row, y) { row.forEach(function (dark, x) { if (dark) context.fillRect((x + margin) * dot, (y + margin) * dot, dot, dot); }); });
    }
    if (dialog) {
        dialog.querySelector('[data-continue]').addEventListener('click', function () {
            const kind = pending || 'pdf';
            pending = null;
            track('donation_continue', { file: kind });
            window.bootstrap.Modal.getOrCreateInstance(dialog).hide();
            make(kind);
        });
        // Closed without going on to the download
        dialog.addEventListener('hidden.bs.modal', function () {
            if (pending) track('donation_close', { place: 'before_download' });
            pending = null;
        });
    }
    [dialog, tea].filter(Boolean).forEach(function (box) {
        const place = box === tea ? 'notification' : 'window', give = box.querySelector('[data-donate-link]'), copy = box.querySelector('[data-copy]');
        if (give) give.addEventListener('click', function () { track('donation_click', { method: 'link', place: place }); });
        if (copy) copy.addEventListener('click', function () {
            track('donation_click', { method: 'rib', place: place });
            const digits = dialog.querySelector('[data-rib]'), label = box === tea ? ui.tea_copy : ui.donate_copy, done = function () {
                copy.textContent = ui.donate_copied;
                window.setTimeout(function () { copy.textContent = label; }, 2000);
            };
            const select = function () {
                if (box === tea) { hideTea(); ask(null); return; }
                const range = document.createRange();
                range.selectNodeContents(digits);
                window.getSelection().removeAllRanges();
                window.getSelection().addRange(range);
            };
            if (navigator.clipboard) navigator.clipboard.writeText(digits.textContent.replace(/\s/g, '')).then(done, select);
            else select();
        });
    });

    /* ---------- Events ---------- */
    form.addEventListener('submit', function (event) { event.preventDefault(); });
    form.addEventListener('input', function (event) {
        if (event.target.name === 'color') ownColor = true;
        if (event.target.name === 'lang') ownLang = true;
        if (event.target.name === 'design') schoolDates();
        if (event.target.type === 'file') return;
        if (event.target.dataset.check && check(event.target, false) && status.textContent === ui.error_fields) status.textContent = '';
        update();
    });
    const counted = {};
    // Each field counted once: its name, not its content
    function count(field) {
        if (counted[field]) return;
        counted[field] = true;
        track('calendar_field', { field: field });
    }
    form.addEventListener('change', function (event) {
        const name = event.target.name;
        if (name === 'school' || name === 'exams') schoolTicked = false;
        if (name === 'design') track('calendar_design', { design: field('design'), category: currentDesign().group });
        else if (name === 'format' || name === 'size') track('calendar_format', { format: field('format'), paper: name === 'format' ? page.papers(field('format'))[0] : field('size') });
        else if (event.target.type !== 'file' && event.target.value) count(name || 'own_dates');
        if (event.target.dataset.check) check(event.target, true);
        if (event.target.type !== 'file') { update(); return; }
        const chosen = event.target.files[0], header = name === 'photo', problem = find(header ? '[data-photo-error]' : '[data-logo-error]');
        problem.hidden = true;
        if (!chosen) return;
        if (header) {
            const input = event.target, address = URL.createObjectURL(chosen);
            openPhoto(address).then(function () { centerPhoto(); update(); count('photo'); window.setTimeout(savePhoto, 300); })
                .catch(function () { problem.hidden = false; input.value = ''; }).then(function () { URL.revokeObjectURL(address); });
            return;
        }
        const reader = new FileReader();
        const fail = function () { problem.hidden = false; event.target.value = ''; };
        reader.onload = function () { openLogo(reader.result).then(function () { saveLogo(); update(); count('logo'); }).catch(fail); };
        reader.onerror = fail;
        reader.readAsDataURL(chosen);
    });
    root.addEventListener('click', function (event) {
        const button = event.target.closest('button');
        if (!button) return;
        if (button.dataset.download) download(button.dataset.download);
        else if (button.dataset.better) {
            const input = button.closest('[data-suggest]').parentNode.querySelector('input');
            input.value = button.dataset.better;
            check(input, true);
            update();
            input.focus();
        }
        else if (button.hasAttribute('data-logo-remove')) { logo = logoColor = null; form.elements.logo.value = ''; saveLogo(); update(); }
        else if (button.hasAttribute('data-photo-remove')) {
            photo = null;
            form.elements.photo.value = '';
            centerPhoto();
            savePhoto();
            update();
            form.elements.photo.focus();
        }
        else if (button.hasAttribute('data-logo-color')) { form.elements.color.value = logoColor; ownColor = true; update(); }
        else if (button.hasAttribute('data-color-reset')) { ownColor = false; update(); }
        else if (button.hasAttribute('data-own-add')) { addOwn().querySelector('input').focus(); update(); }
        else if (button.hasAttribute('data-own-remove')) { button.closest('[data-own-row]').remove(); update(); }
        else if (button.dataset.step) { month = (month + button.dataset.step * (page.count(read()) === 2 ? 6 : 1) + 12) % 12; render(); }
        else if (button.dataset.group) { gallery(button.dataset.group); track('calendar_category', { category: button.dataset.group }); }
        else if (button.hasAttribute('data-donate') && dialog && window.bootstrap) ask(null);
        else if (button.hasAttribute('data-zoom')) {
            zoomed = !zoomed;
            button.setAttribute('aria-pressed', String(zoomed));
            render();
        }
        else if (button.hasAttribute('data-clear') && window.confirm(ui.clear_ask)) {
            form.reset();
            all('[data-check]').forEach(function (input) { check(input, true); });
            logo = logoColor = photo = null;
            ownColor = ownLang = schoolTicked = false;
            find('[data-own-list]').textContent = '';
            saveLogo();
            savePhoto();
            update();
            gallery(currentDesign().group);
        }
    });
    find('[data-share]').addEventListener('click', function () { track('calendar_share', { method: 'whatsapp' }); });
    window.addEventListener('resize', render);
    // On a phone, the button that leads to the preview disappears once the preview is there
    if (window.IntersectionObserver) {
        new IntersectionObserver(function (entries) {
            find('.maker-jump').classList.toggle('is-hidden', entries[0].isIntersecting || entries[0].boundingClientRect.top < 0);
        }, { rootMargin: '0px 0px -25% 0px' }).observe(find('.maker-side'));
    }
    // Leaving the page just after a change
    window.addEventListener('pagehide', function () { if (saving) saveNow(); });

    // Links from the page of the Hijri date, and from the pages of the school holidays: a school year for a school
    function follow() {
        const select = form.elements.year;
        if (location.hash === '#hijri' && page.hasHijri({ year: data.years[0], from: 0 })) {
            form.elements.hijri.checked = true;
            select.value = data.years[0];
        } else if (location.hash.indexOf('#school-') === 0) {
            const kind = location.hash.slice(8);
            form.elements.kind.value = data.schools[kind] ? kind : 'ministry';
            if (currentDesign().group !== 'school') find('[data-group-panel="school"] input').checked = true;
            const term = Array.prototype.find.call(select.options, function (option) { return option.value.indexOf('-') > 0; });
            if (term) select.value = term.value;
            schoolDates();
        }
    }

    restore();
    follow();
    window.addEventListener('hashchange', function () { follow(); update(); gallery(currentDesign().group); });
    update();
    fonts(read()).then(function () { page.forget(); render(); gallery(currentDesign().group); });
}());
