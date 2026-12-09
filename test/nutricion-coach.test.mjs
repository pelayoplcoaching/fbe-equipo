// Nutrición, tanda 5: para el coach (9/12/2026; visto bueno de Pelayo a las tandas el 9/12). «Nutrición del equipo», la
// semana de un vistazo, contestar a la foto de un plato y traer el menú de otro atleta. Lógica pura y que la app lo tenga
// enchufado. Uso: node test/nutricion-coach.test.mjs
import { readFileSync } from 'node:fs';
import { DIAS_POCO, DIAS_SIN_PESO, ESTADOS_NUTRI, NOMBRE_ESTADO_NUTRI, filaNutricion, ordenarNutricion, cuentaNutricion, textoPlanEquipo, textoApuntado, textoPesadas, textoCambios, conNutricionDeCoach,
  RESPUESTAS_PLATO, mensajeDePlato } from '../web/src/logica/nutricion-equipo.js';
import { calidadSemana, lineasCalidad, gruposDeEntrada, MIN_PRINCIPALES } from '../web/src/logica/calidad-dieta.js';
import { ajusteEntre, filasDeOtro, asignacionesQueFaltan, textoTraido, K_MIN, K_MAX } from '../web/src/logica/menu-de-otro.js';
import { sumarDias } from '../web/src/logica/fechas.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
const src = (r) => readFileSync(new URL(`../web/src/${r}`, import.meta.url), 'utf8');
const HOY = '2026-12-09';
const menos = (n) => sumarDias(HOY, -n);
const PLAN = { desde: menos(30), modo: 'macros', fase: 'perder', kcal: 1900, proteina_g: 130, carbos_g: 190, grasa_g: 60 };
const reg = (n, kcal = 1850, prot = 125, extra = {}) => ({ fecha: menos(n), kcal, proteina_g: prot, ...extra });

