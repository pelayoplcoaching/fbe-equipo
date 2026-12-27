// (17/12/2026, punto 5) La función stripe-esencial: la firma de Stripe, qué avisos cuentan, el lunes de inicio, el correo
// de la invitación y, de punta a punta, con la base de verdad (PGlite con la 137) y Stripe y Resend de mentira: el pago
// crea su ficha y le llega su código, que sirve para entrar; Stripe repite el aviso y no sale otro correo; un fallo del
// correo responde 500 (Stripe lo repite) con un código nuevo; el impago la pausa y la baja la cierra.
import { readFileSync } from 'node:fs';
import { atender, firmar, firmaValida, desdeEvento, regaloDeEvento, devolucionDeEvento, correoRegalo, inicioDe, correoInvitacion, TANDAS, TOLERANCIA_S, APP_POR_DEFECTO } from '../supabase/functions/stripe-esencial/stripe.js';
import { generarFuncionPanel } from '../scripts/funcion-panel.mjs';
import { crearPglite, crearBackendPglite } from './backend-pglite.mjs';
import { crearApi } from '../web/src/datos/api.js';
import { hoyISO, fechaMadrid } from '../web/src/logica/fechas.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
process.on('unhandledRejection', (e) => { console.error('ERROR:', e.message); process.exit(1); });
const leer = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const SECRETO = 'whsec_prueba_1234567890abcdef';
const AHORA = Date.UTC(2026, 11, 17, 18, 0, 0);
const seg = Math.floor(AHORA / 1000);

console.log('La firma de Stripe');
{
  const cuerpo = JSON.stringify({ id: 'evt_1', type: 'x', texto: 'Ñandú' });
  const v1 = await firmar(cuerpo, SECRETO, seg);
  // (la misma cuenta que hace Stripe: HMAC-SHA256 de «t.cuerpo» con el secreto, en hexadecimal)
  const { createHmac } = await import('node:crypto');
  check(v1 === createHmac('sha256', SECRETO).update(`${seg}.${cuerpo}`, 'utf8').digest('hex'), 'la firma es la de Stripe (HMAC-SHA256 de «t.cuerpo»), también con tildes');
  check(await firmaValida(cuerpo, `t=${seg},v1=${v1}`, SECRETO, AHORA), 'una firma buena vale');
  check(await firmaValida(cuerpo, `t=${seg},v1=${'0'.repeat(64)},v1=${v1},v0=abc`, SECRETO, AHORA), 'vale si una de sus v1 es buena (al cambiar el secreto llegan dos)');
  check(await firmaValida(cuerpo, `t=${seg},v1=${v1}`, `whsec_otro, ${SECRETO}`, AHORA), 'con dos secretos (separados por comas), vale el que toque');
  check(!(await firmaValida(cuerpo + ' ', `t=${seg},v1=${v1}`, SECRETO, AHORA)), 'si cambia una letra del aviso, no');
  check(!(await firmaValida(cuerpo, `t=${seg},v1=${v1}`, 'whsec_otro', AHORA)), 'con otro secreto, no');
  check(!(await firmaValida(cuerpo, `t=${seg},v1=${v1}`, SECRETO, AHORA + (TOLERANCIA_S + 5) * 1000)), 'un aviso de hace más de 5 minutos, no (no se puede repetir uno viejo)');
  check(!(await firmaValida(cuerpo, '', SECRETO, AHORA)) && !(await firmaValida(cuerpo, `v1=${v1}`, SECRETO, AHORA)) && !(await firmaValida(cuerpo, `t=${seg},v1=${v1}`, '', AHORA)),
    'sin cabecera, sin fecha o sin secreto, no');
}

