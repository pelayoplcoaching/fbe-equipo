// (Widgets, 11/12/2026) El puente con los widgets de la app de iPhone (plugin FbeWidgets, nativa/ios/App/App/
// FbeWidgetsPlugin.swift). Solo hace algo dentro de la app y con una compilación que tenga el plugin; en el navegador, o en
// las compilaciones de antes, todo es no-op.
//   · ponerPieza(nombre, entradas): cada pantalla deja lo suyo (Hoy, suplementos, protocolos, menú, Cómo llegas, Revisar,
//     A quién escribir), con lo que ya tiene calculado; aquí se convierte en la pieza de su widget (logica/widgets.js, que
//     se pide aparte y solo en la app: no pesa en lo que se descarga al abrir) y se manda, como mucho una vez cada 1,5 s.
//   · recogerMarcas(...): lo marcado desde los widgets sin abrir la app, apuntado como si se hubiera tocado dentro.
//   · descanso en vivo: descansoVivo / descansoFuera, y el evento «fbe-descanso» de la ventana con lo que se toca en la
//     pantalla bloqueada (+30 s, Saltar).
//   · olvidarWidgets(): al cerrar sesión, que los widgets no enseñen nada de nadie.
import { pluginNativo, esAppAndroid } from './nativo.js';
import { fechaMadrid } from '../logica/fechas.js';
import { rutaAprende, rutaDe } from '../logica/aprende-ruta.js';
import { siguienteBloqueo, pasosBloqueo } from '../logica/plan-bloqueo.js';

const W = () => pluginNativo('FbeWidgets');
// (tanda del fin de semana, 18/12/2026) La sesión en la pantalla bloqueada: en el iPhone, la tarjeta en vivo (FbeWidgets); en
// Android, un aviso fijo con los mismos botones (FbeSesion, nativa/android/.../FbeSesionPlugin.kt), con los mismos métodos
const V = () => W() || (esAppAndroid() ? pluginNativo('FbeSesion') : null);
export const hayWidgets = () => !!W();
// (28/12/2026) Los tres widgets de Android («Hoy», «Lo de hoy» y «Tu semana»: nativa/android/.../FbeWidgetsPlugin.kt), con
// guardar, recoger y borrar como los del iPhone. Con su propio nombre: lo demás de FbeWidgets es solo del iPhone
const A = () => (esAppAndroid() ? pluginNativo('FbeWidgetsAndroid') : null);
// Quien guarda lo que enseñan los widgets, si esta compilación los tiene
const D = () => W() || A();
// (Android, 17/12/2026) En una compilación de Android sin widgets las piezas se guardan igual (en memoria, sin mandarlas a
// ningún sitio): con ellas, «Hecho» y «Me lo he comido» de los avisos saben qué marcar (marcarDesdeAviso)
const guarda = () => !!W() || esAppAndroid();

let piezas = {};
let quien = null;
let temporizador = null;
let ultimoJson = null;

// Cada pieza, de lo que deja su pantalla a lo que enseña su widget
const CONVERTIR = {
  hoy: (L, e) => L.piezaHoy(e), semana: (L, e) => L.piezaSemana(e), s: (L, e) => L.piezaSuplementos(e), p: (L, e) => L.piezaProtocolos(e),
  // (lo de mañana: Hoy deja la fecha y la sesión que toca; la semana, su número y el bloque salen de sus piezas de hoy, sin
  // la racha, que cambia según lo de hoy)
  menu: (L, e) => L.piezaMenu(e), travesia: (L, e) => L.piezaTravesia(e), repaso: (L, e) => L.piezaRepaso(e), equipo: (L, e) => L.piezaEquipo(e), chat: (L, e) => L.piezaChat(e), manana: (L, e, P) => L.piezaManana({ ...e, semanaN: P.hoy?.e?.semanaN ?? null, bloque: P.hoy?.e?.bloque ?? null, semana: P.semana?.e ? { ...P.semana.e, racha: null } : null }), llegas: (L, e) => L.piezaLlegas(e), revisar: (L, e) => L.piezaRevisar(e?.bandeja, e?.semanal), escribir: (L, e) => L.piezaEscribir(e),
};

