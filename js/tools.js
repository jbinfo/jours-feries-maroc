/*! Feries.ma tools: is today a holiday, working days, leave planner, Hijri date, ftour times, widget */
(function () {
    'use strict';

    const node = document.getElementById('tools-data');
    if (!node) {
        return;
    }
    const data = JSON.parse(node.textContent);
    const text = data.text;
    const byDay = {};
    data.holidays.forEach(function (day) { byDay[day.d] = day; });

    // Dates are ISO texts ("2027-01-01"). Morocco is on GMT all year since September 20, 2026:
    // the date in Morocco is the UTC date.
    const add = function (iso, count) {
        const date = new Date(iso + 'T00:00:00Z');
        date.setUTCDate(date.getUTCDate() + count);
        return date.toISOString().slice(0, 10);
    };
    const between = function (first, last) { return Math.round((Date.parse(last) - Date.parse(first)) / 864e5); };
    const weekday = function (iso) { return new Date(iso + 'T00:00:00Z').getUTCDay(); };
    const today = new Date().toISOString().slice(0, 10);

    // Same rules as day_and_month and period in _plugins/holiday_facts.rb
    const dayAndMonth = function (iso, month) {
        const number = +iso.slice(8);
        const name = data.months[+iso.slice(5, 7) - 1];
        const day = data.days[weekday(iso)];
        if (data.lang === 'en') {
            return day + ', ' + name + ' ' + number;
        }
        return day + ' ' + (data.lang === 'fr' && number === 1 ? '1er' : number) + (month === false ? '' : ' ' + name);
    };
    const period = function (first, last, year) {
        const ending = year === false ? '' : (data.lang === 'en' ? ', ' : ' ') + last.slice(0, 4);
        if (first === last) {
            return dayAndMonth(first) + ending;
        }
        const from = dayAndMonth(first, data.lang === 'en' || first.slice(0, 7) !== last.slice(0, 7));
        const to = dayAndMonth(last);
        return { fr: 'du ' + from + ' au ' + to, en: from + ' to ' + to, ar: 'من ' + from + ' إلى ' + to }[data.lang] + ending;
    };

    // Same sentences as _plugins/tools.rb
    const escape = function (value) {
        return String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    };
    const fill = function (sentence, values) {
        return Object.keys(values).reduce(function (result, key) { return result.split('{' + key + '}').join(values[key]); }, sentence);
    };
    const distance = function (count) {
        const rest = count % 100;
        const form = count === 1 ? 'one' : count === 2 ? 'two' : rest >= 3 && rest <= 10 ? 'few' : 'many';
        return fill(text.in[form], { n: count });
    };
    const link = function (day) {
        return '<a href="' + day.u + '"><strong>' + escape(day.n) + '</strong></a>'
            + (day.s ? ' (' + text.public_only + ')' : '');
    };
    const answer = function (date, key) {
        const day = byDay[date];
        return fill(text[key + (day ? '_yes' : '_no')], { date: period(date, date), holiday: day ? link(day) : '' });
    };
    const coming = function (date) { return data.holidays.filter(function (day) { return day.d > date; }); };
    const next = function (date) {
        const day = coming(date)[0];
        if (!day) {
            return '';
        }
        return fill(text.next, {
            holiday: link(day), date: period(day.d, day.d),
            in: distance(between(date, day.d)) + (day.p ? text.comma + text.provisional : '')
        });
    };
    const hijri = function (date) {
        const month = data.hijri.filter(function (item) { return item.d <= date; }).pop();
        const count = month ? between(month.d, date) + 1 : 0;
        if (!month || count > 30) {
            return '';
        }
        const sentence = fill(text.hijri, {
            date: period(date, date),
            hijri: '<strong>' + count + ' ' + text.hijri_months[month.m - 1] + ' ' + month.y + '</strong>'
        });
        return month.c ? sentence : sentence + ' ' + text.hijri_provisional;
    };
    const upcoming = function (date, count) {
        return coming(date).slice(0, count).map(function (day) {
            return '<tr><td>' + period(day.d, day.d) + (day.p ? '*' : '') + '</td><td>' + link(day) + '</td><td>' + distance(between(date, day.d)) + '</td></tr>';
        }).join('');
    };

    // Working days: week is 5 (Monday to Friday) or 6 (Monday to Saturday)
    const isRest = function (iso, week) { return weekday(iso) === 0 || (week === 5 && weekday(iso) === 6); };
    const holiday = function (iso, sector) { return byDay[iso] && !(sector === 'private' && byDay[iso].s) ? byDay[iso] : null; };
    const workingDays = function (first, last, sector, week) {
        const result = { total: 0, work: 0, rest: 0, holidays: [] };
        for (let day = first; day <= last; day = add(day, 1)) {
            result.total += 1;
            if (isRest(day, week)) {
                result.rest += 1;
            } else if (holiday(day, sector)) {
                result.holidays.push(byDay[day]);
            } else {
                result.work += 1;
            }
        }
        return result;
    };
    // Children at school: `breaks` is the list of days without class of their school. Weekends and public holidays are free too.
    const breaksOn = function (day, breaks) {
        return weekday(day) % 6 === 0 ? [] : breaks.filter(function (item) { return item.f <= day && item.l >= day; });
    };
    // The longest periods off, each with at most `leave` days of leave and at least one holiday on a working day.
    // With `breaks`: only days without class, and a school break (not the summer) is as good as a holiday.
    const bestLeave = function (first, last, sector, week, leave, count, breaks) {
        const off = function (day) { return isRest(day, week) || holiday(day, sector); };
        const free = function (day) { return !breaks || weekday(day) % 6 === 0 || byDay[day] || breaksOn(day, breaks).length > 0; };
        const found = [];
        for (let start = first; start <= last; start = add(start, 1)) {
            if (start > first && off(add(start, -1)) && free(add(start, -1))) {
                continue; // a longer period starts earlier
            }
            const taken = [];
            let end = null;
            let bonus = 0;
            for (let day = start; day <= last; day = add(day, 1)) {
                if (!free(day)) {
                    break;
                }
                if (!off(day)) {
                    if (taken.length === leave) {
                        break;
                    }
                    taken.push(day);
                    bonus += breaks && breaksOn(day, breaks).some(function (item) { return !item.s; }) ? 1 : 0;
                } else if (!isRest(day, week)) {
                    bonus += 1;
                }
                end = day;
            }
            if (end && bonus) {
                found.push({ first: start, last: end, days: between(start, end) + 1, leave: taken });
            }
        }
        found.sort(function (a, b) { return b.days - a.days || a.leave.length - b.leave.length || (a.first < b.first ? -1 : 1); });
        const best = [];
        found.forEach(function (item) {
            const alone = best.every(function (other) { return item.last < other.first || item.first > other.last; });
            if (best.length < count && alone) {
                best.push(item);
            }
        });
        return best.sort(function (a, b) { return a.first < b.first ? -1 : 1; });
    };

    // Used by the checks
    window.FeriesTools = { answer: answer, next: next, hijri: hijri, upcoming: upcoming, workingDays: workingDays, bestLeave: bestLeave, period: period };

    const each = function (name, action) { document.querySelectorAll('[data-tool="' + name + '"]').forEach(action); };
    each('today', function (box) { box.innerHTML = answer(today, 'today'); });
    each('tomorrow', function (box) { box.innerHTML = answer(add(today, 1), 'tomorrow'); });
    each('next', function (box) { box.innerHTML = next(today); });
    each('hijri', function (box) { box.innerHTML = hijri(today); });
    each('upcoming', function (box) { box.innerHTML = upcoming(today, +box.dataset.count || 5); });

    each('working-days', function (form) {
        const result = form.querySelector('[data-result]');
        const from = form.elements.first;
        const to = form.elements.last;
        // From today to the end of the last known year; the end is never before the start
        from.min = today;
        if (from.value < today) {
            from.value = today;
        }
        const show = function (event) {
            const min = from.min;
            const max = from.max;
            if (from.value >= min && from.value <= max) {
                to.min = from.value;
                if (event && event.target === from && to.value < from.value) {
                    to.value = from.value;
                }
            }
            const first = from.value;
            const last = to.value;
            if (!first || !last || first > last || first < min || last > max) {
                result.innerHTML = '<p class="mb-0">' + fill(text.invalid, { min: period(min, min), max: period(max, max) }) + '</p>';
                return;
            }
            const found = workingDays(first, last, form.elements.sector.value, +form.elements.week.value);
            result.innerHTML = '<p class="h4 mb-1">' + (found.work === 1 ? text.workdays_one : fill(text.workdays, { n: found.work })) + '</p>'
                + '<p class="mb-1">' + period(first, last) + '</p>'
                + '<p class="mb-1">' + fill(text.details, { total: found.total, rest: found.rest, holidays: found.holidays.length }) + '</p>'
                + (found.holidays.length ? '<p class="mb-1">' + text.counted + '</p><ul class="mb-0">' + found.holidays.map(function (day) {
                    return '<li>' + period(day.d, day.d) + (day.p ? '*' : '') + (data.lang === 'fr' ? ' : ' : ': ') + link(day) + '</li>';
                }).join('') + '</ul>' : '');
        };
        form.addEventListener('input', show);
        form.addEventListener('submit', function (event) { event.preventDefault(); show(); });
        show();
    });

    each('leave', function (form) {
        const result = form.querySelector('[data-result]');
        const schoolNode = document.getElementById('school-data');
        const calendars = schoolNode ? JSON.parse(schoolNode.textContent) : null;
        // Why the children are free during this period: school breaks and public holidays
        const reasons = function (item, breaks) {
            const names = [];
            for (let day = item.first; day <= item.last; day = add(day, 1)) {
                const found = breaksOn(day, breaks).map(function (entry) { return entry.n; });
                (found.length || weekday(day) % 6 === 0 || !byDay[day] ? found : [byDay[day].n]).forEach(function (name) {
                    if (names.indexOf(name) < 0) {
                        names.push(name);
                    }
                });
            }
            return names.map(escape).join(text.comma);
        };
        const show = function () {
            const school = calendars && form.elements.children.value ? calendars.schools[form.elements.children.value] : null;
            const last = school && calendars.until < form.dataset.last ? calendars.until : form.dataset.last;
            const start = today > form.dataset.first ? today : form.dataset.first;
            const leave = Math.min(Math.max(Math.floor(+form.elements.leave.value) || 1, 1), 15);
            const found = bestLeave(start, last, form.elements.sector.value, +form.elements.week.value, leave, 5, school && school.b);
            result.innerHTML = found.length ? '<ul class="list-group p-0">' + found.map(function (item) {
                const provisional = data.holidays.some(function (day) { return day.p && day.d >= item.first && day.d <= item.last; })
                    || (school && school.b.some(function (entry) { return entry.m && entry.l >= item.first && entry.f <= item.last; }));
                const dates = item.leave.length > 5
                    ? period(item.leave[0], item.leave[item.leave.length - 1], false) + ' (' + item.leave.length + ')'
                    : item.leave.map(function (day) { return dayAndMonth(day); }).join(text.comma);
                return '<li class="list-group-item"><strong>' + period(item.first, item.last) + (provisional ? '*' : '') + '</strong><br>'
                    + fill(text.plan_row, { days: item.days }) + '. ' + (item.leave.length ? fill(text.plan_leave, { dates: dates }) + '.' : '')
                    + (school ? '<br>' + fill(calendars.text.free, { names: reasons(item, school.b) }) + '.' : '') + '</li>';
            }).join('') + '</ul>' : '<p class="mb-0">' + (school ? calendars.text.none : text.plan_none) + '</p>';
            if (school && found.length) {
                result.innerHTML += '<p class="small mt-2 mb-0">' + [calendars.text.saturday].concat(school.u ? calendars.text.unlisted : [],
                    last < form.dataset.last ? fill(calendars.text.until, { date: period(last, last) }) : []).join(' ') + '</p>';
            }
        };
        form.addEventListener('input', show);
        form.addEventListener('submit', function (event) { event.preventDefault(); show(); });
        show();
    });

    // Ftour times: every day of Ramadan for the chosen city
    each('ftour', function (box) {
        const times = JSON.parse(document.getElementById('ftour-data').textContent);
        const select = box.querySelector('select');
        const body = box.querySelector('tbody');
        const show = function () {
            body.innerHTML = times.days.map(function (day, index) {
                return '<tr' + (day === today ? ' class="table-warning"' : '') + '><td>' + (index + 1) + '</td><td>' + period(day, day, false) + '</td><td><strong>' + times.cities[select.value][index] + '</strong></td></tr>';
            }).join('');
        };
        select.addEventListener('change', show);
        show();
        box.classList.remove('d-none');
    });

    each('copy', function (button) {
        const label = button.textContent;
        button.addEventListener('click', function () {
            const code = document.getElementById(button.dataset.target).textContent.trim();
            navigator.clipboard.writeText(code).then(function () {
                button.textContent = text.copied;
                setTimeout(function () { button.textContent = label; }, 2000);
            });
        });
    });

    // Widget page: the preview and the code follow the chosen language
    each('widget-language', function (box) {
        const code = document.getElementById(box.dataset.target);
        let current = box.querySelector('input:checked').dataset;
        box.addEventListener('change', function (event) {
            const chosen = event.target.dataset;
            const old = document.getElementById(box.dataset.preview);
            const frame = old.cloneNode(); // a new frame: the "back" button still leaves the page
            frame.src = chosen.src;
            frame.title = chosen.title;
            frame.height = chosen.height;
            old.replaceWith(frame);
            code.textContent = code.textContent.replace(current.src + '"', chosen.src + '"')
                .replace('title="' + current.title + '"', 'title="' + chosen.title + '"')
                .replace('height="' + current.height + '"', 'height="' + chosen.height + '"')
                .replace('href="' + current.home + '"', 'href="' + chosen.home + '"');
            current = chosen;
        });
    });
})();
