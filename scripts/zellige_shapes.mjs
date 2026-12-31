// Writes _data/zellige_shapes.yml: the outline of each shape of the zellige game, the colours and the moods, for the drawings of the page.
// Run it again after a change in js/zellige-game-shapes.js or in the moods of js/zellige-game-colors.js: node scripts/zellige_shapes.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
globalThis.window = globalThis;
['shapes', 'designs', 'colors'].forEach((name) => (0, eval)(fs.readFileSync(path.join(root, `js/zellige-game-${name}.js`), 'utf8')));
const { SHAPES, COLORS, PALETTES, bounds } = globalThis.ZelligeShapes;
// Small pieces are drawn smaller
const SMALL = { drihem: 0.6, louiza: 0.7, louiza_t: 0.75, tarbia: 0.55, nzeq: 0.85 };
const lines = ['# Written by scripts/zellige_shapes.mjs from js/zellige-game-shapes.js. Do not change by hand. d: outline in a square of 100, fill: colour'];
Object.keys(SHAPES).forEach((id, i) => {
    const points = SHAPES[id].points, box = bounds(points), size = Math.max(box[2] - box[0], box[3] - box[1]), k = 88 * (SMALL[id] || 1) / size;
    const at = (x, y) => [(x - (box[0] + box[2]) / 2) * k + 50, (y - (box[1] + box[3]) / 2) * k + 50].map((v) => +v.toFixed(1)).join(' ');
    const last = points[points.length - 1].slice(-2);
    const d = 'M' + at(last[0], last[1]) + points.map((p) => p.length === 4 ? 'Q' + at(p[0], p[1]) + ' ' + at(p[2], p[3]) : 'L' + at(p[0], p[1])).join('') + 'z';
    const colors = PALETTES[SHAPES[id].city];
    lines.push(`${id}: { fill: "${COLORS[colors[[1, 2, 3, 4, 0][i % 5]]]}", d: "${d}" }`);
});
lines.push('colors: { ' + Object.keys(COLORS).map((id) => `${id}: "${COLORS[id]}"`).join(', ') + ' }');
// A mood: its colours, from the one that is seen the most to the smallest ones
const MOODS = globalThis.ZelligeColors.MOODS;
lines.push('moods:');
Object.keys(MOODS).forEach((name) => { lines.push(`  ${name}: [` + [...new Set(MOODS[name][0].split(' '))].filter((id) => id !== '-').map((id) => `"${COLORS[id]}"`).join(', ') + ']'); });
fs.writeFileSync(path.join(root, '_data/zellige_shapes.yml'), lines.join('\n') + '\n');
console.log(Object.keys(SHAPES).length + ' shapes');
