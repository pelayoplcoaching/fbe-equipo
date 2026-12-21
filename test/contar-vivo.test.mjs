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
function correr(s, ej, { hz = 9, ruido, falta = 0, punto } = {}) {
  const c = crearContador({ ejercicio: ej }); const vio = []; let ultimo = 0;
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
console.log(`\n${ok} correctas, ${fallos} fallidas`);
if (fallos) process.exit(1);