console.log('Nutrición del equipo');
{
  const bien = filaNutricion({ planes: [PLAN], registros: [reg(0), reg(1, 1900, 130), reg(2), reg(3), reg(5), reg(9)], pesos: [{ fecha: menos(1) }, { fecha: menos(3) }, { fecha: menos(1) }, { fecha: menos(12) }] }, HOY);
  check(bien.estado === 'bien' && bien.dias7 === 5 && bien.kcalMedia === 1860 && bien.proteinaMedia === 126 && bien.pesadas7 === 2 && bien.diasSinPeso === 1 && bien.objetivo.kcal === 1900 && bien.diasPlan === 30,
    `quien va al día: sus días apuntados de 7, sus medias y sus pesadas (${bien.dias7}, ${bien.kcalMedia} kcal, P ${bien.proteinaMedia}, ${bien.pesadas7} pesadas)`);
  check(textoPlanEquipo(bien) === 'Perder grasa · 1900 kcal · P 130 g' && textoApuntado(bien) === '5 de 7 días · media 1860 kcal · P 126 g' && textoPesadas(bien) === '2 pesadas en 7 días' && textoCambios(bien) === '', 'y sus líneas');
  const sinPlan = filaNutricion({ planes: [], registros: [reg(0)], pesos: [] }, HOY);
  const cambio = filaNutricion({ planes: [PLAN], registros: [reg(0), reg(1), reg(2)], pesos: [{ fecha: menos(0) }], cambios: 2 }, HOY);
  const poco = filaNutricion({ planes: [PLAN], registros: [reg(0), reg(4)], pesos: [{ fecha: menos(0) }] }, HOY);
  const sinPeso = filaNutricion({ planes: [PLAN], registros: [reg(0), reg(1), reg(2)], pesos: [{ fecha: menos(11) }] }, HOY);
  const justo = filaNutricion({ planes: [PLAN], registros: [reg(0), reg(1), reg(2)], pesos: [{ fecha: menos(10) }] }, HOY);
  check(sinPlan.estado === 'sin_plan' && cambio.estado === 'cambio' && poco.estado === 'poco' && sinPeso.estado === 'sin_peso' && justo.estado === 'bien' && DIAS_POCO === 3 && DIAS_SIN_PESO === 10,
    'los que necesitan algo: sin plan, pide un cambio, apunta poco (menos de 3 de 7) y no se pesa (más de 10 días)');
  check(textoCambios(cambio) === 'Pide cambiar 2 recetas' && textoPesadas(sinPeso) === 'Sin pesarse desde hace 11 días' && textoPesadas(sinPlan) === 'Sin pesos' && textoApuntado(poco) === '2 de 7 días · media 1850 kcal · P 125 g' && textoPlanEquipo(sinPlan) === '', 'con sus frases');
  const nuevo = filaNutricion({ planes: [{ ...PLAN, desde: menos(3) }], registros: [reg(0)], pesos: [] }, HOY);
  check(nuevo.estado === 'bien', 'la primera semana de plan no cuenta como «apunta poco» ni «no se pesa»');
  const sinContar = filaNutricion({ planes: [{ ...PLAN, modo: 'sin_contar', kcal: null }], registros: [reg(0, null, null, { cumplido: 2 }), reg(1, null, null, { cumplido: 2 }), reg(2, null, null, { cumplido: 1 }), reg(3, null, null, { cumplido: 0 })], pesos: [{ fecha: menos(2) }] }, HOY);
  check(sinContar.estado === 'bien' && sinContar.kcalMedia === null && sinContar.cumplidos === 2 && textoPlanEquipo(sinContar) === 'Perder grasa · sin contar' && textoApuntado(sinContar) === '4 de 7 días · 2 días con su plan', 'quien no cuenta kcal: cuántos días dijo que sí siguió su plan');
  const filas = ordenarNutricion([{ nombre: 'Zoe', ...bien }, { nombre: 'Ana', ...bien }, { nombre: 'Luis', ...poco }, { nombre: 'Eva', ...sinPlan }, { nombre: 'Iván', ...cambio }, { nombre: 'Marta', ...sinPeso }]);
  check(filas.map((f) => f.nombre).join() === 'Eva,Iván,Luis,Marta,Ana,Zoe' && JSON.stringify(cuentaNutricion(filas)) === '{"sin_plan":1,"cambio":1,"poco":1,"sin_peso":1,"bien":2}' && ESTADOS_NUTRI.every((e) => NOMBRE_ESTADO_NUTRI[e]),
    'delante, quien necesita algo (y dentro de cada grupo, por nombre), con su cuenta');
  const panel = [{ atleta_id: 1, estado: 'activo', servicio: 'completo' }, { atleta_id: 2, estado: 'activo', servicio: 'entrenamiento' }, { atleta_id: 3, estado: 'activo', servicio: 'nutricion' }, { atleta_id: 4, estado: 'pausado', servicio: 'completo' },
    { atleta_id: 5, estado: 'activo', servicio: 'completo', modalidad: 'por_su_cuenta' }, { atleta_id: 6, estado: 'invitado', servicio: 'completo' }];
  check(conNutricionDeCoach(panel).map((r) => r.atleta_id).join() === '1,3', 'entran los que están en activo y llevan la nutrición con su coach (los de FBE Esencial tienen su panel)');
}

