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
export async function indexarBuscador(datos, ahora = Date.now()) {
  const P = pluginNativo('FbeApp');
  if (!P) return 0;
  const items = itemsBuscador(datos);
  const firma = `${new Date(ahora).toISOString().slice(0, 10)}|${items.map((i) => i.id).join(',')}`;
  if (leer(K_INDICE) === firma) return 0;
  try { const r = await P.indexar({ items }); poner(K_INDICE, firma); return r?.indexados || items.length; } catch { return 0; }
}
export async function borrarBuscador() {
  quitar(K_INDICE);
  try { await pluginNativo('FbeApp')?.borrarIndice(); } catch { /* */ }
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
  remitenteDe = id;
  const [foto, nombre] = await Promise.all([api.fotoCoach?.().catch(() => null), api.nombreCoach?.().catch(() => null)]);
  (await import('./widgets-app.js')).guardarRemitente({ foto, nombre });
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
