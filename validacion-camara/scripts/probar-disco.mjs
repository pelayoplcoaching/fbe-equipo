#!/usr/bin/env node
// Punto 18 (primera parte): ¿encuentra el disco de la barra, y se calla cuando no lo hay? El detector de la app
// (web/src/logica/disco.js, sin tocar) sobre fotogramas de vídeos reales, reducidos como en la app (320 px de lado mayor).
//   · «web»: como en la web, sin los puntos del cuerpo (buscar-disco.js solo los usa con el modelo del iPhone);
//   · «con cuerpo»: con la pista, la cabeza y el tamaño que da el cuerpo, como en el iPhone. OJO: aquí los puntos son los
//     de MediaPipe (el modelo de la web), no los de Apple Vision: es una aproximación de lo que pasaría en el iPhone.
// La referencia está en anotaciones/disco.json (hecha mirando los fotogramas, sin ver lo que dice el detector) y, en los
// conjuntos sin barra (MM-Fit), en la descripción del propio conjunto: no hay ninguna barra con discos.
//
//   node validacion-camara/scripts/probar-disco.mjs [--filtro=<regex>] [--sin-imagenes] [--cada=<segundos>]
// Con --cada solo se miran los vídeos sin barra, enteros, y el resultado va a disco-todo-el-video.json.
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { writeFileSync } from 'node:fs';
import { BANCO, LOGICA, VIDEOS, RESULTADOS, ANOTACIONES, asegurar, leerManifiesto, leerJson, leerPose, escribirJson, aCsv, argumentos, esNum, r3, pct } from './lib/comun.mjs';
import { fotogramaEn, guardarJpeg, tamDisco } from './lib/video.mjs';

const { buscarDisco, pistaDeLaBarra, cabezaDe } = await import(pathToFileURL(join(LOGICA, 'disco.js')));
const { aGris } = await import(pathToFileURL(join(LOGICA, 'analisis.js')));
const { reglaDe } = await import(pathToFileURL(join(LOGICA, 'tecnica-auto.js')));
const arg = argumentos();
const notas = { ...(leerJson(join(ANOTACIONES, 'disco.json'))?.videos || {}), ...(leerJson(join(ANOTACIONES, 'disco-dvids.json'))?.videos || {}), ...(leerJson(join(ANOTACIONES, '..', 'local', 'anotaciones', 'disco.json'))?.videos || {}) };   // (local/: los vídeos propios)
const dirImg = asegurar(join(RESULTADOS, 'disco'));
// --parte=<nombre>: para repartir una pasada larga en varios procesos (cada uno con su --filtro) sin que se pisen la salida
const NOMBRE = (arg.cada ? 'disco-todo-el-video' : 'disco') + (arg.parte ? `-${arg.parte}` : '');

