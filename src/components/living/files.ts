// Files that a scene will need, asked for before the scene itself exists. Nothing here needs three.js, so a page can start
// the downloads long before it opens a scene.
const early = new Map<string, Promise<Blob>>(), taken = new Set<string>();
const ask = async (url: string, priority: 'low' | 'auto') => { const r = await fetch(url, { priority }); if (!r.ok) throw new Error(url); return r.blob(); };

/** One file. If it is on its way already, that download is used. */
export function file(url: string): Promise<Blob> {
    const ready = early.get(url); early.delete(url); taken.add(url);
    return ready ? ready.catch(() => ask(url, 'auto')) : ask(url, 'auto');
}
export const json = async <T,>(url: string) => JSON.parse(await (await file(url)).text()) as T;

/** Has these files brought here while nothing more urgent is going on. */
export async function ahead(urls: string[]) {
    await Promise.all(urls.map(url => {
        if (taken.has(url)) return null;
        let on = early.get(url); if (!on) { on = ask(url, 'low'); on.catch(() => early.delete(url)); early.set(url, on); }
        return on.catch(() => null);
    }));
}
/** Whether the visitor's connection can carry what they have not asked for yet. */
export const roomy = () => { const c = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection; return !c?.saveData && !/2g|3g/.test(c?.effectiveType ?? ''); };
/** Everything the Tel Aviv chapter shows first. */
export const FLEET = ['/shared.json', '/ride.json', '/streets.json', '/city-morphs.json', '/city/city.json', '/city/city.bin', '/city/city-ground-sm.webp', '/city/city-glow.webp', '/city/facades.webp', '/city/facades-relief.webp', '/city/facades-night.webp', '/city/streets-light.webp',
    '/city/pack/cars.bin', '/city/pack/people.bin', '/city/pack/moves.bin', '/ride-people-sm.webp', '/ride-people-n-sm.webp', '/city/car.glb', '/city/car-map.webp', '/city/car-orm.webp'];
