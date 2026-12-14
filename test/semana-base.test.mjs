// Movimiento y entrenamiento (8/12/2026): la entrada de la sección (Tu semana base, lo que hace por ti, el consejo clásico)
// y el protocolo 13, «Caminar cada día». Aprobado por Pelayo («Te doy visto bueno»). Sin migración.
import { readFileSync } from 'node:fs';
import * as B from '../web/src/logica/semana-base.js';
import * as P from '../web/src/logica/protocolos.js';
import { conceptoDe } from '../web/src/logica/conceptos.js';
import { leerSemanaBase, edadDe } from '../web/src/datos/api-semana-base.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
const lee = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const pieza = (b, id) => b.piezas.find((p) => p.id === id);

const LUNES = '2026-12-07', HOY = '2026-12-09';
const semanas = [{ id: 'w1', fecha_inicio: '2026-12-07' }, { id: 'w0', fecha_inicio: '2026-11-30' }];
const ses = (id, x) => ({ id, semana_id: 'w1', tipo: 'fuerza', completada: false, fecha_realizada: null, ...x });

console.log('Tu semana base: la fuerza');
{
  const sesiones = [ses('a', { completada: true, fecha_realizada: '2026-12-07' }), ses('b', { completada: true, fecha_realizada: '2026-12-08' }), ses('c'),
    ses('v', { semana_id: 'w0', completada: true, fecha_realizada: '2026-12-01' })];
  const b = B.semanaBase({ lunes: LUNES, hoy: HOY, sesiones, semanas });
  check(pieza(b, 'fuerza').texto === '2 de 3 sesiones' && !pieza(b, 'fuerza').completa && pieza(b, 'fuerza').progreso > 0.6, 'las hechas esta semana frente a las de su plan: «2 de 3 sesiones» (la de la semana pasada no cuenta)');
  check(B.textoPieza(pieza(b, 'fuerza')) === 'Fuerza · 2 de 3 sesiones', 'en una línea, como en el Doc: «Fuerza · 2 de 3 sesiones»');
  const c = B.semanaBase({ lunes: LUNES, hoy: HOY, sesiones: [...sesiones.slice(0, 2), ses('c', { completada: true, fecha_realizada: '2026-12-09' })], semanas });
  check(pieza(c, 'fuerza').completa && pieza(c, 'fuerza').texto === '3 de 3 sesiones', 'con todas las de su plan, completa');
  const d = B.semanaBase({ lunes: LUNES, hoy: HOY, sesiones: [], semanas: [], diasSemana: 4 });
  check(pieza(d, 'fuerza').texto === '0 de 4 sesiones' && !pieza(d, 'fuerza').sinApuntar, 'sin semana del plan que empiece este lunes, su objetivo de días');
  const e = B.semanaBase({ lunes: LUNES, hoy: HOY, sesiones: [], semanas: [] });
  check(pieza(e, 'fuerza').sinApuntar && pieza(e, 'fuerza').texto === 'Sin apuntar', 'sin plan ni nada hecho: «Sin apuntar», nunca un cero');
  const f = B.semanaBase({ lunes: LUNES, hoy: HOY, sesiones: [ses('x', { completada: true, fecha_realizada: '2026-12-08', semana_id: 'otra' }), ses('y', { completada: true, fecha_realizada: '2026-12-09', semana_id: 'otra' })], semanas: [] });
  check(pieza(f, 'fuerza').texto === '2 sesiones' && pieza(f, 'fuerza').completa, 'sin plan, dos o más días de fuerza la completan (OMS 2020)');
  const g = B.semanaBase({ lunes: LUNES, hoy: HOY, sesiones: [ses('c1', { tipo: 'cardio', completada: true, fecha_realizada: '2026-12-08', duracion_min: 30 })], semanas });
  check(pieza(g, 'fuerza').sinApuntar, 'las sesiones de cardio no cuentan como fuerza');
}

