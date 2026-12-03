// Ficha inicial del coach (FBE Equipo, 3/12/2026): los avisos de arriba, las filas por apartados y las plantillas que
// encajan con su cuestionario (solo una sugerencia: la app no programa nada por su cuenta; el coach elige y asigna).
import { ZONAS_LESION, RESULTADO_COACH, nombre } from './cuestionario.js';
import { recomendar, rutinaDe } from './esencial-catalogo.js';
import { SEXOS, METODOS_GRASA, ENTRENA_AHORA, COMO_ENTRENO, DIAS, HORAS, BASICOS, TRABAJOS, HORARIOS, PASOS_DIA, SUENO, CALIDAD_SUENO, ESTRES,
  FAMILIA, TABACO, ALCOHOL, COMIDAS, SUPLEMENTOS, FORMA_COMER, DONDE_COME, COCINA, FUERA, PICOTEO, AGUA, edadDe, imcDe, coma } from './cuestionario-inicial.js';

// Los avisos de arriba de la ficha (lo que cambia la primera rutina o hay que hablar antes)
export function avisosFicha(c, { hoy } = {}) {
  if (!c) return [];
  const s = c.salud_extra || {};
  const i = c.inicial || {};
  const out = [];
  if (c.resultado && c.resultado !== 'sin_valoracion') out.push({ nivel: RESULTADO_COACH[c.resultado][1], texto: RESULTADO_COACH[c.resultado][0] });
  for (const l of c.lesiones || []) if (l.limita === 2) out.push({ nivel: 'aviso', texto: `Lesión que le limita mucho: ${nombre(ZONAS_LESION, l.zona).toLowerCase()}${l.nota ? ` (${l.nota})` : ''}` });
  if (s.familia_cv === 'si') out.push({ nivel: 'aviso', texto: 'Infarto o muerte súbita en su familia directa antes de los 55 (hombres) o 65 (mujeres)' });
  // (120) la tensión alta: en las fichas de los ejercicios grandes la app le dice que respire normal, sin aguantar el aire
  if ((c.otras || []).includes('tension_alta')) out.push({ nivel: 'info', texto: 'Tensión alta: en los ejercicios grandes, que respire normal, sin aguantar el aire (se lo recuerda su ficha)' });
  if (s.tabaco === 'si') out.push({ nivel: 'info', texto: 'Fuma o vapea' });
  if (i.sueno === 'menos_6') out.push({ nivel: 'info', texto: 'Duerme menos de 6 horas' });
  if (i.estres === 'mucho') out.push({ nivel: 'info', texto: 'Mucho estrés últimamente' });
  if (c.tca === true) out.push({ nivel: 'aviso', texto: 'Dice tener o haber tenido un trastorno de la conducta alimentaria' });
  const e = edadDe(i.nacimiento, hoy);
  if (e != null && e < 18) out.push({ nivel: 'aviso', texto: `Tiene ${e} años` });
  return out;
}

// «100 kg × 5», «Con goma × 8», «No lo hace»
export function textoSerie(x, clave) {
  if (!x) return null;
  if (x.no) return 'No lo hace';
  const kg = x.kg != null ? (clave === 'dominadas' ? (x.kg > 0 ? `+${coma(x.kg, 2)} kg` : 'Sin lastre') : `${coma(x.kg, 2)} kg`) : null;
  const partes = [x.goma ? 'Con goma' : null, kg].filter(Boolean).join(', ');
  return x.reps ? `${partes || '?'} × ${x.reps}` : partes || null;
}

// Para la recomendación del catálogo: lo que se sabe de sus gustos con el cuestionario completo
export function gustosParaRecomendar(c, { hoy } = {}) {
  const i = c?.inicial || {};
  const objetivos = Array.isArray(c?.objetivos) ? c.objetivos : c?.objetivo ? [c.objetivo] : [];
  const conBarra = ['sentadilla', 'banca', 'muerto'].some((k) => i.series?.[k]?.kg > 0);
  const e = edadDe(i.nacimiento, hoy);
  const dep = String(c?.otros_deportes || '');
  return {
    ahora: i.entrena_ahora === 'mas_6m' ? 'parado' : 'si',
    tecnica: conBarra ? 'si' : undefined,
    barra: conBarra ? 'si' : 'no',
    prioridad: objetivos[0] === 'fuerza' ? 'fuerza' : objetivos[0] === 'salud' ? 'salud' : 'equilibrado',
    otro: /corr|running|trail|marat/i.test(dep) ? 'correr' : dep.trim() ? 'deporte' : 'no',
    mayor: e != null && e >= 60 ? 'si' : 'no',
  };
}

// Dos o tres plantillas que encajan, con su porqué (las del catálogo de rutinas, que también son plantillas de FBE Equipo).
// Quien nunca ha entrenado fuerza: «Primeras 4 semanas» primero.
export function plantillasSugeridas(c, { disponibles = null, hoy } = {}) {
  if (!c?.experiencia || !c?.dias_semana || !c?.lugar) return [];
  const lista = recomendar({ cuestionario: c, gustos: gustosParaRecomendar(c, { hoy }), disponibles });
  if (c.experiencia !== 'ninguna') return lista;
  const primeras = rutinaDe('Primeras 4 semanas');
  return primeras && (!disponibles || disponibles.includes(primeras.nombre))
    ? [{ rutina: primeras, porque: ['Nunca ha entrenado fuerza: empieza por lo básico', 'Dos días, cinco ejercicios y una semana de marcas'], nota: null }, ...lista.slice(0, 2)]
    : lista;
}

