// FBE Esencial en Android, 16/12/2026 (Pelayo: «me parece perfecto tu idea»): la app de Google Play es «solo para usar»
// (la norma de pagos de Google lo permite a cualquier app): no vende nada, quien compró en la web la usa entera y a quien
// no tiene cuenta se le dice dónde hacerse, como texto. Y «Tu suscripción»: el portal de Stripe, solo en la web.
//   node test/esencial-android.test.mjs
import { readFileSync } from 'node:fs';
import { soloEnLaWeb, SIN_CUENTA_ANDROID, CORREO_CONTACTO } from '../web/src/logica/esencial.js';
import { comoGestionar, TEXTOS_SUSCRIPCION } from '../web/src/logica/esencial-alta.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
const leer = (r) => readFileSync(new URL(`../${r}`, import.meta.url), 'utf8');

const esencial = { modalidad: 'por_su_cuenta' };
const equipo = { modalidad: 'seguimiento' };

console.log('\n1 · Quién usa FBE Esencial en cada app');
{
  check(soloEnLaWeb(esencial, true, false) === true, 'en una app de iPhone sin la compra (hasta la 1.0.4), FBE Esencial sigue con el aviso de la web');
  check(soloEnLaWeb(esencial, true, true) === false, 'en la app de iPhone que trae la compra, la usa entera');
  check(soloEnLaWeb(esencial, true, false, true) === false, 'en la app de Android, la usa entera (sin compra dentro)');
  check(soloEnLaWeb(esencial, false, false, false) === false, 'en la web, como siempre');
  check(soloEnLaWeb(equipo, true, false, false) === false && soloEnLaWeb(equipo, true, false, true) === false, 'a los de la asesoría no les cambia nada');
}

console.log('\n2 · Las plataformas, en nativo.js');
{
  const prueba = async (plataforma) => {
    globalThis.Capacitor = plataforma ? { isNativePlatform: () => true, getPlatform: () => plataforma, Plugins: { FbeApp: { comprasProductos: () => ({}) } } } : undefined;
    const m = await import(`../web/src/ui/nativo.js?${plataforma}`);
    return { android: m.esAppAndroid(), app: m.esApp(), fbeApp: !!m.pluginNativo('FbeApp')?.comprasProductos };
  };
  const a = await prueba('android'), i = await prueba('ios'), w = await prueba(null);
  check(a.android && a.app && !a.fbeApp, 'en Android: es la app, es Android y no hay compras de Apple (FbeApp no está)');
  check(!i.android && i.app && i.fbeApp, 'en el iPhone: no es Android y las compras siguen');
  check(!w.android && !w.app, 'en la web: ni app ni Android');
}

console.log('\n3 · «Tu suscripción»: dónde se gestiona');
{
  check(comoGestionar({ apple: false, enLaApp: false }) === 'stripe', 'pagó en la web y está en la web: el botón del portal de Stripe');
  check(comoGestionar({ apple: false, enLaApp: true, conCompras: true }) === 'web', 'pagó en la web y está en la app de iPhone: sin enlace a Stripe');
  check(comoGestionar({ apple: false, enLaApp: true, conCompras: false }) === 'web', 'pagó en la web y está en Android: sin enlace a Stripe');
  check(comoGestionar({ apple: true, enLaApp: true, conCompras: true }) === 'apple', 'pagó con Apple y está en el iPhone: la hoja de Apple');
  check(comoGestionar({ apple: true, enLaApp: false }) === 'apple-fuera' && comoGestionar({ apple: true, enLaApp: true, conCompras: false }) === 'apple-fuera', 'pagó con Apple y está en la web o en Android: se le dice dónde, sin Stripe');
  const s = leer('web/src/ui/EsencialSuscripcion.jsx');
  check(s.includes(`pie="${TEXTOS_SUSCRIPCION.apple}"`) && s.includes(`titulo="${TEXTOS_SUSCRIPCION.appleBoton}"`), 'las frases de Apple son las ya aprobadas de Ajustes (mismo texto, mismo botón)');
  check(!/https?:|www\./.test(TEXTOS_SUSCRIPCION.webAntes + TEXTOS_SUSCRIPCION.webDespues + TEXTOS_SUSCRIPCION.appleFuera), 'sin enlaces escritos en los textos de las apps');
  check(/^[^@\s]+@[^@\s]+$/.test(CORREO_CONTACTO), 'el correo de contacto (enlace de ayuda, que las dos tiendas permiten)');
  const ay = leer('web/src/ui/atleta/EsencialAyuda.jsx');
  const portal = ay.split('\n').filter((l) => l.includes('PORTAL_ESENCIAL') && !l.startsWith('import'));
  check(portal.length === 1 && portal[0].includes("gestion === 'stripe' &&"), 'el único botón al portal de Stripe sale solo con «stripe» (la web)');
  check(ay.includes("conCompras: !!pluginNativo('FbeApp')?.comprasProductos") && ay.includes("enLaApp: esApp()") && ay.includes('apple: !!atleta?.esencial_apple'), 'la hoja mira si pagó con Apple, si está en una app y si esa app trae la compra');
}

console.log('\n4 · La entrada en Android, sin cuenta');
{
  check(SIN_CUENTA_ANDROID.titulo === '¿Aún no tienes cuenta?' && SIN_CUENTA_ANDROID.texto === 'Hazte de FBE Esencial en fuerzabasadaenevidencia.com.', 'el texto aprobado');
  const e = leer('web/src/ui/Entrada.jsx');
  const i = e.indexOf('esAppAndroid() && !deVuelta');
  const bloque = i < 0 ? '' : e.slice(i, e.indexOf('</section>', i));
  check(!!bloque && bloque.includes('SIN_CUENTA_ANDROID.texto'), 'sale en la entrada de la app de Android, a quien no vuelve a entrar');
  check(!!bloque && !/<a\b|<button|href=|onClick/.test(bloque), 'solo texto: ni botón ni enlace');
}

console.log(`\n${ok} correctas, ${fallos} fallidas`);
process.exit(fallos ? 1 : 0);
