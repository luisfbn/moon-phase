// Ayudas visuales para explicar las fases: anillos, órbita, línea de visión, rayos de sol y las 8 fases.
import * as THREE from 'three';
import { MOON_RADIUS, ORBIT_SAMPLES, SIDEREAL_MONTH, SYNODIC_MONTH } from '../constants.js';
import { angleDiff, norm360 } from '../math.js';
import { moonPositionAt } from '../astro/ephemeris.js';
import { PHASES } from '../astro/phases.js';
import { orientTowardEarth } from './bodies.js';
import { makeLabel } from './labels.js';

const Z = new THREE.Vector3(0, 0, 1), Y = new THREE.Vector3(0, 1, 0);

/** Círculo unitario en el plano XY; se orienta con `faceToward`. */
export function createRing(color) {
  const pts = [];
  for (let i = 0; i <= 128; i++) { const a = (i / 128) * Math.PI * 2; pts.push(new THREE.Vector3(Math.cos(a), Math.sin(a), 0)); }
  return new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color }));
}

/** Coloca un anillo alrededor de la Luna, perpendicular a `normal` (borde del hemisferio que mira hacia ahí). */
export function placeRing(ring, center, radius, normal) {
  ring.position.copy(center);
  ring.scale.setScalar(radius);
  ring.quaternion.setFromUnitVectors(Z, normal);
}

/** Media cáscara translúcida que marca la mitad de la Luna visible desde la Tierra. */
export function createViewShell() {
  return new THREE.Mesh(
    new THREE.SphereGeometry(1, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0x4dd8ff, transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide }),
  );
}
export function placeShell(shell, center, radius, normal) {
  shell.position.copy(center);
  shell.scale.setScalar(radius);
  shell.quaternion.setFromUnitVectors(Y, normal);
}

/** Segmento de recta actualizable. */
export function createSegment(color, opacity = 0.9) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
  const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color, transparent: true, opacity }));
  line.setEnds = (a, b) => {
    const p = geo.attributes.position;
    p.setXYZ(0, a.x, a.y, a.z); p.setXYZ(1, b.x, b.y, b.z);
    p.needsUpdate = true; geo.computeBoundingSphere();
  };
  return line;
}

/** Órbita lunar real (incluye su inclinación y excentricidad), muestreada ±medio mes sidéreo. */
export class OrbitPath {
  constructor() {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array((ORBIT_SAMPLES + 1) * 3), 3));
    this.line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0x7f9cc7, transparent: true, opacity: 0.55 }));
    this.cache = { time: -Infinity, scale: -1 };
  }
  /** Solo recalcula si cambió la fecha (>1 h) o la escala. */
  update(time, scale) {
    if (Math.abs(time - this.cache.time) < 3600000 && Math.abs(scale - this.cache.scale) < 1e-4) return;
    const arr = this.line.geometry.attributes.position.array;
    for (let i = 0; i <= ORBIT_SAMPLES; i++) {
      const p = moonPositionAt(time + (i / ORBIT_SAMPLES - 0.5) * SIDEREAL_MONTH * 86400000).multiplyScalar(scale);
      arr.set([p.x, p.y, p.z], i * 3);
    }
    this.line.geometry.attributes.position.needsUpdate = true;
    this.line.geometry.computeBoundingSphere();
    this.cache = { time, scale };
  }
}

/** Flechas paralelas que muestran de dónde llega la luz del Sol. */
export class SunRays {
  constructor(scene) {
    this.offsets = [[0, 0], [1, 0], [-1, 0], [0.5, 0.25], [-0.5, -0.25]];
    this.arrows = this.offsets.map(() => {
      const a = new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(), 1, 0xffcc4d, 1, 0.5);
      a.line.material.transparent = true; a.line.material.opacity = 0.55;
      a.cone.material.transparent = true; a.cone.material.opacity = 0.7;
      scene.add(a);
      return a;
    });
    this.label = makeLabel(scene, 'Luz del Sol →', 'sunl');
  }
  update(eph, orbitRadius) {
    const R = orbitRadius, toEarth = eph.sunDir.clone().negate();
    const side = new THREE.Vector3().crossVectors(eph.eclipticNorth, eph.sunDir).normalize();
    this.offsets.forEach(([a, b], i) => {
      const origin = eph.sunDir.clone().multiplyScalar(R * 1.7).addScaledVector(side, a * R * 0.7).addScaledVector(eph.eclipticNorth, b * R * 0.3);
      this.arrows[i].position.copy(origin);
      this.arrows[i].setDirection(toEarth);
      this.arrows[i].setLength(R * 0.45, R * 0.06, R * 0.035);
    });
    this.label.position.copy(eph.sunDir).multiplyScalar(R * 1.5).addScaledVector(eph.eclipticNorth, R * 0.35);
  }
  set visible(v) { this.arrows.forEach((a) => (a.visible = v)); this.label.visible = v; }
}

/** Las 8 fases del mes, cada Luna colocada donde estará cuando llegue a esa fase. */
export class PhaseGhosts {
  constructor(scene, makeMoon) {
    this.items = PHASES.map((p, k) => {
      const mesh = makeMoon();
      scene.add(mesh);
      return { k, mesh, label: makeLabel(scene, p.name, 'ghost'), pos: null };
    });
    this.cache = { time: -Infinity, scale: -1 };
  }
  update(time, eph, scale, moonRadius, visible) {
    if (Math.abs(time - this.cache.time) >= 3600000 || Math.abs(scale - this.cache.scale) >= 1e-4) {
      for (const g of this.items) {
        const days = (norm360(g.k * 45 - eph.elongation) / 360) * SYNODIC_MONTH;
        g.pos = moonPositionAt(time + days * 86400000).multiplyScalar(scale);
      }
      this.cache = { time, scale };
    }
    for (const g of this.items) {
      // se oculta la fase que coincide con la Luna actual para no encimarlas
      const show = visible && Math.abs(angleDiff(g.k * 45, eph.elongation)) > 18;
      g.mesh.visible = g.label.visible = show;
      if (!show) continue;
      g.mesh.position.copy(g.pos);
      g.mesh.scale.setScalar((moonRadius / MOON_RADIUS) * 0.85);
      orientTowardEarth(g.mesh, eph.eclipticNorth);
      g.label.position.copy(g.pos).addScaledVector(Y, moonRadius * 1.2);
    }
  }
  get meshes() { return this.items.map((g) => g.mesh); }
}
