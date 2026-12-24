// El directorio de gimnasios (24/12/2026): qué pide cada ejercicio, el buscador, el horario y lo que guarda cada atleta (logica/gimnasios.js).
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { puedeHacer, porMusculo, resumenDe, limpiar } from '../web/src/logica/bloque-nuevo.js';
import { EQUIPO, pideAlGimnasio, limpiarGimnasio, sePuedeAlli, faltaAlli, alternativaAlli, avisoAlli, conLoDeOtros, loPublicado, enMapas, NOMBRE_EQUIPO, abrirIndice, buscarGimnasios, dondeEsta, horarioLegible, porGimnasio } from '../web/src/logica/gimnasios.js';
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
const E = { t: { id: 't', nombre: 'Leg curl tumbado' }, c: { id: 'c', nombre: 'Curl nórdico' }, v: { id: 'v', nombre: 'Curl nórdico con goma', activo: false } };
const s = { id: 's', nombre: 'Leg curl sentado', alternativas: ['t', 'v', 'c'] };
check(alternativaAlli(s, E, g) === 'Curl nórdico' && avisoAlli(s, E, g) === 'En su gimnasio no ha marcado leg curl sentado. Allí sí puede: Curl nórdico.' && avisoAlli({ nombre: 'Press banca' }, E, g) === '' && avisoAlli(s, null, g) === 'En su gimnasio no ha marcado leg curl sentado.', 'para el coach: qué falta allí y la primera alternativa que sí se puede (sin las que están ocultas)');

{ const sin = limpiarGimnasio({ id: 'cadena-1', nombre: 'Gimnasio Central' }), o = conLoDeOtros(sin, [{ ...g, mirado: '2026-12-01', hay: [] }, null, g, { ...g, id: 'otro', mirado: '2027-01-01' }]);
  check(o.deOtro && o.hay.join() === g.hay.join() && avisoAlli(s, null, o) === 'En su gimnasio no hay leg curl sentado, según otro atleta.' && conLoDeOtros(g, [o]) === g && conLoDeOtros(sin, []) === sin && conLoDeOtros({ ...sin, id: null }, [g]).hay === null, 'si él no ha marcado qué hay, vale lo que marcó el último que entrena allí'); }

console.log('\nEn el bloque nuevo');
{ const ej = (id, nombre) => ({ id, nombre, grupos_musculares: ['cuadriceps'], tipo: [] }), hack = ej('h', 'Hack squat'), prensa = ej('p', 'Prensa unilateral');
  check(puedeHacer(hack, { lugar: 'gimnasio' }) && !puedeHacer(hack, { lugar: 'gimnasio', gim: g }) && puedeHacer(prensa, { lugar: 'gimnasio', gim: g }) && puedeHacer(hack, { lugar: 'gimnasio', gim: { ...g, hay: null } }), 'lo que no hay en su gimnasio no se le propone; sin marcar, como siempre');
  const [m] = porMusculo([hack, prensa], { d: { lugar: 'gimnasio', gim: g } }), [mio] = porMusculo([hack, prensa], { suyos: new Set(['h']), d: { lugar: 'gimnasio', gim: g } });
  check(m.primeros.map((x) => x.id).join() === 'p' && m.resto.map((x) => x.id).join() === 'h' && mio.primeros[0].id === 'h', 'en el cuestionario sale al final, salvo que ya lo haga');
  const lugar = resumenDe({ ...limpiar({ lugar: 'gimnasio' }), gim: g }).find((x) => x.paso === 'lugar').lineas;
  check(lugar.join('|') === 'Gimnasio completo|Gimnasio Central, Oviedo' && limpiar({ lugar: 'gimnasio', gim: g }).gim === undefined, 'y en el resumen, su nombre y su ciudad (va guardado aparte)'); }

