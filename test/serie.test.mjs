// (belleza 501-550, tanda J; v0.298) La serie: apuntar, marcar y descansar. Pruebas sin navegador de lo que se puede
// mirar en el código; lo demás, de punta a punta (test/e2e-serie.mjs).
import { readFileSync } from 'node:fs';
import { FAQ } from '../web/src/datos/faq.js';

const raiz = (r) => new URL(`../${r}`, import.meta.url);
const leer = (r) => readFileSync(raiz(r), 'utf8');
let ok = 0, fallos = 0;
const check = (c, t) => { if (c) { ok++; console.log(`  ✓ ${t}`); } else { fallos++; console.log(`  ✗ ${t}`); } };

const fila = leer('web/src/ui/atleta/FilaSerie.jsx'), ses = leer('web/src/ui/atleta/Sesion.jsx'), comun = leer('web/src/ui/atleta/sesion-comun.jsx');
const extras = leer('web/src/ui/atleta/SerieExtras.jsx'), css = leer('web/src/serie.css'), hap = leer('web/src/ui/hapticos.js');

console.log('513 · Desmarcar con cuidado');
{
  check(fila.includes('export const QUITAR_MS = 500;') && /vibrar\('hecho'\); quitar\(\)/.test(fila) && fila.includes('onPointerDown={bajaHecho}') && fila.includes('onPointerCancel={subeHecho}'),
    'quitar una serie hecha pide mantener pulsado su ✓ medio segundo (y da su toque al quitarla)');
  check(fila.includes('if (soloBotones() || (ev?.detail || 0) === 0) { quitar(); return; }') && fila.includes("vibrar('no');") && fila.includes("aviso('Mantén pulsado el ✓ para quitar la serie', 'ok', { texto: 'Quitar', fn: quitar });"),
    'con «Solo botones», con el teclado o con el lector de pantalla se quita de un toque; con el dedo, un toque suelto lo explica y ofrece «Quitar»');
  check(css.includes('.serie.hecha .hecho-btn[data-sj-vacia]:not(#n):not(#n):not(#n) { background-size: 100% 100%;') && /prefers-reduced-motion: reduce\) \{ \.serie\.hecha \.hecho-btn\[data-sj-vacia\]/.test(css),
    'mientras mantienes, el relleno del ✓ se vacía (sin movimiento, de golpe)');
}

console.log('514 · La mano sabe que has acabado el ejercicio');
{
  const { PATRONES } = await import(raiz('web/src/ui/hapticos.js'));
  check(Array.isArray(PATRONES.cierre) && PATRONES.cierre.length === 3 && PATRONES.cierre[2] > PATRONES.cierre[0] && typeof PATRONES.serie === 'number' && hap.includes('PATRONES.cierre = ['),
    'la última serie de un ejercicio da dos toques (el segundo, algo más largo); las demás, uno');
  check(ses.includes("vibrarAlPintar(cierraEj ? 'cierre' : 'serie');") && ses.includes('const cierraEj = !filasHechas(e, extras[e.id], hechas[e.id]) && filasHechas(e, extras[e.id], { ...hechas[e.id], [numero]: local });'),
    'se decide con la misma cuenta que pliega la tarjeta (todas sus filas, también las añadidas)');
}

console.log('520 · «Añadir serie» nace de la última');
{
  check(ses.includes('nacida.current = { k: filas + 1, t: Date.now() }; setExtra(filas - e.series + 1);') && fila.includes("${nueva ? ' sj-nace' : ''}") && css.includes('@keyframes sj-nace { from { clip-path: inset(0 0 100% 0);') && !/sj-nace[^}]*opacity/.test(css),
    'la fila nueva se desdobla hacia abajo (se destapa, sin opacidad) y solo la que se acaba de añadir');
}

