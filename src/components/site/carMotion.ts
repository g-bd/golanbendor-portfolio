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
