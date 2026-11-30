// Constantes físicas y de presentación.
// Unidad de distancia en toda la escena: 1 = radio ecuatorial terrestre.

export const DEG = Math.PI / 180;

export const EARTH_RADIUS_KM = 6378.14;
export const AU_KM = 149597870.7;
export const MOON_RADIUS = 1737.4 / EARTH_RADIUS_KM;
export const MOON_MEAN_DISTANCE = 60.3;          // radios terrestres
export const SYNODIC_MONTH = 29.530588853;       // días (de luna nueva a luna nueva)
export const SIDEREAL_MONTH = 27.321661;         // días (una vuelta respecto a las estrellas)
export const SUN_ANGULAR_RADIUS = 0.2666;        // grados
export const MOON_HORIZON_ALT = -0.83;           // altura de salida/puesta (refracción + semidiámetro)

// Presentación
export const SUN_RENDER_DISTANCE = 2500;         // el Sol "real" se dibuja aquí con su tamaño angular real
export const DIDACTIC = { distance: 0.3, size: 3 }; // Luna más cerca y más grande en la vista espacial
export const SYMBOLIC_SUN = { distance: 2.4, radius: 0.2 }; // en múltiplos del radio orbital mostrado
export const POV_HEIGHT = 1.0001;                // ~640 m sobre el suelo
export const TRANSITION_MS = 3200;
export const ORBIT_SAMPLES = 240;

export const LOCATION_PRESETS = [
  { name: 'Monterrey, México', lat: 25.6866, lon: -100.3161 },
  { name: 'Ciudad de México', lat: 19.4326, lon: -99.1332 },
  { name: 'Cancún, México', lat: 21.1619, lon: -86.8515 },
  { name: 'Quito, Ecuador (ecuador)', lat: -0.1807, lon: -78.4678 },
  { name: 'Buenos Aires, Argentina', lat: -34.6037, lon: -58.3816 },
  { name: 'Madrid, España', lat: 40.4168, lon: -3.7038 },
  { name: 'Reikiavik, Islandia', lat: 64.1466, lon: -21.9426 },
  { name: 'Sídney, Australia', lat: -33.8688, lon: 151.2093 },
  { name: 'Tokio, Japón', lat: 35.6762, lon: 139.6503 },
  { name: 'Polo Norte', lat: 89.99, lon: 0 },
];
export const DEFAULT_LOCATION = LOCATION_PRESETS[0];
