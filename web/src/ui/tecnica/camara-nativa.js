import { pluginNativo } from '../nativo.js';

// (Nativas, 14/12/2026: 1 y 2) La cámara del propio iPhone, en la app (nativa/ios/App/App/Camara.swift):
//   - la cámara lenta de verdad (hasta 240 fps; la web en el iPhone se queda en 30 o 60);
//   - los vídeos grabados con el iPhone bloqueado (el control «Grabar la serie»), que esperan en la app;
//   - lo que toca en la sesión, para que la cámara bloqueada lo enseñe y lo guarde con cada vídeo.
// Un vídeo de la cámara nativa lleva su ruta en el iPhone (rutaNativa): se recorta allí sin volver a comprimir (la web
// recorta reproduciendo a 30 fps y perdería la cámara lenta) y se sube sin pasar a trozos (subir-fondo.js).
const P = () => pluginNativo('FbeApp');
export const hayCamaraNativa = () => !!P()?.camaraGrabar;
export const esNativo = (f) => !!f?.rutaNativa;

let capacidad = null;
// { fps, bloqueada } o null (fuera de la app o en una versión de la app sin la cámara nativa)
export async function capacidadNativa() {
  if (!hayCamaraNativa()) return null;
  if (capacidad) return capacidad;
  try { const c = await P().camaraCapacidad(); capacidad = c && Number(c.fps) > 0 ? { fps: Number(c.fps), bloqueada: !!c.bloqueada } : null; } catch { capacidad = null; }
  return capacidad;
}

// (belleza, 14/12/2026) La dirección para enseñar el vídeo del iPhone en la web sin copiarlo (su primer fotograma, en la hoja)
export const urlNativa = (ruta) => { try { return globalThis.Capacitor?.convertFileSrc?.(ruta) || null; } catch { return null; } };

// El vídeo del iPhone como archivo de la web (para verlo, recortarlo y enviarlo como siempre), con su ruta
export async function archivoNativo(ruta, nombre = null) {
  const u = globalThis.Capacitor?.convertFileSrc?.(ruta);
  if (!u) return null;
  const r = await fetch(u);
  if (!r.ok) return null;
  const b = await r.blob();
  const ext = /\.mp4$/i.test(ruta) ? 'mp4' : 'mov';
  const f = new File([b], nombre || `grabacion-${Date.now()}.${ext}`, { type: ext === 'mp4' ? 'video/mp4' : 'video/quicktime' });
  try { Object.defineProperty(f, 'rutaNativa', { value: ruta }); } catch { return f; }
  return f;
}

// { archivo, fps, segundos } o null (cancelado)
export async function grabarNativo({ fps = 240, cuenta = 0, parar = 0, trasera = true, titulo = null } = {}) {
  const r = await P().camaraGrabar({ fps, cuenta, parar, trasera, titulo: titulo ? String(titulo).slice(0, 60) : undefined });
  if (!r || r.cancelado || !r.ruta) return null;
  const archivo = await archivoNativo(r.ruta);
  return archivo ? { archivo, fps: Number(r.fps) || null, segundos: Number(r.segundos) || null } : null;
}

// Recorta en el iPhone, con los mismos fotogramas: el archivo nuevo (con su ruta) o null
export async function recortarNativo(archivo, inicio, fin) {
  if (!esNativo(archivo) || !P()?.camaraRecortar) return null;
  const r = await P().camaraRecortar({ ruta: archivo.rutaNativa, inicio, fin });
  return r?.ruta ? archivoNativo(r.ruta, archivo.name) : null;
}

// Los vídeos de la pantalla bloqueada que esperan (lo más antiguo primero)
export async function videosBloqueada() {
  if (!P()?.camaraBloqueada) return [];
  try { const r = await P().camaraBloqueada(); return Array.isArray(r?.lista) ? r.lista.filter((v) => v && typeof v.ruta === 'string') : []; } catch { return []; }
}
export async function borrarBloqueada(ruta) {
  try { await P()?.camaraBorrar?.({ ruta }); } catch { /* */ }
}

// Lo que toca en la sesión (o null para quitarlo), para la cámara de la pantalla bloqueada. Solo cuando cambia.
let ultimoContexto = '';
export function ponerContextoCamara(c) {
  if (!P()?.camaraContexto) return;
  const d = c && c.ejercicio ? {
    ejercicio: String(c.ejercicio).slice(0, 80), serie: c.serie ? String(c.serie).slice(0, 40) : undefined, marca: c.marca ? String(c.marca).slice(0, 80) : undefined,
    ejercicioId: c.ejercicioId ? String(c.ejercicioId) : undefined, sesionEjercicioId: c.sesionEjercicioId ? String(c.sesionEjercicioId) : undefined,
  } : {};
  const k = JSON.stringify(d);
  if (k === ultimoContexto) return;
  ultimoContexto = k;
  Promise.resolve(P().camaraContexto(d)).catch(() => { ultimoContexto = ''; });
}
