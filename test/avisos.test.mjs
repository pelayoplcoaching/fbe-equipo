// (belleza 751-800, tanda O; v0.302) Cuando no hay nada, tarda o falla. Pruebas sin navegador.
import { readFileSync } from 'node:fs';

const leer = (r) => readFileSync(new URL(`../${r}`, import.meta.url), 'utf8');
let ok = 0, fallos = 0;
const check = (c, t) => { if (c) { ok++; console.log(`  ✓ ${t}`); } else { fallos++; console.log(`  ✗ ${t}`); } };

const app = leer('web/src/ui/App.jsx'), css = leer('web/src/avisos.css');

console.log('783 · «Deshacer», con su cuenta atrás');
{
  check(app.includes('export const TOAST_ACCION_MS = 6000;') && app.includes('const ms = toast.accion ? TOAST_ACCION_MS :') && app.includes("style={toast.accion ? { '--av-ms': `${TOAST_ACCION_MS}ms` } : undefined}") && app.includes("${toast.accion ? ' av-cuenta' : ''}"),
    'el aviso que lleva botón dura lo mismo que cuenta su filo: un solo número para los dos');
  check(css.includes('animation: av-cuenta var(--av-ms, 6s) linear both;') && css.includes('@keyframes av-cuenta { to { transform: scaleX(0); } }') && /@media \(prefers-reduced-motion: no-preference\) \{ \.toast\.av-cuenta/.test(css) && !/infinite/.test(css),
    'el filo se vacía una vez, a ritmo constante; con «reducir movimiento», se queda entero y quieto');
}

console.log('777 y 780 · Un fallo no deja la pantalla en blanco');
{
  const com = leer('web/src/ui/comunes.jsx');
  check(com.includes('export class Salvavidas extends Component {') && com.includes('static getDerivedStateFromError() { return { fallo: true }; }') && com.includes('const reintentar = () => this.setState({ fallo: false });'),
    'la red de seguridad: lo que falla al pintarse se queda en su sitio con «Reintentar», que lo vuelve a intentar');
  check(com.includes('<Salvavidas donde={id}><Petardo donde={id} />{children}</Salvavidas><div class="reserva-hueco" aria-hidden="true" />') && com.includes('Esta parte no se ha podido pintar. <button class="btn-texto" onClick={reintentar}>Reintentar</button>'),
    '(777) cada sección reservada de Hoy y de Progreso falla por su cuenta: lo dice ella y las demás siguen');
  check(app.includes('<Salvavidas donde="app" alFallar={() => quitarPortada()} entera={(reintentar) => (') && app.includes('<h1 class="peq">Algo ha fallado</h1>') && app.includes('<button class="btn" onClick={reintentar}>Reintentar</button>') && app.includes('>Volver a cargar</button>') && app.includes('location.reload();'),
    '(780) si es la app entera, «Algo ha fallado», con dos salidas: reintentar y volver a cargar');
  const aa = leer('web/src/ui/atleta/AtletaApp.jsx'), ca = leer('web/src/ui/coach/CoachApp.jsx');
  check(aa.includes("<Salvavidas donde={`pantalla:${tab}`} entera={(reintentar) => <PantallaRota reintentar={reintentar} />}>") && aa.includes('<Salvavidas key={sesionId} donde="sesion" entera={(reintentar) => <PantallaRota reintentar={reintentar} alVolver={cerrarSesion} />}>')
    && ca.includes("donde={`coach:${tab}`} entera={(reintentar) => <PantallaRota reintentar={reintentar} alVolver={tab === 'atletas' && ficha ? () => setFicha(null) : null} />}>"),
    '(777) cada pestaña del atleta, la sesión (con «Volver») y cada sección del coach (la ficha, con «Volver» a la lista) fallan por su cuenta: la barra sigue');
  check(com.includes("if (typeof navigator !== 'undefined' && navigator.webdriver) {") && com.includes("try { k = localStorage.getItem('fbe-probar-fallo'); } catch { /* */ }") && com.includes('if (k && k === donde) throw new Error(`fallo de prueba en ${donde}`);'),
    'el fallo de prueba solo existe con un navegador automático y si la prueba lo pide');
  check(com.includes("try { console.error(`[fbe] no se ha podido pintar${this.props.donde ? ` (${this.props.donde})` : ''}:`, e); } catch { /* */ }"), 'y queda apuntado en la consola, con el nombre de la parte');
}

console.log('754 · El vacío de un filtro ofrece quitarlo allí mismo');
{
  const rec = leer('web/src/ui/RecetarioEquipo.jsx'), gui = leer('web/src/ui/Guias.jsx');
  check(rec.includes("<button type=\"button\" class=\"btn\" onClick={() => { setTexto(''); setCapitulo(null); setFiltro('todas'); setDietas([]); }}>{elFiltro !== 'todas' || capitulo || dietas.length ? 'Quitar los filtros' : 'Quitar la búsqueda'}</button>")
    && rec.includes("accion={elFiltro === 'favoritas' && !texto && !capitulo && !dietas.length ? null : ("),
    'en el recetario: «Quitar los filtros» o «Quitar la búsqueda» (palabras que la app ya usaba), salvo en «Favoritas» sin ninguna guardada, que tiene su propia pista');
  check(gui.includes("accion={<button type=\"button\" class=\"btn\" onClick={() => setQ('')}>Quitar la búsqueda</button>}>Prueba con otra palabra.</Vacio>"),
    'en Aprende, la búsqueda sin resultados también');
}

console.log('Los estilos');
{
  const sinCom = css.replace(/\/\*[\s\S]*?\*\//g, '');
  check(!/[^\x00-\x7f]/.test(css) && !/font-size:\s*[0-9.]/.test(sinCom) && !/z-index:\s*-?[0-9]/.test(sinCom) && !/#[0-9a-fA-F]{3,6}\b/.test(sinCom) && !/box-shadow:\s*(?!none|var\()\S/.test(sinCom),
    'avisos.css: solo ASCII, sin colores, tamaños de letra, capas ni sombras a mano');
  check(leer('web/src/main.jsx').includes("import './avisos.css';"), 'y va con los demás estilos de la app');
}

console.log(`\n${ok} correctas, ${fallos} fallidas`);
process.exit(fallos ? 1 : 0);
