// Luz (9/12/2026): la entrada de la sección (tu día de luz con tus horas, el amanecer y la puesta de sol de hoy y lo que te toca
// ahora; lo que sabemos, lo que se dice revisado, cuándo consultar antes, sus preguntas y sus fuentes) y el protocolo 27, «Sol en
// la piel, sin quemarte», con el botón del índice UV de hoy (AEMET).
// Uso: node test/protocolos-luz.test.mjs
import { readFileSync } from 'node:fs';
import * as P from '../web/src/logica/protocolos.js';
import * as L from '../web/src/logica/luz.js';

let ok = 0, fallos = 0;
const check = (c, t) => { if (c) { ok++; console.log(`  ✓ ${t}`); } else { fallos++; console.log(`  ✗ ${t}`); } };
const lee = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const fuenteOk = (d) => /^10\.\d{4,}\//.test(d) || /^pmid:\d+$/.test(d) || /^https:\/\/www\.(nice\.org\.uk|epa\.gov|sanidad\.gob\.es|aemet\.es)\//.test(d);
const TROZOS = JSON.parse(lee('web/src/datos/imagenes-trozos.json'));

console.log('Los cuatro protocolos de luz');
const ids = P.protocolosDe('luz').map((p) => p.id);
check(ids.join() === 'luz-manana,sol-piel,luz-tarde,luz-baja' && P.resumenSeccion('luz') === '4 protocolos', 'en el orden del día: la mañana, el sol en la piel, la tarde y la noche (4 protocolos)');
const s = P.protocoloPorId('sol-piel');
check(s.pasos.length === 5 && s.preguntas.length === 8 && s.consulta && s.porque.length > 100 && s.img === 'protocolo-sol-piel', '«Sol en la piel, sin quemarte»: cinco pasos, ocho preguntas, cuándo consultar, por qué funciona y su portada');
check(s.corto.length <= 60 && s.frase.length <= 240 && s.selloPor.length <= 160 && s.sello === 'prometedora', 'su frase corta, su frase y su sello (prometedora: la vitamina D, bien probada; lo de vivir más, de observación)');
check(s.recordatorio.defecto === '13:30' && s.recordatorio.minutos === 0 && P.textoRecordatorio('13:30', s) === 'Recordatorio a las 13:30 (mira el índice UV)', 'su recordatorio, a la hora que elijas (13:30 si no), con «mira el índice UV»');
check(s.fuentes.length === 11 && s.fuentes.every(([, , d]) => fuenteOk(d)) && s.fuentes.filter(([c, q]) => P.tipoFuente(c, q) === 'consenso').length >= 4, 'sus 11 fuentes, con su DOI o su página oficial (NICE, EPA, Sanidad y AEMET, como recomendaciones)');
check(s.momento === 'sol' && P.MOMENTOS.sol[0] === 'De día, al sol' && s.dura === 'Sin ponerte rojo' && s.cifra[0] === '13 minutos' && s.cifra[2] === 'Rhodes 2010', 'su momento («De día, al sol»), cuánto (sin ponerte rojo) y su cifra (13 minutos, Rhodes 2010)');
check(!s.escuchar, 'sin vídeo ni pódcast por ahora');
check(/índice UV/.test(s.pasos[1]) && /sombra/.test(s.pasos[1]) && /rojo/.test(s.pasos[2]) && /cara y el cuello/.test(s.pasos[3]) && /dos horas/.test(s.pasos[4]), 'los pasos: unos minutos, el índice UV (o tu sombra), nunca hasta ponerte rojo, la cara protegida y el día largo al sol');
check(/fotosensibilidad/.test(s.consulta) && /lupus/.test(s.consulta) && /cáncer de piel/.test(s.consulta), 'consulta antes: cáncer de piel o lunares, enfermedades que empeoran con el sol y medicación que da fotosensibilidad');
check(s.preguntas.some(([q, r]) => /solárium/.test(q) && /melanoma/.test(r)) && s.preguntas.some(([q, r]) => /cristal/.test(q) && /UVB/.test(r)) && s.preguntas.some(([q, r]) => /crema/.test(q) && /suele mantener su vitamina D/.test(r)), 'sus preguntas: el solárium, tras el cristal y la crema');
const ap = s.apoyo;
check(ap.pasos[1].map(([id]) => id).join() === 'protocolo-sol-sombra-larga,protocolo-sol-sombra-corta' && ap.pasos[4] === 'protocolo-sol-monte' && ap.preguntas[2] === 'protocolo-sol-cristal', 'sus ilustraciones de apoyo: la pareja de sombras (larga y corta), el día largo al sol y tras el cristal');
check(['protocolo-sol-piel', 'protocolo-sol-monte', 'protocolo-sol-cristal'].every((k) => TROZOS[k]?.proporcion.join() === '16,9') && ['protocolo-sol-sombra-larga', 'protocolo-sol-sombra-corta'].every((k) => TROZOS[k]?.proporcion.join() === '1,1'),
  'y sus cinco imágenes: la portada, el monte y el cristal apaisadas; la pareja de sombras, cuadrada');
