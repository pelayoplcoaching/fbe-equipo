// Migración 158 contra el esquema real (PGlite, con RLS): FBE Esencial para dos (una suscripción, dos cuentas) y de regalo (3 o
// 12 meses, un pago). La invitación de la segunda persona, que siga a la suscripción (impago, nivel, baja, volver a ser para uno),
// separarse, usar el código en la ficha que ya tenía; el regalo, su código, cuándo empieza y acaba, la devolución; y que una baja
// no cierre a quien tiene otra cosa pagada.
import { crearPglite, crearBackendPglite } from './backend-pglite.mjs';
import { crearApi } from '../web/src/datos/api.js';
import { hoyISO, sumarDias, lunesDe, fechaMadrid } from '../web/src/logica/fechas.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
process.on('unhandledRejection', (e) => { console.error('ERROR:', e.message); process.exit(1); });
if (hoyISO() !== fechaMadrid()) { console.log('  (ahora mismo, el día de este ordenador no es el de Madrid: se salta)'); process.exit(0); }
const db = await crearPglite();
const b = crearBackendPglite(db);
const api = crearApi(b);
const falla = async (fn) => { try { await fn(); return null; } catch (e) { return e; } };
const su = async (sql, p = []) => { await db.exec('reset role;'); return (await db.query(sql, p)).rows; };
const uno = async (sql, p) => (await su(sql, p))[0];
const aplicar = async (p) => (await uno('select public.stripe_aplicar($1::jsonb) r', [JSON.stringify(p)])).r;
const regalo = async (p) => (await uno('select public.regalo_aplicar($1::jsonb) r', [JSON.stringify(p)])).r;
const fila = (sub) => uno('select * from stripe_suscripciones where id = $1', [sub]);
const de = (email) => uno('select a.* from atletas a join auth.users u on u.id = a.perfil_id where u.email = $1', [email]);
const ficha = (id) => uno('select * from atletas where id = $1', [id]);
const iso = (d) => (d instanceof Date ? d.toISOString().slice(0, 10) : String(d).slice(0, 10));
const hoy = hoyISO(), lunesQueViene = sumarDias(lunesDe(hoy), 7), inicio = sumarDias(lunesDe(hoy), 21);
let reloj = 0;
const ev = () => new Date(Date.now() + (++reloj) * 60000).toISOString();
const CLAVE = 'clave-de-prueba';
const alta = async (sub, email, extra = {}) => {
  const r = await aplicar({ sub, email, nombre: email.split('@')[0], nivel: 'ent', pago: 'm', inicio, estado_stripe: 'active', evento: ev(), ...extra });
  await b.auth.registrar(email, CLAVE, email.split('@')[0]);
  if (r.codigo) await api.canjearCodigo(r.codigo);
  return r;
};
const entrar = (email) => b.auth.entrar(email, CLAVE);
await db.exec('reset role;');

console.log('La 158');
const pr = await uno(`select
  (select bool_or(has_function_privilege('authenticated', f, 'execute')) from unnest(array['public.regalo_aplicar(jsonb)', 'public.regalo_enviado(text)', 'public.regalo_anular(text)', 'public.stripe_aplicar(jsonb)']) f) serv_no,
  (select bool_and(has_function_privilege('service_role', f, 'execute')) from unnest(array['public.regalo_aplicar(jsonb)', 'public.regalo_enviado(text)', 'public.regalo_anular(text)', 'public.stripe_aplicar(jsonb)']) f) serv,
  (select bool_and(has_function_privilege('authenticated', f, 'execute') and not has_function_privilege('anon', f, 'execute')) from unnest(array['public.esencial_dos()', 'public.esencial_dos_invitar(text)', 'public.esencial_dos_separar()', 'public.esencial_usar_codigo(text, boolean)', 'public.mi_regalo()', 'public.esencial_158()']) f) ses,
  has_table_privilege('anon', 'public.regalos', 'select') ra, has_table_privilege('authenticated', 'public.regalos', 'insert') ri, (select relrowsecurity from pg_class where oid = 'public.regalos'::regclass) rls,
  (select count(*)::int from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'fbe_privado' and p.proname in ('codigo_para', 'esencial_pagado', 'atleta_entra', 'regalo_caducar', 'stripe_segunda_seguir') and has_function_privilege('authenticated', p.oid, 'execute')) priv,
  (select count(*)::int from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.pronargs = 0 and p.proconfig is null and p.proname ~ '_1[45][0-9]$') sin`);