// (App de iPhone 1.0.7, foto del plato) «Menú de hoy» enseña la foto de la comida que toca: la de la casa de esa receta o,
// si no tiene, la de su tipo de plato (las mismas que se ven en Comidas). La foto (la de 240 px, unos 5-10 KB) se manda
// aparte (guardarFotoMenu) y solo cuando cambia; en la pieza va su nombre (menu.foto) y el widget la enseña si coincide.
// Una compilación sin guardarFotoMenu (la 1.0.6 y anteriores), sin foto: como siempre.
const MAX_FOTO = 150000;
let fotoMandada = null;
async function fotoDelPlato(P, menu, entradas) {
  const e = menu?.id != null ? (entradas?.deHoy || []).find((x) => String(x.id) === menu.id) : null;
  if (!e?.texto) return null;
  const [img, casa] = await Promise.all([import('../logica/imagenes.js'), import('./fotos-casa.js')]);
  await Promise.all([img.cargarListaImagenes(), casa.cargarFotosCasa()]);
  const id = casa.fotoCasaDe(e.texto) || img.imagenReceta(e.texto);
  if (!id) return null;
  if (id === fotoMandada) return id;
  const ruta = img.archivoPara(id, 80);
  if (!ruta) return null;
  const r = await fetch(ruta);
  if (!r.ok) return null;
  const bytes = new Uint8Array(await r.arrayBuffer());
  if (!bytes.length || bytes.length > MAX_FOTO) return null;
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  await P.guardarFotoMenu({ clave: id, foto: btoa(bin) });
  fotoMandada = id;
  return id;
}

async function mandar() {
  temporizador = null;
  const P = D();
  if (!P || !quien) return;
  const L = await import('../logica/widgets.js');
  const listas = {};
  // (una pieza de otro día, de una app que se quedó abierta desde ayer, ya no vale)
  const hoy = fechaMadrid();
  for (const [k, x] of Object.entries(piezas)) { try { listas[k] = x?.e == null || x.f !== hoy ? null : CONVERTIR[k]?.(L, x.e, piezas) ?? null; } catch { listas[k] = null; } }
  if (listas.menu?.plato && typeof P.guardarFotoMenu === 'function') {
    const foto = await fotoDelPlato(P, listas.menu, piezas.menu?.e).catch(() => null);
    if (foto) listas.menu = { ...listas.menu, foto };
  }
  const datos = L.datosWidgets(listas, { fecha: fechaMadrid() });
  const json = JSON.stringify(W() ? datos : L.soloAndroid(datos));
  // (el instante no cuenta para saber si ha cambiado algo)
  const sinHora = json.replace(/"t":"[^"]*",/, '');
  if (sinHora === ultimoJson) return;
  ultimoJson = sinHora;
  Promise.resolve(P.guardar({ json })).catch(() => { ultimoJson = null; });
}

// ¿De quién son los datos? Al cambiar de cuenta, las piezas de antes no valen
// (las piezas que llegan antes de saber de quién son se guardan; si luego resulta ser otra cuenta, se tiran. El coach que
// pasa al modo atleta sigue siendo él: lo suyo de coach y lo de su ficha van juntos)
export function widgetsDe(uid) {
  if (!guarda()) return;
  if (quien && uid !== quien) { piezas = {}; ultimoJson = null; }
  quien = uid || null;
  if (D() && quien && !temporizador) temporizador = setTimeout(mandar, 1500);
}

export function ponerPieza(nombre, valor) {
  if (!guarda()) return;
  const x = { e: valor ?? null, f: fechaMadrid() };
  if (JSON.stringify(piezas[nombre] ?? null) === JSON.stringify(x)) return;
  piezas = { ...piezas, [nombre]: x };
  if (D() && quien && !temporizador) temporizador = setTimeout(mandar, 1500);
}

export function olvidarWidgets() {
  piezas = {}; quien = null; ultimoJson = null; conQue = null; fotoMandada = null;
  if (temporizador) { clearTimeout(temporizador); temporizador = null; }
  Promise.resolve(D()?.borrar?.()).catch(() => {});
  // (mejoras nativas) y lo suyo del buscador del iPhone (ui/app-extra.js): al cerrar sesión, nada de nadie (1.0.10: también
  // los mensajes del buscador y las sugerencias de «Compartir», que borra FbeApp.borrarIndice)
  import('./app-extra.js').then((m) => m.borrarBuscador()).catch(() => {});
  import('./compartir-sugerencias.js').then((m) => m.olvidarSugerencias()).catch(() => {});
  // (nativas) y lo que enseñaba la cámara de la pantalla bloqueada
  if (pluginNativo('FbeApp')?.camaraContexto) import('./tecnica/camara-nativa.js').then((m) => m.ponerContextoCamara(null)).catch(() => {});
}

// Lo marcado en los widgets: [{ tipo, id, hecho, fecha, t }] (y la cola queda vacía)
export async function marcasDeWidgets() {
  const P = D();
  if (!P?.recoger) return [];
  const r = await Promise.resolve(P.recoger()).catch(() => null);
  return Array.isArray(r?.marcas) ? r.marcas : [];
}