console.log('\nQué avisos cuentan y qué se saca de ellos');
{
  const hoy = '2026-12-17';
  check(inicioDe({ tanda: 'fundador-2027-01' }, null, hoy) === '2027-01-11' && TANDAS['fundador-2027-01'] === '2027-01-11', 'la tanda de los fundadores empieza el lunes 11 de enero');
  check(inicioDe({ inicio: '2027-02-08', tanda: 'fundador-2027-01' }, null, hoy) === '2027-02-08', 'si la web manda su lunes (metadata.inicio), ese');
  const ancla = (iso) => Math.floor(new Date(iso).getTime() / 1000);
  check(inicioDe({}, ancla('2027-03-01T08:00:00Z'), hoy) === '2027-03-01' && inicioDe({}, ancla('2027-03-04T08:00:00Z'), hoy) === '2027-03-08' && inicioDe({}, ancla('2026-12-10T08:00:00Z'), hoy) === null,
    'sin tanda: el lunes de su primer cobro (o el siguiente); si ya pasó, ninguno (la base pone el lunes que viene)');
  const sesion = (extra = {}) => ({ type: 'checkout.session.completed', created: seg, data: { object: { object: 'checkout.session', mode: 'subscription', status: 'complete', subscription: 'sub_ABC123def456', customer: 'cus_ABC123def456',
    customer_details: { email: 'Lucia@Correo.es', name: 'Lucía Pérez' }, metadata: { programa: 'esencial', tanda: 'fundador-2027-01', ventana: 'v1', nivel: 'nut', pago: 'a' }, ...extra } } });
  const p = desdeEvento(sesion(), hoy);
  check(p && p.sub === 'sub_ABC123def456' && p.cliente === 'cus_ABC123def456' && p.email === 'Lucia@Correo.es' && p.nombre === 'Lucía Pérez' && p.nivel === 'nut' && p.pago === 'a' && p.inicio === '2027-01-11' && !('estado_stripe' in p),
    'el pago (checkout.session.completed): suscripción, cliente, correo, nombre, nivel, pago y su lunes (sin estado: la base lo da por activa)');
  check(desdeEvento(sesion({ metadata: { programa: 'puesta-a-punto' } }), hoy) === null && desdeEvento(sesion({ mode: 'payment', subscription: null }), hoy) === null
    && desdeEvento(sesion({ status: 'open' }), hoy) === null && desdeEvento(sesion({ metadata: {} }), hoy) === null, 'otro producto (la Puesta a punto), un pago suelto o sin terminar, no');
  const sus = (tipo, extra = {}) => ({ type: tipo, created: seg, data: { object: { object: 'subscription', id: 'sub_ABC123def456', customer: 'cus_ABC123def456', status: 'active', cancel_at_period_end: false,
    billing_cycle_anchor: ancla('2027-01-11T08:00:00Z'), items: { data: [{ current_period_end: ancla('2027-02-11T08:00:00Z') }] }, metadata: { programa: 'esencial', tanda: 'fundador-2027-01', nivel: 'ent', pago: 'm' }, ...extra } } });
  const q = desdeEvento(sus('customer.subscription.updated', { status: 'past_due', cancel_at_period_end: true }), hoy);
  check(q && q.sub === 'sub_ABC123def456' && q.estado_stripe === 'past_due' && q.evento === new Date(AHORA).toISOString() && q.fin_periodo === '2027-02-11T08:00:00.000Z' && q.baja_al_final === true && q.inicio === '2027-01-11' && q.nivel === 'ent' && q.pago === 'm',
    'la suscripción (customer.subscription.*): su estado, cuándo lo dijo Stripe, hasta cuándo está pagada y si se da de baja al final');
  check(desdeEvento(sus('customer.subscription.deleted', { status: 'canceled' }), hoy).estado_stripe === 'canceled' && desdeEvento(sus('customer.subscription.created'), hoy).estado_stripe === 'active',
    'la creada y la borrada, también');
  // (25/12/2026, la reserva de prueba de Pelayo) la baja hecha en el portal de Stripe: cancel_at_period_end se queda en false y lo que
  // pone es la fecha, cancel_at
  const fin11 = ancla('2027-01-11T08:00:00Z'), baja = (x) => { const y = desdeEvento(sus('customer.subscription.updated', x), hoy); return [y.baja_al_final, y.fin_periodo.slice(0, 16)].join(' '); };
  check(baja({ cancel_at_period_end: false, cancel_at: fin11, items: { data: [{ current_period_end: fin11 }] } }) === 'true 2027-01-11T08:00', 'la baja del portal (solo cancel_at): se da de baja, y hasta cuándo');
  check(baja({ cancel_at_period_end: true, cancel_at: null }) === 'true 2027-02-11T08:00' && baja({ cancel_at_period_end: true, cancel_at: ancla('2027-02-11T08:00:00Z') }) === 'true 2027-02-11T08:00', 'la baja de antes (cancel_at_period_end), con fecha o sin ella, igual');
  check(baja({ cancel_at: ancla('2027-03-20T08:00:00Z') }) === 'true 2027-03-20T08:00', 'si la fecha de la baja no es la del periodo, manda la de la baja');
  check(baja({ cancel_at_period_end: false, cancel_at: null }) === 'false 2027-02-11T08:00' && baja({}) === 'false 2027-02-11T08:00', 'si se arrepiente (los dos vacíos), deja de estar de baja');
  const cambio = desdeEvento(sus('customer.subscription.updated', { items: { data: [{ current_period_end: 1, price: { id: 'price_1UfNOxAf1PxT1FDleKe1AY3C', metadata: { programa: 'esencial', nivel: 'nut', pago: 'a' } } }] } }), hoy);
  check(cambio.nivel === 'nut' && cambio.pago === 'a', 'si cambia de plan en el portal, el nivel y el pago salen del precio nuevo (los datos de la suscripción no cambian)');
  check(desdeEvento(sus('invoice.paid'), hoy) === null && desdeEvento(sus('customer.subscription.updated', { metadata: {} }), hoy) === null && desdeEvento({}, hoy) === null,
    'otros avisos, o una suscripción que no es de FBE Esencial, no');
}

