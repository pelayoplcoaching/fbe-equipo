// (belleza 551-600, tanda K; v0.300) Tu día: Hoy, tu lista y lo de cada día. Pruebas sin navegador de lo que se puede
// mirar en el código; lo demás, de punta a punta (test/e2e-dia.mjs).
import { readFileSync } from 'node:fs';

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

console.log('Los estilos');
{
  const sinCom = css.replace(/\/\*[\s\S]*?\*\//g, '');
  check(!/[^\x00-\x7f]/.test(css) && !/font-size:\s*[0-9.]/.test(sinCom) && !/z-index:\s*-?[0-9]/.test(sinCom) && !/#[0-9a-fA-F]{3,6}\b/.test(sinCom) && !/box-shadow:\s*(?!none|var\()\S/.test(sinCom) && !/infinite/.test(sinCom),
    'dia.css: solo ASCII, sin colores, tamaños de letra, capas ni sombras a mano, y nada que se mueva sin parar');
  check(leer('web/src/main.jsx').includes("import './dia.css';"), 'y va con los demás estilos de la app');
}

console.log(`\n${ok} correctas, ${fallos} fallidas`);
process.exit(fallos ? 1 : 0);
