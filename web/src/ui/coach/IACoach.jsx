// (IA del iPhone, 13/12/2026) En la revisión semanal del coach (RevisionDetalle.jsx), su trozo aparte:
//   · MarcasCheckin: bajo lo que el atleta escribe en su check-in, si habla de dolor (y dónde), de dormir mal, de un viaje
//     o de un cambio de horario. En cualquier sitio con el lector propio; en el iPhone con Apple Intelligence, el modelo.
//   · ResumenSemanaIA: «Su semana, resumida», al tocar, con el modelo del iPhone del coach (solo ahí). Se queda guardado en
//     este móvil para esa semana mientras el atleta no escriba nada nuevo.
import { useEffect, useMemo, useState } from 'preact/hooks';
import { Icono, useApp } from '../comunes.jsx';
import { Imagen } from '../Imagen.jsx';
import { esApp } from '../nativo.js';
import { NOMBRE_ZONA } from '../../logica/calculos.js';
import { marcasDeTexto, INSTRUCCIONES_MARCAS, leerMarcasModelo, etiquetaMarca, textoSemana, INSTRUCCIONES_RESUMEN, leerResumen, TEXTO_RESPONDER } from '../../logica/ia-coach.js';
import { anadirImagenes } from '../../logica/imagenes.js';
import LISTA_TROZOS from '../../datos/imagenes-trozos.json';
// (IA del iPhone, 13/12/2026) sus ilustraciones viajan con este trozo (datos/imagenes-trozos.json), no con el arranque
anadirImagenes(LISTA_TROZOS);

const ia = () => import('../../datos/ia-iphone.js');
const huella = (t) => { let h = 0; for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) | 0; return String(h); };

// (lo que ya ha mirado el modelo en esta visita, por texto)
const marcasVistas = new Map();
export function MarcasCheckin({ texto }) {
  const t = String(texto || '').trim();
  const [marcas, setMarcas] = useState(() => marcasVistas.get(t) || marcasDeTexto(t));
  useEffect(() => {
    if (!t || !esApp() || marcasVistas.has(t)) return undefined;
    let vivo = true;
    (async () => {
      const m = await ia();
      if ((await m.estadoIA()).modelo !== 'si') return;
      const r = await m.responder(INSTRUCCIONES_MARCAS, t.slice(0, 2000), { tope: 80 });
      if (r == null) return;
      const deModelo = /^\W*nada\W*$/i.test(r.trim()) ? [] : leerMarcasModelo(r, t);
      marcasVistas.set(t, deModelo);
      if (vivo) setMarcas(deModelo);
    })().catch(() => {});
    return () => { vivo = false; };
  }, [t]);
  if (!marcas.length) return null;
  return (
    <ul class="rev-progreso" aria-label="Lo que menciona">
      {marcas.map((m) => <li key={`${m.tipo}-${m.zona || ''}`} class={`chip ${m.tipo === 'dolor' ? 'alerta' : 'aviso'}`}>{etiquetaMarca(m)}</li>)}
    </ul>
  );
}

const CLAVE = 'fbe-resumen-ia';
const leerTodo = () => { try { return JSON.parse(localStorage.getItem(CLAVE) || '{}') || {}; } catch { return {}; } };
function guardar(clave, h, r) {
  try {
    const m = leerTodo();
    m[clave] = { h, r, f: Date.now() };
    for (const k of Object.keys(m).sort((a, b) => (m[b].f || 0) - (m[a].f || 0)).slice(80)) delete m[k];
    localStorage.setItem(CLAVE, JSON.stringify(m));
  } catch { /* */ }
}

export function ResumenSemanaIA({ x, atletaId, lunes }) {
  const { aviso } = useApp();
  const texto = useMemo(() => textoSemana(x, { nombreZona: NOMBRE_ZONA }), [x]);
  const clave = `${atletaId}:${lunes}`;
  const h = texto ? huella(texto) : null;
  const [res, setRes] = useState(() => { const g = leerTodo()[clave]; return g && g.h === h ? g.r : null; });
  const [modelo, setModelo] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  useEffect(() => {
    if (!esApp()) return undefined;
    let vivo = true;
    ia().then((m) => m.estadoIA()).then((e) => { if (vivo) setModelo(e.modelo); }).catch(() => {});
    return () => { vivo = false; };
  }, []);
  if (!texto || (!res && modelo !== 'si')) return null;
  const resumir = async () => {
    setOcupado(true);
    try {
      const m = await ia();
      const r = await m.responder(INSTRUCCIONES_RESUMEN, texto, { tope: 400 });
      const leido = r ? leerResumen(r, texto) : null;
      if (leido) { guardar(clave, h, leido); setRes(leido); } else aviso('Tu iPhone no ha podido resumirlo. Lee sus notas y mensajes más abajo', 'error');
    } catch { aviso('Tu iPhone no ha podido resumirlo', 'error'); }
    setOcupado(false);
  };
  return (
    <section class="rev-bloque" aria-label="Su semana, resumida">
      <h2 class="h-con-ilu"><Imagen id="ia-resumen-semana" clase="ico-ilu" tamanos="44px" />Su semana, resumida</h2>
      {!res ? (
        <button type="button" class="btn btn-peq" onClick={resumir} disabled={ocupado} aria-busy={ocupado ? 'true' : undefined}>
          <Icono n="estrella" /> {ocupado ? 'Resumiendo…' : 'Resumir con tu iPhone'}
        </button>
      ) : (
        <div class="pila-xs">
          {res.resumen.length > 0 && <ul class="pila-xs">{res.resumen.map((f, i) => <li key={i} class="peq">{f}</li>)}</ul>}
          {res.responder.length > 0 && (
            <ul class="rev-progreso" aria-label="Lo que pide respuesta">
              {res.responder.map((r, i) => <li key={i} class={`chip ${r.tipo === 'dolor' ? 'alerta' : 'aviso'}`}><strong>{TEXTO_RESPONDER[r.tipo]}:</strong> {r.texto}</li>)}
            </ul>
          )}
          <p class="mini terciario">Hecho por tu iPhone con lo que ha escrito. Léelo antes de responder.</p>
        </div>
      )}
    </section>
  );
}
