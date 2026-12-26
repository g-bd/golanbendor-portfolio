// The shapes of the 3D scenes, packed small for the way to the browser: node scripts/living/slim.mjs
// Reads what the Blender scripts write (art/ride-*.json) and writes public/city/pack/*.bin,
// which src/components/living/scenes/pack.ts opens. Points are put in the order in which the triangles use them, each number is
// kept as its step from the one before, and the bytes of a kind lie together; then gzip finds little left to say.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

const TO = 'public/city/pack'; mkdirSync(TO, { recursive: true });
const TYPES = [Int8Array, Uint8Array, Int16Array, Uint16Array, Int32Array, Uint32Array];

/** One list of numbers, `c` to a point. `step`: real numbers, kept as so many of these steps. `index`: triangles, counted back from the newest point. */
function pack(list, c, { step = 0, index = false } = {}) {
    const n = list.length / c, type = step ? 6 : TYPES.findIndex(T => list instanceof T), ways = [];
    if (type < 0 || !Number.isInteger(n)) throw new Error('what is this list?');
    const whole = step ? Int32Array.from(list, v => Math.round(v / step)) : list;
    for (const way of index ? [2] : [0, 1]) {
        const code = new Uint32Array(list.length); let top = 0;
        for (let k = 0; k < c; k++) for (let i = 0; i < n; i++) {
            const v = whole[i * c + k];
            if (way === 2) { code[i] = top - v; if (code[i] > 1e9) throw new Error('points are not in order'); if (v === top) top++; }
            else { let d = way ? v - (i ? whole[(i - 1) * c + k] : 0) : v; code[k * n + i] = (d << 1) ^ (d >> 31); }
        }
        let wide = 1; for (const v of code) while (v >= 2 ** (8 * wide)) wide++;
        const out = Buffer.alloc(code.length * wide); for (let b = 0; b < wide; b++) for (let i = 0; i < code.length; i++) out[b * code.length + i] = code[i] >>> (8 * b) & 255;
        ways.push({ note: [type, c, n, way, wide, step], out, size: gzipSync(out, { level: 9 }).length });
    }
    return ways.sort((a, b) => a.size - b.size)[0];
}
/** Triangles so that each one touches the one before it, wherever that is possible. */
function walk(index) {
    const n = index.length / 3, edges = new Map(), key = (a, b) => a < b ? a * 1048576 + b : b * 1048576 + a, done = new Uint8Array(n), out = new index.constructor(index.length); let at = 0, next = 0;
    for (let t = 0; t < n; t++) for (let k = 0; k < 3; k++) { const e = key(index[t * 3 + k], index[t * 3 + (k + 1) % 3]), l = edges.get(e); if (l) l.push(t); else edges.set(e, [t]); }
    const queue = []; for (;;) {
        let t = -1; while (queue.length) { const q = queue.pop(); if (!done[q]) { t = q; break; } } if (t < 0) { while (next < n && done[next]) next++; if (next === n) return out; t = next; }
        done[t] = 1; for (let k = 0; k < 3; k++) { out[at++] = index[t * 3 + k]; for (const o of edges.get(key(index[t * 3 + k], index[t * 3 + (k + 1) % 3]))) if (!done[o]) queue.push(o); }
    }
}
/** Points in the order of their first use; those never used go. */
function order(index, lists) {
    index = walk(index);
    const to = new Map(), from = [], next = index.map(v => { let k = to.get(v); if (k === undefined) { to.set(v, k = from.length); from.push(v); } return k; });
    return [next, lists.map(([list, c]) => { const out = new list.constructor(from.length * c); from.forEach((v, i) => { for (let k = 0; k < c; k++) out[i * c + k] = list[v * c + k]; }); return [out, c]; })];
}
function write(name, meta, lists) {
    const packed = Object.entries(lists).sort(([a], [b]) => (a.split('.')[1] ?? '').localeCompare(b.split('.')[1] ?? '')).map(([key, args]) => [key, pack(...args)]), head = Buffer.from(JSON.stringify({ ...meta, lists: Object.fromEntries(packed.map(([key, p]) => [key, p.note])) })), long = Buffer.alloc(4); long.writeUInt32LE(head.length);
    const out = gzipSync(Buffer.concat([long, head, ...packed.map(([, p]) => p.out)]), { level: 9 }); writeFileSync(`${TO}/${name}.bin`, out); console.log(name.padEnd(8), (out.length / 1000).toFixed(0).padStart(6), 'kB');
}
const bytes = (text, T) => { const b = Buffer.from(text, 'base64'); return new T(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
/** Shapes as ride.py and people.py write them. */
function shapes(file, wanted) {
    const lists = {}; for (const [name, m] of Object.entries(file)) {
        if (!wanted(name)) continue; const KINDS = [['p', Int16Array, 3], ['n', Int8Array, 3], ['c', Uint8Array, 4], ['u', Uint16Array, 2], ['b', Uint8Array, 4], ['w', Uint8Array, 4]].filter(([k]) => m[k]);
        const [index, sorted] = order(bytes(m.i, Uint16Array), KINDS.map(([k, T, c]) => [bytes(m[k], T), c])); KINDS.forEach(([k], i) => { lists[`${name}.${k}`] = sorted[i]; }); lists[`${name}.i`] = [index, 1, { index: true }];
    }
    return lists;
}
const cars = JSON.parse(readFileSync('art/ride-models.json')), people = JSON.parse(readFileSync('art/ride-people.json')), { moves } = people;
write('cars', {}, shapes(cars, name => !name.startsWith('bus'))); write('buses', {}, shapes(cars, name => name.startsWith('bus'))); write('people', {}, shapes(people.shapes, name => !name.startsWith('near'))); write('near', {}, shapes(people.shapes, name => name.startsWith('near')));
{ const { data, ...rest } = moves, list = bytes(data, Uint16Array), rows = moves.rows, wide = list.length / rows, turned = new Uint16Array(list.length); for (let y = 0; y < rows; y++) for (let x = 0; x < wide; x++) turned[x * rows + y] = list[y * wide + x]; write('moves', rest, { turned: [turned, 1] }); }
