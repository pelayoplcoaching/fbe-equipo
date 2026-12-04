// (4/12/2026, capítulo de descansos entre series, entrega 3: FBE Equipo) Los dos avisos de superseries de «Antes de
// publicar» (punto 10) y la señal de Revisar «{Atleta} descansa la mitad de lo pautado en {ejercicio}» (punto 14).
import { readFileSync } from 'node:fs';
import { avisosSuperseries, descansaPoco, textoDescansaPoco } from '../web/src/logica/descansos.js';
import { revisarSemana } from '../web/src/logica/editor.js';
import { NOMBRE_GRUPO } from '../web/src/logica/calculos.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };

const EJ = {
  banca: { id: 'banca', nombre: 'Press banca', tipo: ['basico', 'multiarticular'], grupos_musculares: ['pectoral', 'triceps'] },
  apert: { id: 'apert', nombre: 'Aperturas en polea', tipo: ['aislamiento'], grupos_musculares: ['pectoral'] },
  remo: { id: 'remo', nombre: 'Remo en polea', tipo: ['multiarticular'], grupos_musculares: ['espalda'] },
  curl: { id: 'curl', nombre: 'Curl con mancuernas', tipo: ['aislamiento'], grupos_musculares: ['biceps'] },
  trx: { id: 'trx', nombre: 'Extensión de tríceps en polea', tipo: ['aislamiento'], grupos_musculares: ['triceps'] },
  sent: { id: 'sent', nombre: 'Sentadilla', tipo: ['basico', 'multiarticular'], grupos_musculares: ['cuadriceps'] },
  dom: { id: 'dom', nombre: 'Dominadas', tipo: ['basico', 'multiarticular'], grupos_musculares: ['espalda'] },
};
const S = [{ id: 's1', nombre: 'Torso A' }];
const av = (lista) => avisosSuperseries({ sesiones: S, pautas: { s1: lista }, ejercicios: EJ, nombresGrupo: NOMBRE_GRUPO });

console.log('Superseries, en «Antes de publicar»');
let a = av([{ id: 1, ejercicio_id: 'banca', superserie: 'A' }, { id: 2, ejercicio_id: 'apert', superserie: 'A' }]);
check(a.map((x) => x.texto).join(' | ') === 'Superserie con dos ejercicios de pectoral: el segundo saldrá con menos repeticiones. | Press banca en superserie: un básico con barra rinde menos sin su descanso entero.', `dos del mismo músculo y un básico con barra (${a.map((x) => x.clave).join(',')})`);
check(av([{ id: 3, ejercicio_id: 'curl', superserie: 'A' }, { id: 4, ejercicio_id: 'trx', superserie: 'A' }]).length === 0 && av([{ id: 5, ejercicio_id: 'remo', superserie: 'B' }, { id: 6, ejercicio_id: 'curl', superserie: 'B' }]).length === 0, 'músculos distintos y sin básicos: nada');
check(av([{ id: 7, ejercicio_id: 'dom', superserie: 'A' }, { id: 8, ejercicio_id: 'curl', superserie: 'A' }]).length === 0 && av([{ id: 9, ejercicio_id: 'sent', superserie: 'A' }, { id: 10, ejercicio_id: 'curl', superserie: 'A' }])[0]?.clave === 'ss-basico', 'un básico sin barra (dominadas), nada; la sentadilla, sí');
check(av([{ id: 1, ejercicio_id: 'banca' }, { id: 2, ejercicio_id: 'apert' }]).length === 0 && av([{ id: 1, ejercicio_id: 'banca', superserie: 'A' }]).length === 0, 'sin superserie (o con un solo ejercicio en ella), nada');
const r = revisarSemana({ sesiones: S, pautas: { s1: [{ id: 1, ejercicio_id: 'banca', series: 3, reps_min: 6, reps_max: 8, superserie: 'A' }, { id: 2, ejercicio_id: 'apert', series: 3, reps_min: 10, reps_max: 12, superserie: 'A' }] }, nombres: { banca: 'Press banca', apert: 'Aperturas en polea' }, ejercicios: EJ, nombresGrupo: NOMBRE_GRUPO });
check(r.some((x) => x.texto === 'Press banca en superserie: un básico con barra rinde menos sin su descanso entero.'), 'y salen en «Antes de publicar» con los demás');

console.log('La señal: descansa la mitad de lo pautado');
const t0 = Date.parse('2026-12-01T10:00:00Z');
const serie = (pid, numero, segDesdeInicio, reps = 5) => ({ sesion_ejercicio_id: pid, numero, reps, registrada_en: new Date(t0 + segDesdeInicio * 1000).toISOString() });
// tres series separadas 90 s (60 de descanso, contando 30 de serie) frente a 3:00 pautados, en dos sesiones
const rapido = (pid, desfase) => [serie(pid, 1, desfase), serie(pid, 2, desfase + 90), serie(pid, 3, desfase + 180)];
const pautas = { p1: { ejercicio_id: 'banca', descanso_seg: 180 }, p2: { ejercicio_id: 'banca', descanso_seg: 180 }, p3: { ejercicio_id: 'curl', descanso_seg: 90 }, p4: { ejercicio_id: 'banca', descanso_seg: 180, superserie: 'A' } };
let x = descansaPoco({ series: [...rapido('p1', 0), ...rapido('p2', 86400 * 2)], pautas, ejercicios: EJ });
check(x.length === 1 && x[0].ejercicio_id === 'banca' && x[0].veces === 2 && textoDescansaPoco('Ana', x[0]) === 'Ana descansa la mitad de lo pautado en press banca.', `en un básico, dos sesiones con menos de la mitad (${x[0] ? textoDescansaPoco('Ana', x[0]) : 'nada'})`);
check(descansaPoco({ series: rapido('p1', 0), pautas, ejercicios: EJ }).length === 0, 'una sola sesión, no (de forma habitual)');
check(descansaPoco({ series: [...rapido('p3', 0), ...rapido('p3', 86400)], pautas, ejercicios: EJ }).length === 0 && descansaPoco({ series: [...rapido('p4', 0), ...rapido('p4', 86400)], pautas: { p4: pautas.p4 }, ejercicios: EJ }).length === 0, 'en uno pequeño o en superserie, no');
const lento = (pid, d) => [serie(pid, 1, d), serie(pid, 2, d + 150), serie(pid, 3, d + 300)];
check(descansaPoco({ series: [...lento('p1', 0), ...lento('p2', 86400)], pautas, ejercicios: EJ }).length === 0, 'con 2:00 frente a 3:00 (más de la mitad), no');

const api = readFileSync(new URL('../web/src/datos/api-esfuerzo.js', import.meta.url), 'utf8');
check(api.includes('descansoDeLaSemana(b, atletaId, lunes, nombre)') && api.includes("cols: 'id,ejercicio_id,descanso_seg,superserie'"), 'la señal sale en «Esfuerzo de la semana», con las demás señales (Revisar y su ficha)');

console.log(`\n${ok} correctas, ${fallos} fallidas`);
if (fallos) process.exit(1);
