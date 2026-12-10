// Protocolos FBE (migración 115), en la ficha del atleta: los que tiene activados, su recordatorio y los días que los ha
// marcado esta semana. Solo para mirar: los activa y los marca cada atleta. Sin la 115 o sin ninguno, una línea o nada.
// (mejoras, 2/12/2026) su racha y sus 5 semanas (F17) y los que tuvo y quitó (F18), con lo que ya devuelve la base
// (otras mejoras, 2/12/2026) recomendarle uno por el chat (23), sus notas (38, con la 117), su rejilla de 5 semanas (141),
// el cumplimiento con color (142), el icono de su sección (143), desde cuándo (144) y lo que probó en chips (145)
import { useState } from 'preact/hooks';
import { useApp, useCarga, Icono, Hoja, useUnaVez } from '../comunes.jsx';
import { fechaMadrid, fmtCorta } from '../../logica/fechas.js';
import { leerProtocolos } from '../../datos/api-protocolos.js';
import { useSemanaBase, PiezasSemanaBase, CabeceraSemanaBase } from '../SemanaBase.jsx';
import { activosDe, estadoProtocolo, textoAviso, rachaDetalle, historialProtocolo, protocoloPorId, PROTOCOLOS, textoRecomendar, fechaCorta, DIAS_LARGOS, diaIso, textoRacha } from '../../logica/protocolos.js';
import { conEntrenamiento } from '../../logica/nivel.js';

// (mejoras) el tamaño y el color del icono, en el propio icono
const ico = (t, c = null) => ({ width: `var(--ico-${t})`, height: `var(--ico-${t})`, flex: 'none', ...(c ? { color: `var(--${c})` } : {}) });
const ICONO_SECCION = { sueno: 'sueno', luz: 'sol', estres: 'enfoque', movimiento: 'movilidad', alimentacion: 'nutricion', motivacion: 'diana' };
// (142) verde con 5 o más de 7, ámbar con 3-4 y gris con menos
const nivel = (n) => (n >= 5 ? 'bien' : n >= 3 ? 'medio' : 'poco');
// (8/12/2026) los de por semanas: verde con la meta cumplida, ámbar con alguno y gris sin ninguno
const nivelSemana = (s) => (s.cumplida ? 'bien' : s.hechos ? 'medio' : 'poco');

export function ProtocolosCoach({ atleta }) {
  const { backend, api, aviso } = useApp();
  // (8/12/2026) plan: con «Cardio en tres tiempos», el cardio de su plan cuenta solo
  const estado = useCarga(() => leerProtocolos(backend, { atleta: atleta.id, todos: true, plan: atleta.id }).catch(() => null), [atleta.id]);
  const [recomendar, setRecomendar] = useState(false);
  const d = estado.datos;
  if (!d) return null;   // sin la 115, nada
  const hoy = fechaMadrid();
  const activos = activosDe(d);
  const antes = (d.protocolos || []).filter((x) => x.activo === false).map((x) => protocoloPorId(x.protocolo)).filter(Boolean);
  const nombre = (atleta.nombre || '').split(' ')[0] || 'El atleta';
  // (38) sus notas de las últimas semanas (con la 117)
  const notas = (d.hechos || []).filter((h) => h.nota && protocoloPorId(h.protocolo)).sort((a, b) => (a.fecha < b.fecha ? 1 : -1)).slice(0, 5);
  return (
    <section class="seccion protocolos-coach" aria-label="Protocolos">
      <div class="separa"><h2>Protocolos</h2>
        {api?.enviarMensaje && atleta.estado !== 'baja' && <button type="button" class="btn-texto peq prot-coach-recomienda" onClick={() => setRecomendar(true)}><Icono n="enviar" style={ico(16)} /> Recomendarle uno</button>}</div>
      {!activos.length ? <p class="peq secundario">{nombre} no tiene ninguno activado. Los activa cada atleta en Más → Protocolos.</p> : (
        <div class="panel"><ul class="lista">
          {activos.map(({ protocolo: p }) => {
            const st = estadoProtocolo(d, p.id, hoy);
            const rd = rachaDetalle(d, p.id, hoy), racha = rd.n;
            const h = historialProtocolo(d, p.id, hoy);
            return (
              <li key={p.id} class="prot-coach-fila">
                <span class="prot-coach-ico" data-sec={p.seccion} aria-hidden="true"><Icono n={ICONO_SECCION[p.seccion] || 'sol'} style={ico(16)} /></span>
                <span class="pila-xs"><span class="nombre">{p.titulo}</span>
                  <span class="detalle">{textoAviso(st, p, hoy)}</span>
                  <span class="mini terciario prot-coach-mas">
                    {st.desde && <span class="prot-coach-desde"><Icono n="calendario" style={ico(12)} /> {`Desde el ${fmtCorta(st.desde)}`}</span>}
                    {racha >= 2 && <span class="prot-coach-racha"><Icono n="llama" style={ico(12, 'oro')} /> {textoRacha(rd)}</span>}
                    {h.posibles > 7 && <span>{`5 semanas: ${h.hechos} de ${h.posibles} días`}</span>}
                  </span>
                  {/* (141) su rejilla de 5 semanas */}
                  <span class="prot-coach-rejilla" aria-hidden="true">{h.semanas.flat().map((x) => <i key={x.fecha} data-hecho={x.hecho ? '' : undefined} data-fuera={x.futuro || x.antes ? '' : undefined} data-pausa={x.pausa ? '' : undefined} />)}</span></span>
                {st.semanal
                  ? <span class="prot-coach-semana" data-nivel={nivelSemana(st.semanal)} aria-label={`Esta semana, ${st.semanal.hechos} de ${st.semanal.meta}`}><span class="mini num">{st.semanal.hechos}/{st.semanal.meta}</span></span>
                  : <span class="prot-coach-semana" data-nivel={nivel(st.hechos7)} aria-label={`Lo ha marcado ${st.hechos7} de los últimos 7 días`}><span class="mini num">{st.hechos7}/7</span></span>}
              </li>
            );
          })}
        </ul></div>
      )}
      {/* (8/12/2026) su semana base (Movimiento): fuerza, cardio, pasos y movilidad de esta semana, solo para mirar */}
      <SemanaBaseCoach atleta={atleta} />
      {notas.length > 0 && (
        <div class="prot-coach-notas">
          <span class="mini secundario">Sus notas</span>
          <ul class="prot-coach-notas-l">{notas.map((n) => (
            <li key={`${n.protocolo}${n.fecha}`} class="peq"><span class="mini terciario">{`${DIAS_LARGOS[diaIso(n.fecha) - 1]} ${fechaCorta(n.fecha)} · ${protocoloPorId(n.protocolo).titulo}`}</span><br />«{n.nota}»</li>
          ))}</ul>
        </div>
      )}
      {/* (145) lo que probó, como chips suaves */}
      {antes.length > 0 && (
        <p class="mini secundario prot-coach-antes"><span>También probó:</span> {antes.map((x) => <span key={x.id} class="chip prot-coach-chip">{x.titulo}</span>)}</p>
      )}
      <p class="mini terciario">Los activa, elige su recordatorio y los marca cada atleta.</p>
      {recomendar && <HojaRecomendar atleta={atleta} activos={new Set(activos.map((x) => x.protocolo.id))} alCerrar={() => setRecomendar(false)} alHecho={(t) => { setRecomendar(false); aviso(t); }} />}
    </section>
  );
}

