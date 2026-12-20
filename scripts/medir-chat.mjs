// (v0.355) Fluidez del chat largo, para medir antes y después de un cambio: un chat de la demo con N mensajes, iPhone 13
// simulado y el procesador CPU veces más lento. Dice los ms por tecla, al abrir, al enviar y al desplazar.
// Uso (con dist/ compilada): node scripts/medir-chat.mjs [carpeta=.] [cpu=6] [puerto=4271] [n=650]
// Con PERFIL=teclas,desplazar,enviar,abrir, las funciones que más tardan; con TRAZA=..., lo que hace el navegador (estilo,
// colocar, pintar); con INVAL=1 (o 2, con detalle), qué obliga a recalcular el estilo. CHROME=<ruta> para usar otro Chrome.
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const app = (await import('node:path')).resolve(process.argv[2] || '.');
const CPU = Number(process.argv[3] || 6);
const PUERTO = Number(process.argv[4] || 4271);
const N = Number(process.argv[5] || 650);
const { chromium, devices } = createRequire(`${app}/package.json`)('playwright');
const { servir } = await import(`${app}/test/servidor.mjs`);
const srv = await servir(`${app}/dist`, PUERTO);
const nav = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const ctx = await nav.newContext({ ...devices['iPhone 13'], locale: 'es-ES', timezoneId: 'Europe/Madrid', serviceWorkers: 'block' });
await ctx.addInitScript(() => { try { localStorage.setItem('fbe-escena-200', '1'); localStorage.setItem('fbe-avisos-apilados', '0'); } catch { /* */ } });
const p = await ctx.newPage(); p.setDefaultTimeout(90000);
const errores = [];
p.on('pageerror', (e) => errores.push(e.message));
const base = `http://localhost:${PUERTO}`;
await p.goto(`${base}/?demo`);
await p.getByRole('button', { name: /Ana López/ }).first().click();
await p.locator('nav.tabs').waitFor();
await p.waitForFunction(() => !!JSON.parse(localStorage.getItem('fbe-demo-v2') || 'null')?.atletas?.length);
await p.goto(`${base}/manifest.webmanifest`);
await p.evaluate((n) => {
  const d = JSON.parse(localStorage.getItem('fbe-demo-v2'));
  const ana = d.atletas.find((a) => a.nombre.startsWith('Ana'));
  const t0 = Date.now() - 1000 * 3600 * 24 * 90, visto = new Date().toISOString();
  const largo = 'Hoy he hecho la sesión entera, aunque en la sentadilla me ha costado más de lo normal y la última serie la he dejado en 6. ';
  for (let i = 0; i < n; i++) {
    d.comentarios.push({ id: crypto.randomUUID(), atleta_id: ana.id, sesion_id: null, checkin_id: null, archivo_id: null, autor: i % 2 ? 'coach' : 'atleta', adjunto: false, dibujo: null,
      texto: i % 7 === 0 ? largo.repeat(1 + (i % 3)) : `Mensaje antiguo ${i} ${i % 5 === 0 ? '💪' : ''}`, creado_en: new Date(t0 + i * 2 * 3600 * 1000).toISOString(), leido_en: visto, entregado_en: visto });
  }
  localStorage.setItem('fbe-demo-v2', JSON.stringify(d));
}, N);
// Medidor: por tecla, del keydown al fotograma pintado después del input; y tareas largas
await p.addInitScript(() => {
  window.__teclas = []; window.__largas = [];
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__largas.push({ t: Math.round(e.startTime), d: Math.round(e.duration) }); }).observe({ type: 'longtask', buffered: true }); } catch { /* */ }
  document.addEventListener('keydown', () => {
    const t0 = performance.now();
    requestAnimationFrame(() => setTimeout(() => window.__teclas.push(performance.now() - t0), 0));
  }, true);
});
const cdp = await ctx.newCDPSession(p);

