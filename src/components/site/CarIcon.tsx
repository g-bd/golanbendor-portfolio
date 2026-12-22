// Top-down car used by the desktop road rail and the phone header line.
// Front (headlights) is at the bottom; the parent rotates it to drive sideways.
// Motion comes from two CSS vars on the parent (set by driveCar): --car-speed (0..1)
// stretches the beams and light trails, --car-pitch (-1..1) shifts the body over its
// wheels (squat on acceleration, nose-dip on braking) and springs back when it stops.
export default function CarIcon({ gradientId }: { gradientId: string }) {
    const id = (name: string) => `${gradientId}-${name}`;
    const url = (name: string) => `url(#${id(name)})`;
    return (
        <svg viewBox="0 0 26 50" aria-hidden="true">
            <defs>
                <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" style={{ stopColor: 'var(--car-light)', stopOpacity: 0.8 }} />
                    <stop offset="1" style={{ stopColor: 'var(--car-light)', stopOpacity: 0 }} />
                </linearGradient>
                <linearGradient id={id('trail')} x1="0" y1="1" x2="0" y2="0">
                    <stop offset="0" style={{ stopColor: 'var(--car-trail)', stopOpacity: 0.85 }} />
                    <stop offset="1" style={{ stopColor: 'var(--car-trail)', stopOpacity: 0 }} />
                </linearGradient>
            </defs>

            {/* Ground layer: stays put while the body pitches over it. */}
            <rect className="car-ground" x="2.5" y="3" width="21" height="45" rx="9" />
            <path className="car-trail" style={{ fill: url('trail') }} d="M6.4 3 H10.6 V-26 H6.4Z M15.4 3 H19.6 V-26 H15.4Z" />
            <path className="car-beam" style={{ fill: `url(#${gradientId})` }} d="M6.5 46 L1 72 L12.5 72 L10.5 46 Z M15.5 46 L13.5 72 L25 72 L19.5 46 Z" />
            {/* The body is a Blender render (scripts/living/car.py), one per theme; lamps stay live. */}
            <g className="car-chassis">
                <image className="car-render theme-only-dark" href="/city/car-dark.webp" x="-.3" y="-.6" width="26.6" height="51.2" />
                <image className="car-render theme-only-light" href="/city/car-light.webp" x="-.3" y="-.6" width="26.6" height="51.2" />
                <path className="car-brake" d="M7.4 3.9 Q13 3 18.6 3.9 L18.5 5 Q13 4.2 7.5 5Z" />
                <path className="car-headlight" d="M4.9 43 L8.2 44.7 L7.8 46 L4.7 44.3Z M21.1 43 L17.8 44.7 L18.2 46 L21.3 44.3Z" />
            </g>
        </svg>
    );
}

// Speed is normalised so a steady wheel scroll reads ~0.3 and a fling reads 1.
// Pitch is the change in speed: positive while slowing (nose dips toward the front).
export function driveCar(element: HTMLElement | null, step: number, previous: number) {
    if (!element) return;
    const speed = Math.min(1, Math.abs(step) / 0.6);
    const before = Math.min(1, Math.abs(previous) / 0.6);
    const pitch = Math.max(-1, Math.min(1, (before - speed) * 6));
    element.style.setProperty('--car-speed', speed.toFixed(3));
    element.style.setProperty('--car-pitch', pitch.toFixed(3));
}

// A U-turn swings out of the lane while the parent's CSS rotates the car, so it
// reads as a turn rather than a spin in place. `x`/`y` is the swing in screen pixels.
export function turnCar(element: Element | null | undefined, x: number, y: number) {
    const svg = element?.querySelector('svg');
    if (!svg?.animate) return;
    svg.animate([{ translate: '0 0' }, { translate: `${x}px ${y}px`, offset: 0.45 }, { translate: '0 0' }], { duration: 550, easing: 'ease-in-out' });
}
