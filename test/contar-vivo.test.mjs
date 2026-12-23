// (21/12/2026) Contar las repeticiones mientras se graba (logica/contar-vivo.js), con series de mentira: distinto ritmo, pausas,
// colocarse y soltar la barra, ruido y fotogramas sin ver
import { crearContador } from '../web/src/logica/contar-vivo.js';
let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
let sem = 7; const azar = () => { sem = (sem * 16807) % 2147483647; return sem / 2147483647 - 0.5; };
// y(t) de una serie: reps con su bajada, pausa, subida y descanso arriba. abajo: empieza abajo (peso muerto)
function serie({ n = 6, baja = 1.4, pausa = 0.3, sube = 1, arriba = 0.7, alto = 0.45, rom = 0.2, espera = 4, luego = 3, abajo = false, cansa = 0, paseo = 0 }) {
  const f = []; let t = 0, y = alto;
  const ir = (dur, a, b) => { const t0 = t; f.push([t0, t0 + dur, a, b]); t += dur; };
  if (paseo) { ir(espera / 2, alto - paseo, alto); ir(espera / 2, alto, alto); } else ir(espera, alto, alto);
  const top = alto, bot = alto + rom; const fines = [];
  if (abajo) { f.length = 0; t = 0; ir(espera, bot, bot); }
  for (let i = 0; i < n; i++) {
    const s = sube * (1 + cansa * i);
    if (abajo) { ir(s, bot, top); fines.push(t); ir(arriba, top, top); ir(baja, top, bot); ir(pausa, bot, bot); } else { ir(baja, top, bot); ir(pausa, bot, bot); ir(s, bot, top); fines.push(t); ir(arriba, top, top); }
  }
  y = abajo ? bot : top; ir(luego, y, y);
  const en = (x) => { const s = f.find(([a, b]) => x >= a && x < b) || f.at(-1); const k = Math.min(1, Math.max(0, (x - s[0]) / (s[1] - s[0]))); return s[2] + (s[3] - s[2]) * (0.5 - Math.cos(Math.PI * k) / 2); };
  return { en, dur: t, fines };
}
const kpDe = (y, { punto = 'cadera', ruido = 0.004, ve = true }) => {
  if (!ve) return null;
  const kp = Array.from({ length: 33 }, () => [0.5, 0.5, 0.1]);
  const pon = (i, x, yy) => { kp[i] = [x + azar() * ruido, yy + azar() * ruido, 0.9]; };
  for (const i of [11, 23, 25, 27, 15]) pon(i, 0.5, i === 11 ? 0.3 : i === 23 ? 0.5 : i === 25 ? 0.7 : i === 27 ? 0.9 : 0.4);
  if (punto === 'cadera') { pon(23, 0.5, y); pon(11, 0.5, y - 0.2); pon(15, 0.5, y - 0.18); } else if (punto === 'muneca') pon(15, 0.5, y); else pon(11, 0.5, y);
  return kp;
};
function correr(s, ej, { hz = 9, ruido, falta = 0, punto, experimental } = {}) {
  const c = crearContador({ ejercicio: ej, experimental }); const vio = []; let ultimo = 0;
  for (let t = 0; t < s.dur; t += 1 / hz + azar() * 0.02) { const r = c.poner(t, kpDe(s.en(t), { punto, ruido, ve: azar() + 0.5 >= falta })); if (r.n !== ultimo) { vio.push([t, r.n]); ultimo = r.n; } }
  return { vivo: ultimo, vio, fin: c.acabar(s.dur) };
}
const SQ = { nombre: 'Sentadilla trasera' }, PB = { nombre: 'Press banca' }, PM = { nombre: 'Peso muerto' }, DOM = { nombre: 'Dominadas pronas' };
const CASOS = [
  ['sentadilla normal', { n: 6 }, SQ, {}], ['sentadilla lenta con pausa', { n: 4, baja: 3, pausa: 2, sube: 1.6 }, SQ, {}], ['sentadilla rápida', { n: 12, baja: 0.7, pausa: 0.05, sube: 0.6, arriba: 0.2 }, SQ, {}],
  ['la última, muy lenta', { n: 5, cansa: 0.5 }, SQ, {}], ['un single', { n: 1 }, SQ, {}], ['banca', { n: 8, rom: 0.12, alto: 0.4 }, PB, { punto: 'muneca' }], ['peso muerto, desde abajo', { n: 5, abajo: true, rom: 0.22, alto: 0.45 }, PM, { punto: 'muneca' }],
  ['dominadas, bajando del todo', { n: 7, abajo: true, rom: 0.18, alto: 0.3 }, DOM, { punto: 'hombro' }], ['con mucho ruido', { n: 6 }, SQ, { ruido: 0.02 }], ['con uno de cada cinco fotogramas sin ver', { n: 6 }, SQ, { falta: 0.2 }],
  ['con el modelo lento (4 por segundo)', { n: 6 }, SQ, { hz: 4 }], ['colocándose antes (se acerca a la cámara)', { n: 6, paseo: 0.06, espera: 6 }, SQ, {}], ['diez con poco recorrido', { n: 10, rom: 0.07 }, PB, { punto: 'muneca' }],
];
for (const [t, op, ej, o] of CASOS) {
  const s = serie(op), r = correr(s, ej, { punto: 'cadera', ...o });
  check(r.vivo === op.n && r.fin.n === op.n, `${t}: ${op.n} (en directo ${r.vivo}, al acabar ${r.fin.n})`);
}
{
  const s = serie({ n: 6 }), r = correr(s, SQ, { punto: 'cadera' });
  const tarda = r.vio.map(([t], i) => t - s.fines[i]);
  check(tarda.length === 6 && tarda.every((x) => x > -0.45 && x < 0.5), `la cuenta sube al llegar arriba (de ${Math.min(...tarda).toFixed(2)} a ${Math.max(...tarda).toFixed(2)} s)`);
  check(r.fin.recorte && r.fin.recorte.desde > 1.5 && r.fin.recorte.desde < 4 && r.fin.recorte.hasta < s.dur - 0.5 && r.fin.recorte.hasta > s.fines.at(-1) + 1, `propone el recorte: de ${r.fin.recorte?.desde} a ${r.fin.recorte?.hasta} s de ${s.dur.toFixed(1)}`);
  check(r.fin.reps.length === 6 && r.fin.reps.every((x) => x.length === 3 && x[0] <= x[1] && x[1] < x[2]), 'y el momento de cada repetición');
}
const quieto = correr({ en: () => 0.5, dur: 12 }, SQ, { punto: 'cadera' });
check(quieto.vivo === 0 && quieto.fin.recorte === null, 'quieto no cuenta nada');
const nadie = crearContador({ ejercicio: SQ }); for (let i = 0; i < 30; i++) nadie.poner(i / 9, null);
check(nadie.acabar(4).n === 0 && nadie.poner(5, null).listo === false, 'sin nadie en la imagen, no dice nada');
check(correr(serie({ n: 5, rom: 0.15 }), { nombre: 'Prensa' }, { punto: 'cadera' }).vivo >= 4, 'un ejercicio que no es un básico: sigue lo que más se mueve');
const t0 = performance.now(); correr(serie({ n: 25, espera: 3 }), SQ, { punto: 'cadera', hz: 10 }); const ms = performance.now() - t0;
check(ms < 6000, `una serie de 25 (90 s) se calcula en ${Math.round(ms)} ms en total`);

