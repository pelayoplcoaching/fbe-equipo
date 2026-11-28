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

console.log('554 · El día redondo');
{
  check(hoy.includes('const redondo = !!(items && items.length && resumenDia(items)?.todo);') && hoy.includes("if (eraRedondo.current === false && redondo) vibrar('celebrar');"),
    'al cerrar la última con la pantalla abierta, la mano lo celebra una vez (si ya estaba todo hecho al llegar, no)');
  check(hoy.includes('<div class="panel-pad tu-dia-hecho kd-redondo">') && hoy.includes('<strong>Día redondo</strong><span class="mini terciario">Todo hecho por hoy. Mañana tendrás tu lista nueva.</span>'),
    'la lista se recoge en una línea con su sello, «Día redondo», y debajo lo que ya decía');
  check(css.includes('.tu-dia .anillo-dia.todo .lleno:not(#n):not(#n):not(#n) { stroke: var(--oro); }') && css.includes('.kd-sello { border-radius: 50%; background: var(--medalla); color: var(--oro-700);'),
    'el aro y el sello, en dorado (con los colores de las medallas, que tienen su versión de noche)');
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
