// (FBE Esencial en el App Store, 15/12/2026) La compra de Apple: la lógica común (logica/compras-apple.js), la función
// apple-compras (con Apple y Supabase de mentira) y la migración 133 en PGlite.
import { readFileSync } from 'node:fs';
import {
  PRODUCTOS_APPLE, IDS_APPLE, BUNDLE_APP, compraAbierta, lunesDeInicio, leerJws, estadoApple, conAcceso, suscripcionDe, firmaTienda, ABIERTA_DESDE,
} from '../web/src/logica/compras-apple.js';
import { atender } from '../supabase/functions/apple-compras/apple.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
const leer = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const b64u = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const jws = (o) => `${b64u({ alg: 'ES256' })}.${b64u(o)}.firma`;

console.log('La lógica común');
{
  check(IDS_APPLE.length === 4 && PRODUCTOS_APPLE['fbe.esencial.nutricion.anual'].nivel === 'nutricion' && PRODUCTOS_APPLE['fbe.esencial.entrenamiento.mensual'].meses === 1,
    'los cuatro productos: nivel y periodo');
  check(ABIERTA_DESDE === '2027-01-03' && !compraAbierta({ hoy: '2027-01-02', entorno: 'produccion' }) && compraAbierta({ hoy: '2027-01-03', entorno: 'produccion' })
    && compraAbierta({ hoy: '2026-12-15', entorno: 'sandbox' }) && !compraAbierta({}), 'abierta desde el 3/1; en pruebas (TestFlight, el revisor), siempre');
  check(lunesDeInicio('2027-01-03') === '2027-01-11' && lunesDeInicio('2026-12-15') === '2027-01-11' && lunesDeInicio('2027-01-11') === '2027-01-18'
    && lunesDeInicio('2027-01-17') === '2027-01-18' && lunesDeInicio('2027-02-03') === '2027-02-08' && lunesDeInicio('x') === null,
    'empieza el lunes siguiente a su compra (también si compra un lunes) y nunca antes del 11/1');
  const p = leerJws(jws({ originalTransactionId: '2000000123', productId: 'fbe.esencial.entrenamiento.mensual', nombre: 'Ñandú' }));
  check(p?.originalTransactionId === '2000000123' && p.nombre === 'Ñandú' && leerJws('a.b') === null && leerJws('x.!!!.y') === null, 'lee el cuerpo de un JWS (con tildes) y lo malo da null');
  check(estadoApple(1) === 'activa' && estadoApple(4) === 'en_gracia' && estadoApple(3) === 'reintentando' && estadoApple(5) === 'revocada' && estadoApple(9) === null
    && conAcceso('activa') && conAcceso('en_gracia') && !conAcceso('reintentando') && !conAcceso('caducada'), 'los estados de Apple y con cuáles se entra');
  const cuenta = '7d1f9a0e-1111-4c2b-9a3e-0123456789ab';
  const resp = (status, extra = {}) => ({ bundleId: BUNDLE_APP, environment: 'Sandbox', data: [{ subscriptionGroupIdentifier: '1', lastTransactions: [{
    originalTransactionId: '2000000123', status,
    signedTransactionInfo: jws({ bundleId: BUNDLE_APP, transactionId: '2000000999', originalTransactionId: '2000000123', productId: 'fbe.esencial.nutricion.anual', expiresDate: Date.UTC(2028, 0, 11), appAccountToken: cuenta.toUpperCase(), ...extra }),
    signedRenewalInfo: jws({ autoRenewStatus: 1 }) }] }] });
  const s = suscripcionDe(resp(1), '2000000123');
  check(s?.estado === 'activa' && s.producto === 'fbe.esencial.nutricion.anual' && s.caduca === '2028-01-11T00:00:00.000Z' && s.renueva && s.cuenta === cuenta && s.entorno === 'Sandbox' && s.transaccion === '2000000999',
    'de la respuesta de Apple: estado, producto, hasta cuándo, si renueva, para qué cuenta y en qué entorno');
  const gracia = resp(4); gracia.data[0].lastTransactions[0].signedRenewalInfo = jws({ autoRenewStatus: 1, gracePeriodExpiresDate: Date.UTC(2028, 0, 27) });
  check(suscripcionDe(gracia, '2000000123').caduca === '2028-01-27T00:00:00.000Z', 'en el periodo de gracia de facturación, vale hasta que acaba la gracia');
  check(suscripcionDe(resp(1, { revocationDate: 1 }), '2000000123').estado === 'revocada' && suscripcionDe(resp(1), '9') === null
    && suscripcionDe({ ...resp(1), bundleId: 'otra.app' }, '2000000123') === null, 'devuelta, revocada; otra compra u otra app, nada');
  // La firma para preguntar a Apple: ES256 con la clave de compras
  const par = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const pk = Buffer.from(await crypto.subtle.exportKey('pkcs8', par.privateKey)).toString('base64');
  const pem = `-----BEGIN PRIVATE KEY-----\n${pk.match(/.{1,64}/g).join('\n')}\n-----END PRIVATE KEY-----`;
  const t = await firmaTienda({ clave: pem, claveId: 'ABC123DEFG', emisor: 'emisor-uuid', ahora: Date.UTC(2026, 11, 15, 10) });
  const [h, c, f] = t.split('.');
  const cab = JSON.parse(Buffer.from(h, 'base64url')), cu = JSON.parse(Buffer.from(c, 'base64url'));
  const vale = await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, par.publicKey, Buffer.from(f, 'base64url'), new TextEncoder().encode(`${h}.${c}`));
  check(cab.alg === 'ES256' && cab.kid === 'ABC123DEFG' && cu.iss === 'emisor-uuid' && cu.aud === 'appstoreconnect-v1' && cu.bid === BUNDLE_APP && cu.exp - cu.iat === 1200 && vale,
    'la firma para la App Store Server API (ES256, 20 minutos) se comprueba con la clave pública');
  const t2 = await firmaTienda({ clave: pem.replace(/\n/g, '\\n'), claveId: 'K', emisor: 'E' });
  check(t2.split('.').length === 3, 'también con la clave pegada en una línea (\\n escritos)');
}

