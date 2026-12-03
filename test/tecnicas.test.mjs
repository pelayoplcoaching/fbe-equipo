// (2/12/2026) Las técnicas de intensidad de las rutinas de hipertrofia y la superserie: cómo se leen de la nota del
// ejercicio y su ficha (textos aprobados por Pelayo el 2/12/2026).
import { readFileSync } from 'node:fs';
import { TECNICAS, tecnicaDe, tecnicaDeNota, tecnicasDe } from '../web/src/logica/tecnicas.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };

console.log('Las técnicas');
check(TECNICAS.length === 5 && TECNICAS.every((t) => t.nombre && t.texto.length > 60 && t.texto.endsWith('.') && t.imagen === `tecnica-${t.id}`), 'cinco, cada una con su nombre, su texto y su imagen (tecnica-*)');
{ // (3/12/2026) sus dibujos viajan con la sesión (datos/imagenes-trozos.json)
  const IT = JSON.parse(readFileSync(new URL('../web/src/datos/imagenes-trozos.json', import.meta.url), 'utf8'));
  check(TECNICAS.every((t) => IT[t.imagen]?.proporcion?.join(':') === '16:9'), 'y sus cinco dibujos, en la lista de la sesión');
}
check(TECNICAS.filter((t) => t.ultima).length === 4 && !tecnicaDe('superserie').ultima, 'cuatro van en la última serie; la superserie, no');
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

console.log(`\n${ok} correctas, ${fallos} fallidas`);
if (fallos) process.exit(1);
