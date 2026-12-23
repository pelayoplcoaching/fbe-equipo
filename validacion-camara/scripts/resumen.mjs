#!/usr/bin/env node
// Las tablas del informe, sacadas de local/resultados/*.json (lo que dejan probar-contador, probar-disco y probar-seguidor).
//   node validacion-camara/scripts/resumen.mjs
import { join } from 'node:path';
import { readdirSync } from 'node:fs';
import { RESULTADOS, leerJson, pct, r2, media } from './lib/comun.mjs';

// En el multivista, las personas 023 a 025 están grabadas en una casa contra una pared lisa; el resto, en un gimnasio (ver fuentes.json)
const EN_CASA = new Set(['023', '024', '025']);
const sitio = (f) => (f.fuente !== 'multivista' ? f.fuente : EN_CASA.has(f.id.slice(3, 6)) ? 'multivista · en una casa' : 'multivista · en gimnasio');
const cuenta = (l, f) => { const c = {}; for (const x of l) { const k = f(x); c[k] = (c[k] || 0) + 1; } return c; };
const fila = (...c) => console.log(`| ${c.join(' | ')} |`);
const de = (n, t) => `${n}/${t}${t ? ` (${pct(n, t)} %)` : ''}`;

// ---------------------------------------------------------------- contador
const C = leerJson(join(RESULTADOS, 'contador.json'))?.filas || [];
if (C.length) {
  console.log(`\n## Contador · ${C.length} series\n`);
  fila('Ejercicio', 'Series', 'Exactas', '±1', 'Error medio', 'Sesgo', 'Peor', 'Solo la serie: exactas', 'Experimental: exactas', 'Cuenta antes / después de la serie');
  const g = Object.groupBy(C, (f) => `${f.fuente} · ${f.ejercicio}`);
  const res = (l, campo) => { const e = l.map((f) => f[campo]); return { ex: e.filter((x) => x === 0).length, u1: e.filter((x) => Math.abs(x) <= 1).length, mae: r2(media(e.map(Math.abs))), sesgo: r2(media(e)), peor: e.reduce((m, x) => (Math.abs(x) > Math.abs(m) ? x : m), 0) }; };
  for (const [k, l] of [...Object.entries(g), ['TODO', C]]) {
    const a = res(l, 'error'), s = res(l, 'error_solo_la_serie'), x = res(l, 'error_experimental');
    fila(k, l.length, de(a.ex, l.length), de(a.u1, l.length), a.mae, a.sesgo, a.peor, de(s.ex, l.length), de(x.ex, l.length), `${l.filter((f) => f.antes_de_la_serie > 0).length} / ${l.filter((f) => f.despues_de_la_serie > 0).length}`);
  }
  console.log('\nPor vista anotada (todas las fuentes):');
  for (const [k, l] of Object.entries(Object.groupBy(C, (f) => f.vista_anotada || 'sin anotar'))) { const a = res(l, 'error'); console.log(`- ${k}: ${l.length} series, exactas ${de(a.ex, l.length)}, ±1 ${de(a.u1, l.length)}, error medio ${a.mae}`); }
  console.log('\nVista que dice la app (vistaDe) frente a la anotada:', JSON.stringify(cuenta(C.filter((f) => f.vista_anotada), (f) => `${f.vista_anotada}→${f.vista_app}`)));
  const val = C.filter((f) => f.grupo === 'validación' && f.fuente === 'mm-fit'), aj = C.filter((f) => f.grupo === 'ajuste');
  for (const [n, l] of [['ajuste (w16, w17)', aj], ['validación (w18-w20)', val]]) {
    const cambia = l.filter((f) => f.error !== f.error_experimental), a = res(l, 'error'), x = res(l, 'error_experimental');
    console.log(`Experimental, MM-Fit ${n}: ${l.length} series; cambia en ${cambia.length} (mejora ${cambia.filter((f) => Math.abs(f.error_experimental) < Math.abs(f.error)).length}, empeora ${cambia.filter((f) => Math.abs(f.error_experimental) > Math.abs(f.error)).length}); exactas ${de(a.ex, l.length)} → ${de(x.ex, l.length)}; error medio ${a.mae} → ${x.mae}`);
    for (const [k, ll] of Object.entries(Object.groupBy(cambia, (f) => f.ejercicio))) { const a2 = res(ll, 'error'), x2 = res(ll, 'error_experimental'); console.log(`   · ${k}: ${ll.length} series cambian; error medio ${a2.mae} → ${x2.mae}; exactas ${a2.ex} → ${x2.ex}`); }
  }
  const fl = C.filter((f) => /flexiones/.test(f.ejercicio));
  for (const [n, l] of Object.entries(Object.groupBy(fl, (f) => f.grupo))) { const a = res(l, 'error'), x = res(l, 'error_experimental'); console.log(`Flexiones (${n}): ${l.length} series; exactas ${de(a.ex, l.length)} → ${de(x.ex, l.length)}; ±1 ${de(a.u1, l.length)} → ${de(x.u1, l.length)}; error medio ${a.mae} → ${x.mae}`); }
  const cj = C.filter((f) => f.fuente === 'mm-cleanjerk');
  if (cj.length) console.log('Dos tiempos, cuántas cuenta por levantamiento:', JSON.stringify(cuenta(cj.flatMap((f) => f.por_levantamiento || []), (x) => x)), '· por vista:', JSON.stringify(Object.fromEntries(Object.entries(Object.groupBy(cj, (f) => f.vista_anotada)).map(([k, l]) => [k, `${l.filter((f) => f.error === 0).length}/${l.length} exactas`]))));
  console.log('En pantalla ya marcaba algo al empezar la serie:', de(C.filter((f) => f.marcaba_al_empezar > 0).length, C.length), '· el número bajó alguna vez en pantalla:', de(C.filter((f) => f.bajadas_en_pantalla > 0).length, C.length));
}

