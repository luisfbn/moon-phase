// Cámara principal: vista desde la Tierra (POV), vista espacial (OrbitControls) y la transición entre ambas.
import { Vector3 } from 'three';
import { MOON_MEAN_DISTANCE, TRANSITION_MS } from '../constants.js';
import { clamp, lerp, logLerp, easeInOutCubic } from '../math.js';
import { fromAzAlt } from '../astro/coords.js';

const WORLD_UP = new Vector3(0, 1, 0);

/** Pose desde la ubicación del observador mirando en la dirección (az, alt). */
export function povPose(geo, look) {
  const dir = fromAzAlt(look.az, look.alt, geo.basis);
  return { pos: geo.povPos.clone(), target: geo.povPos.clone().addScaledVector(dir, MOON_MEAN_DISTANCE), up: geo.basis.up.clone(), fov: look.fov };
}

/** Encuadre inicial del espacio: desde "arriba" de la eclíptica, con Tierra, órbita y Sol a la vista. */
export function defaultSpacePose(eph, orbitRadius) {
  const side = new Vector3().crossVectors(eph.eclipticNorth, eph.sunDir).normalize();
  const target = eph.sunDir.clone().multiplyScalar(orbitRadius * 1.15);
  const dir = eph.eclipticNorth.clone().multiplyScalar(0.8).addScaledVector(side, 0.6).normalize();
  return { pos: target.clone().addScaledVector(dir, orbitRadius * 3.6), target, up: WORLD_UP.clone(), fov: 45 };
}

/** Interpola dos poses; la distancia al centro de la Tierra se interpola en escala logarítmica. */
function blendPoses(a, b, u) {
  const e = easeInOutCubic(u);
  const r = logLerp(a.pos.length(), b.pos.length(), e);
  const dir = a.pos.clone().normalize().lerp(b.pos.clone().normalize(), e);
  if (dir.lengthSq() < 1e-8) dir.copy(b.pos);
  return {
    pos: dir.normalize().multiplyScalar(r),
    target: a.target.clone().lerp(b.target, e * e),
    up: a.up.clone().lerp(b.up, e).normalize(),
    fov: lerp(a.fov, b.fov, e),
  };
}

export class CameraRig {
  /** @param {{onModeChange?: (mode:string)=>void}} opts */
  constructor(camera, controls, { onModeChange } = {}) {
    this.camera = camera;
    this.controls = controls;
    this.onModeChange = onModeChange;
    this.mode = 'space'; // 'pov' | 'toSpace' | 'space' | 'toPov'
    this.tween = null;
    this.savedSpace = null;
  }

  get headingToSpace() { return this.mode === 'space' || this.mode === 'toSpace'; }

  startInSpace(eph, orbitRadius) {
    const pose = defaultSpacePose(eph, orbitRadius);
    this.#apply(pose);
    this.#enableOrbit(pose.target);
  }

  toggle() { this.headingToSpace ? this.toPov() : this.toSpace(); }

  toSpace() {
    if (this.headingToSpace) return;
    this.mode = 'toSpace';
    this.tween = { t0: performance.now() };
    this.onModeChange?.(this.mode);
  }

  toPov() {
    if (!this.headingToSpace) return;
    this.savedSpace = { pos: this.camera.position.clone(), target: this.controls.target.clone(), up: WORLD_UP.clone(), fov: this.camera.fov };
    this.mode = 'toPov';
    this.tween = { t0: performance.now(), from: this.savedSpace };
    this.controls.enabled = false;
    this.onModeChange?.(this.mode);
  }

  /** 0 = vista desde la Tierra, 1 = espacio (con easing). Sin efectos secundarios. */
  progress(now) {
    if (!this.tween) return this.mode === 'space' ? 1 : 0;
    const u = clamp((now - this.tween.t0) / TRANSITION_MS, 0, 1);
    return easeInOutCubic(this.mode === 'toPov' ? 1 - u : u);
  }

  /** Coloca la cámara para este frame. `spaceOrbitRadius` define el encuadre espacial por defecto. */
  update(now, geo, look, eph, spaceOrbitRadius) {
    if (this.mode === 'pov') return this.#apply(povPose(geo, look));
    if (!this.tween) return this.controls.update();

    const u = clamp((now - this.tween.t0) / TRANSITION_MS, 0, 1);
    const space = this.mode === 'toPov' ? this.tween.from : (this.savedSpace ?? defaultSpacePose(eph, spaceOrbitRadius));
    this.#apply(blendPoses(povPose(geo, look), space, this.mode === 'toPov' ? 1 - u : u));

    if (u >= 1) {
      this.tween = null;
      if (this.mode === 'toSpace') { this.mode = 'space'; this.#enableOrbit(space.target); }
      else this.mode = 'pov';
      this.onModeChange?.(this.mode);
    }
  }

  #enableOrbit(target) {
    this.camera.up.copy(WORLD_UP);
    this.controls.target.copy(target);
    this.controls.enabled = true;
    this.controls.update();
  }

  #apply(p) {
    const c = this.camera;
    c.position.copy(p.pos);
    c.up.copy(p.up);
    c.lookAt(p.target);
    if (c.fov !== p.fov) { c.fov = p.fov; c.updateProjectionMatrix(); }
  }
}
