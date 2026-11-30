import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';

/** Etiqueta HTML anclada a un punto 3D. `cls` agrega clases de estilo (ver .lbl en styles.css). */
export function makeLabel(scene, text, cls = '') {
  const el = document.createElement('div');
  el.className = `lbl ${cls}`.trim();
  el.textContent = text;
  const obj = new CSS2DObject(el);
  obj.setText = (t) => { if (el.textContent !== t) el.textContent = t; };
  scene.add(obj);
  return obj;
}