check(!pr.serv_no && pr.serv && pr.ses && !pr.ra && !pr.ri && pr.rls && pr.priv === 0, 'las de los pagos, solo el servidor; las demás, con sesión; los regalos, con seguridad por filas y sin escribir desde la app');
check(pr.sin === 0, 'las que solo contestan «sí» quedan con su search_path fijo');

console.log('\nEl plan para dos: invitar a la segunda persona');
const SUB = 'sub_DosAbCdEf01';
await alta(SUB, 'paga@test.com', { plan: 'dos' });
check((await fila(SUB)).plan === 'dos' && (await de('paga@test.com')).estado === 'activo', 'la suscripción se apunta como «para dos» y quien paga entra como siempre');
let d = await b.rpc('esencial_dos', {});
check(d.soy === 'titular' && d.estado === 'sin' && !d.otra, 've que le falta invitar a la otra persona');
check(!!(await falla(() => b.rpc('esencial_dos_invitar', { p_nombre: '   ' }))), 'sin su nombre, no');
let i1 = await b.rpc('esencial_dos_invitar', { p_nombre: '  Marta   Ruiz ' });
check(/^FBE-[A-Z2-9]{5}-[A-Z2-9]{5}$/.test(i1.codigo) && i1.nombre === 'Marta Ruiz' && iso(i1.inicio) === inicio && iso(i1.caduca) === sumarDias(inicio, 7), 'con su nombre, su código: empiezan el mismo lunes y vale hasta una semana después');
let seg = await ficha((await fila(SUB)).segunda_id);
check(seg.estado === 'invitado' && seg.modalidad === 'por_su_cuenta' && seg.nutricion === false && seg.email == null, 'su ficha: FBE Esencial, invitada, del mismo nivel');
d = await b.rpc('esencial_dos', {});
check(d.estado === 'invitada' && d.otra === 'Marta Ruiz' && iso(d.caduca) === sumarDias(inicio, 7), 'y se ve invitada, con hasta cuándo vale');
const i2 = await b.rpc('esencial_dos_invitar', { p_nombre: 'Marta' });
check(i2.codigo !== i1.codigo && (await uno('select count(*)::int n from atletas where nombre ~ $1', ['Marta'])).n === 1, 'otro enlace: un código nuevo, la misma ficha');
await su(`update stripe_suscripciones set plan = 'uno' where id = $1`, [SUB]);
await entrar('paga@test.com');
check((await b.rpc('esencial_dos', {})) == null && (await falla(() => b.rpc('esencial_dos_invitar', { p_nombre: 'Otra' })))?.message.includes('no es para dos'), 'quien no tiene un plan para dos no puede invitar a nadie');
await su(`update stripe_suscripciones set plan = 'dos' where id = $1`, [SUB]);
await b.auth.registrar('marta@test.com', CLAVE, 'Marta');
check((await api.canjearCodigo(i1.codigo).catch(() => null)) == null, 'el primer código ya no vale');
await api.canjearCodigo(i2.codigo);
seg = await de('marta@test.com');
check(seg?.estado === 'activo' && seg.email === 'marta@test.com' && iso(seg.esencial_inicio) === inicio, 'con el suyo entra, con su propia cuenta; el correo de su ficha es el de su cuenta');
d = await b.rpc('esencial_dos', {});
check(d.soy === 'segunda' && d.otra === 'paga' && d.estado === 'dentro', 'la segunda ve de quién es el plan');
const racha = async () => (await uno(`select count(*)::int n from rachas_miembros m join rachas_miembros o on o.racha_id = m.racha_id where m.atleta_id = $1 and o.atleta_id = $2`, [seg.id, (await de('paga@test.com')).id])).n;
check((await racha()) === 1, 'y las dos tienen ya su racha compartida');
await entrar('paga@test.com');
d = await b.rpc('esencial_dos', {});
check(d.soy === 'titular' && d.otra === 'Marta' && d.estado === 'dentro' && (await racha()) === 1, 'quien paga la ve dentro (y no se crea otra racha)');
check((await falla(() => b.rpc('esencial_dos_invitar', { p_nombre: 'Otra' })))?.message.includes('ya está dentro'), 'con las dos dentro, no se invita a una tercera');

