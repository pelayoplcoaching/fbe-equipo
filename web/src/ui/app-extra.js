// (Mejoras nativas, 11/12/2026) Lo del propio iPhone que la web pide a la app (plugins FbeApp y FbeSalud). Solo en la app
// de iPhone; se pide aparte (import()), así no pesa en la web.
//   · pedirValoracionSiToca(): la ventanita de Apple para valorar la app, en un buen momento (un récord o la semana
//     completa, ui/atleta/EscenaFinal.jsx). Como mucho una vez cada 120 días, y no la primera semana con la app (Apple, además,
//     no la enseña más de tres veces al año).
//   · indexarBuscador({ pestanas, protocolos }): lo que se encuentra desde el buscador del iPhone (Spotlight): las pantallas
//     que tiene cada uno y los protocolos (cada uno abre su ficha). Una vez al día como mucho.
//   · borrarBuscador(): al cerrar sesión.
//   · atencionPlena(id, atleta): al marcar un protocolo de respiración o de meditación, sus minutos a Salud como «minutos de
//     atención plena», solo si el atleta tiene «Apuntar en Salud» encendido (ui/salud-nativa.js, apuntarSolo). Los minutos
//     salen de cada protocolo (logica/protocolos.js): meditar y el suspiro, cinco; el descanso guiado, diez (lo menos que dice).
import { pluginNativo } from './nativo.js';
import { apuntarSolo, saludEnPausa } from './salud-nativa.js';

const leer = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const poner = (k, v) => { try { localStorage.setItem(k, v); } catch { /* */ } };
const quitar = (k) => { try { localStorage.removeItem(k); } catch { /* */ } };

const K_PRIMERA = 'fbe-app-primera', K_VALORAR = 'fbe-valorar', K_INDICE = 'fbe-indice';
const DIA = 86400000;

// La primera vez que se abre la app (para no pedir la valoración la primera semana)
export function marcarPrimeraVez(ahora = Date.now()) { if (!leer(K_PRIMERA)) poner(K_PRIMERA, String(ahora)); }

export function tocaValorar(ahora = Date.now()) {
  const primera = Number(leer(K_PRIMERA)) || ahora;
  const ultima = Number(leer(K_VALORAR)) || 0;
  return ahora - primera >= 7 * DIA && ahora - ultima >= 120 * DIA;
}
export async function pedirValoracionSiToca(ahora = Date.now()) {
  const P = pluginNativo('FbeApp');
  if (!P || !tocaValorar(ahora)) return false;
  poner(K_VALORAR, String(ahora));
  try { return !!(await P.pedirValoracion())?.ok; } catch { return false; }
}

