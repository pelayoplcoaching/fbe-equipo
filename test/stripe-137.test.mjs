// Migración 137 contra el esquema real (PGlite, con RLS): FBE Esencial pagado en la web, solo. Lo que dice Stripe de una
// suscripción (stripe_aplicar, la llama la función stripe-esencial) → la ficha: el alta con su código, el impago (en pausa),
// la vuelta al pagar, la baja y una suscripción nueva; los avisos que llegan desordenados; quien lleva seguimiento, sin
// tocar; la ficha que Pelayo dio de alta a mano. Y la semana 5 (quitar_series) y la receta renombrada.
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
const q = (sql, p = []) => b.sql(sql, p);
const falla = async (fn) => { try { await fn(); return null; } catch (e) { return e; } };
const su = async (sql, p = []) => { await db.exec('reset role;'); return (await db.query(sql, p)).rows; };
const aplicar = async (p) => (await su('select public.stripe_aplicar($1::jsonb) r', [JSON.stringify(p)]))[0].r;
const ficha = async (email) => (await su('select * from atletas where lower(email) = lower($1) order by creado_en desc limit 1', [email]))[0] || null;
const fila = async (sub) => (await su('select * from stripe_suscripciones where id = $1', [sub]))[0] || null;
const hoy = hoyISO(), lunes = lunesDe(hoy), inicio = sumarDias(lunes, 7 * 3);
const t = (min) => new Date(Date.now() + min * 60000).toISOString();
await db.exec('reset role;');

console.log('La 137');
const pr = (await su(`select has_function_privilege('anon', 'public.stripe_aplicar(jsonb)', 'execute') a1, has_function_privilege('authenticated', 'public.stripe_aplicar(jsonb)', 'execute') u1,
  has_function_privilege('service_role', 'public.stripe_aplicar(jsonb)', 'execute') s1, has_function_privilege('authenticated', 'public.stripe_invitacion_enviada(text)', 'execute') u2,
  has_function_privilege('service_role', 'public.stripe_invitacion_enviada(text)', 'execute') s2, has_function_privilege('authenticated', 'public.stripe_137()', 'execute') u3,
  has_table_privilege('anon', 'public.stripe_suscripciones', 'select') ta, has_table_privilege('authenticated', 'public.stripe_suscripciones', 'insert') ti,
  (select relrowsecurity from pg_class where oid = 'public.stripe_suscripciones'::regclass) rls, (select max(numero) from fbe_migraciones) n`))[0];
check(!pr.a1 && !pr.u1 && pr.s1 && !pr.u2 && pr.s2 && pr.u3 && !pr.ta && !pr.ti && pr.rls && Number(pr.n) >= 137,
  'stripe_aplicar y stripe_invitacion_enviada, solo el servidor; la tabla, de solo lectura y con seguridad por filas; stripe_137, con sesión');
check((await aplicar({ sub: 'nada' })).error === 'sub', 'un id que no es de una suscripción, no');

console.log('\nEl alta: el aviso de la suscripción y el del pago, en cualquier orden');
const SUB = 'sub_1AbCdEfGhIjKlMn';
let r = await aplicar({ sub: SUB, cliente: 'cus_AbCdEf123456', estado_stripe: 'active', evento: t(0), nivel: 'nut', pago: 'm', inicio });
check(r.ok && r.estado === 'activa' && r.sin_correo && !(await ficha('nueva@test.com')), 'llega antes la suscripción (sin correo): se apunta, sin ficha todavía');
r = await aplicar({ sub: SUB, email: 'Nueva@Test.com', nombre: '  Nueva   Persona ', nivel: 'nut', pago: 'm' });
let a = await ficha('nueva@test.com');
check(r.nueva && /^FBE-[A-Z2-9]{5}-[A-Z2-9]{5}$/.test(r.codigo) && r.caduca === sumarDias(inicio, 7) && r.inicio === inicio && r.nivel === 'nutricion' && r.nombre === 'Nueva Persona',
  `con el pago, su ficha y su código (${r.codigo}), que vale hasta una semana después de su lunes (${r.caduca})`);
