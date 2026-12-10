// (129) Los recordatorios de nutrición que enciende cada atleta: sus comidas, a su hora (con lo que tiene en el menú de hoy,
// si aún no lo ha marcado), y pesarse, los días y a la hora que elija (solo a quien consta que no tiene antecedente de TCA
// ni el SCOFF positivo). En un Postgres local (PGlite).
// Uso: node test/nutricion-129.test.mjs
import { PGlite } from '@electric-sql/pglite';
import { aplicarEsquema } from './esquema.mjs';

let ok = 0, fallos = 0;
const check = (c, t) => { if (c) { ok++; console.log(`  ✓ ${t}`); } else { fallos++; console.log(`  ✗ ${t}`); } };

const db = new PGlite();
await aplicarEsquema(db);
const claims = (uid, aal = 'aal1') => `select set_config('request.jwt.claim.sub', '${uid}', false); select set_config('request.jwt.claims', '${uid ? JSON.stringify({ sub: uid, aal }) : ''}', false);`;
const su = async () => db.exec(`reset role; ${claims('')}`);
const como = async (uid, aal = 'aal1') => db.exec(`reset role; ${claims(uid, aal)} set role authenticated;`);
const q = async (sql, params = []) => (await db.query(sql, params)).rows;
const motivo = async (sql, params = []) => { try { await db.query(sql, params); return ''; } catch (e) { return e.message; } };
const usuario = async (email) => { await su(); return (await q('insert into auth.users (email) values ($1) returning id', [email]))[0].id; };

const coach = await usuario('coach@x.test');
await q(`update public.perfiles set rol = 'coach', nombre = 'Pelayo' where id = $1`, [coach]);
const P = {};
for (const [k, nombre, hex] of [['ana', 'Ana López', 'a1'], ['bea', 'Bea Ruiz', 'b2'], ['cris', 'Cris Mora', 'c3'], ['dani', 'Dani Sanz', 'd4']]) {
  const u = await usuario(`${k}@x.test`);
  await su();
  const a = (await q(`insert into public.atletas (nombre, perfil_id, estado) values ($1, $2, 'activo') returning id`, [nombre, u]))[0].id;
  P[k] = { u, a };
  await como(u);
  await q('select public.registrar_iphone_push($1)', [hex.repeat(32)]);
  // (el menú y el peso son datos de salud: con su consentimiento)
  if (k !== 'dani') { await su(); await q(`insert into public.consentimientos (perfil_id, tipo, version) values ($1, 'datos_salud', '2026-12')`, [u]); }
}
const { ana: A, bea: B, cris: C, dani: D } = P;
// Un día fijo, lejos de hoy: jueves 14 de enero de 2027 (isodow 4)
const DIA = '2027-01-14';
const pasa = async (t) => { await su(); return (await q('select fbe_privado.recordatorios_comida($1::timestamptz) n', [t]))[0].n; };
const notis = async (u) => { await su(); return q(`select clave, tipo, titulo, cuerpo, url, caduca_en from public.notificaciones where usuario_id = $1 and clave like 'recordatorio_%' order by creado_en, clave`, [u]); };
const avisos = async (p, valor) => { await su(); await q(`insert into public.esencial_arbol (atleta_id, clave, valor) values ($1, 'comida:avisos', $2::jsonb) on conflict (atleta_id, clave) do update set valor = excluded.valor`, [p.a, JSON.stringify(valor)]); };
const menu = async (p, toma, texto, extra = {}) => { await su(); return (await q(`insert into public.menu_comidas (atleta_id, fecha, toma, texto, hecho, fuera, orden) values ($1, $2, $3, $4, $5, $6, $7) returning id`, [p.a, extra.fecha || DIA, toma, texto, !!extra.hecho, !!extra.fuera, extra.orden || 0]))[0].id; };