console.log('521-523 y 526 · El descanso se ve donde vas a tocar');
{
  check(comun.includes("document.querySelector('.sesion-vista .serie.siguiente:not(.hecha)')") && comun.includes("'--sj-d'") && comun.includes('data-sj-descansa') && comun.includes('data-sj-toca'),
    'mientras descansas, la fila que toca lleva el avance del descanso (--sj-d) y, al acabar, la marca de «te toca»');
  check(css.includes('.serie.siguiente[data-sj-descansa]:not(.hecha):not(#n):not(#n):not(#n) {') && css.includes('conic-gradient(var(--morado) calc(var(--sj-d, 0) * 1turn)') && css.includes('@media (forced-colors: active) { .serie.siguiente[data-sj-descansa]'),
    'la fila se llena de izquierda a derecha y su ✓ lleva el aro del descanso');
  check(comun.includes('if (segundo >= 1 && segundo <= 3) vibrarCorto(60);'), 'tres, dos, uno, en la mano: un toque corto en cada uno de los tres últimos segundos');
  check(extras.includes('export const PASADO_DESDE_S = 6;') && extras.includes('export const PASADO_HASTA_S = 15 * 60;') && extras.includes('aria-label="Descanso terminado, toca para volver"') && !/sj-pasado[^}]*(--error|--rojo|--peligro)/.test(css),
    'al pasarte del descanso, una pastilla en tinta suave cuenta hacia arriba (desde los 6 s y hasta 15 min), sin rojos');
}

console.log('530 y 531 · La serie que toca, a mano');
{
  check(extras.includes('export function ALoQueToca({ seId, numero, clave') && extras.includes('<span>A lo que toca</span>') && extras.includes('new IntersectionObserver(') && !extras.includes("addEventListener('scroll'"),
    '«A lo que toca» sale solo si la serie que toca no se ve (sin escuchar el desplazamiento)');
  check(ses.includes('<PasadoDescanso') && ses.includes('<ALoQueToca') && ses.includes('function aLoQueToca() {') && ses.includes("vibrar('elegir')"),
    'al tocarla, abre su ejercicio y lleva la fila a la altura del pulgar');
  check(css.includes('html[data-teclado] .sj-toca:not(#n):not(#n):not(#n) { display: none; }') && css.includes('html[data-teclado] .sj-pasado:not(#n):not(#n):not(#n) { display: none; }'),
    'con el teclado abierto, ninguna de las dos pastillas tapa nada');
}

console.log('533 y 542 · Por dónde vas');
{
  check(ses.includes("style={{ '--sj-calor': totalPautadas > 0 ? Math.min(1, todas.length / totalPautadas).toFixed(2) : 0 }}") && css.includes('var(--cat-ambar) calc(var(--sj-calor, 0) * 60%)') && css.includes('.sesion-vista .ses-aro-a:not(#n):not(#n):not(#n) { stroke: color-mix(in oklab, var(--morado), var(--cat-ambar) calc(var(--sj-calor, 0) * 70%)); }'),
    'la sesión entra en calor: el título y el aro de las series pasan del violeta al ámbar según avanzas');
  check(ses.includes("{f === 1 ? 'falta 1 serie' : `faltan ${f} series`}") && ses.includes('sesion.completada || !todas.length ? 0 :') && css.includes('.btn-terminar .sj-faltan:not(#n):not(#n):not(#n) {'),
    '«Terminar sesión» dice lo que falta, desde la primera serie hecha y hasta completar las pautadas');
}

console.log('513 · Y volver a marcarla enseguida, cuenta');
{
  check(fila.includes('sueltaPendiente.current = true; setVaciando(false); vibrar(\'hecho\'); quitar();') && fila.includes('if (sueltaPendiente.current) { sueltaPendiente.current = false; return; }') && fila.includes('sueltaPendiente.current = false;   // (un toque nuevo: lo de antes ya pasó)') && !/quitadaEn/.test(fila),
    'el clic que no cuenta es el del mismo toque con que se quitó (no «los de los 0,8 s siguientes»): otro toque, por pronto que llegue, la vuelve a marcar');
}

