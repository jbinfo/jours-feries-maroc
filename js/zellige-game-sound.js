/* Sounds of the zellige game, made by the browser: feet in the clay, fire, hammer, brush, pieces that fall in place, water. No sound file.
   ZelligeGameSound(context) gives one function for each sound. The background music is js/rug-game-music.js */
(function () {
    'use strict';

    // The scale of the music, in half tones from D
    const SCALE = [0, 3, 5, 7, 10];

    window.ZelligeGameSound = function (ctx) {
        const rate = ctx.sampleRate, out = ctx.createDynamicsCompressor(), whole = ctx.createGain(), started = {}, lasting = {};
        out.threshold.value = -16;
        out.ratio.value = 5;
        whole.gain.value = 1.1;
        out.connect(whole);
        whole.connect(ctx.destination);
        const noise = ctx.createBuffer(1, rate, rate), values = noise.getChannelData(0);
        for (let i = 0; i < rate; i++) values[i] = Math.random() * 2 - 1;
        const now = function () { return ctx.currentTime + 0.01; }, any = function (from, to) { return from + Math.random() * (to - from); };
        const pitch = function (step) { return 293.66 * Math.pow(2, (SCALE[((step % 5) + 5) % 5] + Math.floor(step / 5) * 12) / 12); };
        // The same sound is not heard twice at the same moment
        const often = function (name, wait) { if (started[name] && ctx.currentTime - started[name] < wait) return true; started[name] = ctx.currentTime; return false; };
        function level(at, attack, top, length) {
            const gain = ctx.createGain();
            gain.gain.setValueAtTime(0.0001, at);
            gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, top), at + attack);
            gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
            gain.connect(out);
            return gain;
        }
        function tone(type, from, to, at, top, length, attack, filter) {
            const wave = ctx.createOscillator(), gain = level(at, attack || 0.005, top, length);
            wave.type = type;
            wave.frequency.setValueAtTime(from, at);
            if (to !== from) wave.frequency.exponentialRampToValueAtTime(to, at + length);
            if (filter) { const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = filter[0]; f.Q.value = filter[1]; wave.connect(f); f.connect(gain); } else wave.connect(gain);
            wave.start(at);
            wave.stop(at + length + 0.05);
            return wave;
        }
        function air(kind, from, to, at, top, length, quality, attack) {
            const source = ctx.createBufferSource(), filter = ctx.createBiquadFilter();
            source.buffer = noise;
            source.loop = true;
            filter.type = kind;
            filter.Q.value = quality || 1;
            filter.frequency.setValueAtTime(from, at);
            filter.frequency.exponentialRampToValueAtTime(to, at + length);
            source.connect(filter);
            filter.connect(level(at, attack || 0.01, top, length));
            source.start(at, Math.random() * 0.8);
            source.stop(at + length + 0.05);
        }
        const string = function (step, at, top) { const f = pitch(step); tone('triangle', f, f * 0.998, at, top, 0.9); tone('sine', f * 2, f * 2, at, top * 0.35, 0.4); };
        // Two pieces of glazed clay that touch
        const clink = function (f, at, top) { tone('sine', f, f * 0.995, at, top, 0.28); tone('sine', f * 2.76, f * 2.74, at, top * 0.45, 0.14); tone('triangle', f * 5.4, f * 5.2, at, top * 0.12, 0.05); };
        // Fire and water stay as long as they are needed
        function stay(name, value, build) { if (!lasting[name]) { if (!value) return; lasting[name] = build(); } lasting[name].gain.setTargetAtTime(Math.max(0.0001, value * lasting[name].top), ctx.currentTime, 0.12); }
        function hum(kind, frequency, quality, top, shake) {
            const source = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain(), slow = ctx.createOscillator(), depth = ctx.createGain();
            source.buffer = noise; source.loop = true; source.playbackRate.value = kind === 'lowpass' ? 0.5 : 1;
            filter.type = kind; filter.frequency.value = frequency; filter.Q.value = quality;
            slow.frequency.value = shake; depth.gain.value = frequency * 0.3; slow.connect(depth); depth.connect(filter.frequency); slow.start();
            gain.gain.value = 0.0001;
            source.connect(filter); filter.connect(gain); gain.connect(out); source.start();
            return { gain: gain.gain, top: top };
        }
        return {
            // One foot low, the other high, like a drum: dum, tak
            stomp: function (what) { const t = now(), side = what[0], run = what[1]; tone('sine', side ? 190 : 120, side ? 120 : 62, t, side ? 0.36 : 0.55, 0.2); air('lowpass', 900, 260, t, 0.5, 0.13); air('bandpass', 620, 1500, t + 0.05, 0.16, 0.1, 2.2); if (run > 2) string(run % 8, t, 0.1); },
            blub: function () { const t = now(); tone('sine', 180, 330, t, 0.16, 0.13); tone('sine', 210, 420, t + 0.12, 0.13, 0.1); },
            bubble: function () { const t = now(); tone('sine', 320, 1300, t, 0.42, 0.08); air('bandpass', 1800, 700, t + 0.04, 0.3, 0.09, 1.2); },
            stone: function () { const t = now(); tone('triangle', 1500, 900, t, 0.3, 0.08); tone('triangle', 1100, 700, t + 0.1, 0.18, 0.08); },
            clap: function () { const t = now(); [0, 0.16, 0.32].forEach(function (late) { air('bandpass', 1900, 1200, t + late, 0.4, 0.09, 1.2); air('bandpass', 1700, 1100, t + late + 0.013, 0.26, 0.09, 1.2); }); },
            thud: function () { const t = now(); tone('sine', 150, 66, t, 0.6, 0.18); air('lowpass', 1000, 300, t, 0.4, 0.09); },
            scoop: function () { const t = now(); air('bandpass', 1200, 2600, t, 0.3, 0.16, 1); for (let i = 0; i < 6; i++) tone('triangle', any(700, 1200), 500, t + 0.02 + i * 0.022, 0.09, 0.04); },
            blaze: function () { const t = now(); air('bandpass', 420, 1100, t, 0.5, 0.4, 0.8, 0.06); for (let i = 0; i < 5; i++) air('highpass', 3200, 2200, t + any(0, 0.35), 0.22, 0.03, 1); },
            hiss: function () { air('highpass', 2600, 4200, now(), 0.3, 1, 0.5, 0.05); },
            roar: function (value) { stay('roar', value, function () { return hum('lowpass', 260, 1.2, 0.5, 2.3); }); },
            water: function (value) { stay('water', value, function () { return hum('bandpass', 1100, 1.4, 0.24, 5); }); },
            // The master calls: two strings
            call: function () { const t = now(); string(4, t, 0.16); string(7, t + 0.12, 0.16); },
            wrong: function () { const t = now(); string(2, t, 0.17); string(0, t + 0.15, 0.17); },
            clack: function () { const t = now(); tone('triangle', 460, 240, t, 0.5, 0.09); air('bandpass', 900, 500, t, 0.34, 0.07, 1.4); tone('triangle', 380, 220, t + 0.12, 0.24, 0.07); },
            dip: function () { const t = now(); air('bandpass', 700, 380, t, 0.42, 0.26, 0.9); for (let i = 0; i < 4; i++) tone('sine', any(420, 700), any(800, 1200), t + 0.16 + i * 0.09, 0.09, 0.07); },
            brush: function (n) { const t = now(); air('bandpass', 1500, 2600, t, 0.2, 0.22, 0.8, 0.05); string((n || 0) % 8 + 2, t + 0.08, 0.14); },
            // The menqach: a short iron sound, higher and higher
            tak: function (part) { const t = now(), f = 1500 + part * 900; tone('triangle', f, f * 0.8, t, 0.3, 0.06); tone('sine', f * 2.4, f * 2.3, t, 0.14, 0.12); air('highpass', 3000, 2400, t, 0.24, 0.035, 1); },
            slice: function (part) { if (often('slice', 0.03)) return; const t = now(); air('bandpass', 900 + part * 500, 1500 + part * 700, t, 0.6, 0.12, 1.4); },
            crack: function () { const t = now(); air('highpass', 1800, 900, t, 0.6, 0.1, 0.8); tone('triangle', 900, 300, t, 0.3, 0.12); tone('sawtooth', 210, 130, t + 0.08, 0.24, 0.3, 0.03, [700, 2.4]); },
            crumble: function () { const t = now(); for (let i = 0; i < 11; i++) clink(any(900, 1900), t + i * 0.035 + any(0, 0.02), 0.13); air('lowpass', 1200, 300, t, 0.4, 0.3); },
            pull: function () { const t = now(); air('lowpass', 500, 900, t, 0.5, 0.3, 1, 0.08); tone('sine', 200, 420, t + 0.12, 0.26, 0.16); },
            pickup: function () { clink(1200, now(), 0.12); },
            // Piece after piece the scale goes up
            place: function (n) { if (often('place', 0.035)) return; const t = now(); clink(pitch(4 + (n || 1) % 9) * 1.5, t, 0.2); tone('sine', 190, 120, t, 0.16, 0.06); },
            dust: function () { if (often('dust', 0.1)) return; const t = now(); air('highpass', 3600, 2800, t, 0.13, 0.12, 0.6, 0.03); air('bandpass', 1500, 1100, t, 0.09, 0.1, 1); },
            scrub: function () { if (often('scrub', 0.12)) return; const t = now(); air('bandpass', any(1100, 1500), any(1900, 2400), t, 0.24, 0.13, 1.4, 0.04); },
            pour: function () { const t = now(); air('bandpass', 1300, 520, t, 0.7, 1.1, 0.7, 0.06); for (let i = 0; i < 12; i++) tone('sine', any(500, 900), any(900, 1400), t + any(0.1, 1), 0.07, 0.08); },
            flip: function () { const t = now(); air('bandpass', 300, 1300, t, 0.5, 0.6, 0.8, 0.2); tone('sine', 110, 190, t, 0.3, 0.5, 0.2); },
            reveal: function () { const t = now(); [0, 2, 4, 5, 7, 9, 10].forEach(function (step, i) { string(step + 2, t + i * 0.06, 0.13); clink(pitch(step + 5) * 2, t + i * 0.06, 0.05); }); },
            // Zgharit: the joyful cry of the weddings
            youyou: function () { const t = now() + 0.25; for (let i = 0; i < 17; i++) { const f = 1050 + Math.min(i, 6) * 26; tone('sawtooth', i % 2 ? f * 1.16 : f, i % 2 ? f * 1.12 : f * 0.97, t + i * 0.075, 0.11, 0.085, 0.014, [1900, 1.8]); tone('sine', i % 2 ? f * 1.16 : f, i % 2 ? f * 1.12 : f * 0.97, t + i * 0.075, 0.1, 0.085, 0.014); } },
            stamp: function () { const t = now(); tone('sine', 170, 58, t, 0.8, 0.22); air('lowpass', 1500, 300, t, 0.6, 0.1); clink(700, t + 0.02, 0.12); },
            gift: function () { const t = now(); [2, 4, 5, 7].forEach(function (step, i) { string(step, t + i * 0.08, 0.16); }); },
            party: function () { const t = now(); [0, 2, 4, 5, 7, 9].forEach(function (step, i) { string(step, t + i * 0.09, 0.15); }); [0, 0.18, 0.36, 0.45, 0.54].forEach(function (late, i) { tone('sine', i % 2 ? 190 : 120, i % 2 ? 150 : 66, t + late, i % 2 ? 0.2 : 0.34, 0.18); }); },
            // Everything that stays is silent when the game waits
            quiet: function () { Object.keys(lasting).forEach(function (name) { lasting[name].gain.setTargetAtTime(0.0001, ctx.currentTime, 0.05); }); }
        };
    };
}());
