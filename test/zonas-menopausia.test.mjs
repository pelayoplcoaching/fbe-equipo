// (1.0.4, 15/12/2026) Las zonas de pulso de cada cardio (logica/zonas-cardio.js) y la perimenopausia y la menopausia de
// Salud; la migración 132 en PGlite; y que lo nativo esté enchufado (FbeSalud.pulsoEntreno, menopausiaDisponible y
// leerMenopausia).
import { readFileSync } from 'node:fs';
import { tiempoEnZonas, pulsoMedioMax, zonasDeSalud, zonaDe, zonasValidas, zonasParaVer } from '../web/src/logica/zonas-cardio.js';
import { limpiarCardioHecho, cardioHechoValido, cardioHechoPublico } from '../web/src/logica/cardio.js';
import { limpiarSalud } from '../web/src/logica/integraciones.js';
import { conMenopausia } from '../web/src/logica/salud-nativa.js';
import { sumarDias } from '../web/src/logica/fechas.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
const leer = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');

console.log('\nEl tiempo en cada zona');
{
  const lim = [150, 160, 170, 180];
  check(zonaDe(120, lim) === 1 && zonaDe(150, lim) === 2 && zonaDe(175, lim) === 4 && zonaDe(200, lim) === 5, 'cada pulsación, en su zona (el límite ya es de la zona de arriba)');
  // 10 min a 140 (Z1) cada 5 s, luego 10 min a 165 (Z3)
  const m = [];
  for (let t = 0; t < 600; t += 5) m.push([t, 140]);
  for (let t = 600; t < 1200; t += 5) m.push([t, 165]);
  const s = tiempoEnZonas(m, lim, 1200);
  check(s && s[0] === 600 && s[2] === 600 && s[1] === 0 && s[3] === 0 && s[4] === 0, `10 min en Z1 y 10 en Z3 (${s})`);
  const conHueco = [[0, 140], [30, 140], [60, 140], [600, 140], [630, 140]];
  check(tiempoEnZonas(conHueco, lim, 640)?.[0] === 30 + 30 + 30 + 30 + 10, 'si el reloj deja de medir, el hueco no suma (como mucho 30 s por muestra; la última, hasta el final)');
  check(tiempoEnZonas([[0, 140], [5, 140]], lim) === null && tiempoEnZonas(m, [1, 2]) === null && tiempoEnZonas(null, lim) === null, 'con menos de un minuto medido o sin límites, nada');
  const fc = pulsoMedioMax(m);
  check(fc?.fc_media === 152 && fc?.fc_max === 165, `el pulso medio (por tiempo) y el máximo (${fc?.fc_media}, ${fc?.fc_max})`);
  const propio = zonasDeSalud({ muestras: m, duracion: 1200, zonasApple: [0, 600, 600, 0, 0] }, lim);
  check(propio.zonas?.f === 'fbe' && propio.zonas.s[0] === 600 && propio.fc_media === 152, 'con sus zonas de carrera, mandan las suyas');
  const apple = zonasDeSalud({ muestras: m, duracion: 1200, zonasApple: [0, 600, 600, 0, 0] }, null);
  check(apple.zonas?.f === 'apple' && apple.zonas.s.join() === '0,600,600,0,0', 'sin zonas propias, las de Salud (iOS 27)');
  check(Object.keys(zonasDeSalud({ muestras: [], zonasApple: [1, 2, 3] }, null)).length === 0 && Object.keys(zonasDeSalud(null)).length === 0, 'sin pulso, nada');
  check(zonasValidas({ s: [0, 1, 2, 3, 4], f: 'fbe' }) && !zonasValidas({ s: [0, 1, 2, 3], f: 'fbe' }) && !zonasValidas({ s: [0, 1, 2, 3, 4.5], f: 'fbe' }) && !zonasValidas({ s: [0, 1, 2, 3, 4], f: 'x' }) && !zonasValidas({ s: [0, 1, 2, 3, 4], f: 'fbe', otra: 1 }),
    'la forma que guarda la base: cinco enteros y de quién son las zonas');
  const v = zonasParaVer({ s: [0, 1800, 600, 0, 0], f: 'apple' });
  check(v.filas[1].min === 30 && v.filas[1].pct === 75 && v.fuente === 'Con tus zonas de Salud', 'para enseñar: minutos y porcentaje de cada zona');
}