console.log('\n(158) El plan para dos y el regalo: qué se saca de los avisos');
{
  const base = { object: 'subscription', id: 'sub_ABC123def456', customer: 'cus_ABC123def456', status: 'active' };
  const con = (m, pm) => desdeEvento({ type: 'customer.subscription.updated', created: seg, data: { object: { ...base, metadata: { programa: 'esencial', nivel: 'ent', ...m }, items: { data: [{ price: { metadata: pm || {} } }] } } } }, '2026-12-17');
  check(con({ plan: 'dos' }).plan === 'dos' && con({ plan: 'dos' }, { programa: 'esencial', nivel: 'nut', plan: 'dos' }).plan === 'dos', 'el plan para dos, de la suscripción o de su precio');
  check(con({ plan: 'dos' }, { programa: 'esencial', nivel: 'ent' }).plan === 'uno' && con({}, { programa: 'esencial', plan: 'dos' }).plan === 'dos', 'si cambia en el portal, manda el precio (deja de ser para dos, o empieza a serlo)');
  check(!('plan' in con({})), 'una suscripción de siempre, sin nada nuevo');
  const cs = (x = {}, m = {}) => ({ type: 'checkout.session.completed', created: seg, data: { object: { object: 'checkout.session', id: 'cs_live_AbCdEf123456', mode: 'payment', status: 'complete', payment_status: 'paid', payment_intent: 'pi_AbCdEf123456',
    customer_details: { email: 'Ana@Correo.es', name: 'Ana López' }, metadata: { programa: 'esencial', plan: 'regalo', meses: '3', para: 'Papá', ...m }, ...x } } });
  const g = regaloDeEvento(cs());
  check(g.sesion === 'cs_live_AbCdEf123456' && g.pago === 'pi_AbCdEf123456' && g.meses === 3 && g.email === 'Ana@Correo.es' && g.nombre === 'Ana López' && g.para === 'Papá' && desdeEvento(cs(), '2026-12-17') === null, 'un regalo pagado: su pago, los meses, quién lo compra y para quién');
  check(regaloDeEvento(cs({ custom_fields: [{ key: 'para', text: { value: 'Mamá' } }] }, { para: undefined })).para === 'Mamá', 'para quién, también de un campo de la página de pago');
  check([cs({ payment_status: 'unpaid' }), cs({ mode: 'subscription' }), cs({}, { meses: '5' }), cs({}, { plan: 'otro' }), cs({}, { programa: 'puesta-a-punto' })].every((x) => regaloDeEvento(x) === null), 'sin pagar, de otros meses o de otro producto, no');
  check(regaloDeEvento({ ...cs(), type: 'checkout.session.async_payment_succeeded' })?.meses === 3, 'si el pago se confirma más tarde, entonces');
  const dev = (x) => devolucionDeEvento({ type: 'charge.refunded', data: { object: { object: 'charge', payment_intent: 'pi_AbCdEf123456', ...x } } });
  check(dev({ refunded: true }) === 'pi_AbCdEf123456' && dev({ refunded: false }) === null, 'una devolución entera cuenta; una parcial, no');
  const c = correoRegalo({ codigo: 'FBE-ABCDE-23456', meses: 12, para: '<b>Papá</b>', nombre: 'Ana López', email: 'ana@correo.es', caduca: '2027-12-27' });
  check(c.asunto === 'Tu regalo de FBE Esencial: el código y la tarjeta' && /^Hola, Ana\. Gracias por regalar FBE Esencial: un año para/.test(c.texto) && c.texto.includes('27 de diciembre de 2027') && c.texto.includes('no se renueva'),
    'el correo a quien lo compra: el código, hasta cuándo vale y que no se renueva');
  check(c.html.includes('regalo.html#codigo=FBE-ABCDE-23456&amp;meses=12') && c.html.includes('Ver e imprimir la tarjeta') && !c.html.includes('<b>Papá') && !/<script/i.test(c.html), 'con el botón de la tarjeta, y lo que se escribe no puede meter código');
}