// Apunta lo marcado en los widgets como si se hubiera tocado dentro (suplementos, protocolos y comidas del menú) y pide
// a las pantallas que se pongan al día. Solo con conexión: sin ella, la cola se queda en el llavero para la próxima vez.
let aplicando = null;
// (mejoras nativas) «Hecho» o «Me lo he comido» en un aviso con la app abierta (datos/avisos-app.js): otra vez, con lo de
// la última vez
let conQue = null;
export const aplicarMarcasOtraVez = () => conQue && aplicarMarcas(conQue);
export function aplicarMarcas({ api, backend }) {
  conQue = { api, backend };
  if (aplicando) return aplicando;
  aplicando = (async () => {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return 0;
    const marcas = await marcasDeWidgets();
    if (!marcas.length) return 0;
    return apuntarMarcas(marcas, { api, backend });
  })().finally(() => { aplicando = null; });
  return aplicando;
}

// (Android, 17/12/2026) «Hecho» (suplementos y protocolos de su hora) y «Me lo he comido» (la comida de su hora) en un aviso
// de Android (nativa/android/.../FbeAvisosService.kt): el botón abre la app y aquí se apunta, con lo mismo que usa el
// iPhone (logica/avisos-botones.js) y lo que han dejado las pantallas para los widgets. Espera a que la pantalla haya dejado
// lo suyo (la app puede estar arrancando). true si apuntó algo; false si no sabe qué marcar (y lo marca uno en la pantalla).
export async function marcarDesdeAviso({ tipo, titulo = '', llegada = Date.now(), espera = 10000 } = {}) {
  const nombres = tipo === 'nutricion' ? ['menu'] : tipo === 'protocolos' ? ['p'] : ['s'];
  const hasta = Date.now() + espera;
  const hay = () => conQue && nombres.some((k) => piezas[k]?.f === fechaMadrid() && piezas[k]?.e != null);
  while (!hay() && Date.now() < hasta) await new Promise((r) => setTimeout(r, 300));
  if (!hay()) return false;
  const L = await import('../logica/widgets.js');
  const { marcasDeAviso } = await import('../logica/avisos-botones.js');
  const hoy = fechaMadrid();
  const listas = {};
  for (const k of nombres) { try { listas[k] = CONVERTIR[k](L, piezas[k].e, piezas); } catch { listas[k] = null; } }
  const marcas = marcasDeAviso({ tipo, titulo, llegada, datos: L.datosWidgets(listas, { fecha: hoy }), hoy });
  if (!marcas.length) return false;
  return (await apuntarMarcas(marcas.map((m) => ({ ...m, hecho: true, fecha: hoy })), conQue)) > 0;
}

// Lo marcado (en los widgets del iPhone o en el aviso de Android), apuntado como si se hubiera tocado dentro
async function apuntarMarcas(marcas, { api, backend }) {
  const { ordenesDeMarcas } = await import('../logica/widgets.js');
  let n = 0;
  // (IA del iPhone, 13/12/2026) el peso dicho a Siri (logica/siri.js)
  const pesos = marcas.some((m) => m?.tipo === 'peso') ? (await import('../logica/siri.js')).pesosDeMarcas(marcas, fechaMadrid()) : [];
  if (pesos.length) {
    try {
      const yo = await api.miAtleta();
      if (yo?.id) for (const p of pesos) { await api.guardarPeso(yo.id, p.fecha, p.kg); n++; }
    } catch { /* (si no se puede, no frena lo demás) */ }
  }
  for (const o of ordenesDeMarcas(marcas, fechaMadrid())) {
    try {
      if (o.tipo === 'suplemento') await api.tomarSuplemento(o.id, o.fecha, o.hecho);
      else if (o.tipo === 'protocolo') await (await import('../datos/api-protocolos.js')).marcarProtocolo(backend, o.id, o.hecho, o.fecha);
      else if (o.tipo === 'comida') await api.cambiarMenu({ id: o.id }, { hecho: o.hecho });
      // (App Store, 15/12/2026) el repaso desde el aviso: «Lo sabía» sube el apunte de caja; «No lo sabía», vuelve a mañana
      else if (o.tipo === 'repaso') {
        const yo = await api.miAtleta();
        if (yo?.id) (await import('./apuntes.js')).guardarVisto(yo.id, o.id, o.fecha, o.hecho, api, o.hecho ? 'bien' : 'otra');
      }
      n++;
    } catch { /* (una que no se pueda apuntar no frena las demás) */ }
  }
  if (n) {
    try { window.dispatchEvent(new Event('fbe-escritura')); window.dispatchEvent(new CustomEvent('fbe-recargar', { detail: { esperas: [] } })); window.dispatchEvent(new Event('fbe-cambio')); } catch { /* */ }
  }
  return n;
}