console.log('Tu semana base: el cardio');
{
  const c = (id, min, x = {}) => ses(id, { tipo: 'cardio', completada: true, fecha_realizada: '2026-12-08', cardio_hecho: { modalidad: 'carrera', minutos: min }, ...x });
  const b = B.semanaBase({ lunes: LUNES, hoy: HOY, sesiones: [c('1', 30), c('2', 40, { cardio: { esfuerzo: 8 } })], semanas });
  check(pieza(b, 'cardio').texto === '110 de 150 min' && pieza(b, 'cardio').nota === 'El vigoroso cuenta doble', 'los minutos que apunta; el vigoroso (esfuerzo 7 o más) cuenta doble: 30 + 2 × 40 = 110');
  const z = B.semanaBase({ lunes: LUNES, hoy: HOY, sesiones: [c('1', 40, { cardio: { zona: 4 } }), c('2', 40, { rpe_sesion: 7 })], semanas });
  check(pieza(z, 'cardio').completa && pieza(z, 'cardio').texto === '160 de 150 min', 'también con zona 4-5 o su esfuerzo de la sesión de 7 o más; con 150 o más, completa');
  const v = B.semanaBase({ lunes: LUNES, hoy: HOY, sesiones: [], semanas });
  check(pieza(v, 'cardio').sinApuntar, 'sin cardio apuntado, «Sin apuntar»');
  const t = B.semanaBase({ lunes: LUNES, hoy: HOY, sesiones: [ses('t', { tipo: 'cardio', completada: true, fecha_realizada: '2026-12-08', duracion_min: 25 })], semanas });
  check(pieza(t, 'cardio').texto === '25 de 150 min', 'una sesión de cardio sin lo hecho apuntado cuenta su duración');
}

console.log('Tu semana base: caminar y movilidad');
{
  const habitos = [{ id: 'hp', nombre: 'Pasos', icono: 'pasos', unidad: 'pasos', tipo: 'numero', objetivo: 8000 }, { id: 'hm', nombre: '10 min de movilidad', icono: 'movilidad', tipo: 'si_no' }];
  const registros = [{ habito_id: 'hp', fecha: '2026-12-07', valor: 7000 }, { habito_id: 'hp', fecha: '2026-12-08', valor: 7800 }, { habito_id: 'hp', fecha: '2026-11-30', valor: 20000 },
    { habito_id: 'hm', fecha: '2026-12-07', valor: 1 }, { habito_id: 'hm', fecha: '2026-12-08', valor: 0 }];
  const b = B.semanaBase({ lunes: LUNES, hoy: HOY, habitos, registros, edad: 45 });
  check(pieza(b, 'caminar').texto === '7.400 pasos de media' && pieza(b, 'caminar').nota === 'Tu meta, 8.000-10.000' && !pieza(b, 'caminar').completa, 'la media de los días con pasos (del hábito), frente a su meta: «7.400 pasos de media · tu meta, 8.000-10.000»');
  const m = B.semanaBase({ lunes: LUNES, hoy: HOY, habitos, registros, edad: 64 });
  check(pieza(m, 'caminar').completa && pieza(m, 'caminar').nota === 'Tu meta, 6.000-8.000', 'con 60 años o más, la meta es 6.000-8.000 (Paluch 2022, como la web)');
  check(pieza(b, 'movilidad').texto === '1 de 2 días' && !pieza(b, 'movilidad').completa, 'movilidad: los días que cumplió su hábito, frente a 2');
  const s = B.semanaBase({ lunes: LUNES, hoy: HOY, salud: [{ fecha: '2026-12-08', pasos: 9000 }, { fecha: '2026-12-09', pasos: 11000 }] });
  check(pieza(s, 'caminar').texto === '10.000 pasos de media' && pieza(s, 'caminar').origen === 'salud' && pieza(s, 'caminar').completa, 'sin hábito de pasos, los de Salud (solo llegan con su permiso)');
  const n = B.semanaBase({ lunes: LUNES, hoy: HOY });
  check(pieza(n, 'caminar').sinApuntar && pieza(n, 'caminar').sinHabito && pieza(n, 'movilidad').sinApuntar && pieza(n, 'movilidad').sinHabito, 'sin hábito ni Salud: «Sin apuntar» (y se ofrece ponérselo)');
  check(B.habitoParaPieza('caminar', 64).objetivo === 6000 && B.habitoParaPieza('caminar', null).objetivo === 8000 && B.habitoParaPieza('movilidad').tipo === 'si_no' && B.habitoParaPieza('fuerza') === null,
    'el hábito que se pone el atleta: Pasos con la meta de su edad o «10 min de movilidad»');
}

console.log('Lo que se dice con la semana');
{
  const todas = { piezas: B.PIEZAS.map((p) => ({ id: p.id, completa: true, sinApuntar: false })), todas: true, faltan: [] };
  check(B.lineaLunes(todas) === 'Tu semana base: semana completa' && B.propuestaEsencial(todas) === null, 'con las cuatro, «semana completa» y nada que proponer');
  const falta = { piezas: [{ id: 'fuerza', completa: true }, { id: 'cardio', completa: false, sinApuntar: true }, { id: 'caminar', completa: false, sinApuntar: true }, { id: 'movilidad', completa: false, sinApuntar: false }], todas: false, faltan: ['cardio', 'caminar', 'movilidad'] };
  check(B.lineaLunes(falta) === 'Tu semana base: te faltó cardio y movilidad', 'el lunes: lo que faltó de lo que se puede medir (los pasos sin apuntar no se reprochan)');
  check(B.propuestaEsencial(falta).texto === 'Te falta cardio: un paseo a paso vivo de 20 minutos ya suma', 'en Esencial, la propuesta aprobada para el cardio');
  check(B.lineaLunes(null) === null && B.propuestaEsencial(null) === null, 'sin datos, nada');
}

