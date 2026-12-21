// (IA del iPhone, 13/12/2026) «Pasar a texto» bajo una nota de voz recibida: el iPhone la escucha y la escribe, en el propio
// móvil (nada sale de él). El texto se queda guardado en este móvil (no en la base): la próxima vez sale ya escrito.
// (audios, 21/12/2026; doc del proyecto «claude/propuesta-audios.md», A1 y A3) Y su resumen: si la nota es larga y el iPhone
// tiene Apple Intelligence, «Resumen: …» y «Ver el texto entero». Con «Resumir las notas de voz al abrir el chat» (Ajustes), sale
// solo, sin tocar nada (solo si ya se dio el permiso). ResumenVoces: un resumen de todas las que no has escuchado.
// Solo en la app de iPhone con el reconocimiento de voz sin internet (si no, no sale nada).
import { useEffect, useMemo, useState } from 'preact/hooks';
import { Icono, useApp } from '../comunes.jsx';
import { estadoIA, pedirVoz, extDeAudio, responder } from '../../datos/ia-iphone.js';
import { transcripcionDe, resumenDe, textoYResumen, resumirSolo, claveVoz, frasesDeVoz } from './voz-textos.js';
import { fraseEn } from '../../logica/frases-voz.js';
import { marcasDeTexto, etiquetaMarca } from '../../logica/ia-coach.js';
import { pideResumen, textoVarias, INSTRUCCIONES_VARIAS, limpiarResumen } from '../../logica/resumenVoz.js';

export { transcripcionDe } from './voz-textos.js';

const AVISOS = {
  formato: 'Este audio no se puede pasar a texto en el iPhone',
  nada: 'No se ha entendido el audio',
  red: 'No se ha podido descargar el audio. Prueba otra vez',
  permiso: 'Para pasar audios a texto, permite el reconocimiento de voz a FBE Equipo en Ajustes del iPhone',
};

// (21/12/2026) Para el coach, lo que menciona la nota, con las mismas marcas que su check-in (dolor y dónde, dormir mal, un viaje,
// un cambio de horario): del texto que ha sacado el iPhone, con el lector propio de palabras
function MarcasVoz({ texto }) {
  const m = marcasDeTexto(texto);
  if (!m.length) return null;
  return <ul class="vt-marcas" aria-label="Lo que menciona">{m.map((x) => <li key={`${x.tipo}-${x.zona || ''}`} class={`chip ${x.tipo === 'dolor' ? 'alerta' : 'aviso'}`}>{etiquetaMarca(x)}</li>)}</ul>;
}

// (iPhone 1.0.12) El texto que sigue a la voz: la frase que suena, resaltada; tocar una la hace sonar desde ahí
function TextoQueSigue({ frases, segundo, irA }) {
  const [k, setK] = useState(-1);
  useEffect(() => { const t = setInterval(() => { const s = segundo(); setK(s == null ? -1 : fraseEn(frases, s)); }, 250); return () => clearInterval(t); }, [frases]);
  return (
    <p class="peq voz-texto vt-frases" lang="es"><span class="sr">Nota de voz pasada a texto; toca una frase para oírla: </span>
      {/* (span y no button: un botón no se parte entre líneas y el texto dejaría de leerse como un párrafo) */}
      {frases.map((f, i) => <span key={i}><span role="button" tabIndex={0} class={`vt-frase ${i === k ? 'suena' : ''}`} aria-current={i === k ? 'true' : undefined} onClick={() => irA(f.s)}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); irA(f.s); } }}>{f.t}</span>{' '}</span>)}
    </p>
  );
}