// ---------------------------------------------------------------- detector de disco
const D = leerJson(join(RESULTADOS, 'disco.json'))?.filas || [];
if (D.length) {
  console.log(`\n## Detector de disco · ${D.length} fotogramas de ${new Set(D.map((f) => f.id)).size} vídeos\n`);
  const clase = (f) => (!f.disco_presente ? (f.fuente === 'mm-fit' ? 'E · sin barra (MM-Fit)' : f.fuente === 'multivista' ? (EN_CASA.has(f.id.slice(3, 6)) ? 'F2 · en una casa, sin barra (multivista)' : 'F1 · gimnasio real sin barra (multivista)') : f.fuente === 'mixkit' ? 'G · clips de gimnasio sin disco a la vista (Mixkit)' : 'D · barra sin discos a la vista') : f.disco_visible === 'circular' ? 'A · disco de la barra, redondo' : f.disco_visible === 'canto' ? 'C · disco de canto (vista frontal)' : 'B · disco girado u oblicuo');
  const tipo = (j) => (j == null ? null : /^acierta|lo señala/.test(j) ? 'bien' : /se calla|no lo ve/.test(j) ? 'calla' : /se inventa/.test(j) ? 'inventa' : 'otra');
  fila('Caso', 'Fotogramas (vídeos)', 'Web: lo marca bien', 'Web: marca otra cosa / se inventa', 'Web: no dice nada', 'Con «vuelta» ≥ 0,85: bien', '≥ 0,85: otra cosa / inventa', 'Con cuerpo: bien', 'Con cuerpo: otra / inventa');
  for (const [k, l] of Object.entries(Object.groupBy(D, clase)).sort()) {
    const w = cuenta(l, (f) => tipo(f.web_juicio)), b = cuenta(l, (f) => tipo(f.barrido?.['0.85']?.web)), lc = l.filter((f) => f.cuerpo_juicio != null), c = cuenta(lc, (f) => tipo(f.cuerpo_juicio));
    const n = l.length, mal = (x) => (x.otra || 0) + (x.inventa || 0);
    fila(k, `${n} (${new Set(l.map((f) => f.id)).size})`, de(w.bien || 0, n), de(mal(w), n), de(w.calla || 0, n), de(b.bien || 0, n), de(mal(b), n), lc.length ? de(c.bien || 0, lc.length) : '—', lc.length ? de(mal(c), lc.length) : '—');
  }
  console.log('\nBarrido del umbral «vuelta» (web):');
  for (const u of ['app', '0.67', '0.75', '0.8', '0.85', '0.9', '0.95']) {
    const j = (f) => tipo(u === 'app' ? f.web_juicio : f.barrido?.[u]?.web);
    const con = D.filter((f) => f.disco_presente && f.disco_visible !== 'canto'), sin = D.filter((f) => !f.disco_presente);
    const ok = con.filter((f) => j(f) === 'bien').length, fp = sin.filter((f) => j(f) === 'inventa').length, otra = D.filter((f) => f.disco_presente && j(f) === 'otra').length;
    console.log(`- ${u === 'app' ? 'el de la app' : u}: disco visible marcado bien ${de(ok, con.length)} · se inventa en ${de(fp, sin.length)} sin disco · precisión ${pct(ok, ok + fp + otra)} %`);
  }
  const inv = D.filter((f) => /se inventa/.test(f.web_juicio || ''));
  console.log('\nDónde cae lo inventado (web):', JSON.stringify(Object.fromEntries(Object.entries(Object.groupBy(inv, (f) => f.fuente)).map(([k, l]) => [k, cuenta(l, (f) => (f.web_juicio !== 'se inventa un disco' ? f.web_juicio.replace('se inventa: ', 'objeto anotado: ') : f.web_donde || 'sin puntos del cuerpo'))]))));
  const v0 = Object.values(Object.groupBy(D.filter((f) => f.disco_presente && f.disco_visible !== 'canto'), (f) => f.id)).map((l) => l.sort((a, b) => a.t - b.t)[0]);
  console.log('Por vídeo, en el primer fotograma útil (lo que haría la app al abrir el análisis):', JSON.stringify(cuenta(v0, (f) => f.web_juicio)));
}