console.log('\nEl buscador');
const i = abrirIndice({ cadenas: { bf: ['Basic-Fit'] }, municipios: ['Madrid', 'Albacete', 'Oviedo'], provincias: ['Madrid', 'Albacete', 'Asturias'], g: [['a', 'Fuencarral', 'bf', 'Calle de Fuencarral 126', '28010', 0, 0, 40.4, -3.7], ['b', 'Núñez de Balboa', 'bf', 'Calle de Núñez de Balboa 115', '28006', 0, 0, 40.4, -3.6], ['c', 'San Juan', 'bf', 'Calle San Juan 33', '02005', 1, 1, 39, -1.8], ['d', 'Gimnasio Fuencarral', null, 'Calle Uría 3', '33003', 2, 2, 43.3, -5.8]] });
const b = (q, o) => buscarGimnasios(i, q, o).map((x) => x.id).join();
check(b('basic fuencarral') === 'a' && b('basic fit madrid') === 'a,b' && b('nunez') === 'b' && b('fuencarral oviedo') === 'd' && b('gimnasio albacete') === 'c' && b('zzz') === '' && b('') === '', 'por nombre, cadena, calle o ciudad, sin tildes');
check(b('', { provincia: 0 }) === 'a,b' && b('fuen', { cadena: 'bf' }) === 'a', 'y por provincia o cadena');
check(dondeEsta(i.g[3]) === 'Calle Uría 3, 33003 Oviedo, Asturias' && dondeEsta(i.g[0]) === 'Calle de Fuencarral 126, 28010 Madrid', 'la dirección, sin repetir la ciudad');

{ const v = abrirIndice({ cadenas: { vivagym: ['VivaGym'], basicfit: ['Basic-Fit'] }, municipios: ['Leganés', 'Lleida', 'Madrid', 'Humanes de Madrid'], provincias: ['Madrid', 'Lleida'], g: [['v', 'VivaGym Leganés Centro', 'vivagym', 'Calle X, 1', '28912', 0, 0], ['l', 'Gimnàs Segre', 0, 0, 0, 1, 1], ['h', 'CrossFit Humanes', 0, 0, 0, 3, 0], ['m', 'Axon CrossFit', 0, 0, 0, 2, 0], ['f', 'Basic-Fit Goya', 'basicfit', 0, 0, 2, 0]] });
  const w = (q) => buscarGimnasios(v, q);
  check(w('altafit leganes')[0].id === 'v' && w('basicfit madrid')[0].id === 'f' && w('mcfit')[0].id === 'f' && w('viva gym leganes')[0].id === 'v', 'con el nombre junto, separado o con el de antes');
  check(w('gimnas lerida')[0].id === 'l' && w('crossfit madrid').map((x) => x.id).join() === 'm,h' && w('crossfit').total === 2 && buscarGimnasios(v, 'crossfit', { max: 1 }).total === 2, 'la ciudad en las dos lenguas, la ciudad antes que el pueblo que la nombra, y cuántos salen'); }
check(enMapas({ nombre: 'Gym & Co', direccion: 'Calle Uría 3', municipio: 'Oviedo' }) === 'https://www.google.com/maps/search/?api=1&query=Gym%20%26%20Co%2C%20Calle%20Ur%C3%ADa%203%2C%20Oviedo', 'el enlace a Google Maps');
check(loPublicado({ hay: ['rack', 'peso_libre', 'otra'], kg: 50, m2: 1600 }).join('|') === 'Racks o jaulas|Zona de peso libre|Mancuernas hasta 50 kg|1.600 m²' && loPublicado(null).length === 0, 'lo que sale en su web, en palabras');

console.log('\nEl horario');
check(JSON.stringify(horarioLegible('Mo-Fr 06:00-24:00; Sa,Su 08:00-21:00')) === '[["Lunes a viernes","6:00 a 24:00"],["Sábado y domingo","8:00 a 21:00"]]' && horarioLegible('24/7')[0][1] === 'Las 24 horas' && horarioLegible('Mo-Fr 09:00+') === null && horarioLegible('') === null, 'en español; lo que no se entiende entero, no se enseña');
check(horarioLegible('Mo-Th 07:00-23:00; Fr 07:00-22:00; Sa 09:00-14:00,17:00-20:00; Su off; PH off').length === 5, 'con mediodía cerrado, domingos y festivos');

