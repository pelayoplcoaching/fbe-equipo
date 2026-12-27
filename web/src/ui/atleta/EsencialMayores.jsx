// (27/12/2026, las seis mejoras de FBE Esencial, 3; claves 'potencia_60' y 'equilibrio_60', apagadas) En la sesión de quien tiene
// 60 años o más: antes del primer ejercicio de pierna que vale, dos series ligeras y rápidas; y al final, dos minutos de
// equilibrio junto a una pared. Las dos son opcionales y no se apuntan como series: el motor no se entera. La lógica, en
// logica/mayores-esencial.js. En su trozo: solo lo descarga quien va por su cuenta, al abrir la sesión. Estilos: mayores.css (may-*).
import { useEffect, useRef, useState } from 'preact/hooks';
import { useApp, useCarga, Icono } from '../comunes.jsx';
import { hoyISO } from '../../logica/fechas.js';
import { encendido } from '../../logica/esencial-respuestas.js';
import { suaveDe } from '../../logica/esencial-vida.js';
import { sinPotencia, potenciaDeSesion, tocaEquilibrio, posturaDe, trasEquilibrio, TEXTOS_POTENCIA as T, POSTURAS, TURNOS, TURNO_SEG, AVISO_EQUILIBRIO, CLAVE_EQUILIBRIO } from '../../logica/mayores-esencial.js';
import { prepararAudio, tono, vibrarAviso } from './sesion-audio.js';
import { Arte } from './EsencialArte.jsx';
import { ARTE_POSTURA } from '../../logica/esencial-arte.js';

const leer = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const poner = (k, v) => { try { localStorage.setItem(k, v); } catch { /* sin almacenamiento */ } };
const d10 = (x) => String(x || '').slice(0, 10);
const claveHecho = (que, id) => `fbe-${que}:${id}`;

// Lo mira una vez por sesión y se lo dice a la sesión: alEstado({ potencia: { id, nombre, kg } | null, equilibrio: { estado, prueba } | null })
export function EstadoMayores({ semana = null, pautas = [], actualDe, porPauta = {}, suave = false, previa = false, alEstado }) {
  const { api, backend, atleta } = useApp();
  const onP = encendido('potencia_60', previa), onE = encendido('equilibrio_60', previa);
  const d = useCarga(async () => {
    const c = await api.cuestionario(atleta.id).catch(() => null);
    if (!tocaEquilibrio(c?.gustos || {})) return null;
    const [notas, prog, arbol, pruebas] = await Promise.all([
      import('../../datos/api-esencial.js').then((m) => m.notas(backend, atleta.id, 'suave')).catch(() => []),
      api.programa(atleta.id).catch(() => null),
      import('../../datos/api-arbol.js').then((m) => m.estadosArbol(backend, atleta.id, 'equilibrio')).catch(() => ({})),
      import('../../datos/api-pruebas.js').then(async (m) => ((await m.hay108(backend)) ? m.pruebas(backend, atleta.id) : [])).catch(() => []),
    ]);
    const inicio = (prog?.bloques || []).filter((x) => x.estado !== 'cancelado' && x.fecha_inicio).map((x) => d10(x.fecha_inicio)).sort()[0] || null;
    const n = inicio && semana?.fecha_inicio ? Math.floor((Date.parse(`${d10(semana.fecha_inicio)}T12:00:00Z`) - Date.parse(`${inicio}T12:00:00Z`)) / (7 * 864e5)) + 1 : null;
    const eq = (pruebas || []).find((x) => x.prueba === 'equilibrio');
    return { c, n, suave: suaveDe(notas || [], hoyISO()).esta, estado: arbol?.[CLAVE_EQUILIBRIO] || null, prueba: eq ? Number(eq.valor) >= 10 : null };
  }, [atleta.id, semana?.id]);
  const x = d.datos;
  const potencia = x && onP && !sinPotencia({ gustos: x.c?.gustos || {}, c: x.c, semana: x.n, foco: semana?.foco, suave: suave || x.suave })
    ? potenciaDeSesion({ pautas, nombreDe: (e) => actualDe(e)?.nombre || '', porPauta, lesiones: x.c?.lesiones || [] }) : null;
  const equilibrio = x && onE ? { estado: x.estado, prueba: x.prueba } : null;
  const clave = JSON.stringify([potencia, equilibrio]);
  useEffect(() => { alEstado?.({ potencia, equilibrio }); }, [clave]);
  return null;
}

// Antes del ejercicio de pierna: las dos series rápidas
export function PotenciaAntes({ sesionId, x }) {
  const k = claveHecho('potencia', sesionId);
  const [dicho, setDicho] = useState(() => leer(k));   // null | 'hechas' | 'no'
  const decir = (v) => { poner(k, v); setDicho(v); };
  if (dicho === 'no') return null;
  if (dicho === 'hechas') return <p class="may-linea peq" role="status"><span class="may-ok"><Icono n="hecho" width="16" height="16" /></span> {T.hechas}</p>;
  return (
    <section class="may-caja" aria-labelledby={`may-p-${sesionId}`} data-potencia={x.id}>
      <span class="mini secundario">{x.nombre}</span>
      <Arte id="esencial-potencia" />
      <strong id={`may-p-${sesionId}`}>{T.titulo}</strong>
      <p class="may-que num">{T.que(x)}</p>
      <p class="peq">{T.como}</p>
      <details class="peq"><summary>Por qué</summary><p class="secundario">{T.por}</p></details>
      <span class="fila-envolver">
        <button type="button" class="btn btn-peq btn-primario" onClick={() => decir('hechas')}>Hechas</button>
        <button type="button" class="btn btn-peq" onClick={() => decir('no')}>{T.hoyNo}</button>
      </span>
    </section>
  );
}

