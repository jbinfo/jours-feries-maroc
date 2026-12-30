/* Sounds of the olive game, made by the browser: cane on the branches, olives on the net, the tree who laughs, birds, donkey, millstone, oil. No sound file.
   OliveGameSound(context) gives one function for each sound. The background music is js/rug-game-music.js */
(function () {
    'use strict';

    // The scale of the music, in half tones from D
    const SCALE = [0, 3, 5, 7, 10];

    window.OliveGameSound = function (ctx) {
        const rate = ctx.sampleRate, out = ctx.createDynamicsCompressor(), whole = ctx.createGain(), started = {};
        out.threshold.value = -16;
        out.ratio.value = 5;
        whole.gain.value = 1.15;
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
        // Sounds that stay as long as something turns or runs: the millstone, the oil
        const lasting = {};
        function stay(name, value, build) {
            if (!lasting[name]) { if (!value) return; lasting[name] = build(); }
            lasting[name].gain.setTargetAtTime(Math.max(0.0001, value * lasting[name].top), ctx.currentTime, 0.08);
        }
        function hum(kind, frequency, quality, top, shake) {
            const source = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain(), slow = ctx.createOscillator(), depth = ctx.createGain();
            source.buffer = noise; source.loop = true; source.playbackRate.value = kind === 'lowpass' ? 0.5 : 1;
            filter.type = kind; filter.frequency.value = frequency; filter.Q.value = quality;
            slow.frequency.value = shake; depth.gain.value = frequency * 0.25; slow.connect(depth); depth.connect(filter.frequency); slow.start();
            gain.gain.value = 0.0001;
            source.connect(filter); filter.connect(gain); gain.connect(out); source.start();
            return { gain: gain.gain, top: top };
        }
        return {
            // The cane in the branches
            tac: function (power) { if (often('tac', 0.05)) return; const t = now(); air('bandpass', any(1500, 2300), 900, t, 0.45 + power * 0.45, 0.07, 1.3); tone('triangle', any(210, 270), 130, t, 0.25 + power * 0.2, 0.08); air('highpass', 3800, 2600, t + 0.02, 0.1 + power * 0.12, 0.22, 0.5); },
            patter: function () { if (often('patter', 0.035)) return; tone('sine', any(300, 520), any(160, 220), now(), 0.2, 0.06); },
            // The old tree laughs: short "ho" in a low voice
            giggle: function (time) { const t = now(); for (let at = 0, i = 0; at < time; i++) { const high = i % 7 < 4 ? 1 : 1.18, f = any(118, 128) * high * (1 + 0.12 * Math.sin(i)); tone('sawtooth', f * 1.12, f * 0.86, t + at, 0.5, 0.13, 0.02, [620, 2.2]); tone('sawtooth', f * 1.12, f * 0.86, t + at, 0.24, 0.13, 0.02, [1150, 4]); air('bandpass', 1300, 900, t + at, 0.05, 0.1, 1); at += i % 7 === 6 ? 0.34 : 0.165; } },
            ouch: function () { const t = now(); tone('sawtooth', 210, 120, t, 0.5, 0.42, 0.03, [700, 2.4]); tone('sawtooth', 210, 120, t, 0.25, 0.42, 0.03, [1300, 4]); },
            sneeze: function () { const t = now(); tone('sawtooth', 130, 210, t, 0.32, 0.34, 0.08, [650, 2.4]); tone('sawtooth', 140, 260, t + 0.44, 0.36, 0.3, 0.08, [800, 2.4]); air('bandpass', 2400, 700, t + 0.9, 0.6, 0.5, 0.7); tone('sawtooth', 240, 90, t + 0.9, 0.5, 0.35, 0.01, [700, 1.6]); },
            tweet: function () { const t = now(); for (let i = 0; i < 6; i++) tone('sine', any(2600, 3400), any(3600, 4300), t + i * 0.1 + any(0, 0.03), 0.12, 0.07); },
            flap: function () { if (often('flap', 0.12)) return; const t = now(); for (let i = 0; i < 5; i++) air('bandpass', 900, 500, t + i * 0.065, 0.3, 0.05, 0.9); tone('sine', 3300, 2500, t, 0.09, 0.16); },
            goat: function () { const t = now(), wave = tone('sawtooth', 330, 270, t, 0.45, 0.75, 0.04, [1200, 1.8]), shake = ctx.createOscillator(), depth = ctx.createGain(); shake.frequency.value = 11; depth.gain.value = 26; shake.connect(depth); depth.connect(wave.frequency); shake.start(t); shake.stop(t + 0.8); },
            meow: function () { const t = now(); tone('sawtooth', 520, 760, t, 0.3, 0.2, 0.05, [1300, 2]); tone('sawtooth', 740, 420, t + 0.17, 0.32, 0.42, 0.03, [1100, 2]); },
            cluck: function () { if (often('cluck', 0.3)) return; const t = now(); [0, 0.13, 0.24].forEach(function (late, i) { tone('sawtooth', i === 2 ? 760 : 520, i === 2 ? 480 : 400, t + late, 0.2, i === 2 ? 0.17 : 0.07, 0.01, [1500, 3]); }); },
            heehaw: function () { const t = now(); [0, 0.42].forEach(function (late) { tone('sawtooth', 520, 640, t + late, 0.36, 0.17, 0.03, [1500, 2]); tone('sawtooth', 300, 190, t + late + 0.18, 0.5, 0.23, 0.02, [800, 1.6]); air('bandpass', 1700, 900, t + late, 0.12, 0.3, 1); }); },
            munch: function () { const t = now(); for (let i = 0; i < 4; i++) air('bandpass', any(900, 1300), 500, t + i * 0.17, 0.5, 0.08, 1); },
            whoosh: function () { const t = now(); air('bandpass', 260, 900, t, 0.5, 1.2, 0.8, 0.5); air('bandpass', 800, 300, t + 0.9, 0.42, 1.6, 0.8, 0.3); },
            boing: function () { const t = now(); tone('sine', 160, 420, t, 0.5, 0.16); tone('sine', 400, 190, t + 0.14, 0.35, 0.24); },
            toss: function () { const t = now(); air('bandpass', 500, 1900, t, 0.5, 0.26, 0.8); for (let i = 0; i < 7; i++) tone('sine', any(300, 600), 220, t + i * 0.02, 0.09, 0.06); },
            tok: function () { const t = now(); tone('triangle', 900, 520, t, 0.4, 0.07); tone('triangle', 700, 400, t + 0.09, 0.2, 0.06); },
            jump: function () { tone('sine', 230, 520, now(), 0.3, 0.2); },
            hoof: function (power) { if (often('hoof', 0.09)) return; const t = now(); tone('triangle', any(250, 300), 130, t, 0.3 * power, 0.07); air('bandpass', 1100, 700, t, 0.2 * power, 0.05, 1.4); },
            splash: function () { const t = now(); air('bandpass', 1300, 420, t, 0.8, 0.5, 0.7); for (let i = 0; i < 6; i++) tone('sine', any(500, 900), any(900, 1400), t + any(0.1, 0.5), 0.09, 0.08); },
            gift: function () { const t = now(); [2, 4, 5, 7].forEach(function (step, i) { string(step, t + i * 0.08, 0.17); }); },
            gold: function () { const t = now(); [5, 7, 9, 12].forEach(function (step, i) { string(step, t + i * 0.07, 0.16); tone('sine', pitch(step) * 4, pitch(step) * 4, t + i * 0.07, 0.05, 0.5); }); },
            right: function (step) { const t = now(); string(step % 9, t, 0.26); string(step % 9 + 2, t + 0.09, 0.24); },
            step: function () { air('bandpass', 1300, 800, now(), 0.8, 0.09, 1.2); },
            // Olives in the basket: the more in a row, the higher
            caught: function (run) { if (often('caught', 0.04)) return; const t = now(), f = pitch(Math.min(12, Math.floor((run || 1) / 2)) + 5); tone('triangle', f, f, t, 0.2, 0.16); tone('sine', 260, 170, t, 0.22, 0.07); },
            // The lid of the teapot dances, the tea boils over, everyone drinks
            lid: function () { const t = now(); for (let i = 0; i < 6; i++) { const f = any(1900, 2300); tone('triangle', f, f * 0.98, t + i * 0.075, 0.13, 0.09); tone('sine', f * 2.7, f * 2.7, t + i * 0.075, 0.05, 0.12); } },
            hiss: function () { air('highpass', 2600, 4200, now(), 0.4, 1.3, 0.5, 0.05); },
            sip: function () { const t = now(); [0, 0.36].forEach(function (late) { air('bandpass', 700, 1900, t + late, 0.4, 0.24, 2.4, 0.08); }); [4, 7].forEach(function (step, i) { string(step, t + 0.75 + i * 0.12, 0.17); }); },
            // The stone sings like a music box: one note after the other, the melody lasts two turns. Turn after turn come a low string, a drum, then hands
            crank: function (at) {
                const t = now(), i = at[0] % 24, lap = at[1], f = pitch([5, 7, 6, 5, 3, 5, 7, 8, 7, 6, 5, 6, 8, 7, 8, 10, 8, 7, 6, 7, 6, 5, 3, 5][i]), strong = i % 3 === 0;
                tone('triangle', f, f, t, strong ? 0.36 : 0.24, 0.55); tone('sine', f * 3, f * 3, t, 0.06, 0.24);
                if (lap > 0 && i % 6 === 0) { const low = pitch([0, 1, 0, -1][i / 6]) / 2; tone('triangle', low, low * 0.995, t, 0.34, 0.8); }
                if (lap > 1 && i % 6 === 0) tone('sine', 150, 74, t, 0.36, 0.2);
                if (lap > 2 && i % 6 === 3) { air('bandpass', 1900, 1200, t, 0.3, 0.09, 1.2); air('bandpass', 1700, 1100, t + 0.014, 0.2, 0.09, 1.2); }
            },
            // An olive under the stone
            crunch: function () { if (often('crunch', 0.045)) return; const t = now(); air('bandpass', any(900, 1500), 420, t, 0.55, 0.08, 1); tone('sine', any(240, 330), 110, t, 0.24, 0.07); },
            // The wooden press
            creak: function () { const t = now(); for (let i = 0; i < 9; i++) tone('sawtooth', any(95, 130) + i * 5, any(90, 110), t + i * 0.055, 0.6, 0.05, 0.004, [900, 4]); },
            push: function (power) { const t = now(); for (let i = 0; i < 6; i++) tone('sawtooth', any(100, 125) + i * 7, 95, t + i * 0.05, 0.2 * power, 0.05, 0.004, [850, 4]); tone('sine', 120, 60, t + 0.18, 0.42 * power, 0.22); },
            drop: function () { const t = now(); tone('sine', 150, 62, t, 0.8, 0.2); air('lowpass', 900, 300, t, 0.5, 0.12); },
            trickle: function () { const t = now(); for (let i = 0; i < 10; i++) tone('sine', any(500, 850), any(900, 1300), t + any(0, 0.7), 0.07, 0.07); },
            rumble: function (value) { stay('rumble', value, function () { return hum('lowpass', 170, 1.5, 0.55, 1.7); }); },
            trickle_on: function (value) { stay('oil', value, function () { return hum('bandpass', 720, 3, 0.4, 9); }); },
            party: function () { const t = now(); [0, 2, 4, 5, 7, 9].forEach(function (step, i) { string(step, t + i * 0.09, 0.15); }); [0, 0.18, 0.36, 0.45, 0.54].forEach(function (late, i) { tone('sine', i % 2 ? 190 : 120, i % 2 ? 150 : 66, t + late, i % 2 ? 0.2 : 0.34, 0.18); }); },
            // Everything that stays is silent when the game waits
            quiet: function () { Object.keys(lasting).forEach(function (name) { lasting[name].gain.setTargetAtTime(0.0001, ctx.currentTime, 0.05); }); }
        };
    };
}());
