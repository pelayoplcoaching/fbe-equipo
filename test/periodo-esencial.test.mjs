// (4/12/2026) Capítulo de periodización, entrega 4 (FBE Esencial): la descarga ofrecida a las ocho semanas (punto 4),
// «¿Y ahora qué?» al acabar las 12 semanas (5), el final de las especializaciones (6) y la temporada con menos tiempo (7).
import { readFileSync } from 'node:fs';
const P = await import('../web/src/logica/periodo-esencial.js');
const { APAGADO, NECESITAS, encendido } = await import('../web/src/logica/esencial-respuestas.js');

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
const lee = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const V3 = ['verde', 'verde', 'verde'];
const HOY = '2027-03-11';   // (un jueves)

console.log('(4) La descarga ofrecida');
check(P.tocaOfrecer({ semanas: 8, luces: V3, mesesEntrenando: 18, hoy: HOY }), 'ocho semanas seguidas, las tres últimas en verde y más de un año entrenando: se ofrece');
check(!P.tocaOfrecer({ semanas: 7, luces: V3, mesesEntrenando: 18, hoy: HOY }) && !P.tocaOfrecer({ semanas: 8, luces: V3, mesesEntrenando: 12, hoy: HOY })
  && !P.tocaOfrecer({ semanas: 8, luces: V3, mesesEntrenando: null, hoy: HOY }), 'con siete semanas, o en su primer año (o sin saberlo), no');
check(!P.tocaOfrecer({ semanas: 9, luces: ['verde', 'ambar', 'verde'], mesesEntrenando: 30, hoy: HOY }) && !P.tocaOfrecer({ semanas: 9, luces: ['verde', 'verde'], mesesEntrenando: 30, hoy: HOY })
  && !P.tocaOfrecer({ semanas: 9, luces: ['verde', 'verde', null], mesesEntrenando: 30, hoy: HOY }), 'con alguna de las tres últimas sin el verde (o sin saberse), no');
const no1 = P.trasOfrecer(null, { si: false, hoy: HOY });
check(no1.noes.length === 1 && !no1.hasta && !P.tocaOfrecer({ semanas: 8, luces: V3, mesesEntrenando: 18, estado: no1, hoy: '2027-03-14' })
  && P.tocaOfrecer({ semanas: 9, luces: V3, mesesEntrenando: 18, estado: no1, hoy: '2027-03-15' }), '«Sigo una semana más»: esa semana ya no sale; la siguiente, otra vez');
const no2 = P.trasOfrecer(no1, { si: false, hoy: '2027-03-15' });
check(no2.noes.length === 2 && no2.hasta === '2027-04-12' && !P.tocaOfrecer({ semanas: 12, luces: V3, mesesEntrenando: 18, estado: no2, hoy: '2027-04-05' })
  && P.tocaOfrecer({ semanas: 13, luces: V3, mesesEntrenando: 18, estado: no2, hoy: '2027-04-12' }), 'dos veces que no: cuatro semanas sin ofrecerla');
const si = P.trasOfrecer(no1, { si: true, hoy: HOY, lunes: P.lunesSiguiente(HOY) });
check(si.aceptada === '2027-03-15' && si.noes.length === 0 && P.lunesSiguiente('2027-03-15') === '2027-03-22' && P.lunesSiguiente('2027-03-14') === '2027-03-15',
  '«Sí, la que viene suave»: apunta el lunes siguiente');
check(!P.tocaOfrecer({ semanas: 8, luces: V3, mesesEntrenando: 18, estado: si, hoy: '2027-04-20' }) && P.tocaOfrecer({ semanas: 8, luces: V3, mesesEntrenando: 18, estado: si, hoy: '2027-05-10' }),
  'y tras una aceptada, no antes de ocho semanas');