console.log('\nLa semana, de un vistazo');
{
  const R = [
    { id: 'curry', nombre: 'Pollo al curry con arroz', ingredientes: [{ nombre: 'Pechuga de pollo' }, { nombre: 'Arroz basmati' }, { nombre: 'Cebolla' }] },
    { id: 'lentejas', nombre: 'Lentejas con verduras', ingredientes: [{ nombre: 'Lentejas' }, { nombre: 'Zanahoria' }, { nombre: 'Pimiento rojo' }] },
    { id: 'salmon', nombre: 'Salmón al horno con brócoli', ingredientes: [{ nombre: 'Salmón' }, { nombre: 'Brócoli' }] },
    { id: 'yogur', nombre: 'Yogur con fresas', ingredientes: [{ nombre: 'Yogur griego' }, { nombre: 'Fresas' }] },
    { id: 'pasta', nombre: 'Pasta con atún', ingredientes: [{ nombre: 'Pasta' }, { nombre: 'Atún al natural' }] },
  ];
  let n = 0;
  const E = (dia, toma, receta_id, extra = {}) => ({ id: ++n, fecha: sumarDias('2026-12-07', dia), toma, receta_id, texto: R.find((r) => r.id === receta_id)?.nombre || extra.texto, proteina_g: 35, ...extra });
  const ENT = [E(0, 'comida', 'curry'), E(0, 'cena', 'salmon'), E(0, 'merienda', 'yogur'), E(1, 'comida', 'lentejas'), E(1, 'cena', 'pasta'), E(2, 'comida', 'curry', { proteina_g: 45 }), E(2, 'cena', null, { texto: 'Ensalada de tomate y una manzana', proteina_g: null }), E(3, 'desayuno', 'yogur')];
  const g = gruposDeEntrada(ENT[1], Object.fromEntries(R.map((r) => [r.id, r])));
  check(g.grupos.includes('pescado') && g.grupos.includes('verduras') && gruposDeEntrada({ texto: 'Ensalada de tomate y una manzana' }).grupos.sort().join() === 'frutas,verduras', 'lo que lleva cada comida, por su receta o por lo escrito a mano');
  const c = calidadSemana(ENT, R);
  check(c.principales === 6 && c.conVerdura === 5 && c.diasFruta === 3 && c.dias === 4 && c.legumbre === 1 && c.pescado === 2 && c.proteinaPrincipal === 37,
    `cuenta lo que hay en el menú: verdura en ${c.conVerdura} de ${c.principales}, fruta ${c.diasFruta} de ${c.dias} días, legumbre ${c.legumbre}, pescado ${c.pescado}, proteína ${c.proteinaPrincipal} g`);
  check(lineasCalidad(c).map((l) => `${l.titulo}: ${l.valor}`).join(' | ') === 'Verdura: en 5 de 6 comidas y cenas | Fruta: 3 de 4 días | Legumbre: 1 vez | Pescado: 2 veces | Proteína: 37 g de media por comida o cena', 'en cinco líneas, sin nota ni objetivos');
  check(calidadSemana(ENT.slice(0, 4), R) === null && MIN_PRINCIPALES === 4 && lineasCalidad(null).length === 0 && calidadSemana([...ENT, E(4, 'comida', null, { texto: 'Menú del día', fuera: true })], R).principales === 6, 'con menos de cuatro comidas y cenas no se resume; comer fuera no cuenta');
}

console.log('\nContestar a la foto de un plato');
{
  check(RESPUESTAS_PLATO.length === 5 && mensajeDePlato({ texto: 'Foto del plato' }, 'Buen plato', { cuando: 'mar 8 dic', toma: 'Comida' }) === 'Sobre tu comida del mar 8 dic: Buen plato.', 'una frase de un toque, con de qué plato habla');
  check(mensajeDePlato({ texto: 'Pollo con arroz' }, '  Más verdura la próxima vez!  ', { cuando: 'mar 8 dic', toma: 'Cena' }) === 'Sobre tu cena del mar 8 dic («Pollo con arroz»): Más verdura la próxima vez!'
    && mensajeDePlato({ texto: 'x' }, '   ') === '' && mensajeDePlato(null, 'hola') === '' && mensajeDePlato({ texto: 'Foto del plato' }, 'Bien') === 'Sobre tu plato: Bien.' && mensajeDePlato({ texto: 'x' }, 'a'.repeat(900)).length < 430,
    'o la suya, con el nombre de la comida si lo tiene; vacía, nada; y con tope');
}

