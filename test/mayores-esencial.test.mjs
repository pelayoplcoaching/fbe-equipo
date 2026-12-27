// (27/12/2026) FBE Esencial desde los 60: la potencia (dos series ligeras y rápidas antes de la pierna) y los dos minutos de
// equilibrio. A quién le toca, con qué peso, cuándo no, y que nada de esto se apunta como serie. Uso: node test/mayores-esencial.test.mjs
import { readFileSync } from 'node:fs';
import * as M from '../web/src/logica/mayores-esencial.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
const G = { edad: '60_64', mayor: 'si' }, C = { resultado: 'sin_valoracion', otras: [], lesiones: [] };
const s = (x) => M.sinPotencia({ gustos: G, c: C, semana: 6, foco: 'adaptacion', ...x });

console.log('La potencia: a quién');
check(s({}) === null && s({ gustos: { mayor: 'si' } }) === null, 'desde los 60, desde la semana 5 y sin nada en contra');
check(s({ gustos: { edad: '45_59', mayor: 'no' } }) === 'edad' && s({ gustos: {} }) === 'edad', 'antes de los 60, no');
check(s({ semana: 4 }) === 'semana' && s({ semana: 5 }) === null && s({ semana: null }) === 'semana', 'ni antes de la semana 5');
check(s({ foco: 'descarga' }) === 'suave' && s({ suave: true }) === 'suave', 'ni en una descarga o una semana suave');
check(s({ c: { ...C, otras: ['tension_alta'] } }) === 'tension', 'nunca con la tensión alta');
check(s({ c: { ...C, resultado: 'valorar_antes' } }) === 'visto_bueno' && s({ c: null }) === 'visto_bueno' && s({ c: { ...C, resultado: null } }) === 'visto_bueno', 'nunca si necesitó visto bueno médico, ni si no se sabe');
check(s({ c: { ...C, otras: ['posparto'] } }) === 'otras', 'ni tras un parto o una cirugía reciente');

console.log('En qué ejercicio y con qué peso');
check(['Prensa de piernas', 'Prensa inclinada', 'Sentadilla a un banco', 'Sentadilla goblet', 'Extensiones de cuádriceps', 'Leg extensions', 'Hack squat'].every(M.esRapido), 'máquinas, goblet y levantarse de un banco');
check(!['Sentadilla con barra', 'Gemelo en prensa', 'Sentadilla búlgara', 'Prensa a una pierna', 'Zancadas', 'Peso muerto rumano con mancuernas', 'Press de pecho en máquina', 'Hip thrust con barra'].some(M.esRapido), 'nada con barra, a una pierna, gemelos ni bisagras');
const P = [{ id: 'a', nombre: 'Press de pecho en máquina', series: 3, carga_sugerida_kg: 20 }, { id: 'b', nombre: 'Prensa de piernas', series: 3, carga_sugerida_kg: 80 }, { id: 'c', nombre: 'Leg extensions', series: 3, carga_sugerida_kg: 30 }];
const x = M.potenciaDeSesion({ pautas: P });
check(x.id === 'b' && x.kg === 52.5, `el primero de pierna de la sesión, con dos terceras partes (${x.kg} kg de 80)`);
check(M.kgPotencia(6) === 4 && M.kgPotencia(10) === 6 && M.kgPotencia(1) === null && M.kgPotencia(null) === null, 'siempre hacia abajo; sin peso, no se inventa');
check(M.TEXTOS_POTENCIA.que(x) === '2 × 6 con unos 52,5 kg.' && /dos terceras partes/.test(M.TEXTOS_POTENCIA.que({ kg: null })), 'y así se dice');
check(M.potenciaDeSesion({ pautas: P, porPauta: { b: 'rodilla' } }) === null && M.potenciaDeSesion({ pautas: P, porPauta: { a: 'zona_lumbar' } }) === null && M.potenciaDeSesion({ pautas: P, porPauta: { a: 'hombro' } })?.id === 'b', 'con una molestia de pierna o de espalda, nada; con una de hombro, sí');
check(M.potenciaDeSesion({ pautas: P, lesiones: [{ zona: 'cadera', limita: 1 }] }) === null && M.potenciaDeSesion({ pautas: P, lesiones: [{ zona: 'rodilla', limita: 0 }] })?.id === 'b', 'ni con una lesión de su cuestionario que le limita');
check(M.potenciaDeSesion({ pautas: [P[0]] }) === null && M.potenciaDeSesion({ pautas: [] }) === null, 'sin pierna que valga ese día, nada');

console.log('El equilibrio');
check(M.tocaEquilibrio(G) && !M.tocaEquilibrio({ edad: '45_59', mayor: 'no' }), 'desde los 60');
check(M.posturaDe(null, null) === 0 && M.posturaDe(null, false) === 0 && M.posturaDe(null, true) === 2 && M.posturaDe({ p: 3 }, false) === 3 && M.posturaDe({ p: 9 }, null) === 0, 'empieza por los pies juntos o, si aguantó 10 segundos a una pierna, por el tercero');
const uno = M.trasEquilibrio({ estado: null, dia: '2027-02-01' }), dos = M.trasEquilibrio({ estado: uno, dia: '2027-02-04' });
check(uno.p === 0 && uno.n === 1 && dos.p === 1 && dos.sube && dos.n === 0, 'dos sesiones seguidas sin tocar la pared: la postura siguiente');
check(M.trasEquilibrio({ estado: uno, toco: true, dia: 'x' }).n === 0 && M.trasEquilibrio({ estado: { p: 3, n: 1 }, dia: 'x' }).p === 3, 'si la toca, vuelve a contar; y de «a una pierna» no pasa');
check(M.TURNOS * M.TURNO_SEG === 120 && M.POSTURAS.length === 4 && /pared/.test(M.AVISO_EQUILIBRIO), 'dos minutos, siempre junto a una pared');

const ui = readFileSync(new URL('../web/src/ui/atleta/EsencialMayores.jsx', import.meta.url), 'utf8').replace(/\/\/.*$/gm, '');
check(!/guardarSerie|cola\.enviar|insert\(|'series'|rpe/.test(ui), 'nada de esto se apunta como serie: la progresión no se entera');

console.log(`\n${ok} bien, ${fallos} mal`);
process.exit(fallos ? 1 : 0);
