// (2/12/2026) Las técnicas de intensidad de las rutinas de hipertrofia y la superserie: cómo se leen de la nota del
// ejercicio y su ficha (textos aprobados por Pelayo el 2/12/2026).
import { readFileSync } from 'node:fs';
import { TECNICAS, tecnicaDe, tecnicaDeNota, tecnicasDe } from '../web/src/logica/tecnicas.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };

console.log('Las técnicas');
check(TECNICAS.length === 7 && TECNICAS.every((t) => t.nombre && t.texto.length > 60 && t.texto.endsWith('.') && t.imagen === `tecnica-${t.id}`), 'siete (con «Estiramiento con carga» y «Bajada lenta», del 3/12/2026), cada una con su nombre, su texto y su imagen (tecnica-*)');
{ // (3/12/2026) sus dibujos viajan con la sesión (datos/imagenes-trozos.json)
  const IT = JSON.parse(readFileSync(new URL('../web/src/datos/imagenes-trozos.json', import.meta.url), 'utf8'));
  check(TECNICAS.every((t) => IT[t.imagen]?.proporcion?.join(':') === '16:9'), 'y sus siete dibujos, en la lista de la sesión');
}
check(TECNICAS.filter((t) => t.ultima).length === 6 && !tecnicaDe('superserie').ultima, 'seis van en la última serie; la superserie, no');
check(tecnicaDeNota('Última serie: al fallo (RPE 10). Técnica (última serie): parciales en estiramiento. Alternativas: a o b.')?.id === 'parciales'
  && tecnicaDeNota('Técnica (última serie): myo-reps.')?.id === 'myo-reps' && tecnicaDeNota('Técnica (última serie): serie descendente.')?.id === 'serie-descendente'
  && tecnicaDeNota('Técnica (última serie): repeticiones con impulso.')?.id === 'impulso', 'se leen de la nota, como la escribe el SQL de las plantillas');
check(tecnicaDeNota('Una nota suya.') === null && tecnicaDeNota(null) === null && tecnicaDeNota('Técnica (última serie): superserie.') === null && tecnicaDeNota('Técnica (última serie): otra cosa.') === null,
  'sin técnica (o con una que no existe), nada');
check(tecnicasDe({ superserie: 'A', notas_coach: 'Técnica (última serie): myo-reps.' }).map((t) => t.id).join() === 'myo-reps,superserie'
  && tecnicasDe({ superserie: null, notas_coach: null }).length === 0 && tecnicasDe({ superserie: 'B' }).map((t) => t.id).join() === 'superserie', 'bajo el ejercicio: la técnica de su nota y, si va en superserie, la superserie');
// (las cuatro de la nota: las mismas palabras que la migración 118 quita en FBE Esencial)
const m118 = readFileSync(new URL('../supabase/migraciones/118_esencial_hipertrofia.sql', import.meta.url), 'utf8');
check(m118.includes('Técnica \\(última serie\\): [^.]*\\.'), 'la 118 quita en FBE Esencial esa misma frase de la nota');
const ses = readFileSync(new URL('../web/src/ui/atleta/Sesion.jsx', import.meta.url), 'utf8');
check(/tecnicasDe\(e\)/.test(ses) && /class="chip tec-chip"/.test(ses) && /fichaTec\.texto/.test(ses), 'en la sesión: el botón bajo el ejercicio y su ficha');

// (3/12/2026, capítulo de técnicas avanzadas) la nota que escribe el selector del editor es la misma que leen la sesión y la 118
const { notaDeTecnica, ponerTecnica, LINEA_ULTIMA } = await import('../web/src/logica/tecnicas.js');
check(TECNICAS.filter((t) => t.ultima).every((t) => tecnicaDeNota(notaDeTecnica(t.id))?.id === t.id) && notaDeTecnica('superserie') === '' && notaDeTecnica('nada') === ''
  && notaDeTecnica('estiramiento-carga') === 'Técnica (última serie): estiramiento con carga.', 'cada técnica, con su nota (la que la sesión sabe leer); la superserie no tiene');
