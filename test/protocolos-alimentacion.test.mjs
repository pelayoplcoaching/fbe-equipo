// Alimentación (9/12/2026): la entrada de la sección (tu plato con tu ración, lo que sabemos, lo que se dice revisado, cuándo
// consultar antes) y sus siete protocolos (20-26), con lo de sus fichas: el contador de vasos de agua, tu ración y «Recetas con
// tu ración», lo de hoy de tus hábitos de comida y «¿Es ultraprocesado?» (grupos NOVA de Open Food Facts).
// Uso: node test/protocolos-alimentacion.test.mjs
import { readFileSync } from 'node:fs';
import * as P from '../web/src/logica/protocolos.js';
import * as A from '../web/src/logica/alimentacion.js';
import * as G from '../web/src/logica/agua.js';
import * as M from '../web/src/logica/nutricion-motor.js';
import * as AL from '../web/src/logica/alimentos.js';
import { recetasConProteina } from '../web/src/logica/recetario-equipo.js';
import { PRODUCTOS_DEMO, novaPorCodigo } from '../web/src/datos/productos.js';
import { leerAlimentacion } from '../web/src/datos/api-alimentacion.js';
import { leerHabitoAgua } from '../web/src/datos/api-agua.js';

let ok = 0, fallos = 0;
const check = (c, t) => { if (c) { ok++; console.log(`  ✓ ${t}`); } else { fallos++; console.log(`  ✗ ${t}`); } };
const lee = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const fuenteOk = (d) => /^10\.\d{4,}\//.test(d) || /^pmid:\d+$/.test(d) || /^https:\/\/[a-z.]+\.(gov|org|eu|es|int)\//.test(d) || /^https:\/\/www\.(who\.int|aesan\.gob\.es)\//.test(d) || /^https:\/\/eur-lex\.europa\.eu\//.test(d);

console.log('Los siete protocolos');
const ids = P.protocolosDe('alimentacion').map((p) => p.id);
check(ids.join() === 'comida-real,agua,proteina,verdura,oliva,pescado,fermentados' && P.resumenSeccion('alimentacion') === '7 protocolos', 'en su orden: comida de verdad, agua, proteína, verdura, aceite de oliva, pescado y fermentados (7 protocolos)');
const ps = ids.map((id) => P.protocoloPorId(id));
check(ps.every((p) => p.pasos.length === 5 && p.preguntas.length === 8 && p.consulta && p.porque.length > 100 && p.img === `protocolo-${p.id}`), 'cada uno, con cinco pasos, ocho preguntas, cuándo consultar, por qué funciona y su portada');
check(ps.every((p) => p.fuentes.length >= 1 && p.fuentes.every(([, , d]) => fuenteOk(d))), 'y sus fuentes, con su DOI, su PubMed o su página oficial');
check(ps.map((p) => p.sello).join() === 'prometedora,prometedora,solida,solida,solida,solida,debil', 'sellos: prometedora (comida de verdad y agua), sólida (proteína, verdura, aceite y pescado) y débil (fermentados, como experimento)');
check(P.protocoloPorId('pescado').semanal === 2 && P.protocoloPorId('pescado').recordatorio.dias?.join() === '2,5' && P.protocoloPorId('pescado').recordatorio.defecto === '12:00', 'el pescado va por semanas (dos), martes y viernes a las 12:00 si no eliges');
check(P.protocoloPorId('comida-real').recordatorio.minutos === -60 && P.protocoloPorId('comida-real').recordatorio.comparte?.includes('caminar') && P.protocoloPorId('oliva').recordatorio.minutos === -30, 'comida de verdad, una hora antes de comer (con la hora de «Caminar cada día»); el aceite, media hora antes');
check(P.protocoloPorId('agua').recordatorio.defecto === '07:00' && P.protocoloPorId('proteina').recordatorio.defecto === '08:00' && P.protocoloPorId('verdura').recordatorio.minutos === -60 && P.protocoloPorId('fermentados').recordatorio.defecto === '17:30', 'el agua al levantarte, la proteína en el desayuno, la verdura una hora antes de cenar y el fermentado en la merienda');
check(P.MOMENTOS.comidas[0] === 'En cada comida' && P.MOMENTOS.dia[0] === 'A lo largo del día' && P.MOMENTOS.semana[0] === 'Dos días a la semana', 'sus momentos: en cada comida, a lo largo del día y dos días a la semana');
check(P.protocoloPorId('comida-real').cifra[0] === '500 kcal' && P.protocoloPorId('proteina').cifra[0] === '1,6 g/kg' && P.protocoloPorId('fermentados').cifra[2] === 'Wastyk 2021', 'sus cifras, con su estudio (500 kcal de Hall, 1,6 g/kg de Morton, 10 semanas de Wastyk)');
check(P.protocoloPorId('pescado').preguntas.some(([q, r]) => /suplemento de omega-3/.test(q) && /no hace falta/.test(r)) && /fibrilación auricular/.test(P.protocoloPorId('pescado').consulta), 'el omega-3, solo si no come pescado (decisión de Pelayo), y cuidado con la fibrilación auricular');
check(/IMAO|tiramina/i.test(P.protocoloPorId('fermentados').consulta) && P.protocoloPorId('verdura').preguntas[7][1].includes('Un fermentado al día'), 'los fermentados, con el aviso de los IMAO; y la verdura enlaza con su protocolo');
check(P.protocoloPorId('agua').habito === 'agua' && P.protocoloPorId('proteina').habito === 'proteina' && P.protocoloPorId('verdura').habito === 'verdura', 'agua, proteína y verdura saben cuál es su hábito');

