// Nutrición, tanda 4: FBE Esencial (9/12/2026; visto bueno de Pelayo a las tandas el 9/12, 16:42, y «continúa con todo lo demás»
// a las 21:45). Tus alimentos (R7), la propuesta de menú con el recetario del equipo (N3), la pausa de dieta (R17) y «Días de
// más», encendido. Lógica pura y que la app lo tenga enchufado. Uso: node test/nutricion-esencial.test.mjs
import { readFileSync } from 'node:fs';
import { ALIMENTOS, GRUPOS_ALIMENTOS, MAX_SI, MAX_NO, alimento, alimentosDeGrupo, buscarAlimentos, limpiarAlimentos, tocarAlimento, estadoAlimento, textoAlimentos,
  alimentosDeReceta, llevaAlimento, valeParaForma, recetasParaTi, CLAVE_ALIMENTOS } from '../web/src/logica/tus-alimentos.js';
import { candidatasDeEquipo, recetarioParaRellenar, proteinaDeLaToma, CANDIDATAS_PRINCIPAL, CANDIDATAS_LIGERA } from '../web/src/logica/menu-propuesto.js';
import { ajusteParaTi } from '../web/src/logica/recetario-equipo.js';
import { rellenarSemana } from '../web/src/logica/rellenar/index.js';
import { CLAVE_PAUSA, planConPausa, cifrasPausa, pausaDesde, esPausa, enPausa, diasDePausa, semanasSinPausa, ofrecerPausa, conPausa, textoPausa, pausaReciente, REOFRECER_DIAS } from '../web/src/logica/pausa-dieta.js';
import { objetivoDelDia, planParaPeso } from '../web/src/logica/nutricion.js';
import { revisionDeHoy, PORQUE_TRAS_PAUSA } from '../web/src/logica/nutricion-revision.js';
import { APAGADO, encendido } from '../web/src/logica/esencial-respuestas.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
const src = (r) => readFileSync(new URL(`../web/src/${r}`, import.meta.url), 'utf8');

console.log('Tus alimentos: la lista');
{
  const ids = ALIMENTOS.map((a) => a[0]);
  check(ids.length >= 75 && ids.length <= 90 && new Set(ids).size === ids.length && ids.every((id) => /^[a-z0-9_]+$/.test(id)), `unos 80 alimentos, sin repetir y con ids que la base acepta (${ids.length})`);
  check(GRUPOS_ALIMENTOS.length === 8 && GRUPOS_ALIMENTOS.every(([g]) => alimentosDeGrupo(g).length >= 6) && ALIMENTOS.every((a) => GRUPOS_ALIMENTOS.some(([g]) => g === a[2]) && a[3].length >= 1 && a[3].every((p) => p === p.toLowerCase() && !/[áéíóúñü]/.test(p))),
    'ocho grupos, todos con alimentos, y cada alimento con sus palabras (sin tildes)');
  check(MAX_SI === 15 && MAX_NO === 10 && CLAVE_ALIMENTOS === 'comida:alimentos' && /^[a-z_]{2,24}:[A-Za-z0-9_-]{1,64}$/.test(CLAVE_ALIMENTOS), 'hasta 15 que le gustan y 10 que no come (como en la base), y su clave en el árbol');
  check(buscarAlimentos('atun').map((a) => a.id).join() === 'atun' && buscarAlimentos('SKYR')[0]?.id === 'yogur' && buscarAlimentos('zzz').length === 0 && buscarAlimentos('').length === ids.length && alimento('nada') === null,
    'el buscador: por el nombre o por sus palabras, sin tildes ni mayúsculas');
  const x = limpiarAlimentos({ si: ['pollo', 'pollo', 'inventado', 'atun'], no: ['atun', 'ajo'] });
  check(x.si.join() === 'pollo' && x.no.join() === 'atun,ajo', 'en limpio: solo los de la lista, sin repetir, y lo que no come no puede estar entre lo que le gusta');
  check(limpiarAlimentos({ si: ids.slice(0, 40), no: ids.slice(40, 70) }).si.length === 15 && limpiarAlimentos({ si: ids.slice(0, 40), no: ids.slice(40, 70) }).no.length === 10 && limpiarAlimentos(null).si.length === 0, 'con sus topes; y sin nada, vacío');
  let t = tocarAlimento({}, 'pollo');
  const e1 = estadoAlimento(t, 'pollo'); t = tocarAlimento(t, 'pollo');
  const e2 = estadoAlimento(t, 'pollo'); t = tocarAlimento(t, 'pollo');
  check(e1 === 'si' && e2 === 'no' && estadoAlimento(t, 'pollo') === null, 'un toque, le gusta; otro, no lo come; otro, sin marcar');
  const lleno = { si: ids.slice(0, 15), no: [] };
  check(estadoAlimento(tocarAlimento(lleno, ids[20]), ids[20]) === 'no' && tocarAlimento({ si: ids.slice(0, 15), no: ids.slice(15, 25) }, ids[30]).no.length === 10, 'con los 15 llenos, el toque pasa a «no»; con todo lleno, no cambia nada');
  check(textoAlimentos({ si: ['pollo', 'atun'], no: ['ajo'] }) === '2 que te gustan · 1 que no comes' && textoAlimentos({ si: ['pollo'] }) === '1 que te gusta' && textoAlimentos({}) === '', 'lo elegido, en una línea');
}

