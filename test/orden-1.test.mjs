// (22/12/2026) Belleza 951-957, «la tanda de ordenar», bloque 1: el día uno (doc del proyecto «claude/propuesta-belleza-ordenar.md»).
// La tarjeta grande que no se desplaza por dentro, la portada del primer día en Fuerza, el camino desde la semana vacía y las tres
// recetas para empezar. Frases aprobadas por Pelayo.
import { readFileSync } from 'node:fs';
import { tresParaEmpezar, porCapitulos } from '../web/src/logica/recetario-equipo.js';
const leer = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
let ok = 0, mal = 0;
const check = (c, t) => { if (c) { ok++; console.log('  \u2713', t); } else { mal++; console.log('  \u2717', t); } };

console.log('La tarjeta grande (951)');
{
  const css = leer('web/src/estilos.css');
  check(/\.hero-dia \{\n  position: relative; overflow: hidden; overflow: clip; isolation: isolate;/.test(css), 'no se puede desplazar por dentro: overflow: clip (y hidden donde clip no se entiende)');
}

console.log('\nEl primer día en Fuerza (952 y 953)');
{
  const prog = leer('web/src/ui/atleta/Progreso.jsx');
  const frases = ['Tu progreso empieza con tu primera sesión', "['Con tu primera sesión', 'Tu 1RM estimado de cada ejercicio.']", "['A las dos semanas', 'La gráfica de tu fuerza y la de las toneladas que mueves.']", "['Con tu primer récord', 'Tu vitrina, con cada marca que superes.']",
    'Su progreso empieza con su primera sesión', "['Con su primera sesión', 'Su 1RM estimado de cada ejercicio.']", "['A las dos semanas', 'La gráfica de su fuerza y la de las toneladas que mueve.']", "['Con su primer récord', 'Su vitrina, con cada marca que supere.']"];
  check(frases.every((f) => prog.includes(f)), 'las frases, tal cual (las del atleta y las de quien mira a su atleta)');
  check(/\{!ejercicios\.length \? <div class="panel panel-pad"><PrimerDia esCoach=\{esCoach\} irA=\{irA\} \/><\/div> : \(/.test(prog) && !/titulo="Sin datos todavía"/.test(prog), 'sin ninguna serie, la portada en lugar del vacío');
  check(/semanasTon\.length <= 1 && ejercicios\.length > 0 && \(/.test(prog) && /if \(!datos\.ejercicios\.length && !ejercicios\.length\) return null;/.test(prog), 'y sin la silueta del tonelaje ni los marcos de la vitrina hasta la primera serie: una portada, no tres vacíos');
  check(/\{!esCoach && irA && <button class="btn btn-peq" onClick=\{\(\) => irA\('hoy'\)\}><Icono n="play" \/> Ir a tu sesión de hoy<\/button>\}/.test(prog), 'con el camino a la sesión de hoy (solo para el atleta)');
  const css = leer('web/src/progreso-visual.css');
  check(/\.pdia-silueta \{ display: block; width: 100%; height: auto; \}/.test(css) && /@media \(forced-colors: active\) \{ \.pdia-silueta/.test(css) && !/\.pdia[^{]*\{[^}]*(animation|transition)/.test(css), 'la silueta, a su proporción, con colores forzados y sin nada que se mueva');
}

console.log('\nLa semana vacía de quien va por su cuenta (954)');
{
  const sem = leer('web/src/ui/atleta/Semana.jsx');
  check(/export function Semana\(\{ programa, abrirSesion: abrirLaSesion, noLeidos = \[\], irA: irAPestana = null \}\)/.test(sem)
    && /esPorSuCuenta\(atleta\) && !propio && irAPestana \? <button type="button" class="btn btn-peq" onClick=\{\(\) => irAPestana\('hoy'\)\}>Ver qué falta<\/button> : null/.test(sem), '«Ver qué falta» lleva a Hoy; con coach (o viéndose como atleta), nada');
}

console.log('\nTres recetas para empezar (955)');
{
  const R = (id, capitulo) => ({ id, nombre: id, libro: { capitulo } });
  const lista = [R('a1', 'Desayunos'), R('a2', 'Desayunos'), R('b1', 'Comidas'), R('c1', 'Cenas'), R('d1', 'Para entrenar')];
  const caps = porCapitulos(lista).map((c) => c.bloques.flatMap((b) => b.recetas)[0].id);
  const tres = tresParaEmpezar(lista).map((r) => r.id);
  check(tres.length === 3 && tres.join() === caps.slice(0, 3).join(), 'la primera de cada uno de los tres primeros capítulos, en el orden del recetario');
  const pocas = tresParaEmpezar([R('a1', 'Desayunos'), R('a2', 'Desayunos'), R('a3', 'Desayunos'), R('a4', 'Desayunos')]);
  check(pocas.length === 3 && new Set(pocas.map((r) => r.id)).size === 3, 'con un solo capítulo, sus tres primeras (sin repetir)');
  check(tresParaEmpezar([R('x', 'Cenas')]).length === 1 && tresParaEmpezar([]).length === 0 && tresParaEmpezar().length === 0, 'con menos de tres, las que haya; sin recetas, nada');
  check(tresParaEmpezar(lista).map((r) => r.id).join() === tresParaEmpezar([...lista].reverse()).map((r) => r.id).join(), 'siempre las mismas para la misma lista');
  const rec = leer('web/src/ui/RecetarioEquipo.jsx');
  check(/const favVacio = !racion && !vistas\.length && elFiltro === 'favoritas' && !texto && !capitulo && !dietas\.length;/.test(rec)
    && /tresParaEmpezar\(noComo\.length \? sinLoQueNoCome\(mias, noComo\) : mias\)/.test(rec) && /<h2 id="cap-empezar">Tres para empezar<\/h2>/.test(rec), 'solo con «Favoritas» vacío y sin más filtros; nunca una receta con algo que no come');
}

console.log(`\n${ok} correctas, ${mal} fallidas`);
if (mal) process.exit(1);