console.log('\nLa entrada');
check(A.ENTRADA_ALIMENTACION.includes('tu plan manda') && A.PLAN_MANDA === 'Si llevas plan de comida, tu plan manda: el plato te ayuda a cumplirlo.', 'la regla de fondo: si llevas plan de comida, tu plan manda');
const sumas = Object.values(A.PLATOS).map((x) => Math.round(x.partes.reduce((t, [, f]) => t + f, 0) * 100));
check(sumas.join() === '100,100' && A.PLATOS.normal.partes[0][1] === 0.5 && A.PLATOS.entreno.partes[2][1] > A.PLATOS.normal.partes[2][1], 'el plato, en dos días: medio de verdura un día normal; algo más de hidratos el de entreno duro');
check(Object.values(A.PLATOS).every((x) => x.partes.every(([, , , , id]) => P.protocoloPorId(id))) && A.JUNTO_AL_PLATO.every(([id]) => P.protocoloPorId(id)), 'cada parte del plato, y lo de junto al plato, lleva a un protocolo que existe');
check(A.PLATOS.normal.img === 'alimentacion-plato' && A.PLATOS.entreno.img === 'alimentacion-plato-entreno', 'su pareja de ilustraciones');
check(A.FUENTES_PLATO.length === 3 && A.FUENTES_PLATO.every(([, , d]) => fuenteOk(d)), 'el plato, con sus tres fuentes (AESAN, la ración y los hidratos del día de entreno)');
check(A.SABEMOS_ALI.length === 6 && A.SABEMOS_ALI.every((x) => P.SELLOS[x.sello] && x.img === `ali-${x.id}` && x.fuentes.length && x.fuentes.every(([, , d]) => fuenteOk(d))), 'lo que sabemos: seis tarjetas, con su sello, su ilustración y su fuente');
check(A.SABEMOS_ALI.flatMap((x) => x.ir || []).every(([t, id]) => t === 'protocolo' && P.protocoloPorId(id)), 'sus enlaces llevan a protocolos que existen');
check(A.DICHOS_ALI.length === 10 && A.DICHOS_ALI.every(([, v, , f]) => A.VEREDICTOS_ALI[v] && A.fuentesDichoAli(f).length && A.fuentesDichoAli(f).every(([, , d]) => fuenteOk(d))), 'lo que se dice, revisado: diez dichos, con su veredicto y su fuente');
check(A.DICHOS_ALI.find(([t]) => /riñón/.test(t))?.[1] === 'sano' && A.VEREDICTOS_ALI.sano[0] === 'Falso en riñones sanos', 'el del riñón: «Falso en riñones sanos», como en el Doc');
check(A.CONSULTAR_ALI.length === 6 && /trastorno de la conducta alimentaria/.test(A.CONSULTAR_ALI[0]) && A.CONSULTAR_ALI.some((t) => /Sintrom/.test(t)), 'cuándo consultar antes: seis casos, el primero un trastorno de la conducta alimentaria');
check(A.PREGUNTAS_ALI.length === 6 && A.PREGUNTAS_ALI.every(([, , ir]) => !ir || (ir[0] === 'pantalla' ? ir[1] === 'suplementos' : P.protocoloPorId(ir[1]))), 'seis preguntas; la de los suplementos abre la lista de la app y la del alcohol, su protocolo');
check(A.ESCUCHAR_ALI.length === 2 && A.ESCUCHAR_ALI.every(([, , url]) => /^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}$/.test(url)), 'para escuchar: dos vídeos de Pelayo');
check(new Set(A.FUENTES_ALI.map(([, , d]) => d)).size === A.FUENTES_ALI.length && A.FUENTES_ALI.length >= 20 && A.FUENTES_ALI.every(([, , d]) => fuenteOk(d)), `las fuentes de la sección, sin repetir (${A.FUENTES_ALI.length})`);
const visible = JSON.stringify([A.ENTRADA_ALIMENTACION, A.PLATOS, A.JUNTO_AL_PLATO, A.SABEMOS_ALI, A.DICHOS_ALI, A.CONSULTAR_ALI, A.PREGUNTAS_ALI, A.NOVA, A.SIN_NOVA, ...ps]);
check(!/(el|del) libro|ratones|ratas|episodio|pódcast de/i.test(visible), 'sin el libro, sin datos de animales y sin episodios de pódcast');

