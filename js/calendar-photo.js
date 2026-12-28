/* The visitor's own photo (shop, café, restaurant, school…) in place of the picture of a design, at the top of the calendar.
   Three shapes, according to the design: a band on the whole width, a card inside a frame, or the opening of the great gate.
   Every length is in millimetres, as in js/calendar-designs.js. The photo never leaves the browser. */
(function () {
    'use strict';

    const kit = window.CalendarDesigns.tools, edges = window.CalendarDesigns.edges, WHITE = '#ffffff';

    /* ---------- Where the photo goes ---------- */
    // The layout of the design, with a higher header; photo: the place of the picture, head: the place of the name and the year
    function arrange(design, W, H, wide) {
        const layout = design.layout(W, H, wide), large = W > 400, frame = { x: 0, y: 0, w: W };
        let more = 0, pad = 0;
        if (layout.gate) {
            more = wide ? (large ? 28 : 14) : 22;
            layout.gate.head += more;
            layout.gate.arch = wide ? (large ? 226 : 156) : 0;
            const arch = design.arch(W, layout.gate, wide);
            Object.assign(frame, { x: arch.x, y: arch.top, w: arch.w, h: layout.gate.top + layout.gate.head - 1.5 - arch.top, arch: arch });
            // Away from the curve of the arch
            pad = wide ? 14 : 7;
        } else if (layout.foot.full) {
            // The coloured title band of the shops gives its place, and the one of the objects at the bottom, to the photo
            const height = wide ? (large ? 64 : 60) : 82, body = layout.body, end = body.y + body.h;
            frame.edge = design.edge || '';
            frame.hem = frame.edge ? (wide ? 4.6 : 6.4) : 0;
            frame.h = height - frame.hem;
            layout.lower = 0;
            body.y = height + 2;
            body.h = end - body.y;
            pad = layout.head.x;
        } else {
            // Lower on the rugs, whose wide bands leave less room to the months
            more = Math.min(wide ? 46 : 60, (layout.head.h + layout.body.h + layout.foot.h) * (wide ? 0.26 : 0.24)) - layout.head.h;
            Object.assign(frame, { x: layout.head.x, y: layout.head.y, w: layout.head.w, h: layout.head.h + more - 2, card: true });
            pad = 5;
        }
        layout.body.y += more;
        layout.body.h -= more;
        // Very long header (desk pad): the photo in the middle, the name and the year on the colour, one on each side
        const middle = frame.h * 3.3, side = (frame.w - middle) / 2;
        layout.photo = frame;
        if (!frame.arch && side >= 85) {
            Object.assign(frame, { middle: middle, side: side });
            layout.head = { x: frame.x + pad, y: frame.y + 3, w: frame.w - pad * 2, h: frame.h - 6, side: side - pad };
        } else {
            const height = Math.min(wide ? 24 : 30, frame.h * 0.56);
            layout.head = { x: frame.x + pad, y: frame.y + frame.h - height - 2, w: frame.w - pad * 2, h: height };
        }
        return layout;
    }

    // The colour beside a photo in the middle: darker when the words are white, so that they stay easy to read
    function panel(c) {
        return kit.textOn(c.main) === WHITE ? kit.readable(c.main, 0.15) : c.main;
    }

    /* ---------- The photo, cut to the shape of its place ---------- */
    // The place filled without white margins; x and y: 0 to 100, from one edge of the photo to the other
    function cover(photo, x, y, w, h) {
        const scale = Math.max(w / photo.image.width, h / photo.image.height) * Math.max(1, photo.zoom / 100);
        const width = photo.image.width * scale, height = photo.image.height * scale;
        return { x: x - (width - w) * photo.x / 100, y: y - (height - h) * photo.y / 100, w: width, h: height, spareX: width - w, spareY: height - h };
    }
    function fit(frame, photo) {
        return frame.middle ? cover(photo, frame.x + frame.side, frame.y, frame.middle, frame.h) : cover(photo, frame.x, frame.y, frame.w, frame.h);
    }
    function paint(ctx, frame, head, photo, c, base) {
        const place = fit(frame, photo), side = panel(c), shape = function () {
            if (frame.arch) { ctx.beginPath(); ctx.rect(frame.x - 9, frame.y - 9, frame.w + 18, frame.h + 9); ctx.clip(); base.opening(ctx, frame.arch); }
            else if (frame.card) kit.roundRect(ctx, frame.x, frame.y, frame.w, frame.h, 2.4);
            else { ctx.beginPath(); ctx.rect(frame.x, frame.y, frame.w, frame.h); }
        };
        kit.clipped(ctx, shape, function () {
            const area = [frame.x - 9, frame.y - 9, frame.w + 18, frame.h + 18];
            ctx.fillStyle = frame.middle ? side : WHITE;
            ctx.fillRect.apply(ctx, area);
            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = 'high';
            if (frame.middle) {
                const left = frame.x + frame.side, right = left + frame.middle, fade = 26;
                kit.clipped(ctx, function () { ctx.beginPath(); ctx.rect(left, frame.y, frame.middle, frame.h); }, function () { ctx.drawImage(photo.image, place.x, place.y, place.w, place.h); });
                [[left - 0.2, left + fade], [right + 0.2, right - fade]].forEach(function (ends) {
                    ctx.fillStyle = kit.gradient(ctx, ends[0], 0, ends[1], 0, [[0, side], [0.35, kit.alpha(side, 0.62)], [0.7, kit.alpha(side, 0.2)], [1, kit.alpha(side, 0)]]);
                    ctx.fillRect(Math.min(ends[0], ends[1]), frame.y, fade + 0.2, frame.h);
                });
                return;
            }
            ctx.drawImage(photo.image, place.x, place.y, place.w, place.h);
            // A shade of the colour of the design behind the words: white can be read on any photo
            const dark = kit.mix(kit.readable(c.main, 0.08), '#0d0d0d', 0.62), top = head.y - 11, bottom = frame.y + frame.h, size = bottom - top, start = (head.y + 1 - top) / size;
            ctx.fillStyle = kit.gradient(ctx, 0, top, 0, bottom, [[0, kit.alpha(dark, 0)], [start * 0.5, kit.alpha(dark, 0.3)], [start, kit.alpha(dark, 0.62)], [start + (1 - start) * 0.45, kit.alpha(dark, 0.76)], [1, kit.alpha(dark, 0.86)]]);
            ctx.fillRect(area[0], top, area[2], size + 9);
        });
        if (frame.card) {
            kit.roundRect(ctx, frame.x, frame.y, frame.w, frame.h, 2.4);
            ctx.lineWidth = 0.7;
            ctx.strokeStyle = c.line;
            ctx.stroke();
        } else if (frame.edge) edges[frame.edge](kit.pen(ctx), frame.w, frame.h, frame.hem, c);
        else kit.rect(ctx, frame.x, frame.y + frame.h - (frame.arch ? 0.9 : 0), frame.w, 0.9, c.main);
    }

    /* ---------- The design, dressed with the photo ---------- */
    function dress(base, photo) {
        const design = Object.create(base);
        design.photo = true;
        design.picture = true;
        design.center = false;
        design.layout = function (W, H, wide) { return arrange(base, W, H, wide); };
        design.draw = function (ctx, W, H, c, wide, footHeight) {
            const layout = design.layout(W, H, wide);
            // A band hides the whole picture of the design: only its paper is needed
            if (layout.foot.full) kit.rect(ctx, 0, 0, W, H, c.paper);
            else base.draw.call(design, ctx, W, H, c, wide, footHeight);
            paint(ctx, layout.photo, layout.head, photo, c, base);
        };
        // Colours of the name and the year
        design.words = function (c, layout) {
            const ink = layout.photo.middle ? kit.textOn(panel(c)) : WHITE;
            return Object.assign({}, c, { headInk: ink, headSoft: layout.photo.middle ? kit.mix(ink, panel(c), 0.06) : '#f4ecdd' });
        };
        return design;
    }

    window.CalendarPhoto = { dress: dress, fit: fit };
}());