console.log('Lo que hace por ti y el consejo clásico');
{
  check(B.BENEFICIOS.length === 6 && B.BENEFICIOS.every((x) => x.titulo && x.texto && P.SELLOS[x.sello] && x.fuentes.length >= 1 && x.fuentes.every((f) => f.length === 3)),
    'seis tarjetas, cada una con su sello y su fuente');
  check(B.BENEFICIOS.filter((x) => x.sello === 'prometedora').map((x) => x.id).join(',') === 'memoria,animo', 'memoria y ánimo, prometedoras; el resto, sólidas');
  check(B.CONSEJOS.length === 10 && B.CONSEJOS.every(([t, v, pq, c]) => t && B.VEREDICTOS[v] && pq && conceptoDe(c)), 'diez consejos, con su veredicto y un concepto de «Entrenar con cabeza» que existe');
  check(B.CONSEJOS.filter(([, v]) => v === 'cambia').length === 3, 'tres cambian: tres días, la semana libre por calendario y el fallo');
  check(B.PREGUNTAS_ENTRADA.length === 7 && B.ESCUCHAR_ENTRADA.length === 6 && B.ESCUCHAR_ENTRADA.every((x) => /youtube\.com\/watch\?v=/.test(x[2])), 'siete preguntas y los seis vídeos de Pelayo');
  const todo = JSON.stringify([B.ENTRADA, B.BENEFICIOS, B.CONSEJOS, B.PREGUNTAS_ENTRADA, B.CONSULTA_ENTRADA, P.protocoloPorId('caminar')]);
  check(!/ascidia|lactato|\bwhoop\b/i.test(todo), 'sin lo que quedó fuera (ni la pulsera de marca)');
}

console.log('El protocolo 13: caminar cada día');
{
  const p = P.protocoloPorId('caminar');
  check(p && p.seccion === 'movimiento' && p.sello === 'solida' && p.pasos.length === 5 && p.preguntas.length === 8 && p.escuchar.length === 2, 'en Movimiento, sello sólida, 5 pasos, 8 preguntas y dos vídeos');
  check(P.horaRecordatorio('14:30', p) === '15:00' && P.textoRecordatorio('15:00', p) === 'Recordatorio a las 15:00 (tras comer: tu paseo)', 'pregunta a qué hora comes y avisa media hora después: «Recordatorio a las 15:00 (tras comer: tu paseo)»');
  check(p.momento === 'comida' && P.MOMENTOS.comida[0] === 'Después de comer' && p.dura === '10-15 minutos' && p.cifra[0] === '7.000', 'su momento, «Después de comer»; lo que lleva y su cifra (Ding 2025)');
  check(/8\.000 y 10\.000/.test(p.pasos[0]) && /6\.000 y 8\.000/.test(p.pasos[0]), 'las metas de pasos, las de la web (Paluch 2022)');
  check(p.fuentes.length === 12 && p.fuentes.every(([c, q, d]) => c && q && /^(10\.|pmid:\d+$)/.test(d)), 'doce fuentes con DOI o PubMed');
  check(/talones/.test(p.preguntas[5][0] + p.preguntas[5][1]) && /un laboratorio/.test(p.preguntas[5][1]), 'los talones sentado, solo como pregunta y con su matiz');
}

console.log('Sus ilustraciones');
{
  const imgs = JSON.parse(lee('web/src/datos/imagenes-trozos.json'));
  const p = P.protocoloPorId('caminar');
  const apoyo = [...Object.values(p.apoyo.pasos).flatMap((x) => (Array.isArray(x) ? x.map((y) => y[0]) : [x])), ...Object.values(p.apoyo.preguntas)];
  const ids = [p.img, ...apoyo, ...B.PIEZAS.map((x) => x.img), ...B.BENEFICIOS.map((x) => x.img), 'consejo-clasico'];
  check(ids.length === 18 && ids.every((id) => imgs[id]), 'las 18 de Pelayo, en la lista de imágenes de Protocolos');
  check(B.PIEZAS.every((x) => imgs[x.img].proporcion.join(':') === '1:1') && ['protocolo-caminar-tranquilo', 'protocolo-caminar-vivo'].every((id) => imgs[id].proporcion.join(':') === '1:1'), 'las piezas y la pareja, cuadradas');
  check(B.BENEFICIOS.every((x) => imgs[x.img].proporcion.join(':') === '16:9') && imgs[p.img].proporcion.join(':') === '16:9', 'las tarjetas y la portada, apaisadas');
}

