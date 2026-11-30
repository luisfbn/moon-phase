// Salida y puesta de la Luna para un observador.
import { DEG, MOON_HORIZON_ALT } from '../constants.js';
import { clamp } from '../math.js';
import { ephemeris } from './ephemeris.js';
import { geoToLocal, rotateY } from './coords.js';

/** Altura topocéntrica de la Luna (grados) vista desde (lat, lon) en el instante `ms`. */
export function moonAltitudeAt(ms, lat, lon) {
  const e = ephemeris(ms);
  const observer = rotateY(geoToLocal(lat, lon), e.gmst * DEG);
  const topo = e.moonDir.multiplyScalar(e.moonDistance).sub(observer).normalize();
  return Math.asin(clamp(topo.dot(observer.normalize()), -1, 1)) / DEG;
}

/** Busca la próxima salida y puesta en las siguientes `hours` horas (null si no hay). */
export function nextMoonRiseSet(ms, lat, lon, { hours = 30, stepMinutes = 10 } = {}) {
  const step = stepMinutes * 60000;
  const f = (t) => moonAltitudeAt(t, lat, lon) - MOON_HORIZON_ALT;
  let rise = null, set = null;
  let prev = f(ms);

  for (let t = ms + step; t <= ms + hours * 3600000 && (rise === null || set === null); t += step) {
    const cur = f(t);
    if (Math.sign(cur) !== Math.sign(prev)) {
      const crossing = bisect(f, t - step, t, prev);
      if (cur > 0 && rise === null) rise = crossing;
      if (cur < 0 && set === null) set = crossing;
    }
    prev = cur;
  }
  return { rise, set };
}

function bisect(f, a, b, fa, iterations = 12) {
  for (let i = 0; i < iterations; i++) {
    const mid = (a + b) / 2, fm = f(mid);
    if (Math.sign(fm) === Math.sign(fa)) { a = mid; fa = fm; } else b = mid;
  }
  return b;
}