check(a && a.modalidad === 'por_su_cuenta' && a.estado === 'invitado' && a.nutricion === true && a.esencial_stripe === true && a.esencial_inicio === inicio && a.objetivo === 'FBE Esencial · Entrenamiento y nutrición' && a.email === 'nueva@test.com',
  'la ficha: FBE Esencial, invitada, con nutrición, su lunes y la lleva Stripe');
const codigo1 = r.codigo;
r = await aplicar({ sub: SUB, email: 'nueva@test.com', nombre: 'Nueva Persona' });
check(r.codigo && r.codigo !== codigo1 && !r.nueva, 'si el correo no llegó a salir (Stripe repite el aviso), un código nuevo (el anterior deja de valer)');
const codigo = r.codigo;
check((await su(`select public.stripe_invitacion_enviada($1) x`, [SUB]))[0].x === true && !(await aplicar({ sub: SUB, email: 'nueva@test.com' })).codigo,
  'con el correo enviado, ya no se manda otro');
check((await su(`select count(*)::int n from invitaciones where atleta_id = $1 and usada_en is null and caduca_en > now()`, [a.id]))[0].n === 1, 'y solo le vale un código');
check((await aplicar({ sub: SUB, estado_stripe: 'trialing', evento: t(-5) })).estado === 'activa', 'un aviso más viejo que el último no cambia nada');

await b.auth.registrar('nueva@test.com', 'clave-nueva', 'Nueva');
check(!!(await falla(() => api.canjearCodigo(codigo1))) || (await ficha('nueva@test.com')).perfil_id == null, 'el código de antes ya no vale');
await api.canjearCodigo(codigo);
a = await ficha('nueva@test.com');
check(a.estado === 'activo' && !!a.perfil_id, 'con el código bueno entra: activa');
const yo = await q('select id, estado from stripe_suscripciones');
check(yo.length === 1 && yo[0].id === SUB, 'ella ve su suscripción (y solo la suya)');

console.log('\nEl cobro que no entra, y que entra');
check((await aplicar({ sub: SUB, estado_stripe: 'past_due', evento: t(10) })).pausa === true && (await ficha('nueva@test.com')).estado === 'pausado', 'falla el cobro: su ficha, en pausa');
check((await aplicar({ sub: SUB, estado_stripe: 'active', evento: t(5) })).estado === 'impago' && (await ficha('nueva@test.com')).estado === 'pausado', 'un «activa» que llega tarde (más viejo) no la saca de la pausa');
check((await aplicar({ sub: SUB, estado_stripe: 'active', evento: t(20) })).estado === 'activa' && (await ficha('nueva@test.com')).estado === 'activo', 'entra el pago: activa otra vez');

console.log('\nLa baja y la vuelta');
r = await aplicar({ sub: SUB, estado_stripe: 'active', baja_al_final: true, fin_periodo: t(60 * 24 * 20), evento: t(30) });
check(r.estado === 'activa' && (await ficha('nueva@test.com')).estado === 'activo' && (await fila(SUB)).baja_al_final === true, 'se da de baja: sigue hasta el final de lo pagado');
check((await aplicar({ sub: SUB, estado_stripe: 'canceled', evento: t(40) })).baja === true && (await ficha('nueva@test.com')).estado === 'baja', 'Stripe la cierra al final: de baja');
const SUB2 = 'sub_2ZyXwVuTsRqPoN';
r = await aplicar({ sub: SUB2, email: 'nueva@test.com', nombre: 'Nueva Persona', nivel: 'ent', pago: 'a', estado_stripe: 'active', evento: t(50), inicio });
a = await ficha('nueva@test.com');
check(!r.nueva && !r.codigo && a.estado === 'activo' && a.nutricion === false && a.objetivo === 'FBE Esencial · Entrenamiento', 'vuelve con otra suscripción (ahora solo entrenamiento): la misma ficha, activa, sin código (ya tiene cuenta)');
check((await aplicar({ sub: SUB, estado_stripe: 'canceled', evento: t(60) })).baja !== true && (await ficha('nueva@test.com')).estado === 'activo', 'un aviso de la suscripción vieja no le da de baja si tiene otra activa');

