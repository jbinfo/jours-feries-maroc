/* Sounds of the rug puzzle, made by the browser: threads, comb of the loom, sand, cat, flying rug. No sound file.
   RugGameSound(context) gives one function for each sound. The background music is js/rug-game-music.js */
(function () {
    'use strict';

    // The scale of the music, in half tones from D: each good piece plays the next note
    const SCALE = [0, 3, 5, 7, 10], WALK = [0, 2, 3, 4, 5, 3, 4, 6, 5, 7, 6, 8, 7, 5, 6, 4];

    window.RugGameSound = function (ctx) {
        const rate = ctx.sampleRate, out = ctx.createDynamicsCompressor(), whole = ctx.createGain();
        out.threshold.value = -16;
        out.ratio.value = 5;
        whole.gain.value = 0.8;
        out.connect(whole);
        whole.connect(ctx.destination);
        const noise = ctx.createBuffer(1, rate, rate), values = noise.getChannelData(0);
        for (let i = 0; i < rate; i++) values[i] = Math.random() * 2 - 1;
        const pitch = function (step) { return 293.66 * Math.pow(2, (SCALE[((step % 5) + 5) % 5] + Math.floor(step / 5) * 12) / 12); };
        function level(at, attack, top, length) {
            const gain = ctx.createGain();
            gain.gain.setValueAtTime(0.0001, at);
            gain.gain.exponentialRampToValueAtTime(top, at + attack);
            gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
            gain.connect(out);
            return gain;
        }
        function tone(type, from, to, at, top, length, attack) {
            const wave = ctx.createOscillator();
            wave.type = type;
            wave.frequency.setValueAtTime(from, at);
            if (to !== from) wave.frequency.exponentialRampToValueAtTime(to, at + length);
            wave.connect(level(at, attack || 0.005, top, length));
            wave.start(at);
            wave.stop(at + length + 0.05);
        }
        function air(kind, from, to, at, top, length, quality) {
            const source = ctx.createBufferSource(), filter = ctx.createBiquadFilter();
            source.buffer = noise;
            source.loop = true;
            filter.type = kind;
            filter.Q.value = quality || 1;
            filter.frequency.setValueAtTime(from, at);
            filter.frequency.exponentialRampToValueAtTime(to, at + length);
            source.connect(filter);
            filter.connect(level(at, 0.01, top, length));
            source.start(at, Math.random() * 0.8);
            source.stop(at + length + 0.05);
        }
        // A plucked string
        const string = function (step, at, top) { const f = pitch(step); tone('triangle', f, f * 0.998, at, top, 0.9); tone('sine', f * 2, f * 2, at, top * 0.35, 0.4); tone('sawtooth', f, f, at, top * 0.12, 0.12); };
        const now = function () { return ctx.currentTime + 0.01; };
        let wiped = -1;
        return {
            pick: function () { tone('triangle', 520, 640, now(), 0.24, 0.09); },
            // The wooden comb that packs the threads
            put: function () { const t = now(); air('bandpass', 700, 420, t, 0.9, 0.08, 1.2); tone('sine', 190, 120, t, 0.6, 0.12); },
            step: function () { air('bandpass', 1500, 1100, now(), 0.8, 0.06, 1.2); },
            turn: function () { const t = now(); air('bandpass', 900, 1700, t, 0.4, 0.12, 1.2); tone('sine', 260, 330, t, 0.22, 0.12); },
            right: function (step) { const at = WALK[step % WALK.length]; string(at, now() + 0.05, 0.3); },
            knot: function (step) { string(WALK[step % WALK.length], now(), 0.18); },
            snap: function () { const t = now(); air('highpass', 2500, 3500, t, 0.3, 0.05); tone('triangle', 420, 160, t, 0.24, 0.14); },
            fault: function () { const t = now(); tone('triangle', 196, 150, t, 0.26, 0.22); tone('triangle', 185, 138, t + 0.1, 0.22, 0.26); },
            wipe: function () { if (ctx.currentTime - wiped < 0.09) return; wiped = ctx.currentTime; air('bandpass', 2400, 1500, now(), 0.34, 0.16, 0.7); },
            gust: function () { const t = now(); air('bandpass', 500, 1900, t, 0.85, 0.5, 0.8); air('bandpass', 1800, 350, t + 0.35, 0.6, 0.8, 0.8); },
            meow: function () {
                const t = now(), wave = ctx.createOscillator(), throat = ctx.createBiquadFilter(), gain = level(t, 0.05, 0.85, 0.55);
                wave.type = 'sawtooth';
                [[420, 0], [760, 0.14], [700, 0.28], [430, 0.52]].forEach(function (at, i) { if (i) wave.frequency.linearRampToValueAtTime(at[0], t + at[1]); else wave.frequency.setValueAtTime(at[0], t); });
                throat.type = 'bandpass';
                throat.Q.value = 3;
                throat.frequency.setValueAtTime(800, t);
                throat.frequency.linearRampToValueAtTime(1900, t + 0.2);
                throat.frequency.linearRampToValueAtTime(900, t + 0.5);
                wave.connect(throat);
                throat.connect(gain);
                wave.start(t);
                wave.stop(t + 0.6);
            },
            help: function () { const t = now(); [3, 5, 7].forEach(function (step, i) { string(step, t + i * 0.09, 0.16); }); },
            fly: function () { const t = now(); air('bandpass', 260, 1400, t, 0.5, 1.1, 0.7); [0, 2, 3, 5, 7, 8].forEach(function (step, i) { string(step, t + i * 0.11, 0.2); }); },
            wool: function (step) { string(5 + WALK[step % WALK.length], now(), 0.24); },
            party: function () { const t = now(); [0, 3, 5, 3, 5, 7, 8, 10].forEach(function (step, i) { string(step, t + i * 0.13, 0.28); }); [0, 0.26, 0.52, 0.78].forEach(function (at) { tone('sine', 110, 62, t + at, 0.5, 0.22); }); }
        };
    };
}());