check(ponerTecnica(null, 'parciales') === 'Técnica (última serie): parciales en estiramiento.' && ponerTecnica('Agarre ancho.', 'myo-reps') === 'Agarre ancho. Técnica (última serie): myo-reps.'
  && ponerTecnica('Agarre ancho. Técnica (última serie): myo-reps.', 'serie-descendente') === 'Agarre ancho. Técnica (última serie): serie descendente.'
  && ponerTecnica('Agarre ancho. Técnica (última serie): myo-reps.', null) === 'Agarre ancho.' && ponerTecnica('Técnica (última serie): myo-reps.', null) === null && ponerTecnica('', null) === null
  && ponerTecnica('Última serie: al fallo. Técnica (última serie): myo-reps. Alternativas: a o b.', 'parciales') === 'Última serie: al fallo. Alternativas: a o b. Técnica (última serie): parciales en estiramiento.',
  'poner, cambiar y quitar la técnica de una nota, sin tocar lo demás que haya escrito el coach');
check(LINEA_ULTIMA === 'Solo en la última serie de este músculo.' && /de 3 a 5 repeticiones más, sin descansar\. Una sola bajada/.test(tecnicaDe('serie-descendente').texto) && /4 o 5 medias repeticiones/.test(tecnicaDe('parciales').texto)
  && /jalones, remos, curl de bíceps y elevaciones laterales/.test(tecnicaDe('impulso').texto) && /15-20 segundos/.test(tecnicaDe('myo-reps').texto) && /Nunca bajo una barra/.test(tecnicaDe('estiramiento-carga').texto),
  'los textos, los aprobados el 3/12/2026 (las myo-reps, como estaban)');

console.log('\nEn la sesión');
const { kgDescendente, guiaTecnica, sinTecnicaHoy, LINEA_SIN_TECNICA } = await import('../web/src/logica/tecnicas.js');
check(kgDescendente(45) === 35 && kgDescendente(60) === 45 && kgDescendente(100) === 75 && kgDescendente(20) === 15 && kgDescendente(12) === 10 && kgDescendente(8) === 6
  && [45, 60, 100, 20, 80, 32.5].every((k) => kgDescendente(k) <= k * 0.8 + 1e-9 && kgDescendente(k) >= k * 0.7 - 1e-9) && kgDescendente(2) === null && kgDescendente(null) === null,
  'la bajada de la descendente: entre un 20 y un 30 % menos, redondeada (45 → 35, 60 → 45, 100 → 75)');
check(guiaTecnica('serie-descendente', { kg: 45 }) === 'Ahora, serie descendente: baja a 35 kg y haz de 3 a 5 más, sin descansar.' && guiaTecnica('serie-descendente', { kg: null }) === 'Ahora, serie descendente: quita un 20-30 % y haz de 3 a 5 más, sin descansar.'
  && guiaTecnica('myo-reps') === 'Myo-reps: respira 15-20 segundos y haz de 3 a 5 más. Hasta tres veces.' && guiaTecnica('parciales') === 'Ahora, 4 o 5 medias repeticiones desde abajo.'
  && guiaTecnica('estiramiento-carga') === 'Mantén el peso en la posición estirada 15 segundos.' && guiaTecnica('impulso') === null && guiaTecnica('bajada-lenta') === null && guiaTecnica('superserie') === null,
  'al acabar la última serie, lo que toca (las frases aprobadas); el impulso y la bajada lenta van dentro de la serie');
check(sinTecnicaHoy({ foco: 'descarga' }) && sinTecnicaHoy({ diaMalo: true }) && sinTecnicaHoy({ molestia: true }) && !sinTecnicaHoy({ foco: 'fuerza' }) && !sinTecnicaHoy() && LINEA_SIN_TECNICA === 'Hoy, sin la técnica: haz la serie normal.',
  'no toca en descarga, el día que llega mal ni con una molestia en esa zona');
check(/data-tecnica-hoy-no>\{LINEA_SIN_TECNICA\}/.test(ses) && /data-tecnica-guia><strong>\{tecGuia\}/.test(ses) && /diaMalo=\{consejo\?\.nivel === 'malo'\}/.test(ses), 'y la sesión lo enseña bajo el ejercicio');

console.log('\nAntes de publicar');
const { avisosTecnicas } = await import('../web/src/logica/tecnicas.js');
const { revisarSemana } = await import('../web/src/logica/editor.js');
const EJ = { s: { id: 's', nombre: 'Sentadilla', tipo: ['basico', 'multiarticular'], grupos_musculares: ['cuadriceps'] }, e: { id: 'e', nombre: 'Extensión de cuádriceps', tipo: ['aislamiento'], grupos_musculares: ['cuadriceps'] },
  p: { id: 'p', nombre: 'Prensa', tipo: ['multiarticular'], grupos_musculares: ['cuadriceps'] }, c: { id: 'c', nombre: 'Curl de bíceps', tipo: ['aislamiento'], grupos_musculares: ['biceps'] } };
