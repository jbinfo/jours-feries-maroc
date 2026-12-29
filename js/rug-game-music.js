/* Quiet music of the rug puzzle, played by the browser: no sound file, no recording. Written for this site.
   In the way of the Atlas: a low lotar that turns round the same few notes, a hand on the drum like a heartbeat, and sometimes a shepherd's flute, far away.
   Made to think with: always the same pace and the same low level.
   RugGameMusic(context) gives { set, fill }. set({ on, level }) */
(function () {
    'use strict';

    // Notes are half tones from the D under the middle of the piano, on a scale of five notes: G A C D F. N: the string rings on
    const N = null, SLOT = 0.36;
    // What the lotar turns round, twelve beats each time
    const TURNS = [
        [-7, N, N, 5, N, N, 0, N, N, 5, N, N], [-7, N, 5, N, 7, N, 0, N, 5, N, 3, N], [-7, N, 5, N, 7, 5, N, N, 10, N, 7, N],
        [-7, N, 5, 7, N, 5, 0, N, 3, N, 5, N], [-5, N, 3, N, 7, N, 0, N, 5, N, 3, N]
    ];
    // Each one is played four times before the next
    const ORDER = [0, 1, 2, 1, 3, 0, 4, 1];
    // Songs of the flute: beat, note, number of beats
    const SONGS = [
        [[0, 17, 5], [5, 19, 2], [7, 22, 6], [13, 19, 3], [16, 17, 7]], [[0, 24, 6], [6, 22, 2], [8, 19, 5], [13, 17, 9]],
        [[1, 12, 4], [5, 15, 2], [7, 17, 8], [15, 15, 2], [17, 12, 6]], [[0, 19, 7], [7, 17, 2], [9, 15, 3], [12, 17, 10]]
    ];

    window.RugGameMusic = function (ctx) {
        const live = typeof ctx.startRendering !== 'function', rate = 24000;
        const near = ctx.createGain(), skin = ctx.createBiquadFilter(), soft = ctx.createBiquadFilter(), far = ctx.createGain(), room = ctx.createConvolver(), volume = ctx.createGain();
        // The skin of the lotar, and nothing sharp
        skin.type = 'peaking';
        skin.frequency.value = 330;
        skin.Q.value = 1.1;
        skin.gain.value = 5;
        soft.type = 'lowpass';
        soft.frequency.value = 1500;
        soft.Q.value = 0.3;
        far.gain.value = 0.3;
        volume.gain.value = 0.0001;
        near.connect(skin);
        skin.connect(soft);
        soft.connect(volume);
        soft.connect(far);
        far.connect(room);
        room.connect(volume);
        volume.connect(ctx.destination);

        const noise = ctx.createBuffer(1, rate * 2, rate), grains = noise.getChannelData(0);
        for (let i = 0; i < grains.length; i++) grains[i] = Math.random() * 2 - 1;
        // The echo of the valley, different in each ear, darker as it fades
        room.buffer = (function () {
            const length = Math.round(ctx.sampleRate * 3), result = ctx.createBuffer(2, length, ctx.sampleRate);
            for (let ear = 0; ear < 2; ear++) {
                const values = result.getChannelData(ear);
                let last = 0;
                for (let i = 0; i < length; i++) {
                    const place = i / length;
                    last += (0.34 - 0.29 * place) * (Math.random() * 2 - 1 - last);
                    values[i] = last * Math.exp(-5 * place) * Math.min(1, i / 1800) * (1 - place);
                }
            }
            return result;
        }());
        const pitch = function (note) { return 146.83 * Math.pow(2, note / 12); };

        // A gut string plucked with the thumb: a short push that goes round the string and loses its high notes
        const known = {};
        function sound(note) {
            if (known[note]) return known[note];
            const frequency = pitch(note), size = Math.floor(rate / frequency), length = Math.round(rate * 2.6);
            const buffer = ctx.createBuffer(1, length, rate), v = buffer.getChannelData(0), push = new Float32Array(size), finger = Math.max(1, Math.round(size * 0.34));
            let last = 0, middle = 0, top = 0;
            for (let turn = 0; turn < 2; turn++) for (let i = 0; i < size; i++) { last += 0.2 * (Math.random() * 2 - 1 - last); push[i] = last; }
            for (let i = 0; i < size; i++) { v[i] = push[i] - push[(i - finger + size) % size]; middle += v[i] / size; }
            for (let i = 0; i < size; i++) v[i] -= middle;
            const keep = Math.pow(10, -3 * size / (rate * 2.8));
            for (let i = size; i < length; i++) v[i] = keep * (0.55 * v[i - size] + 0.45 * (i > size ? v[i - size - 1] : v[size - 1]));
            for (let i = 0; i < length; i++) top = Math.max(top, Math.abs(v[i]));
            for (let i = 0; i < length; i++) v[i] *= Math.min(1, i / 90, (length - i) / 8000) / top;
            // The string is a little longer than a whole number of samples
            known[note] = { buffer: buffer, speed: frequency * (size + 0.45) / rate };
            return known[note];
        }
        function pluck(at, note, power) {
            const chosen = sound(note), source = ctx.createBufferSource(), gain = ctx.createGain();
            source.buffer = chosen.buffer;
            source.playbackRate.value = chosen.speed;
            gain.gain.value = power;
            source.connect(gain);
            gain.connect(near);
            source.start(at);
        }
        // The palm in the middle of the drum
        function palm(at, power) {
            const wave = ctx.createOscillator(), gain = ctx.createGain();
            wave.frequency.setValueAtTime(128, at);
            wave.frequency.exponentialRampToValueAtTime(82, at + 0.12);
            gain.gain.setValueAtTime(0.0001, at);
            gain.gain.exponentialRampToValueAtTime(power, at + 0.018);
            gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.42);
            wave.connect(gain);
            gain.connect(near);
            wave.start(at);
            wave.stop(at + 0.45);
        }
        // One breath for the whole song: the notes slide into each other, most of what we hear is the echo
        function flute(from, song, power) {
            const end = from + (song[song.length - 1][0] + song[song.length - 1][2]) * SLOT, breath = ctx.createGain(), air = ctx.createBufferSource(), mouth = ctx.createBiquadFilter(), blow = ctx.createGain(), direct = ctx.createGain();
            const shake = ctx.createOscillator(), waves = [[1, 1], [2, 0.16], [3, 0.05]].map(function (part) {
                const wave = ctx.createOscillator(), gain = ctx.createGain(), depth = ctx.createGain();
                gain.gain.value = part[1];
                depth.gain.value = pitch(song[0][1]) * part[0] * 0.006;
                shake.connect(depth);
                depth.connect(wave.frequency);
                wave.connect(gain);
                gain.connect(breath);
                return { node: wave, times: part[0] };
            });
            shake.frequency.value = 4.6;
            air.buffer = noise;
            air.loop = true;
            mouth.type = 'bandpass';
            mouth.Q.value = 3.5;
            blow.gain.value = 1.8;
            air.connect(mouth);
            mouth.connect(blow);
            blow.connect(breath);
            breath.connect(room);
            breath.connect(direct);
            direct.gain.value = 0.12;
            direct.connect(volume);
            breath.gain.setValueAtTime(0.0001, from);
            song.forEach(function (part, i) {
                const at = from + part[0] * SLOT, long = part[2] * SLOT, tone = pitch(part[1]);
                waves.forEach(function (wave) {
                    if (i) wave.node.frequency.setTargetAtTime(tone * wave.times, at, 0.035);
                    else { wave.node.frequency.setValueAtTime(tone * wave.times * 0.95, at); wave.node.frequency.setTargetAtTime(tone * wave.times, at, 0.06); }
                });
                mouth.frequency.setValueAtTime(tone, at);
                breath.gain.setTargetAtTime(power * (part[2] > 4 ? 1 : 0.75), at, 0.16);
                breath.gain.setTargetAtTime(power * 0.45, at + long * 0.6, 0.3);
            });
            breath.gain.setTargetAtTime(0.0001, end - 0.5, 0.22);
            waves.concat([{ node: shake }, { node: air }]).forEach(function (wave) { wave.node.start(from); wave.node.stop(end + 1.2); });
        }

        /* ---------- Turn after turn ---------- */
        const state = { on: false, level: 1 }, late = function () { return Math.random() * 0.018; };
        let next = 0, turn = 0, song = 0, timer = null;
        function playTurn(from) {
            const notes = TURNS[ORDER[Math.floor(turn / 4) % ORDER.length]];
            notes.forEach(function (note, i) { if (note !== N) pluck(from + i * SLOT + late(), note, (i ? 0.34 : 0.46) + Math.random() * 0.05); });
            palm(from + late(), 0.2);
            palm(from + 6 * SLOT + late(), 0.12);
            // The flute sings for two turns, then stays silent for four
            if (turn % 6 === 3) { flute(from, SONGS[song % SONGS.length], 0.075); song++; }
            turn++;
            return from + 12 * SLOT;
        }
        // Writes the music up to a moment. A page that was asleep starts again from now
        function fill(until) {
            if (next < ctx.currentTime) next = ctx.currentTime + 0.15;
            while (next < until) next = playTurn(next);
        }
        function set(values) {
            Object.keys(values).forEach(function (name) { state[name] = values[name]; });
            const target = state.on ? 0.105 * state.level : 0;
            volume.gain.cancelScheduledValues(ctx.currentTime);
            // It comes slowly and leaves at once
            volume.gain.setTargetAtTime(target, ctx.currentTime, target ? 1.4 : 0.15);
            if (!live) return;
            if (state.on && !timer) { turn = 0; fill(ctx.currentTime + 0.8); timer = setInterval(function () { if (ctx.state === 'running') fill(ctx.currentTime + 0.8); }, 250); }
            if (!state.on && timer) { clearInterval(timer); timer = null; }
        }
        return { set: set, fill: fill, state: state };
    };
}());
