// (FBE Esencial en el App Store, tanda de la noche del 15 al 16/12/2026) La suscripción de Apple dentro de la app: qué plan
// tiene y hasta cuándo, los avisos de Hoy (el cobro que falla, la renovación quitada), las dos ofertas (añadir la nutrición,
// pasarse al anual), la pantalla de los planes (las capturas, la fecha exacta y «Qué pasa al suscribirte»; el cambio de plan)
// y lo que se lee de la base. Uso: node test/esencial-suscripcion.test.mjs
import { readFileSync } from 'node:fs';
import {
  suscripcionVigente, resumenSuscripcion, ofertasSuscripcion, tarjetaSuscripcion, ahorroAnual, nombrePlan, diaMes, cambioInmediato,
  DIAS_AVISO_FIN, DIAS_OFERTA_NUTRICION, DIAS_OFERTA_ANUAL, URL_PAGO_APPLE,
} from '../web/src/logica/suscripcion-apple.js';
import { lunesDeInicio } from '../web/src/logica/compras-apple.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
const leer = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const fila = (o = {}) => ({ producto: 'fbe.esencial.entrenamiento.mensual', estado: 'activa', caduca_en: '2027-02-15T10:00:00Z', renueva: true, creada_en: '2027-01-04T18:00:00Z', actualizada_en: '2027-01-15T10:00:00Z', ...o });

console.log('La que cuenta y su resumen');
{
  const vieja = fila({ producto: 'fbe.esencial.nutricion.anual', estado: 'caducada', caduca_en: '2026-12-01T00:00:00Z', actualizada_en: '2026-12-01T00:00:00Z' });
  const viva = fila();
  check(suscripcionVigente([vieja, viva]) === viva && suscripcionVigente([vieja]) === vieja && suscripcionVigente([]) === null && suscripcionVigente([{ producto: 'otra' }]) === null,
    'de varias, la que da acceso; si ninguna, la última; lo que no es de FBE Esencial no cuenta');
  const r = resumenSuscripcion(viva, '2027-01-20');
  check(r.nivel === 'entrenamiento' && r.periodo === 'mensual' && r.hasta === '2027-02-15' && r.quedan === 26 && r.renueva && r.acceso && r.desde === '2027-01-04' && r.aviso === null,
    'su plan, hasta cuándo (el día en Madrid), cuántos días quedan, si se renueva y desde cuándo');
  check(resumenSuscripcion(fila({ caduca_en: '2027-01-31T23:30:00Z' }), '2027-01-20').hasta === '2027-02-01', 'el día, en hora de Madrid (las 23:30 UTC de un 31 ya son día 1)');
  check(resumenSuscripcion(fila({ estado: 'en_gracia' }), '2027-01-20').aviso === 'cobro' && resumenSuscripcion(fila({ estado: 'reintentando' }), '2027-01-20').aviso === 'reintento'
    && !resumenSuscripcion(fila({ estado: 'reintentando' }), '2027-01-20').acceso, 'el cobro que falla: en la gracia (con acceso) y después (sin acceso)');
  const fin = (d) => resumenSuscripcion(fila({ renueva: false, caduca_en: `${d}T10:00:00Z` }), '2027-02-08').aviso;
  check(fin('2027-02-15') === 'fin' && fin('2027-02-08') === 'fin' && fin('2027-02-16') === null && DIAS_AVISO_FIN === 7 && resumenSuscripcion(fila(), '2027-02-10').aviso === null,
    `la renovación quitada: «Tu plan acaba» solo los últimos ${DIAS_AVISO_FIN} días`);
  check(resumenSuscripcion(null, '2027-01-20') === null && resumenSuscripcion(fila(), 'x') === null, 'sin suscripción o sin fecha, nada');
}

