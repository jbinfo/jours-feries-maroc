/* Quiet music of the zellige game, played by the browser: no sound file, no recording. Written for this site, in the way of the Andalusi music of Morocco (al-Ala).
   Notes of the mode Raml al-Maya (D E F G A B C, with rest on D and A), slow rhythm of six beats like the Basit.
   As in the orchestras, everybody plays the same song, each one a little differently: oud, two violins on the knee (kamanja), and a low rabab. A hand on the tar keeps the time.
   Made to think with: soft, low and slow. ZelligeGameMusic(context) gives { set, fill }. set({ on, level }) */
(function () {
    'use strict';

    // Notes are half tones from the D under the middle of the piano. A phrase has two times six beats: [beat, note, number of beats]
    const BEAT = 0.9, PHRASE = 12;
    const PHRASES = {
        // The call, up to the A
        call: [[0, 0, 1.5], [1.5, 2, 0.5], [2, 3, 1], [3, 5, 1], [4, 7, 2], [6, 9, 1], [7, 7, 0.5], [7.5, 5, 0.5], [8, 7, 4]],
        // The answer comes back to the D
        answer: [[0, 7, 1.5], [1.5, 5, 0.5], [2, 3, 1], [3, 5, 1], [4, 3, 0.5], [4.5, 2, 0.5], [5, 0, 1], [6, 2, 1], [7, 3, 0.5], [7.5, 2, 0.5], [8, 0, 4]],
        rise: [[0, 7, 1], [1, 9, 1], [2, 10, 1], [3, 12, 2], [5, 10, 0.5], [5.5, 9, 0.5], [6, 10, 1], [7, 9, 0.5], [7.5, 7, 0.5], [8, 9, 1], [9, 7, 3]],
        high: [[0, 12, 2], [2, 14, 0.5], [2.5, 12, 0.5], [3, 10, 1], [4, 9, 1], [5, 10, 1], [6, 9, 1], [7, 7, 1], [8, 5, 0.5], [8.5, 7, 0.5], [9, 7, 3]],
        garden: [[0, 5, 1], [1, 7, 1], [2, 5, 0.5], [2.5, 3, 0.5], [3, 2, 1], [4, 3, 1], [5, 5, 1], [6, 3, 1], [7, 2, 0.5], [7.5, 0, 0.5], [8, 2, 1], [9, 0, 3]],
        low: [[0, 0, 1], [1, -2, 1], [2, -3, 0.5], [2.5, -2, 0.5], [3, 0, 2], [5, 2, 1], [6, 3, 1], [7, 2, 1], [8, -2, 1], [9, 0, 3]],
        // The oud alone, between two songs
        rest: [[0, 0, 3], [3, 7, 3], [6, 5, 1], [7, 3, 1], [8, 2, 1], [9, 0, 3]]
    };
    // Phrase, then who plays: o oud, k violins, r rabab, t tar
    const SONG = [
        ['rest', 'o'], ['call', 'ot'], ['call', 'okt'], ['answer', 'okrt'], ['rise', 'okt'], ['high', 'okrt'], ['answer', 'okrt'],
        ['rest', 'ort'], ['garden', 'ot'], ['garden', 'okt'], ['low', 'okrt'], ['call', 'ort'], ['answer', 'okrt'],
        ['rest', 'o'], ['high', 'okt'], ['rise', 'okt'], ['garden', 'okrt'], ['low', 'ort']
    ];

    window.ZelligeGameMusic = function (ctx) {
        const live = typeof ctx.startRendering !== 'function', rate = 24000;
        const strings = ctx.createGain(), wood = ctx.createBiquadFilter(), soft = ctx.createBiquadFilter(), bows = ctx.createGain(), body = ctx.createBiquadFilter(), dull = ctx.createBiquadFilter(), far = ctx.createGain(), room = ctx.createConvolver(), volume = ctx.createGain();
        const shape = function (filter, type, frequency, q, gain) { filter.type = type; filter.frequency.value = frequency; filter.Q.value = q; filter.gain.value = gain || 0; };
        shape(wood, 'peaking', 240, 0.9, 4); shape(soft, 'lowpass', 2100, 0.3); shape(body, 'peaking', 520, 1, 4); shape(dull, 'lowpass', 1700, 0.2);
        far.gain.value = 0.36;
        volume.gain.value = 0.0001;
        strings.connect(wood); wood.connect(soft); bows.connect(body); body.connect(dull);
        [soft, dull].forEach(function (out) { out.connect(volume); out.connect(far); });
        far.connect(room); room.connect(volume);
        volume.connect(ctx.destination);
        const noise = ctx.createBuffer(1, rate * 2, rate), grains = noise.getChannelData(0);
        for (let i = 0; i < grains.length; i++) grains[i] = Math.random() * 2 - 1;
        // The echo of a patio, different in each ear
        room.buffer = (function () {
            const length = Math.round(ctx.sampleRate * 2.2), result = ctx.createBuffer(2, length, ctx.sampleRate);
            for (let ear = 0; ear < 2; ear++) { const values = result.getChannelData(ear); let last = 0; for (let i = 0; i < length; i++) { const place = i / length; last += (0.42 - 0.34 * place) * (Math.random() * 2 - 1 - last); values[i] = last * Math.exp(-5.4 * place) * Math.min(1, i / 900) * (1 - place); } }
            return result;
        }());
        const pitch = function (note) { return 146.83 * Math.pow(2, note / 12); }, about = function (value, part) { return value * (1 + (Math.random() - 0.5) * part); };

        // The oud has its strings by two: a push goes round each one and loses its high notes
        const known = {};
        function oudOf(note) {
            if (known[note]) return known[note];
            const frequency = pitch(note), length = Math.round(rate * 2.8), buffer = ctx.createBuffer(1, length, rate), out = buffer.getChannelData(0); let top = 0;
            const size = Math.floor(rate / frequency);
            [0, 1].forEach(function (second) {
                // The second string is almost the same: a slow beating between the two
                const v = new Float32Array(length), push = new Float32Array(size), pick = Math.max(1, Math.round(size * 0.22)), late = second ? 110 : 0, low = second ? 0.47 : 0.45; let last = 0, middle = 0;
                for (let turn = 0; turn < 2; turn++) for (let i = 0; i < size; i++) { last += 0.32 * (Math.random() * 2 - 1 - last); push[i] = last; }
                for (let i = 0; i < size; i++) { v[i] = push[i] - push[(i - pick + size) % size]; middle += v[i] / size; }
                for (let i = 0; i < size; i++) v[i] -= middle;
                const keep = Math.pow(10, -3 * size / (rate * 2.3));
                for (let i = size; i < length; i++) v[i] = keep * ((1 - low) * v[i - size] + low * (i > size ? v[i - size - 1] : v[size - 1]));
                for (let i = late; i < length; i++) out[i] += v[i - late] * (second ? 0.7 : 1);
            });
            for (let i = 0; i < length; i++) top = Math.max(top, Math.abs(out[i]));
            for (let i = 0; i < length; i++) out[i] *= Math.min(1, i / 60, (length - i) / 9000) / top;
            known[note] = { buffer: buffer, speed: frequency * (size + 0.46) / rate };
            return known[note];
        }
        function pluck(at, note, power) { const chosen = oudOf(note), source = ctx.createBufferSource(), gain = ctx.createGain(); source.buffer = chosen.buffer; source.playbackRate.value = chosen.speed; gain.gain.value = power; source.connect(gain); gain.connect(strings); source.start(at); }

        // Bows: a sound with many partials, the violins on the knee clear, the rabab dark and a little hoarse
        const wave = function (fall, dip) { const n = 13, real = new Float32Array(n), imaginary = new Float32Array(n); for (let i = 1; i < n; i++) imaginary[i] = Math.pow(i, -fall) * (i % 2 ? 1 : dip); return ctx.createPeriodicWave(real, imaginary); };
        const VIOLIN = wave(1.5, 0.85), RABAB = wave(1.25, 0.6);
        function bow(from, notes, up, power, voice, apart) {
            const last = notes[notes.length - 1], end = from + (last[0] + last[2]) * BEAT, string = ctx.createOscillator(), hair = ctx.createBufferSource(), rub = ctx.createBiquadFilter(), scrape = ctx.createGain(), hand = ctx.createGain(), shake = ctx.createOscillator(), depth = ctx.createGain();
            string.setPeriodicWave(voice);
            string.detune.value = apart;
            shake.frequency.value = about(5.1, 0.12);
            depth.gain.value = 0;
            shake.connect(depth); depth.connect(string.detune);
            hair.buffer = noise; hair.loop = true;
            shape(rub, 'bandpass', 1300, 0.8);
            scrape.gain.value = voice === RABAB ? 0.05 : 0.022;
            hair.connect(rub); rub.connect(scrape); scrape.connect(hand); string.connect(hand); hand.connect(bows);
            hand.gain.setValueAtTime(0.0001, from);
            notes.forEach(function (one, i) {
                const at = from + one[0] * BEAT + (i ? Math.random() * 0.03 : 0), long = one[2] * BEAT, tone = pitch(one[1] + up);
                // The finger slides a little to the next note
                if (i) string.frequency.setTargetAtTime(tone, at, 0.028); else string.frequency.setValueAtTime(tone, from);
                hand.gain.setTargetAtTime(power * (one[2] > 1 ? 1 : 0.8), at, one[2] > 1 ? 0.16 : 0.07);
                hand.gain.setTargetAtTime(power * 0.5, at + long * 0.72, 0.12);
                depth.gain.setTargetAtTime(0, at, 0.03);
                // A long note starts to tremble after a moment
                if (one[2] >= 2) depth.gain.setTargetAtTime(11, at + 0.5, 0.3);
            });
            hand.gain.setTargetAtTime(0.0001, end - 0.35, 0.2);
            [string, hair, shake].forEach(function (one) { one.start(from); one.stop(end + 1.1); });
        }
        // The tar: the middle of the skin, or its edge with the fingers
        function skin(at, power) { const one = ctx.createOscillator(), gain = ctx.createGain(); one.frequency.setValueAtTime(116, at); one.frequency.exponentialRampToValueAtTime(76, at + 0.12); gain.gain.setValueAtTime(0.0001, at); gain.gain.exponentialRampToValueAtTime(power, at + 0.016); gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.46); one.connect(gain); gain.connect(strings); one.start(at); one.stop(at + 0.5); }
        function edge(at, power) { const one = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain(); one.buffer = noise; shape(filter, 'bandpass', 900, 1.6); gain.gain.setValueAtTime(0.0001, at); gain.gain.exponentialRampToValueAtTime(power, at + 0.008); gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.11); one.connect(filter); filter.connect(gain); gain.connect(strings); one.start(at, Math.random()); one.stop(at + 0.14); }

        /* ---------- Phrase after phrase ---------- */
        const state = { on: false, level: 1 }, late = function () { return Math.random() * 0.02; };
        let next = 0, place = 0, timer = null;
        function play(from) {
            const now = SONG[place % SONG.length], notes = PHRASES[now[0]], who = now[1], has = function (name) { return who.indexOf(name) >= 0; };
            notes.forEach(function (one) {
                const at = from + one[0] * BEAT + late();
                pluck(at, one[1], about(one[0] % 3 ? 0.3 : 0.38, 0.14));
                // The plectrum comes back on the long notes, the second time an octave lower
                if (one[2] >= 2) pluck(at + BEAT, one[1] - 12, about(0.2, 0.2));
                if (one[2] >= 3) { pluck(at + BEAT * 2, one[1], about(0.17, 0.2)); pluck(at + BEAT * 2.5, one[1], about(0.13, 0.2)); }
            });
            if (has('k')) { const long = notes.filter(function (one, i) { return one[2] > 0.5 || i % 2; }); bow(from + 0.03, long, 12, 0.052, VIOLIN, -4); bow(from + 0.055, notes, 12, 0.036, VIOLIN, 5); }
            // The rabab keeps only the main notes
            if (has('r')) { const main = []; notes.forEach(function (one) { if (one[0] % 1 || one[0] % 3 > 1.9) return; const before = main[main.length - 1]; if (before) before[2] = one[0] - before[0]; main.push([one[0], one[1], one[2]]); }); main[main.length - 1][2] = PHRASE - main[main.length - 1][0] - 0.3; bow(from + 0.02, main, 0, 0.05, RABAB, 2); }
            // Six beats: middle, edge, edge, middle, silence, edge
            if (has('t')) for (let bar = 0; bar < PHRASE; bar += 6) { skin(from + bar * BEAT + late(), 0.2); edge(from + (bar + 2) * BEAT + late(), 0.045); edge(from + (bar + 2.5) * BEAT + late(), 0.03); skin(from + (bar + 3) * BEAT + late(), 0.12); edge(from + (bar + 5) * BEAT + late(), 0.04); }
            place++;
            return from + PHRASE * BEAT;
        }
        // Writes the music up to a moment. A page that was asleep starts again from now
        function fill(until) { if (next < ctx.currentTime) next = ctx.currentTime + 0.15; while (next < until) next = play(next); }
        function set(values) {
            Object.keys(values).forEach(function (name) { state[name] = values[name]; });
            const target = state.on ? 0.11 * state.level : 0;
            volume.gain.cancelScheduledValues(ctx.currentTime);
            // It comes slowly and leaves at once
            volume.gain.setTargetAtTime(target, ctx.currentTime, target ? 1.4 : 0.15);
            if (!live) return;
            if (state.on && !timer) { fill(ctx.currentTime + 0.8); timer = setInterval(function () { if (ctx.state === 'running') fill(ctx.currentTime + 0.8); }, 250); }
            if (!state.on && timer) { clearInterval(timer); timer = null; }
        }
        return { set: set, fill: fill, state: state };
    };
}());
