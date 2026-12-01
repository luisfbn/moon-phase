# Moon 🌙 — Las fases de la Luna desde donde estás

Mapa interactivo en 3D (three.js) de la Tierra, la Luna y el Sol. Se puede ver la Luna desde
cualquier lugar de la Tierra y alejarse al espacio para entender **por qué** tiene fases.

## Uso rápido

- **Sin instalar nada:** abre `dist/index.html` con doble clic (todo va incrustado: JS, CSS y texturas).
- **Para desarrollar:**

  ```bash
  npm install
  npm run dev      # servidor con recarga en caliente (http://localhost:5173)
  npm run build    # genera dist/index.html autocontenido
  npm run preview  # sirve el build
  ```

## GitHub Pages

Versión en línea: **https://luisfbn.github.io/moon-phase/**

El workflow `.github/workflows/deploy-pages.yml` compila con Vite y publica `dist/` en cada push a `main`
(también se puede lanzar a mano desde la pestaña *Actions*). Configuración única en el repositorio:
**Settings → Pages → Build and deployment → Source: GitHub Actions**.

## Estructura

```
index.html                 Marcado de los paneles (sin lógica)
.github/workflows/         Despliegue a GitHub Pages
vite.config.js             Build a un solo archivo (vite-plugin-singlefile)
src/
  main.js                  Punto de entrada: conecta todo y corre el ciclo de animación
  state.js                 Estado que controla el usuario (hora, lugar, mirada, opciones)
  constants.js             Constantes físicas y de presentación, lugares predefinidos
  math.js, storage.js      Utilidades
  styles.css
  astro/                   Astronomía pura (sin DOM ni escena)
    ephemeris.js           Posición del Sol y la Luna (Meeus)
    coords.js              Geográficas ↔ escena ↔ cielo local (acimut/altura)
    riseSet.js             Salida y puesta de la Luna
    phases.js              Nombre de fase, % iluminado y textos explicativos
  view/
    geometry.js            Dónde va cada objeto en el frame actual (escala real / didáctica)
    cameraRig.js           Vista desde la Tierra, vista espacial y transición entre ambas
  scene/
    MoonScene.js           Arma, actualiza y dibuja la escena (+ vista "telescopio")
    bodies.js              Tierra, Luna, Sol, estrellas, luces
    guides.js              Anillos de las mitades, órbita, rayos de sol, las 8 fases
    labels.js, sky.js      Etiquetas HTML y color del cielo
  ui/
    controlPanel.js        Panel izquierdo (ubicación, tiempo, opciones)
    infoPanel.js           Panel derecho (fase, datos, explicación)
    viewInput.js           Arrastrar / rueda / doble clic
    collapsible.js, dom.js
  assets/textures/         Tierra y Luna (texturas de los ejemplos de three.js)
```

## Notas

- Marco de la escena: ecuatorial geocéntrico, 1 unidad = 1 radio terrestre; el eje Y apunta al polo norte.
- Precisión de las posiciones: ~0.01° (Sol) y ~0.05° (Luna), suficiente para fases y salida/puesta.
- En la vista espacial la Luna está más cerca y es más grande (escala didáctica, desactivable) y el Sol es
  representativo: su dirección es real, pero no su distancia ni su tamaño.
- La hora mostrada es la del navegador, aunque se elija otra ciudad.
- No simula eclipses (no hay sombras proyectadas).