console.log('\nTus alimentos: en una receta');
const R = (nombre, ingredientes, extra = {}) => ({ id: nombre, nombre, ingredientes: ingredientes.map((n) => ({ nombre: n })), etiquetas: [], tomas: ['comida', 'cena'], kcal: 500, proteina_g: 35, carbos_g: 50, grasa_g: 15, raciones: 1, ...extra });
{
  const tosta = R('Tostada de atún, tomate y aguacate', ['pan integral', 'Atún al natural', 'tomates', 'aguacate']);
  check(alimentosDeReceta(tosta).sort().join() === 'aguacate,atun,pan,tomate' && llevaAlimento(tosta, ['atun']) && !llevaAlimento(tosta, ['pollo', 'ajo']) && !llevaAlimento(tosta, []),
    'por el nombre y los ingredientes, sin tildes y en plural («tomates» es tomate)');
  check(!llevaAlimento(R('Empanada', ['pan rallado fino', 'empanadilla']), ['pasta']) && llevaAlimento(R('Ensalada', ['nueces peladas']), ['nueces']) && !llevaAlimento(R('Pollo al ajillo', ['pechuga']), ['ajo']) && llevaAlimento(R('Pollo al ajillo', ['pechuga', 'ajos']), ['ajo']),
    'la palabra entera: «ajillo» no es ajo; «nueces» sí es nuez');
  const lomo = R('Lomo con pimientos', ['lomo de cerdo', 'pimiento rojo']);
  const merluza = R('Merluza en salsa verde', ['merluza', 'almejas']);
  const tofu = R('Tofu con verduras', ['tofu', 'brócoli'], { etiquetas: ['Vegana'] });
  const tortilla = R('Tortilla de patata', ['huevos', 'patata', 'cebolla'], { etiquetas: ['vegetariana'] });
  check(!valeParaForma(lomo, 'sin_cerdo') && valeParaForma(merluza, 'sin_cerdo') && !valeParaForma(merluza, 'sin_pescado') && valeParaForma(lomo, 'sin_pescado') && valeParaForma(lomo, 'omnivora') && valeParaForma(lomo),
    'su forma de comer: sin cerdo y sin pescado, por lo que lleva');
  check(valeParaForma(tofu, 'vegana') && valeParaForma(tofu, 'vegetariana') && valeParaForma(tortilla, 'vegetariana') && !valeParaForma(tortilla, 'vegana') && !valeParaForma(lomo, 'vegetariana'),
    'vegetariana y vegana, por la etiqueta de la receta (la vegana vale también para la vegetariana)');
  const sinEtq = [lomo, merluza, { ...tofu, etiquetas: [] }, { ...tortilla, etiquetas: [] }];
  check(recetasParaTi(sinEtq, { forma: 'vegetariana' }).map((r) => r.nombre).join() === 'Tofu con verduras,Tortilla de patata' && recetasParaTi(sinEtq, { forma: 'vegana' }).map((r) => r.nombre).join() === 'Tofu con verduras',
    'si el recetario no etiqueta ninguna, por lo que lleva: sin carne ni pescado (y la vegana, sin huevo ni lácteos)');
  check(recetasParaTi([lomo, merluza, tofu, tortilla], { no: ['huevo', 'tofu'] }).map((r) => r.nombre).join() === 'Lomo con pimientos,Merluza en salsa verde' && recetasParaTi([lomo, merluza], {}).length === 2,
    'fuera las recetas que llevan lo que no come; sin nada marcado, todas');
}

