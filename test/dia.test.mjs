// (belleza 551-600, tanda K; v0.300) Tu día: Hoy, tu lista y lo de cada día. Pruebas sin navegador de lo que se puede
// mirar en el código; lo demás, de punta a punta (test/e2e-dia.mjs).
import { readFileSync } from 'node:fs';
import { kcalPorToma } from '../web/src/logica/comidas.js';

const raiz = (r) => new URL(`../${r}`, import.meta.url);
const leer = (r) => readFileSync(raiz(r), 'utf8');
let ok = 0, fallos = 0;
const check = (c, t) => { if (c) { ok++; console.log(`  ✓ ${t}`); } else { fallos++; console.log(`  ✗ ${t}`); } };

const hoy = leer('web/src/ui/atleta/Hoy.jsx'), css = leer('web/src/dia.css');

console.log('552 · El hilo se llena');
{
  check(css.includes('.tu-dia .fila-dia.hecho:not(#n):not(#n):not(#n) { background-image: linear-gradient(var(--ok), var(--ok)); }') && /\.tu-dia \.fila-dia:not\(#n\) \{ background-image: linear-gradient\(var\(--linea\), var\(--linea\)\);/.test(leer('web/src/ambas-h.css')),
    'el tramo del hilo de cada fila hecha pasa al verde (el hilo es el de siempre: solo cambia su color)');
}

console.log('553 · Lo hecho baja');
{
  check(hoy.includes('export const BAJA_TRAS_MS = 1300;') && hoy.includes('if (!Object.values(recien.current).some((t) => Date.now() - t < 4000)) return undefined;') && hoy.includes('orden.current = Object.assign(nuevo, { fecha: orden.current.fecha });'),
    'solo lo que se acaba de cumplir con la pantalla abierta: al poco de su ✓, la lista se reordena (lo pendiente arriba, lo hecho al final)');
  check(hoy.includes("el?.addEventListener('pointerdown', alTocar, { passive: true });") && hoy.includes('if (tocada || !lista.current) return;'),
    'si en ese rato se toca la lista, no se mueve: nada salta bajo el dedo');
  check(hoy.includes('if (!de || !lista.current || sinMovimiento()) return;') && hoy.includes("li.animate([{ transform: `translateY(${d}px)` }, { transform: 'none' }], { duration: 420,") && hoy.includes('<li key={x.id} data-id={x.id}>'),
    'cada fila viaja desde donde estaba hasta su sitio nuevo (una vez); con «reducir movimiento», sin viaje');
}

console.log('554 · El día redondo');
{
  check(hoy.includes('const redondo = !!(items && items.length && resumenDia(items)?.todo);') && hoy.includes("if (eraRedondo.current === false && redondo) vibrar('celebrar');"),
    'al cerrar la última con la pantalla abierta, la mano lo celebra una vez (si ya estaba todo hecho al llegar, no)');
  check(hoy.includes('<div class="panel-pad tu-dia-hecho kd-redondo">') && hoy.includes('<strong>Día redondo</strong><span class="mini terciario">Todo hecho por hoy. Mañana tendrás tu lista nueva.</span>'),
    'la lista se recoge en una línea con su sello, «Día redondo», y debajo lo que ya decía');
  check(css.includes('.tu-dia .anillo-dia.todo .lleno:not(#n):not(#n):not(#n) { stroke: var(--oro); }') && css.includes('.kd-sello { border-radius: 50%; background: var(--medalla); color: var(--oro-700);'),
    'el aro y el sello, en dorado (con los colores de las medallas, que tienen su versión de noche)');
}

console.log('557 · Lo siguiente, encima de la barra');
{
  check(hoy.includes("const sigueDia = items.some((x) => x.id === 'sesion' && x.estado === 'toca') ? null : items.find((x) => x.estado === 'toca') || null;") && hoy.includes('{sigueDia && <LoSiguiente key={sigueDia.id} item={sigueDia} ir={() => ir(sigueDia)} />}'),
    'la primera fila pendiente de «Tu día», salvo que hoy haya sesión por empezar (ese día la cápsula es la de la sesión); tocarla hace lo mismo que su fila');
  check(hoy.includes("const o = new IntersectionObserver(([x]) => setFuera(!x.isIntersecting), { rootMargin: '0px 0px 100000px 0px' });") && hoy.includes("useMarcaPagina('hay-a-mano', fuera);") && hoy.includes('<button class="hoy-a-mano kd-sigue" onClick={ir} aria-label={`Tu día: ${item.texto}`}>'),
    'sale cuando la lista se ha ido por arriba (también si se llega de un salto), sin escuchar el desplazamiento, y el final de Hoy le deja su hueco; con las palabras que ya había («Tu día» y el nombre de la fila)');
  check(hoy.includes("const pideSiguiente = () => { try { return !navigator.webdriver || localStorage.getItem('fbe-probar-siguiente') === '1'; } catch { return true; } };"),
    'en las pruebas automáticas, solo si la prueba la pide');
}

console.log('558 · Ahora');
{
  const menu = leer('web/src/ui/atleta/MenuHoy.jsx');
  check(menu.includes('const deEstaHora = tomaDeLaHora(new Date().getHours(), conEntradas);') && menu.includes('const tomaMarcada = deEstaHora && deHoy.some((e) => e.toma === deEstaHora && !e.hecho) ? deEstaHora : null;'),
    'la comida que toca por la hora (con las franjas que ya usa la app), solo si está en el menú de hoy y le queda algo sin comer');
  check(menu.includes('<span class="etq">{NOMBRE_TOMA[x]}{x === tomaMarcada && <span class="kd-ahora">Ahora</span>}</span>') && menu.includes('{tomas.filter((x) => deHoy.some((e) => e.toma === x)).map((x) => ('),
    'lleva su marca, «Ahora», junto a su nombre; el orden de las comidas no cambia');
}

console.log('570 · Mañana');
{
  check(hoy.includes('export const MANANA_DESDE_H = 21;') && hoy.includes('new Date().getHours() >= MANANA_DESDE_H') && hoy.includes('sesiones.find((s) => !s.completada && diaPrevistoValido(s, semana) === sumarDias(hoy, 1)) || null : null;'),
    'a partir de las nueve de la noche, la sesión sin hacer que tiene día puesto para mañana (dentro de la semana que se ve)');
  check(hoy.includes("const manana = enSemana && atleta.estado !== 'baja' &&") && hoy.includes('{manana && <FilaManana sesion={manana} abrir={() => abrirSesion(manana.id)} />}'),
    'debajo de «Tu día»; de baja, no sale; tocarla enseña la sesión');
  check(hoy.includes('<span class="kd-manana-e">Mañana</span><strong>{sesion.nombre}</strong>') && hoy.includes('<ArteSesion nombre={sesion.nombre} tipo={sesion.tipo || \'fuerza\'} patron={null} clase="kd-manana-arte" />'),
    'con su palabra («Mañana»), el nombre de la sesión y su dibujo de líneas');
}

console.log('577 · La barra de kcal se abre por comidas');
{
  const com = leer('web/src/ui/ComidasComun.jsx'), nut = leer('web/src/ui/NutricionComun.jsx');
  const dia = { desayuno: [{ kcal: 400.4 }, { kcal: 230.3 }], comida: [{ kcal: 656 }], merienda: [{ kcal: null }], cena: [] };
  check(JSON.stringify(kcalPorToma(dia, ['desayuno', 'comida', 'merienda', 'cena'])) === '[{"toma":"desayuno","kcal":631},{"toma":"comida","kcal":656}]' && kcalPorToma().length === 0,
    'las kcal de cada comida, en su orden y redondeadas; las que no tienen kcal apuntadas no salen');
  check(nut.includes('export function MacrosDia({ reg, obj, titulo = null, envolver = null, gira = false }) {') && nut.includes('{(envolver || ((x) => x))(') && nut.includes('</span>, { escala, texto })}'),
    'la barra de siempre se puede envolver (Hoy y el resto no cambian: sin envoltura, sale igual)');
  check(com.includes('envolver={porToma && porToma.length > 1 ? (barra, m) => <BarraPorTomas barra={barra} tramos={porToma} {...m} /> : null} />') && com.includes('porToma={kcalPorToma(delDia, tomas)}'),
    'en el menú de Comidas, con dos comidas o más con kcal, la barra se puede abrir');
  check(com.includes("aria-expanded={abierta ? 'true' : 'false'} aria-label={`${texto}. Ver por comidas`} onClick={() => { vibrar('elegir'); setAbierta((x) => !x); }}>") && com.includes('const cortes = tramos.slice(0, -1).map((x) => { suma += x.kcal; return Math.min(100, (suma / escala) * 100); });')
    && com.includes('{tramos.map((x) => <li key={x.toma}><span>{NOMBRE_TOMA[x.toma]}</span><b class="num">{fmtKcal(x.kcal)}</b></li>)}'),
    'es un botón con su nombre y su estado; al abrirse, un corte donde acaba cada comida y, debajo, cada una con sus kcal');
  check(/\.kd-barra:not\(#n\):not\(#n\):not\(#n\) \{[^}]*margin: calc\(-1 \* var\(--esp-16\)\) 0; padding: var\(--esp-16\) 0;/.test(css) && css.includes('.kd-corte:not(#n):not(#n):not(#n) {') && css.includes('background: var(--hoja); pointer-events: none; }'),
    'el toque mide 44 px sin mover nada de sitio; los cortes van en el color de la hoja y no estorban al dedo');
}

console.log('584 · «Rellenar la semana» rellena delante de ti');
{
  const com = leer('web/src/ui/ComidasComun.jsx');
  check(com.includes('alGuardado={() => { esperaCae.current = true; setTimeout(() => { esperaCae.current = false; }, 4000); recargar(); }} />}') && com.includes('if (!esperaCae.current || !menu.datos) return undefined;') && com.includes('const t = setTimeout(() => setCae(false), 1500);'),
    'al guardar lo rellenado se espera al menú nuevo y entonces, una vez, caen los puntos');
  check(com.includes("<div class={`semana-habito dias-menu${cae ? ' kd-rellena' : ''}`} role=\"group\" aria-label=\"Día\">") && com.includes("style={{ '--c': 'var(--morado)', '--kd-i': i }}"),
    'cada día lleva su turno (de lunes a domingo)');
  check(css.includes('.dias-menu.kd-rellena:not(#n):not(#n):not(#n) .cumple .punto-dia { animation: kd-cae var(--mov-lento) var(--curva-rebote) backwards; animation-delay: calc(var(--kd-i, 0) * var(--mov-instante)); }') && css.includes('@keyframes kd-cae { from { transform: translateY(calc(var(--esp-14) * -1)) scale(.6); } }'),
    'solo los días con comidas, uno detrás de otro, y solo con movimiento');
}

console.log('585 · El plato vacío');
{
  const com = leer('web/src/ui/ComidasComun.jsx');
  check(com.includes('<span class="mini terciario kd-plato"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="12" cy="12" r="9.2" /><circle cx="12" cy="12" r="5.4" /></svg>Nada todavía</span>'),
    'la comida sin nada apuntado lleva su plato dibujado (decorativo) junto al texto de siempre');
}

console.log('578 · Los tres medidores se giran');
{
  const nut = leer('web/src/ui/NutricionComun.jsx'), com = leer('web/src/ui/ComidasComun.jsx');
  check(nut.includes('export function MacrosDia({ reg, obj, titulo = null, envolver = null, gira = false }) {') && nut.includes("resto={gira && giros % 2 === 1} girado={giros > 0} alGirar={gira ? () => { vibrar('elegir'); setGiros((n) => n + 1); } : null} />")
    && com.includes('<MacrosDia reg={t} obj={obj} titulo="En el menú de este día" gira') && !leer('web/src/ui/atleta/Nutricion.jsx').includes(' gira') && !leer('web/src/ui/coach/NutricionCoach.jsx').includes(' gira'),
    'solo en el menú de Comidas (en «Nutrición de hoy» los medidores van dentro de su botón, y al coach no le cambian)');
  check(nut.includes('const dif = x.valor == null ? null : Math.round(x.objetivo) - Math.round(x.valor);') && nut.includes("ver ? (dif >= 0 ? `quedan ${num(dif, 0)} g` : `${num(-dif, 0)} g de más`)") && nut.includes("{ver ? (dif >= 0 ? 'g quedan' : 'g de más') : `de ${num(x.objetivo, 0)} g`}"),
    'lo que queda sale de las dos cifras tal como se ven (236 de 225 son 11 de más), con las palabras de la barra de kcal: «quedan» y «de más»');
  check(nut.includes("{alGirar ? <button type=\"button\" class=\"kd-gira\" aria-pressed={resto ? 'true' : 'false'} onClick={alGirar}>{dentro}</button> : dentro}") && nut.includes("<span class={`anillo-macro-v num${girado ? ' kd-cambia' : ''}`} key={ver ? 'r' : 'v'} aria-hidden=\"true\">"),
    'cada medidor es un botón con su estado; la cifra entra con su salto solo después del primer giro (al abrir la pantalla, nada)');
  check(css.includes('.kd-gira:not(#n):not(#n):not(#n) { display: grid; justify-items: center; gap: var(--esp-2); width: 100%; min-width: 0; padding: 0; border: 0;') && css.includes('@media (prefers-reduced-motion: no-preference) { .kd-gira:not(#n):not(#n):not(#n) .kd-cambia { animation: kd-cambia var(--mov-breve) var(--curva-rebote) both; } }'),
    'el botón ocupa lo que ocupaba el medidor (misma rejilla) y el salto es solo con movimiento');
}

console.log('566 · Las pistas se apartan con el dedo');
{
  const com = leer('web/src/ui/comunes.jsx');
  check(com.includes('export const APARTAR_PX = 64;') && com.includes('<div class="pista" role="note" {...apartar(() => setVista(true))}>') && com.includes('<button type="button" class="pista-cerrar" onClick={() => setVista(true)}>'),
    'deslizar la pista a la derecha hace lo mismo que su «Entendido», que sigue ahí');
  check(com.includes("if (dx < 12 || dx < Math.abs(dy) * 1.4) { if (Math.abs(dy) > 12) apartando = null; return; }") && com.includes("onPointerDown: (e) => { apartando = e.pointerType === 'mouse' || soloBotones() ? null : { id: e.pointerId, x: e.clientX, y: e.clientY, va: false, dx: 0 }; },")
    && com.includes("if (!sinMovimiento()) e.currentTarget.style.transform = `translateX(${Math.max(0, Math.round(dx))}px)`;"),
    'solo con el dedo (con el ratón, arrastrar sobre un texto es seleccionarlo) y solo un gesto claramente horizontal; con «Solo botones», nada; con «reducir movimiento», no se mueve bajo el dedo');
  check(com.includes("onPointerUp: (e) => { const g = apartando; fin(e.currentTarget); if (g?.va && g.dx >= APARTAR_PX) { vibrar('hecho'); alHecho(); } },") && !com.includes("from './deslizar.js'")
    && leer('web/src/ui/deslizar.js').includes('.entrada-menu, .pista, .paso, .segmentos,') && css.includes('.pista:not(#n):not(#n):not(#n) { touch-action: pan-y; }'),
    'al soltar pasado el punto se quita, con su toque; el gesto de cambiar de pestaña o de semana no empieza en una pista; y no trae al arranque el módulo de los gestos');
}

console.log('Los estilos');
{
  const sinCom = css.replace(/\/\*[\s\S]*?\*\//g, '');
  check(!/[^\x00-\x7f]/.test(css) && !/font-size:\s*[0-9.]/.test(sinCom) && !/z-index:\s*-?[0-9]/.test(sinCom) && !/#[0-9a-fA-F]{3,6}\b/.test(sinCom) && !/box-shadow:\s*(?!none|var\()\S/.test(sinCom) && !/infinite/.test(sinCom),
    'dia.css: solo ASCII, sin colores, tamaños de letra, capas ni sombras a mano, y nada que se mueva sin parar');
  check(leer('web/src/main.jsx').includes("import './dia.css';"), 'y va con los demás estilos de la app');
}

console.log('La clase de estado «cumple»');
{
  // «cumple» es dos cosas: la etiqueta «N % cumplido» del panel del coach (con su margen y su gris) y el estado de un
  // medidor, de un anillo de hábito o de un día. La regla de la etiqueta no puede alcanzar a los estados: bajaba 4 px
  // los medidores que cumplían su objetivo (y el anillo del hábito cumplido).
  const base = leer('web/src/estilos.css');
  check(base.includes('.cumple:where(.mini, .num-c > *) { margin-top: var(--esp-4);') && !/(^|\n)\.cumple \{/.test(base),
    'la regla de la etiqueta solo vale para la etiqueta (.mini) y para la celda de la tabla, no para los estados');
  const panel = leer('web/src/ui/coach/Panel.jsx');
  check(panel.includes('<td class="num-c">{p != null ? <span class={`cumple ') && panel.includes('<div class={`mini cumple num '), 'y esas dos siguen siendo sus dos sitios en el panel');
  // «cargando» también: es el hueco de espera de una pantalla (centrado, con 48 px arriba y abajo) y el estado de la
  // vista previa de Compartir mientras se rehace la imagen (que solo la atenúa). Con la regla del hueco, la vista previa
  // crecía 96 px cada vez que se tocaba una opción, y volvía.
  check(base.includes('.cargando:where(:not(.tarjeta-previa)) { display: grid; place-items: center; padding: var(--esp-48) 0;') && !/(^|\n)\.cargando \{/.test(base)
    && base.includes('.tarjeta-previa.cargando .tarjeta-img { opacity: .5; }'),
    'la regla del hueco de espera no alcanza a la vista previa de Compartir: mientras se rehace, solo se atenúa');
}

console.log(`\n${ok} correctas, ${fallos} fallidas`);
process.exit(fallos ? 1 : 0);
