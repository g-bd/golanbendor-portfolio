// The one shared clock of the living city. The WebGL world, the hero timeline and the
// day readout all read and write it; it lives outside React so 60 updates a second
// never re-render the page. `time` is a quarter-hour position: 0 = 00:00, 95 = 23:45.
import type { View } from './cityEngine';
export interface RoadProbe { x: number; y: number; count: number; bin: number }

type Listener = () => void;
const listeners = new Set<Listener>();
const probeListeners = new Set<(probe: RoadProbe | null) => void>();

export const city = {
    time: 18,
    playing: true,
    /** Quarter hour chosen in chapter two. */
    choice: 32.01,
    ready: false,
    /** How the camera stood when the city was last drawn, for the chapter that takes its map over, and how far that chapter covers it (0…1). */
    view: null as View | null,
    covered: 0,
    cover(value: number) { if (value === city.covered) return; city.covered = value; window.dispatchEvent(new Event('city:cover')); },
    choose(bin: number) { city.choice = bin + .01; window.dispatchEvent(new Event('city:redraw')); },
    subscribe(listener: Listener) { listeners.add(listener); return () => { listeners.delete(listener); }; },
    onProbe(listener: (probe: RoadProbe | null) => void) { probeListeners.add(listener); return () => { probeListeners.delete(listener); }; },
    emit() { listeners.forEach(listener => listener()); },
    probe(value: RoadProbe | null) { probeListeners.forEach(listener => listener(value)); },
};

export const clock = (bin: number) => {
    const b = ((Math.floor(bin) % 96) + 96) % 96;
    return `${String(Math.floor(b / 4)).padStart(2, '0')}:${String((b % 4) * 15).padStart(2, '0')}`;
};
