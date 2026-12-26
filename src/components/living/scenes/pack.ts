// Opens the shapes that scripts/living/slim.mjs packed: how each list is kept is told there.
import { unpack } from './kit';

export type List = Int8Array | Uint8Array | Int16Array | Uint16Array | Int32Array | Uint32Array | Float32Array;
type Note = [type: number, wide: number, points: number, way: number, bytes: number, step: number];
const TYPES = [Int8Array, Uint8Array, Int16Array, Uint16Array, Int32Array, Uint32Array, Float32Array];

export async function open<Head = object>(name: string): Promise<{ head: Head; lists: Record<string, List> }> {
    const r = await fetch(`/city/pack/${name}.bin`); if (!r.ok) throw new Error(name); const file = new Uint8Array(await unpack(r)), long = new DataView(file.buffer).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(file.subarray(4, 4 + long))) as Head & { lists: Record<string, Note> }, lists: Record<string, List> = {}; let at = 4 + long;
    // A list is opened when somebody asks for it, so the work is spread and what nobody wants costs nothing.
    for (const [key, [type, wide, points, way, bytes, step]] of Object.entries(head.lists)) {
        const n = wide * points, from = at; at += n * bytes; let done: List | null = null;
        const decode = () => {
            // The same kinds of lists all the way: the browser makes much faster code of that.
            const code = new Int32Array(n), out = new Int32Array(n); let i = 0, last = 0; for (let b = 0; b < bytes; b++) { const plane = from + b * n, up = 8 * b; for (let k = 0; k < n; k++) code[k] |= file[plane + k] << up; }
            if (way === 2) for (; i < n; i++) { out[i] = last - code[i]; if (code[i] === 0) last++; }
            else for (let k = 0; k < wide; k++) { last = 0; for (let p = k; p < n; p += wide, i++) { const c = code[i], v = (c >>> 1) ^ -(c & 1); last = way ? last + v : v; out[p] = last; } }
            if (!step) return new TYPES[type](out); const real = new Float32Array(n); for (let k = 0; k < n; k++) real[k] = out[k] * step; return real;
        };
        Object.defineProperty(lists, key, { enumerable: true, get: () => done ??= decode() });
    }
    return { head, lists };
}
