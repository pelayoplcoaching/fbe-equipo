// (personalización 3, tanda 5) Que la sesión de hoy sea suya, siempre como consejo (la pauta del coach no cambia):
// «¿Cuánto tiempo tienes hoy?», su calentamiento, lo que hacía hace un año y recordar sus alternativas.
import { useState } from 'preact/hooks';
import { useApp, Icono } from '../comunes.jsx';
import { TIEMPOS, siVasJusto, textoVasJusto, calentamiento, haceUnAno } from '../../logica/sesion-tuya.js';
import { sesionCorta, textoCorta, LINEA_CORTA } from '../../logica/sesion-corta.js';
import { textoSerie } from '../../logica/calculos.js';
import { hoyISO } from '../../logica/fechas.js';
import { leerPreferencia, guardarPreferencia } from '../preferencias.js';
import { esPorSuCuenta, sinTuCoach } from '../../logica/esencial.js';
import { Imagen } from '../Imagen.jsx';
import { Arte } from './EsencialArte.jsx';
import { perezoso } from '../perezoso.jsx';
import { encendido } from '../../logica/esencial-respuestas.js';
import { apuntarPocoTiempo, tocaOfrecer, CORTOS } from '../../logica/descanso-corto.js';

// (4/12/2026, capítulo de descansos, punto 13) «Quiero sesiones más cortas», a quien marca poco tiempo tres veces en dos semanas
const SesionesCortas = perezoso(() => import('./EsencialCortas.jsx'), 'SesionesCortas', { mientras: null });
const clavePoco = (id) => `fbe-poco-tiempo:${id}`;

// (v0.259, D10, P: 'sesion_corta') corta: la sesión corta ya puesta ({ orden, superserie }) y alCorta(x | null) para
// ponerla o quitarla (solo quien va por su cuenta, con la clave encendida: si no, como siempre, solo un consejo)
export function TiempoHoy({ ejercicios, corta = null, alCorta = null }) {
  const { atleta } = useApp();
  const [min, setMin] = useState(null);
  const r = min ? siVasJusto(ejercicios, min) : null;
  const c = alCorta && !corta && min ? sesionCorta(ejercicios, min) : null;
  // (capítulo de descansos, punto 13, P: 'sesiones_cortas') cada día que marca poco tiempo se apunta (en este móvil); con tres
  // en dos semanas, se le ofrecen las sesiones más cortas
  const cortosOn = esPorSuCuenta(atleta) && encendido('sesiones_cortas');
  const [ofrecer, setOfrecer] = useState(false);
  const elegir = (m) => {
    const nuevo = min === m ? null : m;
    setMin(nuevo);
    if (!cortosOn || !nuevo || nuevo > CORTOS.pocoHasta) return;
    let fechas = [];
    try { fechas = JSON.parse(localStorage.getItem(clavePoco(atleta.id)) || '[]'); } catch { /* sin almacenamiento */ }
    const hoy = hoyISO();
    const xs = apuntarPocoTiempo(fechas, hoy);
    try { localStorage.setItem(clavePoco(atleta.id), JSON.stringify(xs)); } catch { /* sin almacenamiento */ }
    setOfrecer(tocaOfrecer(xs, hoy));
  };
  return (
    <section class="panel panel-pad tiempo-hoy" aria-labelledby="tiempo-hoy-t">
      <h2 id="tiempo-hoy-t" class="tiempo-hoy-t"><Imagen id="tiempo-hoy" clase="ico-ilu" tamanos="44px" alternativa={<Icono n="reloj" />} /> ¿Cuánto tiempo tienes hoy?</h2>
      <div class="segmentos" role="group" aria-label="Tiempo que tienes hoy">
        {/* (belleza B58, v0.286) debajo de la opción elegida, en qué se te queda la sesión (lo mismo que dice el texto de abajo) */}
        {TIEMPOS.map((m) => <button key={m} type="button" aria-pressed={min === m ? 'true' : 'false'} onClick={() => elegir(m)}>{m} min{min === m && r && <small class="tmp-queda" aria-hidden="true">{r.cabe ? `unos ${r.minutos}` : 'no llega'}</small>}</button>)}
      </div>
      {r && (
        <div class="pila-xs tiempo-hoy-r" aria-live="polite">
          <p class="peq">{sinTuCoach(textoVasJusto(r, min), atleta)}</p>
          {r.quitar.length > 0 && <ul class="tiempo-hoy-lista">{r.quitar.map((x) => <li key={`${x.id}-${x.que}`}><strong>{x.nombre}</strong>: {x.que}</li>)}</ul>}
          <p class="mini secundario">Es un consejo: tu sesión no cambia. Lo obligatorio, siempre.</p>
        </div>
      )}
      {alCorta && (c || corta) && (
        <div class="pila-xs tiempo-hoy-r" aria-live="polite">
          <Arte id="esencial-superserie" />
          {corta ? <p class="peq"><strong>Hoy, tu sesión corta:</strong> los multiarticulares primero y el resto en superserie. {LINEA_CORTA}</p> : <p class="peq">{textoCorta(c, min)} {LINEA_CORTA}</p>}
          <span class="fila-envolver">
            {corta ? <button type="button" class="btn-texto" style="display:inline-flex;align-items:center;gap:var(--esp-6)" onClick={() => alCorta(null)}><Icono n="reiniciar" width="16" height="16" />Volver a la de tu plan</button>
              : <button type="button" class="btn btn-primario" onClick={() => alCorta({ orden: c.orden, superserie: c.superserie })}>Hacerlo así</button>}
          </span>
        </div>
      )}
      {cortosOn && ofrecer && <SesionesCortas ofrecer />}
    </section>
  );
}