console.log('En la app');
{
  const pr = lee('web/src/ui/Protocolos.jsx');
  check(pr.includes("import { EntradaMovimiento, PasosDeLaSemana } from './MovimientoEntrada.jsx'") && pr.includes('<EntradaMovimiento salud={salud}') && pr.indexOf('Protocolos para activar', pr.indexOf('<EntradaMovimiento')) > pr.indexOf('<EntradaMovimiento'), 'la entrada sale en la sección Movimiento, con sus protocolos justo tras la semana base');
  check(pr.includes("p.id === 'caminar' && conDatos && <PasosDeLaSemana"), 'la ficha de caminar enseña tus pasos de la semana');
  check(pr.includes("vistaDe(tomarProtocolo())") && lee('web/src/ui/SemanaBase.jsx').includes("apuntarProtocolo('seccion:movimiento')"), 'la línea de los lunes abre la sección Movimiento');
  const hoy = lee('web/src/ui/atleta/Hoy.jsx');
  check(hoy.includes("perezoso(() => import('../SemanaBase.jsx'), 'LineaSemanaBase'") && /getUTCDay\(\) === 1 && <LineaSemanaBase/.test(hoy), 'en Hoy, solo los lunes y cargada aparte');
  check(lee('web/src/ui/coach/ProtocolosCoach.jsx').includes('<SemanaBaseCoach atleta={atleta} />'), 'el coach la ve en la ficha del atleta (solo para mirar)');
  // (las clases «sb-…» las reclama el trozo de Supabase, que arma `sb-${…}`: sus estilos se quedarían en el común)
  const css = lee('web/src/protocolos.css');
  check(!/\.sb-[a-z]/.test(css) && /\.smb-piezas/.test(css), 'sus clases empiezan por smb- (no por sb-, que reclama el trozo de Supabase)');
}

console.log('Leer la semana (datos/api-semana-base.js)');
{
  check(edadDe('1960-06-15', '2026-12-08') === 66 && edadDe('1990-12-09', '2026-12-08') === 35 && edadDe(null, '2026-12-08') === null, 'la edad del cuestionario');
  const filas = {
    bloques: [{ id: 'b1', estado: 'activo' }, { id: 'b0', estado: 'cancelado' }],
    atletas: [{ id: 'at', dias_semana: null }],
    semanas: [{ id: 'w1', bloque_id: 'b1', fecha_inicio: LUNES, programacion: 'programada' }],
    sesiones: [ses('a', { completada: true, fecha_realizada: '2026-12-08' }), ses('b')],
  };
  const pedidos = [];
  const b = { select: async (t, f) => { pedidos.push([t, f]); let r = filas[t] || []; if (f?.eq?.completada) r = r.filter((x) => x.completada); if (f?.in?.bloque_id) r = r.filter((x) => f.in.bloque_id.includes(x.bloque_id)); return r; } };
  const api = { habitos: async () => [], registrosHabitos: async () => [], cuestionario: async () => ({ inicial: { nacimiento: '1960-01-01' } }), saludDiaria: async () => { throw new Error('no debía pedirse'); } };
  const r = await leerSemanaBase(b, api, { atleta: 'at', lunes: LUNES, hoy: HOY, salud: false });
  check(r && pieza(r, 'fuerza').texto === '1 de 2 sesiones' && r.edad === 66, 'con sus sesiones, sus semanas (sin los bloques cancelados) y su edad');
  check(!pedidos.some(([t, f]) => t === 'semanas' && f.in.bloque_id.includes('b0')), 'los bloques cancelados no cuentan');
  check(await leerSemanaBase(b, api, { atleta: null, lunes: LUNES, hoy: HOY }) === null, 'sin atleta, nada');
}
// (14/12/2026) los lunes, la línea de Hoy no vuelve a leerlo todo al ir y volver enseguida (lo vio el e2e de fluidez un lunes)
check(/recuerdo: atletaId \? `semana-base:\$\{atletaId\}:\$\{lunes\}:\$\{salud \? 1 : 0\}`/.test(lee('web/src/ui/SemanaBase.jsx')), 'la semana base se recuerda por atleta, lunes y permiso de salud, como lo demás de Hoy');

console.log(`\n${ok} correctas, ${fallos} fallidas`);
process.exit(fallos ? 1 : 0);