check(P.siguienteProtocolo(P.protocoloPorId('luz-manana')).id === 'sol-piel' && P.anteriorProtocolo(s).id === 'luz-manana', 'va entre la luz de la mañana y la de la tarde');

console.log('\nTu día de luz');
const base = { levantar: '07:00', acostar: '23:30', amanecer: '08:27', atardecer: '17:51' };
const d = L.diaDeLuz({ ...base, ahora: '12:40' });
check(d.tramos.map((t) => `${t.id} ${t.desde}-${t.hasta}`).join(' | ') === 'primera 07:00-08:00 | dia 08:00-20:30 | baja 20:30-23:30 | dormir 23:30-07:00', 'cuatro tramos: tu primera hora, de día, tus últimas horas (las tres antes de acostarte) y a dormir');
check(Math.abs(d.tramos.reduce((t, x) => t + x.parte, 0) - 1) < 1e-9 && d.tramos.map((t) => t.protocolos.join('+')).join() === 'luz-manana,sol-piel+luz-tarde,luz-baja,', 'que suman el día entero, y cada uno lleva a sus protocolos');
check(d.deAhora.id === 'dia' && d.deAhora.texto === 'Luz de día: si puedes, sal un rato.', 'a las 12:40, «Luz de día: si puedes, sal un rato»');
check(d.tramos[0].texto === 'Hoy amanece a las 08:27: enciende las luces y sal en cuanto haya luz.' && d.tramos[1].texto.endsWith('Hoy se pone el sol a las 17:51: antes, unos minutos fuera.'), 'si te levantas antes de que amanezca, a qué hora sale el sol; y a qué hora se pone');
check(L.diaDeLuz({ ...base, amanecer: '06:45' }).tramos[0].texto === 'Luz fuerte: sal fuera.', 'si ya ha amanecido al levantarte: «Luz fuerte: sal fuera»');
const ahora = (h, o = {}) => L.diaDeLuz({ ...base, ...o, ahora: h }).deAhora;
check(ahora('07:30').texto === 'Tu primera hora: enciende las luces y sal en cuanto haya luz.' && ahora('07:30', { amanecer: '06:45' }).texto === 'Tu primera hora: luz fuerte, sal fuera.', 'lo que te toca en tu primera hora: de noche aún, enciende las luces; con sol, sal fuera');
check(ahora('08:10').texto === 'Hoy amanece a las 08:27: enciende las luces y sal en cuanto haya luz.' && ahora('18:30').texto === 'Ya es de noche: a las 20:30, baja las luces.', 'de día, antes de que salga el sol o después de que se ponga, lo que toca');
check(ahora('21:00').texto === 'Luz baja: apaga la del techo y deja las pantallas.' && ahora('02:00').texto === 'A dormir: a oscuras.' && ahora('23:30').id === 'dormir', 'tus últimas horas y a dormir');
const tarde = L.diaDeLuz({ levantar: '08:00', acostar: '00:30', amanecer: '06:45', atardecer: '21:40', ahora: '00:10' });
check(tarde.tramos[2].desde === '21:30' && tarde.tramos[2].hasta === '00:30' && tarde.deAhora.id === 'baja' && tarde.tramos[1].texto.includes('21:40'), 'si te acuestas pasada la medianoche, cuenta para el día que empieza');
check(Math.abs(d.amanecer - 87 / 1440) < 1e-9 && Math.abs(d.atardecer - 651 / 1440) < 1e-9 && Math.abs(d.ahora - 340 / 1440) < 1e-9, 'el amanecer, la puesta de sol y ahora, en su sitio de la línea (desde que te levantas)');
check(L.diaDeLuz({ levantar: '7:00', acostar: '23:30' }) === null && L.diaDeLuz({ levantar: '07:00', acostar: '07:00' }) === null && L.horaValida('23:30') && !L.horaValida('24:00'), 'con una hora que no vale, o las dos iguales, nada');
check(L.HORAS_LUZ.levantar === '07:00' && L.HORAS_LUZ.acostar === '23:30', 'de entrada, a las 7:00 y a las 23:30');
check(L.FUENTES_DIA[0][2] === '10.1371/journal.pbio.3001571', 'las horas, las del consenso de expertos (Brown 2022)');

