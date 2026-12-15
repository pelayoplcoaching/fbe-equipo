// (Manual de la app, 14/12/2026, noche) El manual: su estructura (capítulos, fichas, pasos), a quién le sale cada cosa, si
// se ve (apagado hasta el visto bueno de Pelayo), la ruta de la dirección, la búsqueda y que esté enchufado en la app.
import { readFileSync } from 'node:fs';
import { MANUAL, manualDe, sale, verManual, rutaManual, fichasParaBuscar, MANUAL_PUBLICADO, iluFicha, capturaFicha } from '../web/src/logica/manual.js';
import { buscarTodo } from '../web/src/logica/buscar-todo.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
const leer = (r) => readFileSync(new URL(`../${r}`, import.meta.url), 'utf8');
const lista = (n) => JSON.parse(leer(`web/src/datos/${n}`));
const IMAGENES = { ...lista('imagenes.json'), ...lista('imagenes-trozos.json'), ...lista('imagenes-esencial.json'), ...lista('imagenes-manual.json') };

console.log('\nLa estructura');
{
  const fichas = MANUAL.flatMap((c) => c.fichas.map((f) => ({ c, f })));
  check(MANUAL.length === 13 && fichas.length >= 40, `13 capítulos y ${fichas.length} fichas`);
  check(new Set(MANUAL.map((c) => c.id)).size === MANUAL.length && MANUAL.every((c) => new Set(c.fichas.map((f) => f.id)).size === c.fichas.length),
    'sin ids repetidos (ni capítulos ni fichas dentro de un capítulo)');
  check(MANUAL.every((c) => /^[a-z0-9-]+$/.test(c.id) && c.fichas.every((f) => /^[a-z0-9-]+$/.test(f.id))), 'ids sencillos (sirven en la dirección y en los nombres de las imágenes)');
  check(fichas.every(({ f }) => f.pasos.length >= 2 && f.pasos.length <= 4 && f.pasos.every((p) => p.length >= 10 && p.length <= 240 && /[.…»]$/.test(p))),
    'cada ficha, de dos a cuatro pasos, cortos y acabados en punto');
  check(MANUAL.every((c) => c.titulo && c.entrada && /\.$/.test(c.entrada)) && fichas.every(({ f }) => f.titulo && !/\.$/.test(f.titulo)), 'títulos sin punto y entradas con punto');
  check(MANUAL.every((c) => IMAGENES[c.res]) && fichas.every(({ f }) => IMAGENES[f.res]), 'cada capítulo y cada ficha, con una ilustración de reserva que ya está en la app');
  const pestanas = ['hoy', 'semana', 'comidas', 'recetas', 'checkin', 'progreso', 'mensajes', 'equipo', 'aprende', 'protocolos', 'perfil'];
  check(MANUAL.every((c) => !c.ir || pestanas.includes(c.ir)) && fichas.every(({ f }) => !f.ir || pestanas.includes(f.ir)), '«Ir allí», solo a pestañas que existen');
  check(iluFicha(MANUAL[2], MANUAL[2].fichas[1]) === 'man-sesion-apuntar' && capturaFicha(MANUAL[2], MANUAL[2].fichas[1]) === 'manual-cap-sesion-apuntar', 'los nombres de su ilustración y de su captura');
  const md = leer('arte/prompts/manual-imagenes-prompts.md');
  const enPrompts = new Set([...md.matchAll(/\*\*(man-[a-z0-9-]+)\*\*/g)].map((m) => m[1]));
  // (las de reserva, sin prompt propio: el capítulo del iPhone usa las 16 de «Tu iPhone y tu reloj» y unas pocas fichas, las
  // que ya tenían una ilustración que les va: la de la cámara lenta, la del check-in hablando, la de escuchar…)
  const conReserva = new Set(['sesion-aproximacion', 'sesion-sinred', 'tecnica-lenta', 'checkin-igual', 'checkin-hablar', 'aprende-escuchar']);
  const faltan = fichas.filter(({ c, f }) => c.id !== 'iphone' && !conReserva.has(`${c.id}-${f.id}`) && !enPrompts.has(iluFicha(c, f)));
  check(MANUAL.every((c) => enPrompts.has(`man-${c.id}`)) && enPrompts.has('man-portada') && !faltan.length,
    `cada portada y cada ficha con su prompt en el archivo que tiene Pelayo${faltan.length ? `: falta ${iluFicha(faltan[0].c, faltan[0].f)}` : ''}`);
  const sobran = [...enPrompts].filter((id) => id !== 'man-portada' && !MANUAL.some((c) => `man-${c.id}` === id) && !fichas.some(({ c, f }) => iluFicha(c, f) === id));
  check(!sobran.length, `y ningún prompt sin su sitio${sobran.length ? `: ${sobran[0]}` : ''}`);
}

