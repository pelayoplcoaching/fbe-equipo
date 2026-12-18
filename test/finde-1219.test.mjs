// (18-20/12/2026) La tanda del fin de semana (doc del proyecto «claude/tanda-finde-1219-estado.md»; visto bueno de Pelayo a
// las diez propuestas, 18/12 a las 14:09). Aquí, lo que se prueba sin navegador:
//   5 · Hoy más corto: como mucho tres avisos a la vez (logica/pila-avisos.js, queEsperan; ui/atleta/pila-avisos.jsx).
//   6 · Los copos de la temporada, quietos durante la sesión (data-en-sesion).
//   4 · Revisar más rápido: «Revisado» primero, «Comentar» al lado y el resto en «Más».
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { queEsperan, rotuloMas, MAX_A_LA_VEZ, debajoDe } from '../web/src/logica/pila-avisos.js';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const leer = (r) => readFileSync(join(raiz, r), 'utf8');
let ok = 0, mal = 0;
const check = (c, m) => { if (c) { ok++; console.log(`  ✓ ${m}`); } else { mal++; console.log(`  ✗ ${m}`); } };
const conj = (s) => [...s].sort((a, b) => a - b).join(',');

console.log('\n5 · Hoy más corto: como mucho tres avisos a la vez');
{
  check(MAX_A_LA_VEZ === 3, 'tres a la vez');
  const cinco = [{ prio: '60' }, { prio: '10' }, { prio: '40' }, { prio: '20' }, { prio: '70' }];
  check(conj(queEsperan(cinco, 0)) === '0,4', 'sin avisos que solo cuentan algo: se quedan los tres de más prioridad (10, 20 y 40), en su sitio');
  check(conj(queEsperan(cinco, 1)) === '0,2,4', 'con la pila (un hueco), dos de los que piden: los de 10 y 20');
  check(queEsperan(cinco, 2).size === 4 && !queEsperan(cinco, 2).has(1), 'con dos avisos sueltos, uno: el más importante');
  check(queEsperan(cinco, 5).size === 4, 'siempre se ve al menos uno de los que piden');
  check(queEsperan([{ prio: 10 }, { prio: 20 }], 1).size === 0 && queEsperan([], 0).size === 0, 'si caben, no espera ninguno');
  check(conj(queEsperan([{ prio: 50 }, {}, { prio: 50 }, { prio: 50 }], 0)) === '3', 'a igual prioridad (o sin ella), manda el orden de la pantalla');
  check(rotuloMas(2, false) === 'Ver 2 avisos más' && rotuloMas(1, false) === 'Ver 1 aviso más' && rotuloMas(2, true) === 'Recoger los avisos', 'el botón: «Ver 2 avisos más» y, abierto, «Recoger los avisos»');
  check(debajoDe(['Un mes ya. ¿Cómo vamos?', 'Tus días de entreno', 'Un paso más'], -1) === 'Un mes ya. ¿Cómo vamos? · Tus días de entreno · y 1 más', 'debajo, sus nombres (dos y «y N más»)');
  const pila = leer('web/src/ui/atleta/pila-avisos.jsx');
  check(pila.includes("raiz.querySelectorAll('[data-aviso=\"pide\"]')") && pila.includes('queEsperan(ps.map((el) => ({ prio: el.dataset.avisoPrio })), huecosInfo)') && pila.includes('const esperan = apila ?'), 'Hoy los cuenta por su marca y, con «Apilar los avisos» apagado, no esconde nada');
  check(leer('web/src/vista-a.css').includes('[data-aviso="pide"][data-espera]:not(#n):not(#n) { display: none; }'), 'los que esperan, ocultos hasta abrirlos');
  const cerca = leer('web/src/ui/atleta/EsencialCerca.jsx'), vida = leer('web/src/ui/atleta/EsencialVida.jsx'), es = leer('web/src/ui/atleta/Esencial.jsx');
  const prios = [
    [cerca, 'cer-vuelta', '10'], [cerca, 'cer-va', '20'], [vida, 'vid-mudo', '40'], [vida, 'vid-dias', '45'], [vida, 'vid-sube', '50'], [vida, 'vid-basta', '55'], [cerca, 'cer-vamos', '60'], [es, 'dias-esencial', '70'],
  ];
  check(prios.every(([s, c, p]) => new RegExp(`class="[^"]*\\b${c}"[^>]*data-aviso="pide" data-aviso-prio="${p}"`).test(s)), 'cada aviso que pide algo, con su prioridad: volver a entrenar, el viaje, los avisos, tus días, pasar a tres, un paso más, cómo vamos, tus días de entreno');
}

console.log('\n6 · Los copos, quietos durante la sesión');
{
  const ses = leer('web/src/ui/atleta/Sesion.jsx'), css = leer('web/src/belleza.css');
  check(ses.includes("document.documentElement.setAttribute('data-en-sesion', '')") && ses.includes("document.documentElement.removeAttribute('data-en-sesion')") && ses.includes('const enSesion = !!det.datos && !det.error && !resumen;'), 'la sesión lo marca mientras se entrena (en el resumen, no)');
  check(css.includes('html[data-en-sesion] .temporada-capa i { animation-play-state: paused; }'), 'y los copos se quedan quietos donde iban');
}

console.log('\n4 · Revisar más rápido');
{
  const rv = leer('web/src/ui/coach/Revisar.jsx'), mas = leer('web/src/ui/coach/RevisarMas.jsx');
  const acc = rv.slice(rv.indexOf('function Acciones('), rv.indexOf('function TarjetaMensaje('));
  const iRev = acc.indexOf('revisar-hecho'), iCom = acc.indexOf('revisar-comentar'), iMas = acc.indexOf('<MasAcciones');
  check(iRev > 0 && iCom > iRev && iMas > iCom, 'en la tarjeta: primero «Revisado», al lado «Comentar» y después «Más»');
  check(acc.includes(": visto ? <button type=\"button\" class=\"btn btn-peq revisar-visto\"") && acc.includes('visto={revisar ? visto : null}'), 'en un mensaje (sin «Revisado»), su «Visto» en ese sitio; con «Revisado», el «Visto» va en «Más»');
  check(!/revisar-voz|revisar-manana/.test(acc) && acc.includes('voz={voz}') && acc.includes('extra={extra}') && acc.includes('apartar={manana}'), 'Voz, Programar y Mañana, en «Más»');
  check(mas.includes('hidden={!abierto}') && mas.includes("class={`btn btn-peq btn-texto${k === '1' ? ' revisar-manana' : ''}`}") && leer('web/src/revision.css').includes('.revisar-mas[hidden] { display: none; }'), 'el grupo de «Más» está siempre (oculto): deslizar a la izquierda y las teclas v, m y p siguen funcionando');
  check(rv.includes("boton('button.revisar-comentar[aria-expanded=\"false\"]')"), 'la «r» abre el comentario (antes podía abrir «Ver serie a serie»)');
}

console.log(`\n${ok} correctas, ${mal} fallidas`);
if (mal) process.exit(1);