// ---------------------------------------------------------------- disco, en todos los fotogramas de lo que no tiene barra
// Lo que deja «probar-disco.mjs --cada=<s>» (entero o repartido con --parte): ahí cualquier círculo que proponga es inventado.
const T = readdirSync(RESULTADOS).filter((n) => /^disco-todo-el-video(-.+)?\.json$/.test(n)).flatMap((n) => leerJson(join(RESULTADOS, n))?.filas || []);
if (T.length) {
  const inv = (j) => /se inventa/.test(j || '');
  console.log(`\n## Disco en todo el vídeo, donde no hay barra · ${T.length} fotogramas de ${new Set(T.map((f) => f.id)).size} vídeos\n`);
  fila('Fuente', 'Vídeos', 'Fotogramas', 'Propone un círculo (el de la app)', 'Vídeos en los que propone alguna vez', 'Con «vuelta» ≥ 0,67', '≥ 0,8', '≥ 0,9');
  for (const [k, l] of [...Object.entries(Object.groupBy(T, sitio)).sort(), ['TODO', T]]) {
    const vid = Object.values(Object.groupBy(l, (f) => f.id)), u = (x) => de(l.filter((f) => inv(f.barrido?.[x]?.web)).length, l.length);
    fila(k, vid.length, l.length, de(l.filter((f) => inv(f.web_juicio)).length, l.length), de(vid.filter((ll) => ll.some((f) => inv(f.web_juicio))).length, vid.length), u('0.67'), u('0.8'), u('0.9'));
  }
  const porVideo = Object.values(Object.groupBy(T, (f) => f.id)).map((l) => l.filter((f) => inv(f.web_juicio)).length / l.length).filter((x) => x > 0);
  console.log(`En los vídeos en que propone alguna vez, lo hace en el ${r2(100 * media(porVideo))} % de sus fotogramas de media; en ${porVideo.filter((x) => x >= 0.5).length} vídeos, en la mitad o más.`);
}

// ---------------------------------------------------------------- seguidor
const S = (leerJson(join(RESULTADOS, 'seguidor.json'))?.filas || []).filter((f) => !f.error);
if (S.length) {
  console.log(`\n## Seguidor · ${S.length} trayectorias de ${new Set(S.map((f) => f.id)).size} vídeos\n`);
  const grupo = (f) => {
    const src = f.fuente === 'mm-cleanjerk' ? `dos tiempos, ${f.vista}` : f.fuente === 'commons' ? 'sentadilla y banca (Commons)' : f.fuente === 'landmine' ? 'press landmine' : f.fuente === 'mydeadlift' ? 'peso muerto en gimnasio real (MyDeadlift)' : f.fuente === 'multivista' ? 'gimnasio real sin barra (multivista)' : f.fuente === 'mixkit' ? 'clips de gimnasio (Mixkit)' : f.fuente === 'propios' ? 'vídeos propios' : 'sin barra (MM-Fit)';
    if (f.modo === 'tocado') return `tocado · ${src}${f.sobre === 'barra' ? ' · sobre la barra (sin disco)' : ''}`;
    return `auto · ${src} · detector: ${/^acierta|lo señala/.test(f.detector || '') ? 'disco real' : 'disco inventado u otra cosa'}`;
  };
  fila('Grupo', 'Trayectorias', 'Sin perderse', 'Seguido (mediana)', 'Seguido menos de 5 s', 'Control posterior: sigue encima', 'Da alguna repetición', 'Da 3 o más', 'Repeticiones = referencia');
  for (const [k, l] of Object.entries(Object.groupBy(S, grupo)).sort()) {
    const m = l.map((f) => f.seguido_pct).sort((a, b) => a - b), ctl = l.filter((f) => f.sigue_encima != null), ref = l.filter((f) => f.reps_verdad != null);
    fila(k, l.length, de(l.filter((f) => f.perdida_en == null).length, l.length), `${m[Math.floor((m.length - 1) / 2)]} %`, de(l.filter((f) => f.perdida_en != null && f.seguido_s < 5).length, l.length),
      ctl.length ? de(ctl.filter((f) => f.sigue_encima).length, ctl.length) : '—', de(l.filter((f) => f.reps > 0).length, l.length), de(l.filter((f) => f.reps >= 3).length, l.length), ref.length ? de(ref.filter((f) => f.reps === f.reps_verdad).length, ref.length) : '—');
  }
}
