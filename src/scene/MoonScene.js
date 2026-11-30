// Ensambla la escena 3D, la actualiza con la geometría de cada frame y la dibuja
// (vista principal + "telescopio" que siempre muestra la Luna desde tu ubicación).
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer } from 'three/addons/renderers/CSS2DRenderer.js';
import { DEG } from '../constants.js';
import { clamp, lerp } from '../math.js';
import { fromAzAlt } from '../astro/coords.js';
import {
  createLights, createEarth, createAxis, createObserverMarker, createMoonFactory, orientTowardEarth, createSun, createStars,
} from './bodies.js';
import { createRing, placeRing, createViewShell, placeShell, createSegment, OrbitPath, SunRays, PhaseGhosts } from './guides.js';
import { makeLabel } from './labels.js';
import { skyColor, SPACE } from './sky.js';

const CARDINALS = [['N', 0], ['NE', 45], ['E', 90], ['SE', 135], ['S', 180], ['SO', 225], ['O', 270], ['NO', 315]];

export class MoonScene {
  constructor(container, insetElement) {
    this.insetElement = insetElement;
    this.#createRenderers(container);
    this.#createObjects();
  }

  #createRenderers(container) {
    const r = (this.renderer = new THREE.WebGLRenderer({ antialias: true, logarithmicDepthBuffer: true }));
    r.setPixelRatio(Math.min(devicePixelRatio, 2));
    r.setSize(innerWidth, innerHeight);
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.autoClear = false; // limpiamos a mano: hay dos vistas por frame
    container.appendChild(r.domElement);

    this.labelRenderer = new CSS2DRenderer();
    this.labelRenderer.setSize(innerWidth, innerHeight);
    Object.assign(this.labelRenderer.domElement.style, { position: 'absolute', top: '0', left: '0', pointerEvents: 'none' });
    container.appendChild(this.labelRenderer.domElement);

