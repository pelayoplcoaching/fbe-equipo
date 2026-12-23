#!/usr/bin/env node
// Puntos 18 (segunda parte) y 14 (lo que se mide en el vídeo): seguir el disco y medir cada repetición, con el seguidor y las
// cuentas de la app (web/src/logica/analisis.js, sin tocar), igual que seguirBarra(): un fotograma cada 1/30 s, como mucho
// 60 s, imagen de unos 360 px de ancho (o menos si el disco es grande).
//   · «tocado»: empieza donde está el disco según la anotación a mano (como si lo tocara una persona);
//   · «auto»: empieza donde dice el detector (probar-disco.mjs), acierte o no. En los vídeos SIN barra, esto mide lo que
//     importa: si de un disco inventado sale una trayectoria con repeticiones (debería perderse o no dar ninguna).
// Referencias independientes: la posición del disco anotada a mano más adelante en el vídeo (¿sigue encima?), las marcas
// de fase de MM-CleanJerk (cuándo despega la barra) y la velocidad del encóder GymAware en el press landmine.
//
//   node validacion-camara/scripts/probar-seguidor.mjs [--filtro=<regex>] [--solo=tocado|auto] [--conservar]
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { writeFileSync } from 'node:fs';
import { LOGICA, VIDEOS, RESULTADOS, ANOTACIONES, asegurar, leerManifiesto, leerJson, escribirJson, aCsv, argumentos, esNum, r2, r3, pct, media, mediana } from './lib/comun.mjs';
import { fotogramas } from './lib/video.mjs';

const A = await import(pathToFileURL(join(LOGICA, 'analisis.js')));
const arg = argumentos();
// --ajustes=abstenerse,recuperar: los ajustes del seguidor (logica/seguir-disco.js) que se encienden; el resultado va a
// seguidor-<ajustes>.json. Sin ellos es el seguidor de siempre (el «antes» de cada corrección).
const { crearSeguidorDeDisco, discoAlli } = await import(pathToFileURL(join(LOGICA, 'seguir-disco.js')));
const AJUSTES = Object.fromEntries(String(arg.ajustes || '').split(',').filter(Boolean).map((k) => [k, true]));
const NOMBRE = arg.ajustes ? `seguidor-${String(arg.ajustes).replace(/[^\w,-]+/g, '').replace(/,/g, '+')}` : 'seguidor';

const notas = { ...(leerJson(join(ANOTACIONES, 'disco.json'))?.videos || {}), ...(leerJson(join(ANOTACIONES, 'disco-dvids.json'))?.videos || {}), ...(leerJson(join(ANOTACIONES, '..', 'local', 'anotaciones', 'disco.json'))?.videos || {}) };   // (local/: los vídeos propios)
const detector = Object.fromEntries((leerJson(join(RESULTADOS, 'disco.json'))?.filas || []).map((f) => [`${f.id}@${f.t}`, f]));

