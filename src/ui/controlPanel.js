// Panel izquierdo: ubicación, fecha/hora, reproducción y opciones de vista.
import { LOCATION_PRESETS } from '../constants.js';
import { clamp } from '../math.js';
import { storage } from '../storage.js';
import { $, toLocalInputValue, toast } from './dom.js';

const MODE_LABELS = {
  space: '🔭 Ver desde mi ubicación en la Tierra',
  toSpace: '🔭 Ver desde mi ubicación en la Tierra',
  pov: '🚀 Alejarme al espacio',
  toPov: '🚀 Alejarme al espacio',
};

/**
 * @param state
 * @param actions { toggleMode(), lookAtMoon(), lookAtSun() }
 */
export function createControlPanel(state, actions) {
  // --- Ubicación
  const preset = $('preset');
  preset.innerHTML = '<option value="">— Elige un lugar —</option>'
    + LOCATION_PRESETS.map((p, i) => `<option value="${i}">${p.name}</option>`).join('');

  function setLocation(lat, lon, name) {
    state.lat = clamp(+lat, -89.99, 89.99);
    state.lon = ((+lon + 540) % 360) - 180;
    $('lat').value = state.lat.toFixed(2);
    $('lon').value = state.lon.toFixed(2);
    const i = LOCATION_PRESETS.findIndex((p) => Math.abs(p.lat - state.lat) < 0.01 && Math.abs(p.lon - state.lon) < 0.01);
    preset.value = i >= 0 ? i : '';
    storage.set('moon.loc', { lat: state.lat, lon: state.lon });
    if (name) toast(`Ubicación: ${name}`);
  }

  preset.addEventListener('change', () => {
    const p = LOCATION_PRESETS[preset.value];
    if (p) setLocation(p.lat, p.lon, p.name);
  });
  const onLatLon = () => setLocation($('lat').value, $('lon').value);
  $('lat').addEventListener('change', onLatLon);
  $('lon').addEventListener('change', onLatLon);
  $('geoBtn').addEventListener('click', () => {
    if (!navigator.geolocation) return toast('Tu navegador no permite geolocalización');
    navigator.geolocation.getCurrentPosition(
      (p) => setLocation(p.coords.latitude, p.coords.longitude, 'tu ubicación real'),
      (e) => toast(`No se pudo obtener la ubicación (${e.message})`),
      { timeout: 10000 },
    );
  });
  setLocation(state.lat, state.lon);

  // --- Tiempo
  $('dt').addEventListener('change', () => {
    const v = new Date($('dt').value).getTime();
    if (Number.isFinite(v)) state.time = v;
  });
  document.querySelectorAll('[data-step]').forEach((b) =>
    b.addEventListener('click', () => (state.time += +b.dataset.step * 1000)));
  $('playBtn').addEventListener('click', () => {
    state.playing = !state.playing;
    $('playBtn').textContent = state.playing ? '⏸' : '▶';
  });
  $('speed').value = String(state.speed);
  $('speed').addEventListener('change', () => (state.speed = +$('speed').value));
  $('nowBtn').addEventListener('click', () => (state.time = Date.now()));

  // --- Opciones de vista
  for (const key of ['seeThrough', 'didactic', 'halves', 'ghosts']) {
    $(key).checked = state.options[key];
    $(key).addEventListener('change', () => (state.options[key] = $(key).checked));
  }
  $('follow').addEventListener('change', () => (state.follow = $('follow').checked));
  $('modeBtn').addEventListener('click', actions.toggleMode);
  $('lookMoon').addEventListener('click', actions.lookAtMoon);
  $('lookSun').addEventListener('click', actions.lookAtSun);

  return {
    setLocation,
    setFollow(on) { state.follow = on; $('follow').checked = on; },
    setMode(mode) { $('modeBtn').textContent = MODE_LABELS[mode]; },
    /** Refleja la hora simulada en el input (sin pisar lo que el usuario está escribiendo). */
    syncTime() { if (document.activeElement !== $('dt')) $('dt').value = toLocalInputValue(state.time); },
  };
}