console.log('\nTraer el menú de otro atleta');
{
  const A = [{ ...PLAN, kcal: 2200 }], B = [{ ...PLAN, kcal: 1900 }];
  const aj = ajusteEntre(A, B, HOY);
  check(aj.k === 0.85 && aj.deKcal === 2200 && aj.aKcal === 1900 && !aj.fuera && ajusteEntre(A, A, HOY).k === 1 && ajusteEntre(A, [], HOY).k === 1 && ajusteEntre([{ ...PLAN, modo: 'sin_contar' }], B, HOY).k === 1,
    'las cantidades se ajustan con la relación entre las kcal de los dos planes (2200 → 1900: ×0,85); si alguno no cuenta kcal, tal cual');
  const lejos = ajusteEntre([{ ...PLAN, kcal: 3600 }], [{ ...PLAN, kcal: 1500 }], HOY);
  check(lejos.k === 1 && lejos.fuera && K_MIN === 0.5 && K_MAX === 2, 'con kcal muy distintas no se ajusta y se avisa');
  const L = '2026-12-07';
  const origen = [
    { id: 1, fecha: '2026-12-07', toma: 'comida', receta_id: 'r1', texto: 'Pollo al curry', raciones: 1, kcal: 700, proteina_g: 50, carbos_g: 80, grasa_g: 18, hecho: true, orden: 1 },
    { id: 2, fecha: '2026-12-08', toma: 'cena', receta_id: 'r2', texto: 'Salmón al horno', raciones: 1.5, kcal: 600, proteina_g: 42.5, carbos_g: 20, grasa_g: 30, hecho: false, orden: 1 },
    { id: 3, fecha: '2026-12-08', toma: 'merienda', receta_id: null, texto: 'Fruta', raciones: 1, kcal: null, proteina_g: null, carbos_g: null, grasa_g: null, hecho: false, orden: 1 },
    { id: 4, fecha: '2026-12-09', toma: 'comida', receta_id: null, texto: 'Menú del día', raciones: 1, kcal: 800, fuera: true, hecho: true, orden: 1 },
    { id: 5, fecha: '2026-12-09', toma: 'cena', receta_id: 'r1', texto: 'Pollo al curry', raciones: 1, kcal: 700, proteina_g: 50, carbos_g: 80, grasa_g: 18, hecho: false, orden: 1 },
  ];
  const destino = [{ fecha: '2026-12-08', toma: 'merienda', texto: 'Fruta' }];
  const filas = filasDeOtro(origen, destino, L, aj.k);
  check(filas.length === 3 && filas[0].kcal === 595 && filas[0].proteina_g === 42.5 && filas[0].hecho === false && filas[1].raciones === 1.5 && filas[1].kcal === 510 && filas.every((f) => f.receta_id && !('id' in f) && !('atleta_id' in f)),
    'sus comidas de esa semana, escaladas y sin marcar; lo que ya estaba en la de destino y lo que comió fuera no se traen');
  const faltan = asignacionesQueFaltan(filas, { asignadasOrigen: [{ receta_id: 'r1', factor: 1.2 }, { receta_id: 'r2', factor: 1 }], asignadasDestino: [{ receta_id: 'r2' }], delEquipo: ['r9'] }, aj.k);
  check(faltan.length === 1 && faltan[0].receta_id === 'r1' && faltan[0].tomas.join() === 'comida,cena' && faltan[0].factor === 1 && asignacionesQueFaltan(filas, { asignadasDestino: [{ receta_id: 'r2' }], delEquipo: ['r1'] }, aj.k).length === 0,
    'las recetas que el otro no tiene en su recetario se le asignan a la vez, en sus comidas y con el factor ya ajustado (1,2 × 0,85 ≈ 1)');
  const fmt = (x) => x.toLocaleString('es-ES');
  check(textoTraido(3, 'Ana', aj, fmt) === '3 comidas traídas del menú de Ana, ajustadas de 2200 a 1900 kcal' && textoTraido(1, 'Ana', { k: 1 }) === '1 comida traída del menú de Ana' && /^Nada que traer/.test(textoTraido(0, 'Ana', aj)) && /sin ajustar/.test(textoTraido(2, 'Ana', lejos)), 'y lo cuenta');
}

