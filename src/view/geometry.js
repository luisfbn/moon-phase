// Geometría de un frame: dónde está cada cosa en la escena según la hora, el lugar y la escala.
import {
  DEG, MOON_RADIUS, MOON_MEAN_DISTANCE, SUN_RENDER_DISTANCE, SUN_ANGULAR_RADIUS,
  SYMBOLIC_SUN, DIDACTIC, POV_HEIGHT,
} from '../constants.js';
import { lerp, logLerp } from '../math.js';
import { geoToLocal, rotateY, enuBasis, toAzAlt } from '../astro/coords.js';

/** Factores de escala para dibujar la Luna (0 = real, 1 = didáctica). */
export function displayScale(blend) {
  return { distance: lerp(1, DIDACTIC.distance, blend), size: lerp(1, DIDACTIC.size, blend) };
}

/**
 * @param state     estado de la app (lat, lon)
 * @param eph       resultado de ephemeris()
 * @param display   displayScale()
 * @param space     0 = vista desde la Tierra, 1 = vista espacial (controla el Sol simbólico)
 */
export function computeGeometry(state, eph, display, space) {
  const obsLocal = geoToLocal(state.lat, state.lon);
  const obsWorld = rotateY(obsLocal, eph.gmst * DEG);
  const basis = enuBasis(obsWorld);
  const povPos = obsWorld.clone().multiplyScalar(POV_HEIGHT);

  const moonReal = eph.moonDir.clone().multiplyScalar(eph.moonDistance);
  const moonPos = moonReal.clone().multiplyScalar(display.distance);
  const moonRadius = MOON_RADIUS * display.size;
  const orbitRadius = MOON_MEAN_DISTANCE * display.distance;

  // Sol: en tu vista, lejos y con su tamaño angular real; en el espacio, cerca y grande (simbólico).
  const realSunRadius = SUN_RENDER_DISTANCE * Math.tan(SUN_ANGULAR_RADIUS * DEG);
  const sunDistance = logLerp(SUN_RENDER_DISTANCE, orbitRadius * SYMBOLIC_SUN.distance, space);
  const sunRadius = lerp(realSunRadius, orbitRadius * SYMBOLIC_SUN.radius, space);
  const sunPos = eph.sunDir.clone().multiplyScalar(sunDistance);
  const sunReal = eph.sunDir.clone().multiplyScalar(eph.sunDistance);

  return {
    obsLocal, obsWorld, basis, povPos,
    moonReal, moonPos, moonRadius, orbitRadius,
    sunPos, sunRadius, realSunRadius, sunReal,
    moonSky: toAzAlt(moonReal.clone().sub(povPos), basis),
    sunSky: toAzAlt(eph.sunDir, basis),
  };
}