// Lo que va al buscador: [{ id, titulo, texto?, ruta, claves? }]
export function itemsBuscador({ pestanas = [], protocolos = [] } = {}) {
  const items = [];
  for (const [t, nombre] of pestanas) if (t && nombre) items.push({ id: `pantalla-${t}`, titulo: nombre, ruta: `#${t}`, claves: ['FBE Equipo'] });
  for (const p of protocolos) {
    if (!p?.id || !p?.titulo) continue;
    items.push({ id: `protocolo-${p.id}`, titulo: p.titulo, texto: p.corto || '', ruta: `#protocolo/${p.id}`, claves: ['Protocolos'] });
  }
  return items;
}
// (IA del iPhone, 13/12/2026) y las recetas del equipo (al abrir la pestaña Recetas): cada una abre Recetas con ella buscada. El índice
// se rehace entero cada vez (lo de antes se borra), así que se guarda lo último de cada parte y se manda todo junto
const K_BASE = 'fbe-indice-base', K_RECETAS = 'fbe-indice-recetas';
// (App Store, 15/12/2026) y lo de «Aprende»: guías, palabras del glosario y fichas (logica/aprende-ruta.js, itemsAprende)
const K_APRENDE = 'fbe-indice-aprende';
// (21/12/2026) y tus ejercicios, con su nombre (sin cifras): cada uno abre su ficha
const K_EJERCICIOS = 'fbe-indice-ejercicios', K_WIDGET_EJ = 'fbe-indice-widget-ej';
const leerLista = (k) => { try { const l = JSON.parse(leer(k) || '[]'); return Array.isArray(l) ? l : []; } catch { return []; } };
export const slugReceta = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60).replace(/-+$/, '');
export function itemsRecetas(recetas = []) {
  const vistos = new Set();
  const items = [];
  for (const r of recetas || []) {
    const slug = slugReceta(r?.titulo || r?.nombre);
    if (!slug || vistos.has(slug)) continue;
    vistos.add(slug);
    items.push({ id: `receta-${slug}`, titulo: String(r.titulo || r.nombre).slice(0, 80), texto: String(r.descripcion || r.corto || '').slice(0, 200), ruta: `#recetas/${slug}`, claves: ['Recetas'] });
    if (items.length >= 400) break;
  }
  return items;
}
async function indexarTodo(ahora) {
  const P = pluginNativo('FbeApp');
  if (!P) return 0;
  const items = [...leerLista(K_BASE), ...leerLista(K_RECETAS), ...leerLista(K_APRENDE), ...leerLista(K_EJERCICIOS)];
  const firma = `${new Date(ahora).toISOString().slice(0, 10)}|${items.map((i) => i.id).join(',')}`;
  if (leer(K_INDICE) === firma) return 0;
  try { const r = await P.indexar({ items }); poner(K_INDICE, firma); return r?.indexados || items.length; } catch { return 0; }
}
export async function indexarBuscador(datos, ahora = Date.now()) {
  if (!pluginNativo('FbeApp')) return 0;
  poner(K_BASE, JSON.stringify(itemsBuscador(datos)));
  return indexarTodo(ahora);
}
// (App Store) «Aprende», al abrirla (las guías que ve cada uno: quien va por su cuenta, sin las de la asesoría)
export async function indexarAprende(items, ahora = Date.now()) {
  if (!pluginNativo('FbeApp')) return 0;
  poner(K_APRENDE, JSON.stringify((items || []).slice(0, 300)));
  return indexarTodo(ahora);
}
// (21/12/2026, punto 11 de «claude/propuesta-alto-nivel-fable.md») Los ejercicios que ha hecho, en el buscador del iPhone y (1.0.12) en Siri y
// Atajos: solo el nombre. ejercicios: [{ id, nombre }] (del más hecho al menos). Se rehace si cambia la lista
export function itemsEjercicios(ejercicios = []) {
  const vistos = new Set(), items = [];
  for (const e of ejercicios) {
    const slug = slugReceta(e?.nombre);
    if (!slug || vistos.has(slug)) continue;
    vistos.add(slug);
    items.push({ id: `ejercicio-${slug}`, titulo: String(e.nombre).slice(0, 80), texto: 'Tu historial, tus récords y la técnica', ruta: `#ejercicio/${slug}`, claves: ['Ejercicios'] });
    if (items.length >= 150) break;
  }
  return items;
}
// series (las de api.historial): con ellas, el widget «Tu ejercicio» (desde la 1.0.12) lleva su mejor serie y su 1RM estimado
export async function indexarEjercicios(ejercicios, { series = null, ahora = Date.now() } = {}) {
  const P = pluginNativo('FbeApp');
  if (!P) return 0;
  const items = itemsEjercicios(ejercicios), t = JSON.stringify(items);
  poner(K_EJERCICIOS, t);
  if (P.ejerciciosSiri) {
    const { ejerciciosParaElIphone } = await import('../logica/ejercicios-iphone.js');
    const l = ejerciciosParaElIphone(ejercicios, series || [], { slug: slugReceta, hoy: new Date(ahora).toISOString().slice(0, 10) }), h = huellaTexto(JSON.stringify(l));
    if (leer(K_WIDGET_EJ) !== h) { try { await P.ejerciciosSiri({ ejercicios: l }); poner(K_WIDGET_EJ, h); } catch { /* */ } }
  }
  return indexarTodo(ahora);
}
// (IA del iPhone, segunda tanda, 14/12/2026) Las recetas, también para la inteligencia visual y Siri (Recetas.swift): su
// dirección, el nombre, las palabras para encontrarlas (sin tildes) y sus cifras por ración. Nada personal.
const llanoR = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
const cifra = (x) => (x == null || x === '' || !Number.isFinite(Number(x)) ? null : Math.round(Number(x) * 10) / 10);
export function recetasParaElIphone(recetas = []) {
  const out = [], vistos = new Set();
  for (const r of recetas || []) {
    const s = slugReceta(r?.nombre);
    if (!s || vistos.has(s)) continue;
    vistos.add(s);
    const ing = (Array.isArray(r.ingredientes) ? r.ingredientes : []).map((i) => String(i?.nombre || '').trim()).filter(Boolean).slice(0, 30).map((x) => x.slice(0, 60));
    const p = llanoR([r.nombre, r.libro?.capitulo, r.libro?.bloque, ...(Array.isArray(r.etiquetas) ? r.etiquetas : []), ...ing].filter(Boolean).join(' ')).slice(0, 1200);
    out.push({ s, n: String(r.nombre).slice(0, 100), p, k: cifra(r.kcal), g: cifra(r.proteina_g), i: ing });
    if (out.length >= 600) break;
  }
  return out;
}
const K_VISUAL = 'fbe-recetas-visual', K_RECETAS_EN = 'fbe-recetas-en';
const huellaTexto = (t) => { let h = 5381; for (let i = 0; i < t.length; i++) h = ((h << 5) + h + t.charCodeAt(i)) | 0; return `${t.length}:${h}`; };
// enComidas: el recetario está dentro de Comidas (quien lleva la nutrición), no en su pestaña: ahí abren sus enlaces
export async function indexarRecetas(recetas, { enComidas = false, ahora = Date.now() } = {}) {
  const P = pluginNativo('FbeApp');
  if (!P) return 0;
  poner(K_RECETAS, JSON.stringify(itemsRecetas(recetas)));
  poner(K_RECETAS_EN, enComidas ? 'comidas' : 'recetas');
  if (P.recetasVisual) {
    const lista = recetasParaElIphone(recetas);
    const h = huellaTexto(JSON.stringify(lista));
    if (leer(K_VISUAL) !== h) { try { await P.recetasVisual({ recetas: lista }); poner(K_VISUAL, h); } catch { /* sin ellas */ } }
  }
  return indexarTodo(ahora);
}
// ¿Dónde abre una receta del buscador, la inteligencia visual o Siri? (lo guarda indexarRecetas)
export const recetasEn = () => (leer(K_RECETAS_EN) === 'comidas' ? 'comidas' : 'recetas');
export async function borrarBuscador() {
  quitar(K_INDICE); quitar(K_BASE); quitar(K_RECETAS); quitar(K_APRENDE); quitar(K_EJERCICIOS); quitar(K_WIDGET_EJ); quitar(K_VISUAL); quitar(K_RECETAS_EN);
  try { await pluginNativo('FbeApp')?.borrarIndice(); } catch { /* */ }
  accesosPuestos = '';
  try { await pluginNativo('FbeApp')?.accesosRapidos?.({ items: [] }); } catch { /* */ }
}

