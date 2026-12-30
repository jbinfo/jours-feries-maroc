/* Sounds of the Ramadan sparks game, made by the browser: no sound file, no recording, no religious song.
   RamadanGameSound(context) gives one function for each sound, music({ on, level }) and fill(until) for the tests.
   The lanterns play a small tune, one note each. */
(function () {
    'use strict';

    // Half tones from D, a scale often heard in the music of Morocco
    const SCALE = [0, 1, 4, 5, 7, 8, 10], N = null;
    const LANTERNS = [0, 2, 3, 4, 3, 2, 4, 5, 4, 7, 6, 4, 5, 3, 4, 2, 1, 0];
    // The lute of the night: each line lasts 16 beats
    const LINES = [
        [0, N, N, 2, 3, N, 4, N, N, N, 3, 2, 1, N, N, N], [4, N, N, 5, 4, N, 3, N, N, N, 2, N, 3, N, N, N], [7, N, N, 6, 5, N, 4, N, N, 5, 4, 3, 2, N, N, N],
        [3, N, 4, N, N, 3, 2, N, 1, N, N, 2, 1, N, 0, N], [0, N, N, N, 4, N, N, N, 3, N, 2, N, 1, N, 0, N]
    ];
    const DRUM = ['D...t...D.t...t.', 'D..t..t.D...t...', 'D.t...t...D.t.t.'], BEAT = 0.21;

    window.RamadanGameSound = function (ctx) {
        const rate = ctx.sampleRate, live = typeof ctx.startRendering !== 'function', pick = function (list) { return list[Math.floor(Math.random() * list.length)]; };
        const out = ctx.createDynamicsCompressor(), room = ctx.createConvolver(), echo = ctx.createGain();
        out.threshold.value = -14;
        out.ratio.value = 6;
        echo.gain.value = 0.28;
        room.connect(echo);
        echo.connect(out);
        const whole = ctx.createGain();
        whole.gain.value = 0.88;
        out.connect(whole);
        whole.connect(ctx.destination);

        function buffer(seconds, draw) {
            const result = ctx.createBuffer(1, Math.round(seconds * rate), rate);
            draw(result.getChannelData(0));
            return result;
        }
        const noise = buffer(2, function (v) { for (let i = 0; i < v.length; i++) v[i] = Math.random() * 2 - 1; });
        // Small dry clicks: burning iron
        const crackle = buffer(2, function (v) { for (let n = 0; n < 210; n++) { const from = Math.floor(Math.random() * (v.length - 500)), power = 0.25 + Math.random() * 0.75; for (let i = 0; i < 260; i++) v[from + i] += (Math.random() * 2 - 1) * power * Math.exp(-i / 34); } });
        // The echo of a narrow street
        room.buffer = buffer(1.3, function (v) { for (let i = 0; i < v.length; i++) v[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / v.length, 3); });

        function filter(type, frequency, quality, target) {
            const result = ctx.createBiquadFilter();
            result.type = type;
            result.frequency.value = frequency;
            result.Q.value = quality;
            result.connect(target);
            return result;
        }
        // One sound: grows, then dies. side: 0 left, 1 right; far: part sent to the echo
        function shape(at, attack, top, length, side, far) {
            const gain = ctx.createGain();
            gain.gain.setValueAtTime(0.0001, at);
            gain.gain.exponentialRampToValueAtTime(top, at + attack);
            gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
            let last = gain;
            if (side !== undefined && ctx.createStereoPanner) { last = ctx.createStereoPanner(); last.pan.value = Math.max(-0.8, Math.min(0.8, side * 1.6 - 0.8)); gain.connect(last); }
            last.connect(out);
            if (far) { const send = ctx.createGain(); send.gain.value = far; last.connect(send); send.connect(room); }
            return gain;
        }
        function wave(type, from, at, length, target, to, slide) {
            const source = ctx.createOscillator();
            source.type = type;
            source.frequency.setValueAtTime(from, at);
            if (to) source.frequency.exponentialRampToValueAtTime(to, at + (slide || length));
            source.connect(target);
            source.start(at);
            source.stop(at + length + 0.03);
            return source;
        }
        function hiss(at, length, target, sound) {
            const source = ctx.createBufferSource();
            source.buffer = sound || noise;
            source.loop = true;
            source.connect(target);
            source.start(at, Math.random() * 1.5);
            source.stop(at + length + 0.03);
            return source;
        }
        const now = function () { return ctx.currentTime + 0.005; };
        const pitch = function (step, octave) { const turn = Math.floor(step / 7); return 146.83 * Math.pow(2, (SCALE[step - turn * 7] + 12 * (turn + octave)) / 12); };

        /* ---------- The jex that turns: hiss, clicks, and a breath at each turn ---------- */
        let fire = null;
        function fizz(power, angle) {
            if (!fire) {
                if (!power) return;
                const breath = ctx.createGain(), clicks = ctx.createGain(), tone = filter('bandpass', 3000, 0.7, breath);
                breath.gain.value = clicks.gain.value = 0;
                breath.connect(out);
                clicks.connect(out);
                [[noise, tone], [crackle, filter('highpass', 1800, 0.4, clicks)]].forEach(function (pair) { const source = ctx.createBufferSource(); source.buffer = pair[0]; source.loop = true; source.connect(pair[1]); source.start(); });
                fire = { breath: breath, clicks: clicks, tone: tone };
            }
            const at = ctx.currentTime, near = 0.62 + 0.38 * Math.sin(angle || 0);
            fire.breath.gain.setTargetAtTime(power ? 0.012 + 0.075 * power * near : 0, at, 0.025);
            fire.clicks.gain.setTargetAtTime(power ? 0.05 + 0.13 * power : 0, at, 0.05);
            fire.tone.frequency.setTargetAtTime(1500 + 2600 * power + 500 * near, at, 0.03);
        }
        function light() { const at = now(); hiss(at, 0.3, filter('bandpass', 2400, 0.8, shape(at, 0.03, 0.22, 0.3))); }
        function launch(power) {
            const at = now(), high = 900 + power * 900;
            wave('sine', 420, at, 0.55, shape(at, 0.04, 0.2, 0.55, undefined, 0.4), high);
            hiss(at, 0.5, filter('bandpass', 2600, 1.4, shape(at, 0.03, 0.3, 0.5, undefined, 0.3)));
        }
        function boom(power, side) {
            const at = now(), loud = 0.55 + power * 0.45;
            wave('sine', 150, at, 0.7, shape(at, 0.006, 1.5 * loud, 0.7, side, 0.5), 42, 0.35);
            hiss(at, 0.35, filter('lowpass', 900, 0.5, shape(at, 0.004, 1.3 * loud, 0.35, side, 0.7)));
            // The sparks crackle while they fall
            hiss(at + 0.18, 1.2, filter('highpass', 2600, 0.4, shape(at + 0.18, 0.2, 0.4 * loud, 1.2, side, 0.4)), crackle);
        }
        function bell(at, frequency, top, side) {
            [[1, 1, 1.5], [2.01, 0.42, 0.9], [3.02, 0.16, 0.5]].forEach(function (part) { wave('sine', frequency * part[0], at, part[2], shape(at, 0.006, top * part[1], part[2], side, 0.5)); });
        }
        function chime(index, side) { bell(now(), pitch(LANTERNS[index % LANTERNS.length], 2), 0.17, side); }

        /* ---------- The street ---------- */
        function meow() {
            const at = now() + 0.1, voice = wave('sawtooth', 520, at, 0.55, filter('bandpass', 1300, 2.2, shape(at, 0.09, 0.17, 0.55, undefined, 0.4)));
            voice.frequency.linearRampToValueAtTime(790, at + 0.2);
            voice.frequency.linearRampToValueAtTime(470, at + 0.55);
        }
        // The long trumpet that wakes the street before dawn has only one note
        function horn() {
            const from = now();
            [[0, 0.75], [0.85, 0.24], [1.15, 1.1]].forEach(function (part) {
                const at = from + part[0], target = filter('lowpass', 1100, 1.2, shape(at, 0.07, 0.17, part[1], undefined, 0.6));
                wave('sawtooth', 196, at, part[1], target, 208, 0.09);
                wave('sawtooth', 197.5, at, part[1], target, 209.5, 0.09);
            });
        }
        function grumble() { const at = now(); [0, 0.17, 0.33].forEach(function (late, i) { wave('sawtooth', [330, 390, 300][i], at + late, 0.15, filter('bandpass', 900, 1.8, shape(at + late, 0.02, 0.16, 0.15, undefined, 0.3)), [390, 330, 220][i]); }); }
        function splash() { const at = now(); hiss(at, 0.6, filter('bandpass', 1100, 0.6, shape(at, 0.01, 0.5, 0.6, undefined, 0.3))).playbackRate.exponentialRampToValueAtTime(0.4, at + 0.5); for (let i = 0; i < 6; i++) { const late = at + 0.12 + Math.random() * 0.5; wave('sine', 500 + Math.random() * 500, late, 0.08, shape(late, 0.008, 0.09, 0.08), 1300); } }
        function off() { const at = now(); wave('triangle', 330, at, 0.8, shape(at, 0.01, 0.22, 0.8, undefined, 0.3), 45); }
        function spent() { const at = now(); hiss(at, 0.7, filter('bandpass', 1500, 0.6, shape(at, 0.02, 0.14, 0.7))); }
        // A foot on a ball
        function kick() { const at = now(); wave('sine', 210, at, 0.16, shape(at, 0.004, 0.55, 0.16), 80, 0.1); }
        function gift() { const at = now(); [4, 7, 9].forEach(function (step, i) { bell(at + i * 0.09, pitch(step, 2), 0.13); }); }
        function party() {
            const at = now();
            [0, 2, 4, 7, 4, 7, 9, 11].forEach(function (step, i) { bell(at + i * 0.17, pitch(step, 1 + (i > 3 ? 1 : 0)), 0.15); });
            [0, 0.34, 0.68, 0.85, 1.02, 1.36, 1.7, 2.04, 2.21, 2.38].forEach(function (late, i) { if (i % 3) tap(at + late, 1.4); else deep(at + late, 1.4); });
            // Cries of joy from the windows
            const joy = wave('triangle', 930, at + 0.7, 1.8, filter('bandpass', 1250, 1.2, shape(at + 0.7, 0.25, 0.1, 1.8, 0.8, 0.7)));
            for (let time = 0; time < 1.8; time += 0.085) joy.frequency.setValueAtTime(Math.round(time / 0.085) % 2 ? 930 : 1130, at + 0.7 + time);
        }
        function lost() { const at = now(); [4, 3, 1, 0].forEach(function (step, i) { bell(at + i * 0.22, pitch(step, 1), 0.12); }); }

        /* ---------- Night music: a lute, a small drum and the crickets, low behind the fire ---------- */
        const band = ctx.createGain(), soft = filter('lowpass', 3600, 0.4, band), state = { on: false, level: 1 };
        band.gain.value = 0;
        band.connect(out);
        const hush = ctx.createGain();
        hush.gain.value = 0.35;
        band.connect(hush);
        hush.connect(room);
        function low(at, attack, top, length, target) {
            const gain = ctx.createGain();
            gain.gain.setValueAtTime(0.0001, at);
            gain.gain.exponentialRampToValueAtTime(top, at + attack);
            gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
            gain.connect(target || soft);
            return gain;
        }
        function deep(at, power) { wave('sine', 130, at, 0.35, low(at, 0.005, 0.5 * power, 0.35), 68, 0.12); }
        function tap(at, power) { wave('triangle', 420, at, 0.09, low(at, 0.003, 0.2 * power, 0.09), 300); hiss(at, 0.06, filter('bandpass', 2400, 1.2, low(at, 0.002, 0.3 * power, 0.06))); }
        const strings = {};
        function lute(at, step, power) {
            const frequency = pitch(step, 0), name = Math.round(frequency);
            if (!strings[name]) {
                // A plucked string: a short noise that goes round and loses its high notes
                const size = Math.floor(rate / frequency - 0.5);
                strings[name] = { rate: frequency / (rate / (size + 0.5)), sound: buffer(1.5, function (v) {
                    let last = 0, top = 0;
                    for (let i = 0; i < size; i++) { last += 0.45 * (Math.random() * 2 - 1 - last); v[i] = last; }
                    for (let i = size + 1; i < v.length; i++) v[i] = 0.498 * (v[i - size] + v[i - size - 1]);
                    for (let i = 0; i < v.length; i++) top = Math.max(top, Math.abs(v[i]));
                    for (let i = 0; i < v.length; i++) v[i] *= Math.min(1, (v.length - i) / 5000) / top;
                }) };
            }
            const source = ctx.createBufferSource(), gain = ctx.createGain();
            source.buffer = strings[name].sound;
            source.playbackRate.value = strings[name].rate;
            gain.gain.value = 0.5 * power;
            source.connect(gain);
            gain.connect(soft);
            source.start(at);
        }
        function cricket(at) { for (let n = 0; n < 3; n++) for (let i = 0; i < 4; i++) { const t = at + n * 0.34 + i * 0.034; wave('sine', 4300 + n * 25, t, 0.022, low(t, 0.004, 0.028, 0.022, band)); } }
        let next = 0, line = 0, timer = null, previous = -1;
        function playLine(from) {
            // Sometimes only the drum and the crickets, so that the ear can rest
            const silent = line % 6 === 5;
            pick(DRUM).split('').forEach(function (sign, i) { const at = from + i * BEAT + Math.random() * 0.012; if (sign === 'D') deep(at, 0.75); if (sign === 't') tap(at, 0.5 + Math.random() * 0.2); });
            if (!silent) {
                let chosen = Math.floor(Math.random() * LINES.length);
                if (chosen === previous) chosen = (chosen + 1) % LINES.length;
                previous = chosen;
                LINES[chosen].forEach(function (step, i) { if (step !== N) lute(from + i * BEAT + Math.random() * 0.012, step, i % 4 ? 0.75 : 1); });
            }
            cricket(from + Math.random() * 2);
            line++;
            return from + 16 * BEAT;
        }
        function fill(until) {
            if (next < ctx.currentTime) next = ctx.currentTime + 0.12;
            while (next < until) next = playLine(next);
        }
        function music(values) {
            Object.keys(values).forEach(function (name) { state[name] = values[name]; });
            band.gain.cancelScheduledValues(ctx.currentTime);
            band.gain.setTargetAtTime(state.on ? 0.17 * state.level : 0, ctx.currentTime, state.on ? 0.6 : 0.12);
            if (!live) return;
            if (state.on && !timer) { fill(ctx.currentTime + 0.6); timer = setInterval(function () { if (ctx.state === 'running') fill(ctx.currentTime + 0.6); }, 200); }
            if (!state.on && timer) { clearInterval(timer); timer = null; }
        }
        return { fizz: fizz, light: light, launch: launch, boom: boom, chime: chime, meow: meow, horn: horn, grumble: grumble, splash: splash, off: off, out: spent, gift: gift, kick: kick, party: party, lost: lost, music: music, fill: fill, state: state };
    };
}());
