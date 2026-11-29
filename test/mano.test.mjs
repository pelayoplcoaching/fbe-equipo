// (belleza 601-650, tanda L; v0.301) La mano: el lenguaje del tacto. Pruebas sin navegador.
import { readFileSync } from 'node:fs';
import { conIntensidad, INTENSIDADES_TACTO, PATRONES } from '../web/src/ui/hapticos.js';
import { normalizarAjustes, AJUSTES_DEFECTO } from '../web/src/ui/ajustes.js';

const leer = (r) => readFileSync(new URL(`../${r}`, import.meta.url), 'utf8');
let ok = 0, fallos = 0;
const check = (c, t) => { if (c) { ok++; console.log(`  ✓ ${t}`); } else { fallos++; console.log(`  ✗ ${t}`); } };

const hap = leer('web/src/ui/hapticos.js'), ajx = leer('web/src/ui/Ajustes.jsx'), css = leer('web/src/mano.css');

console.log('610 · Intensidad del tacto');
{
  check(INTENSIDADES_TACTO.join() === 'suave,normal,marcado' && AJUSTES_DEFECTO.tacto === 'normal' && normalizarAjustes({ tacto: 'fuerte' }).tacto === 'normal' && normalizarAjustes({ tacto: 'suave' }).tacto === 'suave',
    'tres intensidades (suave, normal y marcado); de serie, normal; lo que no se entiende, normal');
  check(conIntensidad(14, 'normal') === 14 && conIntensidad(PATRONES.cierre, 'normal') === PATRONES.cierre && conIntensidad(14) === 14,
    'en normal, cada toque es el de siempre (ni un milisegundo cambia)');
  const s = conIntensidad([14, 70, 24], 'suave'), m = conIntensidad([14, 70, 24], 'marcado');
  check(s.join() === '8,70,14' && m.join() === '22,70,38' && conIntensidad(8, 'suave') === 5 && conIntensidad(8, 'marcado') === 13,
    `suave acorta cada golpe y marcado lo alarga; las pausas entre golpes no cambian (${s.join(' ')} · ${m.join(' ')})`);
  check(conIntensidad(1, 'suave') === 4 && conIntensidad(300, 'marcado') === 400 && conIntensidad([18, 50, 18, 50, 70], 'marcado').every((x) => x <= 400),
    'ningún golpe baja de 4 ms ni pasa de 400');
  check(hap.includes('return navigator.vibrate(conIntensidad(PATRONES[que] ?? que, aj.tacto));') && hap.includes('if (puedeTocarIphone()) return toqueIphone();'),
    'se aplica donde el móvil vibra de verdad; en el iPhone, su único toque, el del sistema');
  check(ajx.includes("{puedeVibrar() && a.hapticos !== false && (") && ajx.includes("<Segmentos opciones={[['suave', 'Suave'], ['normal', 'Normal'], ['marcado', 'Marcado']]} valor={a.tacto || 'normal'} etiqueta=\"Intensidad del tacto\"") && ajx.includes("alCambiar={(v) => { cambiar('tacto', v || a.tacto || 'normal'); vibrar('hecho', { sonido: false }); }}"),
    'en Ajustes, en «Sonido y vibración», solo donde hay vibración de verdad y con «Vibración al tocar» puesta; al elegir, se nota (y tocar la elegida no la quita)');
}

console.log('611 · Probar el tacto');
{
  check(ajx.includes("const PALABRAS_TACTO = [['elegir', 'Elegir'], ['hecho', 'Hecho'], ['no', 'No'], ['aviso', 'Aviso'], ['celebrar', 'Celebrar']];") && ['elegir', 'hecho', 'no', 'aviso', 'celebrar'].every((k) => PATRONES[k] != null),
    'las cinco palabras del tacto, cada una con su patrón');
  check(ajx.includes('<div class="tl-probar" role="group" aria-label="Probar el tacto">') && ajx.includes("onClick={() => vibrar(k, { sonido: false })}") && ajx.includes('{puedeTocar() && a.hapticos !== false && ('),
    'cada botón da su toque (sin sonido), también en el iPhone si deja dar alguno; con «Vibración al tocar» apagada, no sale');
}

console.log('644 · «Gestos», al día');
{
  const g = leer('web/src/ui/HojaGestos.jsx');
  check(g.includes("['hecho', 'Quitar una serie hecha', 'Mantén pulsado su ✓ medio segundo. O tócalo y elige «Quitar».'],") && g.includes("['candado', 'El reloj de la sesión', 'Mantenlo pulsado y la pantalla se bloquea; desliza para desbloquear. O, con «Solo botones», tócalo.'],"),
    'los dos gestos nuevos de la sesión están en la lista de Ajustes, cada uno con su botón detrás de «O»');
}

