// (IA del iPhone, 13/12/2026; audios, 21/12/2026) El texto y el resumen de las notas de voz que te mandan: los hace el propio
// iPhone y se guardan solo en este móvil (localStorage «fbe-transcripciones», las 300 últimas), por cuenta. Al cerrar la
// sesión se borran (App.jsx llama a olvidarTextosVoz). Aquí, sin pantalla: lo usan TextoVoz.jsx, el buscador del chat y
// el resumen de las notas sin escuchar.
import { pideResumen, INSTRUCCIONES_RESUMEN, limpiarResumen } from '../../logica/resumenVoz.js';
import { leerAjustes } from '../ajustes.js';
import { frasesDe, guardarFrases, abrirFrases } from '../../logica/frases-voz.js';

const CLAVE = 'fbe-transcripciones';
const MAX = 300;
const leer = () => { try { return JSON.parse(localStorage.getItem(CLAVE) || '{}') || {}; } catch { return {}; } };
function escribir(id, cambio) {
  try {
    const m = leer();
    m[id] = { ...(m[id] || {}), ...cambio, f: Date.now() };
    const ids = Object.keys(m).sort((a, b) => (m[b].f || 0) - (m[a].f || 0));
    for (const x of ids.slice(MAX)) delete m[x];
    localStorage.setItem(CLAVE, JSON.stringify(m));
  } catch { /* (sin sitio: se queda solo en pantalla) */ }
}
export const transcripcionDe = (id) => (id ? leer()[id]?.t || null : null);
export const resumenDe = (id) => (id ? leer()[id]?.r || null : null);
export const guardarTexto = (id, t, frases = null) => escribir(id, { t, ...(frases?.length ? { p: guardarFrases(frases) } : {}) });
// (iPhone 1.0.12) sus frases con el segundo en que empiezan: [{ t, s, f }] (vacío, si se pasó a texto con una versión de antes)
export const frasesDeVoz = (id) => (id ? abrirFrases(leer()[id]?.p) : []);
export const guardarResumen = (id, r) => escribir(id, { r });
// (y los subtítulos de los vídeos: ui/Subtitulos.jsx)
export function olvidarTextosVoz() { try { localStorage.removeItem(CLAVE); localStorage.removeItem('fbe-subtitulos'); } catch { /* */ } }
// La clave de una nota (la de siempre: el id de su archivo o su ruta)
export const claveVoz = (archivo) => (archivo ? String(archivo.id || archivo.ruta || '') || null : null);

// Una cosa cada vez (pasar a texto y resumir ocupan el iPhone): la cola
let cola = Promise.resolve();
const enCola = (f) => { const p = cola.then(f, f); cola = p.catch(() => {}); return p; };

// Pasa a texto una nota (si no lo estaba) y, si es larga y hay Apple Intelligence, la resume. pedirUrl: el enlace del audio.
// Devuelve { texto, resumen, motivo } (motivo: 'formato' | 'nada' | 'red' | 'permiso' | null)
// (ia-iphone.js se carga aquí, solo al usarlo: el chat y su buscador solo leen lo guardado)
// (iPhone 1.0.12) esVideo: una nota de vídeo (el iPhone le saca el sonido él solo)
export function textoYResumen({ id, mime, pedirUrl, resumir = true, esVideo = false }) {
  return enCola(async () => {
    const { estadoIA, transcribir, responder, extDeAudio, subtitular } = await import('../../datos/ia-iphone.js');
    let texto = transcripcionDe(id);
    if (!texto) {
      if (mime && !extDeAudio(mime)) return { texto: null, resumen: null, motivo: 'formato' };
      let r;
      if (esVideo) {
        const x = await pedirUrl().then(subtitular).catch(() => ({ trozos: [], motivo: 'red' }));
        if (x.motivo === 'red') return { texto: null, resumen: null, motivo: 'red' };
        r = { texto: x.trozos.map((t) => t.t).join(' ') || null, trozos: x.trozos, motivo: x.motivo };
      } else {
        let blob;
        try { blob = await (await fetch(await pedirUrl())).blob(); } catch { return { texto: null, resumen: null, motivo: 'red' }; }
        r = await transcribir(blob, mime || blob.type);
      }
      if (!r?.texto) return { texto: null, resumen: null, motivo: r?.motivo === 'formato' ? 'formato' : r?.motivo === 'permiso' ? 'permiso' : 'nada' };
      texto = r.texto;
      guardarTexto(id, texto, frasesDe(r.trozos || []));
    }
    let resumen = resumenDe(id);
    if (!resumen && resumir && pideResumen(texto) && (await estadoIA()).modelo === 'si') {
      resumen = limpiarResumen(await responder(INSTRUCCIONES_RESUMEN, texto, { tope: 220 }).catch(() => null)) || null;
      if (resumen) guardarResumen(id, resumen);
    }
    return { texto, resumen, motivo: null };
  });
}

// Ajuste: «Resumir las notas de voz al abrir el chat» (Ajustes, en este móvil). Sin él, al tocar
export const resumirSolo = () => { try { return leerAjustes().resumirVoz === true; } catch { return false; } };