// Lo mismo que hace buscar-disco.js con los puntos del cuerpo (límites de tamaño, pista y cabeza)
// (23/12/2026) la app pasa de 0,67 a 0,85: el 0,67 de antes queda en el barrido para poder comparar
const UMBRALES = [0.67, 0.75, 0.8, 0.85, 0.9, 0.95];
// (corrección 8) discos más pequeños: el radio mínimo que se admite sin saber nada de la persona (el de la app es 0,045 del lado
// mayor) y, conociendo su altura, una parte menor de ella (el de la app es 0,09 del hombro al tobillo, nunca menos de 0,035)
const MINIMOS = [0.04, 0.035, 0.03], CON_ALTURA = { suelo: 0.03, factor: 0.07 };
function conCuerpo(gris, w, h, kp, ejercicio, minVuelta, { suelo = 0.035, factor = 0.09 } = {}) {
  const lim = {};
  const de = (a, b) => (kp?.[a]?.[2] >= 0.4 ? kp[a] : kp?.[b]?.[2] >= 0.4 ? kp[b] : null), hom = de(11, 12), tob = de(27, 28);
  if (hom && tob) { const alto = Math.hypot((hom[0] - tob[0]) * w, (hom[1] - tob[1]) * h) / Math.max(w, h); if (alto > 0.2) { lim.min = Math.max(suelo, alto * factor); lim.max = Math.min(0.24, alto * 0.24); } }
  return buscarDisco(gris, w, h, { pista: kp ? pistaDeLaBarra(kp, reglaDe(ejercicio)?.clave) : null, evitar: kp ? cabezaDe(kp) : null, ...lim, ...(minVuelta ? { minVuelta } : {}) });
}
// ¿Dónde cae un círculo que no es el disco? Con los puntos del cuerpo (independientes del detector): sobre la cabeza,
// sobre el cuerpo (dentro del rectángulo que ocupan los puntos visibles) o en el fondo. null si no se ve a la persona.
function dondeCae(c, kp, w, h) {
  if (!c || !kp) return null;
  const vis = kp.filter((k) => k && esNum(k[0]) && (k[2] == null || k[2] >= 0.5)); if (vis.length < 6) return null;
  const L = Math.max(w, h), d = (k) => Math.hypot((c.x - k[0]) * w, (c.y - k[1]) * h) / L;
  if (kp[0]?.[2] >= 0.5 && d(kp[0]) <= c.r + 0.03) return 'cabeza';
  const xs = vis.map((k) => k[0]), ys = vis.map((k) => k[1]), m = 0.03;
  return c.x >= Math.min(...xs) - m && c.x <= Math.max(...xs) + m && c.y >= Math.min(...ys) - m && c.y <= Math.max(...ys) + m ? 'cuerpo' : 'fondo';
}
function pintar(rgba, w, h, c, color) {
  if (!c) return;
  const cx = c.x * w, cy = c.y * h, r = c.r * Math.max(w, h);
  for (let a = 0; a < 720; a++) for (const e of [0, 1]) { const x = Math.round(cx + Math.cos((a * Math.PI) / 360) * (r + e)), y = Math.round(cy + Math.sin((a * Math.PI) / 360) * (r + e)); if (x >= 0 && y >= 0 && x < w && y < h) { const i = (y * w + x) * 4; rgba[i] = color[0]; rgba[i + 1] = color[1]; rgba[i + 2] = color[2]; } }
}
// ¿Lo detectado es el disco anotado? El centro, dentro de medio radio; el tamaño, entre 0,6 y 1,5 veces (la anotación es a ojo)
const coincide = (d, ref, w, h) => !!d && !!ref && esNum(ref.x) && Math.hypot((d.x - ref.x) * w, (d.y - ref.y) * h) <= 0.5 * ref.r * Math.max(w, h) && d.r / ref.r >= 0.6 && d.r / ref.r <= 1.5;
const estricto = (d, ref, w, h) => !!d && !!ref && esNum(ref.x) && Math.hypot((d.x - ref.x) * w, (d.y - ref.y) * h) <= 0.25 * ref.r * Math.max(w, h) && Math.abs(d.r - ref.r) <= 0.3 * ref.r;