console.log('\nLa propuesta de menú con el recetario del equipo');
{
  const tomas = ['desayuno', 'comida', 'merienda', 'cena'];
  const equipo = [
    R('Pollo con arroz', ['pechuga de pollo', 'arroz'], { kcal: 600, proteina_g: 48 }),
    R('Salmón con patata', ['salmón', 'patata'], { kcal: 620, proteina_g: 40 }),
    R('Lentejas con verduras', ['lentejas', 'zanahoria'], { kcal: 480, proteina_g: 24 }),
    R('Pasta con tomate', ['pasta', 'tomate'], { kcal: 560, proteina_g: 14 }),
    R('Salsa de yogur', ['yogur'], { kcal: 60, proteina_g: 3, libro: { capitulo: 'Salsas y básicos' } }),
    R('Tortilla de claras', ['claras de huevo'], { kcal: 150, proteina_g: 24, tomas: ['cena'] }),
    R('Porridge', ['avena', 'leche'], { kcal: 400, proteina_g: 22, tomas: ['desayuno'] }),
    R('Yogur con fruta', ['yogur', 'fresas'], { kcal: 250, proteina_g: 18, tomas: ['desayuno', 'merienda'] }),
  ];
  const ajuste = (r, t) => ajusteParaTi(r, { tomas, kcalDia: 2000, toma: t });
  const base = { tomas, kcalDia: 2000, proteinaDia: 150, ajuste };
  check(proteinaDeLaToma(150, 'comida', tomas) > proteinaDeLaToma(150, 'merienda', tomas) && tomas.reduce((s, t) => s + proteinaDeLaToma(150, t, tomas), 0) >= 148 && proteinaDeLaToma(null, 'comida', tomas) === null && proteinaDeLaToma(150, 'recena', tomas) === null,
    'la proteína de cada comida: la del día, repartida como las kcal entre las comidas que hace');
  const comida = candidatasDeEquipo(equipo, 'comida', base);
  check(comida.length === 4 && !comida.some((c) => /Salsa|Tortilla|Porridge|Yogur/.test(c.receta.nombre)), 'para la comida: las recetas de esa comida, sin salsas ni básicos');
  check(comida[0].receta.nombre === 'Pollo con arroz' && comida.at(-1).receta.nombre === 'Pasta con tomate' && comida.every((c) => c.factor > 0 && Math.abs(c.kcal - 700) < 60),
    `delante, las que llegan a su proteína de esa comida; todas, ajustadas a sus kcal (${comida.map((c) => `${c.receta.nombre} ×${c.factor} P${Math.round(c.proteina)}`).join(', ')})`);
  const conGusto = candidatasDeEquipo(equipo, 'comida', { ...base, alimentos: { si: ['salmon'], no: ['lentejas'] } });
  check(conGusto[0].receta.nombre === 'Salmón con patata' && conGusto[0].gusta.join() === 'salmon' && !conGusto.some((c) => /Lentejas/.test(c.receta.nombre)), 'lo que le gusta sube; lo que no come, no sale');
  check(candidatasDeEquipo(equipo, 'comida', { ...base, forma: 'sin_pescado' }).every((c) => !/Salmón/.test(c.receta.nombre)) && candidatasDeEquipo(equipo, 'comida', { ...base, noComo: ['pasta'] }).every((c) => !/Pasta/.test(c.receta.nombre))
    && candidatasDeEquipo(equipo, 'comida', { ...base, favoritas: ['Lentejas con verduras'] }).find((c) => /Lentejas/.test(c.receta.nombre)).favorita, 'también con su forma de comer, con lo que escribió en «No como…» y con sus favoritas');
  const cena = candidatasDeEquipo(equipo, 'cena', base);
  check(cena.findIndex((c) => /Tortilla de claras/.test(c.receta.nombre)) > 0 && cena.find((c) => /Tortilla de claras/.test(c.receta.nombre)).factor > 1.75, 'una ración muy estirada baja puestos');
  const vacio = { tomas, opcional: null, porToma: {}, recetas: [], asignaciones: [] };
  const rr = recetarioParaRellenar(vacio, { ...base, equipo });
  check(rr.delEquipo.join() === tomas.join() && rr.sinNada.length === 0 && tomas.every((t) => rr.porToma[t].length >= 1 && rr.porToma[t].length <= (['comida', 'cena'].includes(t) ? CANDIDATAS_PRINCIPAL : CANDIDATAS_LIGERA))
    && rr.porToma.comida.every((a) => String(a.id).startsWith('equipo-') && a.receta && a.toma === 'comida' && a.factor > 0), 'quien no tiene recetas suyas: un recetario con las mejores del equipo para cada comida, como si fueran suyas');
  const suya = { id: 'a1', receta_id: 'x', receta: R('La de mi coach', ['pollo']), toma: 'comida', factor: 1 };
  const mixto = recetarioParaRellenar({ ...vacio, porToma: { comida: [suya] } }, { ...base, equipo });
  check(mixto.porToma.comida.length === 1 && mixto.porToma.comida[0].id === 'a1' && mixto.delEquipo.join() === 'desayuno,merienda,cena', 'la comida que ya tiene recetas suyas se queda con las suyas (se las puso su coach)');
  const lleno = { ...vacio, porToma: Object.fromEntries(tomas.map((t) => [t, [suya]])) };
  check(recetarioParaRellenar(lleno, { ...base, equipo }) === lleno && recetarioParaRellenar(vacio, { ...base, equipo: [] }) === vacio && recetarioParaRellenar(null, {}) === null, 'con recetas suyas en todo, o sin recetario del equipo, el mismo recetario');
  const sin = recetarioParaRellenar(vacio, { ...base, equipo, alimentos: { no: ['avena', 'yogur'] } });
  check(sin.sinNada.join() === 'desayuno,merienda' && sin.delEquipo.join() === 'comida,cena', 'si con lo que no come no queda nada para una comida, lo dice');
  check(!rr.porToma.cena.some((a) => /Tortilla de claras/.test(a.receta.nombre)) && rr.porToma.cena.length === 4, 'la que ni estirada llega a las kcal de esa comida no se propone si hay otras que encajan');
  const sem = rellenarSemana({ recetario: rr, entradas: [], anteriores: [], diasSin: [], lunes: '2026-12-14', hoy: '2026-12-14', modo: 'variada', intento: 0, atletaId: 'a' });
  const porDia = {};
  for (const p of sem.propuestas) { (porDia[p.fecha] ||= { kcal: 0, n: 0 }); porDia[p.fecha].kcal += Number(p.asignacion.receta.kcal) * p.asignacion.factor; porDia[p.fecha].n++; }
  check(sem.propuestas.length === 28 && Object.values(porDia).every((d) => d.n === 4 && Math.abs(d.kcal - 2000) <= 150), `y «Rellenar la semana» trabaja con él: 28 comidas, cada día cerca de sus kcal (${Object.values(porDia).map((d) => Math.round(d.kcal)).join(', ')})`);
}