console.log('\nEl correo de la invitación');
{
  const c = correoInvitacion({ nombre: 'Lucía Pérez', email: 'lucia@correo.es', codigo: 'FBE-ABCDE-23456', inicio: '2027-01-11', caduca: '2027-01-18' }, {});
  check(c.asunto === 'Tu plaza en FBE Esencial: tu código para entrar' && c.texto.startsWith('Hola, Lucía. Ya tienes tu plaza en FBE Esencial.')
    && c.texto.includes(`${APP_POR_DEFECTO}?codigo=FBE-ABCDE-23456&plan=esencial`) && c.texto.includes('escribe FBE-ABCDE-23456') && /que empieza el lunes 11 de enero/.test(c.texto),
    'el mismo mensaje del alta a mano: su nombre, el enlace con su código, el código y el día que empieza');
  check(c.html.includes('href="https://atletas.fuerzabasadaenevidencia.com/?codigo=FBE-ABCDE-23456&amp;plan=esencial"') && c.html.includes('Activa tu cuenta') && !/<script/i.test(c.html),
    'en HTML, con el enlace y un botón');
  const x = correoInvitacion({ nombre: '<b>Ana</b>', codigo: 'FBE-ABCDE-23456' }, { APP_URL: 'https://otra.test/app/, https://segunda.test/' });
  check(x.texto.includes('https://otra.test/app/?codigo=') && x.html.includes('&lt;b&gt;Ana&lt;/b&gt;') && !x.html.includes('<b>Ana'), 'con APP_URL, su primera dirección; lo que escribe la persona no se cuela como HTML');
}