// (belleza 159) Cada paso, una casilla; con todos marcados, se pliega solo y dice «Calentamiento hecho». Lo marcado se
// guarda en esta pestaña y para esta sesión (clave: su id), y solo los números de los pasos, nunca su texto (puede salir de
// tus zonas de salud)
const claveCalent = (clave) => (clave ? `fbe-calentamiento:${clave}` : null);
const leerCalent = (k) => { try { const v = k ? JSON.parse(sessionStorage.getItem(k) || '[]') : []; return Array.isArray(v) ? v.filter(Number.isInteger) : []; } catch { return []; } };
export function Calentamiento({ ejercicios, zonas = [], clave = null }) {
  const { atleta } = useApp();
  const pasos = calentamiento(ejercicios, zonas);
  const k = claveCalent(clave);
  const [hechos, setHechos] = useState(() => leerCalent(k));
  const [abierto, setAbierto] = useState(false);
  if (!pasos.length) return null;
  const listo = pasos.every((_, i) => hechos.includes(i));
  const marcar = (i) => {
    const nuevos = hechos.includes(i) ? hechos.filter((x) => x !== i) : [...hechos, i];
    setHechos(nuevos);
    try { if (k) sessionStorage.setItem(k, JSON.stringify(nuevos)); } catch { /* sin guardar: se queda en pantalla */ }
    // el último: un instante para ver su ✓ y se pliega
    if (pasos.every((_, j) => nuevos.includes(j))) setTimeout(() => setAbierto(false), 450);
  };
  return (
    <details class={`panel panel-pad calentamiento${listo ? ' calent-listo' : ''}`} open={abierto} onToggle={(e) => setAbierto(e.currentTarget.open)}>
      <summary>{listo ? <><Icono n="hecho" /> Calentamiento hecho</> : <><Icono n="movilidad" /> Tu calentamiento (unos 5 min)</>}<Icono n="abajo" class="plegable-flecha" /></summary>
      <Imagen id="calentamiento" clase="franja-ilu franja-hoja" tamanos="(min-width: 640px) 560px, 92vw" />
      <ol class="calentamiento-lista calent-casillas">
        {pasos.map((p, i) => (
          <li key={p}>
            <button type="button" class="calent-paso" aria-pressed={hechos.includes(i) ? 'true' : 'false'} onClick={() => marcar(i)}>
              <span class="calent-caja" aria-hidden="true"><Icono n="hecho" /></span><span>{p}</span>
            </button>
          </li>
        ))}
      </ol>
      <p class="mini secundario">{esPorSuCuenta(atleta) ? 'Un consejo para llegar listo.' : 'Un consejo para llegar listo; si tu coach te ha puesto el suyo, manda el suyo.'}</p>
    </details>
  );
}

export function HaceUnAno({ ultimas }) {
  const h = haceUnAno(ultimas, hoyISO(), (s) => textoSerie({ ...s, rpe: null }));
  return h ? <p class="hace-un-ano"><Imagen id="hace-un-ano" clase="ico-ilu" tamanos="44px" alternativa={<Icono n="historial" />} /><span>{h.texto}</span></p> : null;
}

// Sus alternativas: lo que eligió la última vez en lugar del pautado
const claveAlt = (atletaId, ejId) => `fbe-alternativa-elegida:${atletaId}:${ejId}`;
export const leerAlternativa = (atletaId, ejId) => leerPreferencia(claveAlt(atletaId, ejId), null);
export function apuntarAlternativa(atletaId, ejId, altId) {
  if (!atletaId || !ejId) return;
  guardarPreferencia(claveAlt(atletaId, ejId), altId && altId !== ejId ? altId : null);
}
export function useAlternativaElegida(ejId) {
  const { atleta } = useApp();
  return atleta?.id ? leerAlternativa(atleta.id, ejId) : null;
}
