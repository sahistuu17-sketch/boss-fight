// Small helpers for things that move.
export const TAU = Math.PI * 2;
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mix = (a, b, x) => a + (b - a) * x, ease = x => 1 - (1 - x) ** 3, io = x => x * x * (3 - 2 * x);
export const spring = x => x <= 0 ? 0 : x >= 1 ? 1 : 1 - Math.cos(x * 7.5) * (1 - x) ** 2.2, noise = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