console.log('\nEl archivo para pegar en Supabase');
{
  const panel = leer('supabase/stripe-esencial-panel.ts');
  check(panel === await generarFuncionPanel('stripe-esencial') && /desactiva «Verify JWT»/.test(panel) && /STRIPE_WEBHOOK_SECRET/.test(panel) && /Deno\.serve/.test(panel), 'está al día y dice cómo desplegarla');
  check(/STRIPE_WEBHOOK_SECRET/.test(leer('supabase/functions/stripe-esencial/index.ts')) && !/sk_live|sk_test|whsec_[A-Za-z0-9]{20,}/.test(panel + leer('supabase/functions/stripe-esencial/stripe.js')),
    'el secreto lo pone Pelayo en Supabase: no hay ninguna clave en el código');
}

console.log('\nEn la app: su plan, en pausa hasta que se cobre');
{
  const { enPausaPorPago, TEXTOS_PAGO, PORTAL_ESENCIAL } = await import('../web/src/logica/esencial-alta.js');
  check(enPausaPorPago({ estado: 'pausado', esencial_stripe: true }) && !enPausaPorPago({ estado: 'pausado' }) && !enPausaPorPago({ estado: 'activo', esencial_stripe: true }) && !enPausaPorPago(null),
    'solo quien pagó en la web y tiene la ficha en pausa por Stripe (la pausa de una semana de su coach es otra cosa)');
  check(TEXTOS_PAGO.titulo === 'Tu plan está en pausa' && /En cuanto se cobre/.test(TEXTOS_PAGO.cuerpo) && !/apple|google/i.test(Object.values(TEXTOS_PAGO).join(' ')), 'los textos');
  const es = leer('web/src/ui/atleta/Esencial.jsx'), hoy = leer('web/src/ui/atleta/Hoy.jsx');
  const tarjeta = es.slice(es.indexOf('export function TarjetaPago'), es.indexOf('export function HojaMarcas'));
  check(/const enLaApp = esApp\(\)/.test(tarjeta) && /enLaApp\s*\?[^:]*TEXTOS_PAGO\.appAntes[\s\S]*:\s*<a [^>]*href=\{PORTAL_ESENCIAL\}/.test(tarjeta) && PORTAL_ESENCIAL.startsWith('https://billing.stripe.com/'),
    'en la web, el botón al portal de Stripe; dentro de una app de tienda, sin enlace a otro cobro');
  check(/if \(enPausaPorPago\(atleta\)\) return <TarjetaMarcas \/>;/.test(es) && es.indexOf("if (atleta.estado === 'baja') return <>{dos}<TarjetaMarcas /></>;") < es.indexOf('if (enPausaPorPago(atleta))'),
    'en Hoy, sin el cierre de la semana ni la siguiente hasta que se cobre (sus marcas, sí)');
  check(/trasHeroe=\{!propio && porSuCuenta && atleta\.estado === 'pausado' && atleta\.esencial_stripe === true \? <TarjetaPago \/>/.test(hoy) && /perezoso\(\(\) => import\('\.\/Esencial\.jsx'\), 'TarjetaPago'/.test(hoy),
    'el aviso, justo bajo el héroe de Hoy (cargado aparte, con lo de FBE Esencial)');
}

console.log('\nDe punta a punta: la base de verdad (PGlite) y Stripe y Resend de mentira');
if (hoyISO() !== fechaMadrid()) console.log('  (ahora mismo, el día de este ordenador no es el de Madrid: se salta)');
else {
  const db = await crearPglite();
  const b = crearBackendPglite(db);
  const api = crearApi(b);
  const su = async (sql, p = []) => { await db.exec('reset role;'); return (await db.query(sql, p)).rows; };
  const ficha = async (email) => (await su('select * from atletas where lower(email) = lower($1) order by creado_en desc limit 1', [email]))[0] || null;
  const env = { SUPABASE_URL: 'https://base.test', SUPABASE_SERVICE_ROLE_KEY: 'clave-de-servicio', STRIPE_WEBHOOK_SECRET: SECRETO, RESEND_API_KEY: 're_prueba', AVISOS_REMITENTE: 'FBE <avisos@fbe.test>' };
  const correos = [], rpcs = [];
  let resendCae = false;
  const f = async (url, o = {}) => {
    const u = String(url);
    if (u.startsWith('https://base.test/rest/v1/rpc/')) {
      const nombre = u.split('/').pop(); const args = JSON.parse(o.body || '{}');
      rpcs.push([nombre, args, o.headers]);
      const filas = nombre === 'stripe_aplicar' ? await su('select public.stripe_aplicar($1::jsonb) r', [JSON.stringify(args.p)])
        : nombre === 'stripe_invitacion_enviada' ? await su('select public.stripe_invitacion_enviada($1) r', [args.p_sub])
        : nombre === 'regalo_aplicar' ? await su('select public.regalo_aplicar($1::jsonb) r', [JSON.stringify(args.p)])
        : nombre === 'regalo_enviado' ? await su('select public.regalo_enviado($1) r', [args.p_sesion])
        : nombre === 'regalo_anular' ? await su('select public.regalo_anular($1) r', [args.p_pago]) : null;
      if (!filas) return new Response('{"message":"no existe"}', { status: 404 });
      return new Response(JSON.stringify(filas[0].r), { status: 200 });
    }
    if (u === 'https://api.resend.com/emails') {
      if (resendCae) return new Response('{"message":"caído"}', { status: 503 });
      correos.push({ cuerpo: JSON.parse(o.body), cab: o.headers });
      return new Response('{"id":"correo-1"}', { status: 200 });
    }
    return new Response('no', { status: 599 });
  };
  const mandar = async (ev, { firma = null, cuando = AHORA, e = env } = {}) => {
    const cuerpo = JSON.stringify(ev);
    const t = Math.floor(cuando / 1000);
    const cab = { 'content-type': 'application/json', 'stripe-signature': firma ?? `t=${t},v1=${await firmar(cuerpo, SECRETO, t)}` };
    const r = await atender(new Request('https://base.test/functions/v1/stripe-esencial', { method: 'POST', headers: cab, body: cuerpo }), { env: e, f, ahora: cuando });
    return { estado: r.status, cuerpo: await r.json() };
  };
  const SUB = 'sub_Web1Lucia2026';
  const meta = { programa: 'esencial', tanda: 'fundador-2027-01', ventana: 'v1', nivel: 'nut', pago: 'a' };
  const pago = { id: 'evt_pago', livemode: true, type: 'checkout.session.completed', created: seg, data: { object: { object: 'checkout.session', mode: 'subscription', status: 'complete', subscription: SUB, customer: 'cus_Web1Lucia2026',
    customer_details: { email: 'Lucia@Correo.es', name: 'Lucía Pérez' }, metadata: meta } } };
  const sus = (estado, segs, extra = {}) => ({ id: `evt_${estado}_${segs}`, livemode: true, type: 'customer.subscription.updated', created: seg + segs, data: { object: { object: 'subscription', id: SUB, customer: 'cus_Web1Lucia2026',
    status: estado, cancel_at_period_end: false, billing_cycle_anchor: Math.floor(Date.UTC(2027, 0, 11, 8) / 1000), metadata: meta, ...extra } } });

  let r = await mandar(pago, { firma: 't=1,v1=' + '0'.repeat(64) });
  check(r.estado === 400 && r.cuerpo.error === 'firma' && !rpcs.length, 'con una firma falsa, 400 y no toca nada');
  check((await mandar({ ...pago, livemode: false })).cuerpo.ignorado === 'prueba' && !rpcs.length, 'un aviso del modo de prueba de Stripe no se aplica (salvo con STRIPE_PRUEBAS=1)');
  const dePrueba = { ...pago, data: { object: { ...pago.data.object, metadata: { ...meta, tanda: 'prueba-web' } } } };
  check((await mandar(dePrueba)).cuerpo.ignorado === 'prueba' && !rpcs.length, 'una reserva de prueba de la web (tanda «prueba-web») tampoco');
  check((await mandar({ ...pago, type: 'invoice.paid' })).estado === 200 && !rpcs.length, 'otros avisos: 200 y nada');
  const { STRIPE_WEBHOOK_SECRET: _s, ...sinSecreto } = env;
  check((await mandar(pago, { e: sinSecreto })).estado === 500, 'sin el secreto puesto en Supabase, 500 (Stripe lo repetirá cuando esté)');

  resendCae = true;
  r = await mandar(pago);
  const primero = (await su('select invitacion_creada_en, invitacion_enviada_en from stripe_suscripciones where id = $1', [SUB]))[0];
  check(r.estado === 500 && !correos.length && primero.invitacion_creada_en && !primero.invitacion_enviada_en && (await ficha('lucia@correo.es'))?.estado === 'invitado',
    'si el correo falla: 500 (Stripe lo repite); la ficha ya está, el correo sin mandar');
  resendCae = false;
  r = await mandar(pago);
  const a = await ficha('lucia@correo.es');
  const c = correos[0];
  const codigo = c?.cuerpo.text.match(/FBE-[A-Z2-9]{5}-[A-Z2-9]{5}/)?.[0];
  check(r.estado === 200 && r.cuerpo.invitacion === true && r.cuerpo.nueva === false && !('codigo' in r.cuerpo) && correos.length === 1,
    'Stripe lo repite: 200 y sale el correo (el código no va en la respuesta, que Stripe guarda)');
  check(c.cuerpo.to[0] === 'lucia@correo.es' && c.cuerpo.from === env.AVISOS_REMITENTE && c.cuerpo.reply_to === 'pelayofbe@fuerzabasadaenevidencia.com' && c.cuerpo.subject === 'Tu plaza en FBE Esencial: tu código para entrar'
    && c.cab['Idempotency-Key'] === `alta-${SUB}-${codigo}` && c.cab.Authorization === 'Bearer re_prueba' && /Hola, Lucía\./.test(c.cuerpo.text) && /que empieza el lunes 11 de enero/.test(c.cuerpo.text),
    'el correo: a su dirección, desde la de los avisos, las respuestas a Pelayo, y el mensaje con su código y su lunes');
  check(a.modalidad === 'por_su_cuenta' && a.nutricion === true && a.esencial_stripe === true && a.esencial_inicio === '2027-01-11' && a.nombre === 'Lucía Pérez', 'su ficha: FBE Esencial con nutrición, desde el 11 de enero');
  check(rpcs.some(([n, x]) => n === 'stripe_invitacion_enviada' && x.p_sub === SUB) && rpcs.every(([, , h]) => h.apikey === 'clave-de-servicio'), 'apunta que el correo salió; habla con la base con la clave de servicio');

  r = await mandar(pago);
  check(r.estado === 200 && correos.length === 1, 'otra vez el mismo aviso: no sale otro correo');
  r = await mandar(sus('active', 10));
  check(r.estado === 200 && r.cuerpo.estado === 'activa' && correos.length === 1, 'el aviso de la suscripción activa: nada nuevo');

  await b.auth.registrar('lucia@correo.es', 'clave-lucia', 'Lucía');
  await api.canjearCodigo(codigo);
  check((await ficha('lucia@correo.es')).estado === 'activo', 'con el código del correo, entra');

  // La baja en el portal: queda apuntada con su día y ella sigue dentro; si se arrepiente, se quita
  const fila = async () => (await su("select estado, baja_al_final, to_char(fin_periodo at time zone 'Europe/Madrid', 'YYYY-MM-DD HH24:MI') fin from stripe_suscripciones where id = $1", [SUB]))[0];
  const fin = Math.floor(Date.UTC(2027, 0, 11, 8) / 1000), periodo = { items: { data: [{ current_period_end: fin }] } };
  await mandar(sus('active', 12, { ...periodo, cancel_at: fin }));
  const dada = await fila();
  check(dada.baja_al_final === true && dada.estado === 'activa' && dada.fin === '2027-01-11 09:00' && (await ficha('lucia@correo.es')).estado === 'activo', 'se da de baja en el portal de Stripe: la app lo apunta con su día, y ella sigue dentro hasta entonces');
  await mandar(sus('active', 14, { ...periodo, cancel_at: null }));
  check((await fila()).baja_al_final === false, 'se arrepiente: ya no consta la baja');

  r = await mandar(sus('past_due', 20));
  check(r.cuerpo.pausa === true && (await ficha('lucia@correo.es')).estado === 'pausado', 'falla el cobro: su plan, en pausa');
  r = await mandar(sus('active', 30));
  check((await ficha('lucia@correo.es')).estado === 'activo', 'se cobra: sigue');
  r = await mandar(sus('active', 25, { status: 'past_due' }));
  check((await ficha('lucia@correo.es')).estado === 'activo', 'un aviso viejo que llega tarde no la vuelve a pausar');
  r = await mandar({ ...sus('canceled', 40), type: 'customer.subscription.deleted' });
  check(r.cuerpo.baja === true && (await ficha('lucia@correo.es')).estado === 'baja' && correos.length === 1, 'la baja: se cierra (sin correos)');

  // (158) Un regalo, de punta a punta
  const reg = { id: 'evt_reg', livemode: true, type: 'checkout.session.completed', created: seg, data: { object: { object: 'checkout.session', id: 'cs_live_Regalo12345678', mode: 'payment', status: 'complete', payment_status: 'paid', payment_intent: 'pi_Regalo12345678',
    customer_details: { email: 'ana@correo.es', name: 'Ana López' }, metadata: { programa: 'esencial', plan: 'regalo', meses: '3', para: 'Papá' } } } };
  resendCae = true;
  check((await mandar(reg)).estado === 500 && correos.length === 1, 'un regalo: si el correo falla, 500 (Stripe lo repite)');
  resendCae = false;
  r = await mandar(reg);
  const cr = correos[1]?.cuerpo, codR = cr?.text.match(/FBE-[A-Z2-9]{5}-[A-Z2-9]{5}/)?.[0];
  check(r.estado === 200 && r.cuerpo.regalo === true && !JSON.stringify(r.cuerpo).includes('FBE-') && cr.to[0] === 'ana@correo.es' && /3 meses para Papá/.test(cr.text) && codR, 'y al repetirlo, el código y la tarjeta le llegan a quien lo compra (el código no va en la respuesta)');
  check((await mandar(reg)).cuerpo.correo === false && correos.length === 2, 'el mismo aviso otra vez: no sale otro correo');
  await b.auth.registrar('papa@correo.es', 'clave-papa', 'Paco');
  await api.canjearCodigo(codR);
  check((await ficha('papa@correo.es')).estado === 'activo', 'con el código, su padre entra con su propia cuenta');
  const dv = { id: 'evt_dev', livemode: true, type: 'charge.refunded', created: seg, data: { object: { object: 'charge', payment_intent: 'pi_Regalo12345678', refunded: true } } };
  check((await mandar(dv)).cuerpo.regalo_anulado === true && (await ficha('papa@correo.es')).estado === 'baja', 'si se devuelve el dinero, se cierra');
  check((await mandar({ ...dv, data: { object: { ...dv.data.object, payment_intent: 'pi_DeOtraCosa1234' } } })).cuerpo.regalo_anulado === false, 'la devolución de otra cosa no toca nada');
  // y una suscripción para dos
  await mandar({ ...pago, id: 'evt_dos', data: { object: { ...pago.data.object, subscription: 'sub_Dos1Pareja2026', customer_details: { email: 'dos@correo.es', name: 'Dos' }, metadata: { ...meta, plan: 'dos', pago: 'm' } } } });
  check((await su("select plan from stripe_suscripciones where id = 'sub_Dos1Pareja2026'"))[0].plan === 'dos' && correos.length === 3, 'una suscripción para dos queda apuntada como tal, y su código le llega como siempre');
}

console.log(`\n${ok} correctas, ${fallos} fallidas`);
if (fallos) process.exit(1);
