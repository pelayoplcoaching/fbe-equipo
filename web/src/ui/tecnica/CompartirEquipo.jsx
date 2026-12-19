// (141) Un vídeo de técnica, en el muro del equipo: el atleta comparte el suyo, o el coach se lo propone y él decide. Se comparte
// el vídeo con la corrección (la nota y los puntos clave), nunca los kilos. Sale en la corrección del vídeo (PanelCorreccion);
// sin la migración 141 o fuera de la comunidad, nada.
import { useMemo, useState } from 'preact/hooks';
import { useApp, useCarga, useUnaVez, Icono, Hoja } from '../comunes.jsx';
import { videoEquipo } from '../../datos/api-video-equipo.js';

const MAX_TEXTO = 2000;   // como MAX_POST (logica/comunidad.js), que va en el trozo de Equipo

export function CompartirVideoEquipo({ video, esCoach = false }) {
  const { api, backend, aviso } = useApp();
  const c19 = useMemo(() => videoEquipo(backend), [backend]);
  const [v, setV] = useState(0);
  const [hoja, setHoja] = useState(false);
  const [ocupado, una] = useUnaVez();
  const d = useCarga(async () => {
    if ((await api.comunidad141().catch(() => false)) !== true) return null;
    if (!esCoach) { const m = await api.miembroComunidad().catch(() => null); if (!api.dentroDeComunidad(m)) return null; }
    return c19.videoCompartido(video.id);
  }, [video.id, v]);
  const x = d.datos;
  if (!x) return null;
  const otra = () => setV((n) => n + 1);
  const hacer = (fn, texto) => una(async () => { try { await fn(); if (texto) aviso(texto); otra(); } catch (e) { aviso(e.message, 'error'); } });
  if (esCoach) {
    return (
      <div class="pila-xs cve">
        {x.post ? <p class="peq cve-linea cve-ok"><Icono n="equipo" class="cve-ico" /> Compartido en el equipo.</p>
          : x.propuesta === 'pendiente' ? <p class="peq cve-linea cve-espera"><Icono n="reloj" class="cve-ico" /> Le has propuesto compartirlo en el equipo: falta su respuesta.</p>
            : (
              <>
                {x.propuesta === 'rechazada' && <p class="peq secundario">Prefirió no compartirlo.</p>}
                <button type="button" class="btn btn-peq" style="justify-self:start" disabled={ocupado} onClick={() => hacer(() => c19.proponerVideo(video.id), 'Propuesta enviada: se comparte solo si dice que sí')}>
                  <Icono n="equipo" /> Proponer compartirlo en el equipo
                </button>
                <span class="mini terciario">Le llega un aviso y decide: sin su «sí», no se comparte.</span>
              </>
            )}
      </div>
    );
  }
  return (
    <div class="pila-xs cve">
      {x.post ? (
        <>
          <p class="peq cve-linea cve-ok"><Icono n="equipo" class="cve-ico" /> Este vídeo está compartido en el equipo.</p>
          <button type="button" class="btn-texto mini cve-quitar" style="justify-self:start" disabled={ocupado} onClick={() => hacer(() => api.borrarDeComunidad({ id: x.post }), 'Vídeo quitado del equipo')}>Quitarlo del equipo</button>
        </>
      ) : (
        <>
          {x.propuesta === 'pendiente' && (
            <div class="nota pila-xs cve-propuesta">
              <p class="peq cve-prop-t"><span class="cve-sello" aria-hidden="true"><Icono n="equipo" class="cve-ico" /></span><span><strong>Tu coach propone compartir este vídeo en el equipo.</strong> Lo verían tus compañeros, con su corrección. Tú decides.</span></p>
              <span class="fila-envolver">
                <button type="button" class="btn btn-peq btn-primario" onClick={() => setHoja(true)}>Compartirlo</button>
                <button type="button" class="btn btn-peq" disabled={ocupado} onClick={() => hacer(() => c19.responderVideo(video.id, false), 'Sin problema: no se comparte')}>No, gracias</button>
              </span>
            </div>
          )}
          {x.propuesta !== 'pendiente' && <button type="button" class="btn btn-peq" style="justify-self:start" onClick={() => setHoja(true)}><Icono n="equipo" /> Compartir en el equipo</button>}
        </>
      )}
      {hoja && <HojaCompartirVideo video={video} pendiente={x.propuesta === 'pendiente'} alCerrar={() => setHoja(false)} alHecho={() => { setHoja(false); otra(); }} />}
    </div>
  );
}

function HojaCompartirVideo({ video, pendiente = false, alCerrar, alHecho }) {
  const { api, backend, aviso, atleta } = useApp();
  const c19 = useMemo(() => videoEquipo(backend), [backend]);
  // (FBE Esencial) quien va por su cuenta no tiene coach ni corrección: se comparte el vídeo tal cual
  const suyo = atleta?.modalidad === 'por_su_cuenta';
  const [texto, setTexto] = useState('');
  const [ocupado, una] = useUnaVez();
  const compartir = (e) => {
    e.preventDefault();
    una(async () => {
      try {
        if (pendiente) await c19.responderVideo(video.id, true, texto); else await c19.compartirVideo(video.id, texto);
        aviso('Vídeo compartido en el equipo');
        alHecho?.();
      } catch (err) { aviso(err.message, 'error'); }
    });
  };
  return (
    <Hoja titulo="Compartir en el equipo" alCerrar={alCerrar}>
      <form class="pila" onSubmit={compartir}>
        <div class="campo"><label for="cve-texto">Qué quieres contar (opcional)</label>
          <textarea id="cve-texto" class="area" rows={3} maxLength={MAX_TEXTO} placeholder="Por fin sale la sentadilla sin que se me vayan las rodillas" value={texto} onInput={(e) => setTexto(e.currentTarget.value)} /></div>
        <ul class="lista cve-que peq">
          {/* cada punto con su icono: lo que se ve, lo que no y cómo se quita */}
          <li class="cve-q"><Icono n="equipo" class="cve-q-i" /><span>Lo ven los miembros del equipo, en el muro, con tu nombre.</span></li>
          {!suyo && <li class="cve-q"><Icono n="hecho" class="cve-q-i" /><span>Sale con la corrección de tu coach: la nota y los puntos (bien y a mejorar).</span></li>}
          <li class="cve-q cve-q-no"><Icono n="candado" class="cve-q-i" /><span>{suyo ? 'No salen los kilos ni el tempo.' : 'No salen los kilos, ni el tempo, ni lo que habéis hablado sobre el vídeo.'}</span></li>
          <li class="cve-q"><Icono n="deshacer" class="cve-q-i" /><span>Lo quitas cuando quieras, y deja de verse al momento.</span></li>
        </ul>
        <button class="btn btn-primario" disabled={ocupado}>{ocupado ? 'Compartiendo…' : 'Compartir el vídeo'}</button>
      </form>
    </Hoja>
  );
}