// ---------------------------------------------------------------- el descanso en vivo
// fin e inicio en milisegundos; serie («Serie 3 de 4»), ejercicio y ahora («80 kg × 6»), si se saben
const limpio = (t) => (t ? String(t).replace(/\s+/g, ' ').trim().slice(0, 60) : undefined);
export function descansoVivo({ fin, inicio = Date.now(), serie = null, ejercicio = null, ahora = null } = {}) {
  const P = V();
  if (!P?.descansoEmpezar || !(Number(fin) > Date.now())) return;
  const s = sesionDe();
  if (s) { enVivo = true; ultimaSesion = ''; }
  const e = { fin: Number(fin), inicio: Number(inicio), serie: limpio(serie), ejercicio: limpio(ejercicio), ahora: limpio(ahora), sesion: limpio(s?.nombre), hechas: s?.hechas, total: s?.total };
  // (18/12/2026) y la serie que viene (su marca, el descanso de detrás y el RPE pautado) con las de después: con el móvil
  // bloqueado la app duerme, y así la tarjeta enseña sola sus botones al acabar el descanso (logica/plan-bloqueo.js)
  const sig = siguienteBloqueo(s, { serie, ejercicio });
  if (sig) {
    Object.assign(e, sig);
    const pasos = pasosBloqueo(s.plan, s.unidad);
    if (pasos.length) e.pasos = pasos;
    if (Number(s.desde) > 0) e.desde = Number(s.desde);
    // (19/12/2026, Pelayo: «en el descanso no ve el peso y las repeticiones» y «no le deja pasar al siguiente») y, para el
    // Apple Watch, el plan desde la serie que viene: enseña sus kilos y repeticiones en el descanso y, al acabar, la pone sola
    // con su «Hecha», aunque la app se duerma con el móvil bloqueado
    if (Array.isArray(s.plan) && s.plan.length) { e.plan = s.plan.slice(0, 30); e.unidad = s.unidad === 'lb' ? 'lb' : 'kg'; }
  }
  Promise.resolve(P.descansoEmpezar(e)).catch(() => {});
}
// Al acabar el descanso: con una sesión a medias, sigue en vivo la sesión (entre descanso y descanso); si no, fuera
export function descansoFuera() {
  ultimaSesion = '';
  if (sesionDe() && ponerSesionViva()) return;
  enVivo = false;
  Promise.resolve(V()?.descansoTerminar?.()).catch(() => {});
}

// ---------------------------------------------------------------- quién escribe, en los avisos
// (mejoras nativas) El nombre y la foto del coach, para que sus mensajes lleguen con su foto (nativa/ios/App/FBEAvisos).
// foto: la de la base (data:image/…;base64,…), pequeña
export function guardarRemitente({ nombre = null, foto = null } = {}) {
  const P = V();
  if (!P?.guardarRemitente) return;
  const m = /^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(String(foto || ''));
  const base64 = m && m[2].length < 250000 ? m[2] : undefined;
  Promise.resolve(P.guardarRemitente({ nombre: nombre ? String(nombre).slice(0, 40) : undefined, foto: base64 })).catch(() => {});
}

// (1.0.10, F4) Las fotos de los atletas del coach (las pequeñas de la base), para que sus mensajes le lleguen con su foto.
// Una vez al día en este móvil (o si cambia quién es); las de quien ya no está se borran. Sin el método (1.0.9 o antes), nada.
const CLAVE_FOTOS_AVISOS = 'fbe-fotos-avisos';
export async function guardarFotosAtletas(atletas = [], { uid = '', ahora = Date.now() } = {}) {
  const P = V();
  if (!P?.guardarFotosAtletas) return false;
  try {
    const h = JSON.parse(localStorage.getItem(CLAVE_FOTOS_AVISOS) || 'null');
    if (h && h.uid === uid && ahora - h.t < 20 * 3600 * 1000) return false;
  } catch { /* */ }
  const fotos = [];
  for (const a of atletas) {
    const m = /^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(String(a?.foto || ''));
    if (a?.id && m && m[2].length < 53000) fotos.push({ id: String(a.id), foto: m[2] });
  }
  try {
    await P.guardarFotosAtletas({ fotos });
    try { localStorage.setItem(CLAVE_FOTOS_AVISOS, JSON.stringify({ uid, t: ahora })); } catch { /* */ }
    return true;
  } catch { return false; }
}