// (tanda de diciembre) Los accesos rápidos del icono (mantener pulsado FBE Equipo): los del atleta, según sus pestañas
// (y «Apuntar mi peso» si lo apunta: consentimiento de salud y sin ocultarlo); los del coach, lo suyo. Iconos del iPhone.
export function accesosDe(rol, { pestanas = [], conPeso = false } = {}) {
  if (rol === 'coach') {
    return [
      { id: 'revisar', titulo: 'Revisar', icono: 'tray.full', url: 'fbeequipo://ir/revisar' },
      { id: 'mensajes', titulo: 'Mensajes', icono: 'bubble.left.and.bubble.right', url: 'fbeequipo://ir/mensajes' },
      { id: 'escribir', titulo: 'A quién escribir', icono: 'person.2', url: 'fbeequipo://ir/radar' },
    ];
  }
  return [
    { id: 'sesion', titulo: 'Empezar la sesión', icono: 'figure.strengthtraining.traditional', url: 'fbeequipo://ir/empezar' },
    pestanas.includes('checkin') && { id: 'checkin', titulo: 'Check-in', icono: 'checklist', url: 'fbeequipo://ir/checkin' },
    conPeso && { id: 'peso', titulo: 'Apuntar mi peso', icono: 'scalemass', url: 'fbeequipo://ir/peso' },
    { id: 'buscar', titulo: 'Buscar en la app', icono: 'magnifyingglass', url: 'fbeequipo://ir/buscar' },
  ].filter(Boolean);
}
let accesosPuestos = '';
export function ponerAccesos(rol, opciones = {}) {
  const P = pluginNativo('FbeApp');
  if (!P?.accesosRapidos) return;
  const items = accesosDe(rol, opciones);
  const k = JSON.stringify(items);
  if (k === accesosPuestos) return;
  accesosPuestos = k;
  Promise.resolve(P.accesosRapidos({ items })).catch(() => { accesosPuestos = ''; });
}