console.log('\nLo que sabemos, lo que se dice y las preguntas');
check(L.SABEMOS_LUZ.length === 6 && L.SABEMOS_LUZ.map((x) => x.sello).join() === 'prometedora,prometedora,prometedora,solida,solida,solida', 'seis tarjetas: tres prometedoras (observación y un experimento) y tres sólidas');
check(L.SABEMOS_LUZ.every((x) => x.fuentes.length && x.fuentes.every(([, , f]) => fuenteOk(f)) && TROZOS[x.img]?.proporcion.join() === '16,9'), 'cada una con su fuente y su ilustración');
check(/88\.905/.test(L.SABEMOS_LUZ[0].texto) && /86\.772/.test(L.SABEMOS_LUZ[1].texto) && /100 lux/.test(L.SABEMOS_LUZ[2].texto) && /19 ensayos/.test(L.SABEMOS_LUZ[3].texto) && /1\.621/.test(L.SABEMOS_LUZ[5].texto), 'con sus cifras (88.905 y 86.772 personas, 100 lux, 19 ensayos, 1.621 adultos)');
check(L.DICHOS_LUZ.length === 10 && L.DICHOS_LUZ.every(([t, v, pq, f]) => /^«.+»$/.test(t) && L.VEREDICTOS_LUZ[v] && pq.length > 20 && L.fuentesDichoLuz(f).length && L.fuentesDichoLuz(f).every(([, , x]) => fuenteOk(x))), 'diez dichos, cada uno con su veredicto, su porqué y su fuente');
check(L.DICHOS_LUZ.filter(([, v]) => v === 'falso').length === 5 && L.DICHOS_LUZ.find(([t]) => /crema/.test(t))[1] === 'vida' && L.DICHOS_LUZ.find(([t]) => /gafas/.test(t))[1] === 'pruebas' && L.DICHOS_LUZ.find(([t]) => /luz roja/.test(t))[1] === 'matiz',
  'cinco falsos; la crema, «Falso en la vida real»; las gafas, «Sin pruebas claras»; la luz roja, «Con matiz»');