console.log('\nLa segunda sigue a la suscripción');
const est = async () => [(await de('paga@test.com')).estado, (await ficha(seg.id)).estado].join(' ');
await aplicar({ sub: SUB, estado_stripe: 'past_due', evento: ev() });
check(await est() === 'pausado pausado', 'falla el cobro: las dos en pausa');
await aplicar({ sub: SUB, estado_stripe: 'active', nivel: 'nut', evento: ev() });
seg = await ficha(seg.id);
check(await est() === 'activo activo' && seg.nutricion === true && /nutrición/.test(seg.objetivo) && (await de('paga@test.com')).nutricion === true, 'se cobra, y con el nivel de nutrición: las dos activas y con nutrición');
await aplicar({ sub: SUB, estado_stripe: 'active', plan: 'uno', nivel: 'ent', evento: ev() });
check(await est() === 'activo baja', 'pasa a un plan para una persona: sigue quien paga, la segunda se queda fuera (con su historial)');
await aplicar({ sub: SUB, estado_stripe: 'active', plan: 'dos', evento: ev() });
check(await est() === 'activo activo', 'vuelve a ser para dos: entra otra vez');
await aplicar({ sub: SUB, estado_stripe: 'canceled', evento: ev() });
check(await est() === 'baja baja', 'se da de baja: las dos');
await aplicar({ sub: SUB, estado_stripe: 'active', evento: ev() });

console.log('\nSepararse');
await entrar('marta@test.com');
check(await b.rpc('esencial_dos_separar', {}) === true && await est() === 'activo baja' && (await fila(SUB)).segunda_id == null, 'la segunda se va: su ficha, de baja; la de quien paga sigue');
await entrar('paga@test.com');
check((await b.rpc('esencial_dos', {})).estado === 'sin' && await b.rpc('esencial_dos_separar', {}) === false, 'y su sitio queda libre');
const i3 = await b.rpc('esencial_dos_invitar', { p_nombre: 'Marta' });
const vacia = (await fila(SUB)).segunda_id;
await entrar('marta@test.com');
check((await b.rpc('esencial_usar_codigo', { p_codigo: i3.codigo, p_mirar: true })).que === 'dos' && (await fila(SUB)).segunda_id === vacia && (await b.rpc('esencial_usar_codigo', { p_codigo: i2.codigo, p_mirar: true })).ok === false
  && (await uno('select count(*)::int n from intentos_invitacion')).n === 1, 'mirar si un código vale no lo usa, y uno suyo de antes, ya usado, no cuenta como intento');
let u = await b.rpc('esencial_usar_codigo', { p_codigo: i3.codigo.toLowerCase() });
check(u.ok && u.que === 'dos' && u.otra === false && await est() === 'activo activo' && (await fila(SUB)).segunda_id === seg.id && !(await ficha(vacia)), 'si vuelve, usa el código en su ficha de siempre, con su historial (y la vacía desaparece)');
await entrar('paga@test.com');
await b.rpc('esencial_dos_separar', {});
const i4 = await b.rpc('esencial_dos_invitar', { p_nombre: 'Luis' });
const vacia2 = (await fila(SUB)).segunda_id;
check((await b.rpc('esencial_usar_codigo', { p_codigo: i4.codigo })).error === 'propio', 'quien paga no puede usar su propia invitación');
check(await b.rpc('esencial_dos_separar', {}) === true && !(await ficha(vacia2)) && (await uno('select count(*)::int n from invitaciones where atleta_id = $1', [vacia2])).n === 0, 'quitar una invitación sin usar la borra del todo');

