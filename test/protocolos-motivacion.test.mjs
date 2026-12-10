// Motivación y concentración (9/12/2026): la entrada de la sección (cómo se aprende algo difícil en cinco pasos; lo que
// sabemos, lo que se dice revisado, sus preguntas, cuándo consultar antes, para escuchar y sus fuentes) y sus dos protocolos,
// el 28, «Un bloque de concentración», y el 29, «Meta, obstáculo y plan», con su plan por escrito (solo en el móvil).
// Uso: node test/protocolos-motivacion.test.mjs
import { readFileSync } from 'node:fs';
import * as P from '../web/src/logica/protocolos.js';
import * as M from '../web/src/logica/motivacion.js';

let ok = 0, fallos = 0;
const check = (c, t) => { if (c) { ok++; console.log(`  ✓ ${t}`); } else { fallos++; console.log(`  ✗ ${t}`); } };
const lee = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const fuenteOk = (d) => /^10\.\d{4,}\//.test(d) || /^pmid:\d+$/.test(d) || /^https:\/\/www\.aesan\.gob\.es\//.test(d);
const TROZOS = JSON.parse(lee('web/src/datos/imagenes-trozos.json'));
const hayImg = (k) => !!TROZOS[k];

console.log('La sección y sus dos protocolos');
const sec = P.SECCIONES_PROTOCOLOS.find((s) => s.id === 'motivacion');
check(sec.titulo === 'Motivación y concentración' && sec.frase === 'Concentrarte y cumplir lo que te propones' && sec.img === 'protocolos-motivacion', 'se llama «Motivación y concentración» («Concentrarte y cumplir lo que te propones»), con su portada de siempre');
check(P.protocolosDe('motivacion').map((p) => p.id).join() === 'concentracion,meta-plan' && P.resumenSeccion('motivacion') === '2 protocolos', 'dos protocolos: el bloque de concentración y meta, obstáculo y plan');

console.log('\n28 · Un bloque de concentración');
const c = P.protocoloPorId('concentracion');
check(c.pasos.length === 5 && c.preguntas.length === 8 && c.consulta && c.porque.length > 100 && c.img === 'protocolo-concentracion', 'cinco pasos, ocho preguntas, cuándo consultar, por qué funciona y su portada');
check(c.corto.length <= 60 && c.frase.length <= 240 && c.selloPor.length <= 160 && c.sello === 'prometedora', 'su frase corta, su frase y su sello (prometedora: ponerte a prueba, muy probado; el móvil y moverte antes, efecto pequeño)');
check(c.recordatorio.defecto === '09:00' && c.recordatorio.minutos === -10 && P.horaRecordatorio('09:00', c) === '08:50' && P.textoRecordatorio('08:50', c) === 'Recordatorio a las 08:50 (diez minutos antes, para prepararte)',
  'su recordatorio, diez minutos antes de empezar tu bloque (a las 8:50 si empiezas a las 9:00)');
check(/una sola tarea/.test(c.pasos[0]) && /móvil/.test(c.pasos[1]) && /avisos/.test(c.pasos[1]) && /muévete antes/.test(c.pasos[2]) && /vuelve/.test(c.pasos[3]) && /de memoria/.test(c.pasos[4]),
  'los pasos: una sola tarea, el móvil fuera y sin avisos, moverte antes, volver al distraerte y ponerte a prueba de memoria');
check(c.momento === 'trabajo' && P.MOMENTOS.trabajo[0] === 'Cuando trabajas o estudias' && c.dura === 'Media hora o más' && c.cifra[0] === 'Un aviso' && c.cifra[2] === 'Stothart 2015',
  'su momento («Cuando trabajas o estudias»), cuánto (media hora o más) y su cifra (un aviso, Stothart 2015)');
check(c.escuchar?.length === 1 && /KyIo6GbctGM/.test(c.escuchar[0][2]) && c.escuchar[0][3] === 'video', 'el vídeo de Pelayo del ejercicio y el cerebro');
check(c.fuentes.length === 7 && c.fuentes.every(([, , d]) => fuenteOk(d)) && ['10.1037/xhp0000100', '10.1177/1529100612453266', '10.1016/j.brainres.2012.02.068'].every((d) => c.fuentes.some(([, , x]) => x === d)),
  'sus siete fuentes, con su DOI (los avisos, ponerte a prueba y el ejercicio antes, entre ellas)');
check(/TDAH/.test(c.consulta) && /roncas/.test(c.consulta), 'consulta antes: si te cuesta siempre, si roncas o la medicación para el TDAH, la ansiedad o el sueño');
check(c.apoyo.pasos[1].map(([id]) => id).join() === 'protocolo-concentracion-movil-cerca,protocolo-concentracion-movil-fuera' && c.apoyo.pasos[2] === 'protocolo-concentracion-mover' && c.apoyo.pasos[4] === 'protocolo-concentracion-prueba',
  'sus ilustraciones de apoyo: la pareja del móvil (a mano y fuera), moverte antes y ponerte a prueba');