// ---------------------------------------------------------------- (23/12/2026) modo experimental: manos quietas y cambios de postura
// De pie, se echa al suelo, hace la serie y se levanta: el hombro recorre mucho más al colocarse que en cada repetición
function conPostura(s, { de = 0.3, antes = 4, baja = 1.5, sube = 1.5, luego = 3 } = {}) {
  const y0 = s.en(0), y1 = s.en(s.dur), T = antes + baja;
  const suave = (a, b, k) => a + (b - a) * (0.5 - Math.cos(Math.PI * Math.min(1, Math.max(0, k))) / 2);
  const en = (x) => (x < antes ? de : x < T ? suave(de, y0, (x - antes) / baja) : x < T + s.dur ? s.en(x - T) : x < T + s.dur + sube ? suave(y1, de, (x - T - s.dur) / sube) : de);
  return { en, dur: T + s.dur + sube + luego, fin: T + s.dur };
}
const FLEX = { nombre: 'Flexiones' };
const flexiones = () => conPostura(serie({ n: 10, alto: 0.8, rom: 0.13, baja: 0.9, pausa: 0.1, sube: 0.8, arriba: 0.3, espera: 1, luego: 1 }));
sem = 11; const fl0 = correr(flexiones(), FLEX, { punto: 'hombro' });
sem = 11; const fl1 = correr(flexiones(), FLEX, { punto: 'hombro', experimental: true });
check(fl0.fin.n <= 1, `sin pedirlo, todo sigue como estaba: las flexiones se quedan en ${fl0.fin.n} (lo que se ha visto con vídeos reales)`);
check(fl1.fin.n === 10 && fl1.vivo === 10, `experimental: diez flexiones, echándose al suelo y levantándose después → ${fl1.fin.n} (${fl1.vivo} en pantalla)`);
const enLaSerie = fl1.vio.filter(([t]) => t <= flexiones().fin + 0.5).at(-1)?.[1] || 0;
check(enLaSerie >= 9, `experimental: las va contando durante la serie, no al levantarse (${enLaSerie} al acabar la décima)`);
check(fl1.fin.recorte && fl1.fin.recorte.desde >= 4 && fl1.fin.recorte.hasta <= flexiones().dur - 2, 'experimental: el recorte propuesto deja fuera el rato de pie de antes y el de después');
let iguales = 0;   // (en el peso muerto, moviendo el cuerpo entero: ahí se sigue el hombro)
for (const [, a, ej, o] of CASOS) { sem = 5; const x = correr(serie(a), ej, o); sem = 5; const y = correr(serie(a), ej, { ...o, ...(ej === PM ? { punto: 'cadera' } : {}), experimental: true }); if (x.fin.n === y.fin.n && x.vivo === y.vivo) iguales++; }
check(iguales === CASOS.length, `experimental: los ${CASOS.length} casos de siempre dan lo mismo (${iguales})`);
// un doble pesado con la persona moviéndose un poco antes: no se inventa una serie donde no la hay
const doble = serie({ n: 2, baja: 2, pausa: 0.4, sube: 2.2, arriba: 1.5, rom: 0.25, espera: 1, luego: 3 });
const inquieto = { dur: doble.dur + 9, en: (x) => (x < 9 ? 0.45 + 0.012 * Math.sin(x * 4) : doble.en(x - 9)) };
sem = 3; const d0 = correr(inquieto, SQ, {}); sem = 3; const d1 = correr(inquieto, SQ, { experimental: true });
check(d0.fin.n === 2 && d1.fin.n === 2, `experimental: un doble pesado, moviéndose un poco antes, sigue siendo ${d1.fin.n}`);
// (23/12/2026, Pelayo) la cámara cuenta con el modo experimental en todos los ejercicios y con los demás ajustes apagados
{ const cam = (await import('node:fs')).readFileSync(new URL('../web/src/ui/tecnica/analisis/contar-camara.js', import.meta.url), 'utf8');
  check(/crearContador\(\{ ejercicio, experimental: true \}\)/.test(cam) && !/esperarSerie|finCompleto|dosMunecas/.test(cam), 'la cámara enciende el modo experimental en todos los ejercicios, y nada más'); }
