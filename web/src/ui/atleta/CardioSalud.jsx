// (12/12/2026) «Traer de Salud» al terminar una sesión de cardio (solo en la app de iPhone): los entrenos de ese día que
// guardó en Salud otra app (el Apple Watch, Garmin, Strava…) y, al elegir uno, su modalidad, sus minutos y sus kilómetros
// pasan a lo de la sesión. Pide a Salud permiso para leer los entrenos la primera vez. (1.0.4) Con su consentimiento de
// datos de salud, también su pulso: el tiempo en cada zona, la media y el máximo (logica/zonas-cardio.js). Sin calorías.
// La lógica, en logica/cardio-salud.js. Encendido desde la política 2026-12.55 (CARDIO_DE_SALUD).
// (Belleza 58-70, 12/12/2026: solo diseño, sin textos nuevos; estilos en nativa-belleza.css, clases bns-)
import { useEffect, useRef, useState } from 'preact/hooks';
import { vibrar } from '../hapticos.js';
import { sinMovimiento } from '../transiciones.js';
import { Icono, useApp } from '../comunes.jsx';
import { pluginNativo, esAppAndroid } from '../nativo.js';
import { entrenosParaCardio } from '../../logica/cardio-salud.js';
import { NOMBRE_MODALIDAD } from '../../logica/cardio.js';
import { num } from '../../logica/calculos.js';
import { zonasDeSalud } from '../../logica/zonas-cardio.js';
import { zonasDe, conCarrera } from '../../logica/carrera.js';

// (1.0.4) Los límites de SUS zonas de pulso (su ficha de carrera), si las tiene y valen (con un fármaco que cambia el pulso y
// sin test con él, no: zonasDe las da sin pulso)
async function limitesPropios(api, atleta) {
  if (!api?.carrera || !conCarrera(atleta)) return null;
  try {
    const z = zonasDe((await api.carrera(atleta.id))?.perfil);
    return z && !z[0].sinFC && z.slice(1).every((x) => Number.isFinite(x.min)) ? z.slice(1).map((x) => x.min) : null;
  } catch { return null; }
}

// (60) el dibujo de cada modalidad, a trazo como los iconos de la app
const TRAZO = {
  carrera: 'M4 15h5M2 11h6M13.5 5.5a1.5 1.5 0 1 0 0-.1M11 20l2-5-3-2 3-4 3 3h3M13 15l3 2-1 3',
  andar: 'M8.5 3.5c1.6 0 2.5 1.6 2.5 3.6S10 11 8.5 11 6 9.1 6 7.1s.9-3.6 2.5-3.6zM15.5 10c1.6 0 2.5 1.6 2.5 3.6s-1 3.9-2.5 3.9-2.5-1.9-2.5-3.9.9-3.6 2.5-3.6zM7 14h3M14 20.5h3',
  bici: 'M5.5 17.5a3.5 3.5 0 1 0 0-.01M18.5 17.5a3.5 3.5 0 1 0 0-.01M5.5 17.5L9 10h6l3.5 7.5M12 17.5L9 10M15 10l-1-3h-2.5',
  eliptica: 'M12 4c4.4 0 8 3.6 8 8s-3.6 8-8 8-8-3.6-8-8M4 12l-1.5-2.5M4 12l2.5-1.5M16 9l-4 3 3 4',
  remo: 'M4 20L18 6M15.5 4.5l4 4M2 17c2 0 2 1 4 1s2-1 4-1 2 1 4 1 2-1 4-1 2 1 4 1',
  nadar: 'M2 16c2 0 2 1.5 4 1.5S8 16 10 16s2 1.5 4 1.5 2-1.5 4-1.5 2 1.5 4 1.5M2 20c2 0 2 1.5 4 1.5S8 20 10 20s2 1.5 4 1.5 2-1.5 4-1.5 2 1.5 4 1.5M17 8.5a1.5 1.5 0 1 0 0-.1M6 12l4-4 3 2 3-2',
  cuerda: 'M6 4v5M18 4v5M6 9c0 7 2.5 11 6 11s6-4 6-11',
  otro: 'M13 2L4 14h7l-1 8 9-12h-7z',
};
const Modalidad = ({ m }) => (
  <svg class="bns-mod" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d={TRAZO[m] || TRAZO.otro} /></svg>
);
// (58) el botón lleva un corazón con su flecha (traer de Salud)
const DeSalud = ({ clase = 'bns-traer-svg' }) => (
  <svg class={clase} viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M12 20s-7-4.3-8.9-8.5C1.8 8.6 3.6 5 7 5c1.9 0 3.3 1 4 2.3C11.7 6 13.1 5 15 5c3.4 0 5.2 3.6 3.9 6.5" /><path d="M18 14v6M15.5 17.5L18 20l2.5-2.5" />
  </svg>
);

