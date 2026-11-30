export const norm360 = (a) => ((a % 360) + 360) % 360;
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const easeInOutCubic = (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
/** Interpolación logarítmica: útil para distancias que cambian varios órdenes de magnitud. */
export const logLerp = (a, b, t) => Math.exp(lerp(Math.log(a), Math.log(b), t));
/** Acerca `cur` a `target` de forma suave e independiente del frame rate. */
export const approach = (cur, target, rate, dt) => cur + (target - cur) * Math.min(1, dt * rate);
/** Diferencia angular con signo en (-180, 180]. */
export const angleDiff = (a, b) => norm360(a - b + 180) - 180;