console.log('\nLa función apple-compras (Apple y Supabase de mentira)');
{
  const yo = '7d1f9a0e-1111-4c2b-9a3e-0123456789ab', otro = '00000000-2222-4c2b-9a3e-0123456789ab';
  const env = { SUPABASE_URL: 'https://base.test', SUPABASE_SERVICE_ROLE_KEY: 'h.e.y' };
  let estadoApp = 1, rpcs = [], pedidas = [], cuentaCompra = yo;
  const respApple = () => ({ bundleId: BUNDLE_APP, environment: 'Sandbox', data: [{ lastTransactions: [{ originalTransactionId: '2000000123', status: estadoApp,
    signedTransactionInfo: jws({ bundleId: BUNDLE_APP, transactionId: '2000000999', originalTransactionId: '2000000123', productId: 'fbe.esencial.entrenamiento.mensual', expiresDate: Date.now() + 864e5 * 30, appAccountToken: cuentaCompra }),
    signedRenewalInfo: jws({ autoRenewStatus: 1 }) }] }] });
  const f = async (url, o = {}) => {
    const u = String(url);
    if (u.startsWith('https://api.storekit.itunes.apple.com/')) { pedidas.push('prod'); return new Response('', { status: 404 }); }
    if (u.startsWith('https://api.storekit-sandbox.itunes.apple.com/inApps/v1/subscriptions/2000000123')) {
      pedidas.push(`sandbox:${o.headers?.Authorization}`); return new Response(JSON.stringify(respApple()), { status: 200 });
    }
    if (u === 'https://base.test/auth/v1/user') return o.headers?.Authorization === 'Bearer sesion-buena' ? new Response(JSON.stringify({ id: yo })) : new Response('{}', { status: 401 });
    const m = u.match(/^https:\/\/base\.test\/rest\/v1\/rpc\/(\w+)$/);
    if (m) {
      const args = JSON.parse(o.body); rpcs.push([m[1], args]);
      if (m[1] === 'apple_aplicar') return new Response(JSON.stringify({ ok: true, atleta: 'a1', nueva: true, nivel: 'entrenamiento' }));
      if (m[1] === 'apple_cuenta_de') return new Response(JSON.stringify(yo));
    }
    return new Response('?', { status: 500 });
  };
  const pedir = (cuerpo, cab = {}) => atender(new Request('https://base.test/functions/v1/apple-compras', { method: 'POST', headers: { 'content-type': 'application/json', ...cab }, body: JSON.stringify(cuerpo) }), { env, f, firma: 'firma-de-prueba' });
  const compra = jws({ originalTransactionId: '2000000123', transactionId: '2000000999' });

  let r = await pedir({ jws: [compra] }, { authorization: 'Bearer sesion-buena' });
  let d = await r.json();
  const ap = rpcs.find(([n]) => n === 'apple_aplicar')?.[1];
  check(r.status === 200 && d.ok && d.acceso && d.nivel === 'entrenamiento' && d.nueva, 'la app manda su compra: se pregunta a Apple y se da de alta');
  check(pedidas[0] === 'prod' && pedidas[1] === 'sandbox:Bearer firma-de-prueba', 'primero en producción y, si Apple no la conoce, en sandbox, con la firma');
  check(ap?.p_usuario === yo && ap.p_original === '2000000123' && ap.p_producto === 'fbe.esencial.entrenamiento.mensual' && ap.p_estado === 'activa' && ap.p_entorno === 'Sandbox'
    && /^\d{4}-\d{2}-\d{2}$/.test(ap.p_inicio) && ap.p_aviso === 'app', 'apple_aplicar con lo que dice Apple (no lo que manda el iPhone) y su lunes de inicio');

  rpcs = []; cuentaCompra = otro;
  d = await (await pedir({ jws: [compra] }, { authorization: 'Bearer sesion-buena' })).json();
  check(d.ok && !d.acceso && d.ajena && !rpcs.some(([n]) => n === 'apple_aplicar'), 'una compra hecha con otra cuenta no da de alta a esta');
  cuentaCompra = yo;

  r = await pedir({ jws: [compra] });
  check(r.status === 401 && (await r.json()).error === 'sesion', 'sin sesión, nada');
  r = await pedir({ jws: [compra] }, { authorization: 'Bearer sesion-mala' });
  check(r.status === 401, 'con una sesión que no vale, nada');
  check((await pedir({ jws: ['basura'] }, { authorization: 'Bearer sesion-buena' })).status === 200, 'algo que no es una compra se ignora');

  // Avisos de Apple
  rpcs = []; estadoApp = 2;
  const aviso = jws({ notificationType: 'EXPIRED', subtype: 'VOLUNTARY', data: { bundleId: BUNDLE_APP, signedTransactionInfo: compra } });
  d = await (await pedir({ signedPayload: aviso })).json();
  const ap2 = rpcs.find(([n]) => n === 'apple_aplicar')?.[1];
  check(d.ok && d.aplicado && ap2?.p_estado === 'caducada' && ap2.p_aviso === 'EXPIRED/VOLUNTARY' && ap2.p_usuario === yo, 'un aviso de Apple (caducada): se vuelve a preguntar y se aplica');
  check((await (await pedir({ signedPayload: jws({ notificationType: 'TEST' }) })).json()).prueba, 'el aviso de prueba de Apple, ok');
  check((await (await pedir({ signedPayload: jws({ notificationType: 'DID_RENEW', data: { bundleId: 'otra.app' } }) })).json()).otra_app, 'el de otra app, se ignora');
  check((await pedir({ signedPayload: 'no' })).status === 400, 'un aviso que no se lee, 400');
  check((await atender(new Request('https://x', { method: 'POST', body: '{}' }), { env: { SUPABASE_URL: 'x', SUPABASE_SERVICE_ROLE_KEY: 'k' }, f })).status === 500, 'sin la clave de compras, avisa de que falta la configuración');
  check((await atender(new Request('https://x', { method: 'OPTIONS' }), { env, f })).headers.get('access-control-allow-origin') === '*', 'la app la puede llamar (CORS)');

  // (134, 1.0.5 punto 14) Entrar con Apple: guardar su permiso y retirarlo al borrar la cuenta
  {
    const sub = '001234.abcd.1234';
    let tokens = [];
    const g = async (url, o = {}) => {
      const u = String(url);
      if (u === 'https://appleid.apple.com/auth/token') { tokens.push(['token', String(o.body)]); return new Response(JSON.stringify({ refresh_token: 'r.permiso.123', id_token: jws({ sub, aud: BUNDLE_APP }) })); }
      if (u === 'https://appleid.apple.com/auth/revoke') { tokens.push(['revoke', String(o.body)]); return new Response('', { status: 200 }); }
      if (u === 'https://base.test/auth/v1/user') return o.headers?.Authorization === 'Bearer sesion-buena' ? new Response(JSON.stringify({ id: yo, identities: [{ provider: 'apple', identity_data: { sub } }] })) : new Response('{}', { status: 401 });
      const m = u.match(/^https:\/\/base\.test\/rest\/v1\/rpc\/(\w+)$/);
      if (m) {
        const args = JSON.parse(o.body); rpcs.push([m[1], args]);
        if (m[1] === 'apple_guardar_token') return new Response('true');
        if (m[1] === 'apple_token_de_solicitud') return new Response(JSON.stringify(args.p_coach === yo ? { usuario: otro, token: 'r.permiso.123' } : null));
        if (m[1] === 'apple_quitar_token') return new Response('true');
      }
      return new Response('?', { status: 500 });
    };
    const pedirE = (cuerpo, opts = {}) => atender(new Request('https://base.test/functions/v1/apple-compras', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer sesion-buena' }, body: JSON.stringify(cuerpo) }),
      { env, f: g, firma: 'firma-de-prueba', firmaE: 'secreto-de-prueba', ...opts });
    rpcs = []; tokens = [];
    let e = await (await pedirE({ codigo: 'c0d1g0.de.un.solo.uso' })).json();
    const gu = rpcs.find(([n]) => n === 'apple_guardar_token')?.[1];
    check(e.ok && e.guardado && gu?.p_usuario === yo && gu.p_token === 'r.permiso.123' && /grant_type=authorization_code/.test(tokens[0]?.[1]) && /client_secret=secreto-de-prueba/.test(tokens[0]?.[1]) && /client_id=com\.fuerzabasadaenevidencia\.equipo/.test(tokens[0]?.[1]),
      'al entrar con Apple: se canjea el código en Apple y se guarda su permiso');
    rpcs = [];
    const ajeno = async (url, o) => (String(url) === 'https://base.test/auth/v1/user' ? new Response(JSON.stringify({ id: yo, identities: [{ provider: 'apple', identity_data: { sub: 'otro.sub' } }] })) : g(url, o));
    e = await pedirE({ codigo: 'c0d1g0.de.un.solo.uso' }, { f: ajeno });
    check(e.status === 403 && !rpcs.some(([n]) => n === 'apple_guardar_token'), 'si el código es de otra cuenta de Apple, no se guarda');
    rpcs = []; tokens = [];
    e = await (await pedirE({ revocar: '3c1f9a0e-1111-4c2b-9a3e-0123456789ab' })).json();
    check(e.ok && e.retirado && /token=r\.permiso\.123/.test(tokens[0]?.[1]) && /token_type_hint=refresh_token/.test(tokens[0]?.[1]) && rpcs.some(([n, a]) => n === 'apple_quitar_token' && a.p_usuario === otro),
      'el coach, antes de cerrar una solicitud de borrado: se retira el permiso en Apple y se borra');
    const sinConfig = await (await atender(new Request('https://base.test/functions/v1/apple-compras', { method: 'POST', headers: { authorization: 'Bearer sesion-buena' }, body: JSON.stringify({ codigo: 'c0d1g0.de.un.solo.uso' }) }), { env, f: g, firma: 'firma-de-prueba' })).json();
    check(sinConfig.ok && sinConfig.sin_config, 'sin la clave de Entrar con Apple, no hace nada y la app sigue');
    check((await pedirE({ revocar: 'no-es-un-id' })).status === 422 && (await pedirE({ codigo: '<x>' })).status === 422, 'lo que no es un código ni una solicitud, se rechaza');
    const ent = readFileSync(new URL('../web/src/ui/Entrada.jsx', import.meta.url), 'utf8');
    const cta = readFileSync(new URL('../web/src/ui/coach/Cuenta.jsx', import.meta.url), 'utf8');
    const sw = readFileSync(new URL('../nativa/ios/App/App/Compras.swift', import.meta.url), 'utf8');
    check(/if \(r\.codigo\) backend\.funcion\?\.\('apple-compras', \{ codigo: r\.codigo \}\)/.test(ent) && /await retirarApple\(backend, s\.id\);\s*\n\s*if \(s\.atleta_id\) await api\.borrarAtleta/.test(cta) && /cred\.authorizationCode/.test(sw),
      'el iPhone da el código, la app lo manda al entrar y el coach retira el permiso antes de borrar');
  }

  const panel = leer('supabase/apple-compras-panel.ts');
  const { generarFuncionPanel } = await import('../scripts/funcion-panel.mjs');
  check(panel === await generarFuncionPanel('apple-compras') && /desactiva «Verify JWT»/.test(panel) && /APPLE_COMPRAS_CLAVE/.test(panel), 'el archivo para pegar en Supabase está al día');
}

console.log('\nLa migración 133 (PGlite)');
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
  const falla = async (sql, p = []) => { try { await db.query(sql, p); return false; } catch { return true; } };
  await su();
  const nuevo = async (email, nombre) => {
    const id = (await q(`insert into auth.users (email) values ($1) returning id`, [email]))[0].id;
    await q(`insert into public.perfiles (id, nombre) values ($1, $2) on conflict (id) do update set nombre = excluded.nombre`, [id, nombre]);
    return id;
  };
  const ua = await nuevo('ana@x.test', 'Ana');
  const aplicar = async (u, original, producto, estado, caduca = '2030-01-01T00:00:00Z', inicio = '2027-01-11') => {
    await servicio();
    const r = (await q(`select public.apple_aplicar($1, $2, $3, $4, $5::timestamptz, true, 'Sandbox', '1', 'app', $6::date) as r`, [u, original, producto, estado, caduca, inicio]))[0].r;
    await su();
    return r;
  };
  let r = await aplicar(ua, '100', 'fbe.esencial.entrenamiento.mensual', 'activa');
  let a = (await q(`select * from public.atletas where perfil_id = $1`, [ua]))[0];
  check(r.ok && r.nueva && a?.modalidad === 'por_su_cuenta' && a.estado === 'activo' && a.nutricion === false && a.esencial_inicio?.toISOString?.().startsWith('2027-01-1')
    && a.esencial_apple === true && a.nombre === 'Ana' && a.email === 'ana@x.test' && a.objetivo === 'FBE Esencial · Entrenamiento', 'con la compra, su ficha de FBE Esencial, activa, con su nivel y su lunes');
  r = await aplicar(ua, '100', 'fbe.esencial.entrenamiento.mensual', 'activa');
  check(r.ok && !r.nueva && (await q(`select count(*)::int n from public.atletas where perfil_id = $1`, [ua]))[0].n === 1, 'repetirlo no crea otra');
  r = await aplicar(ua, '100', 'fbe.esencial.nutricion.anual', 'activa');
  check(r.nivel === 'nutricion' && (await q(`select nutricion from public.atletas where perfil_id = $1`, [ua]))[0].nutricion === true, 'sube de nivel (con nutrición)');
  r = await aplicar(ua, '100', 'fbe.esencial.nutricion.anual', 'caducada', '2026-01-01T00:00:00Z');
  check(r.baja && (await q(`select estado from public.atletas where perfil_id = $1`, [ua]))[0].estado === 'baja', 'caducada: su ficha pasa a baja');
  r = await aplicar(ua, '100', 'fbe.esencial.nutricion.anual', 'activa');
  a = (await q(`select estado, esencial_inicio from public.atletas where perfil_id = $1`, [ua]))[0];
  check(a.estado === 'activo' && a.esencial_inicio != null, 'si vuelve a pagar, vuelve a activa (con su lunes de siempre)');
  r = await aplicar(ua, '100', 'fbe.esencial.nutricion.anual', 'en_gracia', new Date(Date.now() - 3600e3).toISOString());
  check((await q(`select estado from public.atletas where perfil_id = $1`, [ua]))[0].estado === 'baja', 'una que ya pasó de su fecha no da acceso aunque Apple aún no lo diga');

  // Quien paga en la web (su ficha la hizo Pelayo): se activa con Apple, pero no se da de baja sola
  const uw = await nuevo('web@x.test', 'Web');
  await q(`insert into public.atletas (nombre, perfil_id, estado, modalidad, esencial_inicio) values ('Web', $1, 'activo', 'por_su_cuenta', '2027-01-11')`, [uw]);
  await aplicar(uw, '200', 'fbe.esencial.entrenamiento.anual', 'activa');
  await aplicar(uw, '200', 'fbe.esencial.entrenamiento.anual', 'caducada', '2026-01-01T00:00:00Z');
  check((await q(`select estado from public.atletas where perfil_id = $1`, [uw]))[0].estado === 'activo', 'la ficha de quien paga en la web no pasa a baja por Apple (la lleva Pelayo)');
  // Con seguimiento y el coach: nada
  const us = await nuevo('seg@x.test', 'Seg');
  await q(`insert into public.atletas (nombre, perfil_id, estado) values ('Seg', $1, 'activo')`, [us]);
  r = await aplicar(us, '300', 'fbe.esencial.entrenamiento.mensual', 'activa');
  check(r.seguimiento && (await q(`select modalidad from public.atletas where perfil_id = $1`, [us]))[0].modalidad === 'seguimiento', 'a quien lleva seguimiento no se le toca la ficha');
  const uc = await nuevo('coach@x.test', 'Coach');
  await q(`update public.perfiles set rol = 'coach' where id = $1`, [uc]);
  r = await aplicar(uc, '400', 'fbe.esencial.entrenamiento.mensual', 'activa');
  check(r.coach && !(await q(`select 1 from public.atletas where perfil_id = $1`, [uc])).length, 'la cuenta del coach (sus pruebas) no se vuelve atleta');
  r = await aplicar(uw, '100', 'fbe.esencial.entrenamiento.mensual', 'activa');
  check(r.ok === false && r.error === 'otra_cuenta', 'una compra es de la cuenta con la que se hizo');
  // Quién ve qué
  await como(ua);
  check((await q(`select original_id from public.apple_suscripciones`)).map((x) => x.original_id).join() === '100', 'cada uno ve solo las suyas');
  check(await falla(`insert into public.apple_suscripciones (original_id, usuario_id, producto, estado) values ('9', $1, 'fbe.esencial.nutricion.anual', 'activa')`, [ua])
    && await falla(`select public.apple_aplicar($1, '9', 'fbe.esencial.nutricion.anual', 'activa', null, true, 'Sandbox', null, null, null)`, [ua]), 'y no puede apuntarse una compra ni llamar a apple_aplicar');
  await como(uc);
  check((await q(`select count(*)::int n from public.apple_suscripciones`))[0].n === 4, 'el coach las ve todas');
  await su();
  check((await q(`select count(*)::int n from public.fbe_migraciones where numero = 133`))[0].n === 1, 'la 133 queda apuntada');
}

