// Conversiones entre coordenadas geográficas, el marco de la escena y el cielo local (acimut/altura).
import { Vector3 } from 'three';
import { DEG } from '../constants.js';
import { clamp, norm360 } from '../math.js';

const POLE = new Vector3(0, 1, 0);

/**
 * Punto de la superficie en el marco fijo a la Tierra (antes de aplicar su rotación).
 * Coincide con el mapeo UV de THREE.SphereGeometry: longitud 0 en +X, 90°E en −Z.
 */
export function geoToLocal(latDeg, lonDeg, r = 1, out = new Vector3()) {
  const p = latDeg * DEG, l = lonDeg * DEG;
  return out.set(Math.cos(p) * Math.cos(l) * r, Math.sin(p) * r, -Math.cos(p) * Math.sin(l) * r);
}

export function localToGeo(v) {
  const p = v.clone().normalize();
  return { lat: Math.asin(clamp(p.y, -1, 1)) / DEG, lon: Math.atan2(-p.z, p.x) / DEG };
}

/** Rotación alrededor del eje polar (misma convención que Object3D.rotation.y). */
export function rotateY(v, angleRad, out = new Vector3()) {
  const c = Math.cos(angleRad), s = Math.sin(angleRad);
  return out.set(v.x * c + v.z * s, v.y, -v.x * s + v.z * c);
}

/** Base local Este-Norte-Arriba para un observador en `up` (vector desde el centro de la Tierra). */
export function enuBasis(up) {
  const u = up.clone().normalize();
  const east = new Vector3().crossVectors(POLE, u);
  if (east.lengthSq() < 1e-10) east.set(1, 0, 0); // en los polos el "este" es arbitrario
  east.normalize();
  const north = new Vector3().crossVectors(u, east).normalize();
  return { up: u, east, north };
}

/** Acimut (desde el norte, hacia el este) y altura en grados de una dirección. */
export function toAzAlt(dir, basis) {
  const v = dir.clone().normalize();
  return {
    alt: Math.asin(clamp(v.dot(basis.up), -1, 1)) / DEG,
    az: norm360(Math.atan2(v.dot(basis.east), v.dot(basis.north)) / DEG),
  };
}

export function fromAzAlt(azDeg, altDeg, basis, out = new Vector3()) {
  const a = azDeg * DEG, h = altDeg * DEG;
  return out
    .copy(basis.north).multiplyScalar(Math.cos(h) * Math.cos(a))
    .addScaledVector(basis.east, Math.cos(h) * Math.sin(a))
    .addScaledVector(basis.up, Math.sin(h));
}

const CARDINALS = ['norte', 'noreste', 'este', 'sureste', 'sur', 'suroeste', 'oeste', 'noroeste'];
export const cardinalName = (az) => CARDINALS[Math.round(norm360(az) / 45) % 8];
