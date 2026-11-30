// Cuerpos celestes: Tierra, Luna, Sol, estrellas y luces.
import * as THREE from 'three';
import { MOON_RADIUS, SUN_RENDER_DISTANCE, SUN_ANGULAR_RADIUS, DEG } from '../constants.js';
import earthUrl from '../assets/textures/earth_atmos_2048.jpg';
import moonUrl from '../assets/textures/moon_1024.jpg';

const loader = new THREE.TextureLoader();
function applyTexture(material, url) {
  loader.load(url, (tex) => {
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    material.map = tex;
    material.color.set(0xffffff);
    material.needsUpdate = true;
  });
}

export function createLights() {
  const sun = new THREE.DirectionalLight(0xffffff, 2.8);   // luz paralela del Sol
  const ambient = new THREE.AmbientLight(0xffffff, 0.045); // "luz cenicienta" para intuir la cara oscura
  return { sun, ambient };
}

export function createEarth() {
  const material = new THREE.MeshStandardMaterial({ color: 0x2f62b0, roughness: 1, metalness: 0 });
  applyTexture(material, earthUrl);
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 160, 80), material);
  mesh.name = 'earth';
  return mesh;
}

export function createAxis() {
  const geo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, -1.6, 0), new THREE.Vector3(0, 1.6, 0)]);
  return new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0x8899aa, transparent: true, opacity: 0.6 }));
}

export function createObserverMarker() {
  return new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), new THREE.MeshBasicMaterial({ color: 0xff4d4d }));
}

/** La Luna y las lunas "fantasma" comparten geometría y material. */
export function createMoonFactory() {
  const geometry = new THREE.SphereGeometry(MOON_RADIUS, 96, 48);
  const material = new THREE.MeshStandardMaterial({ color: 0xaaaaaa, roughness: 1, metalness: 0 });
  applyTexture(material, moonUrl);
  return () => new THREE.Mesh(geometry, material);
}

const _x = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3(), _m = new THREE.Matrix4();
/**
 * Rotación síncrona: la cara visible (longitud 0 de la textura, eje +X local) siempre apunta a la Tierra,
 * con el norte lunar aproximado al polo de la eclíptica.
 */
export function orientTowardEarth(mesh, eclipticNorth) {
  _x.copy(mesh.position).negate().normalize();
  _y.copy(eclipticNorth).addScaledVector(_x, -eclipticNorth.dot(_x)).normalize();
  _z.crossVectors(_x, _y);
  mesh.quaternion.setFromRotationMatrix(_m.makeBasis(_x, _y, _z));
}

export function createSun() {
  const baseRadius = SUN_RENDER_DISTANCE * Math.tan(SUN_ANGULAR_RADIUS * DEG);
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(baseRadius, 32, 16), new THREE.MeshBasicMaterial({ color: 0xfff1c0 }));
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTexture(), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true,
  }));
  return { mesh, glow, baseRadius };
}

function glowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, 'rgba(255,240,200,1)');
  gr.addColorStop(0.15, 'rgba(255,220,140,.55)');
  gr.addColorStop(0.45, 'rgba(255,180,80,.12)');
  gr.addColorStop(1, 'rgba(255,160,60,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Fondo de estrellas decorativo (posiciones aleatorias). */
export function createStars(count = 4000, radius = 200000) {
  const pos = new Float32Array(count * 3), col = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const u = Math.random() * 2 - 1, th = Math.random() * Math.PI * 2, r = Math.sqrt(1 - u * u);
    pos.set([r * Math.cos(th) * radius, u * radius, r * Math.sin(th) * radius], i * 3);
    const b = 0.4 + Math.pow(Math.random(), 3) * 0.6;
    col.set([b, b, b * (0.9 + Math.random() * 0.2)], i * 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return new THREE.Points(geo, new THREE.PointsMaterial({
    size: 1.6, sizeAttenuation: false, vertexColors: true, transparent: true, depthWrite: false,
  }));
}