console.log('\nLo nativo');
{
  const c = leer('nativa/ios/App/App/Compras.swift'), p = leer('nativa/ios/App/App/FbeAppPlugin.swift');
  const metodos = ['comprasEntorno', 'comprasProductos', 'comprasComprar', 'comprasActivas', 'comprasRestaurar', 'comprasGestionar'];
  check(metodos.every((m) => p.includes(`CAPPluginMethod(name: "${m}"`) && c.includes(`@objc func ${m}(`)), 'los seis métodos, registrados y escritos');
  check(/\.appAccountToken\(cuenta\)/.test(c) && /Transaction\.updates/.test(c) && /Transaction\.currentEntitlements/.test(c) && /AppStore\.sync\(\)/.test(c) && /showManageSubscriptions/.test(c),
    'compra con el id de la cuenta, escucha renovaciones, lo activo, restaurar y gestionar');
  check(/escucharCompras\(\)\n\s+DispatchQueue\.main\.async/.test(p), 'escucha las renovaciones desde que se abre la app');
  check(/Compras\.swift in Sources/.test(leer('nativa/ios/App/App.xcodeproj/project.pbxproj')), 'Compras.swift va en la app');
}

console.log('\nLa web: el puente con el iPhone (esencial-compra.js, con un iPhone de mentira)');
{
  const esbuild = await import('esbuild');
  const { mkdtempSync } = await import('node:fs');
  const { join } = await import('node:path');
  const { tmpdir } = await import('node:os');
  const { pathToFileURL } = await import('node:url');
  const salida = join(mkdtempSync(join(tmpdir(), 'fbe-esc-')), 'c.mjs');
  await esbuild.build({ entryPoints: [new URL('../web/src/ui/esencial-compra.js', import.meta.url).pathname], bundle: true, platform: 'node', format: 'esm', outfile: salida, logLevel: 'error' });
  const llamadas = [];
  let respuestaCompra = { estado: 'hecha', jws: 'j1' };
  globalThis.Capacitor = { isNativePlatform: () => true, Plugins: { FbeApp: {
    comprasEntorno: async () => ({ entorno: 'sandbox' }),
    // (lo mismo que manda Compras.swift, con su «periodo» en palabras de Apple: 'mes' / 'año')
    comprasProductos: async ({ ids }) => ({ productos: ids.filter((i) => !i.includes('nutricion.anual')).map((id) => ({ id, nombre: 'Esencial', descripcion: 'x', precio: id.includes('anual') ? '199,99 €' : '19,99 €', importe: id.includes('anual') ? 199.99 : 19.99, moneda: 'EUR', periodo: id.includes('anual') ? 'año' : 'mes', meses: id.includes('anual') ? 12 : 1 })) }),
    comprasComprar: async (x) => { llamadas.push(['comprar', x]); return respuestaCompra; },
    comprasActivas: async () => ({ compras: [{ jws: 'activa1' }] }),
    comprasRestaurar: async () => { llamadas.push(['restaurar']); return { compras: [] }; },
  } } };
  const m = await import(pathToFileURL(salida).href);
  const backend = { funcion: async (n, c) => { llamadas.push([n, c]); return { ok: true, acceso: true, nueva: true }; } };
  check(m.conComprasApple() && await m.compraAbiertaAhora(), 'con la app que trae la compra y en sandbox (TestFlight, el revisor): abierta');
  const ps = await m.planes();
  check(ps.length === 3 && ps[0].id === 'fbe.esencial.nutricion.mensual' && ps[0].nivel === 'nutricion' && ps[0].precio === '19,99 €' && !ps.some((p) => p.id === 'fbe.esencial.nutricion.anual'),
    'los planes con el precio de Apple (los que Apple no da, fuera)');
  check(ps.every((p) => ['mensual', 'anual'].includes(p.periodo)) && ps.find((p) => p.id === 'fbe.esencial.entrenamiento.anual')?.periodo === 'anual' && ps.find((p) => p.id === 'fbe.esencial.entrenamiento.anual')?.meses === 12,
    'el periodo es el nuestro (mensual o anual), aunque el iPhone mande el suyo («mes», «año»): si no, ningún plan casa y no se puede comprar');
  let r = await m.comprar(backend, 'fbe.esencial.entrenamiento.mensual', 'cuenta-1');
  check(r.estado === 'hecha' && r.acceso && r.nueva && llamadas.some(([n, x]) => n === 'comprar' && x.cuenta === 'cuenta-1') && llamadas.some(([n, c]) => n === 'apple-compras' && c.jws[0] === 'j1'),
    'comprar: con el id de la cuenta, y la compra al servidor');
  respuestaCompra = { estado: 'pendiente' };
  r = await m.comprar(backend, 'fbe.esencial.entrenamiento.mensual', 'cuenta-1');
  check(r.estado === 'pendiente', 'pendiente de aprobación (En familia), se dice');
  llamadas.length = 0;
  r = await m.sincronizar(backend);
  check(r.acceso && llamadas[0][0] === 'apple-compras' && llamadas[0][1].jws[0] === 'activa1', 'al abrir: lo que el iPhone tiene pagado, al servidor');
  llamadas.length = 0;
  r = await m.sincronizar(backend, { restaurar: true });
  check(r.ninguna && llamadas.length === 1 && llamadas[0][0] === 'restaurar', '«Restaurar compras» sin nada que restaurar: lo dice, sin molestar al servidor');
  globalThis.Capacitor.isNativePlatform = () => false;
  check(!m.conComprasApple(), 'en el navegador no hay compra de Apple');
}