console.log('\nQuien ya tiene su propia suscripción');
await alta('sub_SolaAbCdEf02', 'sola@test.com');
await entrar('paga@test.com');
const i5 = await b.rpc('esencial_dos_invitar', { p_nombre: 'Sola' });
await entrar('sola@test.com');
u = await b.rpc('esencial_usar_codigo', { p_codigo: i5.codigo });
check(u.ok && u.otra === true, 'se une con su ficha y se le avisa de que sigue pagando la suya');
await aplicar({ sub: 'sub_SolaAbCdEf02', estado_stripe: 'canceled', evento: ev() });
check((await de('sola@test.com')).estado === 'activo', 'al dar de baja la suya sigue activa: está en el plan de la otra persona');
await aplicar({ sub: SUB, estado_stripe: 'canceled', evento: ev() });
check((await de('sola@test.com')).estado === 'baja', 'y si se acaba el plan para dos, de baja');
check((await b.rpc('esencial_usar_codigo', { p_codigo: 'FBE-AAAAA-AAAAA' })).error === 'codigo', 'un código que no existe, no');

console.log('\nEl regalo');
const CS = 'cs_live_AbCdEf123456', PI = 'pi_AbCdEf123456';
check((await regalo({ sesion: 'x', meses: 3 })).error === 'sesion' && (await regalo({ sesion: CS, meses: 5 })).error === 'meses', 'sin un pago de verdad o con otros meses, no');
let g = await regalo({ sesion: CS, pago: PI, meses: 3, email: 'Compra@Test.com', nombre: 'Ana López', para: ' Papá ' });
check(g.ok && /^FBE-/.test(g.codigo) && g.meses === 3 && g.para === 'Papá' && g.email === 'compra@test.com' && g.caduca > sumarDias(hoy, 360), 'el pago: un código que vale doce meses y a quién mandárselo');
const g2 = await regalo({ sesion: CS, pago: PI, meses: 3 });
check(g2.codigo && g2.codigo !== g.codigo && (await uno('select count(*)::int n from regalos')).n === 1, 'si el correo no salió, otro código (el primero deja de valer), sin otro regalo');
check((await uno('select public.regalo_enviado($1) r', [CS])).r === true && (await regalo({ sesion: CS, meses: 3 })).ya === true && !(await regalo({ sesion: CS, meses: 3 })).codigo, 'enviado: Stripe puede repetir el aviso, y no sale otro');
await b.auth.registrar('papa@test.com', CLAVE, 'Paco');
check((await b.rpc('mi_regalo', {})) == null, 'antes de usarlo, nada');
await api.canjearCodigo(g2.codigo);
const papa = await de('papa@test.com');
let mio = await b.rpc('mi_regalo', {});
const fin = await uno('select ($1::date + interval \'3 months\')::date::text f', [lunesQueViene]);
check(papa.estado === 'activo' && papa.email === 'papa@test.com' && iso(papa.esencial_inicio) === lunesQueViene && papa.nutricion === false && !papa.esencial_stripe, 'entra con el código: empieza el lunes que viene');
check(mio.de === 'Ana' && mio.meses === 3 && iso(mio.inicio) === lunesQueViene && iso(mio.hasta) === fin.f && mio.acabado === false, 'y ve quién se lo ha regalado y hasta cuándo dura');
check((await b.select('regalos', {}).catch(() => [])).length === 0, 'la fila del regalo (con el correo de quien lo compró) no se ve desde su cuenta');
await su(`update regalos set hasta = $1 where sesion = $2`, [hoy, CS]);
await entrar('papa@test.com');
mio = await b.rpc('mi_regalo', {});
check(mio.acabado === true && (await de('papa@test.com')).estado === 'baja', 'el día que acaba, de baja (sin cobros): conserva su historial');
await aplicar({ sub: 'sub_PapaAbCdEf03', email: 'papa@test.com', nombre: 'Paco', nivel: 'ent', pago: 'm', inicio, estado_stripe: 'active', evento: ev() });
check((await de('papa@test.com')).estado === 'activo' && (await uno('select count(*)::int n from atletas where email = $1', ['papa@test.com'])).n === 1, 'si después se suscribe con su correo, es la misma ficha');

