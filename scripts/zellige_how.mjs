// Writes the four drawings "how to draw a star pattern" of the zellige page: assets/img/zellige/star-1.svg to star-4.svg.
// Run it again after a change in js/zellige-game-designs.js: node scripts/zellige_how.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), out = path.join(root, 'assets/img/zellige');
globalThis.window = globalThis;
['shapes', 'designs'].forEach((name) => (0, eval)(fs.readFileSync(path.join(root, 'js/zellige-game-' + name + '.js'), 'utf8')));
const { COLORS } = globalThis.ZelligeShapes, { weave, grid12 } = globalThis.ZelligeDesigns;
const HALF = 3.6, SIZE = 300, k = SIZE / 2 / HALF, ANGLE = 66;
const at = (p) => (p[0] * k + SIZE / 2).toFixed(1) + ' ' + (p[1] * k + SIZE / 2).toFixed(1), way = (points) => 'M' + points.map(at).join('L') + 'z';
// Only what we see
const near = (points) => Math.min(...points.map((p) => Math.max(Math.abs(p[0]), Math.abs(p[1])))) < HALF + 0.4;
const lines = (list, color, width, more = '') => `<path d="${list.filter(near).map(way).join('')}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linejoin="round"${more}/>`;
const petals = { long: 0.5, tip: 0.33, narrow: 0.62, deep: 0.25 };
const grid = grid12(0, null, 3), simple = grid12(0, null, 3), full = grid12(0, petals, 3);
// weave() adds the triangles between the polygons to its list
const stars = weave(simple, ANGLE).filter((one) => one.key[0] === 's').map((one) => one.points), pieces = weave(full, ANGLE), base = lines(simple.map((one) => one.points), COLORS.farouzi, 2.2);
const dots = simple.flatMap((one) => one.points.map((p, i) => { const q = one.points[(i + 1) % one.points.length]; return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; })).filter((p) => near([p])).map((p) => at(p)).filter((p, i, all) => all.indexOf(p) === i).map((p) => `<circle cx="${p.split(' ')[0]}" cy="${p.split(' ')[1]}" r="3"/>`).join('');
const role = { c: 'zefzoufi', p: 'braya', d: 'khel', s: 'khabouri', v: 'farouzi' };
const files = [
    base,
    `<g opacity=".45">${base}</g>${lines(stars, COLORS.zefzoufi, 2)}<g fill="${COLORS.zefzoufi}">${dots}</g>`,
    lines(pieces.map((one) => one.points), '#26211f', 1.6),
    pieces.filter((one) => near(one.points)).map((one) => `<path d="${way(one.points)}" fill="${one.key[0] === 'd' ? COLORS.byed : COLORS[role[one.key[0]]]}"/>`).join('').replace(/^/, '<g stroke="#3e3a36" stroke-width="0.8" stroke-linejoin="round">') + '</g>'
];
fs.mkdirSync(out, { recursive: true });
files.forEach((body, i) => { const file = path.join(out, `star-${i + 1}.svg`); fs.writeFileSync(file, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SIZE} ${SIZE}" width="${SIZE}" height="${SIZE}"><rect width="${SIZE}" height="${SIZE}" fill="#fdfaf2"/>${body}</svg>\n`); console.log(path.basename(file), Math.round(fs.statSync(file).size / 1024) + ' KB'); });
