// «Tu cromo» (24/12/2026): las preguntas, lo que se guarda, lo que sale en el cromo y lo que ve el coach (logica/cromo.js y datos/api-cromo.js).
import { CLAVE_CROMO, PREGUNTAS, DE_LO_TUYO, LARGO_CROMO, MUSICAS, AFICIONES, PLANES, limpiarCromo, nacimientoValido, contestada, contestadas, estadoCromo, recetaBy, lineasCromo, filasCromo, listasCromos } from '../web/src/logica/cromo.js';
import { leerCromo, guardarCromo, cromosDeTodos } from '../web/src/datos/api-cromo.js';
import { readFileSync } from 'node:fs';
let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  \u2713', m); } else { fallos++; console.log('  \u2717', m); } };
const HOY = '2026-12-28';

console.log('Las preguntas');
const lobos = JSON.parse(readFileSync(new URL('../web/src/datos/imagenes-cuest.json', import.meta.url), 'utf8'));
check(PREGUNTAS.length === 16 && new Set(PREGUNTAS.map((p) => p.k)).size === 16 && PREGUNTAS.every((p) => lobos[p.lobo]) && lobos['cromo-puerta'] && lobos['cromo-retrato'] && lobos['cromo-trasnocha'], 'dieciséis, cada una con su lobo');
check(!PREGUNTAS.some((p) => /peso|talla|alergia|hijos|pareja|teléfono|Instagram/i.test(p.titulo)), 'ninguna de salud, del cuerpo ni de su familia');

console.log('\nLo que se guarda');
check(/^[a-z_]{2,24}:[A-Za-z0-9_-]{1,64}$/.test(CLAVE_CROMO), 'la clave vale para la base');
const largo = Object.fromEntries(Object.keys(LARGO_CROMO).map((k) => [k, 'ñ'.repeat(900)]));
const lleno = limpiarCromo({ ...largo, nacimiento: '1990-05-17', plato_by: 'ñ'.repeat(99), plato_firma: true, cancion_lista: true, musica: MUSICAS.map(([k]) => k), aficiones: AFICIONES.map(([k]) => k), equipo: PLANES.map(([k]) => k), ritmo: 'madruga', acabado: '2026-12-28T10:00:00Z', paso: 99 });
check(Buffer.byteLength(JSON.stringify(lleno)) <= 4000 && lleno.musica.length === 3 && lleno.aficiones.length === 5 && lleno.paso === 15, `con todo al máximo cabe en la base (${Buffer.byteLength(JSON.stringify(lleno))} de 4000 bytes)`);
check(DE_LO_TUYO.every((k) => !(k in lleno)), 'el apodo, el porqué y el tono no se guardan dos veces: van a «Lo tuyo»');
check(limpiarCromo({ plato_firma: true, cancion_lista: true }).plato_firma === false && limpiarCromo({ cancion_lista: true }).cancion_lista === false && limpiarCromo({}).plato_firma === false, 'los permisos, apagados de entrada y nunca sin nada que enseñar');
check(limpiarCromo({ nacimiento: '1990-02-30' }).nacimiento === null && nacimientoValido('1990-05-17', HOY) && !nacimientoValido('2020-01-01', HOY) && !nacimientoValido('1890-01-01', HOY) && nacimientoValido('2012-12-28', HOY) && !nacimientoValido('2012-12-29', HOY), 'la fecha de nacimiento, de verdad');

console.log('\nCómo va');
check(estadoCromo(null) === null && estadoCromo(limpiarCromo({})) === null && estadoCromo(limpiarCromo({ paso: 3 })) === 'medias' && estadoCromo(limpiarCromo({ acabado: '2026-12-28T10:00:00Z' })) === 'hecho', 'sin empezar, a medias o hecho (saltarlo todo también vale)');
check(contestada(PREGUNTAS[0], {}, { apodo: 'Anita' }) && !contestada(PREGUNTAS[0], {}, null) && contestadas(limpiarCromo({ ejercicio_no: 'Burpees' })).filter(Boolean).length === 1, 'cada pregunta contestada, un cromo dorado');

console.log('\nEl cromo');
check(recetaBy('hamburguesa con queso', 'Carlos') === 'Hamburguesa con queso by Carlos' && recetaBy('  ', 'Carlos') === '' && recetaBy('ñoquis', 'Ana') === 'Ñoquis by Ana', 'su receta, con su nombre');
const d = limpiarCromo({ nacimiento: '1990-05-17', ciudad: 'mieres', oficio: 'Bombero', plato: 'fabada', plato_by: 'Carlos', plato_firma: true, cancion: 'Thunderstruck', ejercicio_si: 'peso muerto', ejercicio_no: 'Búlgaras', secreto: 'Toco la gaita', video: 'El RPE', ritmo: 'madruga', equipo: ['quedada'] });
const l = lineasCromo(d).map(([, t]) => t).join(' | ');
check(l === 'Fabada | Thunderstruck | Peso muerto | De madrugar | Mieres' && !/1990|17|Bombero|gaita|Búlgaras/.test(l), `lleva sus gustos, nunca su edad, su oficio ni lo que le cuenta al coach [${l}]`);

console.log('\nEl coach');
check(filasCromo(d).some(([t, v]) => t === 'Nació el' && v === '17/5/1990') && filasCromo(d).some(([, v]) => /Toco la gaita/.test(v)) && filasCromo(limpiarCromo({})).length === 0, 've en su ficha lo que ha contado, y nada de lo que se ha saltado');
{ const x = listasCromos([{ nombre: 'Carlos Ruiz', d }, { nombre: 'Ana López', d: limpiarCromo({ plato: 'Paella', cancion: 'Volver', equipo: ['quedada', 'comida'] }) }]);
  check(x.platos.map((p) => `${p.titulo}:${p.firma}`).join() === 'Fabada by Carlos:true,Paella by Ana:false' && x.canciones.length === 2 && x.videos.length === 1 && x.planes[0].k === 'quedada' && x.planes[0].quienes.length === 2, 'las listas de todos, con quién ha dado permiso y lo que más apetece primero'); }

console.log('\nEn la base (la de la demo)');
{ const { crearBackendMemoria } = await import('../web/src/datos/backend-memoria.js'); const { semillaDemo } = await import('../web/src/datos/semilla-demo.js'); const { hoyISO } = await import('../web/src/logica/fechas.js');
  const b = crearBackendMemoria({ semilla: () => semillaDemo(hoyISO()), persistir: false });
  await b.auth.entrar('ana@fbe.demo', 'demo');
  const [ana] = await b.select('atletas', { eq: { perfil_id: b.auth.sesion().user.id } });
  check(await leerCromo(b, ana.id) === null, 'antes de empezar, nada');
  await guardarCromo(b, ana.id, { ...d, plato_by: 'Ana', paso: 4 });
  check((await leerCromo(b, ana.id)).plato === 'fabada', 'se guarda y se vuelve a leer');
  await b.auth.salir?.(); await b.auth.entrar('carlos@fbe.demo', 'demo');
  check((await leerCromo(b, ana.id)) === null && !(await cromosDeTodos(b)).length, 'otro atleta no lo ve');
  await b.auth.salir?.(); await b.auth.entrar('pelayo@fbe.demo', 'demo').catch(() => b.auth.entrar('coach@fbe.demo', 'demo'));
  check((await cromosDeTodos(b)).map((x) => x.nombre).join() === ana.nombre, 'el coach, sí'); }
console.log(`\n${ok} correctas, ${fallos} fallidas`);
if (fallos) process.exit(1);
