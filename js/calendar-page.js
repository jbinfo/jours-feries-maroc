/* Writes the calendar on top of a design from js/calendar-designs.js.
   Lengths are in units: 1 mm on an A4 page, more on a larger paper (same drawing, enlarged).
   The same function draws the preview, the PDF and the image. */
(function () {
    'use strict';

    const designs = window.CalendarDesigns.list, kit = window.CalendarDesigns.tools;
    const DISPLAY = '"El Messiri","Cairo",serif', TEXT = '"Cairo",Arial,sans-serif';
    const NATIONAL = '#b8232a', RELIGIOUS = '#0a6847', OWN = '#e39a12', SCHOOL = '#3f8fd0', EXAM = '#7a3e9d';
    const RTL = /[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF]/, STRONG = /[A-Za-z\u00C0-\u024F\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF]/;

    /* ---------- Text ---------- */
    const ruler = document.createElement('canvas').getContext('2d');
    let widths = {};
    function font(weight, size, family) {
        return weight + ' ' + size + 'px ' + family;
    }
    // Direction of a text written by the visitor: the one of its first letter
    function direction(value, fallback) {
        const letter = String(value).match(STRONG);
        return letter ? (RTL.test(letter[0]) ? 'rtl' : 'ltr') : fallback || 'ltr';
    }
    // Always measured at 100 pixels: the lines break at the same place on screen and on paper
    function measure(value, size, weight, family) {
        const key = weight + family + value;
        if (widths[key] === undefined) {
            ruler.font = font(weight, 100, family);
            widths[key] = ruler.measureText(value).width / 100;
        }
        return widths[key] * size;
    }
    function wrap(value, width, size, weight, family) {
        const lines = [];
        String(value).split(/\r?\n/).forEach(function (paragraph) {
            let line = '';
            paragraph.split(/\s+/).filter(Boolean).forEach(function (word) {
                const longer = line ? line + ' ' + word : word;
                if (!line || measure(longer, size, weight, family) <= width) line = longer;
                else { lines.push(line); line = word; }
            });
            if (line) lines.push(line);
        });
        return lines;
    }
    // The largest size at which the text fits; the last line is cut when even the smallest is too big
    function fit(value, width, options) {
        const weight = options.weight || 400, family = options.family || TEXT, most = options.lines || 1;
        let size = options.size, lines;
        for (;;) {
            lines = wrap(value, width, size, weight, family);
            const widest = lines.reduce(function (max, line) { return Math.max(max, measure(line, size, weight, family)); }, 0);
            if (lines.length <= most && widest <= width) break;
            if (size <= options.min) {
                lines = lines.slice(0, most).map(function (line, i) {
                    const cut = i === most - 1 && wrap(value, width, size, weight, family).length > most;
                    let result = line;
                    while (result.length > 1 && measure(result + (cut || result !== line ? '…' : ''), size, weight, family) > width) result = result.slice(0, -1);
                    return cut || result !== line ? result + '…' : result;
                });
                break;
            }
            size = Math.max(options.min, size * 0.95);
        }
        return { size: size, lines: lines, weight: weight, family: family };
    }

    // Pages and drawing size of each format; without a size: A4 proportions, portrait or landscape
    const FORMATS = {
        wall: { count: 1, papers: ['a4', 'a3', 'a2'] }, half: { count: 2, papers: ['a4', 'a3', 'a2'] }, months: { count: 12, papers: ['a4', 'a3', 'a2'] },
        desk: { count: 1, papers: ['a2', 'a3'], size: [420, 297] }, pad: { count: 12, papers: ['a2', 'a3'], size: [420, 297] }, stand: { count: 12, papers: ['a5'], size: [240, 169.14] }
    };
    const PAPERS = { a5: [148, 210], a4: [210, 297], a3: [297, 420], a2: [420, 594] };

    function Page(data) {
        function sizeOf(state) {
            return FORMATS[state.format].size || (state.wide ? [297, 210] : [210, 297]);
        }
        function countOf(state) {
            return FORMATS[state.format].count;
        }
        // First and last day shown on one page
        function limits(state, index) {
            const count = countOf(state), first = count === 12 ? index : count === 2 ? index * 6 : 0, last = count === 12 ? index : count === 2 ? first + 5 : 11;
            return [iso(state, first, 1), iso(state, last, daysIn(state, last))];
        }
        let ctx, k, links;

        function write(words, x, y, options) {
            // "2026-2027" in this order inside an Arabic sentence too
            const value = String(words).replace(/\d{4}-\d{4}/g, '\u200e$&');
            ctx.save();
            ctx.translate(x, y);
            ctx.scale(1 / k, 1 / k);
            ctx.font = font(options.weight || 400, options.size * k, options.family || TEXT);
            ctx.direction = options.dir || direction(value);
            ctx.textAlign = options.align || 'left';
            ctx.fillStyle = options.color;
            ctx.fillText(value, 0, 0);
            ctx.restore();
        }
        // Lines one under the other; returns the height used
        function block(fitted, x, y, options) {
            const step = fitted.size * (options.step || 1.3);
            fitted.lines.forEach(function (line, i) {
                write(line, x, y + fitted.size * 0.92 + i * step, {
                    size: fitted.size, weight: fitted.weight, family: fitted.family, color: options.color, align: options.align, dir: direction(line, options.dir)
                });
            });
            return heightOf(fitted, options.step);
        }
        function heightOf(fitted, step) {
            return fitted.lines.length ? fitted.size * 1.15 + (fitted.lines.length - 1) * fitted.size * (step || 1.3) : 0;
        }

        /* ---------- Dates ---------- */
        // The months are counted from the first one of the calendar: January, or September when state.from is 8 (school year)
        function monthOf(state, index) {
            const month = (state.from || 0) + index;
            return { year: state.year + Math.floor(month / 12), month: month % 12 };
        }
        function utc(state, index, day) {
            const date = monthOf(state, index);
            return new Date(Date.UTC(date.year, date.month, day));
        }
        function iso(state, index, day) {
            return utc(state, index, day).toISOString().slice(0, 10);
        }
        function daysIn(state, index) {
            return utc(state, index + 1, 0).getUTCDate();
        }
        // "2027", or "2026-2027" for a school year
        function yearOf(state) {
            return state.from ? state.year + '-' + (state.year + 1) : String(state.year);
        }
        function monthName(state, lang, index) {
            return data.text[lang].months[monthOf(state, index).month];
        }
        // With its year when the calendar has two
        function monthTitle(state, lang, index) {
            return monthName(state, lang, index) + (state.from ? ' ' + monthOf(state, index).year : '');
        }
        function wholeYear(state) {
            return [iso(state, 0, 1), iso(state, 11, daysIn(state, 11))];
        }
        // Public holidays of the months of this calendar
        function holidaysOf(state) {
            const span = wholeYear(state);
            return [state.year].concat(state.from ? [state.year + 1] : []).reduce(function (list, year) { return list.concat(data.holidays[year] || []); }, [])
                .filter(function (holiday) { return holiday.f <= span[1] && holiday.l >= span[0]; });
        }
        function weekday(state, index, day) {
            return (utc(state, index, day).getUTCDay() + 6) % 7;
        }
        function weekNumber(state, index, day) {
            const date = utc(state, index, day);
            date.setUTCDate(date.getUTCDate() + 3 - (date.getUTCDay() + 6) % 7);
            const first = new Date(Date.UTC(date.getUTCFullYear(), 0, 4));
            return 1 + Math.round(((date - first) / 864e5 - 3 + (first.getUTCDay() + 6) % 7) / 7);
        }
        // What happens on each day: { "2027-01-01": { type, name, second } }
        function daysOf(state, lang) {
            const days = {};
            holidaysOf(state).forEach(function (holiday) {
                const last = Date.parse(holiday.l);
                let time = Date.parse(holiday.f), index = 0;
                for (; time <= last; time += 864e5, index++) {
                    days[new Date(time).toISOString().slice(0, 10)] = {
                        color: holiday.r ? RELIGIOUS : NATIONAL, name: holiday.n[lang], provisional: holiday.p,
                        second: !state.mawlid && holiday.s !== undefined && index >= holiday.s, names: holiday.n
                    };
                }
            });
            return days;
        }
        /* ---------- Hijri dates: small numbers next to the others ---------- */
        // Only for a year whose Hijri months are all known
        function hasHijri(state) {
            const list = data.hijri || [], span = wholeYear(state);
            return list.length > 0 && list[0].d <= span[0] && Date.parse(list[list.length - 1].d) + 28 * 864e5 >= Date.parse(span[1]);
        }
        const hijriDays = {};
        function hijriOf(state, day) {
            if (!state.hijri || !hasHijri(state)) return null;
            if (!hijriDays[day]) {
                const month = data.hijri.filter(function (item) { return item.d <= day; }).pop();
                hijriDays[day] = { day: Math.round((Date.parse(day) - Date.parse(month.d)) / 864e5) + 1, month: month.m, year: month.y };
            }
            return hijriDays[day];
        }
        // With French and Arabic together, the Hijri months are in Arabic
        function hijriLang(state) {
            return state.lang === 'fr+ar' ? 'ar' : state.lang;
        }
        function hijriName(state, date) {
            return data.text[hijriLang(state)].hijri_months[date.month - 1];
        }
        // "Rajab – Chaabane 1448", with the two years when they differ
        function hijriMonths(state, month) {
            const parts = [];
            for (let day = 1; day <= daysIn(state, month); day++) {
                const date = hijriOf(state, iso(state, month, day));
                if (!parts.length || parts[parts.length - 1].month !== date.month) parts.push(date);
            }
            return parts.map(function (date, i) { return hijriName(state, date) + (!parts[i + 1] || parts[i + 1].year !== date.year ? ' ' + date.year : ''); }).join(' – ');
        }
        // Under the year or the month in the title of the page
        function hijriTitle(state, index) {
            if (!hijriOf(state, wholeYear(state)[0])) return '';
            if (countOf(state) === 12) return hijriMonths(state, index);
            const span = limits(state, index).map(function (day) { return hijriOf(state, day).year; });
            return data.text[hijriLang(state)].hijri_years.replace('{years}', span[0] === span[1] ? span[0] : span[0] + '–' + span[1]);
        }
        /* ---------- School dates: b = days without class, d = first and last day of class, exams ---------- */
        function schoolDates(state, part) {
            if (!state.school || (part === 'd' && !state.exams)) return [];
            const span = wholeYear(state);
            return (data.schools[state.kind] || data.schools.ministry)[part].filter(function (item) { return item.f <= span[1] && item.l >= span[0]; });
        }
        function during(item, day) { return item.f <= day && day <= item.l; }
        function isSchool(state, day) {
            return schoolDates(state, 'b').some(function (item) { return during(item, day); });
        }
        // Name of the break on its first day, and again at the top of the next month
        function breakName(state, lang, day) {
            const item = schoolDates(state, 'b').find(function (found) { return during(found, day); });
            return item && (item.f === day || day.slice(8) === '01') ? item.n[lang] + (item.p ? '*' : '') : '';
        }
        function examName(state, lang, day) {
            return schoolDates(state, 'd').filter(function (item) { return during(item, day); }).map(function (item) { return item.n[lang]; }).join(', ');
        }
        // Dates added by the visitor, kept inside the year; the last day is optional
        function ownRanges(state) {
            const start = wholeYear(state)[0], end = wholeYear(state)[1];
            return state.own.filter(function (item) { return item.d; }).map(function (item) {
                const last = item.e && item.e > item.d ? item.e : item.d;
                return { first: item.d < start ? start : item.d, last: last > end ? end : last, text: item.t || '' };
            }).filter(function (item) { return item.first <= item.last; });
        }
        function ownDates(state) {
            const list = {};
            ownRanges(state).forEach(function (item) {
                for (let time = Date.parse(item.first); time <= Date.parse(item.last); time += 864e5) {
                    const day = new Date(time).toISOString().slice(0, 10);
                    list[day] = (list[day] ? list[day] + ', ' : '') + item.text;
                }
            });
            return list;
        }
        function shortDate(first, last, lang) {
            const text = data.text[lang], a = +first.slice(8), b = +last.slice(8), from = text.short[+first.slice(5, 7) - 1], to = text.short[+last.slice(5, 7) - 1];
            if (first === last) return lang === 'en' ? from + ' ' + a : (lang === 'fr' && a === 1 ? '1er' : a) + ' ' + from;
            if (from !== to) return lang === 'en' ? from + ' ' + a + '–' + to + ' ' + b : lang === 'ar' ? a + ' ' + from + ' و' + b + ' ' + to : a + ' ' + from + '–' + b + ' ' + to;
            return lang === 'en' ? from + ' ' + a + '–' + b : lang === 'ar' ? a + ' و' + b + ' ' + from : a + '–' + b + ' ' + from;
        }

        /* ---------- Header: logo, name, year ---------- */
        function logoSize(state, maxW, maxH) {
            if (!state.logo) return null;
            const pad = state.framed ? 1.6 : 0, w = state.logo.width, h = state.logo.height;
            const scale = Math.min((maxW - pad * 2) / w, (maxH - pad * 2) / h);
            return { w: w * scale + pad * 2, h: h * scale + pad * 2, pad: pad };
        }
        // One line when the name stays large enough, otherwise two
        function fitName(name, width, size, min, lines) {
            const one = fit(name, width, { size: size, min: size * 0.68, weight: 700, family: DISPLAY });
            return one.lines[0] === name.trim().replace(/\s+/g, ' ') ? one : fit(name, width, { size: size, min: min, lines: lines, weight: 700, family: DISPLAY });
        }
        function drawLogo(state, size, x, y) {
            if (state.framed) kit.card(ctx, x, y, size.w, size.h, 1.6, '#ffffff');
            ctx.imageSmoothingQuality = 'high';
            ctx.drawImage(state.logo, x + size.pad, y + size.pad, size.w - size.pad * 2, size.h - size.pad * 2);
        }
        function header(box, state, c, design, index) {
            const lang = state.lang === 'fr+ar' ? 'fr' : state.lang, text = data.text[lang], rtl = lang === 'ar';
            const count = countOf(state), monthly = count === 12;
            const both = state.lang === 'fr+ar', big = monthly ? monthName(state, lang, index) : yearOf(state);
            const half = count === 2 ? monthName(state, lang, index * 6) + ' – ' + monthName(state, lang, index * 6 + 5) : '', kind = state.from ? 'school_year' : 'calendar';
            const small = monthly ? (both ? monthName(state, 'ar', index) + ' ' : '') + monthOf(state, index).year : half || text[kind] + (both ? ' · ' + data.text.ar[kind] : '');
            const name = state.name || (state.logo || design.photo ? '' : text.title), share = { s: 0.52, m: 0.74, l: 0.96 }[state.logoSize] || 0.74;
            if (design.center) return centered(box, state, c, name, monthly ? big + (both ? ' · ' + monthName(state, 'ar', index) : '') + ' ' + monthOf(state, index).year : (half || text[kind]) + ' ' + yearOf(state), share, hijriTitle(state, index));

            // Year on one side
            const other = hijriTitle(state, index), bigSize = Math.min(box.h * (monthly ? 0.36 : 0.52), monthly ? 12 : 18) * (other ? 0.88 : 1) * (state.from && !monthly ? 0.68 : 1), smallSize = Math.max(3.2, bigSize * (monthly ? 0.5 : state.from ? 0.36 : 0.24));
            const otherSize = Math.max(2.8, Math.min(4.4, bigSize * 0.3)), extra = other ? otherSize * 1.5 : 0;
            const yearWidth = Math.max(measure(big, bigSize, 700, DISPLAY), measure(small, smallSize, 700, TEXT), other ? measure(other, otherSize, 700, TEXT) : 0);
            const yearX = rtl ? box.x : box.x + box.w, yearAlign = rtl ? 'left' : 'right';
            const yearTop = box.y + (box.h - bigSize * 0.78 - smallSize * 1.2 - extra) / 2;
            write(small, yearX, yearTop + smallSize * 0.8, { size: smallSize, weight: 700, color: c.headSoft, align: yearAlign, dir: rtl ? 'rtl' : 'ltr' });
            write(big, yearX, yearTop + smallSize * 1.25 + bigSize * 0.76, { size: bigSize, weight: 700, family: DISPLAY, color: c.headInk, align: yearAlign, dir: rtl ? 'rtl' : 'ltr' });
            // Lower under a month: some letters go below the line
            if (other) write(other, yearX, yearTop + smallSize * 1.25 + bigSize * (monthly ? 0.98 : 0.84) + otherSize * 1.05, { size: otherSize, weight: 700, color: c.headSoft, align: yearAlign, dir: direction(other) });

            // Logo and name on the other side
            // side: the name stays beside the photo
            const logo = logoSize(state, Math.min(box.w * 0.36, (box.side || box.w) * 0.6) * share, box.h * share);
            const room = Math.min(box.w - yearWidth - 7, box.side || box.w) - (logo ? logo.w + 4 : 0);
            const start = rtl ? box.x + box.w : box.x, side = rtl ? -1 : 1;
            if (logo) drawLogo(state, logo, rtl ? start - logo.w : start, box.y + (box.h - logo.h) / 2);
            const x = start + side * (logo ? logo.w + 4 : 0), align = rtl ? 'right' : 'left';
            const title = name ? fitName(name, room, Math.min(10.5, box.h * 0.36), 4.2, 2) : null;
            const slogan = state.slogan ? fit(state.slogan, room, { size: Math.min(4, box.h * 0.13), min: 2.7, lines: 2, weight: 600 }) : null;
            const total = (title ? heightOf(title, 1.12) : 0) + (slogan ? heightOf(slogan) + 0.8 : 0);
            let y = box.y + (box.h - total) / 2;
            if (title) y += block(title, x, y, { color: c.headInk, align: align, step: 1.12 }) + 0.8;
            if (slogan) block(slogan, x, y, { color: c.headSoft, align: align });
        }
        // Under the arch of the gate: everything in the middle
        function centered(box, state, c, name, year, share, other) {
            const middle = box.x + box.w / 2, wide = box.h < 32;
            const logo = logoSize(state, box.w * 0.46, box.h * (name ? 0.42 : 0.6) * (share + 0.12) * (other ? 0.76 : 1));
            const beside = logo && name && wide ? logo.w + 3 : 0;
            const title = name ? fitName(name, box.w * (beside ? 0.96 : 0.9) - beside, Math.min(9.5, box.h * (logo && !beside ? 0.2 : 0.28)), 4, logo && !beside ? 1 : 2) : null;
            const slogan = state.slogan ? fit(state.slogan, box.w - beside, { size: Math.min(3.7, box.h * 0.11), min: 2.6, lines: 1, weight: 600 }) : null;
            const yearSize = Math.min(9, box.h * 0.23) * (other ? 0.84 : 1), otherSize = other ? Math.max(2.6, yearSize * 0.4) : 0, gap = box.h * 0.035;
            const names = (title ? heightOf(title, 1.12) : 0) + (slogan ? heightOf(slogan) : 0);
            const top = beside ? Math.max(logo.h, names) : (logo ? logo.h + (names ? gap : 0) : 0) + names;
            let y = box.y + Math.max(0, (box.h - top - gap * 1.6 - yearSize - otherSize * 1.3) / 2);
            if (beside) {
                const widest = Math.max.apply(null, (title ? title.lines : []).map(function (line) { return measure(line, title.size, 700, DISPLAY); }).concat(slogan ? slogan.lines.map(function (line) { return measure(line, slogan.size, 600, TEXT); }) : []));
                const rtl = state.lang === 'ar', left = middle - (beside + widest) / 2, center = rtl ? left + widest / 2 : left + beside + widest / 2;
                drawLogo(state, logo, rtl ? left + widest + 3 : left, y + (top - logo.h) / 2);
                let line = y + (top - names) / 2;
                line += block(title, center, line, { color: c.headInk, align: 'center', step: 1.12 });
                if (slogan) block(slogan, center, line, { color: c.headSoft, align: 'center' });
                y += top;
            } else {
                if (logo) { drawLogo(state, logo, middle - logo.w / 2, y); y += logo.h + (names ? gap : 0); }
                if (title) y += block(title, middle, y, { color: c.headInk, align: 'center', step: 1.12 });
                if (slogan) y += block(slogan, middle, y, { color: c.headSoft, align: 'center' });
            }
            y += gap * 1.6;
            const half = measure(year, yearSize, 700, DISPLAY) / 2 + 3.5;
            write(year, middle, y + yearSize * 0.74, { size: yearSize, weight: 700, family: DISPLAY, color: c.headSoft, align: 'center', dir: state.lang === 'ar' ? 'rtl' : 'ltr' });
            if (other) write(other, middle, y + yearSize + otherSize * 0.95, { size: otherSize, weight: 700, color: c.headInk, align: 'center', dir: direction(other) });
            [-1, 1].forEach(function (side) {
                kit.fill(ctx, kit.khatam(middle + side * half, y + yearSize * 0.46, 1.5, 0), c.main);
                kit.rect(ctx, middle + side * (half + 7.5) - 5, y + yearSize * 0.46 - 0.18, 10, 0.36, c.line);
            });
        }

        /* ---------- One small month ---------- */
        function smallMonth(box, state, c, month, days, own) {
            const lang = state.lang === 'fr+ar' ? 'fr' : state.lang, text = data.text[lang], rtl = lang === 'ar';
            const head = Math.max(4.4, Math.min(7.4, box.h * 0.15)), letters = Math.max(2.8, Math.min(4.6, box.h * 0.1));
            const lunar = Boolean(hijriOf(state, iso(state, month, 1))), under = lunar ? letters * 0.92 : 0;
            const columns = state.weeks ? 7.8 : 7, pad = 1.2, cellW = (box.w - pad * 2) / columns, cellH = (box.h - head - under - letters - 1.2) / 6;
            // With the Hijri numbers, the others are a little smaller and leave a corner free
            const size = lunar ? Math.min(cellH * 0.6, cellW * 0.46) : Math.min(cellH * 0.68, cellW * 0.52), radius = lunar ? Math.min(cellH * 0.44, cellW * 0.37) : Math.min(cellH * 0.5, cellW * 0.48);
            const tiny = Math.min(cellH * 0.43, cellW * 0.32), aside = lunar ? cellW * 0.12 : 0, lunarInk = kit.readable(c.second);
            kit.card(ctx, box.x, box.y, box.w, box.h, 1.8, c.panel);
            kit.clipped(ctx, function () { kit.roundRect(ctx, box.x, box.y, box.w, box.h, 1.8); }, function () { kit.rect(ctx, box.x, box.y, box.w, head, c.main); });
            kit.roundRect(ctx, box.x, box.y, box.w, box.h, 1.8);
            ctx.lineWidth = 0.22;
            ctx.strokeStyle = c.line;
            ctx.stroke();
            const onMain = kit.textOn(c.main), titleSize = head * 0.66, titleY = box.y + head * 0.69;
            if (state.lang === 'fr+ar') {
                write(monthName(state, lang, month), box.x + 2.4, titleY, { size: titleSize, weight: 700, family: DISPLAY, color: onMain });
                write(monthName(state, 'ar', month), box.x + box.w - 2.4, titleY, { size: titleSize, weight: 700, family: DISPLAY, color: onMain, align: 'right', dir: 'rtl' });
            } else {
                const title = fit(monthTitle(state, lang, month), box.w - 3, { size: titleSize, min: 2, weight: 700, family: DISPLAY });
                write(title.lines[0], box.x + box.w / 2, titleY, { size: title.size, weight: 700, family: DISPLAY, color: onMain, align: 'center', dir: rtl ? 'rtl' : 'ltr' });
            }
            const shift = columns - 7;
            const xOf = function (column) { return rtl ? box.x + box.w - pad - (column + shift + 0.5) * cellW : box.x + pad + (column + shift + 0.5) * cellW; };
            const top = box.y + head + under + letters;
            if (lunar) {
                const names = fit(hijriMonths(state, month), box.w - 3, { size: under * 0.74, min: 1.4, weight: 700 });
                write(names.lines[0], box.x + box.w / 2, box.y + head + under * 0.86, { size: names.size, weight: 700, color: lunarInk, align: 'center', dir: direction(names.lines[0]) });
            }
            text.letters.forEach(function (letter, column) {
                write(letter, xOf(column), box.y + head + under + letters * 0.8, { size: letters * 0.68, weight: 700, color: column > 4 ? c.second : kit.readable(c.main), align: 'center', dir: rtl ? 'rtl' : 'ltr' });
            });
            const count = daysIn(state, month), first = weekday(state, month, 1);
            for (let pass = 0; pass < 2; pass++) {
                for (let day = 1; day <= count; day++) {
                    const column = (first + day - 1) % 7, row = Math.floor((first + day - 1) / 7), key = iso(state, month, day);
                    const middle = xOf(column), x = middle - aside, y = top + (row + 0.5) * cellH - (lunar ? cellH * 0.04 : 0), holiday = days[key], mine = own[key] !== undefined;
                    if (!pass) {
                        if (isSchool(state, key)) kit.rect(ctx, middle - cellW / 2 - 0.02, y - radius * 0.94, cellW + 0.04, radius * 1.88, kit.alpha(SCHOOL, 0.22));
                        if (state.weeks && (column === 0 || day === 1)) {
                            write(String(weekNumber(state, month, day)), rtl ? box.x + box.w - pad - 0.4 * cellW : box.x + pad + 0.4 * cellW, y + size * 0.25, { size: size * 0.66, weight: 600, color: kit.mix(c.ink, c.panel, 0.5), align: 'center' });
                        }
                        continue;
                    }
                    let color = column > 4 ? kit.mix(c.ink, c.panel, 0.42) : c.ink, weight = 600;
                    if (holiday && !holiday.second) {
                        kit.disc(ctx, x, y, radius, holiday.color);
                        color = '#ffffff';
                        weight = 800;
                        if (mine) kit.ring(ctx, x, y, radius, 0.45, OWN);
                    } else if (mine) {
                        kit.disc(ctx, x, y, radius, OWN);
                        color = '#22201c';
                        weight = 800;
                    } else if (examName(state, lang, key)) {
                        kit.disc(ctx, x, y, radius, EXAM);
                        color = '#ffffff';
                        weight = 800;
                    } else if (holiday) {
                        kit.ring(ctx, x, y, radius - 0.18, 0.36, holiday.color);
                        color = holiday.color;
                        weight = 800;
                    }
                    write(String(day), x, y + size * 0.355, { size: size, weight: weight, color: color, align: 'center' });
                    if (lunar) {
                        const date = hijriOf(state, key), tx = middle + cellW * 0.33, ty = y + cellH * 0.28;
                        // The first day of a Hijri month stands out
                        if (date.day === 1) kit.disc(ctx, tx, ty, tiny * 0.62, lunarInk);
                        write(String(date.day), tx, ty + tiny * 0.355, { size: tiny, weight: date.day === 1 ? 800 : 700, color: date.day === 1 ? '#ffffff' : lunarInk, align: 'center' });
                    }
                }
            }
        }

        /* ---------- List of holidays and own dates ---------- */
        function entries(state) {
            const lang = state.lang === 'fr+ar' ? 'fr' : state.lang;
            const list = holidaysOf(state).map(function (holiday) {
                return { first: holiday.f, date: shortDate(holiday.f, holiday.l, lang) + (holiday.p ? '*' : ''), name: holiday.n[lang], other: state.lang === 'fr+ar' ? holiday.n.ar : '', color: holiday.r ? RELIGIOUS : NATIONAL };
            });
            // School dates; not the breaks that are only the public holiday, already in the list
            [['b', SCHOOL], ['d', EXAM]].forEach(function (part) {
                schoolDates(state, part[0]).forEach(function (item) {
                    if (part[0] === 'b' && holidaysOf(state).some(function (holiday) { return holiday.f === item.f && holiday.l === item.l; })) return;
                    list.push({ first: item.f, date: shortDate(item.f, item.l, lang) + (item.p ? '*' : ''), name: item.n[lang], other: state.lang === 'fr+ar' ? item.n.ar : '', color: part[1] });
                });
            });
            ownRanges(state).forEach(function (item) { if (item.text) list.push({ first: item.first, date: shortDate(item.first, item.last, lang), name: item.text, other: '', color: OWN }); });
            return list.sort(function (a, b) { return a.first < b.first ? -1 : a.first > b.first ? 1 : 0; });
        }
        function planList(state, width, most, columnsWanted) {
            const items = entries(state);
            let plan;
            (columnsWanted ? [4, 3.7, 3.4, 3.1, 2.8, 2.5, 2.2] : [3.2, 3, 2.8, 2.6, 2.4, 2.2]).some(function (size) {
                const dates = Math.max.apply(null, items.map(function (item) { return measure(item.date, size, 800, TEXT); }));
                const names = Math.max.apply(null, items.map(function (item) { return measure(item.name, size, 600, TEXT) + (item.other ? measure(item.other, size, 600, TEXT) + 3 : 0); }));
                const wanted = 2.6 + dates + 1.8 + names, item = Math.min(width, wanted), columns = columnsWanted || Math.max(1, Math.min(5, Math.floor((width + 5) / (item + 5))));
                const rows = Math.ceil(items.length / columns), step = size * (columnsWanted ? 1.8 : 1.52);
                plan = { items: items, size: size, dates: dates, item: item, columns: columns, rows: rows, step: step, h: rows * step + 6.6 };
                return plan.h <= most && (!columnsWanted || wanted <= width);
            });
            return plan;
        }
        function drawList(plan, box, state, c) {
            const lang = state.lang === 'fr+ar' ? 'fr' : state.lang, text = data.text[lang], rtl = lang === 'ar';
            const kind = state.school ? 'school_holidays' : 'holidays', title = text[kind] + ' ' + yearOf(state) + (state.lang === 'fr+ar' ? '  ·  ' + data.text.ar[kind] : ''), middle = box.x + box.w / 2;
            write(title, middle, box.y + 3.9, { size: 4.1, weight: 700, family: DISPLAY, color: c.headLine || kit.readable(c.main), align: 'center', dir: rtl ? 'rtl' : 'ltr' });
            const half = measure(title, 4.1, 700, DISPLAY) / 2 + 4;
            [-1, 1].forEach(function (side) {
                const end = side < 0 ? box.x : box.x + box.w, from = middle + side * half;
                kit.rect(ctx, Math.min(from + side * 2.4, end), box.y + 2.55, Math.abs(end - from) - 2.4, 0.3, c.line);
                kit.fill(ctx, kit.khatam(from, box.y + 2.7, 1.25, 0), c.main);
            });
            const spread = plan.columns > 1 ? (box.w - plan.item * plan.columns) / (plan.columns - 1) : 0;
            const gap = Math.min(spread, 12), used = plan.item * plan.columns + gap * (plan.columns - 1), offset = (box.w - used) / 2;
            plan.items.forEach(function (item, i) {
                const column = Math.floor(i / plan.rows), row = i % plan.rows, along = offset + column * (plan.item + gap);
                const x = rtl ? box.x + box.w - along : box.x + along, y = box.y + 6.6 + (row + 0.7) * plan.step, side = rtl ? -1 : 1, align = rtl ? 'right' : 'left', dir = rtl ? 'rtl' : 'ltr';
                kit.disc(ctx, x + side * 0.9, y - plan.size * 0.33, 0.85, item.color);
                write(item.date, x + side * 2.6, y, { size: plan.size, weight: 800, color: c.ink, align: align, dir: dir });
                const room = plan.item - 4.4 - plan.dates, name = fit(item.name, room, { size: plan.size, min: plan.size * 0.8, weight: 600 });
                write(name.lines[0], x + side * (4.4 + plan.dates), y, { size: name.size, weight: 600, color: c.ink, align: align, dir: direction(item.name, dir) });
                if (item.other) write(item.other, x + plan.item, y, { size: plan.size, weight: 600, color: kit.mix(c.ink, c.paper, 0.25), align: 'right', dir: 'rtl' });
            });
        }

        /* ---------- Legend and small notes ---------- */
        function legendItems(state, index) {
            const lang = state.lang === 'fr+ar' ? 'fr' : state.lang, text = data.text[lang], items = [];
            const start = limits(state, index)[0], end = limits(state, index)[1];
            const days = daysOf(state, lang), shown = Object.keys(days).filter(function (day) { return day >= start && day <= end; }).map(function (day) { return days[day]; });
            const some = function (test) { return shown.some(test); };
            if (some(function (day) { return day.color === NATIONAL; })) items.push({ color: NATIONAL, label: text.national });
            if (some(function (day) { return day.color === RELIGIOUS && !day.second; })) items.push({ color: RELIGIOUS, label: text.religious });
            if (some(function (day) { return day.second; })) items.push({ ring: RELIGIOUS, label: text.second });
            if (ownRanges(state).some(function (item) { return item.first <= end && item.last >= start; })) items.push({ color: OWN, label: text.own });
            const seen = function (item) { return item.f <= end && item.l >= start; };
            if (schoolDates(state, 'b').some(seen)) items.push({ box: SCHOOL, label: text.school });
            if (schoolDates(state, 'd').some(seen)) items.push({ color: EXAM, label: state.kind && state.kind !== 'ministry' ? text.school_dates_foreign : text.school_dates });
            if (some(function (day) { return day.provisional; })) items.push({ label: '* ' + text.provisional });
            if (hijriOf(state, start)) items.push({ label: text.hijri });
            return items;
        }
        // Small pieces on one or two centred lines
        function flow(items, width, sizes, most, gapPart) {
            let result;
            sizes.some(function (size) {
                const gap = size * gapPart, lines = [[]];
                let used = 0;
                items.forEach(function (item) {
                    item.w = Math.min(width, (item.mark ? size * item.mark : 0) + measure(item.label, size, item.weight || 600, TEXT));
                    if (used && used + gap + item.w > width) { lines.push([]); used = 0; }
                    lines[lines.length - 1].push(item);
                    used += (used ? gap : 0) + item.w;
                });
                result = { size: size, gap: gap, lines: lines };
                return lines.length <= most && items.every(function (item) { return item.w < width; });
            });
            return result;
        }
        function planLegend(state, width, index) {
            const items = legendItems(state, index);
            if (!items.length) return { lines: [], h: 0 };
            items.forEach(function (item) { item.mark = item.color || item.ring || item.box ? 1.35 : 0; });
            const plan = flow(items, width, [2.5, 2.35, 2.2, 2.05], 2, 1.7);
            plan.h = plan.lines.length * plan.size * 1.5 + 1;
            return plan;
        }
        function drawLegend(plan, box, state, c) {
            const rtl = state.lang === 'ar', color = kit.mix(c.ink, c.paper, 0.15);
            plan.lines.forEach(function (line, row) {
                const total = line.reduce(function (sum, item) { return sum + item.w; }, 0) + plan.gap * (line.length - 1), y = box.y + 0.6 + (row + 0.72) * plan.size * 1.5, middle = y - plan.size * 0.33, r = plan.size * 0.42;
                let x = box.x + (box.w - total) / 2;
                (rtl ? line.slice().reverse() : line).forEach(function (item) {
                    const mark = plan.size * item.mark, dot = rtl ? x + item.w - r : x + r;
                    if (item.color) kit.disc(ctx, dot, middle, r, item.color);
                    if (item.ring) kit.ring(ctx, dot, middle, r - 0.13, 0.26, item.ring);
                    if (item.box) kit.rect(ctx, dot - r, middle - r, r * 2, r * 2, kit.alpha(item.box, 0.4));
                    write(item.label, rtl ? x + item.w - mark : x + mark, y, { size: plan.size, weight: 600, color: color, align: rtl ? 'right' : 'left', dir: rtl ? 'rtl' : 'ltr' });
                    x += item.w + plan.gap;
                });
            });
        }

        /* ---------- Note of the company ---------- */
        function planNote(state, width) {
            if (!state.note) return null;
            const fitted = fit(state.note, width - 10, { size: 4, min: 2.7, lines: 4, weight: 600 });
            return { fitted: fitted, h: heightOf(fitted, 1.42) + 4 };
        }
        function drawNote(plan, box, c) {
            kit.card(ctx, box.x, box.y, box.w, plan.h, 1.8, kit.mix(c.paper, c.main, 0.09));
            kit.rect(ctx, box.x, box.y + plan.h * 0.18, 0.9, plan.h * 0.64, c.main);
            kit.rect(ctx, box.x + box.w - 0.9, box.y + plan.h * 0.18, 0.9, plan.h * 0.64, c.main);
            block(plan.fitted, box.x + box.w / 2, box.y + 1.95, { color: c.ink, align: 'center', step: 1.42 });
        }

        /* ---------- Contact band ---------- */
        function icon(name, x, y, s, color) {
            ctx.save();
            ctx.translate(x, y);
            ctx.scale(s / 10, s / 10);
            ctx.fillStyle = color;
            ctx.strokeStyle = color;
            ctx.lineWidth = 1.15;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.beginPath();
            if (name === 'phone') {
                ctx.lineWidth = 2.1;
                ctx.moveTo(-3.2, -3.3); ctx.bezierCurveTo(-3.4, 0.6, -0.6, 3.4, 3.3, 3.2); ctx.stroke();
                ctx.lineWidth = 2.6;
                ctx.beginPath(); ctx.moveTo(-3.3, -3.4); ctx.lineTo(-2.6, -1.6); ctx.moveTo(3.4, 3.3); ctx.lineTo(1.6, 2.6); ctx.stroke();
            } else if (name === 'pin') {
                ctx.moveTo(0, 4.8); ctx.bezierCurveTo(-1.4, 2.2, -3.5, 0.6, -3.5, -1.5); ctx.arc(0, -1.5, 3.5, Math.PI, 0); ctx.bezierCurveTo(3.5, 0.6, 1.4, 2.2, 0, 4.8);
                ctx.closePath(); ctx.moveTo(1.35, -1.5); ctx.arc(0, -1.5, 1.35, 0, Math.PI * 2, true); ctx.fill();
            } else if (name === 'web') {
                ctx.arc(0, 0, 4, 0, Math.PI * 2); ctx.moveTo(-4, 0); ctx.lineTo(4, 0);
                ctx.moveTo(0, -4); ctx.bezierCurveTo(-2.6, -1.6, -2.6, 1.6, 0, 4); ctx.moveTo(0, -4); ctx.bezierCurveTo(2.6, -1.6, 2.6, 1.6, 0, 4); ctx.stroke();
            } else {
                ctx.rect(-4.2, -3, 8.4, 6); ctx.moveTo(-4.2, -2.7); ctx.lineTo(0, 0.7); ctx.lineTo(4.2, -2.7); ctx.stroke();
            }
            ctx.restore();
        }
        function webAddress(value) {
            return /^https?:\/\//i.test(value) ? value : 'https://' + value;
        }
        function contacts(state) {
            const list = [];
            [state.phone1, state.phone2].forEach(function (phone) { if (phone) list.push({ icon: 'phone', label: phone, url: 'tel:' + phone.replace(/[^\d+]/g, '') }); });
            if (state.website) list.push({ icon: 'web', label: state.website.replace(/^https?:\/\//i, '').replace(/\/$/, ''), url: webAddress(state.website) });
            if (state.email) list.push({ icon: 'mail', label: state.email, url: 'mailto:' + state.email });
            if (state.address) list.push({ icon: 'pin', label: state.address, dir: direction(state.address) });
            list.forEach(function (item) { item.mark = 1.55; });
            return list;
        }
        function planFoot(state, foot, wide) {
            const items = contacts(state), qr = state.qrCode ? (sizeOf(state)[0] > 400 ? 25 : wide ? 19 : 21) : 0;
            if (!items.length && !qr) return { h: foot.full ? 5 : 0, items: items, lines: [], qr: 0 };
            const width = foot.w - (foot.full ? 0 : 8) - (qr ? qr + 5 : 0);
            const plan = items.length ? flow(items, width, [4.1, 3.9, 3.7, 3.5, 3.3, 3.1, 2.9, 2.7, 2.5], wide ? 2 : 3, 1.5) : { lines: [], size: 0 };
            // An address too long for one line
            plan.long = {};
            items.forEach(function (item) { if (item.w >= width) plan.long[item.label] = fit(item.label, width - plan.size * item.mark, { size: plan.size, min: 2, weight: 600 }); });
            plan.items = items;
            plan.qr = qr;
            plan.w = width;
            plan.h = Math.max(plan.lines.length * plan.size * 1.62 + (foot.full ? 6.5 : 5), qr ? qr + 3 : 0);
            return plan;
        }
        function drawFoot(plan, foot, state, c, W, H) {
            const y = foot.y, h = plan.h, ink = kit.textOn(c.main), rtl = state.lang === 'ar';
            if (foot.full) {
                kit.rect(ctx, 0, y, W, H - y, c.main);
                kit.rect(ctx, 0, y, W, 0.7, c.line);
            } else if (h) {
                kit.card(ctx, foot.x, y, foot.w, h, 2, c.main);
            }
            if (!plan.items.length && !plan.qr) return;
            const inside = { x: foot.x + (foot.full ? 0 : 4), w: foot.w - (foot.full ? 0 : 8) };
            if (plan.qr) {
                const side = plan.qr, x = rtl ? inside.x : inside.x + inside.w - side, top = y + (h - side) / 2, count = state.qrCode.length, module = side / (count + 8);
                kit.card(ctx, x, top, side, side, 1, '#ffffff');
                ctx.fillStyle = '#000000';
                ctx.beginPath();
                state.qrCode.forEach(function (row, r) { row.forEach(function (dark, i) { if (dark) ctx.rect(x + (i + 4) * module, top + (r + 4) * module, module * 1.03, module * 1.03); }); });
                ctx.fill();
            }
            const left = inside.x + (plan.qr && rtl ? plan.qr + 5 : 0), step = plan.size * 1.62;
            const top = y + (h - plan.lines.length * step) / 2;
            plan.lines.forEach(function (line, row) {
                const total = line.reduce(function (sum, item) { return sum + item.w; }, 0) + plan.gap * (line.length - 1), base = top + (row + 0.7) * step;
                let x = left + (plan.w - total) / 2;
                (rtl ? line.slice().reverse() : line).forEach(function (item) {
                    const long = plan.long[item.label], size = long ? long.size : plan.size, label = long ? long.lines[0] : item.label, mark = plan.size * item.mark;
                    icon(item.icon, rtl ? x + item.w - plan.size * 0.5 : x + plan.size * 0.5, base - plan.size * 0.33, plan.size * 1.02, ink);
                    write(label, rtl ? x + item.w - mark : x + mark, base, { size: size, weight: 600, color: ink, align: rtl ? 'right' : 'left', dir: item.dir || 'ltr' });
                    if (item.url && links) links.push({ x: x, y: base - plan.size, w: item.w, h: plan.size * 1.4, url: item.url });
                    x += item.w + plan.gap;
                });
            });
        }

        /* ---------- One large month ---------- */
        function largeMonth(box, state, c, month, days, own) {
            const lang = state.lang === 'fr+ar' ? 'fr' : state.lang, text = data.text[lang], rtl = lang === 'ar', both = state.lang === 'fr+ar';
            const first = weekday(state, month, 1), count = daysIn(state, month), before = utc(state, month, 0).getUTCDate();
            const rows = Math.ceil((first + count) / 7), head = both ? 8.4 : 7, cellW = box.w / 7, cellH = (box.h - head) / rows;
            const xOf = function (column) { return rtl ? box.x + box.w - (column + 1) * cellW : box.x + column * cellW; };
            const onMain = kit.textOn(c.main), size = Math.min(8.4, cellH * 0.36), hide = kit.mix(c.ink, c.panel, 0.72);
            kit.card(ctx, box.x, box.y, box.w, box.h, 2, c.panel);
            kit.clipped(ctx, function () { kit.roundRect(ctx, box.x, box.y, box.w, box.h, 2); }, function () {
                kit.rect(ctx, box.x, box.y, box.w, head, c.main);
                text.days.forEach(function (name, column) {
                    const x = xOf(column) + cellW / 2, fitted = fit(name, cellW - 2, { size: 3.6, min: 2.2, weight: 700 });
                    write(name, x, box.y + (both ? 3.9 : head * 0.66), { size: fitted.size, weight: 700, color: onMain, align: 'center', dir: rtl ? 'rtl' : 'ltr' });
                    if (both) write(data.text.ar.days[column], x, box.y + 7.3, { size: 3, weight: 700, color: onMain, align: 'center', dir: 'rtl' });
                });
                for (let cell = 0; cell < rows * 7; cell++) {
                    const column = cell % 7, x = xOf(column), y = box.y + head + Math.floor(cell / 7) * cellH, day = cell - first + 1, side = rtl ? -1 : 1, corner = rtl ? x + cellW : x;
                    const align = rtl ? 'right' : 'left';
                    if (column > 4) kit.rect(ctx, x, y, cellW, cellH, kit.alpha(c.main, 0.055));
                    if (day < 1 || day > count) {
                        write(String(day < 1 ? before + day : day - count), corner + side * 1.6, y + size * 0.86, { size: size * 0.72, weight: 600, family: DISPLAY, color: hide, align: align });
                        continue;
                    }
                    const key = iso(state, month, day), holiday = days[key], mine = own[key], exam = examName(state, lang, key), pause = breakName(state, lang, key);
                    if (isSchool(state, key)) kit.rect(ctx, x, y, cellW, cellH, kit.alpha(SCHOOL, 0.13));
                    const number = String(day), wide = measure(number, size, 700, DISPLAY);
                    let ink = column > 4 ? kit.mix(c.ink, c.panel, 0.38) : c.ink;
                    if (holiday && !holiday.second) {
                        kit.card(ctx, rtl ? corner - wide - 2.6 : corner + 0.6, y + 0.6, wide + 2, size * 1.02, 1, holiday.color);
                        ink = '#ffffff';
                    } else if (holiday) ink = holiday.color;
                    write(number, corner + side * 1.6, y + 0.6 + size * 0.79, { size: size, weight: 700, family: DISPLAY, color: ink, align: align });
                    const lunar = hijriOf(state, key), far = rtl ? x + 1.2 : x + cellW - 1.2, lunarSize = Math.max(2.4, Math.min(4.2, size * 0.5));
                    if (lunar) {
                        // With the name of the month on its first day, and on the first day of the page
                        const named = lunar.day === 1 || day === 1, words = named ? fit(lunar.day + ' ' + hijriName(state, lunar), cellW - wide - 5.4, { size: lunarSize * 0.84, min: 1.7, lines: 1, weight: 800 }) : { size: lunarSize, lines: [String(lunar.day)] };
                        const color = kit.readable(c.second), line = words.lines[0], span = measure(line, words.size, 800, TEXT);
                        if (lunar.day === 1) kit.card(ctx, rtl ? far - 0.6 : far - span - 0.6, y + 0.7, span + 1.2, words.size * 1.36, 0.8, color);
                        write(line, far, y + 0.7 + words.size * 1.02, { size: words.size, weight: 800, color: lunar.day === 1 ? '#ffffff' : color, align: rtl ? 'left' : 'right', dir: direction(line) });
                    }
                    if (state.weeks && column === 0) write(text.week + ' ' + weekNumber(state, month, day), far, y + 3.2 + (lunar ? lunarSize * 1.2 : 0), { size: 2.4, weight: 600, color: kit.mix(c.ink, c.panel, 0.45), align: rtl ? 'left' : 'right', dir: rtl ? 'rtl' : 'ltr' });
                    // Labels from the bottom of the cell
                    let bottom = y + cellH - 0.7;
                    const labels = [];
                    if (mine !== undefined) labels.push({ value: mine || '•', color: OWN, ink: '#22201c' });
                    if (exam) labels.push({ value: exam, color: EXAM, ink: '#ffffff' });
                    if (pause && !holiday) labels.push({ value: pause, color: kit.mix(SCHOOL, '#ffffff', 0.55), ink: '#12344f' });
                    if (holiday) {
                        const name = holiday.name + (holiday.provisional ? '*' : '');
                        labels.push(holiday.second ? { value: name, color: holiday.color, ink: holiday.color, open: true } : { value: name, color: holiday.color, ink: '#ffffff' });
                    }
                    const room = (cellH - size * 1.02 - 2) / Math.max(1, labels.length);
                    labels.forEach(function (label) {
                        const most = Math.max(1, Math.min(3, Math.floor((room - 1) / 3))), fitted = fit(label.value, cellW - 2.6, { size: 2.95, min: 1.95, lines: most, weight: 700 });
                        const h = heightOf(fitted, 1.22) + 0.9;
                        if (label.open) {
                            kit.roundRect(ctx, x + 0.7, bottom - h, cellW - 1.4, h, 0.8);
                            ctx.lineWidth = 0.28; ctx.strokeStyle = label.color; ctx.stroke();
                        } else kit.card(ctx, x + 0.7, bottom - h, cellW - 1.4, h, 0.8, label.color);
                        block(fitted, x + cellW / 2, bottom - h + 0.42, { color: label.ink, align: 'center', step: 1.22, dir: rtl ? 'rtl' : 'ltr' });
                        bottom -= h + 0.4;
                    });
                }
                ctx.beginPath();
                for (let column = 1; column < 7; column++) { ctx.moveTo(box.x + column * cellW, box.y + head); ctx.lineTo(box.x + column * cellW, box.y + box.h); }
                for (let row = 1; row < rows; row++) { ctx.moveTo(box.x, box.y + head + row * cellH); ctx.lineTo(box.x + box.w, box.y + head + row * cellH); }
                ctx.lineWidth = 0.2;
                ctx.strokeStyle = c.line;
                ctx.stroke();
            });
            kit.roundRect(ctx, box.x, box.y, box.w, box.h, 2);
            ctx.lineWidth = 0.3;
            ctx.strokeStyle = c.line;
            ctx.stroke();
        }

        /* ---------- Six months in columns, one line per day ---------- */
        function halfYear(box, state, c, index, days, own) {
            const lang = state.lang === 'fr+ar' ? 'fr' : state.lang, text = data.text[lang], rtl = lang === 'ar', both = state.lang === 'fr+ar';
            const gap = 1.6, w = (box.w - gap * 5) / 6, from = rtl ? 9.3 : 8.6, head = Math.min(7.4, box.h * 0.05 + 1), step = (box.h - head) / 31, size = Math.min(step * 0.7, 3.3), onMain = kit.textOn(c.main);
            for (let i = 0; i < 6; i++) {
                const month = index * 6 + i, x = box.x + (rtl ? 5 - i : i) * (w + gap), count = daysIn(state, month), side = rtl ? -1 : 1, start = rtl ? x + w : x;
                kit.card(ctx, x, box.y, w, head + count * step, 1.4, c.panel);
                kit.clipped(ctx, function () { kit.roundRect(ctx, x, box.y, w, head + count * step, 1.4); }, function () {
                    kit.rect(ctx, x, box.y, w, head, c.main);
                    const titleSize = Math.min(head * 0.64, w * 0.15);
                    if (both) {
                        const name = monthName(state, lang, month), other = monthName(state, 'ar', month), wanted = measure(name, 1, 700, DISPLAY) + measure(other, 1, 700, DISPLAY), smaller = Math.min(titleSize, (w - 4.4) / wanted);
                        write(name, x + 1.4, box.y + head * 0.68, { size: smaller, weight: 700, family: DISPLAY, color: onMain });
                        write(other, x + w - 1.4, box.y + head * 0.68, { size: smaller, weight: 700, family: DISPLAY, color: onMain, align: 'right', dir: 'rtl' });
                    } else write(monthTitle(state, lang, month), x + w / 2, box.y + head * 0.68, { size: Math.min(titleSize, (w - 2) / measure(monthTitle(state, lang, month), 1, 700, DISPLAY)), weight: 700, family: DISPLAY, color: onMain, align: 'center', dir: rtl ? 'rtl' : 'ltr' });
                    for (let day = 1; day <= count; day++) {
                        const y = box.y + head + (day - 1) * step, column = weekday(state, month, day), key = iso(state, month, day), holiday = days[key], mine = own[key], exam = examName(state, lang, key);
                        const full = holiday && !holiday.second, fillColor = full ? holiday.color : mine !== undefined ? OWN : exam ? EXAM : null;
                        let ink = column > 4 ? kit.mix(c.ink, c.panel, 0.3) : c.ink;
                        if (column > 4) kit.rect(ctx, x, y, w, step, kit.alpha(c.main, 0.09));
                        if (fillColor) { kit.rect(ctx, x, y, w, step, fillColor); ink = fillColor === OWN ? '#22201c' : '#ffffff'; }
                        if (holiday && holiday.second && mine === undefined) ink = holiday.color;
                        if (isSchool(state, key)) kit.rect(ctx, rtl ? x : x + w - 1.3, y, 1.3, step, kit.alpha(SCHOOL, 0.6));
                        const base = y + step / 2 + size * 0.34;
                        write(String(day), start + side * 4.4, base, { size: size, weight: 800, color: ink, align: rtl ? 'left' : 'right' });
                        write(text.letters[column], start + side * 6.7, base, { size: size * 0.86, weight: 600, color: ink, align: 'center', dir: rtl ? 'rtl' : 'ltr' });
                        const lunar = hijriOf(state, key), taken = lunar ? 4.6 : 0, edge = isSchool(state, key) ? 1.8 : 1, far = rtl ? x + edge : x + w - edge;
                        if (lunar) write(String(lunar.day), far, base, { size: size * 0.7, weight: 800, color: fillColor ? ink : kit.readable(c.second), align: rtl ? 'left' : 'right' });
                        const pause = isSchool(state, key) && !holiday && !mine && !exam ? breakName(state, lang, key) : '';
                        const label = [holiday ? holiday.name + (holiday.provisional ? '*' : '') : '', mine || '', exam].filter(Boolean).join(' · ') || pause;
                        if (pause) ink = kit.mix(SCHOOL, '#000000', 0.45);
                        const starts = lunar && lunar.day === 1 && !label ? fit(hijriName(state, lunar), w - 9.4 - taken, { size: size * 0.72, min: 1.3, weight: 800 }) : null;
                        if (starts) write(starts.lines[0], rtl ? far + 3.4 : far - 3.4, base, { size: starts.size, weight: 800, color: kit.readable(c.second), align: rtl ? 'left' : 'right', dir: direction(starts.lines[0]) });
                        if (label) {
                            // On one line, or on two smaller ones
                            let fitted = fit(label, w - from - 1.4 - taken, { size: size * 0.9, min: size * 0.7, weight: 700 });
                            if (fitted.lines[0] !== label.trim().replace(/\s+/g, ' ')) fitted = fit(label, w - from - 1.4 - taken, { size: step * 0.42, min: step * 0.26, lines: 2, weight: 700 });
                            const tall = fitted.size * 1.06, high = y + step / 2 - (fitted.lines.length - 1) * tall / 2 + fitted.size * 0.34;
                            fitted.lines.forEach(function (line, n) { write(line, start + side * from, high + n * tall, { size: fitted.size, weight: 700, color: ink, align: rtl ? 'right' : 'left', dir: direction(label, rtl ? 'rtl' : 'ltr') }); });
                        } else if (state.weeks && column === 0 && !starts) write(text.week + ' ' + weekNumber(state, month, day), rtl ? x + 2 + taken : x + w - 2 - taken, base, { size: size * 0.68, weight: 600, color: kit.mix(c.ink, c.panel, 0.45), align: rtl ? 'left' : 'right', dir: rtl ? 'rtl' : 'ltr' });
                        if (day > 1) kit.rect(ctx, x, y - 0.05, w, column === 0 ? 0.22 : 0.1, column === 0 ? kit.mix(c.line, c.main, 0.4) : c.line);
                    }
                });
                kit.roundRect(ctx, x, box.y, w, head + count * step, 1.4);
                ctx.lineWidth = 0.25;
                ctx.strokeStyle = c.line;
                ctx.stroke();
            }
        }

        /* ---------- Desk pad: small months, then space to write ---------- */
        function ruled(box, title, c, dir) {
            const head = 8.4, step = 8;
            kit.card(ctx, box.x, box.y, box.w, box.h, 2, c.panel);
            kit.clipped(ctx, function () { kit.roundRect(ctx, box.x, box.y, box.w, box.h, 2); }, function () {
                kit.rect(ctx, box.x, box.y, box.w, head, kit.mix(c.paper, c.main, 0.16));
                const fitted = fit(title, box.w - 8, { size: 5, min: 3, weight: 700, family: DISPLAY });
                write(fitted.lines[0] || '', box.x + box.w / 2, box.y + head * 0.68, { size: fitted.size, weight: 700, family: DISPLAY, color: kit.readable(c.main), align: 'center', dir: direction(title, dir) });
                for (let y = box.y + head + step; y < box.y + box.h - 2; y += step) kit.rect(ctx, box.x + 4, y, box.w - 8, 0.2, kit.mix(c.line, c.ink, 0.12));
            });
            kit.roundRect(ctx, box.x, box.y, box.w, box.h, 2);
            ctx.lineWidth = 0.3;
            ctx.strokeStyle = c.line;
            ctx.stroke();
        }
        // The titles proposed for the columns depend on the job
        function deskTitles(id) {
            const design = designs.find(function (item) { return item.id === id; });
            return id === 'lawyer' ? 'desk_law' : design && design.group === 'school' ? 'desk_school' : 'desk';
        }
        function deskYear(box, state, c, days, own) {
            const lang = state.lang === 'fr+ar' ? 'fr' : state.lang, text = data.text[lang], rtl = lang === 'ar', dir = rtl ? 'rtl' : 'ltr';
            const lunar = Boolean(hijriOf(state, wholeYear(state)[0])), gap = 2.2, w = (box.w - gap * 11) / 12, h = lunar ? Math.min(48, w * 1.42) : Math.min(38, w * 1.12);
            for (let month = 0; month < 12; month++) smallMonth({ x: box.x + (rtl ? 11 - month : month) * (w + gap), y: box.y, w: w, h: h }, state, c, month, days, own);
            const top = box.y + h + 3, height = box.h - h - 3, list = state.list ? entries(state) : null, listWidth = list ? (state.lang === 'fr+ar' ? 112 : 84) : 0;
            const names = [0, 1, 2].map(function (i) { return state.columns[i] || text[deskTitles(state.design)][i]; });
            const room = box.w - (list ? listWidth + 4 : 0), wide = (room - 8) / 3;
            names.forEach(function (name, i) {
                const x = rtl ? box.x + box.w - (i + 1) * wide - i * 4 : box.x + i * (wide + 4);
                ruled({ x: x, y: top, w: wide, h: height }, name, c, dir);
            });
            if (!list) return;
            const plan = planList(state, listWidth - 8, height - 4, 1), below = height - plan.h - 12;
            const side = { x: rtl ? box.x : box.x + box.w - listWidth, y: top, w: listWidth, h: below > 30 ? plan.h + 8 : height };
            // Under the list, room for the numbers used every day
            if (below > 30) ruled({ x: side.x, y: top + side.h + 4, w: listWidth, h: height - side.h - 4 }, text.numbers, c, dir);
            kit.card(ctx, side.x, side.y, side.w, side.h, 2, c.panel);
            kit.roundRect(ctx, side.x, side.y, side.w, side.h, 2);
            ctx.lineWidth = 0.3;
            ctx.strokeStyle = c.line;
            ctx.stroke();
            drawList(plan, { x: side.x + 4, y: side.y + 2.4, w: side.w - 8 }, state, c);
        }

        // With the photo of the visitor in place of the picture, if there is one (js/calendar-photo.js)
        function designOf(state) {
            const design = designs.find(function (item) { return item.id === state.design; }) || designs[0];
            return state.photo ? window.CalendarPhoto.dress(design, state.photo) : design;
        }

        /* ---------- The whole page ---------- */
        function draw(context, scale, state, index, found) {
            ctx = context;
            k = scale;
            links = found || null;
            const design = designOf(state), W = sizeOf(state)[0], H = sizeOf(state)[1], c = design.colors(state.color || design.color);
            const lang = state.lang === 'fr+ar' ? 'fr' : state.lang;
            // White card behind the logo: only on a picture, the other designs already have a light paper
            state.framed = state.plate && design.picture;
            state.wide = W > H;
            ctx.save();
            ctx.setTransform(k, 0, 0, k, 0, 0);
            ctx.textBaseline = 'alphabetic';
            const layout = design.layout(W, H, state.wide), foot = planFoot(state, layout.foot, state.wide);
            design.draw(ctx, W, H, c, state.wide, foot.h);
            const bottom = layout.foot.y + layout.foot.h, days = daysOf(state, lang), own = ownDates(state);
            layout.foot.y = bottom - foot.h;
            header(layout.head, state, design.photo ? design.words(c, layout) : c, design, index);
            drawFoot(foot, layout.foot, state, c, W, H);

            // From the bottom to the top: legend, note, list; the months take the rest
            const body = layout.body;
            let end = layout.foot.y - (foot.h ? 1.8 : 0) - (layout.lower || 0);
            const credit = state.credit ? data.text[lang].credit : '';
            if (credit) {
                write(credit, body.x + body.w / 2, end - 0.6, { size: 2.1, weight: 600, color: kit.mix(c.ink, c.paper, 0.3), align: 'center', dir: lang === 'ar' ? 'rtl' : 'ltr' });
                if (links) links.push({ x: body.x + body.w / 2 - 25, y: end - 3, w: 50, h: 3.2, url: data.home });
                end -= 3.1;
            }
            const legend = planLegend(state, body.w, index);
            end -= legend.h;
            drawLegend(legend, { x: body.x, y: end, w: body.w }, state, c);
            const note = planNote(state, body.w);
            if (note) {
                end -= note.h + 0.8;
                drawNote(note, { x: body.x, y: end, w: body.w }, c);
                end -= 0.8;
            }
            const area = { x: body.x, y: body.y, w: body.w, h: end - body.y - 1.2 };
            if (state.format === 'pad') {
                // Monthly desk pad: the month, and a column for notes
                const notes = 78, right = lang === 'ar';
                largeMonth({ x: right ? area.x + notes + 4 : area.x, y: area.y, w: area.w - notes - 4, h: area.h }, state, c, index, days, own);
                ruled({ x: right ? area.x : area.x + area.w - notes, y: area.y, w: notes, h: area.h }, state.columns[2] || data.text[lang].desk[2], c, right ? 'rtl' : 'ltr');
            } else if (countOf(state) === 12) largeMonth(area, state, c, index, days, own);
            else if (state.format === 'half') halfYear(area, state, c, index, days, own);
            else if (state.format === 'desk') deskYear(area, state, c, days, own);
            else {
                if (state.list) {
                    const list = planList(state, body.w, (end - body.y) * 0.24);
                    end -= list.h + 0.6;
                    drawList(list, { x: body.x, y: end, w: body.w }, state, c);
                }
                const space = { w: body.w, h: end - body.y - 1.4 }, gap = state.wide ? 2.6 : 2.8;
                let best;
                [[3, 4], [4, 3], [6, 2]].forEach(function (grid) {
                    const w = (space.w - gap * (grid[0] - 1)) / grid[0], h = (space.h - gap * (grid[1] - 1)) / grid[1];
                    const score = Math.min((w - 2.4) / (state.weeks ? 7.8 : 7) * 0.76, (h * 0.75 - 1.2) / 6);
                    if (!best || score > best.score) best = { score: score, columns: grid[0], w: w, h: h };
                });
                for (let month = 0; month < 12; month++) {
                    const column = month % best.columns, row = Math.floor(month / best.columns), side = lang === 'ar' ? best.columns - 1 - column : column;
                    smallMonth({ x: body.x + side * (best.w + gap), y: body.y + row * (best.h + gap), w: best.w, h: best.h }, state, c, month, days, own);
                }
            }
            ctx.restore();
        }

        return {
            draw: draw,
            forget: function () { widths = {}; },
            hasHijri: hasHijri,
            span: wholeYear,
            year: yearOf,
            month: monthTitle,
            deskTitles: deskTitles,
            // Place of the photo on the page, and what can still move in each direction
            photo: function (state) {
                const size = sizeOf(state), frame = designOf(state).layout(size[0], size[1], size[0] > size[1]).photo;
                return { frame: frame, fit: window.CalendarPhoto.fit(frame, state.photo) };
            },
            size: sizeOf,
            count: countOf,
            papers: function (format) { return FORMATS[format].papers; },
            // Real size in millimetres
            paper: function (state) {
                const paper = PAPERS[state.size], size = sizeOf(state);
                return size[0] > size[1] ? [paper[1], paper[0]] : paper;
            }
        };
    }

    window.CalendarPage = Page;
}());
