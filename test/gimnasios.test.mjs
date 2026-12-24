// El directorio de gimnasios (24/12/2026): qué pide cada ejercicio, el buscador, el horario y lo que guarda cada atleta (logica/gimnasios.js).
import { EQUIPO, pideAlGimnasio, limpiarGimnasio, sePuedeAlli, faltaAlli, noCabenAlli, abrirIndice, buscarGimnasios, dondeEsta, horarioLegible, porGimnasio } from '../web/src/logica/gimnasios.js';
let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  \u2713', m); } else { fallos++; console.log('  \u2717', m); } };
const p = (n) => pideAlGimnasio(n).map((o) => o.join('+')).join('|');

console.log('Lo que pide cada ejercicio');
check(p('Hack squatPendulum squat/belt squat') === 'hack|pendulo|belt' && p('Platz sq en Multipower/hack') === 'hack|multipower' && p('Prensa unilateral') === 'prensa' && p('Leg curl sentado') === 'curl_sentado' && p('Remo en T') === 'remo_t', 'las máquinas con nombre, y a elegir cuando el ejercicio da a elegir');
check(p('Sentadilla barra alta') === 'rack' && p('Press banca') === '' && p('Curl de bíceps con mancuernas') === '' && p('Flexiones') === '' && p('Remo al mentón en MP/con barra/en polea baja') === '', 'lo que hay en cualquier gimnasio no se pide');
check(p('Leg swing en polea baja') === 'poleas' && p('Press pallof con goma') === '' && p('Swing con kettlebell') === 'kettlebells', 'sin confundir nombres parecidos');

console.log('\nEl gimnasio de cada uno');
const g = limpiarGimnasio({ id: 'cadena-1', nombre: '  Gimnasio  Central ', ciudad: 'Oviedo', hay: ['rack', 'poleas', 'prensa', 'inventado'], mancuernas_kg: '40', mirado: '2026-12-28' });
check(g.nombre === 'Gimnasio Central' && g.hay.join() === 'rack,poleas,prensa' && g.mancuernas_kg === 40 && g.mirado === '2026-12-28' && limpiarGimnasio({}) === null && limpiarGimnasio({ nombre: 'X', mancuernas_kg: 40 }).mancuernas_kg === null, 'se guarda limpio; sin nombre, nada');
check(Buffer.byteLength(JSON.stringify(limpiarGimnasio({ id: 'a'.repeat(40), nombre: 'ñ'.repeat(200), ciudad: 'ñ'.repeat(200), hay: EQUIPO.map(([k]) => k), mancuernas_kg: 60, nota: 'ñ'.repeat(900), mirado: '2026-12-28' }))) < 2000, 'cabe de sobra en la base');
check(!sePuedeAlli('Hack squatPendulum squat/belt squat', g) && faltaAlli('Hack squatPendulum squat/belt squat', g) === 'hack squat, péndulo o belt squat' && sePuedeAlli('Prensa unilateral', g) && sePuedeAlli('Hack squatPendulum squat/belt squat', { hay: null }), 'dice que no solo si lo ha mirado y no está');
const n = noCabenAlli([{ id: 1, nombre: 'Leg curl sentado', alternativas: [{ nombre: 'Leg curl tumbado' }, { nombre: 'Curl nórdico' }] }, { id: 2, nombre: 'Press banca' }], g);
check(n.length === 1 && n[0].falta === 'leg curl sentado' && n[0].alternativa === 'Curl nórdico', 'para el coach: qué no cabe allí y la primera alternativa que sí');

console.log('\nEl buscador');
const i = abrirIndice({ cadenas: { bf: ['Basic-Fit'] }, municipios: ['Madrid', 'Albacete', 'Oviedo'], provincias: ['Madrid', 'Albacete', 'Asturias'], g: [['a', 'Fuencarral', 'bf', 'Calle de Fuencarral 126', '28010', 0, 0, 40.4, -3.7], ['b', 'Núñez de Balboa', 'bf', 'Calle de Núñez de Balboa 115', '28006', 0, 0, 40.4, -3.6], ['c', 'San Juan', 'bf', 'Calle San Juan 33', '02005', 1, 1, 39, -1.8], ['d', 'Gimnasio Fuencarral', null, 'Calle Uría 3', '33003', 2, 2, 43.3, -5.8]] });
const b = (q, o) => buscarGimnasios(i, q, o).map((x) => x.id).join();
check(b('basic fuencarral') === 'a' && b('basic fit madrid') === 'a,b' && b('nunez') === 'b' && b('fuencarral oviedo') === 'd' && b('gimnasio albacete') === 'c' && b('zzz') === '' && b('') === '', 'por nombre, cadena, calle o ciudad, sin tildes');
check(b('', { provincia: 0 }) === 'a,b' && b('fuen', { cadena: 'bf' }) === 'a', 'y por provincia o cadena');
check(dondeEsta(i.g[3]) === 'Calle Uría 3, 33003 Oviedo, Asturias' && dondeEsta(i.g[0]) === 'Calle de Fuencarral 126, 28010 Madrid', 'la dirección, sin repetir la ciudad');

console.log('\nEl horario');
check(JSON.stringify(horarioLegible('Mo-Fr 06:00-24:00; Sa,Su 08:00-21:00')) === '[["Lunes a viernes","6:00 a 24:00"],["Sábado y domingo","8:00 a 21:00"]]' && horarioLegible('24/7')[0][1] === 'Las 24 horas' && horarioLegible('Mo-Fr 09:00+') === null && horarioLegible('') === null, 'en español; lo que no se entiende entero, no se enseña');
check(horarioLegible('Mo-Th 07:00-23:00; Fr 07:00-22:00; Sa 09:00-14:00,17:00-20:00; Su off; PH off').length === 5, 'con mediodía cerrado, domingos y festivos');

console.log('\nQuién entrena dónde');
{ const x = porGimnasio([{ nombre: 'Ana', d: g }, { nombre: 'Carlos', d: { ...g, hay: ['rack'] } }, { nombre: 'Eva', d: limpiarGimnasio({ nombre: 'Box Norte', ciudad: 'Gijón' }) }]);
  check(x.length === 2 && x[0].quienes.join() === 'Ana,Carlos' && x[0].hay.rack === 2 && x[0].hay.prensa === 1 && x[0].mirado === 2 && x[1].quienes.join() === 'Eva', 'juntos los del mismo gimnasio, con lo que confirma cada uno'); }
console.log(`\n${ok} correctas, ${fallos} fallidas`);
if (fallos) process.exit(1);