console.log('\nTu ración');
check(A.PROTEINA_TOMA === M.PROTEINA_TOMA && !/nutricion-motor/.test(lee('web/src/logica/alimentacion.js').replace(/^\/\/.*$/gm, '')), 'sin plan, 0,4 g por kilo: la misma cifra que el motor de nutrición (sin importarlo)');
check(A.racionProteina({ kg: 70 })?.g === 30 && A.racionProteina({ kg: 81.9 })?.g === 35 && A.racionProteina({ kg: 70 }).de === 'peso', 'con tu último peso: 70 kg, 30 g; 81,9 kg, 35 g (redondeado a 5)');
check(A.racionProteina({ plan: { proteina_toma_g: 33 } })?.g === 35 && A.racionProteina({ plan: { proteina_g: 160 }, tomas: 4 })?.g === 40 && A.racionProteina({ plan: { proteina_g: 100 }, kg: 90, tomas: 4 })?.g === 35, 'con plan: la suya, o su proteína entre tus comidas (nunca por debajo de 0,4 g por kilo)');
check(A.racionProteina({}) === null && A.racionProteina({ plan: { modo: 'sin_contar' } }) === null && A.racionProteina({ plan: { modo: 'sin_contar' }, kg: 60 })?.g === 25, 'sin plan con cifras ni peso, no se inventa; con plan sin cifras, por el peso');
check(A.textoRacion({ g: 35 }) === '35 g de proteína' && A.textoRacion(null) === 'una ración generosa' && /tu plan/.test(A.notaRacion({ g: 35, de: 'plan' })) && /0,4 g por kilo/.test(A.notaRacion({ g: 35, de: 'peso' })), '«Tu ración: 35 g de proteína» (sin peso, «una ración generosa»), con de dónde sale');

console.log('\nEl agua');
check(JSON.stringify(G.metaAgua(null)) === '{"min":6,"max":8,"deHabito":false}' && G.VASO_L === 0.25, 'sin hábito, 6-8 vasos de 250 ml');
const hl = { nombre: 'Agua', tipo: 'numero', objetivo: 2.5, unidad: 'l', icono: 'agua' }, hm = { nombre: 'Agua', tipo: 'numero', objetivo: 2000, unidad: 'ml', icono: 'agua' };
check(G.metaAgua(hl).min === 10 && G.metaAgua(hl).deHabito && G.metaAgua(hm).min === 8, 'con el hábito «Agua» de tu coach, su meta (2,5 l, 10 vasos; 2000 ml, 8)');
check(!G.esHabitoAgua({ ...hl, tipo: 'si_no' }) && !G.esHabitoAgua({ ...hl, unidad: 'vasos' }) && !G.esHabitoAgua({ ...hl, activo: false }) && G.esHabitoAgua({ nombre: 'Agua al día', tipo: 'numero', objetivo: 2, unidad: 'L', icono: 'libre' }), 'solo vale un hábito de agua en cantidad (litros o ml), activo');
check(G.conVaso(1.6, hl, 1) === 1.85 && G.conVaso(0.25, hl, -1) === null && G.conVaso(null, hl, 1) === 0.25 && G.conVaso(500, hm, 1) === 750, 'cada vaso suma 250 ml al hábito, sin perder lo que no era un vaso justo; a cero, se borra');
check(G.vasosDe(1.6, hl) === 6 && G.vasosDe(null) === 0 && G.vasosDe(750, hm) === 3, 'lo apuntado, en vasos');
check(G.textoVasos(1, G.metaAgua(null)) === '1 vaso de 6-8' && G.textoVasos(9, G.metaAgua(hl)) === '9 vasos de 10' && G.aguaCumplida(6, G.metaAgua(null)) && !G.aguaCumplida(5, G.metaAgua(null)), '«1 vaso de 6-8»; la meta se cumple desde 6');
check(G.vasosGuardados({ fecha: '2026-12-09', n: 4 }, '2026-12-09') === 4 && G.vasosGuardados({ fecha: '2026-12-08', n: 4 }, '2026-12-09') === 0 && G.vasosGuardados({ fecha: '2026-12-09', n: 99 }, '2026-12-09') === 40, 'sin hábito, los del día en el móvil (otro día, de cero; como mucho 40)');

