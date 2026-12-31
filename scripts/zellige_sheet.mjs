// Writes scripts/zellige_sheet.json: the pieces of the zellige sheet to colour by number (scripts/activity_themes.rb).
// The pattern is the one named "spring" in the zellige game. Run it again only to change the pattern: node scripts/zellige_sheet.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), UNIT = 15, WIDTH = 180, HEIGHT = 190;
globalThis.window = globalThis;
['shapes', 'designs'].forEach((name) => (0, eval)(fs.readFileSync(path.join(root, 'js/zellige-game-' + name + '.js'), 'utf8')));
// Number of the colour for each kind of piece. The narrow darts have none: they stay white
const number = (key) => (/^c|^sg6/.test(key) ? 1 : /^p12o/.test(key) ? 2 : /^p|^s4/.test(key) ? 3 : /^v/.test(key) ? 4 : 0);
const plan = globalThis.ZelligeDesigns.find('spring'), seen = new Set();
const pieces = plan.make(plan.opening[1]).map((piece) => ({ n: number(piece.key), p: piece.points.map((q) => [+(q[0] * UNIT + WIDTH / 2).toFixed(2), +(q[1] * UNIT + HEIGHT / 2).toFixed(2)]) }))
    .filter((piece) => piece.p.some((q) => q[0] > 0 && q[0] < WIDTH && q[1] > 0 && q[1] < HEIGHT))
    .filter((piece) => { const name = piece.p.reduce((sum, q) => [sum[0] + q[0], sum[1] + q[1]], [0, 0]).map((v) => Math.round(v / piece.p.length)).join(); return !seen.has(name) && seen.add(name); });
fs.writeFileSync(path.join(root, 'scripts/zellige_sheet.json'), JSON.stringify(pieces) + '\n');
console.log(pieces.length + ' pieces');