console.log('\nA quién le sale');
{
  const atleta = manualDe({ app: false, propio: false, entreno: true, comida: false, equipo: false });
  check(!atleta.some((c) => c.id === 'iphone') && !atleta.some((c) => c.id === 'comida') && !atleta.some((c) => c.id === 'equipo') && atleta.some((c) => c.id === 'mensajes'),
    'en el navegador, sin nutrición ni equipo: sin el capítulo del iPhone, de la comida ni del equipo; con Mensajes');
  const app = manualDe({ app: true, propio: false, entreno: true, comida: true, equipo: true });
  check(app.some((c) => c.id === 'iphone') && app.some((c) => c.id === 'comida') && app.some((c) => c.id === 'equipo') && app.find((c) => c.id === 'checkin').fichas.some((f) => f.id === 'hablar'),
    'en la app de iPhone, con todo: el capítulo del iPhone, la comida, el equipo y contestar hablando');
  const propio = manualDe({ app: true, propio: true, entreno: true });
  check(!propio.some((c) => c.id === 'mensajes') && !(propio.find((c) => c.id === 'tecnica')?.fichas || []).some((f) => f.id === 'enviar'), 'quien va por su cuenta: sin Mensajes ni «Enviarlo a tu coach»');
  const comida = manualDe({ app: false, entreno: false, comida: true });
  check(!comida.some((c) => c.id === 'sesion') && !comida.some((c) => c.id === 'semana') && comida.some((c) => c.id === 'comida'), 'solo con nutrición: sin entrenar ni la semana');
  check(manualDe({ todo: true }).reduce((n, c) => n + c.fichas.length, 0) === MANUAL.reduce((n, c) => n + c.fichas.length, 0), 'el coach (su vista previa), todo');
  check(sale({ si: 'app' }, {}) === false && sale({}, {}) === true, 'sin «si», a todos');
  // (15/12/2026) quien va por su cuenta: sin «tu coach» y sin lo que envía vídeos o archivos
  const { MANUAL_SIN_COACH } = await import('../web/src/logica/manual.js');
  const todoElTexto = MANUAL.flatMap((c) => [c.entrada, ...c.fichas.flatMap((f) => f.pasos)]).join('\n');
  check(MANUAL_SIN_COACH.every(([a]) => todoElTexto.includes(a)), 'cada frase que se cambia para FBE Esencial sigue en el manual');
  const esencial = manualDe({ app: true, app104: true, propio: true, entreno: true, comida: true, equipo: true });
  const visto = esencial.flatMap((c) => [c.titulo, c.entrada, ...c.fichas.flatMap((f) => [f.titulo, ...f.pasos])]).join('\n');
  check(!/tu coach/i.test(visto) && !esencial.some((c) => c.id === 'tecnica') && !esencial.find((c) => c.id === 'iphone').fichas.some((f) => f.id === 'grabar' || f.id === 'compartir'),
    `quien va por su cuenta: ni rastro de «tu coach», ni los vídeos de técnica, ni grabar con el iPhone bloqueado, ni compartir desde Fotos${/tu coach/i.test(visto) ? `: ${visto.split('\n').find((l) => /tu coach/i.test(l))}` : ''}`);
  check(/Tus datos los ves tú y Pelayo\./.test(visto) && manualDe({ app: true, entreno: true }).some((c) => c.id === 'tecnica'), 'con sus frases; y a los de la asesoría, todo como siempre');
  // (1.0.4) lo que llega con la app 1.0.4: solo a quien la tiene
  const nuevas = ['carrera-reloj', 'zonas', 'musica', 'compartir'];
  const ip = (q) => manualDe(q).find((c) => c.id === 'iphone')?.fichas.map((f) => f.id) || [];
  check(nuevas.every((id) => ip({ app: true, app104: true }).includes(id)) && !nuevas.some((id) => ip({ app: true }).includes(id)),
    'las fichas de la 1.0.4 (la carrera al reloj, las zonas, Apple Music y compartir desde Fotos), solo con esa app');
  const f = MANUAL.find((c) => c.id === 'iphone').fichas.filter((x) => nuevas.includes(x.id));
  check(f.every((x) => x.ilu?.startsWith('nat-') && IMAGENES[x.ilu] && IMAGENES[x.res]) && IMAGENES['nat-menopausia'], 'cada una con su ilustración nueva (nat-*, llegadas el 15/12), y la de la menopausia para Ajustes');
  check(/app104: !!pluginNativo\('FbeSalud'\)\?\.carreraReloj/.test(leer('web/src/ui/atleta/AtletaApp.jsx')), 'la app 1.0.4 se reconoce porque trae la carrera al reloj');
}

