// Nombre de la fase, iluminación y textos que explican por qué se ve así.
import { DEG, SYNODIC_MONTH } from '../constants.js';
import { clamp } from '../math.js';

export const PHASES = [
  { name: 'Luna nueva', emoji: '🌑' },
  { name: 'Creciente', emoji: '🌒' },
  { name: 'Cuarto creciente', emoji: '🌓' },
  { name: 'Gibosa creciente', emoji: '🌔' },
  { name: 'Luna llena', emoji: '🌕' },
  { name: 'Gibosa menguante', emoji: '🌖' },
  { name: 'Cuarto menguante', emoji: '🌗' },
  { name: 'Menguante', emoji: '🌘' },
];

/** Las fases "instantáneas" (nueva, cuartos, llena) se muestran dentro de ±8° de elongación. */
export function phaseIndex(elongation) {
  const e = elongation;
  if (e < 8 || e > 352) return 0;
  if (Math.abs(e - 90) < 8) return 2;
  if (Math.abs(e - 180) < 8) return 4;
  if (Math.abs(e - 270) < 8) return 6;
  return e < 90 ? 1 : e < 180 ? 3 : e < 270 ? 5 : 7;
}

/** % iluminado del disco, a partir del ángulo de fase (Sol–Luna–Tierra). */
export function illuminatedPercent(sunPos, moonPos) {
  const toSun = sunPos.clone().sub(moonPos).normalize();
  const toEarth = moonPos.clone().negate().normalize();
  return ((1 + toSun.dot(toEarth)) / 2) * 100;
}

export const moonAgeDays = (elongation) => (elongation / 360) * SYNODIC_MONTH;

/** Ángulo Sol–Tierra–Luna en grados. */
export const sunMoonSeparation = (sunDir, moonDir) => Math.acos(clamp(sunDir.dot(moonDir), -1, 1)) / DEG;

export function explainPhase({ index, elongation, illumination, moonLat, observerLat }) {
  const e = elongation.toFixed(0), pct = illumination.toFixed(0);
  const texts = [
    `La Luna está casi en la misma dirección que el Sol. Su mitad iluminada mira <b>hacia el otro lado</b>, así que desde la Tierra vemos la mitad oscura. Además sale y se pone junto con el Sol, oculta en su brillo.`,
    `La Luna avanzó ${e}° al este del Sol en su órbita. De la mitad que mira hacia nosotros solo un borde está iluminado: una delgada "uña" del lado donde está el Sol. Se ve al atardecer, poco después de la puesta del Sol.`,
    `Sol, Tierra y Luna forman un ángulo recto: vemos exactamente la mitad de la mitad iluminada. Es visible por la tarde y la primera mitad de la noche.`,
    `La Luna ya pasó el cuarto: vemos más de la mitad de su cara iluminada (${pct}%). Sale por la tarde y se ve casi toda la noche.`,
    `La Tierra está entre el Sol y la Luna: la mitad iluminada mira directo hacia nosotros, por eso la vemos completa. Sale cuando el Sol se pone. No hay eclipse cada mes porque la órbita lunar está inclinada ~5°: hoy la Luna pasa ${Math.abs(moonLat).toFixed(1)}° ${moonLat >= 0 ? 'al norte' : 'al sur'} de la línea Sol–Tierra.`,
    `Pasada la llena, la parte iluminada empieza a girar fuera de nuestra vista (${pct}% iluminada). Sale ya entrada la noche y se ve hasta la mañana.`,
    `De nuevo un ángulo recto, pero del otro lado: vemos la otra mitad iluminada. Sale a medianoche y se ve en el cielo de la mañana.`,
    `La Luna se acerca otra vez a la dirección del Sol: solo vemos un borde fino. Se ve de madrugada, antes del amanecer.`,
  ];
  const waxing = elongation < 180;
  const hemisphere = observerLat >= 0
    ? `Desde el hemisferio norte, la parte iluminada ${waxing ? 'crece del lado derecho' : 'se queda del lado izquierdo'}.`
    : `Desde el hemisferio sur la ves "de cabeza" respecto al norte: la parte iluminada ${waxing ? 'crece del lado izquierdo' : 'se queda del lado derecho'}.`;
  return { phase: texts[index], hemisphere };
}