// ---------------------------------------------------------------- la sesión entera en vivo
// (mejoras nativas, 11/12/2026) Desde la primera serie hasta terminar, la sesión sigue en la pantalla bloqueada y en la
// isla dinámica: su nombre, el reloj de la sesión, lo que toca y las series hechas; en los descansos, la cuenta atrás de
// siempre. Sale de «Sesión en curso» (ui/en-curso.js, lo que guarda la sesión al pintarse); al terminarla (se borra), se
// quita. Nada de salud: lo mismo que la píldora.
let atletaSesion = null, oyendoSesion = false, enVivo = false, ultimaSesion = '', leerEnCursoF = null, sesionEntreno = null;
// (16/12/2026) La sesión empezada con «Empezar» y aún sin series (Sesion.jsx): va también al reloj y a la pantalla
// bloqueada, para apuntar la primera serie desde la muñeca sin tocar antes el móvil. Solo en memoria; se olvida con la
// primera serie (la toma «Sesión en curso»), al terminarla o a las 2 horas sin ninguna. inicio: cuándo se empezó (el reloj
// de la sesión cuenta desde ahí también después de la primera serie)
export const ESPERA_EMPEZADA = 2 * 3600 * 1000;
let empezada = null, inicioEmpezada = null, tEmpezada = null;
function empezadaVigente(enc) {
  if (!empezada) return null;
  if (empezada.atletaId !== atletaSesion || Date.now() - empezada.desde > ESPERA_EMPEZADA || (enc && enc.id === empezada.id)) { empezada = null; return null; }
  return empezada;
}
export function sesionEmpezada(atletaId, x, sesionId = null) {
  if (!atletaId) return;
  if (!x) {
    // (al terminarla: fuera, si es esa)
    if (empezada && (!sesionId || empezada.id === sesionId)) { empezada = null; ponerSesionViva(); }
    if (sesionId && inicioEmpezada?.id === sesionId) inicioEmpezada = null;
    return;
  }
  if (typeof x.id !== 'string' || !x.id || typeof x.nombre !== 'string') return;
  atletaSesion = atletaId;
  if (inicioEmpezada?.id !== x.id) inicioEmpezada = { id: x.id, t: Date.now() };
  empezada = { ...x, hechas: 0, atletaId, desde: inicioEmpezada.t };
  clearTimeout(tEmpezada);
  tEmpezada = setTimeout(() => ponerSesionViva(), ESPERA_EMPEZADA + 1000);
  if (!leerEnCursoF) { seguirSesion(atletaId).catch(() => {}); return; }
  ponerSesionViva();
}
const sesionDe = () => {
  const enc = atletaSesion && leerEnCursoF ? leerEnCursoF(atletaSesion) : null;
  const emp = empezadaVigente(enc);
  if (enc) return inicioEmpezada?.id === enc.id && inicioEmpezada.t < (Number(enc.desde) || Infinity) ? { ...enc, desde: inicioEmpezada.t } : enc;
  return emp;
};
export async function seguirSesion(atletaId) {
  if (!V()?.sesionVivo || !atletaId) return;
  atletaSesion = atletaId;
  if (!leerEnCursoF) { const m = await import('./en-curso.js'); leerEnCursoF = m.leerEnCurso; if (!oyendoSesion) { oyendoSesion = true; window.addEventListener(m.EVENTO_EN_CURSO, () => ponerSesionViva()); } }
  ponerSesionViva();
}
// La pone (o la pone al día); true si la sesión sigue en vivo
function ponerSesionViva() {
  const P = V();
  if (!P?.sesionVivo || !atletaSesion) return false;
  const x = sesionDe();
  // (nativas) lo que toca, para la cámara de la pantalla bloqueada («Grabar la serie»)
  if (pluginNativo('FbeApp')?.camaraContexto) import('./tecnica/camara-nativa.js').then((m) => m.ponerContextoCamara(x ? { ejercicio: x.ejercicio, serie: x.serieTxt, marca: x.marca, ejercicioId: x.ejId, sesionEjercicioId: x.seId } : null)).catch(() => {});
  if (!x) {
    if (enVivo) { enVivo = false; ultimaSesion = ''; Promise.resolve(P.descansoTerminar?.()).catch(() => {}); }
    return false;
  }
  // (con el descanso corriendo, lo pinta él: descansoVivo)
  const d = x.descanso;
  if (d && Number(d.fin) > Date.now() && !Number.isFinite(d.pausa)) return true;
  const e = { sesion: limpio(x.nombre), desde: Number(x.desde) > 0 ? Number(x.desde) : undefined, ejercicio: limpio(x.ejercicio), siguiente: limpio(x.siguiente), hechas: x.hechas, total: x.total };
  // (tanda de diciembre) «Hecha» en la pantalla bloqueada, la isla y el reloj: la serie (su marca), lo propuesto y el descanso
  if (typeof x.marca === 'string' && x.marca && Number.isInteger(x.reps)) {
    Object.assign(e, { marca: x.marca.slice(0, 80), reps: x.reps, descanso: Math.max(0, Math.min(900, Math.round(Number(x.descansoSig) || 0))), unidad: x.unidad === 'lb' ? 'lb' : 'kg', paso: Number(x.paso) || 2.5 });
    if (Number.isFinite(x.kg)) e.kg = x.kg;
    // (nativas 4 y 5) para el Apple Watch: el tempo (lo marca en la muñeca) y las series que vienen (sigue sin el iPhone)
    if (typeof x.tempo === 'string' && x.tempo) e.tempo = x.tempo.slice(0, 12);
    // (16/12/2026) y con qué RPE empieza la corona: el reloj lo pregunta tras «Hecha» (desde el 23/12, en todas las series)
    if (Number.isFinite(x.rpe) && x.rpe >= 6 && x.rpe <= 10) e.rpe = x.rpe;
    // (18/12/2026) y el de la pantalla bloqueada, siempre (con o sin pautado)
    if (Number.isFinite(x.rpeBloqueo) && x.rpeBloqueo >= 6 && x.rpeBloqueo <= 10) e.rpeBloqueo = x.rpeBloqueo;
    if (Array.isArray(x.plan) && x.plan.length) e.plan = x.plan.slice(0, 30);
    // (18/12/2026) y, para la pantalla bloqueada, las series que vienen con lo que enseña la tarjeta: tras marcar una ahí,
    // el descanso ya lleva la siguiente (logica/plan-bloqueo.js)
    const pasos = pasosBloqueo(x.plan, e.unidad);
    if (pasos.length) e.pasos = pasos;
  }
  const k = JSON.stringify(e);
  if (k === ultimaSesion) return true;
  // (nativas 3) al empezar la sesión, con «Tus sesiones en los anillos» y sin reloj, el entreno en el propio iPhone (iOS 26)
  if (!enVivo && x.id && x.id !== sesionEntreno) { sesionEntreno = x.id; Promise.resolve(pluginNativo('FbeSalud')?.entrenoEmpezar?.({ nombre: limpio(x.nombre) || '' })).catch(() => {}); }
  ultimaSesion = k; enVivo = true;
  Promise.resolve(P.sesionVivo(e)).catch(() => { ultimaSesion = ''; });
  return true;
}