console.log('\nEl regalo a quien ya entrena con FBE Esencial');
g = await regalo({ sesion: 'cs_live_Otro12345678', pago: 'pi_Otro12345678', meses: 12, email: 'compra@test.com', nombre: 'Ana López' });
await entrar('papa@test.com');
u = await b.rpc('esencial_usar_codigo', { p_codigo: g.codigo });
check(u.ok && u.que === 'regalo' && u.otra === true && iso(u.hasta) > sumarDias(hoy, 360), 'lo usa en su cuenta; como paga una suscripción, se le avisa');
await aplicar({ sub: 'sub_PapaAbCdEf03', estado_stripe: 'past_due', evento: ev() });
check((await de('papa@test.com')).estado === 'activo', 'con el regalo en marcha, un cobro que falla no le para');
await aplicar({ sub: 'sub_PapaAbCdEf03', estado_stripe: 'canceled', evento: ev() });
check((await de('papa@test.com')).estado === 'activo', 'ni la baja de su suscripción');
check((await uno('select public.regalo_anular($1) r', ['pi_Otro12345678'])).r === true && (await de('papa@test.com')).estado === 'baja', 'si se devuelve el dinero del regalo, se cierra');
g = await regalo({ sesion: 'cs_live_Tercero123456', pago: 'pi_Tercero123456', meses: 3, email: 'compra@test.com' });
await su('select public.regalo_anular($1)', ['pi_Tercero123456']);
await b.auth.registrar('tarde@test.com', CLAVE, 'Tarde');
check((await api.canjearCodigo(g.codigo).catch(() => null)) == null && !(await regalo({ sesion: 'cs_live_Tercero123456', meses: 3 })).codigo, 'devuelto antes de usarlo: el código deja de valer y no se hace otro');

console.log('\nCon Apple, igual');
g = await regalo({ sesion: 'cs_live_Apple123456', meses: 3 });
await b.auth.registrar('apple@test.com', CLAVE, 'Apple');
const uidA = (await uno(`select id from auth.users where email = 'apple@test.com'`)).id;
const apple = (estado, caduca) => su(`select public.apple_aplicar($1, '1000001', 'fbe.esencial.entrenamiento.mensual', $2, $3::timestamptz, true, 'Production', '2000000123', 'x', $4::date)`, [uidA, estado, caduca, lunesQueViene]);
await apple('activa', new Date(Date.now() + 30 * 864e5).toISOString());
await entrar('apple@test.com');
u = await b.rpc('esencial_usar_codigo', { p_codigo: g.codigo });
check(u.ok && u.otra === true, 'quien paga con Apple puede usar un regalo (y se le avisa)');
await apple('caducada', new Date(Date.now() - 864e5).toISOString());
check((await de('apple@test.com')).estado === 'activo', 'al acabar lo de Apple, el regalo le mantiene dentro');

console.log('\nRepetirla');
{
  const { readFileSync } = await import('node:fs');
  await db.exec('reset role;');
  await db.exec('delete from public.fbe_migraciones where numero > 158;');   // (como dice la propia migración si ya hay otras después)
  const e = await falla(() => db.exec(readFileSync(new URL('../supabase/migraciones/158_esencial_dos_regalo.sql', import.meta.url), 'utf8')));
  check(!e && (await fila(SUB)).plan === 'dos' && (await uno('select count(*)::int n from regalos')).n === 4, `se puede ejecutar otra vez sin perder nada${e ? `: ${e.message}` : ''}`);
}

console.log(`\n${ok} correctas, ${fallos} fallos`);
await db.close?.();
process.exit(fallos ? 1 : 0);