const TRAZA = process.env.TRAZA || '';
async function trazar(nombre, fn) {
  if (!TRAZA.split(',').includes(nombre)) return fn();
  const evs = [];
  cdp.on('Tracing.dataCollected', (d) => evs.push(...d.value));
  await cdp.send('Tracing.start', { categories: 'devtools.timeline,disabled-by-default-devtools.timeline,blink.user_timing' + (process.env.INVAL ? ',disabled-by-default-devtools.timeline.invalidationTracking' : ''), transferMode: 'ReportEvents' });
  const r = await fn();
  const fin = new Promise((ok) => cdp.once('Tracing.tracingComplete', ok));
  await cdp.send('Tracing.end'); await fin;
  const suma = new Map(), num = new Map();
  let estilos = 0, elems = 0, lay = 0, objs = 0, laysT = 0;
  for (const e of evs) {
    if (e.ph !== 'X' || !e.dur) continue;
    suma.set(e.name, (suma.get(e.name) || 0) + e.dur); num.set(e.name, (num.get(e.name) || 0) + 1);
    if (e.name === 'UpdateLayoutTree') { estilos++; elems += e.args?.elementCount || 0; }
    if (e.name === 'Layout') { lay++; objs += e.args?.beginData?.dirtyObjects || 0; laysT += e.args?.beginData?.totalObjects || 0; }
  }
  if (process.env.INVAL) {
    const inv = new Map();
    for (const e of evs) if (/InvalidationTracking/.test(e.name)) { const d = e.args?.data || {}; const k = `${e.name.replace('InvalidationTracking', '')} ${d.nodeName || ''} ${d.reason || d.invalidationList?.[0]?.classes || ''}`; inv.set(k, (inv.get(k) || 0) + 1); }
    console.log(`--- invalidaciones ${nombre} ---`); for (const [k, n] of [...inv].sort((a, b) => b[1] - a[1]).slice(0, 25)) console.log(`${String(n).padStart(6)}  ${k}`);
    if (process.env.INVAL === '2') { const vistos = new Set(); for (const e of evs) if (/ScheduleStyleInvalidationTracking|StyleInvalidatorInvalidationTracking/.test(e.name)) { const t = JSON.stringify(e.args?.data || {}).slice(0, 400); if (!vistos.has(t)) { vistos.add(t); console.log('   ', e.name, t); } } }
  }
  console.log(`--- traza ${nombre} ---`);
  for (const [k, us] of [...suma].sort((a, b) => b[1] - a[1]).slice(0, 18)) console.log(`${(us / 1000).toFixed(0).padStart(7)} ms  ${String(num.get(k)).padStart(5)}×  ${k}`);
  console.log(`estilos: ${estilos} veces, ${elems} elementos (${Math.round(elems / Math.max(1, estilos))} de media); colocar: ${lay} veces, ${objs} sucios (${Math.round(objs / Math.max(1, lay))} de media de ${Math.round(laysT / Math.max(1, lay))})`);
  return r;
}

const PERFIL = process.env.PERFIL || '';
async function perfilar(nombre, fn) {
  if (!PERFIL.split(',').includes(nombre)) return fn();
  await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 250 }); await cdp.send('Profiler.start');
  const r = await fn();
  const { profile } = await cdp.send('Profiler.stop');
  const porId = new Map(profile.nodes.map((n) => [n.id, n]));
  const propio = new Map();
  for (let i = 0; i < profile.samples.length; i++) propio.set(profile.samples[i], (propio.get(profile.samples[i]) || 0) + (profile.timeDeltas[i] || 0));
  const hijos = new Map(profile.nodes.map((n) => [n.id, n.children || []]));
  const tot = new Map(); const sumar = (id) => { let t = propio.get(id) || 0; for (const h of hijos.get(id)) t += sumar(h); tot.set(id, t); return t; }; sumar(profile.nodes[0].id);
  const leer = (url) => { try { const u = new URL(url); return readFileSync(`${app}/dist${u.pathname}`, 'utf8').split('\n'); } catch { return null; } };
  const clave = (f) => `${f.functionName || '(anon)'}|${f.url}|${f.lineNumber}|${f.columnNumber}`;
  const agrP = new Map(), agrT = new Map();
  for (const n of profile.nodes) { const k = clave(n.callFrame); agrP.set(k, (agrP.get(k) || 0) + (propio.get(n.id) || 0)); }
  // total sin contar dos veces la recursión: por nodo cuyo antepasado no tenga la misma clave
  const padre = new Map(); for (const n of profile.nodes) for (const h of n.children || []) padre.set(h, n.id);
  for (const n of profile.nodes) { const k = clave(n.callFrame); let q = padre.get(n.id), rec = false; while (q) { if (clave(porId.get(q).callFrame) === k) { rec = true; break; } q = padre.get(q); } if (!rec) agrT.set(k, (agrT.get(k) || 0) + (tot.get(n.id) || 0)); }
  const pinta = (m, titulo) => { console.log(`--- ${nombre}: ${titulo} ---`); for (const [k, us] of [...m].sort((a, b) => b[1] - a[1]).slice(0, 22)) { const [fn2, url, l, c] = k.split('|'); const ls = url ? leer(url) : null; const tr = ls && ls[+l] ? ls[+l].slice(+c, +c + 100).replace(/\s+/g, ' ') : ''; console.log(`${(us / 1000).toFixed(0).padStart(6)} ms ${fn2.slice(0, 18).padEnd(18)} ${url.split('/').pop().split('?')[0].slice(0, 22).padEnd(22)} ${tr}`); } };
  pinta(agrP, 'tiempo propio'); pinta(agrT, 'tiempo total');
  return r;
}

await p.goto(`${base}/?demo#mensajes`);
await p.locator('.chat-lista .burbuja').first().waitFor();
await p.waitForTimeout(1500);
const n = await p.evaluate(() => document.querySelectorAll('.chat-lista .burbuja').length);
console.log('burbujas', n);
await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
const resumen = (xs) => { const s = [...xs].sort((a, b) => a - b); const q = (f) => Math.round(s[Math.min(s.length - 1, Math.floor(s.length * f))] || 0); return `mediana ${q(0.5)} ms · p90 ${q(0.9)} ms · máx ${Math.round(s[s.length - 1] || 0)} ms (${s.length})`; };