console.log('\nLo hecho en el cardio');
{
  const z = { s: [60, 600, 1200, 400, 0], f: 'apple' };
  const h = limpiarCardioHecho({ modalidad: 'bici', minutos: 40, zonas: z });
  check(cardioHechoValido(h) && h.zonas.f === 'apple', 'lo hecho lleva las zonas');
  check(!('zonas' in cardioHechoPublico(h)), 'pero no lo que se comparte (es dato de salud)');
  check(!cardioHechoValido({ modalidad: 'bici', minutos: 40, zonas: { s: [1], f: 'apple' } }), 'unas zonas raras, no');
  check(!('zonas' in limpiarCardioHecho({ modalidad: 'bici', minutos: 40, zonas: { s: 'x' } })), 'y al limpiar se quedan fuera');
}

console.log('\nPerimenopausia y menopausia');
{
  const hoy = '2026-12-15';
  const dias = limpiarSalud([{ fecha: hoy, pasos: 5000, menopausia: 'peri' }, { fecha: sumarDias(hoy, -1), menopausia: 'otra' }], hoy);
  check(dias[0].menopausia === 'peri' && !dias.some((d) => d.fecha !== hoy && 'menopausia' in d), 'la función integraciones deja pasar la menopausia (solo peri, meno o no)');
  const lista = [{ fecha: hoy, pasos: 4000 }];
  conMenopausia(lista, { estado: 'meno', desde: '2026-01-01' }, hoy);
  check(lista[0].menopausia === 'meno', 'al sincronizar, el estado va en el día de hoy');
  check(conMenopausia([], {}, hoy).length === 0 && conMenopausia([], { estado: 'x' }, hoy).length === 0, 'sin nada en Salud, nada');
  const h = leer('web/src/ui/HojaNativas.jsx');
  check(h.includes('titulo="Perimenopausia y menopausia"') && h.includes("setConfMeno(true)") && h.includes("api.menopausiaOlvidar") && h.includes("'Necesita iOS 27.'"),
    'en «Tu iPhone y tu reloj»: con confirmación, y al quitarla se borra');
  check(leer('web/src/ui/atleta/Conexiones.jsx').includes("En Salud: {meno === 'peri' ? 'perimenopausia' : 'menopausia'}"), 'en la tabla de Salud (también en la ficha del coach), lo último que dice');
}

