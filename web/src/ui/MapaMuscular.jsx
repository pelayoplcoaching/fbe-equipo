import { useId } from 'preact/hooks';
import { num, NOMBRE_GRUPO, GRUPOS } from '../logica/calculos.js';

// Mapa muscular: una figura de frente y otra de espalda con cada grupo coloreado según sus series
// (el principal de cada ejercicio cuenta 1 y los secundarios, media). Dibujo propio y esquemático.

export const NIVELES = [[0, 'Sin series'], [1, '1 a 4'], [2, '5 a 9'], [3, '10 a 14'], [4, '15 o más']];
export const nivelSeries = (n) => (!(n > 0) ? 0 : n < 5 ? 1 : n < 10 ? 2 : n < 15 ? 3 : 4);

// Mitad izquierda de cada figura (la derecha es su reflejo)
const NEUTRO_COMUN = [
  'M45 24 L55 24 L56 31 L44 31 Z',                                   // cuello
  'M15.5 98 a3.6 4.6 0 1 0 7.2 0 a3.6 4.6 0 1 0 -7.2 0',               // mano
  'M37 154 a5 4 0 1 0 10 0 a5 4 0 1 0 -10 0',                          // rodilla
  'M36 192 a5.2 3 0 1 0 10.4 0 a5.2 3 0 1 0 -10.4 0',                  // pie
];
const TRONCO = 'M36 32 L64 32 Q72 40 68 60 Q64 78 62 92 Q64 100 62 106 L38 106 Q36 100 38 92 Q36 78 32 60 Q28 40 36 32 Z';
const DELTOIDES = 'M21 39 a8 8 0 1 0 16 0 a8 8 0 1 0 -16 0';
// (biblioteca 2) el antebrazo ya no es neutro: cuenta sus series
const ANTEBRAZO = 'M20 72 Q16 84 17 94 L22.5 94 Q26 84 27 73 Z';
const BRAZO = 'M24 50 Q19 60 20 70 Q23 73.5 27 71.5 Q30 61 30.5 51 Q27 48 24 50 Z';

const DELANTE = {
  neutro: [...NEUTRO_COMUN, 'M37.5 158 Q37 172 39 188 L45 188 Q47 172 46.5 158 Z'],
  musculos: [
    ['deltoides', DELTOIDES],
    ['pectoral', 'M49.2 34 L37 34 Q32 37 32 45 Q36 53 49.2 52 Z'],
    ['biceps', BRAZO],
    ['antebrazo', ANTEBRAZO],
    ['cuadriceps', 'M38 107 Q34 126 37 149 Q42 152 47.5 149 Q50 128 49.2 107 Z'],
    ['aductores', 'M49.4 108 L49.4 134 Q46.6 124 45.4 108 Z'],
  ],
  centro: [['abdominales', 'M41.5 54 h17 v34 a5 5 0 0 1 -5 5 h-7 a5 5 0 0 1 -5 -5 Z']],
};
const DETRAS = {
  neutro: [...NEUTRO_COMUN, 'M38.5 178 L46 178 L45 188 L39.5 188 Z'],
  musculos: [
    ['deltoides', DELTOIDES],
    ['triceps', BRAZO],
    ['antebrazo', ANTEBRAZO],
    ['gluteo', 'M38.5 94 Q36 104 40 110.5 Q46 113.5 49.6 108.5 L49.6 94 Z'],
    ['isquiotibiales', 'M38 113 Q35 131 38 149 Q42 152 47.5 149 Q49.5 131 49.2 113.5 Z'],
    ['gemelo', 'M37.5 158 Q35 168 38 177.5 Q42 180.5 46 177 Q48 167 46.5 158 Z'],
  ],
  centro: [['espalda', 'M50 31 L38 33 Q31 38 33 52 Q36 70 44 82 L50 87 L56 82 Q64 70 67 52 Q69 38 62 33 Z'],
    ['lumbares', 'M44.5 84 L50 88.5 L55.5 84 L57 93 L43 93 Z']],
};