console.log('\n¿Es ultraprocesado?');
check(A.textoNova(4).titulo === 'Ultraprocesado' && A.textoNova(1).tono === 'ok' && A.textoNova(7) === null && A.textoNova(null) === null, 'los cuatro grupos NOVA, con su color; otro número, nada');
check(/nova_group/.test(AL.urlNova('8410000000001')) && /ingredients_text_es/.test(AL.urlNova('8410000000001')) && !/nova_group/.test(AL.urlProducto('8410000000001')), 'se pide el grupo y los ingredientes aparte (lo de los macros no cambia)');
const x = AL.novaDeOFF({ code: '84 1000', product_name_es: 'Galletas', nova_group: '4', ingredients_text: 'Harina, azúcar', image_front_small_url: 'https://evil.com/x.jpg' });
check(x.nova === 4 && x.nombre === 'Galletas' && x.ingredientes === 'Harina, azúcar' && x.imagen === null && x.codigo === '841000', 'del producto, el grupo, el nombre y los ingredientes (y solo fotos de Open Food Facts)');
check(AL.novaDeOFF({ code: '1', nova_group: 9 }).nova === null && AL.leerRespuestaNova({ status: 0 }) === null && AL.novaDeOFF(null) === null, 'sin grupo válido o sin producto, nada');
check(PRODUCTOS_DEMO.every((p) => [1, 2, 3, 4].includes(p.nova_group) && p.ingredients_text_es), 'la demo trae su grupo y sus ingredientes');
const demo = await novaPorCodigo({ modo: 'demo' }, '2000000000022');
check(demo?.nova === 4 && /dextrosa/.test(demo.ingredientes), 'en la demo, sin salir a la red: el pavo en lonchas, ultraprocesado');
let error = null; try { await novaPorCodigo({ modo: 'demo' }, '123'); } catch (e) { error = e.message; }
check(/no es de un producto/.test(error || ''), 'un código mal escrito no se busca');

console.log('\nRecetas con tu ración');
const rs = [{ id: 'a', proteina_g: 20 }, { id: 'b', proteina_g: 42 }, { id: 'c', proteina_g: 35 }, { id: 'd', proteina_g: null }];
check(recetasConProteina(rs, 35).map((r) => r.id).join() === 'b,c' && recetasConProteina(rs, null) === rs, 'las que llegan a tu ración, de más a menos (sin ración, todas)');
check(recetasConProteina(rs, 30, (r) => (r.proteina_g == null ? null : r.proteina_g * 0.8)).map((r) => r.id).join() === 'b', 'con la ración que se ve (la ajustada a ti)');