console.log('\nLa migración 132 (PGlite)');
{
  const { PGlite } = await import('@electric-sql/pglite');
  const { aplicarEsquema } = await import('./esquema.mjs');
  const db = new PGlite();
  await aplicarEsquema(db, { repetirMigraciones: true });
  check(true, 'esquema y migraciones aplicados, también al repetirlas');
  const claims = (uid) => `select set_config('request.jwt.claim.sub', '${uid}', false); select set_config('request.jwt.claims', '${uid ? JSON.stringify({ sub: uid, aal: 'aal1' }) : ''}', false);`;
  const su = async () => db.exec(`reset role; ${claims('')}`);
  const como = async (uid) => db.exec(`reset role; ${claims(uid)} set role authenticated;`);
  const servicio = async () => db.exec(`reset role; ${claims('')} set role service_role;`);
  const q = async (sql, p = []) => (await db.query(sql, p)).rows;
  const uno = async (sql, p = []) => (await q(sql, p))[0]?.r;
  const falla = async (sql, p = []) => { try { await db.query(sql, p); return false; } catch { return true; } };
  await su();
  const ua = (await q(`insert into auth.users (email) values ('a@x.test') returning id`))[0].id;
  const aa = (await q(`insert into public.atletas (nombre, perfil_id, estado) values ('Ana', $1, 'activo') returning id`, [ua]))[0].id;
  const hoyM = (await q(`select (now() at time zone 'Europe/Madrid')::date::text as d`))[0].d;
  const bq = (await q(`insert into public.bloques (atleta_id, nombre, estado) values ($1, 'Base', 'activo') returning id`, [aa]))[0].id;
  const sm = (await q(`insert into public.semanas (bloque_id, numero, fecha_inicio, programacion) values ($1, 1, $2::date, 'programada') returning id`, [bq, hoyM]))[0].id;
  const s1 = (await q(`insert into public.sesiones (semana_id, orden, nombre, tipo, dia_previsto) values ($1, 1, 'Cardio', 'cardio', $2::date) returning id`, [sm, hoyM]))[0].id;
  const conZonas = JSON.stringify({ modalidad: 'bici', minutos: 40, zonas: { s: [60, 600, 1200, 400, 0], f: 'apple' } });
  // sin consentimiento de datos de salud: la base las quita
  await como(ua);
  await q(`update public.sesiones set cardio_hecho = $2::jsonb, completada = true where id = $1`, [s1, conZonas]);
  await su();
  check(!('zonas' in ((await q(`select cardio_hecho from public.sesiones where id = $1`, [s1]))[0].cardio_hecho || {})), 'sin su consentimiento de datos de salud, las zonas no se guardan');
  await q(`insert into public.consentimientos (perfil_id, tipo, version) values ($1, 'datos_salud', '2026-10')`, [ua]);
  await como(ua);
  await q(`update public.sesiones set cardio_hecho = $2::jsonb where id = $1`, [s1, conZonas]);
  await su();
  check((await q(`select cardio_hecho from public.sesiones where id = $1`, [s1]))[0].cardio_hecho?.zonas?.s?.[2] === 1200, 'con él, sí');
  check(await falla(`update public.sesiones set cardio_hecho = $2::jsonb where id = $1`, [s1, JSON.stringify({ modalidad: 'bici', minutos: 40, zonas: { s: [1, 2, 3], f: 'apple' } })])
    && await falla(`update public.sesiones set cardio_hecho = $2::jsonb where id = $1`, [s1, JSON.stringify({ modalidad: 'bici', minutos: 40, zonas: { s: [1, 2, 3, 4, 5.5], f: 'apple' } })])
    && await falla(`update public.sesiones set cardio_hecho = $2::jsonb where id = $1`, [s1, JSON.stringify({ modalidad: 'bici', minutos: 40, zonas: { s: [1, 2, 3, 4, 5], f: 'otro' } })]),
    'unas zonas que no son cinco enteros de una fuente conocida, no');
  // Salud: la menopausia
  await como(ua);
  const enlace = await uno(`select public.integracion_crear('salud') as r`);
  await servicio();
  const r = await uno(`select public.salud_recibir($1, $2::jsonb) as r`, [enlace, JSON.stringify([{ fecha: hoyM, pasos: 4000, menopausia: 'peri' }, { fecha: sumarDias(hoyM, -1), menopausia: 'otra cosa' }])]);
  check(r?.ok && r.dias === 1, 'guarda la perimenopausia (lo que no es peri, meno o no, fuera)');
  await como(ua);
  check((await uno(`select public.salud_diaria_de($1) as r`, [aa])).dias[0]?.menopausia === 'peri', 'y la devuelve con lo demás');
  check(await uno(`select public.menopausia_olvidar() as r`) === 1 && (await uno(`select public.salud_diaria_de($1) as r`, [aa])).dias[0].menopausia === null
    && (await uno(`select public.salud_diaria_de($1) as r`, [aa])).dias[0].pasos === 4000, 'al quitarla, se borra (lo demás se queda)');
  await su();
  check(await falla(`insert into public.salud_diaria (atleta_id, fecha, menopausia) values ($1, '2026-01-01', 'x')`, [aa]), 'la base solo acepta peri, meno o no');
  const m132 = leer('supabase/migraciones/132_zonas_menopausia.sql');
  check(/values \(132\)/.test(m132) && /where numero = 131\)/.test(m132) && Number(/MIGRACION_ULTIMA = (\d+)/.exec(leer('web/src/datos/migracion.js'))?.[1]) >= 132, 'con su cabecera, su número y la app la espera');
}