export function TextoVoz({ id, mime, pedirUrl, segundo = () => null, irA = null, esVideo = false }) {
  const { aviso, perfil } = useApp();
  const marcas = perfil?.rol === 'coach' ? (t) => <MarcasVoz texto={t} /> : () => null;
  const [texto, setTexto] = useState(() => transcripcionDe(id));
  const [resumen, setResumen] = useState(() => resumenDe(id));
  const [entero, setEntero] = useState(false);
  const [ia, setIa] = useState(null); // { voz, modelo }
  const [ocupado, setOcupado] = useState(false);
  const frases = useMemo(() => (texto && irA ? frasesDeVoz(id) : []), [id, texto]);
  useEffect(() => { let vivo = true; estadoIA().then((e) => { if (vivo) setIa(e); }).catch(() => {}); return () => { vivo = false; }; }, []);
  const conModelo = ia?.modelo === 'si';
  const hacer = async ({ solo = false } = {}) => {
    let v = ia?.voz;
    if (v === 'permiso') { if (solo) return; v = await pedirVoz(); setIa((x) => ({ ...x, voz: v })); }
    if (v !== 'si') { if (!solo) aviso(AVISOS.permiso, 'error'); return; }
    setOcupado(true);
    const r = await textoYResumen({ id, mime, pedirUrl, esVideo }).catch(() => ({ motivo: 'nada' }));
    setOcupado(false);
    if (r.texto) { setTexto(r.texto); setResumen(r.resumen || null); } else if (!solo) aviso(AVISOS[r.motivo] || AVISOS.nada, 'error');
  };
  // (A1) solo, al abrir el chat, si está el ajuste y ya hay permiso
  useEffect(() => {
    if (!ia || ia.voz !== 'si' || !resumirSolo() || ocupado) return;
    if (!texto || (!resumen && conModelo && pideResumen(texto))) hacer({ solo: true });
  }, [ia]);
  if (texto) {
    const largo = pideResumen(texto);
    if (resumen && !entero) {
      return (
        <div class="vt-caja" aria-live="polite">
          <p class="peq vt-resumen" lang="es"><strong>Resumen:</strong> {resumen}</p>
          <button type="button" class="btn-texto mini vt-ver" onClick={() => setEntero(true)}>Ver el texto entero</button>
          {marcas(texto)}
        </div>
      );
    }
    return (
      <div class="vt-caja">
        {frases.length > 1 ? <TextoQueSigue frases={frases} segundo={segundo} irA={irA} /> : <p class="peq voz-texto" lang="es"><span class="sr">Nota de voz pasada a texto: </span>{texto}</p>}
        {resumen ? <button type="button" class="btn-texto mini vt-ver" onClick={() => setEntero(false)}>Ver el resumen</button>
          : largo && conModelo ? (
            <button type="button" class="btn-texto mini vt-ver" onClick={() => hacer()} disabled={ocupado} aria-busy={ocupado ? 'true' : undefined}>
              <Icono n="estrella" /> {ocupado ? 'Resumiendo…' : 'Resumir'}
            </button>
          ) : null}
        {marcas(texto)}
      </div>
    );
  }
  if (!ia || ia.voz === 'no' || (mime && !extDeAudio(mime))) return null;
  return (
    <button type="button" class="btn-texto mini voz-a-texto" onClick={() => hacer()} disabled={ocupado} aria-busy={ocupado ? 'true' : undefined}>
      <Icono n="texto" /> {ocupado ? (conModelo ? 'Pasando a texto y resumiendo…' : 'Pasando a texto…') : conModelo ? 'Pasar a texto y resumir' : 'Pasar a texto'}
    </button>
  );
}

// (A3) Las notas de voz que no has escuchado (dos o más), resumidas juntas por el iPhone. notas: [{ c (el mensaje), pedirUrl }].
// No cuenta como escucharlas (el micro azul no cambia). El resumen no se guarda.
export function ResumenVoces({ notas = [], nombre = '' }) {
  const { aviso } = useApp();
  const [modelo, setModelo] = useState(null);
  const [res, setRes] = useState(null);
  const [paso, setPaso] = useState(null); // «2 de 3»
  useEffect(() => { let vivo = true; estadoIA().then((e) => { if (vivo) setModelo(e.voz === 'si' || e.voz === 'permiso' ? e.modelo : 'no'); }).catch(() => {}); return () => { vivo = false; }; }, []);
  const huella = notas.map((n) => n.c.id).join(',');
  useEffect(() => { setRes(null); }, [huella]);
  if (notas.length < 2 || modelo !== 'si') return null;
  const resumir = async () => {
    const e = await estadoIA({ fresco: true });
    if (e.voz === 'permiso') { const v = await pedirVoz(); if (v !== 'si') { aviso(AVISOS.permiso, 'error'); return; } }
    const textos = [];
    for (let i = 0; i < notas.length; i++) {
      setPaso(`${i + 1} de ${notas.length}`);
      const n = notas[i];
      const r = await textoYResumen({ id: claveVoz(n.c.archivo), mime: n.c.archivo?.mime || null, pedirUrl: n.pedirUrl, resumir: false }).catch(() => ({}));
      if (r?.texto) textos.push({ texto: r.texto, seg: n.c.archivo?.duracion_seg || null });
    }
    setPaso('resumen');
    const t = textoVarias(textos);
    const r = t ? limpiarResumen(await responder(INSTRUCCIONES_VARIAS, t, { tope: 320 }).catch(() => null)) : '';
    setPaso(null);
    if (r) setRes({ texto: r, n: textos.length }); else aviso('Tu iPhone no ha podido resumirlas', 'error');
  };
  return (
    <section class="msjr" aria-label="Las notas de voz que no has escuchado, resumidas">
      {!res ? (
        <button type="button" class="btn btn-peq msjr-b" onClick={resumir} disabled={!!paso} aria-busy={paso ? 'true' : undefined}>
          <Icono n="micro" /> {paso === 'resumen' ? 'Resumiendo…' : paso ? `Pasando a texto (${paso})…` : `Resumir las ${notas.length} notas de voz sin escuchar`}
        </button>
      ) : (
        <div class="pila-xs msjr-caja" aria-live="polite">
          <strong class="msjr-t"><Icono n="micro" /> {res.n} notas de voz{nombre ? ` de ${nombre}` : ''}, resumidas</strong>
          <p class="peq">{res.texto}</p>
          <p class="mini terciario">Hecho por tu iPhone; no sale del móvil. No cuenta como escucharlas. Si algo importa, escúchalas.</p>
        </div>
      )}
    </section>
  );
}
