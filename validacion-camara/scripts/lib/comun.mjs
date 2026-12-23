// Rutas y utilidades comunes del banco de pruebas. Todo lo que pesa (vídeos, cachés, resultados) va en «local/», que no
// se sube a Git; lo que sí se guarda en el repositorio son los scripts, las fuentes y las anotaciones hechas a mano.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const aqui = dirname(fileURLToPath(import.meta.url));
export const BANCO = join(aqui, '../..');                 // validacion-camara/
export const RAIZ = join(BANCO, '..');                    // el repositorio
export const LOCAL = join(BANCO, 'local');
export const ORIGINALES = join(LOCAL, 'originales');
export const VIDEOS = join(LOCAL, 'videos');
export const CACHE = join(LOCAL, 'cache');
export const ANOTACIONES = join(BANCO, 'anotaciones');
// --base=<revisión de Git> (p. ej. --base=HEAD): prueba la lógica de la app de ESA revisión en vez de la del directorio de
// trabajo, y deja los resultados aparte (local/resultados/base-<revisión>). Sirve para comparar el antes y el después de un
// cambio con los mismos vídeos. Se saca una copia de web/src de esa revisión en local/tmp (no toca el directorio de trabajo).
export const BASE = process.argv.find((a) => a.startsWith('--base='))?.slice(7) || null;
function logicaDe(rev) {
  const sha = execFileSync('git', ['-C', RAIZ, 'rev-parse', '--short', rev], { encoding: 'utf8' }).trim();
  const dir = join(LOCAL, 'tmp', `base-${sha}`);
  if (!existsSync(join(dir, 'web/src/logica'))) {
    mkdirSync(dir, { recursive: true });
    const tar = execFileSync('git', ['-C', RAIZ, 'archive', sha, 'web/src'], { maxBuffer: 1 << 28 });
    execFileSync('tar', ['-x', '-C', dir], { input: tar });
  }
  return join(dir, 'web/src/logica');
}
export const LOGICA = BASE ? logicaDe(BASE) : join(RAIZ, 'web/src/logica');
export const RESULTADOS = BASE ? join(LOCAL, 'resultados', `base-${BASE.replace(/[^\w.-]+/g, '_')}`) : join(LOCAL, 'resultados');

export const leerJson = (f, defecto = null) => (existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : defecto);
export function escribirJson(f, x) { mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, JSON.stringify(x, null, 1) + '\n'); }
export const asegurar = (d) => { mkdirSync(d, { recursive: true }); return d; };

export const esNum = (x) => typeof x === 'number' && Number.isFinite(x);
export const r2 = (x) => (esNum(x) ? Math.round(x * 100) / 100 : null);
export const r3 = (x) => (esNum(x) ? Math.round(x * 1000) / 1000 : null);
export const media = (xs) => { const v = xs.filter(esNum); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
export const mediana = (xs) => { const v = xs.filter(esNum).sort((a, b) => a - b); return v.length ? (v.length % 2 ? v[(v.length - 1) / 2] : (v[v.length / 2 - 1] + v[v.length / 2]) / 2) : null; };
export const pct = (a, b) => (b ? Math.round((a / b) * 1000) / 10 : null);

// El manifiesto: la lista de vídeos preparados (local/manifiesto.json lo escribe preparar.mjs)
export const RUTA_MANIFIESTO = join(LOCAL, 'manifiesto.json');
export function leerManifiesto({ filtro = null } = {}) {
  const m = leerJson(RUTA_MANIFIESTO);
  if (!m) throw new Error('Falta local/manifiesto.json: ejecuta antes «node validacion-camara/scripts/preparar.mjs».');
  const re = filtro ? new RegExp(filtro) : null;
  return m.videos.filter((v) => !re || re.test(v.id));
}

// Dónde se guardan los puntos del cuerpo de cada vídeo (los escribe pose.mjs)
export const rutaPose = (id, modo = 'vivo') => join(CACHE, 'pose', `${id}.${modo}.json`);
export function leerPose(id, modo = 'vivo') { return leerJson(rutaPose(id, modo)); }

// Los argumentos «--clave=valor» y «--bandera»
export function argumentos(argv = process.argv.slice(2)) {
  const o = { _: [] };
  for (const a of argv) { const m = /^--([^=]+)(?:=(.*))?$/.exec(a); if (m) o[m[1]] = m[2] ?? true; else o._.push(a); }
  return o;
}

// CSV sencillo (con comillas cuando hace falta)
export function aCsv(filas, columnas) {
  const c = (x) => { if (x == null) return ''; const s = typeof x === 'object' ? JSON.stringify(x) : String(x); return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  return [columnas.join(','), ...filas.map((f) => columnas.map((k) => c(f[k])).join(','))].join('\n') + '\n';
}
export function leerCsv(texto) {
  const filas = []; let campo = '', fila = [], dentro = false;
  const t = texto.replace(/^\uFEFF/, '');
  for (let i = 0; i < t.length; i++) {
    const ch = t[i];
    if (dentro) { if (ch === '"') { if (t[i + 1] === '"') { campo += '"'; i++; } else dentro = false; } else campo += ch; }
    else if (ch === '"') dentro = true;
    else if (ch === ',') { fila.push(campo); campo = ''; }
    else if (ch === '\n') { fila.push(campo); filas.push(fila); fila = []; campo = ''; }
    else if (ch !== '\r') campo += ch;
  }
  if (campo !== '' || fila.length) { fila.push(campo); filas.push(fila); }
  return filas;
}
