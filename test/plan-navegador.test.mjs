// (27/12/2026, las seis mejoras de FBE Esencial, 2) «Tu plan antes de reservar», en el navegador: cuándo sale, qué
// lunes dice y que nada de lo que contesta sale de ahí. Uso: node test/plan-navegador.test.mjs
import { readFileSync } from 'node:fs';
import { PLAN_EN_NAVEGADOR, URL_ESENCIAL, pidePlan, TANDAS_WEB, inicioEnWeb, TEXTO_GUARDADO } from '../web/src/logica/plan-navegador.js';
import { inicioDe } from '../supabase/functions/stripe-esencial/stripe.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
const leer = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');

check(PLAN_EN_NAVEGADOR === true && pidePlan('?miplan') && !pidePlan('') && !pidePlan('?activar=x') && pidePlan('?demo=esencial&miplan', { demo: true }), 'encendido (5a, 27/12/2026): solo con «?miplan» en la dirección');
check(!pidePlan('?demo=esencial', { demo: true }) && !pidePlan('?miplan', { demo: true, app: true }) && !pidePlan(undefined, { demo: true }), 'sin «miplan» no sale, y en las apps tampoco (el iPhone tiene la suya)');
check(inicioEnWeb('2026-12-27') === '2027-01-11' && inicioEnWeb('2027-01-10') === '2027-01-11', 'mientras se reserva la tanda de enero, su lunes es el 11');
check(inicioEnWeb('2027-01-11') === null && inicioEnWeb('2027-02-19') === null && inicioEnWeb('') === null, 'con las plazas cerradas no se dice ninguna fecha');
check(inicioEnWeb('2027-02-20') === '2027-03-01' && inicioEnWeb('2027-02-28') === '2027-03-01' && inicioEnWeb('2027-03-01') === null, 'y en la de marzo, el 1 de marzo');
check(TANDAS_WEB.every((t) => new Date(`${t.inicio}T12:00:00Z`).getUTCDay() === 1 && t.desde < t.hasta && t.hasta < t.inicio), 'cada tanda empieza en lunes y se cierra antes');
// La tanda de marzo en Stripe: el aviso del pago no trae fecha; sin «inicio» en sus datos, la base pondría el lunes siguiente
check(inicioDe({ programa: 'esencial', tanda: 'otra' }, null, '2027-02-20') === null && inicioDe({ programa: 'esencial', tanda: 'otra', inicio: '2027-03-01' }, null, '2027-02-20') === '2027-03-01',
  'para que quien reserve en febrero empiece el 1 de marzo, la web tiene que mandar metadata.inicio');
const lle = leer('web/src/ui/EsencialLlegada.jsx');
check(/reserva \? inicioEnWeb\(fechaMadrid\(\)\) : inicioPlan\(\)/.test(lle) && /href=\{reserva\}/.test(lle) && !/reserva\}\?|\$\{reserva\}/.test(lle), 'el botón lleva a la página de FBE Esencial, sin mandar ninguna respuesta en la dirección');
check(URL_ESENCIAL === 'https://fuerzabasadaenevidencia.com/esencial' && /en este navegador/.test(TEXTO_GUARDADO), 'y dice dónde se queda lo que ha contestado');

const { PRIVACIDAD } = await import('../web/src/legal.js');
const antes = PRIVACIDAD.find(([t]) => /^Antes de crear tu cuenta/.test(t))[1];
check(antes.startsWith('En la app de iPhone y en el navegador puedes contestar unas preguntas antes de crear tu cuenta (')
  && antes.includes('para ver tu plan. No incluyen nada de salud. Esas respuestas se quedan en tu iPhone o en tu navegador y no se mandan a ningún sitio: cuando creas tu cuenta y te suscribes, pasan a tu cuestionario. Si no te suscribes, se borran al borrar la app o los datos del navegador.'),
  'y la política lo dice, con la frase que aprobó Pelayo (6a)');

console.log(`\n${ok} bien, ${fallos} mal`);
process.exit(fallos ? 1 : 0);