const filas = [];
for (const v of leerManifiesto({ filtro: arg.filtro })) {
  const nota = notas[v.id];
  // qué fotogramas: los anotados; en lo que no tiene barra (por la fuente), antes de empezar y ya haciendo el ejercicio
  let puntos = nota?.fotogramas || null;
  if (!puntos && v.barra === false) puntos = [{ t: 0, disco: { presente: false }, momento: 'antes de empezar' }, { t: r3(Math.min(v.dur - 0.2, (v.serie?.ini ?? 0) + 2)), disco: { presente: false }, momento: 'haciendo el ejercicio' }];
  // --cada=N: en lo que no tiene barra, un fotograma cada N segundos de TODO el vídeo (cualquier disco que proponga es inventado)
  if (arg.cada && !nota && v.barra === false) { puntos = []; for (let t = 0; t < v.dur - 0.2; t += Number(arg.cada)) puntos.push({ t: r3(t), disco: { presente: false }, momento: 'todo el vídeo' }); }
  if (arg.cada && (nota || v.barra !== false)) continue;
  if (!puntos) continue;
  const { w, h } = tamDisco(v.w, v.h), pose = leerPose(v.id, 'vivo');
  for (const p of puntos) {
    const rgba = await fotogramaEn(join(VIDEOS, v.archivo), p.t, { w, h, fps: v.fps || 30 }); if (!rgba) continue;
    const gris = aGris(rgba, w, h);
    const t0 = performance.now(), web = buscarDisco(gris, w, h), ms = performance.now() - t0;
    let kp = null; if (pose) { let m = null; for (const f of pose.fotos) if (f.kp && (!m || Math.abs(f.t - p.t) < Math.abs(m.t - p.t))) m = f; if (m && Math.abs(m.t - p.t) <= 0.2) kp = m.kp; }
    const cuerpo = pose ? conCuerpo(gris, w, h, kp, v.ejercicio_app) : undefined;
    const d = p.disco || {}, circular = !!d.presente && d.visible === 'circular';
    // (disco2: el otro disco de la misma barra, cuando se ven los dos; señalar cualquiera es acertar)
    const esEl = (x) => coincide(x, d, w, h) || (!!p.disco2 && coincide(x, p.disco2, w, h));
    const juzgar = (x) => {
      if (x === undefined) return null;
      if (circular) return !x ? 'no lo ve' : esEl(x) ? 'acierta' : 'señala otra cosa';
      if (d.presente) return !x ? 'se calla (disco no circular o tapado)' : esEl(x) ? 'lo señala aunque no se ve redondo' : 'señala otra cosa';
      if (!x) return 'se calla';
      const otro = (p.otros || []).find((o) => coincide(x, o, w, h));
      return otro ? `se inventa: ${otro.que}` : 'se inventa un disco';
    };
    // ¿y con el detector más exigente? Lo mismo, pidiendo cada vez más «vuelta» (la parte de la circunferencia que tiene borde)
    const barrido = Object.fromEntries(UMBRALES.map((u) => [u, { web: juzgar(buscarDisco(gris, w, h, { minVuelta: u })), cuerpo: pose ? juzgar(conCuerpo(gris, w, h, kp, v.ejercicio_app, u)) : null }]));
    const minimo = Object.fromEntries(MINIMOS.map((m) => [m, { web: juzgar(buscarDisco(gris, w, h, { min: m })), cuerpo: pose ? juzgar(conCuerpo(gris, w, h, kp, v.ejercicio_app, null, { ...CON_ALTURA, suelo: Math.min(m, CON_ALTURA.suelo + 0.005) })) : null }]));
    // (corrección 8) si no sale nada, ¿y en los fotogramas siguientes? (--reintentos: 0,2, 0,4 y 0,6 s después; vale el primero que dé algo)
    let reintento = null;
    if (arg.reintentos) {
      let rw = null, rc = null, dw = null, dc = null;
      if (!web || (pose && !cuerpo)) for (const dt of [0.2, 0.4, 0.6]) {
        if (p.t + dt > v.dur - 0.05) break;
        const otra = await fotogramaEn(join(VIDEOS, v.archivo), r3(p.t + dt), { w, h, fps: v.fps || 30 }); if (!otra) continue;
        const g2 = aGris(otra, w, h);
        if (!web && !rw) { rw = buscarDisco(g2, w, h); if (rw) dw = dt; }
        if (pose && !cuerpo && !rc) { rc = conCuerpo(g2, w, h, kp, v.ejercicio_app); if (rc) dc = dt; }
        if ((web || rw) && (!pose || cuerpo || rc)) break;
      }
      reintento = { web: juzgar(web || rw || null), cuerpo: pose ? juzgar(cuerpo || rc || null) : null, web_dt: dw, cuerpo_dt: dc };
    }
    if (!arg['sin-imagenes']) { const img = Buffer.from(rgba); pintar(img, w, h, web, [255, 40, 40]); pintar(img, w, h, cuerpo, [255, 230, 0]); if (esNum(d.x)) pintar(img, w, h, d, [40, 255, 80]); guardarJpeg(img, w, h, join(dirImg, `${v.id}_${String(p.t).replace('.', '_')}.jpg`), { calidad: 3 }); }
    filas.push({ id: v.id, fuente: v.fuente, ejercicio: v.ejercicio, vista: p.vista ?? v.vista ?? null, t: p.t, momento: p.momento ?? null, disco_presente: !!d.presente, disco_visible: d.presente ? d.visible ?? null : 'no hay', ref: esNum(d.x) ? { x: d.x, y: d.y, r: d.r } : null,
      web: web || null, web_juicio: juzgar(web), web_donde: /se inventa|señala otra cosa/.test(juzgar(web) || '') ? dondeCae(web, kp, w, h) : null, web_estricto: circular ? estricto(web, d, w, h) : null, con_persona: !!kp, cuerpo: cuerpo ?? null, cuerpo_juicio: juzgar(cuerpo), cuerpo_estricto: circular && cuerpo !== undefined ? estricto(cuerpo, d, w, h) : null, ms: Math.round(ms), dudosa: p.dudosa ?? null, barrido, minimo, reintento });
  }
}

