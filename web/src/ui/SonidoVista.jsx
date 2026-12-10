// (sonidos 91, 93, 94) Lo que se ve en Ajustes → Sonido y vibración: la forma de onda de cada sonido del descanso con su
// avance mientras suena, los tres perfiles como tarjetas con ilustración (o, mientras no esté, sus ondas dibujadas) y la
// marca del volumen de serie en los deslizadores. Va con la hoja de ajustes, en su trozo.
import { useEffect, useState } from 'preact/hooks';
import { Imagen, hayImagen } from './Imagen.jsx';
import { bufferDe } from './atleta/sesion-audio.js';
import { SONIDOS, duracionDe, PERFILES } from '../logica/sonido.js';
import { picos, ondaDeNotas, NOTAS_SUAVE } from '../logica/onda.js';

const BARRAS = 36;
// La onda de un sonido: la del archivo si lo tiene; el motivo FBE y el pitido suave, de sus notas
async function ondaDe(k) {
  if (k === 'fbe') return { picos: ondaDeNotas(SONIDOS['fin-descanso'].notas({}), BARRAS), dur: duracionDe('fin-descanso') || 1 };
  try { const b = await bufferDe(k); if (b) return { picos: picos(b.getChannelData(0), BARRAS), dur: b.duration || 1 }; } catch { /* sin archivo: el suave */ }
  return { picos: ondaDeNotas(NOTAS_SUAVE, BARRAS), dur: 0.55 };
}

function Barras({ xs, clase }) {
  return (
    <svg class={clase} viewBox={`0 0 ${xs.length * 4} 32`} preserveAspectRatio="none" aria-hidden="true">
      {xs.map((v, i) => { const h = Math.max(2, Math.round(v * 30)); return <rect key={i} x={i * 4 + 0.5} y={16 - h / 2} width="3" height={h} rx="1.5" />; })}
    </svg>
  );
}

// (91) La onda del sonido elegido; «toque» cambia cada vez que suena (el avance va de izquierda a derecha una vez)
export function OndaSonido({ k, toque = 0 }) {
  const [o, setO] = useState(null);
  useEffect(() => { let vivo = true; ondaDe(k).then((r) => { if (vivo) setO(r); }); return () => { vivo = false; }; }, [k]);
  if (!o) return <div class="aj-onda aj-onda-vacia" aria-hidden="true" />;
  return (
    <div class="aj-onda" aria-hidden="true" style={`--dur:${Math.min(4, Math.max(0.4, o.dur)).toFixed(2)}s`}>
      <Barras xs={o.picos} clase="aj-onda-base" />
      {toque > 0 && <Barras key={toque} xs={o.picos} clase="aj-onda-avance" />}
    </div>
  );
}
// La duración del sonido, para el anillo del botón «Probar»
export const duracionSonido = async (k) => (await ondaDe(k)).dur;

// (93) Los perfiles como tarjetas: su ilustración (sonido-perfil-<clave>) o, mientras no esté, sus ondas: una, dos o tres
const ONDAS_PERFIL = { justo: 1, equilibrado: 2, todo: 3 };
function DibujoPerfil({ k }) {
  const n = ONDAS_PERFIL[k] || 2;
  return (
    <svg class="aj-perfil-dibujo" viewBox="0 0 48 32" aria-hidden="true">
      <path d="M8 13h5l6-5v16l-6-5H8z" class="aj-perfil-altavoz" />
      {[0, 1, 2].slice(0, n).map((i) => <path key={i} class="aj-perfil-arco" d={`M${24 + i * 6} ${10 - i * 2}a${8 + i * 6} ${8 + i * 6} 0 0 1 0 ${12 + i * 4}`} />)}
    </svg>
  );
}
export function PerfilesSonido({ perfil, alElegir }) {
  // (las ilustraciones, solo si están las tres: si falta una, las tres con su dibujo, para que no se vean distintas)
  const conImagen = Object.keys(PERFILES).every((k) => hayImagen(`sonido-perfil-${k}`));
  return (
    <div class="aj-perfiles" role="group" aria-label="Cuánto suena la app">
      {Object.entries(PERFILES).map(([k, p]) => (
        <button type="button" key={k} class="aj-perfil-tarjeta" data-v={k} aria-pressed={perfil === k ? 'true' : 'false'} onClick={() => { if (perfil !== k) alElegir(k); }}>
          <span class="aj-perfil-arte">{conImagen ? <Imagen id={`sonido-perfil-${k}`} clase="aj-perfil-img" tamanos="56px" alternativa={<DibujoPerfil k={k} />} /> : <DibujoPerfil k={k} />}</span>
          <span class="aj-perfil-nombre">{p.nombre}</span>
          <span class="aj-perfil-ayuda">{p.ayuda}</span>
        </button>
      ))}
    </div>
  );
}

// (94) Un deslizador de volumen que suena al soltarlo y marca dónde está el de serie (100 %)
export function Volumen({ id, min = 0, max = 1, valor, defecto = 1, alCambiar, alSoltar, describe }) {
  const d = Math.min(1, Math.max(0, (defecto - min) / (max - min)));
  return (
    <span class="aj-rango" style={`--d:${d}`}>
      <input id={id} type="range" min={min} max={max} step="0.1" value={valor} aria-describedby={describe}
        onChange={(e) => { alCambiar(Number(e.currentTarget.value)); alSoltar?.(); }} />
    </span>
  );
}