console.log('\nLa pausa de dieta (R17)');
{
  const hoy = '2026-12-09';
  const plan = { desde: '2026-08-01', fase: 'perder', ritmo_pct: -0.5, modo: 'macros', kcal: 1900, mantenimiento: 2350, carbos_g: 200, proteina_g: 150 };
  const planes = [plan];
  check(planConPausa(plan) && !planConPausa({ ...plan, fase: 'mantener' }) && !planConPausa({ ...plan, modo: 'sin_contar' }) && !planConPausa({ ...plan, mantenimiento: null }) && !planConPausa({ ...plan, mantenimiento: 1900 }) && !planConPausa(null),
    'solo con un plan para perder grasa que cuente kcal y tenga su mantenimiento por encima');
  check(cifrasPausa(plan).kcal === 2350 && cifrasPausa(plan).carbos === 313 && cifrasPausa({ ...plan, mantenimiento: 2343 }).kcal === 2340 && cifrasPausa({ ...plan, carbos_g: null }).carbos === null,
    'en la pausa toca su mantenimiento, de 10 en 10, y la diferencia va en hidratos');
  const e = pausaDesde(hoy);
  check(e.desde === hoy && e.hasta === '2026-12-22' && esPausa(e) && enPausa(e, hoy) && enPausa(e, '2026-12-22') && !enPausa(e, '2026-12-23') && diasDePausa(e, hoy) === 14 && diasDePausa(e, '2026-12-22') === 1 && diasDePausa(e, '2026-12-23') === 0 && !esPausa({ no: hoy }) && !esPausa(null),
    'dos semanas justas: 14 días contando hoy');
  check(ofrecerPausa({ plan, planes, estado: null, hoy }) && !ofrecerPausa({ plan, planes, estado: null, hoy, tca: true }) && !ofrecerPausa({ plan, planes: [{ ...plan, desde: '2026-10-01' }], estado: null, hoy })
    && !ofrecerPausa({ plan: { ...plan, modo: 'sin_contar' }, planes, estado: null, hoy }), 'se ofrece a las 12 semanas seguidas en déficit; nunca con antecedente de trastorno de la conducta alimentaria');
  check(REOFRECER_DIAS === 28 && !ofrecerPausa({ plan, planes, estado: { no: '2026-12-01' }, hoy }) && ofrecerPausa({ plan, planes, estado: { no: '2026-11-01' }, hoy }) && !ofrecerPausa({ plan, planes, estado: e, hoy }),
    'si dice «Ahora no», se vuelve a ofrecer a las 4 semanas; con una en marcha, no');
  check(semanasSinPausa(planes, e, hoy) === 0 && semanasSinPausa(planes, e, '2027-01-20') === 4 && !ofrecerPausa({ plan, planes, estado: e, hoy: '2027-01-20' }) && ofrecerPausa({ plan, planes, estado: e, hoy: '2027-03-17' }) && semanasSinPausa(planes, null, hoy) >= 12,
    'tras una pausa, la cuenta de las 12 semanas empieza de nuevo');
  const conP = conPausa(planes, e, hoy)[0];
  check(conP.pausa.activa && objetivoDelDia(conP, true, '2026-12-15').kcal === 2350 && objetivoDelDia(conP, true, '2026-12-15').carbos === 313 && objetivoDelDia(conP, true, '2026-12-15').pausa === true && objetivoDelDia(conP, true, '2026-12-15').proteina === 150
    && objetivoDelDia(conP, true, '2026-12-23').kcal === 1900 && objetivoDelDia(conP, true, '2026-12-08').kcal === 1900 && objetivoDelDia(conP, true).kcal === 2350,
    'en sus días toca el mantenimiento (la proteína no cambia); antes y después, su plan; sin fecha, lo de hoy');
  check(!conPausa(planes, e, '2027-01-20')[0].pausa.activa && objetivoDelDia(conPausa(planes, e, '2027-01-20')[0], true).kcal === 1900 && conPausa(planes, { no: hoy }, hoy) === planes && conPausa(planes, null, hoy) === planes && plan.pausa === undefined,
    'acabada, vuelve solo a su plan; y el plan guardado no se toca');
  const conMas = { ...conP, dias_mas: { dias: [6], kcalMas: 2350, kcalResto: 1830, carbosMas: 313, carbosResto: 180 } };
  check(objetivoDelDia(conMas, true, '2026-12-12').kcal === 2350 && objetivoDelDia(conMas, true, '2026-12-14').kcal === 2350 && objetivoDelDia(conMas, true, '2026-12-28').kcal === 1830, 'durante la pausa mandan sus cifras, no las de los días de más');
  check(textoPausa(conP, 'martes 22 dic') === 'Pausa de dieta hasta el martes 22 dic: 2350 kcal al día. Después vuelves a tus 1900.' && CLAVE_PAUSA === 'comida:pausa', 'y lo dice con sus cifras');
  check(pausaReciente(e, hoy) && pausaReciente(e, '2027-01-10') && !pausaReciente(e, '2027-02-10') && !pausaReciente({ no: hoy }, hoy) && !pausaReciente(pausaDesde('2026-12-20'), hoy), 'la revisión de cada 4 semanas sabe si hubo pausa en estas semanas');
  check(planParaPeso(conP).fase === 'mantener' && planParaPeso(conP).ritmo_pct === 0 && planParaPeso(plan) === plan && planParaPeso(null) === null && planParaPeso(conPausa(planes, e, '2027-01-20')[0]).fase === 'perder',
    'y el peso se lee contra mantener mientras dura (después, otra vez contra su plan)');
  const rev = src('logica/nutricion-revision.js');
  check(/entrada\.pausaReciente && res\.tipo === 'baja'\) return \{ \.\.\.res, tipo: 'bien', delta: 0, nuevo: null, porque: PORQUE_TRAS_PAUSA \}/.test(rev) && /pausaReciente: pausaReciente\(r\.plan\?\.pausa, hoy\)/.test(rev) && /pausa/.test(PORQUE_TRAS_PAUSA) && revisionDeHoy(null) === null,
    'y no baja las kcal por el peso de las semanas de pausa');
}