// Lo mismo que seguirBarra() de la app, con los fotogramas leídos por ffmpeg. inicio: { t, x, y (0 a 1), r (px del vídeo) }
async function seguir(v, inicio) {
  const tr = A.tramoAnalisis(inicio.t, null, v.dur);
  const ts = A.momentosDe(tr.t0, tr.t1);
  const { w: W, h: H, k } = A.tamProceso(v.w, v.h, inicio.r);
  const c = { x: inicio.x * W, y: inicio.y * H, r: Math.max(4, inicio.r * k) };
  let seg = null, i = 0, perdida = null, dudosos = [], nDudosos = 0, esDisco = null, motivo = null; const puntos = [], recuperada = [];
  for await (const f of fotogramas(join(VIDEOS, v.archivo), { fps: 30, w: W, h: H, t0: tr.t0, t1: tr.t1 + 0.05 })) {
    if (i >= ts.length) break;
    const g = A.aGris(f.datos, W, H);
    if (i === 0) { seg = crearSeguidorDeDisco(g, W, H, c, AJUSTES); if (!seg) return { error: 'no se puede empezar ahí (plantilla)', W, H }; esDisco = !!discoAlli(g, W, H, c); puntos.push([ts[0], inicio.x, inicio.y, 1]); i++; continue; }
    const r = seg.paso(g);
    if (r.recuperado) recuperada.push(ts[i]);
    if (r.motivo) motivo = r.motivo;
    if (r.estado === 'ok') { dudosos = []; puntos.push([ts[i], Math.min(1, Math.max(0, r.x / W)), Math.min(1, Math.max(0, r.y / H)), Math.round(r.conf * 100) / 100]); }
    else if (r.estado === 'dudoso') { dudosos.push(ts[i]); nDudosos++; }
    else { perdida = dudosos[0] ?? ts[i]; break; }
    i++;
  }
  if (perdida == null && dudosos.length >= A.DUDOSOS_MAX) perdida = dudosos[0];
  return { puntos, perdida, W, H, k, t0: tr.t0, t1: tr.t1, recortado: tr.recortado, visitados: i, dudosos: nDudosos, esDisco, motivo, recuperada };
}
const posEn = (puntos, t) => { let m = null; for (const p of puntos) if (!m || Math.abs(p[0] - t) < Math.abs(m[0] - t)) m = p; return m && Math.abs(m[0] - t) <= 0.25 ? m : null; };