console.log('\n29 · Meta, obstáculo y plan');
const m = P.protocoloPorId('meta-plan');
check(m.pasos.length === 5 && m.preguntas.length === 8 && m.consulta && m.porque.length > 100 && m.img === 'protocolo-meta-plan', 'cinco pasos, ocho preguntas, cuándo consultar, por qué funciona y su portada');
check(m.corto.length <= 60 && m.frase.length <= 240 && m.selloPor.length <= 160 && m.sello === 'solida', 'su frase corta, su frase y su sello (sólida: muchos estudios)');
check(m.semanal === 1 && m.recordatorio.dias.join() === '1' && m.recordatorio.minutos === 0 && P.textoRecordatorio('09:00', m).includes('repasa tu plan'), 'una vez a la semana, el lunes, para repasar tu plan');
check(/deseo/i.test(m.pasos[0]) && /Lo mejor/.test(m.pasos[1]) && /te frena/.test(m.pasos[2]) && /Si pasa esto, haré esto/.test(m.pasos[3]) && /Tu plan de entrenamiento no cambia/.test(m.pasos[4]),
  'los pasos: tu deseo, lo mejor de conseguirlo, lo que te frena, el plan «si pasa esto, haré esto» y repasarlo (sin cambiar tu plan de entrenamiento)');
check(m.momento === 'unasemana' && P.MOMENTOS.unasemana[0] === 'Una vez a la semana' && m.dura === 'Cinco minutos' && m.cifra[0] === '94 estudios', 'su momento («Una vez a la semana»), cinco minutos y su cifra (94 estudios)');
check(!m.escuchar, 'sin vídeo ni pódcast por ahora');
check(m.fuentes.length === 8 && m.fuentes.every(([, , d]) => fuenteOk(d)) && ['10.1016/S0065-2601(06)38002-1', '10.1016/j.amepre.2008.09.021', '10.1037/a0018644'].every((d) => m.fuentes.some(([, , x]) => x === d)),
  'sus ocho fuentes (el metaanálisis de 94 estudios y los dos ensayos de ejercicio y de fruta y verdura, entre ellas)');
check(/024/.test(m.consulta) && /médico/.test(m.consulta), 'consulta antes: semanas sin ganas de nada, con tu médico; y el 024');
check(m.apoyo.pasos[2] === 'protocolo-meta-obstaculo' && m.apoyo.pasos[3].map(([id]) => id).join() === 'protocolo-meta-si,protocolo-meta-entonces' && m.apoyo.pasos[4] === 'protocolo-meta-libreta',
  'sus ilustraciones de apoyo: lo que te frena, la pareja (si pasa esto, haré esto) y la libreta');
check(m.preguntas.some(([q, r]) => /escribirlo/.test(q) && /solo en tu móvil/.test(r)), 'lo que escribes en la ficha se queda solo en tu móvil');

console.log('\nTu plan por escrito');
check(M.PLAN_HUECOS.map(([k]) => k).join() === 'deseo,resultado,obstaculo,plan' && M.PLAN_HUECOS.every(([, e, ej]) => e && ej), 'cuatro huecos, en el orden de los pasos, con su ejemplo');
check(M.clavePlan('a1') === 'fbe-meta-plan:a1' && M.clavePlan() === 'fbe-meta-plan', 'se guarda en el móvil, aparte para cada atleta');
check(M.planLimpio({ deseo: '  entrenar  ', plan: 'x'.repeat(500), otra: 'no', fecha: '2026-12-09' })?.deseo === 'entrenar' && M.planLimpio({ plan: 'x'.repeat(500) }).plan.length === 400
  && !('otra' in M.planLimpio({ deseo: 'a', otra: 'b' })) && M.planLimpio({ deseo: 'a', fecha: '2026-12-09' }).fecha === '2026-12-09',
  'lo guardado, limpio: solo los cuatro huecos, sin espacios de más y sin pasarse de largo, con su fecha');
check(M.planLimpio({ deseo: '   ' }) === null && M.planLimpio(null) === null && M.planLimpio('texto') === null && M.planLimpio({ deseo: 3 }) === null, 'sin nada escrito, nada que guardar');

console.log('\nLa entrada');
check(M.APRENDER.length === 5 && M.APRENDER.map(([id]) => id).join() === 'despierta,una,mas-alla,prueba,duerme', 'cómo se aprende algo difícil, en cinco pasos: despierta el cuerpo, una sola cosa, un poco más allá, ponte a prueba y duerme sobre ello');
check(M.APRENDER.flatMap(([, , , , ir]) => ir).every(([tipo, id, t]) => t && (tipo === 'seccion' ? P.SECCIONES_PROTOCOLOS.some((s) => s.id === id) : P.protocoloPorId(id)?.titulo === t)),
  'cada paso lleva a protocolos que ya existen, con su título de verdad');
