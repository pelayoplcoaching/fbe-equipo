// (tanda del fin de semana, 18/12/2026, punto 8) Lo de la capa de datos que solo usa el coach va aparte (datos/api-coach.js) y
// se carga al primer uso: la lista de api.js y los métodos del archivo coinciden, ninguna pantalla que ve un atleta los usa,
// el atleta no los descarga al abrir (están fuera de api.js) y, en la demo, el coach los usa igual que antes (también los
// recuerdos de un minuto, que siguen siendo los de crearApi).
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
process.on('unhandledRejection', (e) => { console.error('ERROR:', e?.stack || e); process.exit(1); });

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const base = join(raiz, 'web/src');
const { crearApi, METODOS_COACH } = await import('../web/src/datos/api.js');
const { metodosCoach } = await import('../web/src/datos/api-coach.js');

console.log('La lista y el archivo');
const vacio = new Proxy({}, { get: () => () => {} });
const metodos = metodosCoach(vacio);
check(METODOS_COACH.length >= 100 && new Set(METODOS_COACH).size === METODOS_COACH.length, `${METODOS_COACH.length} métodos del coach, sin repetir`);
check(METODOS_COACH.every((n) => typeof metodos[n] === 'function') && Object.keys(metodos).every((n) => METODOS_COACH.includes(n)), 'los de la lista son los del archivo (ni falta ni sobra ninguno)');
const apiSrc = readFileSync(join(base, 'datos/api.js'), 'utf8');
check(METODOS_COACH.every((n) => !new RegExp(`^    (async )?${n}\\(`, 'm').test(apiSrc)), 'y ya no están en api.js (el atleta no los descarga al abrir)');
check(/import\('\.\/api-coach\.js'\)/.test(apiSrc) && /coachCargado = null; throw e;/.test(apiSrc), 'api.js los pide al primer uso (y si no se puede, lo vuelve a intentar la próxima vez)');

console.log('Solo los usa el coach');
// lo que alcanza CoachApp.jsx y no alcanza la app sin pasar por él (como scripts/opciones-build.mjs, trozosSoloCoach)
const archivos = [];
const andar = (d) => { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) andar(p); else if (/\.(jsx?|mjs)$/.test(f)) archivos.push(p); } };
andar(base);
const texto = new Map(archivos.map((f) => [f, readFileSync(f, 'utf8')]));
const resolver = (desde, esp) => {
  if (!esp.startsWith('.')) return null;
  const r = resolve(dirname(desde), esp);
  for (const c of [r, `${r}.js`, `${r}.jsx`]) if (existsSync(c) && statSync(c).isFile()) return c;
  return null;
};
const imp = new Map([...texto].map(([f, t]) => [f, new Set([...t.matchAll(/(?:import|export)\s[^'"]*?from\s*['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]\s*\)/g)].map((m) => resolver(f, m[1] || m[2])).filter(Boolean))]));
const alcance = (desde, saltar) => { const v = new Set(); const c = [desde]; while (c.length) { const x = c.pop(); if (!x || v.has(x) || saltar.has(x)) continue; v.add(x); for (const y of imp.get(x) || []) c.push(y); } return v; };
const deAtleta = alcance(join(base, 'main.jsx'), new Set([join(base, 'ui/coach/CoachApp.jsx'), join(base, 'datos/api-coach.js')]));
const usados = METODOS_COACH.filter((n) => [...deAtleta].some((f) => !/datos\/api(-coach)?\.js$/.test(f) && new RegExp(`\\b${n}\\b`).test(texto.get(f))));
check(usados.length === 0, `ninguna pantalla que ve un atleta los usa${usados.length ? ` (sí: ${usados.join(', ')}; si es a propósito, devuélvelos a api.js)` : ''}`);
const opciones = readFileSync(join(raiz, 'scripts/opciones-build.mjs'), 'utf8');
check(/entryPoint\?\.endsWith\('web\/src\/datos\/api-coach\.js'\)/.test(opciones), 'y su trozo va con lo del coach (el móvil de un atleta no lo guarda)');

console.log('En la demo, como antes');
const { crearBackendMemoria } = await import('../web/src/datos/backend-memoria.js');
const { semillaDemo } = await import('../web/src/datos/semilla-demo.js');
const b = crearBackendMemoria({ semilla: () => semillaDemo(), persistir: false });
const api = crearApi(b);
check(METODOS_COACH.every((n) => typeof api[n] === 'function'), 'cada uno sigue en el api con su nombre');
await b.auth.entrar('pelayo@fbe.demo', 'demo');
const listas = await api.listasDifusion();
check(Array.isArray(listas), `el coach lee sus listas de difusión (${listas.length})`);
const ana = (await api.atletas()).find((a) => /Ana/.test(a.nombre));
const panel = await api.panelAtletas();
check(panel && typeof panel === 'object', 'y el panel de sus atletas');
const busca = await api.buscarMensajes('a');
check(Array.isArray(busca), `busca en los mensajes (${busca.length})`);
// los recuerdos de un minuto (mensajesMemo y compañía) siguen siendo los de crearApi: lo que guarda el coach (en
// api-coach.js) se ve al leerlo otra vez (en api.js), aunque se haya leído justo antes
const antes = await api.mensajesCoach();
const frase = `Récord en {ejercicio}: prueba del punto 8 (${antes.length})`;
await api.guardarMensajeCoach('record', frase);
const despues = await api.mensajesCoach();
check(despues.some((m) => m.momento === 'record' && m.texto === frase), 'lo que guarda el coach se ve al leerlo justo después (el recuerdo de un minuto se olvida al guardar, como antes)');
check(await api.guardarMensajeCoach('no-existe', 'x').then(() => false, (e) => /Momento no válido/.test(e.message)), 'y sus errores, los de siempre');
if (ana) check(!!(await api.ficha(ana.id))?.atleta, 'lo de todos (la ficha) sigue en api.js');

console.log(`\n${ok} correctas, ${fallos} fallidas`);
if (fallos) process.exit(1);
