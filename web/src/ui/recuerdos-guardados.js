// (rendimiento, 18/12/2026) Lo recordado (useCarga con «recuerdo», en comunes.jsx), también al volver a abrir la app el
// mismo día. El móvil cierra la app por detrás cuando lleva un rato sin usarse (Android enseguida; el iPhone, a veces) y al
// volver a abrirla se había perdido todo lo recordado: Hoy salía con siluetas y se cargaba entero otra vez (unas 45
// consultas, en 4 tandas una detrás de otra). Ahora, solo en la app del atleta (nunca lo que ve el coach de sus atletas, ni
// el coach en «modo atleta»), lo recordado se guarda también en el móvil, en la misma base que la copia de tu semana
// (datos/copia.js: por cuenta, y se borra entera al cerrar la sesión). Al abrir, se enseña al momento y se pone al día por
// detrás, igual que al volver a una pantalla. Solo vale lo del mismo día y de la misma versión de la app: lo de ayer, o lo
// guardado por una versión anterior (con otra forma), no se enseña y se carga como siempre. Al escribir algo desde aquí se
// olvida todo, como en la memoria, y se guarda ya (para que, si el móvil cierra la app justo después, no salga lo de antes).
import { hoyISO } from '../logica/fechas.js';

export const MAX_GUARDADOS = 60;
export const CLAVE_GUARDADOS = 'recuerdos';
export const ESPERA_GUARDAR_MS = 2500;

// Lo guardado que vale al abrir: misma versión de la app y del día de hoy. reg: { v, e: [[clave, día, datos]] }
export function recuerdosQueValen(reg, { version, dia }) {
  if (!reg || typeof reg !== 'object' || !version || reg.v !== version || !Array.isArray(reg.e)) return [];
  return reg.e.filter((x) => Array.isArray(x) && x.length === 3 && typeof x[0] === 'string' && x[0] && x[1] === dia && x[2] != null);
}

// Lo que se guarda: de lo recordado (un Map, de lo más viejo a lo último usado), lo marcado para guardar, como mucho `max`
// (lo último usado)
export function recuerdosAGuardar(mapa, guardables, diaDe, max = MAX_GUARDADOS) {
  const out = [];
  for (const [k, v] of mapa) if (v != null && guardables.has(k) && diaDe.has(k)) out.push([k, diaDe.get(k), v]);
  return out.slice(-max);
}

// mapa: el de lo recordado (comunes.jsx). almacen: { leer(uid, clave), guardar(uid, clave, datos) } (datos/copia.js; en las
// pruebas, uno en memoria)
export function crearGuardado({ mapa, almacen, hoy = hoyISO, clonar = globalThis.structuredClone, esperar = (f) => setTimeout(f, ESPERA_GUARDAR_MS), cancelar = (t) => clearTimeout(t) } = {}) {
  let version = '';
  let permitido = false;
  let activo = null;            // el uid de la cuenta mientras se guarda (la app del atleta)
  const guardables = new Set(); // lo recordado con el guardado activo (o traído al abrir)
  const diaDe = new Map();      // clave → el día en que se cargó
  let sucio = false;
  let t = null;
  let cola = Promise.resolve();
  const alm = () => (typeof almacen === 'function' ? almacen() : almacen);

  const guardarYa = () => {
    if (t != null) { cancelar(t); t = null; }
    if (!activo || !sucio || !permitido) return cola;
    sucio = false;
    const uid = activo;
    const reg = { v: version, e: recuerdosAGuardar(mapa, guardables, diaDe) };
    cola = cola.then(async () => {
      const a = alm();
      if (!a) return false;
      let ok = await a.guardar(uid, CLAVE_GUARDADOS, reg).catch(() => false);
      // (algo que no se puede guardar tal cual, como una función: se guarda lo demás y eso ya no se intenta)
      if (!ok && typeof clonar === 'function' && reg.e.length) {
        const e = reg.e.filter(([k, , v]) => { try { clonar(v); return true; } catch { guardables.delete(k); return false; } });
        if (e.length < reg.e.length) ok = await a.guardar(uid, CLAVE_GUARDADOS, { ...reg, e }).catch(() => false);
      }
      return ok;
    });
    return cola;
  };
  const programar = () => {
    sucio = true;
    if (t != null || !activo) return;
    t = esperar(() => {
      t = null;
      const w = typeof window !== 'undefined' ? window : null;
      if (w?.requestIdleCallback) w.requestIdleCallback(() => { guardarYa(); }, { timeout: 3000 });
      else guardarYa();
    });
  };
  if (typeof document !== 'undefined' && typeof window !== 'undefined') {
    // (al irse de la app es cuando el móvil puede cerrarla: lo pendiente, ya)
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') guardarYa(); });
    window.addEventListener('pagehide', () => { guardarYa(); });
  }

  return {
    configurar({ version: v = '', permitido: p = true } = {}) { version = String(v || ''); permitido = !!p && !!version; },
    // Al abrir la app, antes de pintar: lo que vale, a la memoria (sin pisar lo que ya haya). marca(): cuenta de escrituras
    // (si se escribe algo mientras se lee, lo leído ya no vale). Devuelve cuántas entradas se han traído
    async precargar(uid, { marca = () => 0 } = {}) {
      if (!uid || !permitido) return 0;
      const a = alm();
      if (!a) return 0;
      const antes = marca();
      let x = null;
      try { x = await a.leer(uid, CLAVE_GUARDADOS); } catch { x = null; }
      const lista = recuerdosQueValen(x?.datos, { version, dia: hoy() });
      if (!lista.length || marca() !== antes) return 0;
      let n = 0;
      for (const [k, dia, v] of lista) {
        if (mapa.has(k)) continue;
        mapa.set(k, v);
        guardables.add(k);
        diaDe.set(k, dia);
        n++;
      }
      return n;
    },
    // Mientras está la app del atleta. Devuelve cómo dejarlo (lo pendiente se guarda antes)
    activar(uid) {
      if (!uid || !permitido) return () => {};
      activo = uid;
      if (guardables.size) programar();
      return () => { if (activo === uid) { guardarYa(); activo = null; } };
    },
    // Tras recordar algo (comunes.jsx)
    recordado(clave) {
      if (!activo || !permitido) return;
      guardables.add(clave);
      diaDe.set(clave, hoy());
      programar();
    },
    // Tras olvidarlo todo (una escritura desde aquí, salir de la cuenta)
    olvidado() {
      const habia = guardables.size > 0;
      guardables.clear();
      diaDe.clear();
      if (!activo || !permitido || !habia) return;
      sucio = true;
      guardarYa();
    },
    guardarYa,
    // (para las pruebas)
    estado: () => ({ activo, permitido, version, guardables: [...guardables], sucio }),
  };
}