// (belleza 163) relieve: cada músculo y cada parte del cuerpo, con su degradado de arriba (más claro) abajo (su color);
// dg: el principio de los id de los degradados de ese mapa (los pone MapaMuscular)
function Figura({ partes, series, nivel = nivelSeries, unidad = 'series', dg, titulos = true }) {
  const musc = (g, d, k) => (
    <path key={k} class={`musculo m${nivel(series[g])}`} data-g={g} d={d} style={`fill:url(#${dg}-${nivel(series[g])})`}>
      {titulos && <title>{NOMBRE_GRUPO[g]}: {num(series[g] || 0)} {unidad === 'récord' ? (series[g] === 1 ? 'récord' : 'récords') : unidad}</title>}
    </path>
  );
  const mitad = (
    <>
      {partes.neutro.map((d, i) => <path key={`n${i}`} class="neutro" d={d} style={`fill:url(#${dg}-n)`} />)}
      {partes.musculos.map(([g, d], i) => musc(g, d, `m${i}`))}
    </>
  );
  return (
    <>
      <circle class="neutro" cx="50" cy="14.5" r="9.5" style={`fill:url(#${dg}-n)`} />
      <path class="neutro" d={TRONCO} style={`fill:url(#${dg}-n)`} />
      <g>{mitad}</g>
      <g transform="translate(100 0) scale(-1 1)">{mitad}</g>
      {partes.centro.map(([g, d], i) => musc(g, d, `c${i}`))}
    </>
  );
}

// (v0.204) tono «oro» (los músculos con récord), con su unidad («récord») y su nivel (cuánto se pinta cada valor)
// todas (belleza 303): lo que dice al lector de pantalla, si el mapa se está pintando poco a poco (series es lo pintado)
// (5/12/2026, belleza 4.4 y 4.11) rotulos: «Delante» y «Detrás» debajo (sin ellos, para los mapas pequeños de las fichas)
export function MapaMuscular({ series = {}, etiqueta = 'Series por músculo', leyenda = true, tono = '', unidad = 'series', nivel = nivelSeries, todas = null, rotulos = true }) {
  const lee = todas || series;
  // (sin rótulos, los mapas pequeños de las fichas: solo qué músculos, sin cifras)
  const texto = GRUPOS.filter(([g]) => lee[g]).map(([g, n]) => (rotulos ? `${n} ${num(lee[g])}` : n)).join(', ');
  // (belleza 163) los degradados de este mapa (cada mapa los suyos: puede haber dos en la misma pantalla)
  const dg = `mm${useId()}`;   // (useId da «P0-3»: letras, números y guion, valen dentro de url(#…))
  // (su color, en --c; lo claro de arriba lo pone la hoja de estilos, menos en oscuro)
  const deg = (k, v) => (
    <linearGradient key={k} id={`${dg}-${k}`} x1="0" y1="0" x2="0" y2="1" style={`--c:var(${v})`}>
      <stop offset="0" class="mm-a" />
      <stop offset="1" class="mm-b" />
    </linearGradient>
  );
  return (
    <figure class={`mapa-muscular${tono ? ` mapa-${tono}` : ''}`}>
      <svg viewBox="0 0 220 212" role="img" aria-label={`${etiqueta}: ${texto || 'ninguna'}`}>
        <defs>{deg('n', '--hoja-2')}{[0, 1, 2, 3, 4].map((n) => deg(n, `--mm-${n}`))}</defs>
        <g><Figura partes={DELANTE} series={series} nivel={nivel} unidad={unidad} dg={dg} titulos={rotulos} /></g>
        <g transform="translate(120 0)"><Figura partes={DETRAS} series={series} nivel={nivel} unidad={unidad} dg={dg} titulos={rotulos} /></g>
        {rotulos && <text x="50" y="209" text-anchor="middle">Delante</text>}
        {rotulos && <text x="170" y="209" text-anchor="middle">Detrás</text>}
      </svg>
      {leyenda && (
        <figcaption class="leyenda-mapa" aria-hidden="true">
          {NIVELES.map(([n, t]) => <span key={n}><i class={`m${n}`} />{t}</span>)}
        </figcaption>
      )}
    </figure>
  );
}
