// Estado de la aplicación (lo que el usuario controla). La escena se deriva de aquí en cada frame.
import { DEFAULT_LOCATION } from './constants.js';
import { storage } from './storage.js';

export function createState() {
  const loc = storage.get('moon.loc', DEFAULT_LOCATION);
  return {
    time: Date.now(),          // instante simulado (ms UTC)
    playing: false,
    speed: 21600,              // segundos simulados por segundo real
    lat: loc.lat,
    lon: loc.lon,
    look: { az: 0, alt: 30, fov: 12 }, // dirección de la mirada en la vista desde la Tierra
    follow: true,              // la mirada sigue a la Luna
    options: { seeThrough: false, didactic: true, halves: true, ghosts: true },
    scaleBlend: 1,             // 0 = escala real, 1 = escala didáctica (se suaviza entre ambas)
  };
}