console.log('\nLa web: pantallas');
{
  const E = await import('../web/src/logica/esencial.js');
  check(E.soloEnLaWeb({ modalidad: 'por_su_cuenta' }, true, false) && !E.soloEnLaWeb({ modalidad: 'por_su_cuenta' }, true, true) && !E.soloEnLaWeb({ modalidad: 'por_su_cuenta' }, false, false),
    'en la app que trae la compra, FBE Esencial se usa entero (pague con Apple o en la web); en las de antes, el aviso de siempre');
  const ec = leer('web/src/ui/EsencialCompra.jsx');
  check(/elegido\.precio/.test(ec) && !/19,99|29,99|199 €|299 €/.test(ec), 'el precio sale de Apple (en la moneda de cada país), nunca escrito a mano');
  check(/se renueva sola cada/.test(ec) && /se cobra en tu cuenta de Apple al confirmar la compra/.test(ec) && /al menos 24 horas antes de que se renueve/.test(ec)
    && /stdeula/.test(ec) && /Política de privacidad/.test(ec) && /Restaurar compras/.test(ec), 'lo que pide Apple (3.1.2): renovación, cobro, cómo cancelar, condiciones, privacidad y restaurar');
  // (16/12/2026) con su fecha exacta (el lunes que le pondrá el servidor), en lugar de «el lunes siguiente a tu compra»
  check(/`Empiezas el \$\{fechaLarga\(inicio\)\}\. `/.test(ec) && /lunesDeInicio\(fechaMadrid\(\)\)/.test(ec) && /FBE Esencial se abre el 3 de enero/.test(ec), 'cuándo empieza (su fecha) y, antes del 3/1, que aún no se abre');
  check(/Plantilla según tu objetivo, tus días, tu material y tu nivel/.test(ec) && /Menú semanal con las recetas del recetario/.test(ec), 'los niveles, con las frases de su página de FBE Esencial');
  const en = leer('web/src/ui/Entrada.jsx');
  check(/Empezar con FBE Esencial/.test(en) && /function CrearCuentaEsencial/.test(en) && /useEsencialApple\(\(modo !== 'demo' \|\| probarLlegada\(\)\) && !enlace\)/.test(en),
    'en la puerta, «Empezar con FBE Esencial» (sin código) solo en la app que trae la compra, abierta, y nunca con una invitación');
  check(/<PlanesEsencial cuentaId=\{backend\.auth\.sesion\(\)\?\.user\?\.id\}/.test(en) && /Tengo un código|alCodigo=\{\(\) => setConCodigo\(true\)\}/.test(en),
    'con la sesión y sin ficha: los planes, con «Tengo un código de invitación»');
  check(/import\('\.\/EsencialCompra\.jsx'\)/.test(en) && !/from '\.\/EsencialCompra\.jsx'/.test(en), 'los planes van en su trozo');
  const app = leer('web/src/ui/App.jsx');
  check(/soloEnLaWeb\(estado\.atleta, esApp\(\), conCompras, esAppAndroid\(\)\)/.test(app) && /m\.sincronizar\(backend\)/.test(app) && /m\.escucharCompras\(backend, releer\)/.test(app),
    'al entrar, lo pagado al servidor y las renovaciones con la app abierta');
  check(/atleta\.esencial_apple && pluginNativo\('FbeApp'\)\?\.comprasProductos \? <VolverEsencial \/>/.test(leer('web/src/ui/atleta/Hoy.jsx')), 'su suscripción terminó: «Volver a FBE Esencial» en Hoy');
  // (16/12/2026) en su trozo, con su estado y sus ofertas (test/esencial-suscripcion.test.mjs)
  const sus = leer('web/src/ui/EsencialSuscripcion.jsx');
  check(/<GrupoSuscripcionApple \/>/.test(leer('web/src/ui/Ajustes.jsx')) && /titulo="Tu suscripción"/.test(sus) && /gestionar\(\)/.test(sus) && /sincronizar\(backend, \{ restaurar: true \}\)/.test(sus), 'en Ajustes, «Tu suscripción»: gestionarla en Apple y restaurar');
}