// 1. Abrir el chat (desde Hoy)
await p.evaluate(() => { location.hash = '#hoy'; });
await p.locator('.chat-lista').waitFor({ state: 'detached' });
await p.waitForTimeout(800);
const tAbrir = await trazar('abrir', () => perfilar('abrir', () => p.evaluate(() => new Promise((ok) => { const t0 = performance.now(); location.hash = '#mensajes';
  const mira = () => (document.querySelectorAll('.chat-lista .burbuja').length > 50 ? requestAnimationFrame(() => ok(Math.round(performance.now() - t0))) : performance.now() - t0 > 20000 ? ok(-1) : requestAnimationFrame(mira)); mira(); }))));
console.log('abierto', tAbrir);
await p.waitForTimeout(1500);

// 2. Escribir 40 teclas
const area = p.locator('textarea.chat-area');
await area.tap();
await p.waitForTimeout(400);
await p.evaluate(() => { window.__teclas = []; window.__largas = []; });
const frase = 'Hola Ana, mañana subimos un poco el peso';
await trazar('teclas', () => perfilar('teclas', async () => { for (const ch of frase) { await p.keyboard.type(ch); await p.waitForTimeout(35); } }));
await p.waitForTimeout(600);
const teclas = await p.evaluate(() => window.__teclas);
console.log('teclas', teclas.length);
const largasEsc = await p.evaluate(() => window.__largas);

// 3. Enviar
await p.evaluate(() => { window.__mut = []; const mo = new MutationObserver((ms) => { for (const m of ms) if (m.type === 'attributes') { const t = m.target; window.__mut.push(`${t.tagName.toLowerCase()}.${(t.className?.baseVal ?? t.className ?? '').toString().split(' ').slice(0, 2).join('.')} [${m.attributeName}] ${String(m.oldValue).slice(0, 60)} -> ${String(t.getAttribute(m.attributeName)).slice(0, 60)}`); } });
  for (const el of [document.documentElement, document.body, document.querySelector('.chat'), document.querySelector('.chat-pagina'), document.querySelector('.app'), document.getElementById('app')]) if (el) mo.observe(el, { attributes: true, attributeOldValue: true }); window.__mo = mo; });
await p.evaluate(() => { window.__largas = []; });
const tEnviar = await trazar('enviar', () => perfilar('enviar', () => p.evaluate(() => new Promise((ok) => { const k = [...document.querySelectorAll('.chat-lista .burbuja')].filter((b) => b.textContent.includes('mañana subimos')).length; const t0 = performance.now();
  document.querySelector('.chat-barra button[aria-label="Enviar"], .chat-enviar')?.click();
  const mira = () => ([...document.querySelectorAll('.chat-lista .burbuja')].filter((b) => b.textContent.includes('mañana subimos')).length > k ? requestAnimationFrame(() => ok(Math.round(performance.now() - t0))) : performance.now() - t0 > 20000 ? ok(-1) : requestAnimationFrame(mira)); mira(); }))));
console.log('enviado', tEnviar);
await p.waitForTimeout(1200);
if (process.env.MUT) console.log('mutaciones al enviar:\n  ' + (await p.evaluate(() => window.__mut)).join('\n  '));

// 4. Desplazar hacia arriba con el dedo, 12 veces
await p.evaluate(() => { window.__largas = []; window.__cuadros = []; let u = performance.now(); const f = (t) => { window.__cuadros.push(t - u); u = t; if (window.__cuadros.length < 4000) requestAnimationFrame(f); }; requestAnimationFrame(f); });
await trazar('desplazar', () => perfilar('desplazar', async () => { for (let i = 0; i < 12; i++) {
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 195, y: 260 }] });
  for (let j = 1; j <= 10; j++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 195, y: 260 + 42 * j }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await p.waitForTimeout(120);
} }));
await p.waitForTimeout(500);
const cuadros = await p.evaluate(() => window.__cuadros.slice(1));
const largasDesp = await p.evaluate(() => window.__largas);

console.log(`\n=== chat con ${n} burbujas, CPU x${CPU} ===`);
console.log(`abrir el chat (desde Hoy): ${tAbrir} ms`);
console.log(`por tecla: ${resumen(teclas)}`);
console.log(`tareas largas al escribir: ${largasEsc.length} (${largasEsc.reduce((a, x) => a + x.d, 0)} ms)`);
console.log(`enviar (hasta verse la burbuja): ${tEnviar} ms`);
console.log(`al desplazar: fotogramas de más de 50 ms: ${cuadros.filter((x) => x > 50).length} de ${cuadros.length}; tareas largas ${largasDesp.length} (${largasDesp.reduce((a, x) => a + x.d, 0)} ms)`);
if (errores.length) console.log('errores:', errores.slice(0, 3));
await nav.close(); srv.close?.();
process.exit(0);