// Al final: cuatro turnos de 30 segundos
export function Equilibrio({ sesionId, estado = null, prueba = null }) {
  const { backend, atleta, aviso } = useApp();
  const k = claveHecho('equilibrio', sesionId);
  const [hecho, setHecho] = useState(() => leer(k));
  const [p] = useState(() => posturaDe(estado, prueba));
  const [sube, setSube] = useState(null);     // la postura a la que acaba de pasar
  const [fase, setFase] = useState(null);     // null | { turno, prep } | { turno, quedan } | { turno, listo } | { fin }
  const reloj = useRef(null);
  useEffect(() => () => clearInterval(reloj.current), []);
  const postura = POSTURAS[p];
  const turno = (n) => {
    clearInterval(reloj.current);
    try { prepararAudio(); } catch { /* sin audio */ }
    let c = 3;
    setFase({ turno: n, prep: c }); tono(660, 0.12);
    reloj.current = setInterval(() => {
      c -= 1;
      if (c > 0) { setFase({ turno: n, prep: c }); tono(660, 0.12); return; }
      clearInterval(reloj.current);
      const fin = Date.now() + TURNO_SEG * 1000;
      tono(1100, 0.2); setFase({ turno: n, quedan: TURNO_SEG });
      reloj.current = setInterval(() => {
        const q = Math.max(0, Math.ceil((fin - Date.now()) / 1000));
        if (q > 0) { setFase((f) => (f?.quedan === q ? f : { turno: n, quedan: q })); return; }
        clearInterval(reloj.current);
        tono(1100, 0.3); vibrarAviso();
        setFase(n >= TURNOS ? { fin: true } : { turno: n, listo: true });
      }, 200);
    }, 1000);
  };
  const acabar = async (toco) => {
    const v = trasEquilibrio({ estado, prueba, toco, dia: hoyISO() });
    poner(k, 'si'); setHecho('si');
    const { sube: pasa, ...guardado } = v;
    if (pasa) setSube(POSTURAS[v.p]);
    const ok = await import('../../datos/api-arbol.js').then((m) => m.guardarArbol(backend, atleta.id, CLAVE_EQUILIBRIO, guardado)).catch(() => false);
    aviso(!ok ? 'Hecho. No se ha podido guardar por dónde vas.' : pasa ? `Dos seguidas sin tocar la pared. La próxima: ${POSTURAS[v.p].nombre.toLowerCase()}.` : 'Equilibrio, hecho');
  };
  if (hecho === 'no') return null;
  if (hecho) {
    return (
      <div class="pila-s">
        {sube && <Arte id="esencial-equilibrio-sube" />}
        <p class="may-linea peq" role="status"><span class="may-ok"><Icono n="hecho" width="16" height="16" /></span> Equilibrio, hecho{sube ? `. La próxima: ${sube.nombre.toLowerCase()}` : ''}</p>
      </div>
    );
  }
  return (
    <section class="may-caja" aria-labelledby={`may-e-${sesionId}`} data-equilibrio={postura.id}>
      <strong id={`may-e-${sesionId}`}>Dos minutos de equilibrio</strong>
      <Arte id={ARTE_POSTURA[postura.id]} />
      <p class="peq"><strong>{postura.nombre}.</strong> {postura.como} {TURNOS} turnos de {TURNO_SEG} segundos.</p>
      {!fase && <p class="mini secundario">{AVISO_EQUILIBRIO}</p>}
      {fase && !fase.fin && (
        <p class="may-reloj num" role="timer" aria-label={fase.prep ? 'Prepárate' : fase.listo ? 'Turno hecho' : 'Quedan'}>
          <span class="may-cifra">{fase.prep ?? (fase.listo ? '0' : fase.quedan)}</span><span class="peq secundario">{fase.prep ? 'Prepárate' : `Turno ${fase.turno} de ${TURNOS}`}</span></p>
      )}
      {fase?.fin ? (
        <>
          <p class="peq"><strong>¿Has tocado la pared?</strong></p>
          <span class="fila-envolver">
            <button type="button" class="btn btn-peq btn-primario" onClick={() => acabar(false)}>No</button>
            <button type="button" class="btn btn-peq" onClick={() => acabar(true)}>Alguna vez</button>
          </span>
        </>
      ) : (
        <span class="fila-envolver">
          {(!fase || fase.listo) && <button type="button" class="btn btn-peq btn-primario" onClick={() => turno(fase ? fase.turno + 1 : 1)}>{fase ? `Turno ${fase.turno + 1}` : 'Empezar'}</button>}
          {fase && !fase.listo && <button type="button" class="btn btn-peq" onClick={() => { clearInterval(reloj.current); setFase(null); }}>Parar</button>}
          {!fase && <button type="button" class="btn btn-peq" onClick={() => { poner(k, 'no'); setHecho('no'); }}>{T.hoyNo}</button>}
        </span>
      )}
    </section>
  );
}