// ---------------------------------------------------------------- (23/12/2026) ajustes de las correcciones 3, 6 y 7 (apagados si no se piden)
const AJUSTES = ['esperarSerie', 'finCompleto', 'dosMunecas'];
function correrCon(s, ej, ajustes, { hz = 9, punto, kp = null, hasta = s.dur } = {}) {
  const c = crearContador({ ejercicio: ej, ...ajustes }); const vio = []; let ultimo = 0;
  for (let t = 0; t < hasta; t += 1 / hz + azar() * 0.02) { const r = c.poner(t, kp ? kp(t) : kpDe(s.en(t), { punto })); if (r.n !== ultimo) { vio.push([t, r.n]); ultimo = r.n; } }
  return { vivo: ultimo, vio, fin: c.acabar(hasta) };
}
// (los casos de siempre: cada ajuste, solo, da el mismo recuento al parar; esperarSerie no cambia tampoco el de la pantalla salvo en el single)
for (const a of AJUSTES) {
  let iguales = 0, pantalla = 0;
  for (const [nombre, arg, ej, o] of CASOS) { sem = 5; const x = correr(serie(arg), ej, o); sem = 5; const c = crearContador({ ejercicio: ej, [a]: true }); let n = 0; const s = serie(arg);
    for (let t = 0; t < s.dur; t += 1 / (o.hz || 9) + azar() * 0.02) n = c.poner(t, kpDe(s.en(t), { punto: o.punto, ruido: o.ruido, ve: azar() + 0.5 >= (o.falta || 0) })).n;
    if (c.acabar(s.dur).n === x.fin.n) iguales++; if (n === x.vivo || (a === 'esperarSerie' && nombre === 'un single')) pantalla++; }
  check(iguales === CASOS.length && pantalla === CASOS.length, `${a}: los ${CASOS.length} casos de siempre dan lo mismo al parar (${iguales}) y en pantalla (${pantalla})`);
}
// esperarSerie: nada en pantalla con la primera; con la segunda, 2
sem = 4; const e1 = correrCon(serie({ n: 6 }), SQ, { esperarSerie: true });
check(e1.vio[0]?.[1] === 2 && e1.vivo === 6 && e1.fin.n === 6, `esperarSerie: el primer número que enseña es ${e1.vio[0]?.[1]} y acaba en ${e1.vivo}`);
sem = 4; const e2 = correrCon(serie({ n: 1 }), SQ, { esperarSerie: true });
check(e2.vivo === 0 && e2.fin.n === 1, `esperarSerie: un single no sale en pantalla mientras se graba (${e2.vivo}), pero al parar cuenta ${e2.fin.n}`);
// finCompleto: se para de grabar a media subida de la sexta
const seis = serie({ n: 6, luego: 3 }), corte = seis.fines[5] - 0.3;
sem = 6; const f0 = correrCon(seis, SQ, {}, { hasta: corte }); sem = 6; const f1 = correrCon(seis, SQ, { finCompleto: true }, { hasta: corte });
check(f0.fin.n === 6 && f1.fin.n === 5, `finCompleto: parar a media subida de la sexta → ${f1.fin.n} (sin el ajuste, ${f0.fin.n})`);
sem = 6; const f2 = correrCon(seis, SQ, { finCompleto: true });
check(f2.fin.n === 6, `finCompleto: parando después de acabar la sexta → ${f2.fin.n}`);
// dosMunecas: curl alterno (una muñeca y luego la otra) y curl con las dos a la vez
const CURL = { nombre: 'Curl de bíceps con mancuernas' };
const dosManos = (alterno) => (t) => {
  const kp = Array.from({ length: 33 }, () => [0.5, 0.5, 0.1]); const pon = (i, x, y) => { kp[i] = [x + azar() * 0.004, y + azar() * 0.004, 0.9]; };
  pon(11, 0.45, 0.3); pon(12, 0.55, 0.3); pon(23, 0.46, 0.55); pon(24, 0.54, 0.55); pon(25, 0.46, 0.72); pon(27, 0.46, 0.9);
  const ciclo = alterno ? 3 : 2, u = t - 3, k = u < 0 || u > 10 * ciclo ? -1 : (u % ciclo), sube = (x) => (x < 0 || x > 1.4 ? 0 : Math.sin((Math.PI * x) / 1.4));
  pon(15, 0.4, 0.6 - 0.25 * (k < 0 ? 0 : sube(k))); pon(16, 0.6, 0.6 - 0.25 * (k < 0 ? 0 : sube(alterno ? k - 1.5 : k)));
  return kp;
};
sem = 8; const c0 = correrCon({ dur: 36 }, CURL, {}, { kp: dosManos(true) }); sem = 8; const c1 = correrCon({ dur: 36 }, CURL, { dosMunecas: true }, { kp: dosManos(true) });
check(c1.fin.n === 20 && c0.fin.n < 20, `dosMunecas: diez curls alternos por brazo → ${c1.fin.n} (sin el ajuste, ${c0.fin.n})`);
sem = 8; const c2 = correrCon({ dur: 26 }, CURL, { dosMunecas: true }, { kp: dosManos(false) }); sem = 8; const c3 = correrCon({ dur: 26 }, CURL, {}, { kp: dosManos(false) });
check(c2.fin.n === 10 && c3.fin.n === 10, `dosMunecas: diez curls con las dos a la vez siguen siendo ${c2.fin.n}`);
// ---------------------------------------------------------------- (23/12/2026, tarde) peso muerto, rumano, remo y brazo, con el modo experimental
// Un cuerpo de verdad por alturas: hombros, caderas y muñecas en cada momento, con los trozos [segundos, hombro, muñeca izq., muñeca der.]
// (se va de uno a otro sin saltos). Abajo, los discos tapan las muñecas: tiemblan
const cuerpo = (trozos, { tiembla = false } = {}) => {
  const fin = []; let t = 0; for (const x of trozos) { t += x[0]; fin.push(t); }
  const en = (u, k) => { let i = fin.findIndex((f) => u < f); if (i < 0) i = trozos.length - 1; const a = trozos[Math.max(0, i - 1)][k] ?? trozos[Math.max(0, i - 1)][2], b = trozos[i][k] ?? trozos[i][2]; const q = Math.min(1, Math.max(0, (u - (fin[i] - trozos[i][0])) / trozos[i][0])); return a + (b - a) * (0.5 - 0.5 * Math.cos(Math.PI * q)); };
  return { dur: t, kp: (u) => { const k = Array.from({ length: 33 }, () => [0.5, 0.5, 0.1]); const pon = (i, x, y) => { k[i] = [x + azar() * 0.004, y + azar() * 0.004, 0.9]; }; const h = en(u, 1), iz = en(u, 2), de = en(u, 3), mal = tiembla && iz > 0.72 ? azar() * 0.16 : 0;
    pon(11, 0.48, h); pon(12, 0.52, h); pon(15, 0.47, iz + mal); pon(16, 0.53, de + mal); pon(23, 0.48, 0.52 + (h - 0.25) * 0.3); pon(24, 0.52, 0.52 + (h - 0.25) * 0.3); pon(25, 0.48, 0.7); pon(26, 0.52, 0.7); pon(27, 0.48, 0.9); pon(28, 0.52, 0.9); return k; } };
};
const EXP = { experimental: true };
const PMU = { nombre: 'Peso muerto', grupos_musculares: ['isquios'], tipo: ['multiarticular'] }, RUM = { nombre: 'Peso muerto rumano', grupos_musculares: ['isquios'], tipo: [] };
const PIE = [0.25, 0.52], ABAJO = [0.5, 0.8];
const tiron = [[1.2, ...PIE], [0.4, ...PIE], [1.3, ...ABAJO], [0.5, ...ABAJO]];
const pm = (n) => [[3, ...PIE], [1.2, ...ABAJO], [2, ...ABAJO], ...Array.from({ length: n }, () => tiron).flat(), [0.8, ...ABAJO], [1.1, ...PIE], [4, ...PIE]];
for (const [n, hz] of [[5, 9], [8, 4], [1, 9]]) {
  const x = cuerpo(pm(n), { tiembla: true });
  sem = 11; const y = correrCon({ dur: x.dur }, PMU, EXP, { kp: x.kp, hz }); sem = 11; const z = correrCon({ dur: x.dur }, PMU, {}, { kp: x.kp, hz });
  check(y.fin.n === n && y.vivo === n, `peso muerto: colocarse, ${n} y levantarse al final sin la barra, a ${hz} por segundo → ${y.fin.n} (en pantalla ${y.vivo}; el contador de antes, ${z.fin.n})`);
}
{ const x = cuerpo(pm(5), { tiembla: true }); sem = 11; const y = correrCon({ dur: x.dur }, PMU, EXP, { kp: x.kp });
  check(y.vio.every(([, n], i) => n === i + 1), `peso muerto: en pantalla va de uno en uno (${y.vio.map((v) => v[1]).join(' ')})`);
  const ultima = 6.2 + 5 * 3.4;
  check(y.fin.recorte && y.fin.recorte.hasta > ultima - 0.6 && y.fin.recorte.hasta < ultima + 2.2, `peso muerto: el recorte propuesto llega hasta dejar la barra (${y.fin.recorte?.hasta} s)`); }
{ // se para de grabar arriba, con la barra en las manos: la única se queda
  const x = cuerpo([[2, ...PIE], [1.2, ...ABAJO], [1.5, ...ABAJO], [1.4, ...PIE], [1, ...PIE]]); sem = 12; const y = correrCon({ dur: x.dur }, PMU, EXP, { kp: x.kp });
  check(y.fin.n === 1, `peso muerto: un single y se para arriba → ${y.fin.n}`); }
{ // rumano: cogerla del suelo y dejarla recorre el doble que las repeticiones
  const MEDIO = [0.37, 0.66], r = [[1.4, ...MEDIO], [0.2, ...MEDIO], [1.1, ...PIE], [0.4, ...PIE]];
  const x = cuerpo([[3, ...PIE], [1.2, ...ABAJO], [1.5, ...ABAJO], [1.3, ...PIE], [3, ...PIE], ...Array.from({ length: 6 }, () => r).flat(), [2, ...PIE], [1.2, ...ABAJO], [0.6, ...ABAJO], [1.1, ...PIE], [3, ...PIE]]);
  sem = 13; const y = correrCon({ dur: x.dur }, RUM, EXP, { kp: x.kp }); sem = 13; const z = correrCon({ dur: x.dur }, RUM, {}, { kp: x.kp });
  check(y.fin.n === 6 && z.fin.n > 6, `rumano: seis, cogiéndola del suelo y dejándola → ${y.fin.n} (el contador de antes, ${z.fin.n})`); }
{ // brazo: agacharse a por las mancuernas, diez curls con las dos y agacharse a dejarlas
  const c = [[0.9, 0.25, 0.32], [0.2, 0.25, 0.32], [1.1, ...PIE], [0.2, ...PIE]];
  const de = (l) => cuerpo([[2, ...PIE], [1, ...ABAJO], [0.6, ...ABAJO], [1, ...PIE], [2, ...PIE], ...l, [1.5, ...PIE], [1, ...ABAJO], [0.6, ...ABAJO], [1, ...PIE], [2, ...PIE]]);
  const x = de(Array.from({ length: 10 }, () => c).flat()); sem = 14; const y = correrCon({ dur: x.dur }, CURL, EXP, { kp: x.kp });
  check(y.fin.n === 10 && y.vivo === 10, `curl: agacharse a por las mancuernas y a dejarlas no cuenta: diez → ${y.fin.n}`);
  const a = [[0.8, 0.25, 0.32, 0.52], [0.8, ...PIE, 0.52], [0.8, 0.25, 0.52, 0.32], [0.8, ...PIE, 0.52]];
  const w = de(Array.from({ length: 6 }, () => a).flat()); sem = 15; const v = correrCon({ dur: w.dur }, CURL, EXP, { kp: w.kp });
  check(v.fin.n === 12, `curl alterno: seis por brazo, con las mancuernas en el suelo → ${v.fin.n}`);
  const REMO = { nombre: 'Remo con mancuernas', grupos_musculares: ['espalda'], tipo: [] }, INC = [0.42, 0.76], T = [0.42, 0.55];
  const q = cuerpo([[2, ...PIE], [1, ...ABAJO], [0.8, ...ABAJO], [0.8, ...INC], [0.8, ...INC], ...Array.from({ length: 8 }, () => [[0.8, ...T], [0.2, ...T], [1, ...INC], [0.3, ...INC]]).flat(), [0.8, ...ABAJO], [0.6, ...ABAJO], [1.1, ...PIE], [3, ...PIE]]);
  sem = 16; const e = correrCon({ dur: q.dur }, REMO, EXP, { kp: q.kp }); check(e.fin.n === 8, `remo: ocho inclinado, cogiendo y dejando el peso → ${e.fin.n}`); }