console.log('\nLo que lee');
const filas = {
  planes_nutricion: [{ desde: '2026-11-01', proteina_g: 160 }, { desde: '2026-12-20', proteina_g: 999 }],
  pesos: [{ fecha: '2026-12-08', kg: 80 }], comidas_atleta: [{ tomas: ['desayuno', 'comida', 'merienda', 'cena'] }],
  habitos: [{ id: 'h1', nombre: 'Proteína', tipo: 'numero', objetivo: 120, unidad: 'g', icono: 'proteina' }, { id: 'h2', nombre: 'Agua', tipo: 'numero', objetivo: 2, unidad: 'l', icono: 'agua' }, { id: 'h3', nombre: 'Fruta', tipo: 'numero', objetivo: 5, unidad: 'raciones', icono: 'verdura', activo: false }],
  registros_habito: [{ habito_id: 'h1', fecha: '2026-12-09', valor: 60 }, { habito_id: 'h2', fecha: '2026-12-09', valor: 1.5 }],
};
const b = { select: async (t, f = {}) => (filas[t] || []).filter((r) => (!f.eq?.fecha || r.fecha === f.eq.fecha) && (!f.eq?.habito_id || r.habito_id === f.eq.habito_id) && (!f.in?.habito_id || f.in.habito_id.includes(r.habito_id))) };
const d = await leerAlimentacion(b, 'at1', '2026-12-09');
check(d.racion?.g === 40 && d.racion.de === 'plan' && d.conPlan, 'tu ración, la del plan que vale hoy (160 g entre 4 comidas: 40 g), no la de uno que empieza más adelante');
check(d.habitos.proteina?.hoy === 60 && !d.habitos.verdura, 'tu hábito «Proteína», con lo de hoy; el de fruta archivado no cuenta');
const ag = await leerHabitoAgua(b, 'at1', '2026-12-09');
check(ag.habito?.id === 'h2' && ag.habito.hoy === 1.5, 'y aparte, el hábito «Agua» con lo de hoy');
check((await leerHabitoAgua({ select: async () => { throw new Error('x'); } }, 'at1')).habito === null && (await leerAlimentacion({ select: async () => { throw new Error('x'); } }, 'at1')).racion === null, 'si no se puede leer, nada (la pantalla dice lo de siempre)');

console.log('\nEn la app');
const pr = lee('web/src/ui/Protocolos.jsx'), ent = lee('web/src/ui/AlimentacionEntrada.jsx'), fi = lee('web/src/ui/AlimentacionFicha.jsx'), ca = lee('web/src/ui/ContadorAgua.jsx'), hoyT = lee('web/src/ui/TarjetaProtocolos.jsx');
check(/sec\.id === 'alimentacion'/.test(pr) && /<EntradaAlimentacion alIr=\{alIr\}>/.test(pr) && /<ExtraAlimentacion p=\{p\}/.test(pr), 'Protocolos: la entrada en su sección y lo de cada protocolo en su ficha');
check(/<AguaHoy hecho=/.test(hoyT) && !/logica\/alimentacion|api-alimentacion/.test(ca + lee('web/src/datos/api-agua.js')), 'la tarjeta de Hoy, con los vasos, sin arrastrar lo demás de Alimentación');
check(/HojaSuplementos/.test(ent) && /pantalla/.test(ent) && /!propio/.test(ent), 'la pregunta de los suplementos abre su lista (no en el modo atleta del coach)');
check(/pedirBusqueda\('recetas-proteina'/.test(fi) && /tomarBusqueda\('recetas-proteina'\)/.test(lee('web/src/ui/RecetarioEquipo.jsx')) && /fbe-comidas-vista/.test(fi), '«Recetas con tu ración»: le pide al recetario las que llegan, en Recetas o en Comidas');
check(/import\('\.\/atleta\/Productos\.jsx'\)/.test(fi) && /novaPorCodigo/.test(fi), '«¿Es ultraprocesado?»: el escáner de la app, que se carga solo al abrirlo');
check(/fbe-habito/.test(ca) && /fbe-habito/.test(lee('web/src/ui/atleta/Habitos.jsx')), 'los vasos y los anillos de hábitos de Hoy se avisan entre sí');
check(/pestanas=\{TABS\.map/.test(lee('web/src/ui/atleta/AtletaApp.jsx')), 'Protocolos sabe qué pestañas hay (para llevar a las recetas)');
const css = lee('web/src/protocolos.css');
const bloque = css.slice(css.indexOf('/* (9/12/2026) Alimentación:'));
check(bloque.length > 1000 && !/#[0-9a-f]{3,8}\b/i.test(bloque) && /prefers-reduced-motion: no-preference/.test(bloque) && /:root\[data-theme="dark"\] \.prot-agua/.test(bloque), 'sus estilos: con tokens (y el azul del agua en oscuro), y lo que se mueve, solo sin «reducir movimiento»');
check(/^[\x00-\x7f]*$/.test(bloque.replace(/\/\*[\s\S]*?\*\//g, '')), 'el CSS nuevo, solo ASCII');

console.log(`\n${ok} correctas, ${fallos} fallidas`);
process.exit(fallos ? 1 : 0);