// (tanda de diciembre) Las series marcadas «Hecha» fuera de la app (y se olvidan allí): [{ marca, t, kg?, reps? }]
export async function tomarHechas() {
  const P = V();
  if (!P?.seriesHechas) return [];
  try { const r = await P.seriesHechas(); return Array.isArray(r?.lista) ? r.lista.filter((h) => h && typeof h.marca === 'string') : []; } catch { return []; }
}

// Lo que se toca en la pantalla bloqueada llega como evento de la ventana («fbe-descanso», detail: { accion, fin })
let oyendo = false;
export function oirDescanso() {
  const P = V();
  if (oyendo || !P?.addListener) return;
  oyendo = true;
  Promise.resolve(P.addListener('descanso', (d) => {
    try { window.dispatchEvent(new CustomEvent('fbe-descanso', { detail: d || {} })); } catch { /* */ }
  })).catch(() => { oyendo = false; });
}

// ---------------------------------------------------------------- tocar un widget
// Los widgets abren la app con fbeequipo://<sitio> (el plugin App avisa con appUrlOpen, también si la app estaba cerrada):
// cada sitio, a su pantalla
// (fbeequipo://empezar: «Empieza mi sesión» de Siri y Atajos; #empezar lleva a Hoy y abre la sesión que toca, ui/atleta/AtletaApp.jsx)
// (13/12/2026) cada widget, a su sitio exacto y no solo a la app: «Hoy» (y la sesión en vivo) abre la sesión de hoy (#sesion: si
// ya hay una abierta, se queda en ella; ui/atleta/AtletaApp.jsx); «Cómo llegas» y «Lo de hoy» bajan en Hoy hasta su tarjeta
// (ANCLAS: la tarjeta lleva data-widget, un atributo, para no repartir sus estilos entre dos trozos)
// (13/12/2026, remate de widgets) cada casilla de «Lo de hoy» abre su tarjeta (suplementos o protocolos); «Menú de hoy»,
// la comida que toca en Comidas (fbeequipo://ir/comidas/cena); «Por revisar», la bandeja con su filtro
// (fbeequipo://ir/revisar/sesiones: lo recoge CoachApp)
const SITIOS = { sesion: '#sesion', empezar: '#empezar', travesia: '#travesia', equipo: '#equipo', hoy: '#hoy', llegas: '#hoy', suplementos: '#hoy', protocolos: '#hoy', semana: '#semana', comidas: '#comidas', revisar: '#revisar', atletas: '#radar' };
const ANCLAS = { llegas: 'llegas', hoy: 'lodehoy', suplementos: 'suplementos', protocolos: 'protocolos' };
export function anclaDeEnlace(url) {
  const u = String(url || '').trim();
  const toma = /^fbeequipo:\/\/ir\/comidas\/([a-z_]{1,20})$/i.exec(u);
  if (toma) return `toma-${toma[1].toLowerCase()}`;
  const m = /^fbeequipo:\/\/([a-z]+)\/?$/i.exec(u);
  return m ? ANCLAS[m[1].toLowerCase()] || null : null;
}
// Baja hasta la tarjeta en cuanto está pintada (la app puede estar arrancando): hasta 5 s; y otra vez un momento después,
// por si Hoy recupera la altura en la que se dejó
function irAAncla(a) { irASelector(`[data-widget~="${a}"]`); }
// (13/12/2026) lo mismo con cualquier selector (los avisos: la comida de ahora, la fila de tus hábitos)
export function irASelector(sel) {
  let n = 0;
  const ver = () => {
    let el = null;
    try { el = typeof document !== 'undefined' && document.querySelector(sel); } catch { return; }
    if (!el) { if (++n < 34) setTimeout(ver, 150); return; }
    const quieto = (() => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return true; } })();
    const bajar = (suave) => { try { el.scrollIntoView({ block: 'center', behavior: suave && !quieto ? 'smooth' : 'auto' }); } catch { /* */ } };
    bajar(true);
    setTimeout(() => { if (el.isConnected) bajar(false); }, 450);
  };
  ver();
}
// (mejoras nativas, 11/12/2026) también fbeequipo://ir/<pantalla> (el buscador del iPhone, Spotlight) y los enlaces de la
// web que abren la app (https://atletas.fuerzabasadaenevidencia.com/…#pantalla, enlaces universales)
const RUTA_SEGURA = /^#[a-z]+(?:\/[a-z0-9_-]{1,60}|\/[0-9a-f-]{36})?$/;
// (App Store, 15/12/2026) y las de «Aprende» (una guía, una ficha o una palabra: logica/aprende-ruta.js), que llevan dos
// tramos y, en una palabra, mayúsculas o letras con tilde
const deAprende = (h) => { let x = h; try { x = decodeURIComponent(h); } catch { /* tal cual */ } const ap = rutaAprende(x); return ap ? rutaDe(ap.tipo, ap.valor, ap.seccion) : null; };
export function pantallaDeEnlace(url) {
  const u = String(url || '').trim();
  const ir = /^fbeequipo:\/\/ir\/([a-z0-9_/%.-]{1,160})$/i.exec(u);
  if (ir) { const ap = deAprende(`#${ir[1]}`); if (ap) return ap; let d = ir[1]; try { d = decodeURIComponent(d); } catch { return null; } const h = `#${d.toLowerCase()}`; return RUTA_SEGURA.test(h) ? h : null; }
  const web = /^https:\/\/atletas\.fuerzabasadaenevidencia\.com(\/[^#?]*)?(?:\?[^#]*)?(#.*)?$/i.exec(u);
  if (web) return web[2] && deAprende(web[2]) ? deAprende(web[2]) : web[2] && RUTA_SEGURA.test(web[2]) ? web[2] : '#hoy';
  const m = /^fbeequipo:\/\/([a-z]+)(?:\/([0-9a-f-]{36}))?\/?$/i.exec(u);
  if (!m) return null;
  const sitio = m[1].toLowerCase();
  if (sitio === 'mensajes') return m[2] ? `#mensajes/${m[2].toLowerCase()}` : '#mensajes';
  return SITIOS[sitio] || null;
}
let oyendoEnlaces = false;
export function oirEnlaces() {
  const A = pluginNativo('App');
  if (oyendoEnlaces || !A?.addListener) return;
  oyendoEnlaces = true;
  Promise.resolve(A.addListener('appUrlOpen', (d) => {
    // (IA del iPhone, tercera tanda) Siri: «pregunta a FBE Equipo» (buscar?q=…) y «¿qué ceno hoy?» (que-ceno)
    if (/^fbeequipo:\/\/ir\/buscar(\?|\/?$)/i.test(String(d?.url || ''))) {
      import('./buscar-pedido.js').then((b) => { const q = b.preguntaDeEnlace(d.url); if (q != null) b.pedirBusquedaApp(q); }).catch(() => {});
      return;
    }
    // (21/12/2026) un ejercicio, desde el buscador del iPhone o Siri: «Buscar en la app» con su ficha abierta
    const ej = /^fbeequipo:\/\/ir\/ejercicio\/([a-z0-9-]{2,60})\/?$/i.exec(String(d?.url || ''));
    if (ej) { import('./buscar-pedido.js').then((b) => b.pedirBusquedaApp(`ejercicio:${ej[1].toLowerCase()}`)).catch(() => {}); return; }
    // (1.0.10, F14) un mensaje desde el buscador del iPhone: a su conversación y a ese mensaje (FbeAppPlugin.enlaceDeBusqueda)
    const msj = /^fbeequipo:\/\/ir\/mensaje\/(?:([0-9a-f-]{36})\/)?([0-9a-f-]{36})\/?$/i.exec(String(d?.url || ''));
    if (msj) {
      import('./recordar-chat.js').then((r) => r.irAlMensaje(msj[1] ? `#mensajes/${msj[1].toLowerCase()}` : '#mensajes', msj[2].toLowerCase())).catch(() => {});
      return;
    }
    // (1.0.10, F13) «Nota de voz a mi coach»: al chat, ya grabando
    if (/^fbeequipo:\/\/ir\/grabar\/?$/i.test(String(d?.url || ''))) {
      globalThis.__fbeGrabarAlAbrir = Date.now();
      if (location.hash.startsWith('#mensajes')) { globalThis.__fbeGrabarAlAbrir = 0; try { window.dispatchEvent(new Event('fbe-grabar-voz')); } catch { /* */ } } else location.hash = '#mensajes';
      return;
    }
    // (tanda de diciembre) el acceso rápido «Apuntar mi peso»: a Hoy, con su campo abierto (como el atajo de la barra)
    if (/^fbeequipo:\/\/ir\/peso\/?$/i.test(String(d?.url || ''))) {
      if (location.hash !== '#hoy') location.hash = '#hoy';
      import('./atleta/barra-gestos.jsx').then((m) => m.tocarEnHoy('peso', {})).catch(() => {});
      return;
    }
    if (/^fbeequipo:\/\/ir\/que-ceno\/?$/i.test(String(d?.url || ''))) {
      Promise.all([import('./que-ceno-pedido.js'), import('./app-extra.js')]).then(([q, x]) => q.pedirQueCeno({ enComidas: x.recetasEn() === 'comidas' })).catch(() => {});
      return;
    }
    const h = pantallaDeEnlace(d?.url);
    // (IA del iPhone, 13/12/2026) una receta del buscador del iPhone: a Recetas, con ella buscada
    const receta = h && /^#recetas\/([a-z0-9-]{1,60})$/.exec(h);
    // (segunda tanda, 14/12/2026) también de la inteligencia visual y de Siri; quien lleva la nutrición tiene el recetario dentro
    // de Comidas (app-extra.js, recetasEn): ahí, en su vista «Recetario»
    if (receta) {
      // (la vista de Comidas se guarda como lo hace usePreferencia, en JSON; importar preferencias.js aquí lo sacaría del arranque)
      Promise.all([import('./busqueda-pedida.js'), import('./app-extra.js')]).then(([b, x]) => {
        b.pedirBusqueda('recetas', receta[1].replace(/-/g, ' '));
        if (x.recetasEn() === 'comidas') { try { localStorage.setItem('fbe-comidas-vista', '"equipo"'); } catch { /* */ } location.hash = '#comidas'; } else location.hash = '#recetas';
      }).catch(() => {});
      return;
    }
    // (13/12/2026) #sesion se pone siempre (aunque ya se esté en ella, para abrir la de hoy) y la app la deja luego en #hoy
    if (h && (h !== location.hash || h === '#sesion')) location.hash = h;
    const a = anclaDeEnlace(d?.url);
    if (a) irAAncla(a);
  })).catch(() => { oyendoEnlaces = false; });
}
