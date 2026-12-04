// (4/12/2026, capítulo de volumen, FBE Equipo, punto 15) Los cuatro avisos de volumen de «Antes de publicar» (frases
// aprobadas el 3/12/2026).
import { readFileSync } from 'node:fs';
import { avisosVolumen } from '../web/src/logica/volumen-editor.js';
import { revisarSemana } from '../web/src/logica/editor.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };

const EJ = {
  banca: { id: 'banca', nombre: 'Press banca', tipo: ['basico'], grupos_musculares: ['pectoral', 'triceps', 'deltoides'] },
  aperturas: { id: 'aperturas', nombre: 'Aperturas', tipo: ['aislamiento'], grupos_musculares: ['pectoral'] },
  curlf: { id: 'curlf', nombre: 'Curl femoral', tipo: ['aislamiento'], grupos_musculares: ['isquiotibiales'] },
  curl: { id: 'curl', nombre: 'Curl de bíceps', tipo: ['aislamiento'], grupos_musculares: ['biceps'] },
  remo: { id: 'remo', nombre: 'Remo', tipo: ['multiarticular'], grupos_musculares: ['espalda', 'biceps'] },
};
const P = (ejercicio_id, series) => ({ ejercicio_id, series });
const con = (pautas, extra = {}) => avisosVolumen({ pautas, ejercicios: EJ, nivel: 'intermedio', ...extra });
const claves = (a) => a.map((x) => `${x.clave}:${x.grupo}`).join(',');

console.log('Por encima del máximo de su nivel');
{
  const a = con([P('aperturas', 16)]);
  check(claves(a) === 'nivel:pectoral' && a[0].texto === 'Pectoral: 16 series, por encima de lo habitual para su nivel (8–15).' && a[0].sesion === '' && a[0].pautaId === null, 'pectoral con 16 en un intermedio (8–15)');
  check(con([P('aperturas', 15)]).length === 0 && con([P('aperturas', 16)], { nivel: 'avanzado' }).length === 0, 'en el máximo justo, no; con un nivel al que le cabe, tampoco');
  check(con([P('aperturas', 16)], { nivel: null }).length === 0, 'en una plantilla (sin nivel), sin aviso de nivel');
  check(con([P('aperturas', 3)]).length === 0, 'quedarse por debajo del mínimo no avisa');
}
{
  const a = con([P('aperturas', 16)], { objetivo: { pectoral: [10, 14] } });
  check(a[0].texto === 'Pectoral: 16 series, por encima del rango que le has puesto (10–14).' && con([P('aperturas', 16)], { objetivo: { pectoral: [10, 18] } }).length === 0, 'si le has puesto tú el rango, manda el tuyo (y lo dice)');
}
{
  // en los brazos, el rango es de series directas: 8 de remo dan 4 indirectas de bíceps y no cuentan para el máximo
  check(con([P('remo', 16), P('curl', 10)]).filter((x) => x.grupo === 'biceps').length === 0, 'bíceps: 10 directas y 8 que le llegan de remos, dentro (6–10)');
  const a = con([P('curl', 11)]);
  check(claves(a) === 'nivel:biceps' && a[0].texto === 'Bíceps: 11 series directas, por encima de lo habitual para su nivel (6–10).', 'bíceps con 11 directas');
}

console.log('Los dos límites fijos');
{
  const a = con([P('curlf', 16)], { nivel: 'avanzado' });
  check(claves(a) === 'isquios:isquiotibiales' && a[0].texto === 'Isquiotibiales: 16 series. Por encima de 15 suele costar recuperarse.', 'isquiotibiales por encima de 15 (una sola línea, no también la del nivel)');
  check(claves(con([P('curlf', 16)])) === 'isquios:isquiotibiales' && claves(con([P('curlf', 14)])) === 'nivel:isquiotibiales' && con([P('curlf', 15)], { nivel: 'avanzado' }).length === 0, 'con 14 en un intermedio, la del nivel; con 15 en un avanzado, nada');
  const b = con([P('aperturas', 31)], { nivel: null });
  check(claves(b) === 'treinta:pectoral' && b[0].texto === 'Pectoral: más de 30 series a la semana.' && claves(con([P('curlf', 31)])) === 'treinta:isquiotibiales', 'más de 30 en cualquier músculo, también en una plantilla');
}

console.log('Sube más de un 20 % de golpe');
{
  const a = con([P('aperturas', 13)], { anteriores: [P('aperturas', 10)] });
  check(claves(a) === 'sube:pectoral' && a[0].texto === 'Pectoral: sube un 30 % de golpe (de 10 a 13 series).', 'de 10 a 13');
  check(con([P('aperturas', 12)], { anteriores: [P('aperturas', 10)] }).length === 0, 'un 20 % justo, no');
  check(con([P('aperturas', 4)], { anteriores: [P('aperturas', 3)] }).length === 0 && con([P('aperturas', 5)], { anteriores: [P('aperturas', 4)] }).length === 0, 'una serie suelta o un músculo con muy pocas, no');
  check(con([P('aperturas', 13)], { anteriores: [P('aperturas', 10)], focoAnterior: 'descarga' }).length === 0 && con([P('aperturas', 13)], { anteriores: [P('aperturas', 10)], foco: 'evaluacion' }).length === 0, 'al volver de una descarga, no');
  check(con([P('aperturas', 13)]).length === 0 && con([P('aperturas', 13)], { anteriores: [P('curlf', 6)] }).length === 0, 'sin semana anterior, o si el músculo no estaba, no');
  const b = con([P('banca', 6), P('aperturas', 6)], { anteriores: [P('banca', 6), P('aperturas', 2)] });
  check(claves(b) === 'sube:pectoral' && b[0].texto === 'Pectoral: sube un 50 % de golpe (de 8 a 12 series).', 'cuenta el músculo entero, no un ejercicio');
  const c = con([P('aperturas', 20)], { anteriores: [P('aperturas', 10)] });
  check(claves(c) === 'nivel:pectoral,sube:pectoral', 'puede salir con la del nivel');
}

console.log('En «Antes de publicar»');
{
  const S = [{ id: 's1', nombre: 'Torso' }];
  const pautas = { s1: [{ id: 1, ejercicio_id: 'aperturas', series: 16, reps_min: 10, reps_max: 12 }] };
  const a = revisarSemana({ sesiones: S, pautas, nombres: { aperturas: 'Aperturas' }, ejercicios: EJ, nivelVolumen: 'intermedio' });
  check(a.some((x) => x.texto === 'Pectoral: 16 series, por encima de lo habitual para su nivel (8–15).'), 'salen con los demás');
  check(!revisarSemana({ sesiones: S, pautas, nombres: { aperturas: 'Aperturas' }, ejercicios: EJ }).some((x) => /por encima/.test(x.texto)), 'sin nivel (plantilla), no');
}
const ed = readFileSync(new URL('../web/src/ui/coach/Editor.jsx', import.meta.url), 'utf8');
check(ed.includes('nivelVolumen: nivelVol, volumenObjetivo: bloque.es_plantilla ? null : volumenObjetivo, focoAnterior: w.id === semana?.id ? anterior?.foco ?? null : null'), 'el editor pasa su nivel, sus rangos y el foco de la semana anterior');

console.log(`\n${ok} correctas, ${fallos} fallidas`);
if (fallos) process.exit(1);