// Las filas de la ficha, por apartados: [[título, [[etiqueta, valor]]]] (solo lo que tiene respuesta)
export function filasFicha(c, { hoy, peso = null, cintura = null } = {}) {
  if (!c) return [];
  const i = c.inicial || {};
  const s = c.salud_extra || {};
  const e = edadDe(i.nacimiento, hoy);
  const lista = (op, xs) => (xs || []).map((x) => nombre(op, x));
  const enLinea = (xs) => xs.map((x, k) => (k ? x.charAt(0).toLowerCase() + x.slice(1) : x)).join(', ');
  const basico = [
    ['Edad', e != null ? `${e} años` : null],
    ['Sexo', i.sexo && nombre(SEXOS, i.sexo)],
    ['Altura', i.altura ? `${i.altura} cm` : null],
    ['Peso de partida', peso ? `${coma(peso)} kg${i.altura ? ` (IMC ${coma(imcDe(peso, i.altura))})` : ''}` : null],
    ['Cintura de partida', cintura ? `${coma(cintura)} cm` : s.sin_cinta ? 'No tenía cinta' : null],
    ['Grasa medida', s.grasa != null ? `${coma(s.grasa)} %${s.grasa_metodo ? ` (${nombre(METODOS_GRASA, s.grasa_metodo)})` : ''}` : null],
    ['Su meta', [i.meta_que, i.meta_fecha && `para el ${i.meta_fecha.split('-').reverse().join('/')}`].filter(Boolean).join(', ') || null],
    ['Por qué ahora', i.porque],
  ];
  const programar = [
    ['Entrena ahora', i.entrena_ahora && nombre(ENTRENA_AHORA, i.entrena_ahora)],
    ['Cómo ha entrenado', i.como?.length ? enLinea(lista(COMO_ENTRENO, i.como)) : null],
    ['Rutina que seguía', i.rutina_previa],
    ['Días que le vienen bien', i.dias?.length ? DIAS.filter(([k]) => i.dias.includes(k)).map(([, t]) => t.toLowerCase()).join(', ') : null],
    ['Hora', i.hora && nombre(HORAS, i.hora)],
    ['Mancuernas hasta', i.mancuernas_max != null ? `${coma(i.mancuernas_max)} kg` : null],
    ...BASICOS.map(([k, t]) => [t, textoSerie(i.series?.[k], k)]),
    ['Le gusta', i.gustan],
    ['No le gusta o le molesta', i.no_gustan],
  ];
  const dia = [
    ['Trabajo', [i.profesion, i.trabajo && nombre(TRABAJOS, i.trabajo).toLowerCase()].filter(Boolean).join(': ') || null],
    ['Horario', i.horario && nombre(HORARIOS, i.horario)],
    ['Pasos al día', i.pasos && nombre(PASOS_DIA, i.pasos)],
    ['Sueño', i.sueno ? `${nombre(SUENO, i.sueno)} h${i.sueno_calidad ? `, duerme ${nombre(CALIDAD_SUENO, i.sueno_calidad).toLowerCase()}` : ''}` : null],
    ['Estrés', i.estres && nombre(ESTRES, i.estres)],
  ];
  const salud = [
    ['Operaciones', s.cirugias?.length ? s.cirugias.map((x) => `${x.que}${x.anio ? ` (${x.anio})` : ''}`).join('; ') : null],
    ['Infarto o muerte súbita en la familia', s.familia_cv && nombre(FAMILIA, s.familia_cv)],
    ['Otras enfermedades en la familia', s.familia_otras],
    ['Tabaco', s.tabaco && nombre(TABACO, s.tabaco)],
    ['Alcohol (días por semana)', s.alcohol && nombre(ALCOHOL, s.alcohol)],
    ['Lesiones de antes', s.lesiones_pasadas?.length ? s.lesiones_pasadas.map((l) => `${nombre(ZONAS_LESION, l.zona)}${l.anio ? ` (${l.anio})` : ''}${l.paro ? ', le hizo parar más de un mes' : ''}`).join('; ') : null],
    ['Le trata alguien ahora', s.tratando == null ? null : s.tratando ? `Sí${s.tratamiento ? `: ${s.tratamiento}` : ''}` : 'No'],
  ];
  const comida = [
    ['Comidas al día', i.comidas && nombre(COMIDAS, i.comidas)],
    ['Suplementos', i.suplementos?.length ? enLinea(lista(SUPLEMENTOS, i.suplementos)) + (i.suplementos_otro ? ` (${i.suplementos_otro})` : '') : null],
    ['Forma de comer', i.forma ? (i.forma === 'otra' && i.forma_otra ? i.forma_otra : nombre(FORMA_COMER, i.forma)) : null],
    ['Dónde come entre semana', i.donde_come && nombre(DONDE_COME, i.donde_come)],
    ['Quién cocina', i.cocina && nombre(COCINA, i.cocina)],
    ['Horas de comer', i.horas],
    ['Come fuera o pide (veces por semana)', i.fuera && nombre(FUERA, i.fuera)],
    ['Picotea entre horas', i.picoteo && nombre(PICOTEO, i.picoteo)],
    ['Agua al día', i.agua && nombre(AGUA, i.agua)],
    ['No le gusta o no come', i.no_come],
  ];
  const limpio = (xs) => xs.filter(([, v]) => v != null && v !== '');
  return [['Lo básico', limpio(basico)], ['Para programar', limpio(programar)], ['Su día', limpio(dia)], ['Salud, además', limpio(salud)], ['Alimentación', limpio(comida)]]
    .filter(([, xs]) => xs.length);
}