console.log('Las ofertas y la tarjeta de Hoy');
{
  const ent = resumenSuscripcion(fila(), '2027-03-10');
  const nutAnual = resumenSuscripcion(fila({ producto: 'fbe.esencial.nutricion.anual' }), '2027-03-10');
  check(JSON.stringify(ofertasSuscripcion(ent)) === '{"nutricion":true,"anual":true}' && JSON.stringify(ofertasSuscripcion(nutAnual)) === '{"nutricion":false,"anual":false}',
    'en Ajustes: la nutrición a quien tiene Entrenamiento; el anual a quien paga al mes');
  check(!ofertasSuscripcion(resumenSuscripcion(fila({ renueva: false }), '2027-02-01')).nutricion && !ofertasSuscripcion(resumenSuscripcion(fila({ estado: 'en_gracia' }), '2027-01-20')).anual
    && !ofertasSuscripcion(null).nutricion, 'sin ofertas si se va, si falla el cobro o sin suscripción');
  const hoyR = (hoy, o = {}) => resumenSuscripcion(fila(o), hoy);
  check(!ofertasSuscripcion(hoyR('2027-01-20'), { hoy: '2027-01-20', inicio: '2027-01-11', enHoy: true }).nutricion
    && ofertasSuscripcion(hoyR('2027-01-25'), { hoy: '2027-01-25', inicio: '2027-01-11', enHoy: true }).nutricion && DIAS_OFERTA_NUTRICION === 14,
    'en Hoy, la nutrición desde su tercera semana (14 días desde su lunes)');
  check(!ofertasSuscripcion(hoyR('2027-02-20'), { hoy: '2027-02-20', inicio: '2027-01-11', enHoy: true }).anual
    && ofertasSuscripcion(hoyR('2027-03-01'), { hoy: '2027-03-01', inicio: '2027-01-11', enHoy: true }).anual && DIAS_OFERTA_ANUAL === 56,
    'en Hoy, el anual tras dos cobros (56 días desde la compra)');
  const t = (r, o) => tarjetaSuscripcion(r, { hoy: '2027-03-10', inicio: '2027-01-11', ...o });
  check(t(resumenSuscripcion(fila({ estado: 'en_gracia' }), '2027-03-10')) === 'cobro' && t(ent) === 'nutricion' && t(ent, { vistas: { nutricion: true } }) === 'anual'
    && t(ent, { vistas: { nutricion: true, anual: true } }) === null && t(nutAnual) === null && t(null) === null,
    'como mucho una: el cobro, después la nutrición y después el anual; «Ahora no» las quita');
  const finR = resumenSuscripcion(fila({ renueva: false, caduca_en: '2027-03-14T10:00:00Z' }), '2027-03-10');
  check(t(finR) === 'fin' && t(finR, { vistas: { fin: '2027-03-14' } }) === null && t(finR, { vistas: { fin: '2027-02-14' } }) === 'fin',
    '«Tu plan acaba», una vez por cada final');
  check(t(resumenSuscripcion(fila({ estado: 'reintentando' }), '2027-03-10')) === null, 'después de la gracia (sin acceso) no hay tarjeta: lo dice «Volver a FBE Esencial»');
}

console.log('Lo que se ahorra, los nombres y las fechas');
{
  const planes = [{ nivel: 'entrenamiento', periodo: 'mensual', importe: 19.99, moneda: 'EUR' }, { nivel: 'entrenamiento', periodo: 'anual', importe: 199.99, moneda: 'EUR' },
    { nivel: 'nutricion', periodo: 'mensual', importe: 29.99, moneda: 'EUR' }, { nivel: 'nutricion', periodo: 'anual', importe: 299.99, moneda: 'EUR' }];
  check(ahorroAnual(planes, 'entrenamiento').importe === 39.89 && ahorroAnual(planes, 'nutricion').importe === 59.89 && ahorroAnual(planes, 'nutricion').moneda === 'EUR'
    && ahorroAnual([], 'nutricion') === null && ahorroAnual(null, 'x') === null, 'lo que ahorra con el anual, con los precios de Apple (los de la pantalla de planes)');
  check(nombrePlan(resumenSuscripcion(fila({ producto: 'fbe.esencial.nutricion.anual' }), '2027-01-20')) === 'Entrenamiento y nutrición · Anual' && nombrePlan(null) === '',
    'el nombre del plan');
  check(diaMes('2027-01-15', '2027-01-03') === '15 de enero' && diaMes('2028-01-15', '2027-01-20') === '15 de enero de 2028' && diaMes('x') === '', '«15 de enero» (con el año si no es este)');
  check(cambioInmediato({ nivel: 'entrenamiento' }, 'nutricion') && !cambioInmediato({ nivel: 'nutricion' }, 'entrenamiento') && !cambioInmediato({ nivel: 'entrenamiento' }, 'entrenamiento') && !cambioInmediato(null, 'nutricion'),
    'añadir la nutrición es al momento; pasarse al anual o bajar, en la siguiente renovación (como lo hace Apple)');
  check(URL_PAGO_APPLE === 'https://apps.apple.com/account/billing', 'el pago, en la cuenta de Apple');
}