console.log('\nEnchufado en la app');
{
  const panel = src('ui/coach/Panel.jsx'), comun = src('ui/ComidasComun.jsx'), mas = src('ui/coach/NutricionCoachMas.jsx'), eq = src('ui/coach/NutricionEquipo.jsx'), d1 = src('datos/nutricion-equipo.js'), d2 = src('datos/menu-de-otro.js'), css = src('productos.css');
  check(/const HojaNutricionEquipo = perezoso\(\(\) => import\('\.\/NutricionEquipo\.jsx'\)/.test(panel) && /data-nutri-equipo-abrir="" onClick=\{\(\) => setHoja\('nutri'\)\}/.test(panel) && /hoja === 'nutri' && <HojaNutricionEquipo filas=\{datos \|\| \[\]\} abrir=\{abrir\}/.test(panel),
    '«Nutrición del equipo», en «Más de la lista» de Atletas, en su propio trozo');
  check(/abrir\(f\.atleta_id, 'nutricion'\)/.test(eq) && /conNutricionDeCoach\(filas\)/.test(eq) && /b\.select\('planes_nutricion', \{ in: \{ atleta_id: ids \} \}\)/.test(d1) && (d1.match(/b\.select\(/g) || []).length === 4 && !/insert|update|delete|upsert/.test(d1),
    'cuatro consultas para todos a la vez, solo de lectura; al tocar a alguien, su ficha en Nutrición');
  check(/esCoach && entradas\.length > 0 && <CalidadSemana entradas=\{entradas\} recetas=\{recetario\.recetas\} \/>/.test(comun) && /No es una nota/.test(mas), '«La semana, de un vistazo», solo para el coach, en el menú del atleta; dice que no es una nota');
  check(/e\.con_foto && esCoach && atletaId && <ContestarPlato e=\{e\} atletaId=\{atletaId\} \/>/.test(comun) && /api\.enviarMensaje\(atletaId, \{ texto: t, autor: 'coach', clienteId:/.test(mas), 'bajo la foto de un plato, el coach le contesta; le llega por el chat');
  check(/esCoach && alOtro && <button class="btn" data-traer-de-otro=""/.test(comun) && /hoja === 'otro' && esCoach && <HojaMenuDeOtro/.test(comun) && /api\.asignarReceta\(datos\.destinoId, f\.receta_id, f\.tomas, \{ factor: f\.factor \}\)/.test(d2)
    && /b\.insert\('menu_comidas', filas\.map/.test(d2) && /atleta_id: datos\.destinoId/.test(d2), '«Traer el menú de otro atleta», en «Copiar o vaciar» y solo para el coach: asigna las recetas que faltan y añade las comidas');
  check(/prepararMenuDeOtro\(entorno, \{ origenId: elegido\.id, destinoId: atletaId, lunes, hoy \}\)/.test(mas) && /Traerlo/.test(mas) && /Cancelar/.test(mas), 'antes de traerlo dice cuántas comidas son y cómo se ajustan, y se puede cancelar');
  check(/\.nutri-eq-fila:not\(#n\) \{[^}]*min-height: 56px/.test(css) && !/[^\x00-\x7F]/.test(css.slice(css.indexOf('(nutricion, tanda 5)'), css.indexOf('@media (prefers-reduced-motion: reduce) { .compra-tengo'))), 'sus estilos, en ASCII y con toques grandes');
}

console.log(`\n${ok} correctas, ${fallos} fallidas`);
process.exit(fallos ? 1 : 0);
