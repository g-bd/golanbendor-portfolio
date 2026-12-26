/**
 * Which windows are lit at night, the same for the detailed streets and for the whole city. Homes of two or three windows
 * are awake or asleep together, some buildings are busier than others, lamps differ in warmth and strength, and here and
 * there a television. `far` (0..1) blends them into the glow of that building. Needs `hash(vec3)`; gives colour times light.
 */
export const LIT_WINDOWS = `
vec3 litWindows(vec2 cell, float number, float tower, float far) {
    float level = floor(cell.y), bay = floor(cell.x), busy = mix(0.55, 1.25, hash(vec3(number, 3.0, 7.0))) * mix(1.0, 0.72, tower), wide = 2.0 + floor(hash(vec3(number, level, 5.0)) * 2.0);
    vec3 at = vec3(floor((bay + floor(hash(vec3(level, number, 9.0)) * 3.0)) / wide), level, number); float home = hash(at), lamp = hash(at + 17.0), room = hash(vec3(bay, level, number + 31.0));
    float awake = step(home, 0.46 * busy), on = awake * step(room, 0.72), strength = mix(0.22, 1.15, lamp * lamp) * (0.75 + 0.5 * room);
    vec3 tone = lamp < 0.12 ? vec3(0.5, 0.68, 1.0) * 0.7 : mix(vec3(1.0, 0.58, 0.27), vec3(1.0, 0.8, 0.55), hash(at + 41.0));
    return mix(tone * on * strength, vec3(1.0, 0.68, 0.38) * 0.17 * busy, far);
}`;