    this.camera = new THREE.PerspectiveCamera(45, innerWidth / innerHeight, 1e-5, 2e6);
    this.insetCamera = new THREE.PerspectiveCamera(2, 1, 1e-5, 2e6);
    this.controls = new OrbitControls(this.camera, r.domElement);
    Object.assign(this.controls, { enableDamping: true, minDistance: 1.6, maxDistance: 4000, enabled: false });
  }

  #createObjects() {
    const s = (this.scene = new THREE.Scene());
    const lights = createLights();
    this.sunLight = lights.sun;
    s.add(lights.sun, lights.sun.target, lights.ambient);

    this.earth = createEarth();
    this.axis = createAxis();
    this.marker = createObserverMarker();
    this.earth.add(this.marker);
    s.add(this.earth, this.axis);

    const makeMoon = createMoonFactory();
    this.moon = makeMoon();
    s.add(this.moon);

    this.sun = createSun();
    s.add(this.sun.mesh, this.sun.glow);
    this.stars = createStars();
    s.add(this.stars);

    this.litRing = createRing(0xffcc4d);   // borde de la mitad iluminada por el Sol
    this.viewRing = createRing(0x4dd8ff);  // borde de la mitad que ve la Tierra
    this.viewShell = createViewShell();
    this.lineOfSight = createSegment(0x4dd8ff);
    this.orbit = new OrbitPath();
    s.add(this.litRing, this.viewRing, this.viewShell, this.lineOfSight, this.orbit.line);
    this.rays = new SunRays(s);
    this.ghosts = new PhaseGhosts(s, makeMoon);

    this.labels = {
      moon: makeLabel(s, 'Luna'),
      sun: makeLabel(s, '☀️ Sol', 'sunl'),
      earth: makeLabel(s, 'Tierra'),
      me: makeLabel(s, '📍 Tú', 'me'),
      cardinals: CARDINALS.map(([t, az]) => ({ az, obj: makeLabel(s, t, 'card-dir') })),
    };
  }

  /**
   * @param f { time, eph, geo, display, space (0..1), options }
   */
  update({ time, eph, geo, display, space, options }) {
    const inSpace = space > 0.35;

    // Tierra y luz
    this.earth.rotation.y = eph.gmst * DEG;
    this.earth.updateMatrixWorld(true);
    this.sunLight.position.copy(eph.sunDir).multiplyScalar(100);

    // Sol (real en tu vista, simbólico en el espacio)
    this.sun.mesh.position.copy(geo.sunPos);
    this.sun.mesh.scale.setScalar(geo.sunRadius / this.sun.baseRadius);
    this.sun.glow.position.copy(geo.sunPos);
    this.sun.glow.scale.setScalar(lerp(geo.realSunRadius * 47, geo.sunRadius * 7, space));

    // Luna y sus mitades
    this.moon.position.copy(geo.moonPos);
    this.moon.scale.setScalar(display.size);
    orientTowardEarth(this.moon, eph.eclipticNorth);
    const ringR = geo.moonRadius * 1.015;
    const toSun = geo.sunPos.clone().sub(geo.moonPos).normalize();
    const toEarth = geo.moonPos.clone().negate().normalize();
    placeRing(this.litRing, geo.moonPos, ringR, toSun);
    placeRing(this.viewRing, geo.moonPos, ringR, toEarth);
    placeShell(this.viewShell, geo.moonPos, ringR * 1.01, toEarth);

    // Guías
    this.orbit.update(time, display.distance);
    this.ghosts.update(time, eph, display.distance, geo.moonRadius, inSpace && options.ghosts);
    this.lineOfSight.setEnds(geo.obsWorld, geo.moonPos);
    this.rays.update(eph, geo.orbitRadius);

    // Marcador del observador: tamaño según la distancia de la cámara
    this.marker.position.copy(geo.obsLocal);
    this.marker.scale.setScalar(clamp(this.camera.position.distanceTo(geo.obsWorld) * 0.006, 0.005, 0.12));

    // Visibilidad por modo
    this.marker.visible = this.labels.me.visible = space > 0.12;
    this.orbit.line.visible = this.lineOfSight.visible = this.axis.visible = inSpace;
    this.rays.visible = inSpace;
    this.labels.earth.visible = this.labels.sun.visible = inSpace;
    this.litRing.visible = this.viewRing.visible = this.viewShell.visible = inSpace && options.halves;
    this.#setEarthSeeThrough(options.seeThrough && space < 0.5);

    // Etiquetas
    const L = this.labels;
    const onGround = space < 0.05;
    L.moon.position.copy(geo.moonPos).addScaledVector(this.camera.up, geo.moonRadius * 1.3);
    L.moon.setText(onGround && geo.moonSky.alt < 0 ? 'Luna (bajo el horizonte)' : 'Luna');
    L.sun.position.copy(geo.sunPos).addScaledVector(this.camera.up, geo.sunRadius * 1.5 * space);
    L.sun.setText(onGround ? '☀️ Sol' : '☀️ Sol (representativo, no a escala)');
    L.earth.position.set(0, 1.25, 0);
    L.me.position.copy(geo.obsWorld).multiplyScalar(1.02);
    for (const c of L.cardinals) {
      c.obj.visible = onGround;
      c.obj.position.copy(geo.povPos).addScaledVector(fromAzAlt(c.az, 0.3, geo.basis), 0.02);
    }

    // Cielo
    this.sky = skyColor(geo.sunSky.alt);
    this.background = this.sky.color.clone().lerp(SPACE, space);
    this.stars.material.opacity = 1 - this.sky.dayness * (1 - space);
  }

  #setEarthSeeThrough(on) {
    const m = this.earth.material;
    if (m.transparent === on) return;
    Object.assign(m, { transparent: on, opacity: on ? 0.3 : 1, depthWrite: !on });
    m.needsUpdate = true;
  }

  render(geo) {
    const r = this.renderer;
    r.setScissorTest(false);
    r.setViewport(0, 0, innerWidth, innerHeight);
    r.setClearColor(this.background);
    r.clear();
    r.render(this.scene, this.camera);
    this.labelRenderer.render(this.scene, this.camera);
    this.#renderTelescope(geo);
  }

  /** Vista "telescopio": desde tu ubicación, encuadrando la Luna, con la Tierra oculta. */
  #renderTelescope(geo) {
    const rect = this.insetElement.getBoundingClientRect();
    if (rect.width === 0) return;
    const r = this.renderer, cam = this.insetCamera;
    const hidden = [this.earth, this.sun.mesh, this.sun.glow, this.orbit.line, this.lineOfSight, this.axis,
      this.litRing, this.viewRing, this.viewShell, ...this.rays.arrows, ...this.ghosts.meshes];
    const was = hidden.map((o) => o.visible);
    hidden.forEach((o) => (o.visible = false));

    const eye = geo.obsWorld.clone().multiplyScalar(1.0001);
    cam.position.copy(eye);
    cam.up.copy(geo.basis.up);   // misma orientación que ve el observador
    cam.lookAt(geo.moonPos);
    cam.fov = (2 * Math.atan(geo.moonRadius / eye.distanceTo(geo.moonPos)) / DEG) * 2.6;
    cam.aspect = rect.width / rect.height;
    cam.updateProjectionMatrix();

    const aboveHorizon = geo.moonSky.alt > 0;
    const starOpacity = this.stars.material.opacity;
    this.stars.material.opacity = aboveHorizon ? 1 - this.sky.dayness : 1;
    const y = innerHeight - rect.bottom;
    r.setScissorTest(true);
    r.setScissor(rect.left, y, rect.width, rect.height);
    r.setViewport(rect.left, y, rect.width, rect.height);
    r.setClearColor(aboveHorizon ? this.sky.color : new THREE.Color(0x05060a));
    r.clear();
    r.render(this.scene, cam);

    this.stars.material.opacity = starOpacity;
    hidden.forEach((o, i) => (o.visible = was[i]));
  }

  resize() {
    this.camera.aspect = innerWidth / innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(innerWidth, innerHeight);
    this.labelRenderer.setSize(innerWidth, innerHeight);
  }

  /** Punto de la Tierra bajo el cursor (o null). */
  pickEarth(clientX, clientY) {
    const rc = new THREE.Raycaster();
    rc.setFromCamera(new THREE.Vector2((clientX / innerWidth) * 2 - 1, -(clientY / innerHeight) * 2 + 1), this.camera);
    const hit = rc.intersectObject(this.earth, false)[0];
    return hit ? this.earth.worldToLocal(hit.point.clone()) : null;
  }
}