console.log('506 · Antes de marcar, ya sabes cómo vas');
{
  check(fila.includes("if (hecha || !activa || !ultima || ultima.reps == null) return null;") && fila.includes("return dk !== 0 ? { en: 'kg', que: dk > 0 ? 'mas' : 'menos' } : dr !== 0 ? { en: 'reps', que: dr > 0 ? 'mas' : 'menos' } : { en: 'kg', que: 'igual' };"),
    'solo en la serie que se está apuntando y con una última vez: primero mandan los kilos; con los mismos, las repeticiones; si todo es igual, «igual»');
  check(fila.includes("const VAS = { mas: 'M12 5.5l7.5 12.5h-15z', igual: 'M6.5 9.25h11M6.5 14.75h11', menos: 'M12 18.5l7.5-12.5h-15z' };") && fila.includes('<span class={`sj-vas sj-vas-${vas.que}`} aria-hidden="true">')
    && css.includes('.sj-vas.sj-vas-mas:not(#n):not(#n):not(#n) { background: var(--ok); border-color: var(--ok); color: var(--hoja); }') && !/\.sj-vas-menos[^{]*\{[^}]*(?:--error|--mal|--rojo)/.test(css),
    'con forma además de color (triángulo arriba, dos rayas, triángulo abajo): más, en verde; menos, en tinta (bajar no es un fallo); es un adorno para el lector de pantalla');
  check(fila.includes('<span class="sj-celda-reps">') && css.includes('.sj-celda-reps:not(#n):not(#n):not(#n) { position: relative; display: block; min-width: 0; }'),
    'las repeticiones van en su caja, como los kilos, para poder llevar la marca en su esquina');
}

console.log('518 · Los ejercicios por tiempo');
{
  check(fila.includes("{activa && porTiempo && !hecha && <CuentaTiempo objetivo={propuesta.reps ?? null} alParar={(seg) => cambiar('reps', String(seg))} />}"),
    'en la serie que toca de un ejercicio por tiempo, el botón que cuenta; al pararlo deja los segundos escritos (no marca la serie, y no los pasa a las siguientes)');
  check(extras.includes('export const TIEMPO_CADA_S = 10;') && extras.includes("if (meta && n === meta) vibrar('cierre');") && extras.includes("else if (n % TIEMPO_CADA_S === 0) vibrar('toque');") && extras.includes('const seg = Math.max(1, Math.round((Date.now() - desde) / 1000));'),
    'un toque cada diez segundos y dos al llegar a lo pautado; cuenta con el reloj (no con los pasos del temporizador)');
  check(extras.includes("aria-label={desde ? `Parar: ${s} segundos` : 'Contar los segundos'}") && css.includes('background: conic-gradient(var(--morado) calc(var(--sj-t, 0) * 1turn), transparent 0);') && !/sj-tiempo[^{}]*\{[^}]*animation/.test(css),
    'con su nombre para el lector de pantalla; el aro se llena a saltos de un segundo (es un indicador de estado, sin animación propia)');
}

console.log('537 · La pantalla, bloqueada');
{
  check(extras.includes('export const BLOQUEAR_MS = 600;') && /--mov-pausado:\s*\.6s/.test(leer('web/src/sistema.css')) && css.includes('.sj-crono[data-sj-llena]:not(#n):not(#n):not(#n)::after { transform: scaleX(1); transition: transform var(--mov-pausado) linear; }'),
    'el reloj se mantiene pulsado seis décimas, y la raya de debajo tarda lo mismo en llenarse');
  check(ses.includes("alBloquear={sesion.completada ? null : () => { vibrar('hecho'); setBloqueada(true); }}") && ses.includes("const Caja = alBloquear ? 'button' : 'div';") && ses.includes('<span class="sr">Bloquear la pantalla</span>')
    && ses.includes('{bloqueada && !sesion.completada && <BloqueoPantalla alDesbloquear={() => setBloqueada(false)} />}'),
    'el reloj es un botón solo con la sesión en marcha (hecha, sigue siendo un rótulo), y el bloqueo se quita al terminarla');
  check(extras.includes('if (soloBotones() || (e?.detail || 0) === 0) alCumplir(); else alToque?.();') && ses.includes("alToque: () => aviso('Mantén pulsado el reloj para bloquear la pantalla')"),
    'con «Solo botones», con el teclado o con el lector de pantalla, bloquea de un toque; con el dedo, un toque suelto lo explica');
  check(extras.includes('<div class="sj-bloqueo" ref={caja} role="dialog" aria-modal="true" aria-label="Pantalla bloqueada" data-sin-deslizar>') && extras.includes('<span>Pantalla bloqueada</span>') && extras.includes('<span class="sj-via-t">desliza para desbloquear</span>'),
    'es una ventana de verdad (la app sabe que está encima: «atrás» y Escape la quitan) con sus palabras: «Pantalla bloqueada · desliza para desbloquear»');
  check(extras.includes('export const DESLIZA_HASTA = 0.86;') && extras.includes('if (a.d >= a.max * DESLIZA_HASTA)') && extras.includes("if (e.key === 'Escape') { e.preventDefault(); salir.current?.(); return; }")
    && extras.includes('<button type="button" class="btn sj-desbloquear" ref={pomo} onClick={clic}>Desbloquear</button>'),
    'se desbloquea llevando el pomo casi hasta el final; con «Solo botones», con su botón «Desbloquear»');
  check(extras.includes("el?.addEventListener('wheel', quieta, { passive: false });") && extras.includes("el?.addEventListener('touchmove', quieta, { passive: false });") && extras.includes('TECLAS_QUIETAS.includes(e.key)')
    && css.includes('.sj-bloqueo:not(#n):not(#n):not(#n) { position: fixed; inset: 0; z-index: var(--capa-encima); touch-action: none;'),
    'bloqueada, lo de debajo ni se toca ni se desplaza (ni con el dedo, ni con la rueda, ni con las flechas)');
  check(/@media \(prefers-reduced-motion: no-preference\) \{\s*\.sj-bloqueo-caja:not\(#n\):not\(#n\):not\(#n\) \{ animation: sj-caja-sube/.test(css) && !/sj-(?:pista|caja-sube)[^;{}]*infinite/.test(css)
    && css.includes('@media (prefers-reduced-transparency: reduce), (prefers-contrast: more) { .sj-bloqueo-caja:not(#n):not(#n):not(#n) { background: var(--flota); backdrop-filter: none;'),
    'nada se mueve sin parar (la caja sube una vez y el pomo da un saltito si se toca sin arrastrar); con «reducir movimiento», nada; con «reducir transparencia», caja opaca');
}

console.log('538 · La sesión, siempre de noche');
{
  const aj = leer('web/src/ui/ajustes.js'), ajx = leer('web/src/ui/Ajustes.jsx');
  check(/\n {2}sesionNoche: false,\n/.test(aj) && aj.includes("const tema = a.sesionNoche === true && r.hasAttribute('data-sesion-noche') ? 'oscuro' : pedido === 'sol' ? temaConSol() : pedido;"),
    'es un ajuste, apagado de serie: con él puesto y la sesión a la vista, el tema es el oscuro');
  check(ses.includes("const deNoche = leerAjustes().sesionNoche === true && !!det.datos && !det.error && !resumen;") && ses.includes("document.documentElement.setAttribute('data-sesion-noche', '');")
    && ses.includes("return () => { document.documentElement.removeAttribute('data-sesion-noche'); aplicarTema(); };"),
    'la sesión pone su marca mientras se ve y, al salir o al llegar al resumen, vuelve el tema de siempre');
  // (ajustes y seguimiento, 17/12/2026) con su línea de explicación, en «Durante la sesión»
  check(ajx.includes('<Interruptor id="aj-sesion-noche" icono="luna" texto="La sesión, siempre de noche" ayuda="En oscuro, aunque el resto vaya en claro." valor={!!a.sesionNoche} alCambiar={(v) => cambiar(\'sesionNoche\', v)} />') && leer('web/src/logica/buscar-todo.js').includes("['La sesión, siempre de noche', 'aj-sesion-noche',"),
    'en Ajustes, junto al modo gimnasio, con su nombre («La sesión, siempre de noche»), y se encuentra en el buscador');
}

console.log('517 · En las superseries, la luz pasa a la siguiente');
{
  check(ses.includes('else if (r.enRonda) { cambiarDescanso(null); setSsPasa({ id: e.id, n: Date.now() });') && ses.includes('{ssPasa && g.items.some((x) => x.id === ssPasa.id) && <i class="sj-ss-luz" key={ssPasa.n} aria-hidden="true" />}'),
    'al marcar una serie y seguir en la ronda (sin descanso), la superserie de ese ejercicio lleva la luz, nueva en cada serie');
  check(css.includes('.superserie > .sj-ss-luz:not(#n):not(#n):not(#n) { display: none; }') && /@media \(prefers-reduced-motion: no-preference\) \{\s*\.superserie > \.sj-ss-luz:not\(#n\):not\(#n\):not\(#n\) \{ display: block;[^}]*pointer-events: none; animation: sj-ss-luz var\(--mov-pausado\) var\(--curva-casa\) both; \}/.test(css)
    && css.includes('@keyframes sj-ss-luz { from { top: 30px; } 85% { opacity: 1; } to { top: calc(100% - var(--esp-48) - var(--esp-16)); opacity: 0; } }'),
    'baja una vez por la línea que une los ejercicios y se apaga; con «reducir movimiento», ni se pinta; no estorba al dedo');
}

console.log('534 · Mantener pulsado «RIR 2» o «RPE 8» lo explica');
{
  // (las dos funciones puras, copiadas del código tal cual: SerieExtras.jsx es JSX y no se importa aquí)
  const m = extras.match(/export const queEsfuerzo = [^\n]+\nexport function fraseDe\(respuesta, que\) \{[\s\S]*?\n\}/);
  const { queEsfuerzo, fraseDe } = m ? new Function(`${m[0].replace(/export /g, '')}; return { queEsfuerzo, fraseDe };`)() : {};
  const r = FAQ.find(([q]) => q.includes('RPE y el RIR'))?.[1];
  check(!!m && queEsfuerzo('RIR 2') === 'El RIR' && queEsfuerzo('RPE 8,5') === 'El RPE' && queEsfuerzo('Te sobran 2') === null && queEsfuerzo(null) === null,
    'solo «RIR …» y «RPE …» («Te sobran 2», de FBE Esencial, tiene su ayuda propia)');
  check(!!r && fraseDe(r, 'El RIR') === 'El RIR son las repeticiones que te quedaban en recámara al terminar.' && fraseDe(r, 'El RPE') === 'El RPE va del 1 al 10, y 10 es no poder hacer ni una más.' && fraseDe(r, 'El XYZ') === null,
    'la frase es la de «Preguntas frecuentes», tal cual (no hay textos nuevos): una línea para cada uno');
  check(extras.includes("const { FAQ } = await import('../../datos/faq.js');") && extras.includes('export const EXPLICA_MS = 500;') && extras.includes("t.current = setTimeout(() => { hecho.current = true; vibrar('elegir'); fraseEsfuerzo(texto).then((f) => f && avisar(f))"),
    'medio segundo con el dedo quieto: un toque en la mano y la frase en un aviso (las preguntas se piden entonces, no viajan con la sesión)');
  check(extras.includes('onPointerUp: suelta, onPointerLeave: suelta, onPointerCancel: suelta,') && extras.includes('onClick: (e) => { if (hecho.current) { hecho.current = false; e.stopPropagation(); e.preventDefault(); } },')
    && ses.includes('const explica = useExplicaEsfuerzo(pa.esfuerzo, aviso);') && ses.includes('{pa.esfuerzo && <span {...explica}>{pa.esfuerzo}</span>}'),
    'si el dedo se va (a desplazar la página), nada; y al soltar tras la explicación el ejercicio no se pliega (el toque corto sigue siendo suyo)');
  check(css.includes('[data-sj-explica]:not(#n):not(#n):not(#n) { -webkit-touch-callout: none; -webkit-user-select: none; user-select: none; }'), 'el dedo quieto no selecciona el texto ni saca el menú del sistema');
}

console.log('Los estilos');
{
  const sinCom = css.replace(/\/\*[\s\S]*?\*\//g, '');
  check(!/[^\x00-\x7f]/.test(css) && !/font-size:\s*[0-9.]/.test(sinCom) && !/z-index:\s*[0-9]/.test(sinCom) && !/#[0-9a-fA-F]{3,6}\b/.test(sinCom) && !/box-shadow:\s*(?!none|var\()\S/.test(sinCom),
    'serie.css: solo ASCII, sin colores, tamaños de letra, capas ni sombras a mano');
  check(leer('web/src/main.jsx').includes("import './serie.css';"), 'y va con los demás estilos de la app');
}

console.log(`\n${ok} correctas, ${fallos} fallidas`);
process.exit(fallos ? 1 : 0);
