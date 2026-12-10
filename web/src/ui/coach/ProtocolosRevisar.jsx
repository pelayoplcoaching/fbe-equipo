// Protocolos FBE en Revisar (migración 117; se carga aparte): (40) quién lleva 5 días sin marcar uno que tiene activado y
// (39) la vista por protocolo: quién del equipo lo tiene y cómo le va. Sin la 117, o sin nadie con protocolos, nada.
import { useState } from 'preact/hooks';
import { useApp, useCarga, Icono, Hoja, Avatar } from '../comunes.jsx';
import { fechaMadrid } from '../../logica/fechas.js';
import { leerEquipoProtocolos } from '../../datos/api-protocolos.js';
import { PROTOCOLOS, estadoProtocolo, rachaDetalle, sinMarcar } from '../../logica/protocolos.js';

const ico = (t, c = null) => ({ width: `var(--ico-${t})`, height: `var(--ico-${t})`, flex: 'none', ...(c ? { color: `var(--${c})` } : {}) });
const nivel = (n) => (n >= 5 ? 'bien' : n >= 3 ? 'medio' : 'poco');

export function ProtocolosRevisar({ abrirAtleta }) {
  const { backend, api } = useApp();
  const equipo = useCarga(() => leerEquipoProtocolos(backend).catch(() => null), [], { recuerdo: `protocolos-equipo:${api?.uid?.() || ''}` });
  const [ver, setVer] = useState(false);
  const lista = equipo.datos;
  if (!lista?.length) return null;
  const hoy = fechaMadrid();
  const parados = sinMarcar(lista, hoy);
  const conAlguno = lista.filter((a) => (a.protocolos || []).length).length;
  return (
    <>
      {parados.length > 0 && (
        <div class="panel panel-pad prot-rev" role="note">
          <span class="prot-rev-ico" aria-hidden="true"><Icono n="sol" style={ico(18)} /></span>
          <div class="pila-xs">
            <b>{parados.length === 1 ? '1 protocolo lleva 5 días sin marcar' : `${parados.length} protocolos llevan 5 días sin marcar`}</b>
            <ul class="prot-rev-l">{parados.slice(0, 6).map(({ atleta: a, protocolo: p }) => (
              <li key={`${a.atleta_id}${p.id}`}><button type="button" class="btn-texto peq prot-rev-b" onClick={() => abrirAtleta(a.atleta_id, 'seguimiento')}><Avatar nombre={a.nombre} clase="peq" />{a.nombre}</button><span class="mini secundario">{p.titulo}</span></li>
            ))}</ul>
            <span class="mini terciario">Quizá quiera pausarlo o cambiarlo por otro: puedes preguntarle por el chat.</span>
          </div>
        </div>
      )}
      {conAlguno > 0 && <button type="button" class="btn btn-peq prot-rev-equipo" onClick={() => setVer(true)}><Icono n="sol" style={ico(16)} /> {`Protocolos del equipo (${conAlguno})`}</button>}
      {ver && (
        <Hoja titulo="Protocolos del equipo" alCerrar={() => setVer(false)}>
          <div class="pila">
            {PROTOCOLOS.map((p) => {
              const quien = lista.filter((a) => (a.protocolos || []).some((f) => f.protocolo === p.id));
              return (
                <section key={p.id} class="pila-xs prot-rev-prot" aria-label={p.titulo}>
                  <div class="separa"><strong>{p.titulo}</strong><span class="mini secundario">{quien.length === 1 ? '1 atleta' : `${quien.length} atletas`}</span></div>
                  {!quien.length ? <p class="mini terciario">Nadie lo tiene activado.</p> : (
                    <ul class="prot-rev-l">{quien.map((a) => {
                      const st = estadoProtocolo(a, p.id, hoy);
                      const r = rachaDetalle(a, p.id, hoy).n;
                      return (
                        <li key={a.atleta_id}>
                          <button type="button" class="btn-texto peq prot-rev-b" onClick={() => { setVer(false); abrirAtleta(a.atleta_id, 'seguimiento'); }}><Avatar nombre={a.nombre} clase="peq" />{a.nombre}</button>
                          <span class="mini secundario">{st.enPausa ? 'En pausa' : r >= 2 ? `Racha de ${r} días` : ''}</span>
                          <span class="mini num prot-rev-n" data-nivel={nivel(st.hechos7)}>{st.hechos7}/7</span>
                        </li>
                      );
                    })}</ul>
                  )}
                </section>
              );
            })}
          </div>
        </Hoja>
      )}
    </>
  );
}