console.log('La pantalla de los planes');
{
  const c = leer('web/src/ui/EsencialCompra.jsx');
  check(/const CAPTURAS = \[\['esencial-hoy\.webp', 'Hoy'\], \['esencial-sesion\.webp', 'La sesión'\], \['esencial-progreso\.webp', 'Tu progreso'\]\]/.test(c) && /src=\{`instalar\/\$\{f\}`\}/.test(c)
    && /aria-label="La app por dentro"/.test(c), 'la app por dentro: tres capturas de la demo (las de la ficha de instalar)');
  check(/const inicio = cambio \? null : lunesDeInicio\(fechaMadrid\(\)\)/.test(c) && /\{inicio \? `Empiezas el \$\{fechaLarga\(inicio\)\}\. ` : ''\}La suscripción se renueva sola/.test(c) && !/Empiezas el lunes siguiente a tu compra/.test(c),
    'la fecha exacta en la letra pequeña (el mismo lunes que pone el servidor), sin «el lunes siguiente a tu compra»');
  check(lunesDeInicio('2026-12-15') === '2027-01-11' && lunesDeInicio('2027-01-12') === '2027-01-18', 'antes del 11/1, el 11/1; después, el lunes siguiente');
  check(/Qué pasa al suscribirte/.test(c) && /<strong>Tu cuestionario\.<\/strong> Unos minutos: tu experiencia, tus días, dónde entrenas y unas preguntas de salud\./.test(c)
    && /<strong>Empiezas el \{fechaLarga\(inicio\)\}\.<\/strong> Cada semana, la app te prepara la siguiente con lo que apuntas\./.test(c),
    '«Qué pasa al suscribirte», con las frases de la bienvenida (las mismas que ya ve al entrar)');
  check(/cambio \? 'Cambiar a este plan' : 'Suscribirme'/.test(c) && /Es el plan que ya tienes\./.test(c) && /El cambio es inmediato y Apple te devuelve la parte que no has usado del plan de ahora\./.test(c)
    && /\{!cambio && <span class="fila-envolver esc-mas">/.test(c), 'al cambiar de plan: el elegido ya marcado, el botón, lo que hace Apple y sin «Restaurar compras» ni «Cerrar sesión»');
  check(/suscripcionVigente\(f \|\| \[\]\)\?\.estado === 'reintentando'/.test(c) && /data-suscripcion="reintento"/.test(c) && /href=\{URL_PAGO_APPLE\}/.test(c),
    'si terminó porque Apple no cobra: revisar el pago (no volver a comprar: seguiría suscrito)');
}

console.log('Ajustes, Hoy y la base');
{
  const a = leer('web/src/ui/Ajustes.jsx'), h = leer('web/src/ui/atleta/Hoy.jsx'), s = leer('web/src/ui/EsencialSuscripcion.jsx');
  check(/\{conApple && <GrupoSuscripcionApple \/>\}/.test(a) && /perezoso\(\(\) => import\('\.\/EsencialSuscripcion\.jsx'\), 'GrupoSuscripcionApple'/.test(a), '«Tu suscripción», en su trozo');
  check(/titulo="Gestionar la suscripción"/.test(s) && /titulo="Restaurar compras"/.test(s) && /titulo="Añade la nutrición"/.test(s) && /titulo="Pásate al anual"/.test(s) && /textoEstado\(r\)/.test(s),
    'en «Tu suscripción»: su plan y su estado, las ofertas, gestionar y restaurar');
  check(/atleta\.estado !== 'baja' && porSuCuenta && !propio && !verBienvenida && atleta\.esencial_apple && pluginNativo\('FbeApp'\)\?\.comprasProductos && <TarjetaSuscripcionApple \/>/.test(h),
    'la tarjeta de Hoy, solo para quien compró con Apple, en la app de iPhone');
  const api = leer('web/src/datos/api.js'), mem = leer('web/src/datos/backend-memoria.js');
  check(/async misSuscripcionesApple\(\)/.test(api) && /b\.select\('apple_suscripciones', \{ eq: \{ usuario_id: yo \}, cols: 'producto,estado,caduca_en,renueva,creada_en,actualizada_en' \}\)/.test(api)
    && /t === 'apple_suscripciones' && !esCoach\(\)/.test(mem), 'se leen las suyas (la base y la demo, solo las suyas)');
  const r = leer('web/src/ui/atleta/EsencialRutinas.jsx');
  check(/function prepararImagenes\(ids\)/.test(r) && /paso === 'gustos' \? \['rutinas-recomendadas', \.\.\.recomendadas\.slice\(0, 4\)/.test(r) && /im\.decode\?\.\(\)/.test(r),
    'las ilustraciones de las rutinas, preparadas mientras contesta sus gustos');
  const css = leer('web/src/alta.css');
  // (hasta los de la llegada a FBE Esencial, 16/12/2026, que van detrás con su prueba)
  const nuevo = css.slice(css.indexOf('.esc-capturas:not(#n)'), css.indexOf('/* (La llegada a FBE Esencial') > 0 ? css.indexOf('/* (La llegada a FBE Esencial') : undefined);
  check(/^[\x00-\x7F]*$/.test(nuevo) && !/@keyframes|animation:/.test(nuevo) && /\.esc-capturas:not\(#n\) \{[^}]*scroll-snap-type: x mandatory/.test(nuevo), 'sus estilos: ASCII, sin animaciones y con el dedo');
}

// (25/12/2026) En la ficha que ve el coach: «Se da de baja el 11 de enero», de quien ya se ha dado de baja y sigue hasta el
// final de lo pagado (en la web, con Stripe, o con Apple)
console.log('La baja que ya está puesta, en su ficha');
{
  const { bajaPrevista, leerBaja, textoBaja } = await import('../web/src/datos/baja-esencial.js');
  const hoy = '2026-12-25', web = (x = {}) => ({ estado: 'activa', baja_al_final: true, fin_periodo: '2027-01-11T08:00:00+00:00', ...x });
  const apple = (x = {}) => ({ producto: 'fbe.esencial.nutricion.mensual', estado: 'activa', caduca_en: '2027-01-20T10:00:00+00:00', renueva: false, creada_en: '2026-12-20T10:00:00+00:00', ...x });
  check(bajaPrevista([web()], [], hoy) === '2027-01-11' && bajaPrevista([web({ estado: 'impago' })], [], hoy) === '2027-01-11', 'de la web: el día en que acaba');
  check(bajaPrevista([web({ fin_periodo: '2027-01-10T23:30:00+00:00' })], [], hoy) === '2027-01-11', 'el día, en Madrid');
  check(bajaPrevista([], [apple()], hoy) === '2027-01-20', 'de Apple: el día en que acaba');
  check([[[web({ baja_al_final: false })], []], [[], [apple({ renueva: true })]], [[web({ estado: 'baja' })], []], [[web({ estado: 'pendiente' })], []], [[web({ fin_periodo: null })], []], [[], []], [null, null]]
    .every(([s, a]) => bajaPrevista(s, a, hoy) === null), 'sin baja puesta, ya dada de baja o sin fecha: nada');
  check(bajaPrevista([web({ fin_periodo: '2026-12-24T08:00:00+00:00' })], [], hoy) === null && bajaPrevista([web({ fin_periodo: '2026-12-25T08:00:00+00:00' })], [], hoy) === '2026-12-25', 'pasada su fecha, nada; el mismo día, sí');
  check(bajaPrevista([web(), web({ baja_al_final: false })], [], hoy) === null && bajaPrevista([web()], [apple({ renueva: true })], hoy) === null, 'si tiene otra que sigue, no se va');
  check(bajaPrevista([web()], [apple()], hoy) === '2027-01-20', 'con dos que acaban, la última');
  const pedido = [], b = { select: async (t, f) => { pedido.push([t, f]); return t === 'stripe_suscripciones' ? [web()] : []; } };
  check(await leerBaja(b, { id: 'a1', perfil_id: 'p1', modalidad: 'por_su_cuenta' }, hoy) === '2027-01-11' && pedido.length === 2
    && pedido[0][1].eq.atleta_id === 'a1' && pedido[1][1].eq.usuario_id === 'p1' && !/email|cliente|nombre/.test(pedido.map((x) => x[1].cols).join()), 'se lee lo suyo y solo lo que hace falta');
  pedido.length = 0;
  check(await leerBaja(b, { id: 'a1', perfil_id: null, modalidad: 'por_su_cuenta' }, hoy) === '2027-01-11' && pedido.length === 1, 'sin activar su cuenta: solo lo de la web');
  pedido.length = 0;
  check(await leerBaja(b, { id: 'a1', perfil_id: 'p1', modalidad: 'seguimiento' }, hoy) === null && !pedido.length, 'de quien no es de FBE Esencial no se pide nada');
  check(await leerBaja({ select: async () => { throw Object.assign(new Error("Could not find the table 'public.stripe_suscripciones' in the schema cache"), { code: 'PGRST205' }); } }, { id: 'a1', perfil_id: 'p1', modalidad: 'por_su_cuenta' }, hoy) === null, 'sin esas tablas, nada');
  const fallo = await leerBaja({ select: async () => { throw new Error('Failed to fetch'); } }, { id: 'a1', perfil_id: 'p1', modalidad: 'por_su_cuenta' }, hoy).then(() => false, () => true);
  check(fallo, 'si falla la conexión, no se da por leído');
  const f = leer('web/src/ui/coach/Ficha.jsx'), mem = leer('web/src/datos/backend-memoria.js');
  check(textoBaja('2027-01-11', hoy) === 'Se da de baja el 11 de enero' && textoBaja('2027-12-20', hoy) === 'Se da de baja el 20 de diciembre de 2027', 'la frase, con el año solo si queda lejos');
  check(/\{textoBaja\(dia\)\}/.test(f) && /<ChipBaja atleta=\{atleta\} \/>/.test(f), 'el aviso, en la cabecera de su ficha');
  check(/t === 'stripe_suscripciones' && !esCoach\(\)/.test(mem), 'en la demo, como en la base: cada uno ve solo la suya');
}

console.log(`\n${ok} correctas, ${fallos} fallidas`);
if (fallos) process.exit(1);
