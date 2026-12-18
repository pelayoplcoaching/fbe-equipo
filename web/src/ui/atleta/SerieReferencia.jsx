// (3/12/2026, capítulo de esfuerzo, migración 122) La serie de referencia en la sesión de FBE Esencial: la tarjeta en el
// ejercicio elegido («Vale» / «Hoy no»), apuntarla al guardar su última serie y el resultado (con «Subir» / «Ahora no» si
// se quedó algo corto, y la ficha «Cuánto apretar» si le sobraban muchas). Sale con «La serie de referencia» encendida en
// el panel de Pelayo (clave 'referencia') y con la migración 122. La app nunca cambia nada sola aquí: lo que apunta lo lee
// el motor al preparar su semana.
import { useState, useEffect, useRef } from 'preact/hooks';
import { useApp, useCarga, Avatar, Hoja, Icono } from '../comunes.jsx';
import { LOBO } from '../marca-lobo.js';
import { Arte } from './EsencialArte.jsx';
import { HojaConcepto } from '../Conceptos.jsx';
import { conceptoDe } from '../../logica/conceptos.js';
import { esPorSuCuenta } from '../../logica/esencial.js';
import { encendido } from '../../logica/esencial-respuestas.js';
import { hoyISO } from '../../logica/fechas.js';
import { TITULO_REFERENCIA, textoReferencia, PARA_QUE_REFERENCIA, trasReferencia } from '../../logica/calibracion.js';
import * as R from '../../datos/api-referencia.js';
import { lecturaConCoach } from '../../logica/referencia-coach.js';

const leer = (k, d) => { try { const x = JSON.parse(localStorage.getItem(k) || 'null'); return x ?? d; } catch { return d; } };
const guardar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* sin almacenamiento: puede volver a salir */ } };
const claveEstado = (atletaId) => `fbe-referencia-${atletaId}`;
const claveSesion = (atletaId, sesionId) => `fbe-referencia-sesion-${atletaId}-${sesionId}`;

// Lo de la sesión: { ref: lo que toca | null, fase: 'propuesta' | 'aceptada' | 'no' | 'hecha', aceptar, rechazar,
//   alGuardar(pauta, numero, valores, hechasDelEjercicio, total) → se apunta si era la de referencia; alQuitar(pautaId, numero);
//   resultado: { lectura, fila, nombre } | null, cerrar }
export function useReferencia(sesionId, { previa = false } = {}) {
  const ctx = useApp();
  const { api, atleta, backend, propio, aviso } = ctx;
  // (4/12/2026, punto 20) quien va con coach no tiene las automáticas: solo la que le pida su coach en la nota del ejercicio
  const suCuenta = esPorSuCuenta(atleta);
  const activa = !!atleta?.id && !propio && !!sesionId && (suCuenta ? encendido('referencia', previa) : true);
  const [ref, setRef] = useState(null);
  const [fase, setFase] = useState('propuesta');
  const [resultado, setResultado] = useState(null);
  const vivo = useRef(true);
  useEffect(() => {
    vivo.current = true;
    if (!activa) { setRef(null); return () => { vivo.current = false; }; }
    // lo ya decidido en esta sesión (aceptada, hecha o «Hoy no») se queda como estaba
    const guardada = leer(claveSesion(atleta.id, sesionId), null);
    if (guardada?.fase && guardada.ref) { setFase(guardada.fase); setRef(guardada.ref); return () => { vivo.current = false; }; }
    (suCuenta ? R.paraSesion({ api, backend }, atleta, sesionId, { hoy: hoyISO(), estado: leer(claveEstado(atleta.id), {}) }) : R.pedidaPorCoach({ api, backend }, atleta, sesionId))
      .then((x) => { if (vivo.current) { setRef(x); setFase('propuesta'); } })
      .catch(() => { /* sin esto, la sesión sigue igual */ });
    return () => { vivo.current = false; };
  }, [activa, sesionId, atleta?.id]);
  const recordar = (f, extra = {}) => { setFase(f); if (atleta?.id) guardar(claveSesion(atleta.id, sesionId), { fase: f, pautaId: ref?.pautaId || null, ref, ...extra }); };
  return {
    ref: activa ? ref : null,
    fase,
    de: (pautaId) => (activa && ref && ref.pautaId === pautaId ? { ...ref, fase } : null),
    aceptar: () => recordar('aceptada'),
    rechazar: () => {
      // (los tres «Hoy no» que la pausan son de las automáticas: la que pide su coach vuelve a salir mientras siga pedida)
      if (suCuenta) guardar(claveEstado(atleta.id), trasReferencia(leer(claveEstado(atleta.id), {}), { respuesta: 'no', hoy: hoyISO() }));
      recordar('no');
    },
    // ¿esta serie es la de referencia? (la última del ejercicio elegido, ya aceptada)
    esLaSuya: (pautaId, numero, total) => !!(activa && ref && fase === 'aceptada' && ref.pautaId === pautaId && Number(numero) === Number(total)),
    async alGuardar(pauta, numero, valores, hechasEj = {}, total = pauta.series) {
      if (!(activa && ref && fase === 'aceptada' && ref.pautaId === pauta.id && Number(numero) === Number(total))) return null;
      const reps = Number(valores.reps);
      if (!(reps > 0)) return null;
      // sus repeticiones de siempre: las de su serie anterior de hoy en este ejercicio; si no, las de su plan
      const antes = Object.values(hechasEj || {}).filter((h) => Number(h.numero) < Number(numero) && Number(h.reps) > 0).sort((a, b) => Number(b.numero) - Number(a.numero))[0];
      const usuales = Number(antes?.reps) || Number(ref.usuales) || reps;
      try {
        const { fila, lectura } = await R.apuntar({ backend }, { atletaId: atleta.id, ejercicioId: ref.ejercicioId, sesionEjercicioId: pauta.id, numero, usuales, hechas: Math.max(reps, 1), dicho: ref.dicho ?? 2, nombre: ref.nombre });
        if (suCuenta) guardar(claveEstado(atleta.id), trasReferencia(leer(claveEstado(atleta.id), {}), { respuesta: 'hecha', lectura, ejercicioId: ref.ejercicioId, hoy: hoyISO() }));
        recordar('hecha');
        // (con coach, la app no propone subir ni recalcula: se lo dice y lo ve su coach en su revisión)
        if (vivo.current && lectura) setResultado({ lectura: suCuenta ? lectura : lecturaConCoach(lectura), fila, nombre: ref.nombre });
        return lectura;
      } catch (e) { if (!/duplicate|duplicad|23505/i.test(`${e?.message || ''}`)) aviso?.(e.message, 'error'); return null; }
    },
    alQuitar: (pautaId, numero) => { if (activa && ref && ref.pautaId === pautaId) { R.quitar({ backend }, pautaId, numero).catch(() => {}); if (fase === 'hecha') recordar('aceptada'); } },
    resultado,
    cerrar: () => setResultado(null),
    contestar: (subir) => { if (resultado?.fila?.id) R.contestar({ backend }, resultado.fila.id, subir).catch(() => {}); setResultado(null); if (subir) aviso?.(`Hecho: la semana que viene subes un salto en ${String(resultado.nombre).toLowerCase()}`, 'ok'); },
  };
}

