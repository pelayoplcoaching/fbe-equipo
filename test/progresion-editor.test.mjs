// (4/12/2026, capítulo de sobrecarga progresiva, FBE Equipo, punto 17) Los avisos de progresión de «Antes de publicar»
// (frases aprobadas el 3/12/2026).
import { readFileSync } from 'node:fs';
import { avisosProgresion, SEMANAS_MINIMAS } from '../web/src/logica/progresion-editor.js';
import { revisarSemana } from '../web/src/logica/editor.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };

const EJ = {
  banca: { id: 'banca', nombre: 'Press banca', tipo: ['basico', 'multiarticular'] },
  senta: { id: 'senta', nombre: 'Sentadilla barra alta', tipo: ['basico', 'multiarticular'] },
  frontal: { id: 'frontal', nombre: 'Sentadilla frontal', tipo: ['basico', 'multiarticular'] },
  prensa: { id: 'prensa', nombre: 'Prensa de piernas', tipo: ['multiarticular'] },
  hack: { id: 'hack', nombre: 'Sentadilla hack', tipo: ['multiarticular'] },
  curl: { id: 'curl', nombre: 'Curl con mancuernas', tipo: ['aislamiento'] },
  plancha: { id: 'plancha', nombre: 'Plancha', tipo: ['aislamiento'], por_tiempo: true },
};
const S = [{ id: 's1', nombre: 'Pierna A' }];
const semana = (ids, extra = {}) => ({ s1: ids.map((id, i) => ({ id: `p${i}`, ejercicio_id: id, series: 3, descanso_seg: 120, ...(extra[id] || {}) })) });
const con = (ids, opciones = {}, extra = {}) => avisosProgresion({ sesiones: S, pautas: semana(ids, extra), ejercicios: EJ, ...opciones });
const claves = (a) => a.map((x) => x.clave).join(',');

console.log('Un ejercicio que se cambia pronto');
{
  const a = con(['senta', 'hack', 'curl'], { semanasAntes: [['senta', 'prensa', 'curl'], ['senta', 'prensa', 'curl']] });
  check(claves(a) === 'pronto' && a[0].texto === 'Prensa de piernas: lo cambias con menos de cuatro semanas.' && SEMANAS_MINIMAS === 4, 'llevaba dos semanas y se cambia por otro: avisa, con la frase aprobada');
  const cuatro = [['senta', 'prensa'], ['senta', 'prensa'], ['senta', 'prensa'], ['senta', 'prensa']];
  check(con(['senta', 'hack'], { semanasAntes: cuatro }).length === 0, 'con cuatro semanas seguidas, ya no');
  check(con(['senta', 'hack'], { semanasAntes: [['senta', 'prensa'], ['senta'], ['senta', 'prensa'], ['senta', 'prensa']] })[0]?.clave === 'pronto', 'cuentan las semanas seguidas hasta ahora, no las sueltas');
  check(con(['senta'], { semanasAntes: [['senta', 'prensa']] }).length === 0 && con(['senta', 'prensa'], { semanasAntes: [['senta', 'prensa']] }).length === 0, 'quitar uno sin poner otro, o dejarlo todo igual, no es cambiar');
  check(con(['senta', 'prensa', 'curl'], { semanasAntes: [['senta', 'prensa']] }).length === 0 && con(['senta', 'hack'], { semanasAntes: [] }).length === 0, 'añadir uno más no avisa; en la primera semana del bloque, tampoco');
}

console.log('Quien empieza, con los mismos básicos');
{
  const antes = [['senta', 'prensa'], ['senta', 'prensa'], ['senta', 'prensa'], ['senta', 'prensa']];
  const a = con(['frontal', 'prensa'], { semanasAntes: antes, experiencia: 'menos_1', atleta: 'Ana' });
  check(claves(a) === 'basicos' && a[0].texto === 'Ana está empezando: mejor los mismos básicos de tres a seis meses.', 'un básico por otro a quien lleva menos de un año, aunque llevara cuatro semanas');
  check(con(['frontal', 'prensa'], { semanasAntes: antes, experiencia: '1_3' }).length === 0 && con(['frontal', 'prensa'], { semanasAntes: antes }).length === 0, 'con más experiencia (o sin saberla), no');
  check(con(['senta', 'hack'], { semanasAntes: antes, experiencia: 'ninguna' }).length === 0, 'si lo que cambia no es un básico, tampoco');
  check(con(['frontal', 'prensa'], { semanasAntes: antes, experiencia: 'ninguna' })[0].texto === 'Está empezando: mejor los mismos básicos de tres a seis meses.', 'sin nombre, lo dice igual');
}

console.log('Ejercicio a ejercicio');
{
  const a = con(['curl', 'prensa', 'plancha'], {}, { curl: { series: 5 }, prensa: { series: 5 }, plancha: { series: 6 } });
  check(claves(a) === 'series-pequeno' && a[0].texto === 'Curl con mancuernas: cinco series o más en un ejercicio pequeño rinden poco.' && a[0].sesion === 'Pierna A' && a[0].pautaId === 'p0', 'cinco series o más en un ejercicio pequeño (no en uno grande ni en lo que va por tiempo)');
  check(con(['curl'], {}, { curl: { series: 4 } }).length === 0, 'con cuatro, no');
  const b = con(['banca', 'prensa'], {}, { banca: { descanso_seg: 45 }, prensa: { descanso_seg: 45 } });
  check(claves(b) === 'descanso-grande' && b[0].texto === 'Press banca: menos de un minuto de descanso en un ejercicio grande.', 'menos de un minuto de descanso en un básico');
  check(con(['banca'], {}, { banca: { descanso_seg: 60 } }).length === 0 && con(['banca'], {}, { banca: { descanso_seg: null } }).length === 0 && con(['banca'], {}, { banca: { descanso_seg: 0 } }).length === 0
    && con(['banca'], {}, { banca: { descanso_seg: 45, superserie: 'A' } }).length === 0, 'con un minuto, sin descanso puesto, sin descanso automático o en superserie, no');
}

console.log('En «Antes de publicar»');
{
  const a = revisarSemana({ sesiones: S, pautas: semana(['senta', 'hack', 'curl'], { curl: { series: 5, reps_min: 10, reps_max: 12 } }), nombres: { senta: 'Sentadilla barra alta', hack: 'Sentadilla hack', curl: 'Curl con mancuernas' }, ejercicios: EJ,
    semanasAntes: [['senta', 'prensa', 'curl']] });
  check(a.some((x) => x.texto === 'Prensa de piernas: lo cambias con menos de cuatro semanas.') && a.some((x) => x.texto === 'Curl con mancuernas: cinco series o más en un ejercicio pequeño rinden poco.'), 'salen con los demás');
  const ed = readFileSync(new URL('../web/src/ui/coach/Editor.jsx', import.meta.url), 'utf8');
  check(ed.includes('semanasAntes: bloque.es_plantilla ? [] : semanasAntesDe(w)'), 'el editor le pasa las semanas anteriores del bloque (en una plantilla, ninguna)');
}

console.log(`\n${ok} correctas, ${fallos} fallidas`);
if (fallos) process.exit(1);