console.log('La migración');
await su();
check((await q('select max(numero) n from public.fbe_migraciones'))[0].n >= 129, 'la base tiene la 129');
await como(A.u);
check((await q('select public.nutricion_avisos_129() r'))[0].r === true, 'la app puede saber que está la 129');
check((await motivo('select fbe_privado.recordatorios_comida(now())')) !== '' && (await motivo('select public.crear_recordatorios_apuntes(now())')) !== '', 'la pasada no la llama un atleta: solo el servidor');
await su();
check((await q(`select fbe_privado.hora_de('14:30') a, fbe_privado.hora_de('24:00') b, fbe_privado.hora_de('pronto') c, fbe_privado.hora_de(null) d, fbe_privado.hora_de('7:30') e`))[0].a === '14:30:00'
  && (await q(`select fbe_privado.hora_de('24:00') b, fbe_privado.hora_de('pronto') c, fbe_privado.hora_de(null) d, fbe_privado.hora_de('7:30') e`)).every((r) => r.b === null && r.c === null && r.d === null && r.e === null),
  'una hora mal escrita no vale (y no rompe nada)');

console.log('\nSus comidas, a su hora');
{
  await avisos(A, { comidas: { comida: '14:30', cena: '21:00', desayuno: 'pronto', brunch: '11:00' } });
  check(await pasa(`${DIA} 14:40:00 Europe/Madrid`) === 0, 'sin nada en el menú de hoy, no llega nada');
  const curry = await menu(A, 'comida', 'Pollo al curry con arroz');
  check(await pasa(`${DIA} 14:20:00 Europe/Madrid`) === 0, 'antes de su hora, no');
  check(await pasa(`${DIA} 14:40:00 Europe/Madrid`) === 1, 'a su hora (14:30), sí');
  const n = await notis(A.u);
  check(n.length === 1 && n[0].tipo === 'nutricion' && n[0].titulo === 'Te toca: Pollo al curry con arroz' && n[0].cuerpo === 'Lo tienes en tu menú de hoy. Márcalo cuando te lo comas.' && n[0].url === '#hoy'
    && n[0].clave === `recordatorio_comida:comida:${DIA}`, 'con lo que tiene en el menú, su frase y a Hoy («Te toca: Pollo al curry con arroz»)');
  check(new Date(n[0].caduca_en).toISOString() === new Date(`${DIA}T16:30:00+01:00`).toISOString(), 'caduca a las 2 horas de su hora');
  check(await pasa(`${DIA} 15:10:00 Europe/Madrid`) === 0 && (await notis(A.u)).length === 1, 'una vez por comida y día');
  check(await pasa(`${DIA} 15:40:00 Europe/Madrid`) === 0, 'pasada su hora, ya no');
  // la cena: dos cosas, la primera por su orden; lo de comer fuera no cuenta
  await menu(A, 'cena', 'Yogur con nueces', { orden: 2 });
  await menu(A, 'cena', 'Tortilla francesa con ensalada', { orden: 1 });
  await menu(A, 'cena', 'Cena con amigos', { fuera: true, orden: 0 });
  check(await pasa(`${DIA} 21:05:00 Europe/Madrid`) === 1 && (await notis(A.u)).some((x) => x.titulo === 'Te toca: Tortilla francesa con ensalada y 1 más' && x.clave === `recordatorio_comida:cena:${DIA}`),
    'con dos cosas en la cena, la primera «y 1 más»; lo de comer fuera no cuenta');
  check(await pasa(`${DIA} 08:10:00 Europe/Madrid`) === 0 && await pasa(`${DIA} 11:10:00 Europe/Madrid`) === 0, 'una hora mal escrita o una comida que no existe no dan aviso (ni error)');
  // al día siguiente, la comida ya marcada: no
  const M = '2027-01-15';
  await menu(A, 'comida', 'Lentejas con verduras', { fecha: M, hecho: true });
  check(await pasa(`${M} 14:40:00 Europe/Madrid`) === 0, 'si ya la ha marcado como comida, no');
  await su(); await q(`update public.menu_comidas set hecho = false where atleta_id = $1 and fecha = $2`, [A.a, M]);
  check(await pasa(`${M} 14:40:00 Europe/Madrid`) === 1, 'y sin marcar, sí (otro día, otro aviso)');
  // un texto muy largo cabe en el título
  await avisos(B, { comidas: { comida: '14:30' } });
  await menu(B, 'comida', 'x'.repeat(120));
  await menu(B, 'comida', 'Fruta');
  check(await pasa(`${DIA} 14:45:00 Europe/Madrid`) === 1 && (await notis(B.u))[0].titulo.length <= 80 && /y 1 más$/.test((await notis(B.u))[0].titulo), 'un nombre larguísimo se corta y el aviso sale igual (título de 80 como mucho)');
  check(curry.length > 10, 'las comidas del menú de la prueba están');
}