console.log('\nLo nativo, enchufado (se compila en GitHub)');
{
  const s = leer('nativa/ios/App/App/FbeSaludPlugin.swift');
  check(/CAPPluginMethod\(name: "pulsoEntreno"/.test(s) && /HKQuery\.predicateForObject\(with: uuid\)/.test(s) && /zoneGroupsByType/.test(s) && /#if compiler\(>=6\.4\)/.test(s),
    'pulsoEntreno: las pulsaciones del entreno y, con iOS 27, las zonas de Salud');
  check(/CAPPluginMethod\(name: "leerMenopausia"/.test(s) && /HKCategoryType\(\.menopausalState\)/.test(s) && /case \.menopause: return 3/.test(s) && /CAPPluginMethod\(name: "menopausiaDisponible"/.test(s),
    'leerMenopausia: lo último que dice Salud, la más significativa si un día hay varias');
  const c = leer('web/src/ui/atleta/CardioSalud.jsx');
  check(c.includes('conPulso') && c.includes('S.pulsoEntreno({ id: e.id })') && leer('web/src/ui/atleta/Sesion.jsx').includes('conPulso={!!salud}'), 'al traer un cardio, su pulso solo con consentimiento de datos de salud');
  check(leer('web/src/datos/api.js').includes('Sin la 132, la base no entiende las zonas de pulso'), 'sin la 132, el cardio se guarda sin las zonas');
}

console.log('\nLa política 2026-12.61 (1.0.4)');
{
  const legal = await import('../web/src/legal.js');
  const PN = await import('../web/src/logica/privacidad-novedades.js');
  const sec = legal.PRIVACIDAD.find(([t]) => t === 'La app de iPhone')?.[1] || '';
  const datos = legal.PRIVACIDAD.find(([t]) => t === 'Qué datos')?.[1] || '';
  check(legal.VERSION_LEGAL === '2026-12.86' && PN.NOVEDADES_PRIVACIDAD[25][3] === '2026-12.61' && PN.NOVEDADES_PRIVACIDAD[25][2].length <= 260 && PN.novedadesDesde('2026-12.60', '2026-12.61').length === 1
    && new Set(PN.NOVEDADES_PRIVACIDAD.map((x) => x[1])).size === PN.NOVEDADES_PRIVACIDAD.length, 'la política nueva, con su novedad corta en el aviso');
  check(datos.includes('frecuencia cardiaca (también el tiempo en cada zona de pulso de tus cardios)') && datos.endsWith('tu VO2max, el día de tu ciclo y si estás en la perimenopausia o en la menopausia.'),
    '«Qué datos»: las zonas de los cardios y la perimenopausia o la menopausia');
  check(sec.includes('lee también el pulso de ese entreno y guarda solo el tiempo en cada zona, el pulso medio y el máximo') && !sec.includes('No lee el pulso ni las calorías')
    && ['salida de carrera al Apple Watch', '«Perimenopausia y menopausia»', 'Apple Music', 'compartes fotos o vídeos con FBE Equipo'].every((x) => sec.includes(x))
    && sec.includes('Sin el iPhone cerca, el Apple Watch guarda las series que marcas y se las pasa al iPhone al volver a tenerlo cerca.') && sec.endsWith('para enseñarla en los avisos de tus mensajes. Se borra al cerrar sesión.'), '«La app de iPhone» cuenta cada una de las cinco');
}

console.log(`\n${ok} correctas, ${fallos} fallidas`);
process.exit(fallos ? 1 : 0);
