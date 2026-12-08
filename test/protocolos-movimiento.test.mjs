// (8/12/2026) Movimiento, protocolos 14 a 16: fuerza bien hecha (solo para quien no lleva entrenamiento), cardio en tres
// tiempos (con su tipo y sus minutos, 128, y el cardio del plan que cuenta solo) y diez minutos de movilidad (con «Hazlo
// conmigo»). Los tres cuentan por semanas. Y la semana base, que suma lo que se marca en ellos.
// Uso: node test/protocolos-movimiento.test.mjs
import { readFileSync } from 'node:fs';
import * as P from '../web/src/logica/protocolos.js';
import { semanaBase } from '../web/src/logica/semana-base.js';
import { conCardioDelPlan } from '../web/src/datos/api-protocolos.js';

let ok = 0, fallos = 0;
const check = (c, t) => { if (c) { ok++; console.log(`  ✓ ${t}`); } else { fallos++; console.log(`  ✗ ${t}`); } };
const lee = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');

console.log('El catálogo');
const [F, C, M] = ['fuerza', 'cardio', 'movilidad'].map((id) => P.protocoloPorId(id));
check(F && C && M && [F, C, M].every((p) => p.seccion === 'movimiento' && p.sello === 'solida'), 'los tres, en Movimiento y con evidencia sólida');
check(P.protocolosDe('movimiento').map((p) => p.id).join(',') === 'caminar,fuerza,cardio,movilidad', 'detrás de «Caminar cada día», en su orden');
check(F.semanal === 2 && C.semanal === 3 && M.semanal === 2 && !P.protocoloPorId('caminar').semanal, 'por semanas: fuerza 2, cardio 3 y movilidad 2 (caminar, por días)');
check([F, C, M].every((p) => p.pasos.length === 5 && p.preguntas.length === 8 && p.porque && p.consulta.startsWith('Consulta antes si')), 'cada uno, 5 pasos, 8 preguntas, por qué funciona y cuándo consultar');
check(F.fuentes.length === 16 && C.fuentes.length === 11 && M.fuentes.length === 7, 'sus fuentes: 16, 11 y 7');
check([F, C, M].every((p) => p.fuentes.every(([cita, que, id]) => cita && que && (/^10\.\d{4,}\//.test(id) || /^pmid:\d+$/.test(id)))), 'cada fuente con su DOI o su PubMed');
check(F.soloSinEntreno === true && !C.soloSinEntreno && !M.soloSinEntreno, 'la fuerza, solo para quien no lleva entrenamiento programado');
check([F, C, M].every((p) => p.escuchar.every(([, de, url]) => /Vídeo de Pelayo/.test(de) && /^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}$/.test(url))), 'para escuchar: sus vídeos de YouTube');
const textos = (p) => [p.titulo, p.corto, p.frase, p.porque, p.consulta, ...p.pasos, ...p.preguntas.flat()].join(' ');
check(![F, C, M].some((p) => /Carbon|Cal AI|Jocko|Gorilla|alfa-GPC|rodiola|fundador|cuello|tono facial|descomprime|(el|del) libro/i.test(textos(p))), 'sin marcas, sin suplementos de poca evidencia, sin «descomprime la columna» y sin nombrar el libro');
check(/0-3 repeticiones/.test(F.pasos[1]) && !/todas las series al fallo/i.test(textos(F)), 'cerca del fallo (0-3 en la recámara), no todo al fallo');
check(/nunca por calendario/.test(F.pasos[4]) && /3-5 g/.test(textos(F)), 'descarga por señales y creatina de 3-5 g');
check(/sigue tu plan/.test(C.pasos[3]) && /betabloqueantes/.test(textos(C)) && /208 − 0,7 × edad/.test(textos(C)), 'el cardio: si tu plan lo trae, sigue tu plan; el pulso no vale con betabloqueantes');
check(/No previenen lesiones/.test(M.frase) && /Bisagra de cadera sostenida/.test(M.pasos[3]), 'la movilidad: sin prometer que previene lesiones, y la bisagra con nombre sencillo');
check(P.textoRecordatorio(P.horaRecordatorio('18:00', F), F) === 'Recordatorio a las 17:30 (hoy entrenas: calienta y apunta)', 'fuerza: media hora antes de entrenar');
check(P.textoRecordatorio(P.horaRecordatorio('19:00', C), C) === 'Recordatorio a las 19:00 (tu cardio de hoy)' && P.textoRecordatorio(P.horaRecordatorio('20:00', M), M) === 'Recordatorio a las 20:00 (tu movilidad)', 'cardio y movilidad, a su hora');
check(JSON.stringify(F.recordatorio.dias) === '[1,3,5]' && JSON.stringify(C.recordatorio.dias) === '[2,4,6]' && JSON.stringify(M.recordatorio.dias) === '[2,5]', 'y proponen sus días (tres, tres y dos)');
check(F.momento === 'entreno' && C.momento === 'cardio' && M.momento === 'tras' && P.MOMENTOS.entreno[0] === 'Antes de entrenar' && P.MOMENTOS.tras[0] === 'Después de entrenar', 'sus momentos');
check(F.cifra[0] === '30-60 min' && C.cifra[0] === '4 veces' && M.cifra[0] === '5 min', 'y sus cifras destacadas');

console.log('\nPor semanas');
const hoy = '2026-12-08'; // martes
const d = { protocolos: [{ protocolo: 'cardio', activo: true, desde: '2026-11-01' }, { protocolo: 'movilidad', activo: true, desde: '2026-11-01', aviso_dias: [2, 5] }], hechos: [
  { protocolo: 'cardio', fecha: '2026-11-24' }, { protocolo: 'cardio', fecha: '2026-11-26' }, { protocolo: 'cardio', fecha: '2026-11-28' },
  { protocolo: 'cardio', fecha: '2026-12-01' }, { protocolo: 'cardio', fecha: '2026-12-03', tipo: 'intensa', minutos: 30 }, { protocolo: 'cardio', fecha: '2026-12-05', plan: true, minutos: 45, tipo: 'media' },
  { protocolo: 'cardio', fecha: '2026-12-07', tipo: 'suave', minutos: 40 },
  { protocolo: 'movilidad', fecha: '2026-12-01' }, { protocolo: 'movilidad', fecha: '2026-12-04' }] };
{
  const rd = P.rachaDetalle(d, 'cardio', hoy);
  check(rd.semanas && rd.n === 2 && P.textoRacha(rd) === 'Racha de 2 semanas', 'la racha son las semanas seguidas con su meta (esta aún no: 1 de 3)');
  const s = P.semanaProtocolo(d, 'cardio', hoy);
  check(s.meta === 3 && s.hechos === 1 && s.falta === 2 && !s.cumplida && P.textoSemanaProtocolo(s) === '1 de 3 esta semana', 'esta semana, de lunes a hoy, frente a su meta');
  const st = P.estadoProtocolo(d, 'cardio', hoy);
  check(st.semanal.hechos === 1 && st.semana.find((x) => x.fecha === '2026-12-05').plan === true && !st.planHoy, 'el día que puso su plan se sabe (y no se desmarca a mano)');
  check(!P.listoHoy(st, C, hoy), 'hoy, sin marcar y con la semana a medias, le queda');
  check(P.listoHoy(P.estadoProtocolo(d, 'movilidad', '2026-12-09'), M, '2026-12-09'), 'un día que no es de los suyos, no queda pendiente');
  const llena = { ...d, hechos: [...d.hechos, { protocolo: 'cardio', fecha: '2026-12-08' }, { protocolo: 'cardio', fecha: '2026-12-09' }] };
  check(P.semanaProtocolo(llena, 'cardio', '2026-12-09').cumplida && P.listoHoy(P.estadoProtocolo(llena, 'cardio', '2026-12-09'), C, '2026-12-09'), 'con la semana cumplida, ya no le queda');
  check(P.semanaProtocolo(llena, 'cardio', '2026-12-14').hechos === 0, 'y el lunes empieza de cero');
  const h = P.historialProtocolo(d, 'cardio', hoy);
  check(h.semanal === 3 && h.hechos <= h.posibles, 'sus 5 semanas cuentan hasta su meta cada semana');
  const l = P.logrosDe(d, 'cardio', hoy);
  check(l.map((x) => x.id).join(',') === 'semanas-2,semanas-4,semana,tres' && l.find((x) => x.id === 'semanas-2').hecho && !l.find((x) => x.id === 'semanas-4').hecho, 'sus logros: 2 y 4 semanas seguidas, una semana cumplida y tres a la vez');
  check(P.diaFlojo(d, 'cardio', hoy) === null && P.rachaEnDias(rd) === 14, 'sin «día flojo»; la llama cuenta cada semana por siete días');
  check(P.rachaTodos({ ...d, protocolos: [...d.protocolos, { protocolo: 'luz-manana', activo: true, desde: '2026-11-01' }] }, hoy) === 0, '«todos cada día» no cuenta los de por semanas');
}

console.log('\nEl cardio de un día (128)');
{
  const x = P.conCardio(d, 'cardio', hoy, 'intensa', 25);
  const h = x.hechos.find((y) => y.fecha === hoy);
  check(h.tipo === 'intensa' && h.minutos === 25, 'marcarlo con su tipo y sus minutos se ve al momento');
  const y = P.conHecho(d, 'cardio', '2026-12-05', false);
  check(y.hechos.some((z) => z.fecha === '2026-12-05' && z.plan), 'desmarcar no quita lo que puso su plan');
  check(P.TIPOS_CARDIO.map((t) => t[0]).join(',') === 'suave,media,intensa' && P.TIPOS_CARDIO.map((t) => t[2]).join(' · ') === 'Frases enteras · Frases cortas · Palabras sueltas', 'los tres tipos, con cómo hablas en cada uno');
}

console.log('\nEl cardio del plan cuenta solo');
{
  const b = { select: async (t, o) => {
    if (t === 'bloques') return [{ id: 'b1', estado: 'activo' }, { id: 'b2', estado: 'cancelado' }];
    if (t === 'semanas') return o.in.bloque_id.includes('b2') ? [] : [{ id: 'w1' }];
    if (t === 'sesiones') return [
      { id: 's1', tipo: 'cardio', completada: true, fecha_realizada: '2026-12-02', cardio: { esfuerzo: 8 }, cardio_hecho: { modalidad: 'bici', minutos: 30 } },
      { id: 's2', tipo: 'fuerza', completada: true, fecha_realizada: '2026-12-02', cardio_hecho: null },
      { id: 's3', tipo: 'fuerza', completada: true, fecha_realizada: '2026-12-07', cardio_hecho: { modalidad: 'bici', minutos: 15 } }];
    return [];
  } };
  const r = await conCardioDelPlan(b, d, 'a1', '2026-11-30');
  const p2 = r.hechos.find((h) => h.fecha === '2026-12-02');
  check(p2 && p2.plan && p2.minutos === 30 && p2.tipo === 'intensa', 'su sesión de cardio del plan entra como hecha (intensa por su esfuerzo)');
  check(r.hechos.filter((h) => h.fecha === '2026-12-07').length === 1 && !r.hechos.find((h) => h.fecha === '2026-12-07').plan, 'si ese día ya lo marcó él, no se repite');
  const sinCardio = { protocolos: [{ protocolo: 'luz-manana', activo: true }], hechos: [] };
  check((await conCardioDelPlan(b, sinCardio, 'a1')) === sinCardio, 'sin el protocolo de cardio activado, no pregunta nada');
}

console.log('\nLa semana base suma lo que marca en ellos');
{
  const lunes = '2026-12-07';
  const prot = { protocolos: [{ protocolo: 'fuerza', activo: true }, { protocolo: 'cardio', activo: true }, { protocolo: 'movilidad', activo: true }], hechos: [
    { protocolo: 'fuerza', fecha: '2026-12-07' }, { protocolo: 'fuerza', fecha: '2026-12-08' },
    { protocolo: 'cardio', fecha: '2026-12-07', tipo: 'suave', minutos: 40 }, { protocolo: 'cardio', fecha: '2026-12-08', tipo: 'intensa', minutos: 30 },
    { protocolo: 'cardio', fecha: '2026-12-09', plan: true, tipo: 'media', minutos: 60 },
    { protocolo: 'movilidad', fecha: '2026-12-08' }] };
  const b = semanaBase({ lunes, hoy: '2026-12-13', protocolos: prot, habitos: [{ id: 'h1', nombre: 'Movilidad', icono: 'movilidad', tipo: 'si_no', activo: true }], registros: [{ habito_id: 'h1', fecha: '2026-12-08', valor: 1 }, { habito_id: 'h1', fecha: '2026-12-10', valor: 1 }] });
  const pz = Object.fromEntries(b.piezas.map((p) => [p.id, p]));
  check(pz.fuerza.texto === '2 de 2 sesiones' && pz.fuerza.completa, 'fuerza sin plan: los días que marca en «Fuerza bien hecha», frente a 2');
  check(pz.cardio.texto === '100 de 150 min' && pz.cardio.nota === 'El vigoroso cuenta doble', 'cardio: 40 suaves + 30 intensos (dobles); lo del plan ya va por sus sesiones');
  check(pz.movilidad.texto === '2 de 2 días' && pz.movilidad.completa, 'movilidad: el hábito y el protocolo conviven (el martes cuenta una vez)');
  const conPlan = semanaBase({ lunes, hoy: '2026-12-13', protocolos: prot, semanas: [{ id: 'w', fecha_inicio: lunes }], sesiones: [{ id: 'x', semana_id: 'w', tipo: 'fuerza', completada: false }, { id: 'y', semana_id: 'w', tipo: 'fuerza', completada: true, fecha_realizada: '2026-12-08' }] });
  check(conPlan.piezas.find((p) => p.id === 'fuerza').texto === '1 de 2 sesiones', 'con plan, la fuerza la cuentan sus sesiones (no el protocolo)');
  const solo = semanaBase({ lunes, hoy: '2026-12-13', protocolos: { protocolos: [{ protocolo: 'cardio', activo: true }], hechos: [{ protocolo: 'cardio', fecha: '2026-12-08' }] } });
  check(solo.piezas.find((p) => p.id === 'cardio').texto === '1 sesión', 'sin minutos (sin la 128), cuenta las sesiones');
}

console.log('\n«Hazlo conmigo»');
{
  check(P.MOVILIDAD_GUIADA.length === 4 && P.MOVILIDAD_GUIADA.every((m, i) => m.paso === i && M.apoyo.pasos[i] === m.img), 'los cuatro movimientos de sus pasos 1-4, con su ilustración');
  check(P.tandasGuiadas().length === 12 && P.minutosGuiada() >= 5 && P.minutosGuiada() <= 10, 'doce tandas, unos minutos (con los de colocarte)');
  check(P.MOVILIDAD_GUIADA[1].tandas.every(([, s]) => s === 30) && P.MOVILIDAD_GUIADA[2].tandas.every(([, s]) => s === 10), 'los tiempos de sus pasos: 30 segundos delante de la cadera y 10 en hombros y pecho');
}

console.log('\nEn la app');
{
  const jsx = lee('web/src/ui/Protocolos.jsx'), hoyT = lee('web/src/ui/TarjetaProtocolos.jsx'), coach = lee('web/src/ui/coach/ProtocolosCoach.jsx');
  check(/soloLee/.test(jsx) && /Tu entrenamiento ya lo llevas programado/.test(jsx), 'la fuerza, con entrenamiento programado, solo para leer');
  check(/HojaCardio/.test(jsx) && /HojaCardio/.test(hoyT) && /hay128/.test(jsx) && /hay128/.test(hoyT), 'el cardio pide cuál y cuántos minutos en la ficha y en Hoy (con la 128)');
  check(/plan: atleta\?\.id/.test(hoyT) && /plan: atleta\.id/.test(coach), 'el cardio del plan cuenta solo, en Hoy y para el coach');
  check(/listoHoy/.test(hoyT) && /textoSemanaProtocolo/.test(hoyT), 'en Hoy, los de por semanas con su semana');
  check(/Lleva entrenamiento programado/.test(coach), 'el coach no le recomienda la fuerza a quien ya se la programa');
  check(/MovilidadGuiada/.test(jsx) && /Hazlo conmigo/.test(jsx), '«Hazlo conmigo» en la ficha de la movilidad');
  check(/protocolos_128/.test(lee('web/src/datos/api.js')) && /protocolo_cardio/.test(lee('web/src/datos/backend-memoria.js')), 'la base de pruebas y la app conocen la 128');
}

console.log('\nSus 18 ilustraciones');
{
  const lista = JSON.parse(lee('web/src/datos/imagenes-trozos.json'));
  const ids = ['fuerza', 'cardio', 'movilidad'].flatMap((id) => {
    const p = P.protocoloPorId(id);
    return [p.img, ...Object.values(p.apoyo?.pasos || {}), ...Object.values(p.apoyo?.preguntas || {}), ...(p.apoyo?.tira?.imagenes || []).map((x) => x[0])];
  });
  check(ids.length === 18 && new Set(ids).size === 18, `18 distintas (${ids.length})`);
  check(ids.every((id) => lista[id]?.proporcion.join(':') === '16:9' && ['240', '720', '1080'].every((a) => lista[id].archivos[a])), 'todas en la lista, apaisadas, a 240, 720 y 1080');
}

console.log(`\n${ok} correctas, ${fallos} fallidas`);
process.exit(fallos ? 1 : 0);