// ---------------------------------------------------------------- (23/12/2026, noche) coger y dejar el peso: las manos van al suelo y en la serie no
{ const ALTO = [0.25, 0.3], HONDO = [0.52, 0.57], COGE = [0.52, 0.8], k = [[1.2, ...HONDO], [0.2, ...HONDO], [1.1, ...ALTO], [0.4, ...ALTO]];
  const de = (n, coge) => cuerpo([[2, ...PIE], ...(coge ? [[1.1, ...COGE], [0.8, ...COGE], [1.1, ...ALTO]] : [[1, ...ALTO]]), [3, ...ALTO], ...Array.from({ length: n }, () => k).flat(), [1, ...ALTO], ...(coge ? [[1.1, ...COGE], [0.6, ...COGE], [1.1, ...PIE]] : []), [2, ...PIE]]);
  const GOB = { nombre: 'Sentadilla goblet', grupos_musculares: ['cuadriceps'], tipo: ['multiarticular'] };
  const x = de(7, true); sem = 17; const y = correrCon({ dur: x.dur }, GOB, EXP, { kp: x.kp }); sem = 17; const z = correrCon({ dur: x.dur }, GOB, {}, { kp: x.kp });
  check(y.fin.n === 7 && z.fin.n === 9, `sentadilla goblet: siete, cogiendo la pesa del suelo y dejándola → ${y.fin.n} (el contador de antes, ${z.fin.n})`);
  const w = de(7, false); sem = 17; const v = correrCon({ dur: w.dur }, GOB, EXP, { kp: w.kp }); check(v.fin.n === 7, `sentadilla goblet: siete, con la pesa ya en las manos → ${v.fin.n}`);
  const u = de(2, true); sem = 17; const q = correrCon({ dur: u.dur }, GOB, EXP, { kp: u.kp }); check(q.fin.n >= 2, `sentadilla goblet: con solo dos, nunca de menos → ${q.fin.n}`); }
{ // sin peso, con las manos colgando: bajan con el cuerpo, pero en todas igual; no se quita ninguna
  const k = [[1.2, 0.5, 0.78], [0.2, 0.5, 0.78], [1.1, ...PIE], [0.3, ...PIE]], x = cuerpo([[3, ...PIE], ...Array.from({ length: 8 }, () => k).flat(), [3, ...PIE]]);
  sem = 18; const y = correrCon({ dur: x.dur }, SQ, EXP, { kp: x.kp }); check(y.fin.n === 8, `sentadilla sin peso, tocando el suelo en todas: ocho → ${y.fin.n}`); }
{ // peso muerto a una pierna: la cadera casi no se mueve; se sigue el hombro. Y el rumano que se para de grabar arriba no pierde la última
  const MEDIO = [0.42, 0.66], k = [[1.4, ...MEDIO], [0.2, ...MEDIO], [1.2, ...PIE], [0.6, ...PIE]];
  const x = cuerpo([[2, ...PIE], [1.2, 0.52, 0.82], [0.8, 0.52, 0.82], [1.2, ...PIE], [3, ...PIE], ...Array.from({ length: 5 }, () => k).flat(), [1, ...PIE]]);
  for (const [e, n] of [[{ nombre: 'Peso muerto a una pierna', grupos_musculares: ['isquios'], tipo: [] }, 'peso muerto a una pierna'], [RUM, 'rumano, acabando de pie']]) { sem = 19; const y = correrCon({ dur: x.dur }, e, EXP, { kp: x.kp }); check(y.fin.n === 5, `${n}: cinco, cogiendo el peso del suelo → ${y.fin.n}`); } }
{ // zancada con mancuernas: las manos llegan casi al suelo en cada una; al cogerlas se dobla el tronco y en la zancada va erguido
  const ZAN = { nombre: 'Zancadas hacia atrás con mancuernas', grupos_musculares: ['cuadriceps'], tipo: [] };
  const zancada = (coge) => { const dur = 8 + 6 * 3 + 2; return { dur, kp: (t) => { const k = Array.from({ length: 33 }, () => [0.5, 0.5, 0.1]), pon = (i, x, y) => { k[i] = [x + azar() * 0.004, y + azar() * 0.004, 0.9]; };
    const onda = (u, d) => (u < 0 || u > d ? 0 : Math.sin((Math.PI * u) / d) ** 2), z = t < 8 ? 0 : onda((t - 8) % 3, 2.4) * (t < 26 ? 1 : 0), g = coge ? onda(t - 2, 3) : 0;
    for (const d of [0, 1]) { pon(11 + d, 0.48, 0.25 + 0.2 * z + 0.3 * g); pon(23 + d, 0.48, 0.5 + 0.18 * z + 0.12 * g); pon(15 + d, 0.47, 0.52 + 0.24 * z + 0.24 * g); pon(25 + d, 0.48, 0.7); pon(27 + d, 0.48, 0.92); } return k; } }; };
  for (const coge of [true, false]) { const x = zancada(coge); sem = 21; const y = correrCon({ dur: x.dur }, ZAN, EXP, { kp: x.kp }); check(y.fin.n === 6, `zancada con mancuernas: seis, ${coge ? 'cogiéndolas del suelo' : 'con ellas ya en las manos'} → ${y.fin.n}`); } }
{ // hip thrust, puente y press francés tumbado (nombres de la biblioteca): no se les aplica nada de lo de estar de pie
  const tumbado = (n, mueve) => { const dur = 5 + n * 2.6 + 4, sube = (t) => { const u = t - 5, i = Math.floor(u / 2.6); if (u < 0 || i >= n) return 0; const q = (u - i * 2.6) / 2.6; return q < 0.8 ? Math.sin((Math.PI * q) / 0.8) ** 2 : 0; };
    return { dur, kp: (t) => { const k = Array.from({ length: 33 }, () => [0.5, 0.5, 0.1]), pon = (i, x, y) => { k[i] = [x + azar() * 0.004, y + azar() * 0.004, 0.9]; }, q = sube(t), ca = mueve === 'cadera' ? 0.72 - 0.17 * q : 0.6, mu = mueve === 'cadera' ? ca - 0.03 : 0.57 - 0.24 * q;
      for (const d of [0, 1]) { pon(11 + d, 0.3, 0.58); pon(15 + d, mueve === 'cadera' ? 0.5 : 0.28, mu); pon(23 + d, 0.5, ca); pon(25 + d, 0.68, 0.55); pon(27 + d, 0.68, 0.85); } return k; } }; };
  for (const [nombre, mueve] of [['Hip thrust', 'cadera'], ['Hip thrust unilateral con barra', 'cadera'], ['Puente de glúteo a una pierna', 'cadera'], ['Press francés con barra tumbado', 'manos']]) {
    const x = tumbado(8, mueve); sem = 20; const y = correrCon({ dur: x.dur }, { nombre, grupos_musculares: mueve === 'cadera' ? ['gluteo'] : ['triceps'], tipo: [] }, EXP, { kp: x.kp });
    check(y.fin.n === 8, `${nombre}: ocho → ${y.fin.n}`); } }
console.log(`\n${ok} correctas, ${fallos} fallidas`);
if (fallos) process.exit(1);
