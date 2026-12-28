/* Soft music of the Amazigh New Year game, played by the browser: no sound file, no recording.
   Written for this site after the music of the Souss: a scale of five notes, a rhythm in six, drums, a lute and voices that answer.
   AmazighGameMusic(context) gives { set, fill }. set({ on, band, mood, level }): band = musicians who joined, 0 to 7 */
(function () {
    'use strict';

    // Notes of the scale, in half tones from D
    const SCALE = [0, 3, 5, 7, 10], N = null;
    // Each line lasts 12 beats. The numbers are steps of the scale: 0 is D, 5 the D above, -1 the note below
    const CALLS = [
        [0, N, 2, N, 3, N, 4, N, 3, 2, N, N], [3, N, 4, N, 5, N, 4, N, 3, N, 2, N], [2, N, 3, 2, N, 0, N, -1, N, 0, N, N],
        [5, N, 4, N, 3, 4, N, 3, N, 2, N, N], [0, N, 0, 2, N, 3, N, 2, N, 0, N, N], [4, N, 5, N, 6, N, 5, N, 4, N, 3, N]
    ];
    const ENDS = [[2, N, 0, N, -1, N, 0, N, N, N, N, N], [3, N, 2, N, 0, 2, N, 0, N, N, N, N]];
    // D: deep stroke in the middle of the drum, t: light stroke on the edge
    const DRUM = ['D.t.t.DD.t.t', 'D.t.t.D.t.tt', 'D.tDt.D.t.t.'], SECOND = ['..t..t..tt.t', 't..t..tt.t..'], CLAPS = '...c.....c.c', IRON = 'x.xx.xx.xx.x';
    const BEAT = { calm: 0.178, near: 0.156, asleep: 0.215 };

    window.AmazighGameMusic = function (ctx) {
        const rate = ctx.sampleRate, live = typeof ctx.startRendering !== 'function';
        const band = ctx.createGain(), warm = ctx.createBiquadFilter(), room = ctx.createConvolver(), echo = ctx.createGain(), volume = ctx.createGain();
        warm.type = 'lowpass';
        warm.frequency.value = 5000;
        echo.gain.value = 0.3;
        volume.gain.value = 0.0001;
        band.connect(warm);
        warm.connect(volume);
        warm.connect(room);
        room.connect(echo);
        echo.connect(volume);
        volume.connect(ctx.destination);

        function buffer(seconds, draw) {
            const result = ctx.createBuffer(1, Math.round(seconds * rate), rate), values = result.getChannelData(0);
            draw(values);
            return result;
        }
        const noise = buffer(1, function (v) { for (let i = 0; i < v.length; i++) v[i] = Math.random() * 2 - 1; });
        // The echo of a valley
        room.buffer = buffer(1.5, function (v) { for (let i = 0; i < v.length; i++) v[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / v.length, 3.2); });

        const pitch = function (step, octave) {
            const turn = Math.floor(step / 5);
            return 146.83 * Math.pow(2, (SCALE[step - turn * 5] + 12 * (turn + octave)) / 12);
        };
        // A plucked string: a short noise that goes round and loses its high notes
        const strings = {};
        function string(frequency) {
            const name = Math.round(frequency);
            if (!strings[name]) {
                const size = Math.floor(rate / frequency - 0.5);
                strings[name] = { rate: frequency / (rate / (size + 0.5)), sound: buffer(1.3, function (v) {
                    let last = 0;
                    for (let i = 0; i < size; i++) { last += 0.55 * (Math.random() * 2 - 1 - last); v[i] = last; }
                    for (let i = size + 1; i < v.length; i++) v[i] = 0.4975 * (v[i - size] + v[i - size - 1]);
                    let top = 0;
                    for (let i = 0; i < v.length; i++) top = Math.max(top, Math.abs(v[i]));
                    for (let i = 0; i < v.length; i++) v[i] *= Math.min(1, (v.length - i) / 4000) / top;
                }) };
            }
            return strings[name];
        }

        /* ---------- The instruments ---------- */
        function shape(at, attack, top, length) {
            const gain = ctx.createGain();
            gain.gain.setValueAtTime(0.0001, at);
            gain.gain.exponentialRampToValueAtTime(top, at + attack);
            gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
            gain.connect(band);
            return gain;
        }
        function wave(type, frequency, at, length, target, last, slide) {
            const source = ctx.createOscillator();
            source.type = type;
            source.frequency.setValueAtTime(frequency, at);
            if (last) source.frequency.exponentialRampToValueAtTime(last, at + slide);
            source.connect(target);
            source.start(at);
            source.stop(at + length + 0.02);
            return source;
        }
        function filter(type, frequency, quality, target) {
            const result = ctx.createBiquadFilter();
            result.type = type;
            result.frequency.value = frequency;
            result.Q.value = quality;
            result.connect(target);
            return result;
        }
        function hiss(at, length, target) {
            const source = ctx.createBufferSource();
            source.buffer = noise;
            source.connect(target);
            source.start(at, Math.random() * 0.7, length + 0.02);
        }
        // Frame drum with its strings that buzz under the skin
        function deep(at, power) {
            wave('sine', 168, at, 0.4, shape(at, 0.004, 0.62 * power, 0.4), 82, 0.1);
            hiss(at, 0.2, filter('bandpass', 760, 0.9, shape(at, 0.004, 0.6 * power, 0.2)));
        }
        function light(at, power) {
            wave('triangle', 360, at, 0.1, shape(at, 0.002, 0.32 * power, 0.1), 250, 0.06);
            hiss(at, 0.09, filter('bandpass', 1900, 1.1, shape(at, 0.002, 0.56 * power, 0.09)));
        }
        function clap(at, power) {
            [0, 0.013, 0.027].forEach(function (late, i) { hiss(at + late, 0.1, filter('bandpass', 1250 + i * 160, 1.3, shape(at + late, 0.002, (i === 2 ? 0.85 : 0.45) * power, i === 2 ? 0.11 : 0.025))); });
        }
        function iron(at, power) {
            const target = shape(at, 0.002, 0.05 * power, 0.16);
            wave('sine', 2480, at, 0.16, target);
            wave('triangle', 3910, at, 0.16, target);
        }
        function lute(at, step, power) {
            const chosen = string(pitch(step, 0)), source = ctx.createBufferSource(), gain = ctx.createGain();
            source.buffer = chosen.sound;
            source.playbackRate.value = chosen.rate;
            gain.gain.value = 0.37 * power;
            source.connect(filter('lowpass', 2400, 0.6, gain));
            gain.connect(band);
            source.start(at);
        }
        // Fiddle with one string: every note slides from the one before
        let bow = 0;
        function fiddle(at, step, length, power) {
            const frequency = pitch(step, 1), target = shape(at, 0.07, 0.16 * power, length * 1.08), sound = wave('sawtooth', bow || frequency, at, length * 1.1, filter('lowpass', 1500, 1.4, filter('highpass', 260, 0.5, target)), frequency, 0.07);
            const shake = wave('sine', 5.6, at, length * 1.1, (function () { const depth = ctx.createGain(); depth.gain.value = frequency * 0.011; depth.connect(sound.frequency); return depth; })());
            shake.frequency.linearRampToValueAtTime(6.4, at + length);
            bow = frequency;
        }
        function flute(at, step, length, power) {
            const frequency = pitch(step, 2), target = shape(at, 0.05, 0.17 * power, length * 1.05);
            wave('sine', frequency * 1.12, at, length * 1.05, target, frequency, 0.05);
            wave('triangle', frequency, at, length * 1.05, filter('lowpass', 1800, 0.5, target));
            hiss(at, length, filter('bandpass', frequency * 1.5, 2.5, shape(at, 0.03, 0.08 * power, length)));
        }
        // Voices that answer all together
        function choir(at, step, length, power) {
            const target = shape(at, 0.12, 0.2 * power, length * 1.1), open = filter('bandpass', 640, 2.2, target), closed = filter('bandpass', 1080, 3.5, target);
            [0.992, 1, 1.009, 2.004].forEach(function (tune) { const voice = wave('sawtooth', pitch(step, 0) * tune * 0.965, at, length * 1.1, open, pitch(step, 0) * tune, 0.12); voice.connect(closed); });
        }
        // Cries of joy, once the dish is full
        function joy(at, power) {
            const length = 1.7, target = shape(at, 0.25, 0.13 * power, length), voice = wave('triangle', 930, at, length, filter('bandpass', 1250, 1.2, target));
            for (let time = 0; time < length; time += 0.085) voice.frequency.setValueAtTime(Math.round(time / 0.085) % 2 ? 930 : 1130, at + time);
        }

        /* ---------- The musicians play line after line ---------- */
        const state = { on: false, band: 0, mood: 'calm', level: 1 };
        const pick = function (list) { return list[Math.floor(Math.random() * list.length)]; };
        let next = 0, line = 0, calls = [], timer = null;
        function sing(notes, beat, from, player, power) {
            notes.forEach(function (step, i) {
                if (step === N) return;
                let length = 1;
                while (i + length < 12 && notes[i + length] === N && length < 4) length++;
                player(from + i * beat + Math.random() * 0.008, step, length * beat, power * (i % 6 ? 0.85 : 1));
            });
        }
        function strokes(text, beat, from, players, power) {
            text.split('').forEach(function (sign, i) { if (players[sign]) players[sign](from + i * beat + Math.random() * 0.01, power * (i % 6 ? 0.72 + Math.random() * 0.16 : 1)); });
        }
        function playLine(from) {
            const beat = BEAT[state.mood], sleeping = state.mood === 'asleep', place = line % 10, band = state.band;
            // Ten lines: a call, its answer, then the drums alone
            if (place === 0) calls = [pick(CALLS), pick(CALLS), pick(CALLS), pick(CALLS), pick(ENDS), pick(ENDS)];
            const notes = [calls[0], calls[1], calls[0], calls[4], calls[2], calls[3], calls[2], calls[5]][place];
            if (sleeping) {
                // The goat sleeps: only the lute and a heartbeat
                strokes('D.....t.....', beat, from, { D: deep, t: light }, 0.4);
                if (notes) sing(notes, beat, from, lute, 0.75);
            } else {
                strokes(place === 9 ? DRUM[2] : pick(DRUM.slice(0, 2)), beat, from, { D: deep, t: light }, state.mood === 'near' ? 1 : 0.8);
                if (band > 0) strokes(CLAPS, beat, from, { c: clap }, 0.7);
                if (band > 1) strokes(IRON, beat, from, { x: iron }, 0.8);
                if (band > 3) strokes(pick(SECOND), beat, from, { t: light, D: deep }, 0.55);
                if (notes) {
                    const answer = place > 3;
                    sing(notes, beat, from, lute, answer && band > 2 ? 0.55 : 1);
                    if (answer && band > 2 && (band < 5 || place < 6)) sing(notes, beat, from, fiddle, 1);
                    if (answer && band > 4 && place > 5) sing(notes, beat, from, flute, 1);
                }
                if (band > 5 && (place === 3 || place === 7)) { choir(from + 6 * beat, 0, 3 * beat, 1); choir(from + 9 * beat, 2, 2.6 * beat, 0.8); }
                if (band > 6 && place === 8) joy(from + 2 * beat, 1);
            }
            line++;
            return from + 12 * beat;
        }
        // Writes the music up to a moment. A page that was asleep starts again from now
        function fill(until) {
            if (next < ctx.currentTime) next = ctx.currentTime + 0.12;
            while (next < until) next = playLine(next);
        }
        function set(values) {
            Object.keys(values).forEach(function (name) { state[name] = values[name]; });
            const target = state.on ? 0.21 * state.level : 0;
            volume.gain.cancelScheduledValues(ctx.currentTime);
            volume.gain.setTargetAtTime(target, ctx.currentTime, state.on && target ? 0.5 : 0.12);
            if (!live) return;
            if (state.on && !timer) { line = 0; fill(ctx.currentTime + 0.6); timer = setInterval(function () { if (ctx.state === 'running') fill(ctx.currentTime + 0.6); }, 200); }
            if (!state.on && timer) { clearInterval(timer); timer = null; }
        }
        return { set: set, fill: fill, state: state };
    };
})();
