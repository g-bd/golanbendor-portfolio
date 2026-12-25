import { RefObject, useEffect } from 'react';
import type { Signal } from './scenes/stage';

/** Calls back with the element's box and the viewport height on every scroll or resize frame. */
export function useSectionProgress(ref: RefObject<HTMLElement | null>, onChange: (box: DOMRect, viewport: number) => void) {
    useEffect(() => {
        let frame = 0;
        const update = () => { frame = 0; if (ref.current) onChange(ref.current.getBoundingClientRect(), window.innerHeight); };
        const queue = () => { if (!frame) frame = requestAnimationFrame(update); };
        update();
        window.addEventListener('scroll', queue, { passive: true }); window.addEventListener('resize', queue);
        return () => { cancelAnimationFrame(frame); window.removeEventListener('scroll', queue); window.removeEventListener('resize', queue); };
    }, [ref, onChange]);
}
export const between = (v: number, a: number, b: number) => Math.min(1, Math.max(0, (v - a) / (b - a)));

/** The channel from a section to its 3D scene. It changes every frame, so it is not React state. */
export const makeSignal = (): Signal & { set(progress: number): number; fire(): void; listen(to: Pick<Signal, 'label' | 'place' | 'tell' | 'arrive'>): void; look(at: number): void; rest(on: boolean): void } => ({
    progress: 0, spin: 0, action: 0, focus: -1,
    listen(to) { Object.assign(this, to); },
    look(at) { this.focus = at; },
    rest(on) { this.asleep = on; },
    set(progress: number) { this.progress = progress; return progress; },
    fire() { this.action++; },
});
