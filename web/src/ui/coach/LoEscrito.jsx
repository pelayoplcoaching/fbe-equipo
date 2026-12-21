// (21/12/2026, doc del proyecto «claude/propuesta-alto-nivel-fable.md», punto 3) «Busca en lo que te escriben», en el buscador
// de Mensajes del coach: a una pregunta («¿quién me habló de la rodilla este mes?»), los atletas y lo que dijeron; a una
// palabra suelta, lo que sale en las notas de sus sesiones, sus check-ins, sus molestias y sus notas de voz ya pasadas a
// texto en este móvil (los mensajes ya salen en la lista de siempre). Solo enseña lo escrito: ni resume ni aconseja.
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { useApp, Avatar, cuando } from '../comunes.jsx';
import { leerBusqueda, quienLoDice, textoBusqueda, dondeLoDice, extracto } from '../../logica/busca-atletas.js';
import { transcripcionDe } from '../chat/voz-textos.js';
import { hoyISO } from '../../logica/fechas.js';

// (lo ya leído de cada periodo vale un minuto: al ir escribiendo no se vuelve a pedir)
const MINUTO = 60000;
export function LoEscrito({ q, atletas = {}, abrirMensaje, abrirAtleta }) {
  const { api, aviso } = useApp();
  const b = useMemo(() => leerBusqueda(q, hoyISO()), [q]);
  const clave = b ? `${b.desde}|${b.hasta}` : null;
  const leidas = useRef(new Map());
  const [datos, setDatos] = useState({ clave: null, filas: [] });
  useEffect(() => {
    if (!clave) return undefined;
    let vivo = true;
    const t = setTimeout(() => {
      const g = leidas.current.get(clave);
      const p = g && Date.now() - g.t < MINUTO ? g.p : api.loEscrito({ desde: b.desde, hasta: b.hasta, deVoz: transcripcionDe });
      if (!g || g.p !== p) leidas.current.set(clave, { p, t: Date.now() });
      p.then((filas) => { if (vivo) setDatos({ clave, filas }); }).catch((e) => { leidas.current.delete(clave); if (vivo) { setDatos({ clave, filas: [] }); aviso(e.message, 'error'); } });
    }, 300);
    return () => { vivo = false; clearTimeout(t); };
  }, [clave]);
  const grupos = useMemo(() => (b && datos.clave === clave
    ? quienLoDice(datos.filas.filter((f) => atletas[f.atleta_id] && (b.pregunta || f.tipo !== 'mensaje')), b) : []), [b, datos, clave, atletas]);
  if (!b) return null;
  const listo = datos.clave === clave;
  // una palabra suelta que no sale en ninguna nota: nada (los mensajes ya dicen si hay algo)
  if (!b.pregunta && (!listo || !grupos.length)) return null;
  const abrir = (f) => {
    const a = atletas[f.atleta_id];
    if (f.tipo === 'mensaje' || f.tipo === 'voz') abrirMensaje(a, f.id);
    else abrirAtleta(a.id, f.tipo === 'sesion' ? 'registro' : 'seguimiento');
  };
  return (
    <section class="seccion" aria-labelledby="conv-lo-escrito">
      <h2 id="conv-lo-escrito" class="mini terciario conv-titulo-busqueda">{b.pregunta ? 'Quién lo ha dicho' : 'En sus notas y check-ins'}</h2>
      {b.pregunta && <p class="mini terciario le-entendido">{textoBusqueda(b)}</p>}
      {!listo ? <p class="peq terciario" role="status">Buscando…</p>
        : !grupos.length ? <p class="peq terciario" role="status">Nadie lo ha escrito {b.periodo ? b.periodo.etiqueta : 'en los últimos 3 meses'}.</p> : (
          <div class="panel">
            <ul class="lista conversaciones">
              {grupos.map((g) => {
                const a = atletas[g.atleta_id];
                return (
                  <li key={g.atleta_id} class="le-atleta">
                    <div class="le-cab"><Avatar nombre={a.nombre} foto={a.foto} /><strong>{a.nombre}</strong>{g.veces > 1 && <span class="mini terciario">{g.veces} veces</span>}</div>
                    <ul class="le-filas">
                      {g.filas.map((f) => (
                        <li key={`${f.tipo}-${f.id}`}>
                          <button type="button" class="le-fila" onClick={() => abrir(f)}>
                            <span class="mini terciario">{dondeLoDice(f)} · {cuando(f.en)}</span>
                            <span class="peq">{extracto(f.texto, b)}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
    </section>
  );
}
