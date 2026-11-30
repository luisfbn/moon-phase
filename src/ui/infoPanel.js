// Panel derecho: fase actual, datos y explicación de por qué se ve así.
import { PHASES, phaseIndex, illuminatedPercent, moonAgeDays, sunMoonSeparation, explainPhase } from '../astro/phases.js';
import { nextMoonRiseSet } from '../astro/riseSet.js';
import { cardinalName } from '../astro/coords.js';
import { $, formatLong, formatShort } from './dom.js';

export function createInfoPanel() {
  // La búsqueda de salida/puesta es costosa: se recalcula cada 10 min simulados o al cambiar de lugar.
  const riseSet = { key: '', at: 0, value: { rise: null, set: null } };
  function getRiseSet(state) {
    const key = `${Math.round(state.time / 600000)}|${state.lat}|${state.lon}`;
    if (key !== riseSet.key && performance.now() - riseSet.at > 300) {
      riseSet.key = key;
      riseSet.at = performance.now();
      riseSet.value = nextMoonRiseSet(state.time, state.lat, state.lon);
    }
    return riseSet.value;
  }

  return {
    update({ state, eph, geo, space, inPovMode }) {
      const illumination = illuminatedPercent(geo.sunReal, geo.moonReal);
      const index = phaseIndex(eph.elongation);
      const phase = PHASES[index];
      const { moonSky, sunSky } = geo;
      const rs = getRiseSet(state);

      $('phaseName').innerHTML = `<span class="emo">${phase.emoji}</span><span>${phase.name}</span>`;

      const rows = [
        ['Fecha', formatLong(state.time)],
        ['Iluminada', `${illumination.toFixed(1)} %`],
        ['Edad lunar', `${moonAgeDays(eph.elongation).toFixed(1)} días (de 29.5)`],
        ['Ángulo Sol–Tierra–Luna', `${sunMoonSeparation(eph.sunDir, eph.moonDir).toFixed(1)}°`],
        ['Luna en tu cielo', moonSky.alt > 0
          ? `${moonSky.alt.toFixed(1)}° de altura, hacia el ${cardinalName(moonSky.az)}`
          : `bajo el horizonte (${moonSky.alt.toFixed(0)}°)`],
        ['Sol en tu cielo', sunSky.alt > 0 ? `de día (${sunSky.alt.toFixed(0)}°)` : sunSky.alt > -12 ? 'crepúsculo' : 'de noche'],
        ['Próxima salida Luna', formatShort(rs.rise)],
        ['Próxima puesta Luna', formatShort(rs.set)],
        ['Distancia a la Luna', `${Math.round(eph.moonDistanceKm).toLocaleString('es-MX')} km`],
      ];
      $('kv').innerHTML = rows.map(([k, v]) => `<span>${k}</span><span>${v}</span>`).join('');

      const text = explainPhase({ index, elongation: eph.elongation, illumination, moonLat: eph.moonLat, observerLat: state.lat });
      const footer = space > 0.35
        ? `<div class="legend">
            <span><i class="sw" style="background:var(--sun)"></i>Borde de la mitad iluminada por el Sol</span>
            <span><i class="sw" style="background:var(--view)"></i>Borde de la mitad que ve la Tierra (y tu línea de visión)</span>
            <span>El Sol es representativo: en realidad está ~390 veces más lejos que la Luna y es ~110 veces más grande que la Tierra.</span>
            <span>Arrastra para girar · rueda para acercar · doble clic en la Tierra para moverte</span>
          </div>`
        : `<p style="color:var(--mut)">Arrastra para mirar alrededor y usa la rueda para hacer zoom. Si sigues alejando (o pulsas 🚀) saldrás al espacio para ver la geometría.</p>`;
      $('why').innerHTML = `<b>¿Por qué se ve así?</b>
        <p>El Sol <b>siempre</b> ilumina media Luna (la mitad que mira hacia él). Desde la Tierra vemos la mitad que mira hacia nosotros. La fase es la parte donde esas dos mitades se cruzan.</p>
        <p>${text.phase}</p><p style="color:var(--mut)">${text.hemisphere}</p>${footer}`;

      $('hint').textContent = inPovMode && moonSky.alt < 0 && !state.options.seeThrough
        ? 'La Luna está bajo tu horizonte ahora — activa “Ver a través del suelo” o adelanta el tiempo.'
        : '';
    },
  };
}