function tabla(l, campo) {
  const con = l.filter((f) => f[campo] != null);
  const pos = con.filter((f) => f.disco_visible === 'circular'), raro = con.filter((f) => f.disco_presente && f.disco_visible !== 'circular'), neg = con.filter((f) => !f.disco_presente);
  const n = (ll, j) => ll.filter((f) => f[campo].startsWith(j)).length;
  const vp = n(pos, 'acierta'), fp = n(pos, 'señala otra cosa') + n(raro, 'señala otra cosa') + neg.filter((f) => f[campo].startsWith('se inventa')).length, propuestas = con.filter((f) => !f[campo].startsWith('se calla') && f[campo] !== 'no lo ve').length;
  return {
    fotogramas: con.length,
    con_disco_redondo: { n: pos.length, acierta: vp, senala_otra_cosa: n(pos, 'señala otra cosa'), no_lo_ve: n(pos, 'no lo ve'), sensibilidad_pct: pct(vp, pos.length) },
    con_disco_no_redondo_o_tapado: { n: raro.length, se_calla: n(raro, 'se calla'), lo_senala: n(raro, 'lo señala'), senala_otra_cosa: n(raro, 'señala otra cosa') },
    sin_disco: { n: neg.length, se_calla: n(neg, 'se calla'), se_inventa: neg.length - n(neg, 'se calla'), falsos_positivos_pct: pct(neg.length - n(neg, 'se calla'), neg.length), que: Object.entries(neg.filter((f) => f[campo].startsWith('se inventa')).reduce((o, f) => { o[f[campo]] = (o[f[campo]] || 0) + 1; return o; }, {})) },
    propuestas, propuestas_correctas: vp, precision_pct: pct(vp, propuestas), falsos_de_cualquier_tipo: fp,
  };
}
// El barrido: con cada umbral, cuántos discos redondos acierta y cuántos se inventa donde no hay
const barrido = (campo) => Object.fromEntries([['el de la app', (f) => f[campo === 'web' ? 'web_juicio' : 'cuerpo_juicio']], ...UMBRALES.map((u) => [String(u), (f) => f.barrido?.[u]?.[campo]])].map(([u, de]) => {
  const con = filas.filter((f) => de(f) != null), pos = con.filter((f) => f.disco_visible === 'circular'), neg = con.filter((f) => !f.disco_presente), raro = con.filter((f) => f.disco_presente && f.disco_visible !== 'circular');
  const vp = pos.filter((f) => de(f) === 'acierta').length, fp = neg.filter((f) => de(f).startsWith('se inventa')).length, prop = con.filter((f) => !de(f).startsWith('se calla') && de(f) !== 'no lo ve').length;
  return [u, { acierta: `${vp}/${pos.length}`, sensibilidad_pct: pct(vp, pos.length), se_inventa: `${fp}/${neg.length}`, falsos_positivos_pct: pct(fp, neg.length), propone_en_no_redondo: `${raro.filter((f) => !de(f).startsWith('se calla')).length}/${raro.length}`, precision_pct: pct(vp, prop) }];
}));
// (corrección 8) lo mismo para el radio mínimo y para los reintentos, y partido por fuente (el gimnasio real aparte)
const cuentas = (l, de) => {
  const con = l.filter((f) => de(f) != null), pos = con.filter((f) => f.disco_visible === 'circular'), neg = con.filter((f) => !f.disco_presente);
  const vp = pos.filter((f) => de(f) === 'acierta').length, fp = neg.filter((f) => de(f).startsWith('se inventa')).length, prop = con.filter((f) => !de(f).startsWith('se calla') && de(f) !== 'no lo ve').length;
  return { acierta: `${vp}/${pos.length}`, sensibilidad_pct: pct(vp, pos.length), se_inventa: `${fp}/${neg.length}`, falsos_positivos_pct: pct(fp, neg.length), precision_pct: pct(vp, prop) };
};
const variantes = (l) => ({
  web: Object.fromEntries([['el de la app (0,045)', (f) => f.web_juicio], ...MINIMOS.map((m) => [`mínimo ${m}`, (f) => f.minimo?.[m]?.web]), ...(arg.reintentos ? [['con reintentos', (f) => f.reintento?.web]] : [])].map(([k, de]) => [k, cuentas(l, de)])),
  con_cuerpo: Object.fromEntries([['el de la app (0,09 de la altura)', (f) => f.cuerpo_juicio], ...MINIMOS.map((m) => [`0,07 de la altura, suelo ${Math.min(m, CON_ALTURA.suelo + 0.005)}`, (f) => f.minimo?.[m]?.cuerpo]), ...(arg.reintentos ? [['con reintentos', (f) => f.reintento?.cuerpo]] : [])].map(([k, de]) => [k, cuentas(l, de)])),
});
const grupos = {}; for (const f of filas) (grupos[`${f.fuente}${f.vista ? ` · ${f.vista}` : ''}`] ||= []).push(f);
const cuenta = (l) => { const c = {}; for (const x of l) c[x] = (c[x] || 0) + 1; return c; };
const inventados = filas.filter((f) => /se inventa/.test(f.web_juicio || ''));
const dondeInventa = { total: inventados.length, anotado_como_otro_objeto: cuenta(inventados.filter((f) => f.web_juicio !== 'se inventa un disco').map((f) => f.web_juicio.replace('se inventa: ', ''))),
  segun_el_cuerpo: cuenta(inventados.map((f) => f.web_donde || 'sin puntos del cuerpo')), por_fuente: Object.fromEntries(Object.entries(Object.groupBy(inventados, (f) => f.fuente)).map(([k, l]) => [k, cuenta(l.map((f) => f.web_donde || 'sin puntos del cuerpo'))])) };
