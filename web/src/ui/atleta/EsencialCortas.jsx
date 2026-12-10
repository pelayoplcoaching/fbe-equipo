// (4/12/2026, capítulo de descansos entre series, puntos 12 y 13, P: 'sesiones_cortas') «Quiero sesiones más cortas»: la
// opción (en «Tu rutina» y, a quien marca poco tiempo tres veces en dos semanas, en «¿Cuánto tiempo tienes hoy?») y su
// marcha atrás. Lo elegido se guarda en el árbol (123); el motor acorta un poco cada semana. Sin la 123, no sale.
import { useState } from 'preact/hooks';
import { useApp, useCarga, Icono } from '../comunes.jsx';
import { Arte } from './EsencialArte.jsx';
import { hoyISO } from '../../logica/fechas.js';
import { CLAVE_ELEGIDO, OPCION_CORTOS, QUITAR_CORTOS, TEXTO_ELEGIR_CORTOS, TEXTO_OFRECER_CORTOS } from '../../logica/descanso-corto.js';

export function SesionesCortas({ ofrecer = false }) {
  const { backend, atleta, aviso } = useApp();
  const [puesto, setPuesto] = useState(null);   // lo que acaba de elegir aquí (sin esperar a volver a leer)
  const est = useCarga(async () => {
    const m = await import('../../datos/api-arbol.js');
    if (!(await m.hay123(backend))) return null;
    return m.estadosArbol(backend, atleta.id, 'descanso').catch(() => ({}));
  }, [atleta.id]);
  if (est.cargando || !est.datos) return null;
  const elegido = puesto ?? !!est.datos?.[CLAVE_ELEGIDO];
  if (ofrecer && elegido) return null;
  const cambiar = async (si) => {
    setPuesto(si);
    const m = await import('../../datos/api-arbol.js');
    const ok = await m.guardarArbol(backend, atleta.id, CLAVE_ELEGIDO, si ? { desde: hoyISO() } : null).catch(() => false);
    if (!ok) { setPuesto(null); aviso('No se ha podido guardar. Prueba otra vez.'); return; }
    aviso(si ? TEXTO_ELEGIR_CORTOS : 'Quitado: tus descansos vuelven a los de antes.');
  };
  return (
    <div class="pila-xs" data-sesiones-cortas="">
      {elegido ? <Arte id="esencial-espera-reloj" /> : <Arte id="esencial-sesiones-cortas" />}
      {ofrecer && <p class="peq">{TEXTO_OFRECER_CORTOS}</p>}
      <p class="peq secundario">{TEXTO_ELEGIR_CORTOS}</p>
      <span class="fila-envolver">
        <button type="button" class={`btn btn-peq ${elegido ? 'plano' : ''}`} aria-pressed={elegido ? 'true' : 'false'} onClick={() => cambiar(!elegido)}>
          <Icono n="reloj" /> {elegido ? QUITAR_CORTOS : OPCION_CORTOS}
        </button>
      </span>
    </div>
  );
}