check(P.textoOfrecer(8) === 'Llevas 8 semanas seguidas apretando. Una semana suave ahora te deja listo para seguir subiendo.' && P.BOTONES_OFRECER.join(' | ') === 'Sí, la que viene suave | Sigo una semana más'
  && /^La semana que viene, suave: una serie menos/.test(P.TEXTO_ACEPTADA), 'las frases aprobadas');
{
  const w = (n, extra = {}) => ({ id: `w${n}`, numero: n, fecha_inicio: `2027-01-${String(n * 7 - 3).padStart(2, '0')}`, foco: 'normal', ...extra });
  const s = (id, hechas, total = 3) => ({ [id]: Array.from({ length: total }, (_, i) => ({ id: `${id}s${i}`, completada: i < hechas })) });
  const semanas = [1, 2, 3, 4].map((n) => w(n));
  const sesiones = { ...s('w1', 3), ...s('w2', 3), ...s('w3', 3), ...s('w4', 0) };
  check(P.semanasSeguidas({ semanas, sesiones, actualId: 'w4' }) === 3, 'las seguidas: la de ahora cuenta aunque esté en marcha; la primera de la rutina, no (hace de descarga)');
  check(P.semanasSeguidas({ semanas, sesiones: { ...sesiones, ...s('w2', 1) }, actualId: 'w4' }) === 2, 'una semana hecha a menos de la mitad corta la cuenta');
  check(P.semanasSeguidas({ semanas: [w(1), w(2), w(3, { foco: 'descarga' }), w(4)], sesiones, actualId: 'w4' }) === 1 && P.semanasSeguidas({ semanas, sesiones, actualId: 'w4', suaves: [w(3).fecha_inicio] }) === 1,
    'una descarga o una semana suave, también');
  check(P.semanasSeguidas({ semanas, sesiones, actualId: 'otra' }) === 0, 'sin su semana de ahora, cero');
}

console.log('\n(5) «¿Y ahora qué?»');
const sig = { nombre: 'r2', titulo: 'Torso y pierna' };
check(P.queAhora({ semanas: 11, rutina: 'Cuerpo entero', suben: 4, total: 5 }) === null && P.queAhora({ semanas: 12, rutina: 'X', especial: true, suben: 4, total: 5 }) === null
  && P.queAhora({ semanas: 12, novato: true, suben: 4, total: 5 }) === null, 'antes de las 12 semanas, en una especialización o en un novato, nada');
const seguir = P.queAhora({ semanas: 12, rutina: 'Cuerpo entero', suben: 3, total: 5, estancados: 1, siguiente: sig });
check(seguir?.tipo === 'seguir' && seguir.cabecera === 'Has completado 12 semanas con Cuerpo entero.' && seguir.boton === 'Seguir con ella', 'si sube en la mitad o más: seguir con ella');
const cambiar = P.queAhora({ semanas: 13, rutina: 'Cuerpo entero', suben: 3, total: 5, estancados: 3, siguiente: sig });
check(cambiar?.tipo === 'cambiar' && /Te has frenado en 3 ejercicios/.test(cambiar.texto) && cambiar.boton === 'Ver Torso y pierna', 'con tres estancados: cambiar, con la que propone');
check(P.queAhora({ semanas: 12, suben: 1, total: 5, estancados: 1, siguiente: sig }) === null, 'si no está claro, lo de siempre');

console.log('\n(6) El final de una especialización');
const f = P.finEspecial({ esEspecial: true, semanas: 8, musculo: 'glúteo', anterior: { nombre: 'r1', titulo: 'Cuerpo entero' } });
check(f && /^Llevas 8 semanas con la especialización de glúteo\./.test(f.texto) && f.botones[0] === 'Volver a Cuerpo entero' && f.botones[1] === 'Dos semanas más', 'a las ocho semanas: volver a la anterior o dos semanas más');
check(P.finEspecial({ esEspecial: true, semanas: 9, musculo: 'glúteo', estado: { mas: 2 } }) === null && !!P.finEspecial({ esEspecial: true, semanas: 10, estado: { mas: 2 } })
  && P.finEspecial({ esEspecial: false, semanas: 20 }) === null && P.finEspecial({ esEspecial: true, semanas: 8 }).botones[0] === 'Elegir una rutina equilibrada', 'con dos más, a las diez; sin anterior, elegir una equilibrada');

