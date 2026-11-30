// Color del cielo visto desde el suelo según la altura del Sol.
import { Color } from 'three';
import { clamp } from '../math.js';

const NIGHT = new Color(0x02040b), TWILIGHT = new Color(0x283c6b), DAY = new Color(0x5d9de0);
export const SPACE = new Color(0x000000);

/** @returns {{color: Color, dayness: number}} dayness: 0 = noche, 1 = pleno día */
export function skyColor(sunAltitude) {
  const dayness = clamp((sunAltitude + 6) / 12, 0, 1);
  const color = NIGHT.clone()
    .lerp(TWILIGHT, clamp((sunAltitude + 12) / 9, 0, 1))
    .lerp(DAY, dayness);
  return { color, dayness };
}