// (23) Recomendarle un protocolo: le llega por el chat con su enlace, que abre la ficha en su app
function HojaRecomendar({ atleta, activos, alCerrar, alHecho }) {
  const { api } = useApp();
  const [ocupado, una] = useUnaVez();
  const [error, setError] = useState(null);
  const base = typeof location !== 'undefined' ? `${location.origin}${location.pathname}` : '';
  const enviar = (p) => una(async () => {
    setError(null);
    try { await api.enviarMensaje(atleta.id, { texto: textoRecomendar(p, base), autor: 'coach' }); alHecho(`Enviado a ${(atleta.nombre || '').split(' ')[0]} por el chat`); } catch (e) { setError(e.message); }
  });
  return (
    <Hoja titulo={`Recomendar un protocolo a ${(atleta.nombre || '').split(' ')[0]}`} alCerrar={alCerrar}>
      <div class="pila">
        <p class="peq secundario">Le llega por el chat, con un enlace que le abre la ficha en su app. Lo activa él si quiere.</p>
        <ul class="prot-coach-opciones">
          {PROTOCOLOS.map((p) => {
            // (8/12/2026) «Fuerza bien hecha» es para quien lleva solo la nutrición: con entrenamiento ya se lo programas tú
            const programado = !!p.soloSinEntreno && conEntrenamiento(atleta);
            return (
            <li key={p.id}><button type="button" class="prot-coach-op" disabled={ocupado || activos.has(p.id) || programado} onClick={() => enviar(p)}>
              <span class="prot-coach-ico" data-sec={p.seccion} aria-hidden="true"><Icono n={ICONO_SECCION[p.seccion] || 'sol'} style={ico(16)} /></span>
              <span class="pila-xs"><strong>{p.titulo}</strong><span class="mini secundario">{activos.has(p.id) ? 'Ya lo tiene activado' : programado ? 'Lleva entrenamiento programado' : p.corto}</span></span>
              <Icono n="enviar" style={ico(16, 'morado')} />
            </button></li>
            );
          })}
        </ul>
        {error && <div class="error" role="alert">{error}</div>}
      </div>
    </Hoja>
  );
}

// (8/12/2026) «Su semana base»: las cuatro piezas de esta semana con lo que apunta (los pasos de Salud solo llegan si dio su
// permiso de datos de salud). No cambia nada de su plan
function SemanaBaseCoach({ atleta }) {
  const base = useSemanaBase({ atletaId: atleta.id, salud: true });
  if (!base.datos) return null;
  return (
    <div class="pila-s prot-coach-base">
      <CabeceraSemanaBase base={base.datos} titulo="Su semana base" nivel={3} />
      <PiezasSemanaBase base={base.datos} compacta />
      <p class="mini terciario">Fuerza, cardio, pasos y movilidad de esta semana, con lo que apunta. Solo para mirar.</p>
    </div>
  );
}