const T = (id) => notaDeTecnica(id);
const SES = [{ id: 'a', nombre: 'Pierna' }, { id: 'b', nombre: 'Brazos' }];
const NG = { cuadriceps: 'Cuádriceps', biceps: 'Bíceps' };
let av = avisosTecnicas({ sesiones: SES, pautas: { a: [{ id: 1, ejercicio_id: 'e', notas_coach: T('serie-descendente') }], b: [{ id: 2, ejercicio_id: 'c', notas_coach: `Codos quietos. ${T('parciales')}` }] }, ejercicios: EJ, nombresGrupo: NG, experiencia: '1_3' });
check(av.length === 0, 'una técnica por músculo, en ejercicios pequeños y con más de un año: nada que decir');
av = avisosTecnicas({ sesiones: SES, pautas: { a: [{ id: 1, ejercicio_id: 's', notas_coach: T('myo-reps') }] }, ejercicios: EJ, nombresGrupo: NG });
check(av.length === 1 && av[0].clave === 'basico' && av[0].sesion === 'Pierna' && av[0].pautaId === 1 && av[0].texto === 'Sentadilla lleva myo-reps: en un básico con barra, mejor no.', 'una técnica en un básico con barra');
av = avisosTecnicas({ sesiones: SES, pautas: { a: [{ id: 1, ejercicio_id: 'e', notas_coach: T('serie-descendente') }, { id: 2, ejercicio_id: 'p', notas_coach: T('myo-reps') }], b: [{ id: 3, ejercicio_id: 'c', notas_coach: T('parciales') }] }, ejercicios: EJ, nombresGrupo: NG });
check(av.length === 1 && av[0].clave === 'dos' && av[0].texto === 'Dos técnicas para cuádriceps en esta sesión: con una basta.', 'dos técnicas para el mismo músculo en una sesión');
av = avisosTecnicas({ sesiones: SES, pautas: { b: [{ id: 3, ejercicio_id: 'c', notas_coach: T('parciales') }] }, ejercicios: EJ, nombresGrupo: NG, foco: 'descarga', experiencia: 'menos_1' });
check(av.map((x) => x.clave).join() === 'descarga,experiencia' && av[0].texto === 'Semana de descarga con técnicas pautadas: esta semana sobran.' && av[1].texto === 'Lleva menos de un año entrenando: las técnicas avanzadas aún no le aportan.',
  'técnicas en semana de descarga y en quien lleva menos de un año');
check(avisosTecnicas({ sesiones: SES, pautas: { b: [{ id: 3, ejercicio_id: 'c', notas_coach: 'Sin técnica.' }] }, ejercicios: EJ, foco: 'descarga', experiencia: 'ninguna' }).length === 0 && avisosTecnicas().length === 0, 'sin técnicas pautadas, ningún aviso');
const rs = revisarSemana({ sesiones: SES, pautas: { a: [{ id: 1, ejercicio_id: 's', series: 3, reps_min: 5, reps_max: 8, notas_coach: T('myo-reps') }], b: [{ id: 3, ejercicio_id: 'c', series: 3, reps_min: 10, reps_max: 15 }] },
  nombres: { s: 'Sentadilla', c: 'Curl de bíceps' }, ejercicios: EJ, nombresGrupo: NG });
check(rs.some((x) => /en un básico con barra, mejor no/.test(x.texto)), 'y salen en «Antes de publicar», con los demás avisos');
const ed = readFileSync(new URL('../web/src/ui/coach/Editor.jsx', import.meta.url), 'utf8');
check(/data-tecnica aria-label=\{`Técnica en la última serie de /.test(ed) && /ponerTecnica\(p\.notas_coach, e\.currentTarget\.value \|\| null\)/.test(ed) && /experiencia: cuestAtleta\.datos\?\.experiencia/.test(ed),
  'en el editor: el selector de técnica de cada ejercicio (escribe la nota) y su experiencia para los avisos');

console.log(`\n${ok} correctas, ${fallos} fallidas`);
if (fallos) process.exit(1);