console.log('618 · Los días hechos llevan su sello');
{
  const sem = leer('web/src/ui/atleta/Semana.jsx');
  check(sem.includes("const SELLOS = 'fbe-sellos';") && sem.includes('const nuevas = sesiones.filter((s) => s.completada && !vistos.includes(s.id));') && sem.includes("if (!pide) { apuntar.push(s.id); continue; }") && sem.includes("if (!(String(s.fecha_realizada || '') >= desde)) continue;") && sem.includes('const desde = sumarDias(hoyISO(), -1);'),
    'solo la sesión hecha hoy o ayer que aún no lleva su sello en este móvil');
  check(sem.includes("if (el) { el.classList.add('tl-sello'); alguno = true; apuntar.push(s.id); } else faltan = true;") && sem.includes("if (alguno) vibrar('hecho');") && sem.includes('localStorage.setItem(SELLOS, JSON.stringify([...vistos, ...apuntar].slice(-80)));'),
    'su marca de la tira recibe el golpe, la mano lo nota y queda apuntado (solo identificadores de sesión, los últimos 80)');
  check(sem.includes("const pideSello = () => { try { return !navigator.webdriver || localStorage.getItem('fbe-probar-sello') === '1'; } catch { return true; } };") && sem.includes('useSellos(sesiones, !!p && !!semana?.fecha_inicio);'),
    'en las pruebas automáticas, solo si la prueba lo pide; y nunca antes de tener el programa');
  // (la tira puede pintarse un instante después de tener el programa. Falló así en el servidor el 29/11/2026: la sesión
  // quedaba apuntada sin haber recibido su sello, y ya no lo recibía nunca)
  check(sem.includes('if (faltan && intentos++ < SELLO_INTENTOS) t = setTimeout(pasar, SELLO_ESPERA_MS);') && sem.includes('const SELLO_INTENTOS = 12, SELLO_ESPERA_MS = 250;') && sem.includes('return () => clearTimeout(t);')
    && !sem.includes('...nuevas.map((s) => s.id)'),
    'la sesión cuya marca aún no está pintada no se apunta: se vuelve a mirar unos instantes y, si no, la próxima vez');
  // (y lo que se ve puede ser la copia del móvil, con la fecha de antes: falló así en el servidor el 29/11/2026, la sesión
  // movida a hoy quedaba apuntada como vieja antes de llegar lo de la base)
  check(sem.includes("const clave = sesiones.filter((s) => s.completada).map((s) => `${s.id}@${s.fecha_realizada || ''}`).join();"),
    'las de antes de ayer no se apuntan, y si llega otra fecha de la base se vuelve a mirar');
  check(css.includes('@media (prefers-reduced-motion: no-preference) { .tira-chip.hecha.tl-sello:not(#n):not(#n):not(#n) { animation: tl-sello var(--mov-lento) var(--curva-rebote) both; } }') && css.includes('@keyframes tl-sello { from { transform: scale(2) rotate(-16deg); } 55% { transform: scale(.9) rotate(3deg); } }'),
    'el golpe es una vez y solo con movimiento: llega grande y girado y se asienta');
}

console.log('638 · Las cifras del perfil cuentan');
{
  const per = leer('web/src/ui/atleta/Perfil.jsx');
  check(per.includes('<CifraSube texto={v} />') && /import \{[^}]*CifraSube[^}]*\} from '\.\.\/comunes\.jsx';/.test(per) && leer('web/src/ui/comunes.jsx').includes('<span class="sr">{t}</span>'),
    'las tres cifras de arriba suben hasta su valor al entrar (la pieza de siempre: su texto de verdad, para el lector de pantalla, desde el principio)');
}

console.log('624 · El antes y el hoy de tus fotos, con imán');
{
  const cf = leer('web/src/ui/CompararFotos.jsx');
  const m = cf.match(/export const IMANES = [^\n]+\nexport const imanCorte = [^\n]+/);
  const { imanCorte } = m ? new Function(`${m[0].replace(/export /g, '')}; return { imanCorte };`)() : {};
  check(!!m && [47, 50, 53].every((v) => imanCorte(v) === 50) && imanCorte(46) === 46 && imanCorte(54) === 54 && imanCorte(2) === 0 && imanCorte(98) === 100 && imanCorte(30) === 30,
    'la barra encaja en el centro y en los dos extremos cuando queda a tres puntos o menos; el resto del recorrido, libre');
  check(cf.includes("onInput={(e) => { const crudo = Number(e.currentTarget.value), v = dedo.current ? imanCorte(crudo) : crudo; if (v !== corte && dedo.current && IMANES.includes(v)) vibrar('elegir'); setCorte(v); }} />")
    && cf.includes('onPointerDown={() => { dedo.current = true; }} onPointerUp={() => { dedo.current = false; }} onPointerCancel={() => { dedo.current = false; }}'),
    'el imán es del dedo (con las flechas del teclado, la barra va punto a punto) y, al encajar, un toque en la mano');
}

console.log('Los estilos');
{
  const sinCom = css.replace(/\/\*[\s\S]*?\*\//g, '');
  check(!/[^\x00-\x7f]/.test(css) && !/font-size:\s*[0-9.]/.test(sinCom) && !/z-index:\s*-?[0-9]/.test(sinCom) && !/#[0-9a-fA-F]{3,6}\b/.test(sinCom) && !/box-shadow:\s*(?!none|var\()\S/.test(sinCom) && !/infinite/.test(sinCom),
    'mano.css: solo ASCII, sin colores, tamaños de letra, capas ni sombras a mano, y nada que se mueva sin parar');
  check(leer('web/src/main.jsx').includes("import './mano.css';"), 'y va con los demás estilos de la app');
}

console.log(`\n${ok} correctas, ${fallos} fallidas`);
process.exit(fallos ? 1 : 0);