check(L.DICHOS_LUZ.find(([t]) => /luz roja/.test(t))[2].includes('ha dañado la retina') && L.fuentesDichoLuz(L.DICHOS_LUZ.find(([t]) => /luz roja/.test(t))[3]).length === 4, 'la luz roja: usos médicos concretos, estudios pequeños y el riesgo para la retina (cuatro fuentes)');
check(L.CONSULTAR_LUZ.length === 6 && /bipolar/.test(L.CONSULTAR_LUZ[0]) && L.CONSULTAR_LUZ.some((t) => /fotosensibilidad/.test(t)) && L.CONSULTAR_LUZ.some((t) => /turnos/.test(t)), 'cuándo consultar antes: seis casos (trastorno bipolar, los ojos, la medicación, la piel, el lupus y los turnos)');
check(L.PREGUNTAS_LUZ.length === 6 && L.PREGUNTAS_LUZ[0][2]?.[1] === 'luz-manana' && L.PREGUNTAS_LUZ.some(([q, r]) => /luz roja/.test(q) && /láseres/.test(r)), 'seis preguntas: por cuál empiezo (la luz de la mañana), comprar algo, la lámpara, la luz roja, los turnos y el invierno');
check(L.ESCUCHAR_LUZ.length === 4 && L.ESCUCHAR_LUZ.filter(([, , , t]) => t === 'podcast').length === 3 && new Set(L.ESCUCHAR_LUZ.map(([, , u]) => u)).size === 4, 'para escuchar: los tres pódcast y el vídeo de los protocolos de luz, sin repetir');
check(L.FUENTES_LUZ.length === 21 && new Set(L.FUENTES_LUZ.map(([, , f]) => f)).size === 21 && L.FUENTES_LUZ.every(([, , f]) => fuenteOk(f)), 'las 21 fuentes de la entrada, sin repetir');
check(L.AEMET_UV === 'https://www.aemet.es/es/eltiempo/prediccion/radiacionuv', 'el índice UV de hoy, en la predicción de AEMET');
check(TROZOS['luz-dichos']?.proporcion.join() === '16,9', 'y la ilustración de «Lo que se dice»');
const visible = JSON.stringify([L.ENTRADA_LUZ, L.TRAMOS_LUZ, L.SABEMOS_LUZ, L.DICHOS_LUZ, L.CONSULTAR_LUZ, L.PREGUNTAS_LUZ, s]);
check(!/(el|del) libro|ratones|ratas|animales|episodio|huberman|nippard|philips|lumie/i.test(visible), 'sin el libro, sin datos de animales, sin episodios y sin marcas');

console.log('\nEn la app');
const pr = lee('web/src/ui/Protocolos.jsx'), ent = lee('web/src/ui/LuzEntrada.jsx');
check(/import \{ EntradaLuz, BotonUV \} from '\.\/LuzEntrada\.jsx'/.test(pr) && /sec\.id === 'luz'/.test(pr) && /<EntradaLuz alIr=\{alIr\} datos=\{datos\.datos\}>/.test(pr), 'la sección Luz abre con su entrada, y sus protocolos justo después');
check(/p\.id === 'sol-piel' && <BotonUV \/>/.test(pr) && /href=\{AEMET_UV\} target="_blank" rel="noopener noreferrer"/.test(ent), 'en la ficha de «Sol en la piel», el botón del índice UV de hoy (se abre fuera)');
check(/horaDePregunta\(aviso, p\)/.test(ent) && /de\('luz-baja'\) \|\| de\('horario-sueno'\)/.test(ent) && /'fbe-luz-horas'/.test(ent), 'las horas: de tus protocolos (levantarte y acostarte) o las tuyas, solo en el móvil');
check(/setInterval\(\(\) => setReloj\(partesMadrid\(\)\), 60000\)/.test(ent) && /clearInterval/.test(ent) && /aria-hidden="true"/.test(ent) && /aria-current=/.test(ent), 'lo de ahora se pone al día cada minuto; la línea es dibujo y la lista dice lo mismo');
check(/m !== 'manana' && m !== 'tarde' && MOMENTOS\[m\]/.test(pr), 'el momento de cada protocolo, con su icono (el sol, en el de la piel)');
const css = lee('web/src/protocolos.css');
const bloque = css.slice(css.lastIndexOf('/*', css.indexOf('(9/12/2026) Luz:')));
check(bloque.length > 1000 && /\.luz-barra/.test(bloque) && /\.mov-consejo:not\(#n\)\[data-v="vida"\]/.test(bloque) && /\[data-v="pruebas"\]/.test(bloque) && /\[data-m="sol"\]/.test(bloque), 'sus estilos: la línea del día, los dichos nuevos y el momento al sol');
check(!/@keyframes/.test(bloque) && /prefers-reduced-motion: no-preference/.test(bloque) && !/[^\x00-\x7f]/.test(bloque.replace(/\/\*[\s\S]*?\*\//g, '')), 'nada se mueve solo y sin caracteres raros');

console.log(`\n${ok} correctas, ${fallos} fallidas`);
if (fallos) process.exit(1);
