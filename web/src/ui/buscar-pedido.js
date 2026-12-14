// (IA del iPhone, tercera tanda, 14/12/2026) «Oye Siri, pregunta a FBE Equipo»: Siri pregunta «¿Qué quieres saber?» y abre
// la app con la pregunta (fbeequipo://ir/buscar?q=…). Aquí se apunta para esta pestaña y se avisa: AtletaApp abre «Buscar
// en la app» con ese texto y lo pregunta como si se hubiera escrito (a su historial o a las guías).
const CLAVE = 'fbe-buscar-pedido';
export const EVENTO_BUSCAR = 'fbe-buscar-app';

// De la dirección, la pregunta ('' sin pregunta: el acceso rápido «Buscar en la app»), o null
export function preguntaDeEnlace(url) {
  const u = String(url || '').trim();
  if (/^fbeequipo:\/\/ir\/buscar\/?$/i.test(u)) return '';
  const m = /^fbeequipo:\/\/ir\/buscar\?q=([^#]{1,400})$/i.exec(u);
  if (!m) return null;
  let q = '';
  try { q = decodeURIComponent(m[1].replace(/\+/g, ' ')); } catch { return null; }
  q = q.replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);
  return q.length >= 2 ? q : null;
}

export function pedirBusquedaApp(q) {
  try { sessionStorage.setItem(CLAVE, JSON.stringify({ q, t: Date.now() })); } catch { /* */ }
  try { window.dispatchEvent(new Event(EVENTO_BUSCAR)); } catch { /* */ }
}
// La pregunta pedida hace un momento (y se olvida), o null
export function tomarBusquedaApp() {
  try {
    const x = JSON.parse(sessionStorage.getItem(CLAVE) || 'null');
    sessionStorage.removeItem(CLAVE);
    return x && typeof x.q === 'string' && (x.q === '' || x.q.length >= 2) && Date.now() - Number(x.t) < 20000 ? x.q : null;
  } catch { return null; }
}