// (1.0.12) El widget «Tu ejercicio», al día: un rato después de abrir la app (sin estorbar al arranque) y al acabar una sesión
let delAtleta = null;   // (al acabar una sesión se llama sin nada: el de esta visita)
export function ejerciciosAlDia({ api = delAtleta?.api, id = delAtleta?.id, espera = 9000 } = {}) {
  delAtleta = api && id ? { api, id } : null;
  if (!api?.historial || !id || !pluginNativo('FbeApp')?.ejerciciosSiri) return;
  setTimeout(async () => {
    try {
      const [{ ejerciciosDeHistorial }, series] = await Promise.all([import('../logica/buscar-todo.js'), api.historial(id)]);
      const l = ejerciciosDeHistorial(series);
      if (l.length) await indexarEjercicios(l, { series });
    } catch { /* (la próxima vez) */ }
  }, espera);
}

// Al entrar el atleta en la app de iPhone (lo pide AtletaApp; aquí, para no pesar en el arranque): sus pantallas y los
// protocolos, en el buscador del iPhone, y la foto y el nombre de su coach para los avisos de sus mensajes (la extensión de
// avisos, ui/widgets-app.js). Lo del coach, una vez por atleta.
let remitenteDe = null;
export async function alEntrar({ api = null, id = null, pestanas = [], protocolos = false } = {}) {
  marcarPrimeraVez();
  const P = protocolos ? await import('../logica/protocolos.js').catch(() => null) : null;
  indexarBuscador({ pestanas, protocolos: P?.PROTOCOLOS || [] });
  if (!api || !id || remitenteDe === id) return;
  ejerciciosAlDia({ api, id });
  remitenteDe = id;
  const [foto, nombre] = await Promise.all([api.fotoCoach?.().catch(() => null), api.nombreCoach?.().catch(() => null)]);
  (await import('./widgets-app.js')).guardarRemitente({ foto, nombre });
  renovarLlave({ api, atleta: id }).catch(() => {});
}

// (mensajes con la app oficial, 153) La llave del móvil, para escribir a tu coach desde Siri, el Centro de control o
// «Compartir» sin abrir la app: se pide con tu sesión y se guarda en el llavero del iPhone (FbeApp.ponerLlave, desde la
// 1.0.9). Dura 30 días; se renueva una vez por semana. En el navegador o en una app anterior, nada.
const K_LLAVE = 'fbe-llave-movil';
export async function renovarLlave({ api = null, atleta = null, ahora = Date.now() } = {}) {
  const F = pluginNativo('FbeApp');
  if (typeof F?.ponerLlave !== 'function' || typeof api?.llaveMovil !== 'function') return false;
  const antes = Number(leer(K_LLAVE)) || 0;
  if (antes && ahora - antes < 7 * 864e5 && ahora >= antes) return false;
  const r = await api.llaveMovil(atleta).catch(() => null);
  if (!r) return false;
  try { await F.ponerLlave({ llave: r.llave, dias: r.dias, ...(r.url ? { url: r.url } : {}) }); } catch { return false; }
  poner(K_LLAVE, String(ahora));
  return true;
}

export const MINUTOS_ATENCION = { meditar: 5, suspiro: 5, 'descanso-guiado': 10 };
const K_ATENCION = 'fbe-atencion';
export async function atencionPlena(id, atleta, ahora = Date.now()) {
  const minutos = MINUTOS_ATENCION[id];
  const S = pluginNativo('FbeSalud');
  if (!minutos || !S || !apuntarSolo(atleta) || saludEnPausa(atleta)) return false;
  // Una vez al día por protocolo (desmarcar y volver a marcar no lo apunta dos veces)
  const clave = `${new Date(ahora).toISOString().slice(0, 10)}|${id}`;
  let hechos = [];
  try { hechos = JSON.parse(leer(K_ATENCION) || '[]'); } catch { hechos = []; }
  if (hechos.includes(clave)) return false;
  try {
    const r = await S.guardarAtencionPlena({ minutos, fin: ahora });
    if (r?.ok) poner(K_ATENCION, JSON.stringify([...hechos.filter((h) => h.slice(0, 10) === clave.slice(0, 10)), clave]));
    return !!r?.ok;
  } catch { return false; }
}