// (1.0.4) conPulso (solo con su consentimiento de datos de salud): al elegir un entreno, su pulso (FbeSalud.pulsoEntreno) y
// con él el tiempo en cada zona, la media y el máximo, que llegan aparte por alPulso
export function TraerDeSalud({ fecha, alElegir, conPulso = false, alPulso = null }) {
  const { api, atleta } = useApp();
  const [lista, setLista] = useState(null);
  const [error, setError] = useState(null);
  const [cargando, setCargando] = useState(false);
  const [elegido, setElegido] = useState(false);
  const caja = useRef(null);
  // (Belleza Excelsior 527-528) al llegar la lista, sube a la vista sola y VoiceOver (o el teclado) se coloca en el primer entreno
  useEffect(() => {
    if (!lista?.length) return;
    const el = caja.current;
    try { el?.scrollIntoView?.({ block: 'nearest', behavior: sinMovimiento() ? 'auto' : 'smooth' }); el?.querySelector?.('.bns-fila')?.focus?.({ preventScroll: true }); } catch { /* */ }
  }, [lista]);
  const H = pluginNativo('Health');
  // (Android, rama app-android) en Android, de Health Connect (sin los kilómetros: el plugin solo los da con permiso de
  // calorías, que la app no pide)
  const android = esAppAndroid(), N = android ? 'Health Connect' : 'Salud';
  const S = pluginNativo('FbeSalud');
  if (!H?.queryWorkouts) return null;
  const pulso = async (e) => {
    if (!conPulso || !alPulso || !S?.pulsoEntreno) return;
    try {
      const [p, limites] = await Promise.all([S.pulsoEntreno({ id: e.id }), limitesPropios(api, atleta)]);
      const x = zonasDeSalud(p, limites);
      if (Object.keys(x).length) alPulso(x);
    } catch { /* sin pulso: se queda como estaba */ }
  };

  const traer = async () => {
    // (521) al tocar «Traer de Salud», un toque: ha empezado a mirar
    vibrar('toque');
    setCargando(true); setError(null); setElegido(false);
    try {
      await H.requestAuthorization({ read: ['workouts'], write: [] });
      const ini = new Date(`${fecha}T00:00:00`);
      // (un margen a cada lado: el día se mira en hora de Madrid, en logica/cardio-salud.js)
      const r = await H.queryWorkouts({ startDate: new Date(ini.getTime() - 3 * 3600000).toISOString(), endDate: new Date(ini.getTime() + 27 * 3600000).toISOString(), limit: 50, ascending: true });
      const hallados = entrenosParaCardio(r?.workouts, { fecha });
      setLista(hallados);
      // (522) llegan los entrenos: el toque de elegir; (523) no hay ninguno: el de «no»
      vibrar(hallados.length ? 'elegir' : 'no');
    } catch {
      // (524) no se puede leer Salud: el toque de aviso con su sonido
      vibrar('aviso');
      setError(android ? 'No he podido leer Health Connect. En Health Connect → Permisos de las apps → FBE Equipo, deja leer los entrenos.' : 'No he podido leer Salud. En Ajustes del iPhone → Salud → Acceso a datos, deja a FBE Equipo leer los entrenos.');
    }
    setCargando(false);
  };

  return (
    <div class="pila-xs" style="margin-top:var(--esp-8)">
      {/* (526) mientras mira, los lectores de pantalla saben que está ocupado */}
      <div class="bns-caja" ref={caja} aria-busy={cargando ? 'true' : undefined}>
        {!lista && (
          <button type="button" class={`btn btn-peq plano bns-traer${elegido ? ' bns-hecho' : ''}`} onClick={traer} disabled={cargando}>
            {/* (69) tras elegir uno, el corazón se vuelve un check un momento */}
            <span class="bns-traer-i">{elegido ? <Icono n="hecho" class="bns-traer-svg" /> : <DeSalud />}</span> {cargando ? `Mirando en ${N}…` : `Traer de ${N}`}
          </button>
        )}
        {/* (59) mientras mira, dos filas que brillan en lugar de la lista */}
        {cargando && <div class="bns-esqueleto" aria-hidden="true"><span class="bns-hueso" /><span class="bns-hueso" /></div>}
        {/* (67) el error, en una nota con su icono */}
        {error && <p class="peq bns-nota bns-error" role="status"><Icono n="alerta" class="bns-nota-i" /><span>{error}</span></p>}
        {lista && (lista.length ? (
          <ul class="bns-lista">
            {lista.map((e, i) => (
              <li key={e.id} class="bns-li" style={{ '--bns-i': i }}>
                {/* (60) cada entreno en su tarjeta con el dibujo de su modalidad en un círculo de su color; (61) los minutos,
                    en cifra grande; (62) los km en una ficha; (63) la app y la hora con su reloj; (64) una flecha para elegir */}
                <button type="button" class={`bns-fila bns-m-${e.modalidad}`} onClick={() => { /* (525) elegido: el toque y el tic de «hecho» */ vibrar('hecho'); alElegir(e); pulso(e); setLista(null); setElegido(true); setTimeout(() => setElegido(false), 2200);
                  /* (582) y el foco vuelve al botón: VoiceOver y el teclado no se quedan en el aire al irse la lista */
                  setTimeout(() => { try { caja.current?.querySelector?.('.bns-traer')?.focus?.({ preventScroll: true }); } catch { /* */ } }, 60); }}>
                  <span class="bns-icono"><Modalidad m={e.modalidad} /></span>
                  <span class="bns-cuerpo">
                    <span class="bns-titulo">
                      <span class="bns-nombre">{NOMBRE_MODALIDAD[e.modalidad]}</span>
                      <span class="bns-sep" aria-hidden="true"> · </span>
                      <span class="bns-min"><b class="bns-cifra">{e.minutos}</b> min</span>
                      {e.km ? <><span class="bns-sep" aria-hidden="true"> · </span><span class="bns-km">{num(e.km)} km</span></> : null}
                    </span>
                    <span class="mini bns-fuente"><Icono n="reloj" class="bns-fuente-i" /><span>{[e.fuente, e.hora].filter(Boolean).join(', ')}</span></span>
                  </span>
                  <Icono n="derecha" class="bns-flecha" />
                </button>
              </li>
            ))}
          </ul>
        ) : <p class="peq bns-nota bns-vacio" role="status"><DeSalud clase="bns-nota-i" /><span>No hay entrenos de cardio de ese día en {N}.</span></p>)}
      </div>
    </div>
  );
}