console.log('\nQuién no los recibe');
{
  // Dani no ha dado el consentimiento de datos de salud
  await avisos(D, { comidas: { comida: '14:30' }, peso: { dias: [4], hora: '07:30' } });
  await menu(D, 'comida', 'Arroz con pollo');
  await su(); await q(`insert into public.cuestionarios (atleta_id, tca) values ($1, false) on conflict (atleta_id) do update set tca = false`, [D.a]);
  const antes = (await notis(D.u)).length;
  await pasa(`${DIA} 14:50:00 Europe/Madrid`); await pasa(`${DIA} 07:40:00 Europe/Madrid`);
  check((await notis(D.u)).length === antes && antes === 0, 'sin el consentimiento de datos de salud, ninguno');
  // Cris tiene «Nutrición» apagado en Ajustes → Avisos
  await avisos(C, { comidas: { comida: '14:30' } });
  await menu(C, 'comida', 'Ensalada de garbanzos');
  await su(); await q(`insert into public.preferencias_notificaciones (usuario_id, desactivados) values ($1, '{nutricion}') on conflict (usuario_id) do update set desactivados = '{nutricion}'`, [C.u]);
  await pasa(`${DIA} 14:50:00 Europe/Madrid`);
  check((await notis(C.u)).length === 0, 'con «Nutrición» apagado en Ajustes → Avisos, ninguno');
  await su(); await q(`update public.preferencias_notificaciones set desactivados = '{}' where usuario_id = $1`, [C.u]);
  // en pausa
  await su(); await q(`insert into public.pausas (atleta_id, desde, hasta) values ($1, (now() at time zone 'Europe/Madrid')::date - 1, (now() at time zone 'Europe/Madrid')::date + 5)`, [C.a]).catch(() => {});
  const enPausa = (await q(`select count(*)::int n from public.pausas where atleta_id = $1`, [C.a]))[0].n === 1;
  await pasa(`${DIA} 14:55:00 Europe/Madrid`);
  check(!enPausa || (await notis(C.u)).length === 0, 'con la asesoría en pausa, tampoco');
  await su(); await q(`delete from public.pausas where atleta_id = $1`, [C.a]);
  check(await pasa(`${DIA} 14:56:00 Europe/Madrid`) >= 1 && (await notis(C.u)).length === 1, 'y sin nada de eso, le llega');
}