check(M.SABEMOS_MOT.length === 6 && M.SABEMOS_MOT.map((x) => x.sello).join() === 'solida,prometedora,solida,prometedora,solida,prometedora', 'seis tarjetas: tres sólidas y tres prometedoras');
check(M.SABEMOS_MOT.every((x) => x.fuentes.length && x.fuentes.every(([, , f]) => fuenteOk(f)) && x.img.startsWith('mot-')), 'cada una con su fuente y su ilustración');
check(/79 estudios/.test(M.SABEMOS_MOT[1].texto) && /94 estudios/.test(M.SABEMOS_MOT[4].texto) && /66 días/.test(M.SABEMOS_MOT[5].texto) && /18 y 254/.test(M.SABEMOS_MOT[5].texto), 'con sus cifras (79 estudios, 94 estudios, 66 días, de 18 a 254)');
check(M.DICHOS_MOT.length === 10 && M.DICHOS_MOT.every(([t, v, pq, f]) => /^«.+»$/.test(t) && M.VEREDICTOS_MOT[v] && pq.length > 20 && M.fuentesDichoMot(f).length && M.fuentesDichoMot(f).every(([, , x]) => fuenteOk(x))), 'diez dichos, cada uno con su veredicto, su porqué y su fuente');
check(M.DICHOS_MOT.filter(([, v]) => v === 'falso').length === 3 && M.DICHOS_MOT.filter(([, v]) => v === 'nocompensa').map(([t]) => t).join().match(/nicotina.*TDAH/) && M.DICHOS_MOT.find(([t]) => /binaurales/.test(t))[1] === 'pruebas'
  && M.DICHOS_MOT.find(([t]) => /voluntad/.test(t))[1] === 'pruebas' && M.DICHOS_MOT.find(([t]) => /bebidas energéticas/.test(t))[1] === 'matiz', 'tres falsos; la nicotina y las pastillas, «No compensa»; los binaurales y la voluntad que se gasta, «Sin pruebas claras»; las bebidas energéticas, «Con matiz»');
check(M.VEREDICTOS_MOT.nocompensa[0] === 'No compensa' && M.VEREDICTOS_MOT.nocompensa[1] === 'alerta', '«No compensa», en rojo');
check(M.PREGUNTAS_MOT.length === 7 && M.PREGUNTAS_MOT[0][2].map(([, id]) => id).join() === 'concentracion,meta-plan' && M.PREGUNTAS_MOT.flatMap(([, , ir]) => ir || []).every(([, id]) => P.protocoloPorId(id)), 'siete preguntas; por cuál empiezo lleva a los dos protocolos');
check(M.PREGUNTAS_MOT.some(([q, r]) => /respiraciones rápidas/.test(q) && /perder el conocimiento/.test(r)) && M.PREGUNTAS_MOT.some(([q, r]) => /suplementos/.test(q) && /ictus/.test(r)), 'las respiraciones rápidas, no; los suplementos, no hacen falta');
check(M.CONSULTAR_MOT.length === 4 && M.CONSULTAR_MOT.some((t) => /apnea/.test(t)) && M.CONSULTAR_MOT.some((t) => /TDAH/.test(t)) && /médico/.test(M.CONSULTAR_ANIMO), 'cuándo consultar antes: la apnea, cuando cuesta siempre, la medicación, el corazón y el ánimo');
check(M.ESCUCHAR_MOT.length === 2 && M.ESCUCHAR_MOT.every(([, , u, t]) => /youtube\.com\/watch\?v=/.test(u) && t === 'video') && M.ESCUCHAR_MOT.some(([, , u]) => /jjDj1QubAMM/.test(u)), 'para escuchar: los vídeos de Pelayo del ejercicio y el cerebro y de la cafeína');
check(M.FUENTES_MOT.length === 29 && new Set(M.FUENTES_MOT.map(([, , f]) => f)).size === M.FUENTES_MOT.length && M.FUENTES_MOT.every(([, , f]) => fuenteOk(f)), `las ${M.FUENTES_MOT.length} fuentes de la entrada, sin repetir`);
const APAISADAS = ['mot-examen', 'mot-mover', 'mot-dormir', 'mot-aviso', 'mot-plan', 'mot-habito', 'mot-dichos', 'protocolo-concentracion', 'protocolo-concentracion-mover', 'protocolo-concentracion-prueba',
  'protocolo-meta-plan', 'protocolo-meta-obstaculo', 'protocolo-meta-libreta'];
