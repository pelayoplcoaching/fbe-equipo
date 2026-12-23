#!/usr/bin/env node
// Prepara los vídeos de prueba a partir de los originales descargados (local/originales, ver descargar.mjs):
//  · los originales no se tocan;
//  · cada serie queda como un MP4 en local/videos/<ejercicio>/, que es lo que leen las pruebas (como un vídeo de la app);
//  · no se interpola ni se cambia la velocidad: de una grabación larga (MM-Fit: un entrenamiento entero de 30-45 min) se
//    saca cada serie con lo de antes y lo de después (hasta MARGEN s, sin pisar la serie vecina), con los mismos
//    fotogramas, tamaño y ritmo; lo que ya es una serie por archivo se copia tal cual.
// Escribe local/manifiesto.json (lo que se sabe de cada vídeo por su fuente) y, con las anotaciones hechas a mano de
// anotaciones/*.json, el manifiesto completo: manifiesto.json y manifiesto.csv (estos sí van al repositorio).
//
//   node validacion-camara/scripts/preparar.mjs [--solo=mmfit|cj|lp|commons|mydeadlift|multivista|mixkit|dvids] [--rehacer]
import { existsSync, readFileSync, readdirSync, copyFileSync, linkSync, rmSync, writeFileSync, statSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join, basename } from 'node:path';
import { BANCO, ORIGINALES, VIDEOS, ANOTACIONES, RUTA_MANIFIESTO, asegurar, leerJson, escribirJson, leerCsv, aCsv, argumentos, r2, r3 } from './lib/comun.mjs';
import { sondear } from './lib/video.mjs';

const arg = argumentos();
const MARGEN = 8;       // s de antes y de después de cada serie en las grabaciones largas
const FUENTES = leerJson(join(BANCO, 'fuentes.json'))?.fuentes || {};
const fuente = (k) => { const f = FUENTES[k] || {}; return { fuente: k, url: f.url || null, autor: f.autor || null, licencia: f.licencia || null }; };

// Cómo llama la app a cada ejercicio (nombre, grupos y tipo, como en su biblioteca): de ahí saca qué punto del cuerpo sigue
const EJ = {
  squats: { carpeta: 'sentadilla-sin-barra', ejercicio: 'sentadilla (peso corporal, sin barra)', app: { nombre: 'Sentadilla', grupos_musculares: ['cuadriceps', 'gluteo'], tipo: ['multiarticular'] } },
  lunges: { carpeta: 'zancadas', ejercicio: 'zancadas (peso corporal)', app: { nombre: 'Zancadas', grupos_musculares: ['cuadriceps', 'gluteo'], tipo: ['multiarticular'] } },
  dumbbell_shoulder_press: { carpeta: 'press-hombros-mancuernas', ejercicio: 'press de hombros con mancuernas', app: { nombre: 'Press militar con mancuernas', grupos_musculares: ['deltoides', 'triceps'], tipo: ['multiarticular'] } },
  dumbbell_rows: { carpeta: 'remo-mancuernas', ejercicio: 'remo con mancuernas', app: { nombre: 'Remo con mancuernas', grupos_musculares: ['espalda', 'biceps'], tipo: ['multiarticular'] } },
  pushups: { carpeta: 'flexiones', ejercicio: 'flexiones', app: { nombre: 'Flexiones', grupos_musculares: ['pectoral', 'triceps'], tipo: ['multiarticular'] } },
  situps: { carpeta: 'otros-sin-barra', ejercicio: 'abdominales (sit-up)', app: { nombre: 'Abdominales', grupos_musculares: ['abdominales'], tipo: ['aislamiento'] } },
  tricep_extensions: { carpeta: 'otros-sin-barra', ejercicio: 'extensión de tríceps con mancuerna', app: { nombre: 'Extensión de tríceps con mancuerna', grupos_musculares: ['triceps'], tipo: ['aislamiento'] } },
  bicep_curls: { carpeta: 'otros-sin-barra', ejercicio: 'curl de bíceps con mancuernas', app: { nombre: 'Curl de bíceps con mancuernas', grupos_musculares: ['biceps'], tipo: ['aislamiento'] } },
  lateral_shoulder_raises: { carpeta: 'otros-sin-barra', ejercicio: 'elevaciones laterales con mancuernas', app: { nombre: 'Elevaciones laterales', grupos_musculares: ['deltoides'], tipo: ['aislamiento'] } },
  jumping_jacks: { carpeta: 'otros-sin-barra', ejercicio: 'jumping jacks', app: { nombre: 'Jumping jacks', grupos_musculares: [], tipo: [] } },
};