console.log('\n(7) La temporada con menos tiempo');
check(P.temporadaValida('2027-03-15', '2027-04-11', HOY) && !P.temporadaValida('2027-03-15', '2027-03-10', HOY) && !P.temporadaValida('2027-02-01', '2027-03-01', HOY)
  && P.temporadaValida('2027-03-15', '2027-07-04', HOY) && !P.temporadaValida('2027-03-15', '2027-07-05', HOY) && !P.temporadaValida('mañana', '2027-04-11', HOY), 'de una a 16 semanas, y que no haya pasado ya');
const t = { desde: '2027-03-15', hasta: '2027-04-11' };
check(!P.enTemporada(t, '2027-03-14') && P.enTemporada(t, '2027-03-15') && P.enTemporada(t, '2027-04-11') && !P.enTemporada({ ...t, quitada: '2027-03-20' }, '2027-03-21'), 'en temporada: entre sus fechas, salvo si la quitó');
check(P.temporadaAcabada(t, '2027-04-12') && !P.temporadaAcabada({ ...t, vista: '2027-04-12' }, '2027-04-13') && P.temporadaAcabada({ ...t, quitada: '2027-03-20' }, '2027-03-21') && !P.temporadaAcabada(t, '2027-04-01'),
  'y al acabar (o al quitarla), una vez');
check(P.textoTemporadaPuesta('2027-03-15', '2027-04-11') === 'Del 15/3 al 11/4, plan mínimo: dos días cortos. Mantener cuesta mucho menos que ganar.'
  && P.textoEnTemporada('2027-04-11') === 'Temporada con menos tiempo, hasta el 11/4.' && P.textoFinTemporada('Cuerpo entero') === 'Se acabó la temporada corta. Vuelves a Cuerpo entero, la primera semana con margen.',
  'las frases aprobadas, con sus fechas');

console.log('\nEn la app');
check(!APAGADO.has('descarga_ofrecida') && !APAGADO.has('temporada_corta') && encendido('descarga_ofrecida') && encendido('temporada_corta')
  && NECESITAS.some(([id, , , que, p]) => id === 'temporada' && que === 'accion:temporada' && p === 'temporada_corta'), 'las dos, encendidas (Pelayo, 16/12); «Viene una temporada con menos tiempo» en «¿Qué necesitas?», con su interruptor');
const vida = lee('web/src/ui/atleta/EsencialVida.jsx'), api = lee('web/src/datos/api-esencial.js'), rut = lee('web/src/ui/atleta/EsencialRutinas.jsx'), ses = lee('web/src/ui/atleta/Sesion.jsx');
check(/encendido\('descarga_ofrecida', previa\) && !suave\?\.esta && <DescargaOfrecida/.test(vida) && /on\('suave'\) \|\| on\('descarga_ofrecida'\)/.test(api),
  'la descarga ofrecida sale en Hoy solo encendida, y aceptada cuenta como semana suave');
check(/encendido\('temporada_corta', previa\) && <TemporadaCorta/.test(rut) && /tempOn/.test(ses), 'la temporada, en «Tu rutina» y en la sesión, solo encendida');
const dat = lee('web/src/datos/api-periodo.js');
check(/hay123/.test(dat) && /esencial_notas/.test(dat) && /pedirSuave\(b, atletaId, \{ hoy: lunes \}\)/.test(dat), 'sin la 123 o sin la 100, no se ofrece; «Sí» apunta la suave del lunes siguiente');

console.log(`\n${ok} comprobaciones correctas, ${fallos} fallos`);
process.exit(fallos ? 1 : 0);
