import { useEffect, useState } from 'preact/hooks';
import { useApp, useCarga, Hoja, Cargando, Icono } from './comunes.jsx';
import { SubirArchivo } from './archivos-perezoso.jsx';
import { queToca } from '../logica/plan.js';

// «Compartir → FBE Equipo» un vídeo desde la galería (v0.48, Android con la app instalada). El service worker lo deja
// en una caché aparte del móvil y abre la app con ?compartido=1; aquí se coge, se elige el ejercicio y se envía como
// vídeo de técnica con el recorte y la subida de siempre (por trozos, y guardado en el móvil si no hay cobertura).
// En iPhone una app web no puede recibir lo que se comparte; la app de iPhone sí, desde la 1.0.4 (extensión FBECompartir:
// lo guarda en el iPhone y, al abrir o volver a la app, mirarNativos lo trae aquí y sigue el mismo camino).
import { LIMITE_ARCHIVO_MB } from '../datos/api.js';
import { pluginNativo } from './nativo.js';
import { PDF_MAX_MB } from '../logica/chat.js';
const CACHE = 'fbe-compartido';
// Como en sw.js: una dirección que no existe (nadie puede pedirla) y solo MP4, MOV o WebM de hasta LIMITE_ARCHIVO_MB
export const CLAVE_COMPARTIDO = 'https://fbe-compartido.invalid/video';
const TIPOS_VIDEO = ['video/mp4', 'video/quicktime', 'video/webm'];
export const pideCompartido = () => typeof location !== 'undefined' && new URLSearchParams(location.search).get('compartido') != null;
// Quita de la dirección lo que solo servía para abrir la app (?compartido, ?accion), sin tocar lo demás (?demo)
export function limpiarDireccion(claves = ['compartido', 'accion']) {
  try {
    const u = new URL(location.href);
    let cambia = false;
    for (const k of claves) if (u.searchParams.has(k)) { u.searchParams.delete(k); cambia = true; }
    if (cambia) history.replaceState(null, '', `${u.pathname}${u.search}${u.hash}`);
  } catch { /* */ }
}
// Lo coge una vez: en cuanto se lee, se borra del móvil (si no se envía, hay que volver a compartirlo)
// v0.56: todo lo compartido (fotos, vídeos y PDF, hasta 10), con los mismos tipos y tamaños que el service worker
const TIPOS_FOTO = ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'];
const CLAVE_LISTA = 'https://fbe-compartido.invalid/lista';
const claveArchivo = (i) => `https://fbe-compartido.invalid/archivo/${i}`;
export const valeCompartido = (tipo, bytes) => {
  const t = String(tipo || '').toLowerCase();
  if (!(bytes > 0)) return false;
  if (t === 'application/pdf') return bytes <= PDF_MAX_MB * 1024 * 1024;
  return (TIPOS_VIDEO.includes(t) || TIPOS_FOTO.includes(t)) && bytes <= LIMITE_ARCHIVO_MB * 1024 * 1024;
};
async function aArchivo(r, nombreDefecto) {
  const tipo = String(r.headers.get('content-type') || '').toLowerCase();
  const blob = await r.blob();
  if (!valeCompartido(tipo, blob.size)) return null;
  let nombre = nombreDefecto;
  try { nombre = decodeURIComponent(r.headers.get('x-nombre') || nombre).slice(0, 120); } catch { /* */ }
  return new File([blob], nombre, { type: tipo });
}
// (1.0.4) La app de iPhone con la extensión de compartir (FbeApp.compartidosHay)
export const conCompartirNativo = () => !!pluginNativo('FbeApp')?.compartidosHay;
const tomarNativos = () => (conCompartirNativo() ? import('./compartido-nativo.js').then((m) => m.tomarNativos(valeCompartido)).catch(() => []) : Promise.resolve([]));
// Al abrir la app y cada vez que se vuelve a ella: si la extensión ha dejado algo, alHaber() (que lo lee con leerCompartidos)
export function mirarNativos(alHaber) {
  const P = pluginNativo('FbeApp');
  if (!P?.compartidosHay || typeof document === 'undefined') return undefined;
  let ocupado = false;
  const mirar = async () => {
    if (ocupado || document.visibilityState === 'hidden') return;
    ocupado = true;
    try { if (((await P.compartidosHay())?.n || 0) > 0) await alHaber(); } catch { /* */ } finally { ocupado = false; }
  };
  mirar();
  const alVolver = () => { if (document.visibilityState === 'visible') mirar(); };
  document.addEventListener('visibilitychange', alVolver);
  return () => document.removeEventListener('visibilitychange', alVolver);
}
// (153, app de iPhone) un enlace o un texto compartido desde otra app: espera aquí y se deja escrito en el chat
let textoFuera = '';
export const hayTextoFuera = () => !!textoFuera;
// (1.0.10, F15) la conversación elegida en la fila de arriba de «Compartir» del iPhone (null: ninguna)
let paraFuera = null;
export async function leerCompartidos() {
  const nativos = await tomarNativos();
  const cache = typeof caches === 'undefined' ? [] : await leerCache();
  if (nativos.textos?.length) textoFuera = nativos.textos.join('\n').slice(0, 4000);
  paraFuera = nativos.para || null;
  return [...nativos, ...cache].slice(0, 10);
}
async function leerCache() {
  try {
    const c = await caches.open(CACHE);
    const out = [];
    const lista = await c.match(CLAVE_LISTA);
    if (lista) {
      const n = Math.min(10, Number((await lista.json())?.n) || 0);
      for (let i = 0; i < n; i++) { const r = await c.match(claveArchivo(i)); if (r) { const f = await aArchivo(r, 'archivo'); if (f) out.push(f); } }
    } else {
      // (lo que compartió la v0.48: un vídeo)
      const r = await c.match(CLAVE_COMPARTIDO);
      if (r) { const f = await aArchivo(r, 'video.mp4'); if (f && TIPOS_VIDEO.includes(f.type)) out.push(f); }
    }
    await borrarCompartido();
    return out;
  } catch { return []; }
}
export async function leerCompartido() {
  const fs = await leerCompartidos();
  return fs.length === 1 && TIPOS_VIDEO.includes(fs[0].type) ? fs[0] : null;
}
export async function borrarCompartido() {
  try { if (typeof caches !== 'undefined') { const c = await caches.open(CACHE); for (const k of await c.keys()) await c.delete(k); } } catch { /* */ }
  // (1.0.4) y lo que esperaba en el iPhone (pasa a la carpeta de la app, que se vacía sola a la semana)
  try { if (conCompartirNativo()) await pluginNativo('FbeApp').compartidosTomar(); } catch { /* */ }
}
// Para el chat: lo compartido espera aquí (en memoria) a que se abra la conversación elegida, que lo pone en su bandeja de
// adjuntos (sin enviarlo: se envía como cualquier foto, vídeo o PDF)
let paraChat = null;
export function dejarParaChat(atletaId, archivos) {
  paraChat = { atletaId, archivos, texto: textoFuera };
  textoFuera = '';
  try { window.dispatchEvent(new CustomEvent('fbe-compartidos', { detail: { atletaId } })); } catch { /* */ }
}
// (con conTexto, { archivos, texto }: el enlace o el texto compartido, para dejarlo escrito)
export function tomarParaChat(atletaId, { conTexto = false } = {}) {
  if (!paraChat || paraChat.atletaId !== atletaId) return null;
  const x = paraChat;
  paraChat = null;
  return conTexto ? { archivos: x.archivos, texto: x.texto || '' } : x.archivos;
}
const resumen = (fs) => {
  const n = fs.length;
  const fotos = fs.filter((f) => /^image\//.test(f.type)).length, videos = fs.filter((f) => /^video\//.test(f.type)).length, pdf = n - fotos - videos;
  return [fotos && `${fotos} ${fotos === 1 ? 'foto' : 'fotos'}`, videos && `${videos} ${videos === 1 ? 'vídeo' : 'vídeos'}`, pdf && `${pdf} PDF`, textoFuera && 'un texto'].filter(Boolean).join(', ');
};

// Coach: lo que ha compartido, a la conversación que elija (se abre con ello en sus adjuntos)
// (1.0.10, F18) cargarListas y HojaLista: las listas de difusión del coach y su hoja para escribir (los pone CoachApp: son
// del coach y el atleta no los descarga)
export function RecibirCompartidoCoach({ alAbrirChat, cargarListas = null, HojaLista = null }) {
  const { api, aviso } = useApp();
  const [archivos, setArchivos] = useState(null);
  const atletas = useCarga(() => (archivos ? api.atletas() : Promise.resolve([])), [!!archivos]);
  // (1.0.10, F18) sus listas de difusión: con un solo archivo (o solo un texto), también a una lista
  const listas = useCarga(() => (archivos && cargarListas ? Promise.resolve(cargarListas()).catch(() => []) : Promise.resolve([])), [!!archivos]);
  const [difusion, setDifusion] = useState(null);
  useEffect(() => {
    const recibir = (ok) => leerCompartidos().then((fs) => { if (fs.length || textoFuera) setArchivos(fs); else if (ok) aviso('No ha llegado nada que se pueda enviar: fotos, vídeos o PDF', 'error'); });
    // (1.0.4) en la app de iPhone, lo compartido desde Fotos: al abrir y al volver a la app
    if (!pideCompartido()) return mirarNativos(() => recibir(true));
    const ok = new URLSearchParams(location.search).get('compartido') === '1';
    limpiarDireccion(['compartido', 'accion']);
    recibir(ok);
  }, []);
  // (FBE Esencial: quien va por su cuenta no tiene chat: lo que le mandaras no lo vería)
  const lista = (atletas.datos || []).filter((a) => a.estado !== 'baja' && a.modalidad !== 'por_su_cuenta').sort((a, b) => a.nombre.localeCompare(b.nombre));
  const elegir = (a) => { dejarParaChat(a.id, archivos); setArchivos(null); alAbrirChat(a.id); };
  // (1.0.10, F15) compartido tocando a un atleta en la fila de arriba de «Compartir»: directo a su chat, sin elegir
  useEffect(() => {
    if (!archivos || !paraFuera || paraFuera === 'coach' || !atletas.datos) return;
    const a = lista.find((x) => x.id === paraFuera);
    paraFuera = null;
    if (a) elegir(a);
  }, [archivos, atletas.datos]);
  if (!archivos) return null;
  const aLista = !!HojaLista && archivos.length <= 1 && (listas.datos || []).length > 0;
  if (difusion) {
    const A = [...(atletas.datos || [])].sort((a, b) => (a.estado === 'baja') - (b.estado === 'baja') || a.nombre.localeCompare(b.nombre));
    return <HojaLista lista={difusion} atletas={A} inicial={{ archivo: archivos[0] || null, texto: textoFuera }} alCerrar={() => setDifusion(null)} alEnviado={() => { textoFuera = ''; setDifusion(null); setArchivos(null); }} />;
  }
  return (
    <Hoja titulo="Enviar a…" alCerrar={() => setArchivos(null)} medio>
      <p class="peq secundario"><Icono n="clip" /> {resumen(archivos)}. Elige la conversación: se abre con ello listo para enviar (puedes añadir un pie).</p>
      <p class="nota-coach"><Icono n="alerta" /><span>Te llega desde otra app: comprueba que es tuyo (y lo que se ve) antes de enviarlo. No sale nada hasta que lo envíes tú.</span></p>
      {atletas.cargando && !atletas.datos ? <Cargando texto="Cargando tus atletas" /> : (
        <ul class="lista hoja-acciones">
          {lista.map((a) => <li key={a.id}><button type="button" class="accion-fila" onClick={() => elegir(a)}><span class="ico"><Icono n="mensaje" /></span><span class="pila-xs"><strong>{a.nombre}</strong></span><Icono n="derecha" class="cola" /></button></li>)}
        </ul>
      )}
      {aLista && (
        <>
          <h3 class="sub-seccion">A una lista de difusión</h3>
          <ul class="lista hoja-acciones">
            {listas.datos.map((l) => <li key={l.id}><button type="button" class="accion-fila" onClick={() => setDifusion(l)}><span class="ico"><Icono n="equipo" /></span><span class="pila-xs"><strong>{l.nombre}</strong><span class="peq secundario">Le llega a cada uno en su chat</span></span><Icono n="derecha" class="cola" /></button></li>)}
          </ul>
        </>
      )}
    </Hoja>
  );
}

// Atleta: lo que ha compartido, para enviarlo a su coach como vídeo de un ejercicio
export function RecibirCompartido({ programa }) {
  const { api, atleta, aviso, propio } = useApp();
  const [archivo, setArchivo] = useState(null);
  const [mirado, setMirado] = useState(false);
  const [ejercicio, setEjercicio] = useState('');
  const [enviando, setEnviando] = useState(false);
  useEffect(() => {
    const recibir = async (ok) => {
      if (propio || atleta.estado === 'baja') { await borrarCompartido(); if (ok) aviso(atleta.estado === 'baja' ? 'Tu cuenta está de baja: no se puede enviar el vídeo' : 'En el modo atleta no se envían vídeos'); return; }
      // (FBE Esencial) quien va por su cuenta no envía vídeos ni tiene chat con su coach
      if (atleta.modalidad === 'por_su_cuenta') { await borrarCompartido(); if (ok) aviso('En FBE Esencial no se envían vídeos ni archivos'); return; }
      // (v0.56) un vídeo solo: elegir si va como vídeo de técnica o por el chat; lo demás (fotos, PDF, varios), al chat
      const fs = await leerCompartidos();
      setMirado(true);
      // (1.0.10, F15) compartido tocando a tu coach en la fila de arriba de «Compartir»: al chat, sin preguntar
      const alCoach = paraFuera === 'coach';
      paraFuera = null;
      if (fs.length === 1 && TIPOS_VIDEO.includes(fs[0].type) && !textoFuera && !alCoach) setArchivo(fs[0]);
      else if (fs.length || textoFuera) { dejarParaChat(atleta.id, fs); irAlChat(); }
      else if (ok) aviso('No ha llegado nada que se pueda enviar: fotos, vídeos o PDF', 'error');
    };
    // (1.0.4) en la app de iPhone, lo compartido desde Fotos: al abrir y al volver a la app
    if (!pideCompartido()) return mirarNativos(() => recibir(true));
    const ok = new URLSearchParams(location.search).get('compartido') === '1';
    limpiarDireccion(['compartido']);
    recibir(ok);
  }, []);
  const irAlChat = () => { try { if (location.hash !== '#mensajes') location.hash = '#mensajes'; else window.dispatchEvent(new HashChangeEvent('hashchange')); } catch { /* */ } };
  const opciones = useEjerciciosParaVideo(programa, !!archivo);
  if (!archivo || !mirado) return null;
  const cerrar = () => { setArchivo(null); borrarCompartido(); };
  const elegido = (opciones.datos || []).find((e) => e.id === ejercicio);
  if (enviando && elegido) {
    return <SubirArchivo atletaId={atleta.id} ejercicioId={elegido.id} titulo={`Vídeo: ${elegido.nombre}`} inicial={archivo}
      alSubir={() => { setEnviando(false); cerrar(); }} alGuardarEnMovil={() => { setEnviando(false); cerrar(); }} alCancelar={() => setEnviando(false)} />;
  }
  return (
    <Hoja titulo="Enviar el vídeo a tu coach" alCerrar={cerrar}>
      <div class="pila">
        <p class="nota-coach"><Icono n="alerta" /><span>Este vídeo te llega desde otra app: comprueba que es tuyo antes de enviarlo.</span></p>
        <p class="peq secundario"><Icono n="video" /> {archivo.name || 'Vídeo'}, {(archivo.size / 1048576).toLocaleString('es-ES', { maximumFractionDigits: 1 })} MB. Antes de enviarlo podrás recortarlo para quedarte solo con la serie.</p>
        <ElegirEjercicio id="compartido-ej" opciones={opciones} valor={ejercicio} alCambiar={setEjercicio} />
        <button class="btn btn-primario btn-grande" disabled={!elegido} onClick={() => setEnviando(true)}><Icono n="enviar" /> Seguir</button>
        <button class="btn" onClick={() => { const f = archivo; setArchivo(null); dejarParaChat(atleta.id, [f]); irAlChat(); }}><Icono n="mensaje" /> Enviarlo por el chat</button>
        <button class="btn" onClick={cerrar}>Descartarlo</button>
      </div>
    </Hoja>
  );
}

// Los ejercicios para un vídeo: los de la próxima sesión primero; si no, toda la biblioteca (también para los vídeos de la
// pantalla bloqueada, atleta/VideosBloqueada.jsx)
export function useEjerciciosParaVideo(programa, activo) {
  const { api, atleta } = useApp();
  return useCarga(async () => {
    if (!activo) return [];
    const p = programa?.datos;
    const sesiones = p?.actual ? p.sesiones[p.actual.id] || [] : [];
    const sig = p?.actual ? queToca(sesiones, p.actual).siguiente : null;
    const det = sig ? await api.sesion(sig.id, atleta.id).catch(() => null) : null;
    const semana = (det?.ejercicios || []).map((e) => e.ejercicio);
    const todos = await api.biblioteca().catch(() => []);
    const vistos = new Set(semana.map((e) => e.id));
    return [...semana.map((e) => ({ ...e, deHoy: true })), ...todos.filter((e) => e.activo !== false && !vistos.has(e.id))];
  }, [!!activo]);
}
export function ElegirEjercicio({ id, opciones, valor, alCambiar }) {
  if (opciones.cargando && !opciones.datos) return <Cargando texto="Cargando tus ejercicios" />;
  const deHoy = (opciones.datos || []).filter((e) => e.deHoy), resto = (opciones.datos || []).filter((e) => !e.deHoy);
  return (
    <div class="campo"><label for={id}>¿De qué ejercicio es?</label>
      <select id={id} class="selector" value={valor} onChange={(e) => alCambiar(e.currentTarget.value)}>
        <option value="">Elige el ejercicio</option>
        {deHoy.length > 0 && <optgroup label="De tu próxima sesión">{deHoy.map((e) => <option key={e.id} value={e.id}>{e.nombre}</option>)}</optgroup>}
        <optgroup label={deHoy.length ? 'Otros' : 'Ejercicios'}>{resto.map((e) => <option key={e.id} value={e.id}>{e.nombre}</option>)}</optgroup>
      </select></div>
  );
}
