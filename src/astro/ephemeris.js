// Posiciones del Sol y la Luna (algoritmos de Jean Meeus, "Astronomical Algorithms").
// Precisión: Sol ~0.01°, Luna ~0.05° — de sobra para ver fases y posiciones en el cielo.
//
// Marco de referencia: ecuatorial geocéntrico, convertido al sistema de three.js así:
//   (x, y, z) ecuatorial  ->  (x, z, -y)   (el eje Y de three.js apunta al polo norte celeste)
import { Vector3 } from 'three';
import { DEG, AU_KM, EARTH_RADIUS_KM } from '../constants.js';
import { norm360 } from '../math.js';

const J2000 = 2451545.0;
const julianDay = (ms) => ms / 86400000 + 2440587.5;

/** Longitud eclíptica geométrica del Sol (cap. 25). */
export function sunEcliptic(T) {
  const L0 = 280.46646 + 36000.76983 * T + 0.0003032 * T * T;
  const M = 357.52911 + 35999.05029 * T - 0.0001537 * T * T;
  const Mr = M * DEG;
  const C = (1.914602 - 0.004817 * T - 0.000014 * T * T) * Math.sin(Mr)
          + (0.019993 - 0.000101 * T) * Math.sin(2 * Mr)
          + 0.000289 * Math.sin(3 * Mr);
  const e = 0.016708634 - 0.000042037 * T;
  const v = (M + C) * DEG;
  const R = (1.000001018 * (1 - e * e)) / (1 + e * Math.cos(v));
  return { lon: norm360(L0 + C), lat: 0, distanceKm: R * AU_KM };
}

// Términos principales de las tablas 47.A y 47.B.
// [D, M, M', F, Σl (1e-6 °), Σr (m)]
const LON_DIST_TERMS = [
  [0, 0, 1, 0, 6288774, -20905355], [2, 0, -1, 0, 1274027, -3699111], [2, 0, 0, 0, 658314, -2955968],
  [0, 0, 2, 0, 213618, -569925], [0, 1, 0, 0, -185116, 48888], [0, 0, 0, 2, -114332, -3149],
  [2, 0, -2, 0, 58793, 246158], [2, -1, -1, 0, 57066, -152138], [2, 0, 1, 0, 53322, -170733],
  [2, -1, 0, 0, 45758, -204586], [0, 1, -1, 0, -40923, -129620], [1, 0, 0, 0, -34720, 108743],
  [0, 1, 1, 0, -30383, 104755], [2, 0, 0, -2, 15327, 10321], [0, 0, 1, 2, -12528, 0],
  [0, 0, 1, -2, 10980, 79661], [4, 0, -1, 0, 10675, -34782], [0, 0, 3, 0, 10034, -23210],
  [4, 0, -2, 0, 8548, -21636], [2, 1, -1, 0, -7888, 24208], [2, 1, 0, 0, -6766, 30824],
  [1, 0, -1, 0, -5163, -8379], [1, 1, 0, 0, 4987, -16675], [2, -1, 1, 0, 4036, -12831],
];
// [D, M, M', F, Σb (1e-6 °)]
const LAT_TERMS = [
  [0, 0, 0, 1, 5128122], [0, 0, 1, 1, 280602], [0, 0, 1, -1, 277693], [2, 0, 0, -1, 173237],
  [2, 0, -1, 1, 55413], [2, 0, -1, -1, 46271], [2, 0, 0, 1, 32573], [0, 0, 2, 1, 17198],
  [2, 0, 1, -1, 9266], [0, 0, 2, -1, 8822],
];

/** Coordenadas eclípticas geocéntricas de la Luna (cap. 47, serie truncada). */
export function moonEcliptic(T) {
  const Lp = 218.3164477 + 481267.88123421 * T;
  const D = 297.8501921 + 445267.1114034 * T;
  const M = 357.5291092 + 35999.0502909 * T;
  const Mp = 134.9633964 + 477198.8675055 * T;
  const F = 93.272095 + 483202.0175233 * T;
  const E = 1 - 0.002516 * T;
  const eFactor = (m) => (m === 0 ? 1 : Math.abs(m) === 1 ? E : E * E);

  let sl = 0, sr = 0, sb = 0;
  for (const [d, m, mp, f, l, r] of LON_DIST_TERMS) {
    const arg = (d * D + m * M + mp * Mp + f * F) * DEG;
    sl += l * eFactor(m) * Math.sin(arg);
    sr += r * eFactor(m) * Math.cos(arg);
  }
  for (const [d, m, mp, f, b] of LAT_TERMS) sb += b * Math.sin((d * D + m * M + mp * Mp + f * F) * DEG);

  return { lon: norm360(Lp + sl / 1e6), lat: sb / 1e6, distanceKm: 385000.56 + sr / 1000 };
}

/** Dirección unitaria (marco three.js) de un punto con coordenadas eclípticas. */
export function eclipticToThree(lonDeg, latDeg, obliquity, out = new Vector3()) {
  const l = lonDeg * DEG, b = latDeg * DEG;
  const x = Math.cos(b) * Math.cos(l), y = Math.cos(b) * Math.sin(l), z = Math.sin(b);
  const yEq = y * Math.cos(obliquity) - z * Math.sin(obliquity);
  const zEq = y * Math.sin(obliquity) + z * Math.cos(obliquity);
  return out.set(x, zEq, -yEq);
}

/**
 * Efemérides para un instante (ms desde 1970, UTC).
 * Distancias en radios terrestres; ángulos en grados.
 */
export function ephemeris(ms) {
  const d = julianDay(ms) - J2000;
  const T = d / 36525;
  const obliquity = (23.439291 - 0.0130042 * T) * DEG;
  const sun = sunEcliptic(T);
  const moon = moonEcliptic(T);
  return {
    sunDir: eclipticToThree(sun.lon, 0, obliquity),
    sunDistance: sun.distanceKm / EARTH_RADIUS_KM,
    moonDir: eclipticToThree(moon.lon, moon.lat, obliquity),
    moonDistance: moon.distanceKm / EARTH_RADIUS_KM,
    moonDistanceKm: moon.distanceKm,
    moonLat: moon.lat,
    /** Elongación en longitud eclíptica: 0 = nueva, 90 = cuarto creciente, 180 = llena, 270 = cuarto menguante. */
    elongation: norm360(moon.lon - sun.lon),
    /** Tiempo sidéreo medio de Greenwich: cuánto ha girado la Tierra. */
    gmst: norm360(280.46061837 + 360.98564736629 * d + 0.000387933 * T * T),
    eclipticNorth: eclipticToThree(0, 90, obliquity),
  };
}

/** Posición geocéntrica real de la Luna (radios terrestres) en un instante. */
export function moonPositionAt(ms) {
  const e = ephemeris(ms);
  return e.moonDir.multiplyScalar(e.moonDistance);
}