const videos = [];
// (ya está hecho si existe y se puede leer: un corte a medias no cuenta)
const hecho = (f) => { if (arg.rehacer || !existsSync(f) || statSync(f).size < 1000) return false; try { return sondear(f).dur > 0; } catch { return false; } };
// (lo que se usa tal cual no ocupa dos veces: un enlace duro al original; si no se puede, una copia)
function copiar(a, b) { rmSync(b, { force: true }); try { linkSync(a, b); } catch { copyFileSync(a, b); } }
function ffmpeg(args) { const r = spawnSync('ffmpeg', ['-v', 'error', '-nostdin', '-y', ...args], { encoding: 'utf8' }); if (r.status !== 0) throw new Error(`ffmpeg: ${String(r.stderr).trim().split('\n').pop()}`); }
function datos(f) { const s = sondear(f); return { w: s.w, h: s.h, fps: s.fps, dur: s.dur, codec: s.codec }; }

// ---------------------------------------------------------------- MM-Fit: una serie por etiqueta del propio conjunto
function mmfit() {
  const dir = join(ORIGINALES, 'mm-fit');
  if (!existsSync(dir)) return;
  for (const f of readdirSync(dir).filter((x) => /^w\d+_rgb\.mp4$/.test(x)).sort()) {
    const w = f.slice(0, 3), etiquetas = join(dir, 'labels', `${w}_labels.csv`);
    if (!existsSync(etiquetas)) { console.log(`· ${f}: sin etiquetas, no se usa`); continue; }
    const orig = join(dir, f); let o;
    try { o = sondear(orig); } catch (e) { console.log(`· ${f}: ${e.message}`); continue; }
    const filas = leerCsv(readFileSync(etiquetas, 'utf8')).filter((r) => r.length >= 4).map((r) => ({ a: Number(r[0]), b: Number(r[1]), reps: Number(r[2]), ej: r[3].trim() }));
    filas.forEach((s, i) => {
      const cfg = EJ[s.ej]; if (!cfg) return;
      const ini = s.a / o.fps, fin = (s.b + 1) / o.fps;
      const antes = i > 0 ? (filas[i - 1].b + 1) / o.fps : 0, despues = i + 1 < filas.length ? filas[i + 1].a / o.fps : o.dur;
      if (fin > o.dur + 0.5) { console.log(`· ${w} serie ${i + 1}: la etiqueta acaba después del vídeo, no se usa`); return; }
      const t0 = r3(Math.max(ini - MARGEN, (antes + ini) / 2, 0)), t1 = r3(Math.min(fin + MARGEN, (fin + despues) / 2, o.dur));
      const id = `mmfit-${w}-s${String(i + 1).padStart(2, '0')}-${s.ej.replace(/_/g, '-')}`;
      const destino = join(asegurar(join(VIDEOS, cfg.carpeta)), `${id}.mp4`);
      if (!hecho(destino)) ffmpeg(['-ss', String(t0), '-i', orig, '-t', String(r3(t1 - t0)), '-an', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', '-fps_mode', 'passthrough', '-movflags', '+faststart', destino]);
      videos.push({
        id, archivo: `${cfg.carpeta}/${id}.mp4`, ...fuente('mm-fit'), original: `mm-fit/${f}`, recorte: { t0, t1 },
        ejercicio: cfg.ejercicio, ejercicio_app: cfg.app, etiqueta_fuente: s.ej, ...datos(destino),
        serie: { ini: r2(ini - t0), fin: r2(fin - t0) },
        reps: { completas: s.reps, incompletas: null, origen: 'etiqueta del conjunto MM-Fit (anotada por sus autores)' },
        barra: false, kg: null, rpe: null, rir: null, atleta: `mmfit-${w}`,
      });
    });
    console.log(`· MM-Fit ${w}: ${filas.length} series`);
  }
}

// ---------------------------------------------------------------- MM-CleanJerk: una serie por archivo, de frente y de lado
function cj() {
  const dir = join(ORIGINALES, 'mm-cleanjerk'), zip = join(dir, 'Videos.zip'), fuera = join(dir, 'videos');
  if (!existsSync(join(dir, 'datos/sets_summary.csv'))) return;
  if (existsSync(zip) && !existsSync(fuera)) { const r = spawnSync('unzip', ['-q', '-o', zip, '-d', dir]); if (r.status !== 0) console.log('· MM-CleanJerk: Videos.zip no se puede abrir (¿descarga a medias?)'); }
  if (!existsSync(fuera)) return;
  const tabla = (f) => { const [cab, ...filas] = leerCsv(readFileSync(join(dir, 'datos', f), 'utf8')); return filas.filter((r) => r.length === cab.length).map((r) => Object.fromEntries(cab.map((c, i) => [c, r[i]]))); };
  const series = Object.fromEntries(tabla('sets_summary.csv').map((s) => [s.set_id, s]));
  const marcas = tabla('phase_markers_summary.csv');
  const carpeta = 'dos-tiempos-con-barra';
  for (const f of readdirSync(fuera).filter((x) => /^set_\d+_(front|side)\.mp4$/.test(x)).sort()) {
    const set = f.slice(0, 8), vista = /front/.test(f) ? 'frente' : 'lado', s = series[set]; if (!s) continue;
    const id = `cj-${set.slice(4)}-${vista}`, destino = join(asegurar(join(VIDEOS, carpeta)), `${id}.mp4`);
    if (!hecho(destino)) copiar(join(fuera, f), destino);
    // cada levantamiento, con las marcas de consenso de los tres anotadores del conjunto (s desde el principio del vídeo)
    const lev = {};
    for (const m of marcas) if (m.set_id === set) (lev[m.lift_id] ||= {})[m.marker_name] = r3(Number(m.frame) / 30);
    const levantamientos = Object.keys(lev).sort((a, b) => a - b).map((k) => lev[k]);
    videos.push({
      id, archivo: `${carpeta}/${id}.mp4`, ...fuente('mm-cleanjerk'), original: `mm-cleanjerk/videos/${f}`, recorte: null,
      ejercicio: 'dos tiempos (cargada y envión) con barra olímpica', ejercicio_app: { nombre: 'Dos tiempos', grupos_musculares: [], tipo: ['multiarticular'] }, etiqueta_fuente: 'clean_and_jerk',
      ...datos(destino), vista, vista_origen: 'nombre del archivo en el conjunto (front/side)', pareja: `cj-${set.slice(4)}-${vista === 'lado' ? 'frente' : 'lado'}`,
      serie: levantamientos.length ? { ini: levantamientos[0].setup ?? levantamientos[0].start, fin: levantamientos.at(-1).post_rest ?? levantamientos.at(-1).end } : null,
      reps: { completas: Number(s.lifts_total), incompletas: null, origen: 'lifts_total y marcas de fase de tres anotadores del conjunto MM-CleanJerk' },
      levantamientos, barra: true, kg: Number(s.load_kg), rpe: null, rir: null, atleta: `cj-${s.participant_id}`,
    });
  }
  console.log(`· MM-CleanJerk: ${videos.filter((v) => v.fuente === 'mm-cleanjerk').length} vídeos`);
}

// ---------------------------------------------------------------- Press landmine con GymAware (vídeos de demostración del conjunto)
function lp() {
  const dir = join(ORIGINALES, 'landmine/datos/LP_data');
  if (!existsSync(dir)) return;
  const carpeta = 'press-landmine-con-barra';
  for (const n of ['001', '002', '003', '050']) {
    const orig = ['MP4', 'MTS'].map((e) => join(dir, 'LP_yolo_python/demo', `${n}.${e}`)).find((x) => existsSync(x)); if (!orig) continue;
    const id = `lp-${n}`, destino = join(asegurar(join(VIDEOS, carpeta)), `${id}.mp4`);
    // (el .MTS de la cámara se cambia de contenedor, sin volver a comprimir; los .MP4 se copian)
    if (!hecho(destino)) { if (/\.MTS$/.test(orig)) ffmpeg(['-i', orig, '-an', '-c:v', 'copy', '-movflags', '+faststart', destino]); else copiar(orig, destino); }
    // GymAware (encóder lineal): velocidad media y pico de la fase concéntrica de cada repetición. Sin nombres: solo las cifras
    let gym = null; const csv = join(dir, 'GymAware_rawdata', `${n}.csv`);
    if (existsSync(csv)) {
      const filas = leerCsv(readFileSync(csv, 'utf8')), cab = filas.find((r) => r[0] === 'Row Type') || [];
      const iM = cab.findIndex((c) => /Conc Mean Velocity/.test(c)), iP = cab.findIndex((c) => /Conc Peak Velocity/.test(c));
      const kg = Number((/total weight \(kg\): ([\d.]+)/.exec(filas[0].join(',')) || [])[1]);
      gym = { kg: Number.isFinite(kg) ? kg : null, reps: filas.filter((r) => r[0] === 'Rep').map((r) => ({ vm: Number(r[iM]), vp: Number(r[iP]) })) };
    }
    videos.push({
      id, archivo: `${carpeta}/${id}.mp4`, ...fuente('landmine'), original: `landmine/datos/LP_data/LP_yolo_python/demo/${basename(orig)}`, recorte: null,
      ejercicio: 'press landmine a una mano', ejercicio_app: { nombre: 'Press landmine', grupos_musculares: ['deltoides', 'pectoral'], tipo: ['multiarticular'] }, etiqueta_fuente: 'Landmine Throw (Right)',
      ...datos(destino), serie: null,
      reps: { completas: gym ? gym.reps.length : null, incompletas: null, origen: 'repeticiones registradas por el encóder GymAware del mismo ensayo (por número de ensayo)' },
      gymaware: gym, barra: true, kg: gym?.kg ?? null, rpe: null, rir: null, atleta: `lp-${n}`,
    });
  }
  console.log(`· Landmine: ${videos.filter((v) => v.fuente === 'landmine').length} vídeos`);
}

// ---------------------------------------------------------------- Wikimedia Commons: lo que diga anotaciones/commons.json
function commons() {
  const lista = leerJson(join(ANOTACIONES, 'commons.json'))?.videos || [];
  for (const c of lista) {
    const orig = join(ORIGINALES, 'commons', c.archivo_original); if (!existsSync(orig)) { console.log(`· Commons: falta ${c.archivo_original}`); continue; }
    const destino = join(asegurar(join(VIDEOS, c.carpeta)), `${c.id}.mp4`);
    // (WebM/Ogg → MP4 H.264 con los mismos fotogramas y tiempos; sin interpolar)
    if (!hecho(destino)) ffmpeg(['-i', orig, '-an', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', '-fps_mode', 'passthrough', '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2', '-movflags', '+faststart', destino]);
    videos.push({ id: c.id, archivo: `${c.carpeta}/${c.id}.mp4`, fuente: 'commons', url: c.url, autor: c.autor, licencia: c.licencia, original: `commons/${c.archivo_original}`, recorte: null,
      ejercicio: c.ejercicio, ejercicio_app: c.ejercicio_app, etiqueta_fuente: null, ...datos(destino), serie: null, reps: { completas: null, incompletas: null, origen: null }, barra: c.barra ?? null, kg: null, rpe: null, rir: null, atleta: c.atleta || c.id });
  }
  if (lista.length) console.log(`· Commons: ${videos.filter((v) => v.fuente === 'commons').length} vídeos`);
}

// ---------------------------------------------------------------- Mixkit: planos de archivo con licencia libre (anotaciones/mixkit.json)
function mixkit() {
  const lista = leerJson(join(ANOTACIONES, 'mixkit.json'))?.videos || [];
  for (const c of lista) {
    const orig = join(ORIGINALES, 'mixkit', c.archivo_original); if (!existsSync(orig)) { console.log(`· Mixkit: falta ${c.archivo_original}`); continue; }
    const destino = join(asegurar(join(VIDEOS, c.carpeta)), `${c.id}.mp4`);
    if (!hecho(destino)) copiar(orig, destino);          // ya son MP4 H.264: se usan tal cual
    videos.push({ id: c.id, archivo: `${c.carpeta}/${c.id}.mp4`, fuente: 'mixkit', url: c.url, autor: c.autor, licencia: c.licencia, original: `mixkit/${c.archivo_original}`, recorte: null,
      ejercicio: c.ejercicio, ejercicio_app: c.ejercicio_app, etiqueta_fuente: null, ...datos(destino), serie: null, vista: c.vista ?? null, vista_origen: c.vista ? 'anotado mirando el vídeo' : null,
      reps: { completas: null, incompletas: null, origen: null }, barra: c.barra ?? null, kg: null, rpe: null, rir: null, atleta: c.atleta || c.id, nota: c.nota || null, velocidad_fiable: false });
  }
  if (lista.length) console.log(`· Mixkit: ${videos.filter((v) => v.fuente === 'mixkit').length} vídeos`);
}

// ---------------------------------------------------------------- MyDeadlift: cada vídeo, una repetición de peso muerto vista de lado
const MD_CLASES = { 'Gerakan Benar': ['gb', 'bien hecha'], 'Punggung Bungkuk': ['pb', 'espalda redondeada'], 'Lutut Lebih Jari Kaki': ['llk', 'rodillas por delante de los pies'] };
function mydeadlift() {
  const dir = join(ORIGINALES, 'mydeadlift');
  if (!existsSync(dir)) return;
  const carpeta = 'peso-muerto-con-barra';
  for (const [clase, [corto, texto]] of Object.entries(MD_CLASES)) {
    if (!existsSync(join(dir, clase))) continue;
    for (const f of readdirSync(join(dir, clase)).filter((x) => /\.mp4$/i.test(x)).sort()) {
      const m = /_S(\d+)_R(\d+)\.mp4$/i.exec(f); if (!m) continue;
      const id = `md-${corto}-s${m[1]}-r${m[2]}`, destino = join(asegurar(join(VIDEOS, carpeta)), `${id}.mp4`);
      if (!hecho(destino)) copiar(join(dir, clase, f), destino);
      videos.push({
        id, archivo: `${carpeta}/${id}.mp4`, ...fuente('mydeadlift'), original: `mydeadlift/${clase}/${f}`, recorte: null,
        ejercicio: 'peso muerto con barra', ejercicio_app: { nombre: 'Peso muerto', grupos_musculares: ['isquiotibiales', 'gluteo', 'espalda'], tipo: ['multiarticular'] }, etiqueta_fuente: `${clase} (${texto})`,
        ...datos(destino), serie: null, vista: 'lado', vista_origen: 'descripción del conjunto (cámara fija de lado)',
        reps: { completas: 1, incompletas: 0, origen: 'descripción del conjunto: cada vídeo es una repetición completa' },
        barra: true, kg: null, rpe: null, rir: null, atleta: `md-s${m[1]}`,
      });
    }
  }
  console.log(`· MyDeadlift: ${videos.filter((v) => v.fuente === 'mydeadlift').length} vídeos`);
}

// ---------------------------------------------------------------- Multivista: siete ejercicios sin barra en un gimnasio real, de frente, de lado y en diagonal
// Solo los «bien hechos» (521 de 1042): cada serie dura unos 30 s. Las repeticiones no vienen etiquetadas: se cuentan a ojo en
// los que se usan para el contador (anotaciones/repeticiones.json); todos sirven de control negativo del disco.
const MV = {
  squat: { carpeta: 'sentadilla-sin-barra', ejercicio: 'sentadilla (peso corporal, sin barra)', app: EJ.squats.app },
  push_up: { carpeta: 'flexiones', ejercicio: 'flexiones', app: EJ.pushups.app },
  shoulder: { carpeta: 'press-hombros-mancuernas', ejercicio: 'press de hombros con mancuernas', app: EJ.dumbbell_shoulder_press.app },
  back: { carpeta: 'remo-mancuernas', ejercicio: 'remo inclinado con mancuernas', app: EJ.dumbbell_rows.app },
  bicep_curl: { carpeta: 'otros-sin-barra', ejercicio: 'curl de bíceps alterno con mancuernas', app: { nombre: 'Curl de bíceps alterno con mancuernas', grupos_musculares: ['biceps'], tipo: ['aislamiento'] } },
  tricep: { carpeta: 'otros-sin-barra', ejercicio: 'extensión de tríceps con mancuerna', app: EJ.tricep_extensions.app },
  abs: { carpeta: 'otros-sin-barra', ejercicio: 'inclinaciones laterales con mancuerna', app: { nombre: 'Inclinaciones laterales con mancuerna', grupos_musculares: ['abdominales'], tipo: ['aislamiento'] } },
};
const MV_VISTA = { front: 'frente', side: 'lado', diagonal: '45' };
function multivista() {
  const dir = join(ORIGINALES, 'multivista/videos');
  if (!existsSync(dir)) return;
  for (const f of readdirSync(dir).sort()) {
    const m = /^subject_(\d+)_(squat|push_up|shoulder|back|bicep(?:_curl)?|tricep|abs)_good_(front|side|diagonal)\.mp4$/.exec(f); if (!m) continue;
    const clave = m[2] === 'bicep' ? 'bicep_curl' : m[2], e = MV[clave];
    const id = `mv-${m[1]}-${clave.replace('_', '')}-${MV_VISTA[m[3]] === '45' ? 'diag' : MV_VISTA[m[3]]}`, destino = join(asegurar(join(VIDEOS, e.carpeta)), `${id}.mp4`);
    if (!hecho(destino)) copiar(join(dir, f), destino);
    videos.push({
      id, archivo: `${e.carpeta}/${id}.mp4`, ...fuente('multivista'), original: `multivista/videos/${f}`, recorte: null,
      ejercicio: e.ejercicio, ejercicio_app: e.app, etiqueta_fuente: `${m[2]} · good · ${m[3]}`,
      ...datos(destino), serie: null, vista: MV_VISTA[m[3]], vista_origen: 'nombre del archivo del conjunto',
      reps: { completas: null, incompletas: null, origen: null }, barra: false, kg: null, rpe: null, rir: null, atleta: `mv-${m[1]}`,
    });
  }
  console.log(`· Multivista: ${videos.filter((v) => v.fuente === 'multivista').length} vídeos`);
}

// ---------------------------------------------------------------- vídeos propios de quien lleva el proyecto (NO van al repositorio)
// Se dejan en local/originales/propios/ con un etiquetas.csv al lado (columnas: archivo, ejercicio, kg, reps, rpe, rir, vista,
// pareja, nota; «pareja» es el mismo texto en las series que se comparan entre sí: misma persona, ejercicio y carga a distinto
// esfuerzo). Salen en local/manifiesto.json con fuente «propios», pero NO en manifiesto.json ni manifiesto.csv, que van a Git.
// Sus anotaciones hechas a ojo (disco, repeticiones) van en local/anotaciones/*.json, con el mismo formato que anotaciones/.
function propios() {
  const dir = join(ORIGINALES, 'propios'); if (!existsSync(dir)) return;
  // (con comas o, si viene de una hoja de cálculo en español, con punto y coma)
  const texto = existsSync(join(dir, 'etiquetas.csv')) ? readFileSync(join(dir, 'etiquetas.csv'), 'utf8') : '';
  const tabla = (texto.split('\n')[0] || '').includes(';') ? texto.replace(/^\uFEFF/, '').split(/\r?\n/).filter((l) => l.trim()).map((l) => l.split(';')) : leerCsv(texto);
  const cab = (tabla[0] || []).map((c) => String(c).trim().toLowerCase()), etiquetas = tabla.slice(1).map((f) => Object.fromEntries(cab.map((c, i) => [c, f[i] ?? ''])));
  const de = Object.fromEntries(etiquetas.map((e) => [String(e.archivo || '').trim().toLowerCase(), e]));
  const num = (x) => { const n = Number(String(x ?? '').replace(',', '.')); return String(x ?? '').trim() !== '' && Number.isFinite(n) ? n : null; };
  for (const f of readdirSync(dir).filter((x) => /\.(mp4|mov|m4v|webm)$/i.test(x)).sort()) {
    const e = de[f.toLowerCase()] || {}, id = `pp-${f.replace(/\.[^.]+$/, '').toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`;
    const destino = join(asegurar(join(VIDEOS, 'propios')), `${id}.mp4`);
    // (a H.264 sin tocar el tamaño, la duración ni el momento de cada fotograma; ffmpeg lo endereza si el móvil lo guardó girado)
    if (!hecho(destino)) ffmpeg(['-i', join(dir, f), '-an', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', '-fps_mode', 'passthrough', '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2', '-movflags', '+faststart', destino]);
    const nombre = String(e.ejercicio || '').trim() || null, reps = num(e.reps);
    videos.push({ id, archivo: `propios/${id}.mp4`, fuente: 'propios', url: null, autor: 'vídeo propio', licencia: 'propio: no se redistribuye', original: `propios/${f}`, recorte: null,
      ejercicio: nombre, ejercicio_app: nombre ? { nombre, grupos_musculares: [], tipo: [] } : null, etiqueta_fuente: null, ...datos(destino), serie: null, vista: String(e.vista || '').trim() || null, vista_origen: e.vista ? 'etiqueta de quien lo grabó' : null,
      reps: { completas: reps, incompletas: null, origen: reps != null ? 'etiqueta de quien lo grabó' : null }, barra: null, kg: num(e.kg), rpe: num(e.rpe), rir: num(e.rir), atleta: 'propio', pareja: String(e.pareja || '').trim() || null, nota: String(e.nota || '').trim() || null, velocidad_fiable: true });
  }
  console.log(`· Propios: ${videos.filter((v) => v.fuente === 'propios').length} vídeos (solo en local/)`);
}

const solo = arg.solo ? String(arg.solo).split(',') : null;
const previo = leerJson(RUTA_MANIFIESTO)?.videos || [];
// ---------------------------------------------------------------- DVIDS: competiciones de powerlifting en dominio público (anotaciones/dvids.json)
// Cada entrada es una toma continua de un montaje (scripts/bajar-dvids.sh las separa de corte a corte, sin tocar el ritmo).
function dvids() {
  const lista = leerJson(join(ANOTACIONES, 'dvids.json'))?.videos || [];
  for (const c of lista) {
    const orig = join(ORIGINALES, 'dvids', 'tomas', `${c.id}.mp4`); if (!existsSync(orig)) { console.log(`· DVIDS: falta tomas/${c.id}.mp4`); continue; }
    const destino = join(asegurar(join(VIDEOS, c.carpeta)), `${c.id}.mp4`);
    if (!hecho(destino)) copiar(orig, destino);
    videos.push({ id: c.id, archivo: `${c.carpeta}/${c.id}.mp4`, fuente: 'dvids', url: c.url, autor: c.autor, licencia: 'Dominio público (obra del Gobierno de EE. UU.)', original: `dvids/${c.video}.mp4`, recorte: c.corte ? { ini: c.corte[0], fin: c.corte[1], nota: 'toma continua del montaje, de corte a corte' } : null,
      ejercicio: c.ejercicio, ejercicio_app: c.ejercicio_app, etiqueta_fuente: null, ...datos(destino), serie: null, vista: c.vista ?? null, vista_origen: c.vista ? 'anotado mirando el vídeo' : null,
      reps: { completas: null, incompletas: null, origen: null }, barra: c.barra ?? true, kg: null, rpe: null, rir: null, atleta: c.atleta || c.id, nota: c.nota || null, velocidad_fiable: false });
  }
  if (lista.length) console.log(`· DVIDS: ${videos.filter((v) => v.fuente === 'dvids').length} tomas`);
}

const PARTES = [['mmfit', mmfit, 'mm-fit'], ['cj', cj, 'mm-cleanjerk'], ['lp', lp, 'landmine'], ['commons', commons, 'commons'], ['mydeadlift', mydeadlift, 'mydeadlift'], ['multivista', multivista, 'multivista'], ['mixkit', mixkit, 'mixkit'], ['dvids', dvids, 'dvids'], ['propios', propios, 'propios']];
for (const [k, f, clave] of PARTES) {
  if (!solo || solo.includes(k)) f();
  else videos.push(...previo.filter((v) => v.fuente === clave));
}
videos.sort((a, b) => a.id.localeCompare(b.id));
escribirJson(RUTA_MANIFIESTO, { hecho: new Date().toISOString(), videos });

// ---------------------------------------------------------------- el manifiesto completo, con las anotaciones a mano
// anotaciones/*.json: { anotador, metodo, videos: { <id>: { vista, reps, reps_t, preparacion, disco, limitaciones, dudosa, … } } }
const notas = {};
// (local/anotaciones/: las de los vídeos propios, que no van a Git)
for (const dir of [ANOTACIONES, join(BANCO, 'local', 'anotaciones')]) if (existsSync(dir)) for (const f of readdirSync(dir).filter((x) => x.endsWith('.json') && x !== 'commons.json' && x !== 'mixkit.json' && x !== 'dvids.json').sort()) {
  const j = leerJson(join(dir, f));
  for (const [id, a] of Object.entries(j.videos || {})) notas[id] = { ...(notas[id] || {}), ...a, anotado_en: [...(notas[id]?.anotado_en || []), f] };
}
const esNum = (x) => typeof x === 'number' && Number.isFinite(x);
// dónde empieza y acaba la serie, cuando no lo dice la fuente y está anotado a ojo (para saber qué se cuenta antes y después)
let conSerie = 0;
for (const v of videos) { const z = notas[v.id]?.serie; if (!v.serie && z && esNum(z.ini) && esNum(z.fin)) { v.serie = { ini: z.ini, fin: z.fin, origen: 'anotación visual' }; conSerie++; } }
if (conSerie) escribirJson(RUTA_MANIFIESTO, { hecho: new Date().toISOString(), videos });
const completo = videos.filter((v) => v.fuente !== 'propios').map((v) => {
  const a = notas[v.id] || {};
  // el disco, fotograma a fotograma (anotaciones/disco.json): si lo lleva la barra, cómo se ve y dónde está en cada momento anotado
  const fts = a.fotogramas || null, conDisco = fts ? fts.filter((p) => p.disco?.presente) : [];
  const disco = fts ? { visible: conDisco[0]?.disco.visible ?? null, posiciones: conDisco.filter((p) => esNum(p.disco.x)).map((p) => ({ t: p.t, x: p.disco.x, y: p.disco.y, r: p.disco.r })), otros_objetos_redondos: [...new Set(fts.flatMap((p) => (p.otros || []).map((o) => o.que)))], nota: a.nota ?? null } : null;
  return {
    id: v.id, archivo: `local/videos/${v.archivo}`, fuente: v.fuente, url: v.url, autor: v.autor, licencia: v.licencia, original: v.original, recorte_del_original: v.recorte,
    ejercicio: v.ejercicio, vista: a.vista ?? v.vista ?? null, vista_origen: a.vista ? 'anotación visual' : v.vista_origen ?? null, resolucion: `${v.w}x${v.h}`, fps: v.fps, duracion_s: v.dur,
    reps_completas: a.reps?.completas ?? v.reps.completas, reps_incompletas: a.reps?.incompletas ?? v.reps.incompletas, reps_origen: a.reps?.origen ?? v.reps.origen,
    serie_ini_s: v.serie?.ini ?? null, serie_fin_s: v.serie?.fin ?? null,
    reps_t: a.reps_t ?? (v.levantamientos ? v.levantamientos.map((l) => [l.first_pull, l.descend]) : null), reps_t_origen: a.reps_t ? 'anotación visual' : v.levantamientos ? 'marcas del conjunto: del despegue (first_pull) a empezar a bajar la barra (descend)' : null,
    preparacion: a.preparacion ?? null,
    barra_con_discos: fts ? conDisco.length > 0 : v.barra === false ? false : null, barra_origen: fts ? 'anotación visual' : v.barra === false ? 'descripción del conjunto (sin barra)' : null, disco,
    repeticiones_comprobadas_a_ojo: a.reps_comprobadas ?? null,
    kg: v.kg, rpe: v.rpe, rir: v.rir, atleta: v.atleta, pareja: v.pareja ?? null,
    limitaciones: a.limitaciones ?? FUENTES[v.fuente]?.limitaciones ?? null,
    dudosa: [a.dudosa, a.vista_dudosa && `vista: ${a.vista_dudosa}`, ...(fts || []).map((p) => p.dudosa)].filter(Boolean).join('; ') || null, anotado_en: a.anotado_en ?? null,
  };
});
escribirJson(join(BANCO, 'manifiesto.json'), { nota: 'Lo escribe scripts/preparar.mjs con lo que dice cada fuente y las anotaciones de anotaciones/*.json. Los vídeos están en local/ (no se suben).', videos: completo });
writeFileSync(join(BANCO, 'manifiesto.csv'), aCsv(completo, Object.keys(completo[0] || { id: 1 })));
console.log(`${videos.length} vídeos en local/manifiesto.json · manifiesto.json y manifiesto.csv actualizados`);