// La tarjeta, dentro del ejercicio elegido. r: lo de useReferencia().de(pautaId)
// (5/12/2026, belleza 6.16) cuando la pide su coach, su foto junto a la frase (la misma de los mensajes; si no hay, el lobo)
function FotoYTexto({ texto }) {
  const { api } = useApp();
  const foto = useCarga(() => api.fotoCoach().catch(() => null), [], { recuerdo: `foto-coach:${api.uid()}` });
  return (
    <span class="fb6-ref-coach">
      {foto.datos ? <Avatar nombre="Tu coach" foto={foto.datos} /> : <img class="avatar-coach" src={LOBO} alt="" width="44" height="44" aria-hidden="true" />}
      <span>{texto}</span>
    </span>
  );
}

export function TarjetaReferencia({ r, alAceptar, alRechazar }) {
  if (!r || r.fase === 'no' || r.fase === 'hecha') return null;
  if (r.fase === 'aceptada') {
    return <p class="nota-coach" data-aviso="info" data-aviso-nombre={TITULO_REFERENCIA}><Icono n="diana" /><span><strong>{TITULO_REFERENCIA}.</strong> En la última serie, haz tus repeticiones y sigue hasta que no te salga otra bien hecha.</span></p>;
  }
  return (
    <section class="panel panel-pad pila-s fb6-ref" aria-label={TITULO_REFERENCIA}>
      <Arte id="esencial-serie-referencia" tamanos="(min-width: 640px) 520px, 88vw" />
      {/* (5/12/2026, belleza 6.10 y 6.11) su diana y la franja del acento; la imagen, más baja */}
      <strong class="fb6-ref-t"><Icono n="diana" />{TITULO_REFERENCIA}</strong>
      {(() => { const txt = textoReferencia({ ejercicio: r.nombre, reps: r.usuales, coach: !!r.coach }); return r.coach ? <FotoYTexto texto={txt} /> : <span>{txt}</span>; })()}
      <span class="peq secundario fbA6-para">{PARA_QUE_REFERENCIA}</span>
      <div class="fila-envolver fbA6-ref-b">
        <button type="button" class="btn btn-peq btn-primario" onClick={alAceptar}><Icono n="hecho" />Vale</button>
        <button type="button" class="btn btn-peq btn-texto" onClick={alRechazar}>Hoy no</button>
      </div>
    </section>
  );
}

// El resultado, al guardar la serie
export function ResultadoReferencia({ resultado, alCerrar, alContestar }) {
  const [ficha, setFicha] = useState(false);
  if (!resultado?.lectura) return null;
  const l = resultado.lectura;
  if (ficha) return <HojaConcepto concepto={conceptoDe('esfuerzo')} alCerrar={alCerrar} />;
  return (
    <Hoja titulo={l.titulo} alCerrar={alCerrar}>
      <div class="pila">
        <Arte id="esencial-referencia-resultado" />
        {/* (belleza 6.13 y 6.15) lo que dijo y lo que le sobraba, en grande y lado a lado (lo mismo que dice la frase) */}
        {l.clave !== 'bien' && l.dicho != null && l.real != null && (
          <p class="fb6-cifras num" aria-hidden="true" data-clave={l.clave}><s>{String(l.dicho).replace('.', ',')}</s><Icono n="derecha" /><b>{String(l.real).replace('.', ',')}</b></p>
        )}
        <p>{l.texto}</p>
        <div class="fila-envolver">
          {l.accion === 'salto' ? (
            <>
              <button type="button" class="btn btn-primario" onClick={() => alContestar(true)}><Icono n="arriba" />Subir</button>
              <button type="button" class="btn btn-texto" onClick={() => alContestar(false)}>Ahora no</button>
            </>
          ) : <button type="button" class="btn btn-primario" onClick={alCerrar}>Vale</button>}
          {l.accion === 'recalcular' && <button type="button" class="btn btn-texto" onClick={() => setFicha(true)}><Icono n="biblioteca" /> Cuánto apretar</button>}
        </div>
      </div>
    </Hoja>
  );
}
