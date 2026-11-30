// Ratón/táctil en la vista desde la Tierra (arrastrar = mirar, rueda = zoom) y doble clic en el espacio.
import { clamp, norm360 } from '../math.js';

const MIN_FOV = 0.3, MAX_FOV = 100, OVERSHOOT_TO_SPACE = 250;

/**
 * @param canvas
 * @param opts { state, isPov(), isSpace(), onStopFollow(), onZoomOutToSpace(), onPickPoint(clientX, clientY) }
 */
export function attachViewInput(canvas, { state, isPov, isSpace, onStopFollow, onZoomOutToSpace, onPickPoint }) {
  let drag = null, overshoot = 0;

  canvas.addEventListener('pointerdown', (e) => {
    if (!isPov()) return;
    drag = { x: e.clientX, y: e.clientY };
    canvas.setPointerCapture(e.pointerId);
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!drag || !isPov()) return;
    const k = state.look.fov / innerHeight; // grados por píxel
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (Math.abs(dx) + Math.abs(dy) > 2 && state.follow) onStopFollow();
    state.look.az = norm360(state.look.az - dx * k);
    state.look.alt = clamp(state.look.alt + dy * k, -89.9, 89.9);
    drag = { x: e.clientX, y: e.clientY };
  });

  addEventListener('pointerup', () => (drag = null));

  canvas.addEventListener('wheel', (e) => {
    if (!isPov()) return;
    e.preventDefault();
    state.look.fov = clamp(state.look.fov * Math.exp(e.deltaY * 0.0015), MIN_FOV, MAX_FOV);
    // al seguir alejando con el zoom al máximo, salimos al espacio
    if (state.look.fov >= MAX_FOV && e.deltaY > 0) {
      overshoot += e.deltaY;
      if (overshoot > OVERSHOOT_TO_SPACE) { overshoot = 0; onZoomOutToSpace(); }
    } else overshoot = 0;
  }, { passive: false });

  canvas.addEventListener('dblclick', (e) => { if (isSpace()) onPickPoint(e.clientX, e.clientY); });
}