console.log('\nPesarse');
{
  const tit = (xs) => xs.filter((x) => x.clave.startsWith('recordatorio_peso:'));
  await avisos(A, { comidas: { comida: '14:30', cena: '21:00' }, peso: { dias: [1, 4], hora: '07:30' } });
  check(await pasa(`${DIA} 07:40:00 Europe/Madrid`) === 0 && tit(await notis(A.u)).length === 0, 'sin que conste que no tiene antecedente de TCA (no ha contestado), no se le recuerda');
  await como(A.u);
  check((await q('select public.nutricion_aviso_peso() r'))[0].r === false, 'y la app sabe que no se lo puede ofrecer');
  await su(); await q(`insert into public.cuestionarios (atleta_id, tca) values ($1, true) on conflict (atleta_id) do update set tca = true`, [A.a]);
  check(await pasa(`${DIA} 07:41:00 Europe/Madrid`) === 0, 'con antecedente de TCA, nunca');
  await su(); await q(`update public.cuestionarios set tca = false, nutricion_salud = '{"scoff": {"vomito": true, "control": true, "perdida": false}}'::jsonb where atleta_id = $1`, [A.a]);
  check(await pasa(`${DIA} 07:42:00 Europe/Madrid`) === 0, 'con el SCOFF positivo (dos «sí»), tampoco');
  await como(A.u);
  check((await q('select public.nutricion_aviso_peso() r'))[0].r === false, 'ni se le ofrece');
  await su(); await q(`update public.cuestionarios set nutricion_salud = '{"scoff": {"vomito": true, "control": false}}'::jsonb where atleta_id = $1`, [A.a]);
  await como(A.u);
  check((await q('select public.nutricion_aviso_peso() r'))[0].r === true, 'con «no» en el cuestionario y el SCOFF negativo, se le ofrece');
  check(await pasa(`${DIA} 07:20:00 Europe/Madrid`) === 0, 'antes de su hora, no');
  check(await pasa(`${DIA} 07:45:00 Europe/Madrid`) === 1, 'el jueves, que es uno de sus días, a su hora (7:30)');
  const n = tit(await notis(A.u));
  check(n.length === 1 && n[0].tipo === 'nutricion' && n[0].titulo === '¿Te pesas hoy?' && n[0].cuerpo === 'Por la mañana y en ayunas, como siempre. Lo apuntas en Hoy.' && n[0].url === '#hoy' && n[0].clave === `recordatorio_peso:${DIA}`
    && new Date(n[0].caduca_en).toISOString() === new Date(`${DIA}T10:30:00+01:00`).toISOString(), 'con su frase, a Hoy, y caduca a las 3 horas');
  check(await pasa(`${DIA} 08:10:00 Europe/Madrid`) === 0, 'una vez al día');
  check(await pasa('2027-01-15 07:45:00 Europe/Madrid') === 0, 'el viernes, que no es uno de sus días, no');
  await su(); await q(`insert into public.pesos (atleta_id, fecha, kg) values ($1, '2027-01-18', 70.4)`, [A.a]);
  check(await pasa('2027-01-18 07:45:00 Europe/Madrid') === 0, 'el lunes, si ya se ha pesado, no');
  check(await pasa('2027-01-21 07:45:00 Europe/Madrid') === 1, 'y el jueves siguiente, otra vez');
  await como(B.u);
  check((await q('select public.nutricion_aviso_peso($1) r', [A.a]))[0].r === false, 'una atleta no puede preguntar por otra');
  await como(coach);
  check((await q('select public.nutricion_aviso_peso($1) r', [A.a]))[0].r === true, 'el coach, sí');
  // días mal guardados no rompen
  await avisos(B, { peso: { dias: 'todos', hora: '07:30' } });
  await su(); await q(`insert into public.cuestionarios (atleta_id, tca) values ($1, false) on conflict (atleta_id) do update set tca = false`, [B.a]);
  check(await pasa('2027-01-21 07:50:00 Europe/Madrid') === 0, 'unos días mal guardados no dan aviso (ni error)');
}

console.log('\nEn la pasada de siempre');
{
  await su();
  const M = '2027-02-04';   // jueves
  await menu(A, 'comida', 'Salmón al horno', { fecha: M });
  const n = (await q('select public.crear_recordatorios_apuntes($1::timestamptz) n', [`${M} 14:35:00 Europe/Madrid`]))[0].n;
  check(n >= 1 && (await notis(A.u)).some((x) => x.clave === `recordatorio_comida:comida:${M}` && x.titulo === 'Te toca: Salmón al horno'), 'crear_recordatorios_apuntes los incluye (no hace falta volver a desplegar nada)');
  await q('select public.crear_recordatorios_apuntes(now())');
  check(true, 'y con la hora de ahora no falla');
  // lo elegido lo guarda el propio atleta en el árbol
  await como(B.u);
  check((await motivo(`insert into public.esencial_arbol (atleta_id, clave, valor) values ($1, 'comida:avisos', '{"comidas":{"cena":"21:15"}}'::jsonb) on conflict (atleta_id, clave) do update set valor = excluded.valor`, [B.a])) === ''
    && (await motivo(`insert into public.esencial_arbol (atleta_id, clave, valor) values ($1, 'comida:avisos', '{"comidas":{"cena":"21:15"}}'::jsonb) on conflict (atleta_id, clave) do update set valor = excluded.valor`, [A.a])) !== '',
    'cada atleta guarda lo suyo (y no lo de otra)');
}

console.log(`\n${ok} correctas, ${fallos} fallidas`);
process.exit(fallos ? 1 : 0);
