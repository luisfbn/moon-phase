// Punto de entrada: conecta estado, astronomía, escena, cámara e interfaz, y corre el ciclo de animación.
import './styles.css';
import { DIDACTIC, MOON_MEAN_DISTANCE } from './constants.js';
import { approach } from './math.js';
import { ephemeris } from './astro/ephemeris.js';
import { localToGeo, toAzAlt } from './astro/coords.js';
import { createState } from './state.js';
import { displayScale, computeGeometry } from './view/geometry.js';
import { CameraRig } from './view/cameraRig.js';
import { MoonScene } from './scene/MoonScene.js';
import { createControlPanel } from './ui/controlPanel.js';
import { createInfoPanel } from './ui/infoPanel.js';
import { setupCollapsibles } from './ui/collapsible.js';
import { attachViewInput } from './ui/viewInput.js';
import { $ } from './ui/dom.js';

const state = createState();
const view = new MoonScene($('app'), $('inset'));
const rig = new CameraRig(view.camera, view.controls, { onModeChange: (m) => panel.setMode(m) });

let latest = null; // geometría del último frame (para acciones de la UI)

const panel = createControlPanel(state, {
  toggleMode: () => rig.toggle(),
  lookAtMoon: () => { rig.toPov(); panel.setFollow(true); },
  lookAtSun: () => {
    rig.toPov();
    panel.setFollow(false);
    if (latest) Object.assign(state.look, toAzAlt(latest.eph.sunDir, latest.geo.basis));
  },
});
const info = createInfoPanel();
setupCollapsibles();

attachViewInput(view.renderer.domElement, {
  state,
  isPov: () => rig.mode === 'pov',
  isSpace: () => rig.mode === 'space',
  onStopFollow: () => panel.setFollow(false),
  onZoomOutToSpace: () => rig.toSpace(),
  onPickPoint: (x, y) => {
    const p = view.pickEarth(x, y);
    if (!p) return;
    const { lat, lon } = localToGeo(p);
    panel.setLocation(lat, lon, `${lat.toFixed(1)}°, ${lon.toFixed(1)}°`);
  },
});
addEventListener('resize', () => view.resize());

/** Radio orbital con el que se encuadra la vista espacial (depende de la escala elegida). */
const spaceOrbitRadius = () => MOON_MEAN_DISTANCE * (state.options.didactic ? DIDACTIC.distance : 1);

// Arranque en la vista espacial
rig.startInSpace(ephemeris(state.time), spaceOrbitRadius());
panel.setMode(rig.mode);

let lastFrame = performance.now(), lastInfo = 0;
function frame(now) {
  const dt = Math.min(0.1, (now - lastFrame) / 1000);
  lastFrame = now;
  if (state.playing) state.time += dt * 1000 * state.speed;

  const eph = ephemeris(state.time);
  const space = rig.progress(now);

  // Escala real en tu vista, didáctica (si está activa) en el espacio; durante la transición sigue a la cámara.
  const scaleTarget = state.options.didactic ? space : 0;
  state.scaleBlend = rig.tween ? scaleTarget : approach(state.scaleBlend, scaleTarget, 3, dt);
  const display = displayScale(state.scaleBlend);
  const geo = computeGeometry(state, eph, display, space);

  if (state.follow && rig.mode !== 'space') Object.assign(state.look, geo.moonSky);
  rig.update(now, geo, state.look, eph, spaceOrbitRadius());

  view.update({ time: state.time, eph, geo, display, space, options: state.options });
  view.render(geo);
  latest = { eph, geo };

  if (now - lastInfo > 200) {
    lastInfo = now;
    panel.syncTime();
    info.update({ state, eph, geo, space, inPovMode: rig.mode === 'pov' });
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