// (las repeticiones anotadas a mano están en el manifiesto que va a Git)
const anotado = Object.fromEntries((leerJson(join(ANOTACIONES, '..', 'manifiesto.json'))?.videos || []).map((v) => [v.id, v]));
const filas = [];
for (const v of leerManifiesto({ filtro: arg.filtro })) {
  const nota = notas[v.id], fts = nota?.fotogramas || [];
  const lado = Math.max(v.w, v.h);
  const salidas = [];
  // «tocado»: el fotograma anotado para empezar (seguir: true)
  const p0 = fts.find((p) => p.seguir && p.disco?.presente && esNum(p.disco.x));
  if (p0 && arg.solo !== 'auto') salidas.push({ modo: 'tocado', sobre: 'disco', t: p0.t, x: p0.disco.x, y: p0.disco.y, r: p0.disco.r * lado, cm: p0.disco.cm ?? null });
  // (sin disco en la barra: quien analiza toca la barra; el círculo que pone la app al tocar mide el 6 % del ancho del vídeo)
  const pb = fts.find((p) => p.seguir && p.punto && esNum(p.punto.x));
  if (pb && !p0 && arg.solo !== 'auto') salidas.push({ modo: 'tocado', sobre: 'barra', t: pb.t, x: pb.punto.x, y: pb.punto.y, r: (pb.punto.r ?? (0.06 * v.w) / lado) * lado, cm: null });
  // «auto»: lo que propuso el detector en ese fotograma (o, sin barra, en los fotogramas probados)
  if (arg.solo !== 'tocado') for (const p of p0 ? [p0] : v.barra === false ? [{ t: 0 }, { t: r3(Math.min(v.dur - 0.2, (v.serie?.ini ?? 0) + 2)) }] : fts.filter((q) => q.seguir)) {
    const d = detector[`${v.id}@${p.t}`]; if (d?.web) salidas.push({ modo: 'auto', t: p.t, x: d.web.x, y: d.web.y, r: d.web.r * lado, juicio: d.web_juicio, cm: null });
  }
  for (const ini of salidas) {
    const s = await seguir(v, ini);
    if (s.error) { filas.push({ id: v.id, fuente: v.fuente, vista: v.vista ?? null, modo: ini.modo, t_inicio: ini.t, detector: ini.juicio ?? null, error: s.error }); continue; }
    const previsto = s.t1 - s.t0, seguido = (s.perdida ?? s.t1) - s.t0;
    // la calibración: el diámetro real, si se conoce; si no, 45 cm «de mentira», que solo sirve para comparar unas repeticiones con otras
    const cal = A.calibracion(ini.cm || 45, 2 * ini.r, v.w, v.h);
    const reps = A.repeticiones(s.puntos, { cal }), serie = A.resumenSerie(reps);
    // ¿sigue encima del disco? Las posiciones anotadas a mano más adelante (control: true)
    const controles = fts.filter((p) => p.control && p.disco?.presente && esNum(p.disco.x) && p.t > ini.t && p.t <= s.t1).map((p) => {
      const q = posEn(s.puntos, p.t); if (!q) return { t: p.t, encima: false, motivo: s.perdida != null && p.t >= s.perdida ? 'ya la había perdido' : 'sin posición en ese momento' };
      const d = Math.hypot((q[1] - p.disco.x) * v.w, (q[2] - p.disco.y) * v.h) / (p.disco.r * lado);
      return { t: p.t, radios: r2(d), encima: d <= 0.5 };
    });
    // cuándo despega la barra según los anotadores del conjunto, y cuándo dice la app que empieza cada subida
    let despegues = null, porLev = null;
    if (v.levantamientos?.length) {
      const dentro = v.levantamientos.filter((l) => l.first_pull >= s.t0 && (l.descend ?? l.end) <= (s.perdida ?? s.t1));
      porLev = dentro.map((l) => reps.filter((r) => r.t[2] >= l.first_pull - 0.3 && r.t[1] <= (l.descend ?? l.overhead_hold) + 0.3).length);
      despegues = dentro.map((l) => { const r = reps.filter((x) => Math.abs(x.t[1] - l.first_pull) <= 1.0).sort((a, b) => Math.abs(a.t[1] - l.first_pull) - Math.abs(b.t[1] - l.first_pull))[0]; return r ? r3(r.t[1] - l.first_pull) : null; });
    }
    // contra el encóder (GymAware): la velocidad de cada repetición, en proporción a la más rápida de la serie
    let gym = null;
    if (v.gymaware?.reps?.length && reps.length === v.gymaware.reps.length) {
      const rel = (xs) => { const m = Math.max(...xs); return xs.map((x) => r3(x / m)); };
      gym = { vm_app_nominal: reps.map((r) => r.vm), vm_encoder: v.gymaware.reps.map((r) => r.vm), relativa_app: rel(reps.map((r) => r.vm)), relativa_encoder: rel(v.gymaware.reps.map((r) => r.vm)),
        vp_relativa_app: rel(reps.map((r) => r.vp)), vp_relativa_encoder: rel(v.gymaware.reps.map((r) => r.vp)) };
    }
    filas.push({
      id: v.id, fuente: v.fuente, ejercicio: v.ejercicio, vista: v.vista ?? null, modo: ini.modo, sobre: ini.sobre ?? null, detector: ini.juicio ?? null, t_inicio: ini.t, radio_px: Math.round(ini.r), proceso: `${s.W}x${s.H}`,
      previsto_s: r2(previsto), seguido_s: r2(seguido), seguido_pct: pct(seguido, previsto), perdida_en: s.perdida, dudosos: s.dudosos, puntos: s.puntos.length, conf_media: r2(media(s.puntos.map((p) => p[3]))),
      controles, sigue_encima: controles.length ? controles.every((c) => c.encima) : null, parece_disco_al_empezar: s.esDisco, parada_por: s.motivo, recuperada_en: s.recuperada,
      reps: reps.length, reps_verdad: anotado[v.id]?.reps_completas ?? v.reps?.completas ?? null, reps_por_levantamiento: porLev, despegue_error_s: despegues,
      dc: reps.map((r) => r.dc), vm_nominal: reps.map((r) => r.vm), perdida_velocidad: serie ? { mejor: serie.perdidaMejor, primera: serie.perdidaPrimera } : null, calibrado: !!ini.cm, gymaware: gym,
      trayectoria: s.puntos.filter((_, j) => j % 3 === 0).map((p) => [p[0], r3(p[1]), r3(p[2])]),
    });
    const f = filas.at(-1);
    console.log(`${v.id.padEnd(34)} ${ini.modo.padEnd(6)} ${String(f.seguido_pct).padStart(5)} % seguido${f.perdida_en != null ? ` (pierde en ${f.perdida_en} s)` : ''} · reps ${f.reps}/${f.reps_verdad ?? '—'}${controles.length ? ` · encima: ${controles.map((c) => (c.encima ? 'sí' : `no${c.radios != null ? ` (${c.radios} r)` : ''}`)).join(', ')}` : ''}${ini.juicio ? ` · detector: ${ini.juicio}` : ''}`);
  }
}