console.log('\nQuien lleva seguimiento, y quien Pelayo dio de alta a mano');
await b.auth.registrar('coach@fbe.test', 'contraseña-coach', 'Coach');
await q(`update perfiles set rol = 'coach' where id = $1`, [b.auth.sesion().user.id]);
const conCoach = await api.crearAtleta({ nombre: 'Luis Seguimiento', email: 'luis@test.com', nivel: 'novato' });
r = await aplicar({ sub: 'sub_3LuisLuisLuis', email: 'luis@test.com', nombre: 'Luis', nivel: 'ent', pago: 'm', estado_stripe: 'active', evento: t(0) });
const luis = await ficha('luis@test.com');
check(r.seguimiento && luis.id === conCoach.id && luis.modalidad !== 'por_su_cuenta' && !luis.esencial_stripe && !r.codigo, 'con seguimiento: no se toca su ficha');
const aMano = await api.crearAtletaEsencial({ nombre: 'Marta Mano', email: 'marta@test.com', inicio: lunes });
r = await aplicar({ sub: 'sub_4MartaMarta', email: 'MARTA@test.com', nombre: 'Marta', nivel: 'ent', pago: 'm', estado_stripe: 'active', evento: t(0) });
const marta = await ficha('marta@test.com');
check(r.atleta === aMano.atleta.id && !r.codigo && !r.nueva && marta.esencial_stripe === true && (await fila('sub_4MartaMarta')).atleta_id === marta.id,
  'la que dio de alta a mano: la misma ficha, la lleva Stripe desde ahora y no se le manda otro código (tiene el de Pelayo)');
check((await aplicar({ sub: 'sub_5SinCorreoNo', nombre: 'X' })).sin_correo === true, 'sin correo, no hay ficha que dar de alta');

console.log('\nLa semana 5 y la receta');
const def = (await su(`select pg_get_functiondef('public.esencial_semana_siguiente(jsonb,uuid)'::regprocedure) d`))[0].d;
check(/quitar_series/.test(def) && /greatest\(1, v_series - \(v_jp ->> 'quitar_series'\)::int\)/.test(def) && /esencial_esfuerzo_hipertrofia/.test(def),
  'la semana 5 quita a la plantilla las series de la vuelta (quitar_series), con lo de la 123 dentro');
await su(`insert into recetas (nombre, ingredientes, preparacion) values ('Heura al estilo fajita con arroz y alubias', '[{"nombre":"Heura en tiras","cantidad":150,"unidad":"g"}]', 'Saltea la heura con el pimiento.'),
  ('Hamburguesa  de Heura al plato con ensalada', '[{"nombre":"Hamburguesa de heura","cantidad":1}]', null), ('Ensalada de queso', '[{"nombre":"Queso fresco","cantidad":80,"unidad":"g"}]', 'Sin nada de eso.')`);
await db.exec('reset role;');
// (18/12/2026) con una posterior ya puesta (la 138), la 137 se niega a repetirse (su seguro): se aparta un momento
await db.exec('delete from fbe_migraciones where numero > 137');
await db.exec((await import('node:fs')).readFileSync(new URL('../supabase/migraciones/137_stripe_esencial.sql', import.meta.url), 'utf8'));
const rec = Object.fromEntries((await su(`select nombre, ingredientes, preparacion from recetas where nombre in ('Tiras vegetales al estilo fajita con arroz y alubias', 'Hamburguesa vegetal al plato con ensalada', 'Ensalada de queso')`)).map((x) => [x.nombre, x]));
const tiras = rec['Tiras vegetales al estilo fajita con arroz y alubias'], hamb = rec['Hamburguesa vegetal al plato con ensalada'];
check(tiras && hamb && tiras.ingredientes[0].nombre === 'Proteína vegetal en tiras' && tiras.preparacion === 'Saltea la proteína vegetal con el pimiento.' && hamb.ingredientes[0].nombre === 'Hamburguesa de proteína vegetal'
  && rec['Ensalada de queso']?.preparacion === 'Sin nada de eso.' && (await su(`select count(*)::int n from recetas where nombre ~* 'heura' or ingredientes::text ~* 'heura' or coalesce(preparacion, '') ~* 'heura'`))[0].n === 0,
  'las dos recetas, sin la marca en el nombre ni en sus ingredientes ni en su preparación (las demás, igual); y la migración se puede repetir');

console.log(`\n${ok} correctas, ${fallos} fallidas`);
process.exit(fallos ? 1 : 0);