console.log('\nSi se ve y la dirección');
{
  check(MANUAL_PUBLICADO === true, 'publicado (visto bueno de Pelayo, 15/12/2026)');
  check(verManual({}) && verManual({ demo: true }), 'publicado: lo ven todos, también la demo sin ?previa');
  check(!verManual({ porSuCuenta: true }) && verManual({ porSuCuenta: true, esencial: true }) && verManual({ porSuCuenta: true, demo: true, previa: true }) && verManual({ porSuCuenta: true, coach: true }),
    'quien va por su cuenta, aún no (varias fichas hablan de «tu coach»); con sus frases aprobadas, sí; la demo con ?previa y el coach, siempre');
  check(/porSuCuenta: esPorSuCuenta\(atletaG\)/.test(leer('web/src/ui/atleta/AtletaApp.jsx')) && /porSuCuenta: suyo/.test(leer('web/src/ui/Ajustes.jsx')), 'la app y Ajustes se lo dicen');
  const oculto = { publicado: false };
  check(!verManual(oculto) && verManual({ ...oculto, coach: true }) && verManual({ ...oculto, demo: true, previa: true }) && !verManual({ ...oculto, demo: true }), 'oculto: solo el coach y la demo con ?previa=1');
  check(JSON.stringify(rutaManual('#manual')) === '{"cap":null,"ficha":null}' && rutaManual('manual/sesion/apuntar').ficha === 'apuntar' && rutaManual('#hoy') === null && rutaManual('manual/<x>') === null,
    'la dirección: #manual, #manual/<capítulo>/<ficha>; nada más');
  const fb = fichasParaBuscar({ todo: true });
  const g = buscarTodo('descanso', { manual: fb });
  check(g.some((x) => x.grupo === 'Manual de la app' && x.items.some((i) => i.tipo === 'manual' && i.id === 'sesion/descanso')), '«Buscar en la app» encuentra sus fichas (por el título y por los pasos)');
  check(buscarTodo('recámara', { manual: fb }).some((x) => x.grupo === 'Manual de la app'), 'también por lo que dicen sus pasos');
}

console.log('\nEnchufado');
{
  const app = leer('web/src/ui/atleta/AtletaApp.jsx'), aj = leer('web/src/ui/Ajustes.jsx'), bus = leer('web/src/ui/atleta/BuscadorTodo.jsx'), man = leer('web/src/ui/Manual.jsx');
  check(/import\('\.\.\/Manual\.jsx'\)/.test(app) && app.includes('const al = () => { const rm = rutaManual(location.hash); if (rm) setManualRuta(rm); };') && app.includes('if (rutaManual(h)) return;') && app.includes('manual={conManual ? quienManual : null}'), 'la app lo abre con #manual (Pantallas escucha la dirección; AtletaApp la deja pasar) y se lo pasa al buscador');
  check(aj.includes('titulo="Manual de la app"') && aj.includes('id="grupo-ayuda"') && aj.includes("location.hash = '#manual'"), 'en Ajustes, «Ayuda» → «Manual de la app» (si se ve)');
  check(bus.includes("location.hash = `#manual/${it.id}`") && bus.includes("import('../../logica/manual.js')"), 'el buscador abre la ficha; el texto del manual va en su trozo');
  check(man.includes('Vista previa: los atletas aún no lo ven.') && man.includes('Ir allí') && man.includes('imagenes-manual.json'), 'la hoja: su aviso de vista previa, «Ir allí» y su lista de capturas');
  check(leer('scripts/build.mjs').includes("'imagenes-manual.json'") && leer('web/src/main.jsx').includes("import './manual.css';"), 'la construcción publica sus imágenes; sus estilos, en su trozo');
}

console.log(`\n${ok} correctas, ${fallos} fallidas`);
if (fallos) process.exit(1);