const CUADRADAS = ['protocolo-concentracion-movil-cerca', 'protocolo-concentracion-movil-fuera', 'protocolo-meta-si', 'protocolo-meta-entonces'];
check(APAISADAS.every((k) => TROZOS[k]?.proporcion.join() === '16,9' && ['240', '720', '1080'].every((a) => TROZOS[k].archivos[a]?.startsWith('imagenes/protocolos/')))
  && CUADRADAS.every((k) => TROZOS[k]?.proporcion.join() === '1,1' && ['240', '480', '720'].every((a) => TROZOS[k].archivos[a]?.startsWith('imagenes/protocolos/'))),
  'sus 17 ilustraciones: 13 apaisadas (a 240, 720 y 1080) y las dos parejas, cuadradas (a 240, 480 y 720)');
const usadas = [...M.SABEMOS_MOT.map((x) => x.img), 'mot-dichos', ...[c, m].flatMap((p) => [p.img, ...Object.values(p.apoyo.pasos).flatMap((v) => (Array.isArray(v) ? v.map(([id]) => id) : [v]))])];
check(usadas.length === 17 && new Set(usadas).size === 17 && usadas.every((k) => APAISADAS.includes(k) || CUADRADAS.includes(k)), 'y cada una, en su sitio: las seis tarjetas, los dichos y las cinco de cada protocolo');
// lo que se lee en la app (las citas de las fuentes, con sus autores, aparte)
const textos = (p) => [p.titulo, p.corto, p.frase, p.selloPor, p.pasos, p.porque, p.preguntas, p.consulta, p.recordatorio, p.apoyo];
const visible = JSON.stringify([M.ENTRADA_MOT, M.APRENDER, M.SABEMOS_MOT.map((x) => [x.titulo, x.texto]), M.DICHOS_MOT.map(([t, , pq]) => [t, pq]), M.PREGUNTAS_MOT, M.CONSULTAR_MOT, M.CONSULTAR_ANIMO,
  M.PLAN_HUECOS, textos(c), textos(m)]);
check(!/(el|del) libro|ratones|ratas|monos|animales|episodio|huberman|nippard|ritalin|elvanse|adderall|vyvanse|modafinil|psilocib|mucuna|oettingen|gollwitzer|woop/i.test(visible), 'sin el libro, sin animales, sin episodios, sin marcas ni nombres de fármacos y sin nombres de expertos en los textos');

console.log('\nEn la app');
const pr = lee('web/src/ui/Protocolos.jsx'), ent = lee('web/src/ui/MotivacionEntrada.jsx');
check(/import \{ EntradaMotivacion, PlanEscrito \} from '\.\/MotivacionEntrada\.jsx'/.test(pr) && /sec\.id === 'motivacion'/.test(pr) && /<EntradaMotivacion alIr=\{alIr\}>/.test(pr), 'la sección abre con su entrada, y sus protocolos justo después');
check(/p\.id === 'meta-plan' && <PlanEscrito atletaId=\{atleta\?\.id \|\| null\} \/>/.test(pr), 'en la ficha de «Meta, obstáculo y plan», tu plan por escrito');
check(/localStorage\.setItem\(clave/.test(ent) && /localStorage\.removeItem\(clave\)/.test(ent) && !/api\.|backend|fetch\(/.test(ent.slice(ent.indexOf('export function PlanEscrito'))), 'tu plan se guarda solo en el móvil: no va a la base ni a ningún sitio');
check(/¿Borrarlo\?/.test(ent) && /Sí, borrar/.test(ent) && /aria-live="polite"/.test(ent) && /for=\{`mot-plan-\$\{k\}`\}/.test(ent), 'borrar pide confirmación; cada hueco con su etiqueta, y lo que pasa se anuncia');
check(/href=\{`tel:\$\{AYUDA\.dano\[1\]\}`\}/.test(ent), 'el 024, para llamar con un toque');
const css = lee('web/src/protocolos.css');
const bloque = css.slice(css.lastIndexOf('/*', css.indexOf('(9/12/2026) Motivacion y concentracion')));
check(bloque.length > 1000 && /\.mot-paso/.test(bloque) && /\.mov-consejo:not\(#n\)\[data-v="nocompensa"\]/.test(bloque) && /\[data-m="trabajo"\]/.test(bloque) && /\.mot-plan-in/.test(bloque), 'sus estilos: los cinco pasos, «No compensa», los momentos y tu plan');
check(!/@keyframes/.test(bloque) && /prefers-reduced-motion: no-preference/.test(bloque) && !/[^\x00-\x7f]/.test(bloque.replace(/\/\*[\s\S]*?\*\//g, '')), 'nada se mueve solo y sin caracteres raros');

console.log(`\n${ok} correctas, ${fallos} fallidas`);
if (fallos) process.exit(1);