// --conservar: en una pasada parcial (--filtro), se quedan las filas anteriores de los vídeos que no entran en esta
if (arg.conservar && arg.filtro) { const re = new RegExp(arg.filtro); filas.unshift(...(leerJson(join(RESULTADOS, 'seguidor.json'))?.filas || []).filter((f) => !re.test(f.id))); }
const de = (m, cond = () => true) => filas.filter((f) => f.modo === m && !f.error && cond(f));
const resumen = (l) => ({ videos: l.length, sin_perder: l.filter((f) => f.perdida_en == null).length, seguido_pct_medio: r2(media(l.map((f) => f.seguido_pct))), seguido_pct_mediana: mediana(l.map((f) => f.seguido_pct)),
  con_control: l.filter((f) => f.sigue_encima != null).length, sigue_encima: l.filter((f) => f.sigue_encima === true).length, pierde_o_se_va: l.filter((f) => f.sigue_encima === false).length });
const tocado = de('tocado'), autoPos = de('auto', (f) => f.detector === 'acierta'), autoNeg = de('auto', (f) => /se inventa|señala otra cosa|no se ve redondo/.test(f.detector || ''));
const errores = tocado.flatMap((f) => f.despegue_error_s || []).filter(esNum);
const salida = { hecho: new Date().toISOString(),
  tocado: { ...resumen(tocado), por_vista: Object.fromEntries(['lado', 'frente', null].map((vv) => [vv || 'sin vista', resumen(tocado.filter((f) => f.vista === vv))]).filter(([, r]) => r.videos)) },
  auto_con_disco_bien_detectado: resumen(autoPos),
  auto_desde_un_disco_inventado: { videos: autoNeg.length, se_pierde_antes_de_5_s: autoNeg.filter((f) => f.perdida_en != null && f.seguido_s < 5).length, sigue_hasta_el_final: autoNeg.filter((f) => f.perdida_en == null).length, da_repeticiones: autoNeg.filter((f) => f.reps > 0).length, reps_inventadas_media: r2(media(autoNeg.map((f) => f.reps))) },
  despegue: errores.length ? { n: errores.length, error_medio_s: r3(media(errores)), error_abs_medio_s: r3(media(errores.map(Math.abs))), dentro_de_0_2_s_pct: pct(errores.filter((e) => Math.abs(e) <= 0.2).length, errores.length), sin_emparejar: tocado.flatMap((f) => f.despegue_error_s || []).filter((x) => x == null).length } : null,
  filas };
asegurar(RESULTADOS);
escribirJson(join(RESULTADOS, `${NOMBRE}.json`), salida);
writeFileSync(join(RESULTADOS, `${NOMBRE}.csv`), aCsv(filas.map(({ trayectoria, ...f }) => f), Object.keys(filas[0] || { id: 1 }).filter((k) => k !== 'trayectoria')));
console.log('\nSeguidor:', JSON.stringify({ tocado: salida.tocado, auto_ok: salida.auto_con_disco_bien_detectado, auto_inventado: salida.auto_desde_un_disco_inventado, despegue: salida.despegue }, null, 1));