console.log('\nQuién entrena dónde');
{ const x = porGimnasio([{ nombre: 'Ana', d: g }, { nombre: 'Carlos', d: { ...g, hay: ['rack'] } }, { nombre: 'Eva', d: limpiarGimnasio({ nombre: 'Box Norte', ciudad: 'Gijón' }) }]);
  check(x.length === 2 && x[0].quienes.join() === 'Ana,Carlos' && x[0].hay.rack === 2 && x[0].hay.prensa === 1 && x[0].mirado === 2 && x[1].quienes.join() === 'Eva', 'juntos los del mismo gimnasio, con lo que confirma cada uno'); }
console.log('\nLa lista que se publica');
{ const R = new URL('../web/gimnasios/', import.meta.url), V = JSON.parse(readFileSync(new URL('../web/src/datos/gimnasios-version.json', import.meta.url), 'utf8')), f = new URL(`buscar-${V.v}.json`, R);
  const x = JSON.parse(readFileSync(f, 'utf8')), ids = new Set(x.g.map((y) => y[0])), D = Object.assign({}, ...x.provincias.map((_, k) => JSON.parse(readFileSync(new URL(`p/${k}-${V.v}.json`, R), 'utf8'))));
  check(x.v === V.v && x.g.length === V.n && V.n > 9000 && ids.size === V.n && readdirSync(R).filter((y) => /^buscar-/.test(y)).length === 1 && readdirSync(new URL('p/', R)).length === x.provincias.length, `${V.n} gimnasios, cada uno con su clave, y solo la versión vigente`);
  check([...ids].every((y) => limpiarGimnasio({ id: y, nombre: 'x' }).id === y) && x.g.every((y) => y[1] && x.municipios[y[5]] && x.provincias[y[6]] && (!y[2] || x.cadenas[y[2]])), 'todas las claves valen, y todos tienen nombre, municipio y provincia');
  const hs = Object.values(D).map((y) => y.h).filter(Boolean), mal = hs.filter((h) => !horarioLegible(h));
  check(hs.length > 900 && mal.length / hs.length < 0.12 && Object.keys(D).every((y) => ids.has(y)), `${hs.length} horarios; ${mal.length} no se entienden enteros y no se enseñan`);
  check(Object.values(D).every((y) => (!y.w || /^https:\/\/[^\s"'<>]+$/.test(y.w)) && (!y.m?.hay || y.m.hay.every((k) => NOMBRE_EQUIPO[k] || ['peso_libre', 'plataforma', 'powerlifting'].includes(k)))), 'las webs, con https y sin nada raro; el material, de la lista');
  check(!/@(gmail|hotmail|yahoo|outlook)\.|(?<!\d)[6789]\d{2}[ .-]?(\d{3}[ .-]?\d{3}|\d{2}[ .-]?\d{2}[ .-]?\d{2})(?!\d)/.test(x.g.map((y) => y.slice(1, 4).join(' ')).join('\n')), 'sin correos ni teléfonos');
  // (24/12/2026) Fitness Park tiene página de los clubes en proyecto y de cada zona, y GO fit repite la dirección de uno en otros: ni unos ni otros pueden volver a colarse
  const donde = (re) => x.g.filter((y) => re.test(y[1])).map((y) => x.municipios[y[5]]).join('|');
  check(!x.g.some((y) => /apertura|gimnasios?\(s\)|^gimnasios en /i.test(y[1])) && donde(/^GO fit Ciudad Real$/) === 'Ciudad Real' && donde(/^Forus Elche$/) === 'Elche' && donde(/^Forus Jaén$/) === 'Jaén', 'solo clubes abiertos, y cada uno en su ciudad');
  const M = JSON.parse(readFileSync(new URL('../web/src/datos/mapa-provincias.json', import.meta.url), 'utf8'));
  check(x.provincias.every((y) => M.provincias[y]) && Object.keys(M.provincias).length === 52, 'cada provincia, con su trazo en el mapa');
  check(statSync(f).size < 2.2e6, `la lista pesa ${(statSync(f).size / 1e6).toFixed(1)} MB`); }
console.log(`\n${ok} correctas, ${fallos} fallidas`);
if (fallos) process.exit(1);
