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
import { pluginNativo } from './nativo.js';
import { fechaMadrid } from '../logica/fechas.js';

const W = () => pluginNativo('FbeWidgets');
export const hayWidgets = () => !!W();

let piezas = {};
let rol = 'atleta';
let quien = null;
let temporizador = null;
let ultimoJson = null;

// Cada pieza, de lo que deja su pantalla a lo que enseña su widget
const CONVERTIR = {
  hoy: (L, e) => L.piezaHoy(e), semana: (L, e) => L.piezaSemana(e), s: (L, e) => L.piezaSuplementos(e), p: (L, e) => L.piezaProtocolos(e),
  menu: (L, e) => L.piezaMenu(e), llegas: (L, e) => L.piezaLlegas(e), revisar: (L, e) => L.piezaRevisar(e?.bandeja, e?.semanal), escribir: (L, e) => L.piezaEscribir(e),
};

async function mandar() {
  temporizador = null;
  const P = W();
  if (!P || !quien) return;
  const L = await import('../logica/widgets.js');
  const listas = {};
  for (const [k, e] of Object.entries(piezas)) { try { listas[k] = e == null ? null : CONVERTIR[k]?.(L, e) ?? null; } catch { listas[k] = null; } }
  const json = JSON.stringify(L.datosWidgets(listas, { rol, fecha: fechaMadrid() }));
  // (el instante no cuenta para saber si ha cambiado algo)
  const sinHora = json.replace(/"t":"[^"]*",/, '');
  if (sinHora === ultimoJson) return;
  ultimoJson = sinHora;
  Promise.resolve(P.guardar({ json })).catch(() => { ultimoJson = null; });
}

// ¿De quién son los datos? Al cambiar de cuenta (o de coach a atleta), las piezas de antes no valen
// (las piezas que llegan antes de saber de quién son se guardan; si luego resulta ser otra cuenta, se tiran)
export function widgetsDe(uid, nuevoRol = 'atleta') {
  if (!W()) return;
  const r = nuevoRol === 'coach' ? 'coach' : 'atleta';
  if ((quien && uid !== quien) || (quien && r !== rol)) { piezas = {}; ultimoJson = null; }
  quien = uid || null;
  rol = r;
  if (quien && !temporizador) temporizador = setTimeout(mandar, 1500);
}

export function ponerPieza(nombre, valor) {
  if (!W()) return;
  const antes = JSON.stringify(piezas[nombre] ?? null);
  if (antes === JSON.stringify(valor ?? null)) return;
  piezas = { ...piezas, [nombre]: valor ?? null };
  if (quien && !temporizador) temporizador = setTimeout(mandar, 1500);
}

export function olvidarWidgets() {
  piezas = {}; quien = null; ultimoJson = null;
  if (temporizador) { clearTimeout(temporizador); temporizador = null; }
  Promise.resolve(W()?.borrar?.()).catch(() => {});
}

// Lo marcado en los widgets: [{ tipo, id, hecho, fecha, t }] (y la cola queda vacía)
export async function marcasDeWidgets() {
  const P = W();
  if (!P?.recoger) return [];
  const r = await Promise.resolve(P.recoger()).catch(() => null);
  return Array.isArray(r?.marcas) ? r.marcas : [];
}

// Apunta lo marcado en los widgets como si se hubiera tocado dentro (suplementos, protocolos y comidas del menú) y pide
// a las pantallas que se pongan al día. Solo con conexión: sin ella, la cola se queda en el llavero para la próxima vez.
let aplicando = null;
export function aplicarMarcas({ api, backend }) {
  if (aplicando) return aplicando;
  aplicando = (async () => {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return 0;
    const marcas = await marcasDeWidgets();
    if (!marcas.length) return 0;
    const { ordenesDeMarcas } = await import('../logica/widgets.js');
    let n = 0;
    for (const o of ordenesDeMarcas(marcas, fechaMadrid())) {
      try {
        if (o.tipo === 'suplemento') await api.tomarSuplemento(o.id, o.fecha, o.hecho);
        else if (o.tipo === 'protocolo') await (await import('../datos/api-protocolos.js')).marcarProtocolo(backend, o.id, o.hecho, o.fecha);
        else if (o.tipo === 'comida') await api.cambiarMenu({ id: o.id }, { hecho: o.hecho });
        n++;
      } catch { /* (una que no se pueda apuntar no frena las demás) */ }
    }
    if (n) {
      try { window.dispatchEvent(new Event('fbe-escritura')); window.dispatchEvent(new CustomEvent('fbe-recargar', { detail: { esperas: [] } })); window.dispatchEvent(new Event('fbe-cambio')); } catch { /* */ }
    }
    return n;
  })().finally(() => { aplicando = null; });
  return aplicando;
}

// ---------------------------------------------------------------- el descanso en vivo
// fin e inicio en milisegundos; serie («Serie 3 de 4»), ejercicio y ahora («80 kg × 6»), si se saben
export function descansoVivo({ fin, inicio = Date.now(), serie = null, ejercicio = null, ahora = null } = {}) {
  const P = W();
  if (!P?.descansoEmpezar || !(Number(fin) > Date.now())) return;
  const limpio = (t) => (t ? String(t).replace(/\s+/g, ' ').trim().slice(0, 60) : undefined);
  Promise.resolve(P.descansoEmpezar({ fin: Number(fin), inicio: Number(inicio), serie: limpio(serie), ejercicio: limpio(ejercicio), ahora: limpio(ahora) })).catch(() => {});
}
export function descansoFuera() {
  Promise.resolve(W()?.descansoTerminar?.()).catch(() => {});
}

// Lo que se toca en la pantalla bloqueada llega como evento de la ventana («fbe-descanso», detail: { accion, fin })
let oyendo = false;
export function oirDescanso() {
  const P = W();
  if (oyendo || !P?.addListener) return;
  oyendo = true;
  Promise.resolve(P.addListener('descanso', (d) => {
    try { window.dispatchEvent(new CustomEvent('fbe-descanso', { detail: d || {} })); } catch { /* */ }
  })).catch(() => { oyendo = false; });
}

// ---------------------------------------------------------------- tocar un widget
// Los widgets abren la app con fbeequipo://<sitio> (el plugin App avisa con appUrlOpen, también si la app estaba cerrada):
// cada sitio, a su pantalla
const SITIOS = { sesion: '#hoy', hoy: '#hoy', llegas: '#hoy', semana: '#semana', comidas: '#comidas', revisar: '#revisar', atletas: '#radar' };
export function pantallaDeEnlace(url) {
  const m = /^fbeequipo:\/\/([a-z]+)(?:\/([0-9a-f-]{36}))?\/?$/i.exec(String(url || '').trim());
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
    const h = pantallaDeEnlace(d?.url);
    if (h && h !== location.hash) location.hash = h;
  })).catch(() => { oyendoEnlaces = false; });
}