console.log('\nEnchufado en la app');
{
  check(!APAGADO.has('dias_mas') && encendido('dias_mas'), '«Días de más», encendido para todos');
  const comida = src('ui/atleta/EsencialComida.jsx'), pausa = src('ui/atleta/EsencialPausa.jsx'), api = src('datos/api.js'), nut = src('logica/nutricion.js');
  check(/\{motor && <PausaDieta r=\{r\} alCambiar=\{alCambiar\} \/>\}/.test(comida) && /perezoso\(\(\) => import\('\.\/EsencialPausa\.jsx'\), 'PausaDieta'/.test(comida) && /d\.datos\.tca/.test(pausa) && /ofrecerPausa\(\{ plan, planes: r\?\.planes \|\| \[\], estado, hoy, tca: d\.datos\.tca \}\)/.test(pausa),
    'la pausa, en su tarjeta bajo «Nutrición de hoy» (su propio trozo), nunca con trastorno de la conducta alimentaria');
  check(/m\.planesConPausa\(b, atletaId, planes1, hoy\)/.test(api) && /pz\.desde <= String\(fecha\)\.slice\(0, 10\)/.test(nut) && /planesConPausa\(backend, atleta\.id, ps, hoyISO\(\)\)/.test(src('ui/atleta/Comidas.jsx')),
    'sus días de pausa llegan a «Nutrición de hoy», al menú y a las recetas ajustadas');
  check(/planesConPausa\(backend, atleta\.id, ps, hoyISO\(\)\)/.test(src('ui/atleta/MenuHoy.jsx')) && /estadoPeso\(ritmo, planParaPeso\(planVigente\(planes\.datos \|\| \[\], hoy\)\)/.test(src('ui/atleta/Hoy.jsx')),
    'y a Hoy: lo que lleva comido contra el mantenimiento, y su tendencia de peso contra mantener');
  const datosPausa = src('datos/api-pausa.js'), datosAl = src('datos/api-alimentos.js');
  check(/guardarArbol\(b, atletaId, CLAVE_PAUSA, pausaDesde\(hoy\)\)/.test(datosPausa) && /guardarArbol\(b, atletaId, CLAVE_PAUSA, \{ no: hoy \}\)/.test(datosPausa) && /guardarArbol\(b, atletaId, CLAVE_ALIMENTOS, limpio\)/.test(datosAl) && /perfil\.alimentos_si/.test(datosAl),
    'la pausa y los alimentos se guardan en el árbol (sin migración); sin elegir ahí, vale lo del cuestionario');
  check(/ayer < estado\.desde \? \{ no: estado\.desde \} : \{ desde: estado\.desde, hasta: ayer \}/.test(datosPausa), 'terminada el mismo día que la empezó, queda como «Ahora no» (no se vuelve a ofrecer al momento)');
  const rell = src('ui/RellenarSemana.jsx'), rec = src('ui/RecetarioEquipo.jsx'), motor = src('ui/atleta/EsencialNutricionMotor.jsx'), hoyM = src('ui/atleta/MenuHoy.jsx'), comun = src('ui/ComidasComun.jsx');
  check(/recetarioParaRellenar\(suyo, \{/.test(rell) && /alimentos: alimentos\.datos, forma: alimentos\.datos\?\.forma \|\| 'omnivora'/.test(rell) && /recetas del recetario del equipo, ajustadas a/.test(rell) && /data-sin-nada/.test(rell),
    '«Rellenar la semana» propone con el recetario del equipo a quien no tiene recetas puestas, con sus alimentos');
  check(/recetasParaTi\(recetas, \{ no: alimentos\.datos\.no, forma: alimentos\.datos\.forma \}\)/.test(rec) && /useAlimentos\(esCoach \? null : atletaId\)/.test(rec) && /data-tus-alimentos/.test(rec),
    'el recetario oculta al atleta lo que no come y lo que no va con su forma de comer (al coach, no)');
  check(/<SelectorAlimentos valor=\{\{ si: d\.alimentosSi, no: d\.alimentosNo \}\}/.test(motor) && /guardarAlimentos\(backend, atleta\.id, \{ si: d\.alimentosSi, no: d\.alimentosNo \}\)/.test(motor) && /No es un control de alergias/.test(src('ui/atleta/TusAlimentos.jsx')),
    'el cuestionario de nutrición pregunta los alimentos (opcional) y avisa de que no es un control de alergias');
  check(/atleta\?\.modalidad === 'por_su_cuenta' && !!recetario\.datos && !recetario\.datos\.asignaciones\.length/.test(hoyM) && /pedirRellenar\(\); irA\('comidas'\)/.test(hoyM) && /hayPeticionDeRellenar\(\)\) setHoja\('rellenar'\)/.test(comun),
    'en Hoy, «Proponme la semana» para quien va por su cuenta y no tiene recetas: Comidas abre la propuesta');
}

console.log('\nSus ilustraciones (las 10 que rehízo Pelayo el 9/12)');
{
  const lista = JSON.parse(src('datos/imagenes-esencial.json'));
  const ids = ['esencial-nutri-alimentos', 'esencial-nutri-menu', ...GRUPOS_ALIMENTOS.map(([g]) => `esencial-grupo-${g}`)];
  check(ids.length === 10 && ids.every((id) => lista[id] && lista[id].proporcion.join() === '16,9' && Object.keys(lista[id].archivos).join() === '240,720,1080' && /^#[0-9a-f]{6}$/.test(lista[id].color)
    && Object.values(lista[id].archivos).every((r) => { try { return readFileSync(new URL(`../web/${r}`, import.meta.url)).length > 800; } catch { return false; } })),
    'las diez, apuntadas y con sus tres archivos: «Tus alimentos», el menú y una por grupo de alimentos');
  const tus = src('ui/atleta/TusAlimentos.jsx'), rell = src('ui/RellenarSemana.jsx');
  check(/<ArteMini id=\{`esencial-grupo-\$\{g\}`\} tamanos="56px" \/>/.test(tus) && /<Arte id="esencial-nutri-alimentos" \/>/.test(tus) && /perezoso\(\(\) => import\('\.\/EsencialArte\.jsx'\), 'ArteMini'/.test(tus),
    'en «Tus alimentos»: la franja arriba y la miniatura de cada grupo (llegan aparte: sin ellas, la lista sale igual)');
  check(/conEquipo && !esCoach \? <div><Arte id="esencial-nutri-menu" \/><\/div> : <Imagen id="rellenar-semana"/.test(rell) && /<Arte id="esencial-nutri-alimentos" \/>/.test(src('ui/atleta/EsencialNutricionMotor.jsx')),
    'en la propuesta de menú con el recetario del equipo y en el cuestionario');
}

console.log(`\n${ok} correctas, ${fallos} fallidas`);
process.exit(fallos ? 1 : 0);
