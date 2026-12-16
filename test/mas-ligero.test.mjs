// (4/12/2026, capítulo de carga y repeticiones, punto 9) FBE Esencial: con una zona en ámbar o en rojo, en lo que la carga
// mucho, la opción «más ligero y con más repeticiones» (de 15 a 20 con el peso que le corresponde). La elige el atleta.
// Sale apagado ('mas_ligero').
import { readFileSync } from 'node:fs';
import { ligerosEnSesion, pautaMasLigera, TEXTO_MAS_LIGERO, BOTON_MAS_LIGERO, BOTON_COMO_ESTABA, MAS_LIGERO, claveLigero } from '../web/src/logica/dolor-sesion.js';
import { APAGADO } from '../web/src/logica/esencial-respuestas.js';
import { REVISAR } from '../web/src/logica/esencial-ajustes.js';
import { e1rm } from '../web/src/logica/calculos.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };

const ejs = {
  pm: { id: 'pm', nombre: 'Press militar con barra' },
  lat: { id: 'lat', nombre: 'Elevaciones laterales' },
  sent: { id: 'sent', nombre: 'Sentadilla' },
  pl: { id: 'pl', nombre: 'Plancha', por_tiempo: true },
};
const pautas = [{ id: 'a', ejercicio_id: 'pm' }, { id: 'b', ejercicio_id: 'sent' }, { id: 'c', ejercicio_id: 'pl' }];
const ambar = { zona: 'hombro', abierta: true, valor: 4, semaforo: 'ambar' };
const rojo = { zona: 'hombro', abierta: true, valor: 7, semaforo: 'rojo' };

console.log('Dónde se ofrece');
const l = ligerosEnSesion({ pautas, ejercicios: ejs, estado: [ambar] });
check(l.length === 1 && l[0].pauta_id === 'a' && l[0].nombre === 'Press militar con barra' && l[0].zona === 'hombro', `con el hombro en ámbar, en lo que lo carga mucho (${l.map((x) => x.nombre).join(', ')})`);
check(ligerosEnSesion({ pautas, ejercicios: ejs, estado: [rojo] }).length === 1 && ligerosEnSesion({ pautas, ejercicios: ejs, estado: [] }).length === 0
  && ligerosEnSesion({ pautas, ejercicios: ejs, estado: [{ ...ambar, abierta: false }] }).length === 0, 'también en rojo; sin zona abierta, nada');
check(!ligerosEnSesion({ pautas: [{ id: 'c', ejercicio_id: 'pl' }], ejercicios: ejs, estado: [{ zona: 'lumbar', abierta: true, valor: 4, semaforo: 'ambar' }] }).length, 'lo que va por tiempo, no');

console.log('La pauta de hoy con la opción');
const p = pautaMasLigera({ series: 3, reps_min: 6, reps_max: 8, carga_sugerida_kg: 40, rpe_objetivo: 8 });
const rm = e1rm({ kg: 40, reps: 8, rpe: 8 });
check(p.reps_min === MAS_LIGERO.min && p.reps_max === MAS_LIGERO.max && p.series_detalle === null && p.carga_sugerida_kg > 0 && p.carga_sugerida_kg < 40 && Math.abs(p.carga_sugerida_kg - rm / (1 + 18 / 30)) <= 1.25,
  `de 15 a 20, con el peso que le corresponde (de 40 kg a ${p.carga_sugerida_kg} kg)`);
check(pautaMasLigera({ series: 3, reps_min: 6, reps_max: 8, series_detalle: [{ kg: 40, reps: 8, rpe: 8 }] }).carga_sugerida_kg === p.carga_sugerida_kg && pautaMasLigera({ series: 3, reps_min: 10, reps_max: 12 }).carga_sugerida_kg === null,
  'con series una a una, igual; sin kilos de los que partir, sin kilos (que busque el peso)');
check(TEXTO_MAS_LIGERO === 'Mismo ejercicio, más ligero y con más repeticiones. De 15 a 20 con menos peso: la zona trabaja y carga menos. Si pasa de 3 sobre 10, para y cambia de ejercicio.'
  && BOTON_MAS_LIGERO === 'Más ligero, de 15 a 20' && BOTON_COMO_ESTABA === 'Como estaba' && claveLigero('pm') === 'ligero:pm', 'la frase aprobada, sus botones y lo que se recuerda');
check(!APAGADO.has('mas_ligero') && REVISAR.some((r) => r.clave === 'mas_ligero'), 'encendido (Pelayo, 16/12), con su ficha en el panel');

const ui = readFileSync(new URL('../web/src/ui/atleta/EsencialDolorSesion.jsx', import.meta.url), 'utf8');
check(ui.includes("encendido('mas_ligero', previa)") && ui.includes('data-mas-ligero') && ui.includes('S.pautaMasLigera(p)') && ui.includes('S.claveLigero(x.ejercicio_id)') && ui.includes("aria-pressed={conLigero(x) ? 'true' : 'false'}"),
  'en la tarjeta de la molestia: la opción por ejercicio, a un toque, recordada para la siguiente vez');

console.log(`\n${ok} correctas, ${fallos} fallidas`);
if (fallos) process.exit(1);