const salida = { hecho: new Date().toISOString(), fotogramas: filas.length, donde_cae_lo_inventado: dondeInventa, web: tabla(filas, 'web_juicio'), con_cuerpo: tabla(filas.filter((f) => f.cuerpo_juicio != null), 'cuerpo_juicio'),
  barrido_del_umbral: { web: barrido('web'), con_cuerpo: barrido('cuerpo') },
  minimo_y_reintentos: { todo: variantes(filas), por_fuente: Object.fromEntries(Object.entries(Object.groupBy(filas, (f) => f.fuente)).map(([k, l]) => [k, variantes(l)])) },
  por_fuente: Object.fromEntries(Object.entries(grupos).map(([k, l]) => [k, { web: tabla(l, 'web_juicio'), con_cuerpo: tabla(l.filter((f) => f.cuerpo_juicio != null), 'cuerpo_juicio') }])), filas };
escribirJson(join(RESULTADOS, `${NOMBRE}.json`), salida);
writeFileSync(join(RESULTADOS, `${NOMBRE}.csv`), aCsv(filas, Object.keys(filas[0] || { id: 1 })));
const ver = (k, t) => console.log(`${k.padEnd(34)} redondo: ${t.con_disco_redondo.acierta}/${t.con_disco_redondo.n} acierta, ${t.con_disco_redondo.senala_otra_cosa} señala otra cosa, ${t.con_disco_redondo.no_lo_ve} no lo ve · no redondo: ${t.con_disco_no_redondo_o_tapado.se_calla}/${t.con_disco_no_redondo_o_tapado.n} se calla · sin disco: se inventa ${t.sin_disco.se_inventa}/${t.sin_disco.n} (${t.sin_disco.falsos_positivos_pct ?? '—'} %) · precisión ${t.precision_pct ?? '—'} %`);
console.log(`\nDetector de disco · ${filas.length} fotogramas\n`);
console.log('Lo que se inventa (web), según dónde cae:', JSON.stringify(dondeInventa));
ver('TODO · web (sin cuerpo)', salida.web); ver('TODO · con cuerpo (aprox. iPhone)', salida.con_cuerpo);
for (const [k, g] of Object.entries(salida.por_fuente)) { ver(`${k} · web`, g.web); ver(`${k} · con cuerpo`, g.con_cuerpo); }
console.log('\nSi se le pide más «vuelta» (web):'); for (const [u, x] of Object.entries(salida.barrido_del_umbral.web)) console.log(`  ${u.padEnd(20)} acierta ${x.acierta} (${x.sensibilidad_pct ?? '—'} %) · se inventa ${x.se_inventa} (${x.falsos_positivos_pct ?? '—'} %) · precisión ${x.precision_pct ?? '—'} %`);
console.log(`\n→ ${join(RESULTADOS, `${NOMBRE}.json`)} · imágenes en ${dirImg} (rojo: web; amarillo: con cuerpo; verde: referencia)`);