console.log('\nLa política 2026-12.62');
{
  const legal = await import('../web/src/legal.js');
  const PN = await import('../web/src/logica/privacidad-novedades.js');
  const sec = legal.PRIVACIDAD.find(([t]) => t === 'FBE Esencial en la app de iPhone')?.[1] || '';
  check(legal.VERSION_LEGAL === '2026-12.88' && PN.NOVEDADES_PRIVACIDAD[25][3] === '2026-12.62' && PN.NOVEDADES_PRIVACIDAD[25][2].length <= 260 && PN.novedadesDesde('2026-12.61', '2026-12.62').length === 1
    && new Set(PN.NOVEDADES_PRIVACIDAD.map((x) => x[1])).size === PN.NOVEDADES_PRIVACIDAD.length, 'la política nueva, con su novedad corta en el aviso');
  check(/el pago lo hace Apple/.test(sec) && /no vemos tu tarjeta/.test(sec) && /pasa a baja/.test(sec) && /en tu cuenta de Apple/.test(sec) && /se borra con tu cuenta/.test(sec),
    '«FBE Esencial en la app de iPhone»: quién cobra, qué se guarda, la baja y dónde se cambia');
}

console.log(`\n${ok} correctas, ${fallos} fallidas`);
process.exit(fallos ? 1 : 0);
