// (24/12/2026, encargo de Pelayo) El directorio de máquinas: las de las diez marcas que más se ven en los gimnasios de España, por
// tipo, con los ejercicios de la biblioteca que se hacen en cada una. Los nombres son los de cada marca (scripts/maquinas/), con el
// enlace a su página: ni sus fotos ni sus textos. Nada de esto cambia la programación. La lista se baja al abrirlo (datos/api-maquinas.js).
import { normal } from './busqueda.js';
import { imagenEjercicio, fuenteImagen } from './imagenes.js';

export const ZONAS_MAQUINA = [['pierna', 'Pierna'], ['gluteo', 'Glúteo y cadera'], ['gemelo', 'Gemelo y tibial'], ['pecho', 'Pecho'], ['espalda', 'Espalda'], ['hombro', 'Hombro'], ['brazo', 'Brazo'], ['tronco', 'Tronco y cuello'], ['varias', 'Para casi todo']];

// [clave, nombre, zona, qué marca en «Tu gimnasio» (logica/gimnasios.js: EQUIPO) o null, ilustraciones de los ejercicios que se hacen en
// ella (la primera, la de la máquina)]. Sin ejercicios: en la biblioteca no hay ninguno que se haga ahí
const MP = ['cua-sentadilla-multipower', 'cua-multipower-pies-adelantados', 'cua-platz-squat', 'cua-split-squat', 'cua-bulgara-multipower', 'cua-zancadas-atras-multipower', 'glu-hip-thrust-multipower', 'glu-reverse-hyper-multipower', 'isq-rdl-multipower', 'isq-buenos-dias', 'gem-talones-step-multipower', 'gem-unilateral-multipower',
  'pec-press-plano-multipower', 'pec-press-inclinado-multipower', 'del-press-militar-multipower', 'del-remo-menton', 'esp-remo-multipower', 'esp-remo-invertido-multipower', 'esp-encogimientos-multipower', 'tri-kaz-press'];
const POLEAS = ['pec-cruces-polea-alta', 'pec-cruce-media-altura', 'pec-cruce-inclinado-polea-baja', 'pec-aperturas-polea-tumbado', 'pec-press-polea-de-pie', 'esp-jalon-prono', 'esp-jalon-supino', 'esp-jalon-neutro', 'esp-jalon-unilateral-inclinado', 'esp-jalon-unilateral-arrodillado', 'esp-pullover-unilateral', 'esp-pullover-polea-cuerda', 'esp-remo-gironda', 'esp-remo-gironda-alto', 'esp-remo-polea-unilateral', 'esp-remo-polea-agarre-ancho',
  'del-laterales-polea-unilateral', 'del-laterales-polea-tumbado', 'del-frontales-polea-baja', 'del-frontales-inclinado-polea', 'del-pajaros-polea-baja', 'del-cruce-poleas-reverso', 'del-cruce-reverso-inclinado', 'del-elevaciones-y-polea', 'del-rotacion-externa-polea', 'del-face-pull', 'del-remo-menton',
  'bic-curl-polea-baja-barra', 'bic-curl-bayesian', 'bic-doble-biceps-polea', 'bic-martillo-polea-cuerda', 'ant-curl-inverso-polea', 'ant-curl-muneca-polea', 'ant-extensiones-muneca-polea', 'tri-extensiones-polea-barra', 'tri-extensiones-polea-cuerda', 'tri-extension-unilateral-polea', 'tri-extension-trasnuca-polea-cuerda', 'tri-trasnuca-polea-baja', 'tri-press-frances-polea-baja', 'tri-katana', 'tri-patada-polea',
  'glu-cable-pull-through', 'glu-patada-polea-baja', 'glu-leg-swing-polea', 'glu-abduccion-polea', 'adu-polea-de-pie', 'isq-rdl-polea', 'abd-crunch-polea-alta', 'abd-press-pallof', 'abd-lenador-polea-alta', 'abd-lenador-polea-baja'];
export const TIPOS_MAQUINA = [
  ['prensa', 'Prensa inclinada o de discos', 'pierna', 'prensa', ['cua-prensa', 'cua-prensa-unilateral', 'glu-prensa-gluteo', 'gem-prensa', 'gem-prensa-unilateral']],
  ['prensa_sentado', 'Prensa sentado u horizontal', 'pierna', 'prensa', ['cua-prensa', 'cua-prensa-unilateral', 'glu-prensa-gluteo', 'gem-prensa', 'gem-prensa-unilateral']],
  ['prensa_vertical', 'Prensa vertical', 'pierna', 'prensa', ['cua-prensa', 'glu-prensa-gluteo']],
  ['hack', 'Hack squat', 'pierna', 'hack', ['cua-hack-squat', 'cua-platz-squat']],
  ['pendulo', 'Péndulo', 'pierna', 'pendulo', ['cua-pendulum-squat']],
  ['belt', 'Belt squat', 'pierna', 'belt', ['cua-belt-squat']],
  ['vsquat', 'Sentadilla guiada (V-squat)', 'pierna', null, ['cua-hack-squat']],
  ['zancada', 'Máquina de zancadas', 'pierna', null, ['cua-zancadas-maquina']],
  ['legext', 'Leg extension', 'pierna', 'legext', ['cua-leg-extensions', 'cua-leg-extension-unilateral']],
  ['curl_tumbado', 'Leg curl tumbado', 'pierna', 'curl_tumbado', ['isq-leg-curl-tumbado', 'isq-leg-curl-tumbado-unilateral']],
  ['curl_sentado', 'Leg curl sentado', 'pierna', 'curl_sentado', ['isq-leg-curl-sentado']],
  ['curl_pie', 'Leg curl de pie o arrodillado', 'pierna', null, ['isq-leg-curl-de-pie']],
  ['curl_pierna', 'Leg curl (la marca no dice si tumbado o sentado)', 'pierna', null, ['isq-leg-curl-tumbado', 'isq-leg-curl-sentado']],
  ['ghd', 'GHD y curl nórdico', 'pierna', 'ghd', ['isq-ghr', 'isq-curl-nordico']],
  ['aductora', 'Aductora', 'pierna', 'aductora', ['adu-maquina-sentado']],
  ['hipthrust', 'Hip thrust', 'gluteo', 'hipthrust', ['glu-hip-thrust-maquina']],
  ['patada', 'Patada de glúteo', 'gluteo', null, ['glu-patada-maquina']],
  ['abductora', 'Abductora sentado', 'gluteo', 'abductora', ['glu-abducciones-maquina']],
  ['abductora_pie', 'Abductora de pie', 'gluteo', 'abductora', ['glu-abducciones-maquina']],
  ['multihip', 'Multi hip (cadera en todas direcciones)', 'gluteo', null, ['glu-patada-maquina', 'glu-abducciones-maquina']],
  ['reverse_hyper', 'Reverse hyper', 'gluteo', null, ['glu-reverse-hyper-maquina']],
  ['gemelo_pie', 'Gemelo de pie', 'gemelo', 'gemelo', ['gem-maquina-de-pie']],
  ['gemelo_sentado', 'Gemelo sentado (sóleo)', 'gemelo', 'gemelo', ['gem-soleo-sentado-maquina']],
  ['gemelo_prensa', 'Gemelo en prensa o en hack', 'gemelo', 'gemelo', ['gem-prensa', 'gem-prensa-unilateral']],
  ['burro', 'Gemelo tipo burro', 'gemelo', 'gemelo', ['gem-burro-maquina']],
  ['gemelo', 'Gemelo (la marca no dice la postura)', 'gemelo', 'gemelo', ['gem-maquina-de-pie', 'gem-soleo-sentado-maquina', 'gem-prensa']],
  ['tibial', 'Tibial', 'gemelo', null, ['gem-tibial-maquina']],
  ['press_pecho', 'Press de pecho', 'pecho', 'press', ['pec-press-plano-maquina']],
  ['press_inclinado', 'Press inclinado', 'pecho', 'press', ['pec-press-inclinado-maquina']],
  ['press_declinado', 'Press declinado', 'pecho', 'press', ['pec-press-declinado-maquina']],
  ['multipress', 'Press de pecho y hombro, regulable', 'pecho', 'press', ['pec-press-plano-maquina', 'pec-press-inclinado-maquina', 'del-press-militar-maquina']],
  ['contractora', 'Contractora o aperturas', 'pecho', 'pecdeck', ['pec-deck']],
  ['jalon', 'Jalón', 'espalda', null, ['esp-jalon-maquina', 'esp-jalon-prono', 'esp-jalon-supino', 'esp-jalon-neutro']],
  ['remo', 'Remo en máquina', 'espalda', 'remo_apoyo', ['esp-remo-maquina', 'esp-remo-apoyo-pecho-maquina', 'esp-remo-unilateral-maquina']],
  ['remo_alto', 'Remo alto (high row)', 'espalda', null, ['esp-remo-maquina', 'esp-remo-unilateral-maquina']],
  ['remo_polea', 'Remo en polea', 'espalda', 'poleas', ['esp-remo-gironda', 'esp-remo-gironda-alto', 'esp-remo-polea-agarre-ancho']],
  ['remo_t', 'Remo en T', 'espalda', 'remo_t', ['esp-remo-t', 'esp-remo-punta', 'esp-meadows-row']],
  ['pullover', 'Pullover', 'espalda', null, ['esp-pullover-maquina']],
  ['asistidas', 'Dominadas y fondos asistidos', 'espalda', 'asistidas', ['esp-dominadas-asistidas-maquina', 'pec-fondos-asistidos']],
  ['pesomuerto', 'Peso muerto', 'espalda', null, ['glu-peso-muerto-maquina']],
  ['encogimientos', 'Encogimientos', 'espalda', null, ['esp-encogimientos-maquina']],
  ['press_hombro', 'Press de hombro', 'hombro', 'press', ['del-press-militar-maquina']],
  ['viking', 'Viking press', 'hombro', null, ['del-viking-press']],
  ['laterales', 'Elevaciones laterales', 'hombro', null, ['del-laterales-maquina']],
  ['inversa', 'Contractora invertida (deltoides posterior)', 'hombro', null, ['del-contractora-invertida']],
  ['biceps', 'Curl de bíceps', 'brazo', null, ['bic-curl-maquina', 'bic-curl-predicador']],
  ['triceps', 'Extensión de tríceps', 'brazo', null, ['tri-extension-maquina']],
  ['fondos', 'Fondos sentado', 'brazo', null, ['tri-fondos-maquina']],
  ['antebrazo', 'Antebrazo y agarre', 'brazo', null, ['ant-agarre-maquina']],
  ['crunch', 'Crunch abdominal', 'tronco', null, ['abd-crunch-maquina']],
  ['lumbar', 'Extensión lumbar', 'tronco', null, ['lum-extension-maquina']],
  ['torso', 'Rotación de tronco', 'tronco', null, ['abd-rotacion-tronco-maquina']],
  ['cuello', 'Cuello', 'tronco', null, ['cue-extension-cuello-maquina']],
  ['smith', 'Multipower', 'varias', 'multipower', MP],
  ['poleas', 'Poleas y multiestaciones', 'varias', 'poleas', POLEAS],
  ['jammer', 'Empuje y giro de pie (jammer)', 'varias', null, ['del-press-jammer']],
  ['otra', 'Otras', 'varias', null, []],
];
const TIPO = new Map(TIPOS_MAQUINA.map((t) => [t[0], { clave: t[0], nombre: t[1], zona: t[2], equipo: t[3], img: t[4] }]));
export const tipoMaquina = (k) => TIPO.get(k) || null;
export const CARGA_MAQUINA = { p: 'Placas', d: 'Discos', c: 'Cable', m: 'Motor' };

// ---------- La lista ----------
// Del archivo → { marcas: [{ clave, nombre, web, n }], maquinas: [{ id, marca, nombre, serie, tipos, carga, codigo, url, foto }], porId }
export function abrirMaquinas(x) {
  const marcas = x.marcas.map(([clave, nombre, web]) => ({ clave, nombre, web, n: 0 }));
  const maquinas = x.m.map(([id, m, s, nombre, tipos, c, codigo, u]) => {
    marcas[m].n += 1;
    const y = { id, marca: marcas[m].clave, nombre, serie: x.series[s], tipos: tipos.split(' '), carga: CARGA_MAQUINA[c] || '', codigo, url: x.urls[u], foto: x.fotos?.[id] || null, vacio: enVacio(x.vacio?.[id]) };
    // (se busca por la marca, la serie, el código, su nombre y cómo se llama aquí: «panatta hack», «jalon technogym»)
    y.texto = normal([marcas[m].nombre, y.serie, nombre, codigo, ...y.tipos.map((k) => TIPO.get(k)?.nombre)].join(' '));
    return y;
  });
  return { marcas, maquinas, porId: new Map(maquinas.map((y) => [y.id, y])) };
}
// (24/12/2026, encargo de Pelayo) Lo que pesa sin discos, según su marca (scripts/maquinas/en-vacio.txt): [de, a, 'brazo' o de qué depende].
// Solo informa: ni suma nada a lo apuntado ni cambia la programación
const enVacio = (v) => (v ? { de: v[0], a: v[1] ?? v[0], brazo: v[2] === 'brazo', segun: v[2] && v[2] !== 'brazo' ? v[2] : '' } : null);
const nKg = (x) => String(x).replace('.', ',');
export const kilosVacio = (y) => (y?.vacio ? `${y.vacio.a > y.vacio.de ? `de ${nKg(y.vacio.de)} a ${nKg(y.vacio.a)}` : nKg(y.vacio.de)} kg${y.vacio.brazo ? ' por brazo' : ''}` : '');
// Las que llevan un solo carro: ahí «por brazo» es cosa de la ficha de la marca, y se dice
const UN_CARRO = new Set(['hack', 'pendulo', 'vsquat']);
export const deUnCarro = (y) => !!y?.vacio?.brazo && y.tipos.some((k) => UN_CARRO.has(k));
const DE_LA_CALLE = [[/\bsmith\b/g, 'multipower'], [/\bcuadriceps\b|\bextension(es)? de (pierna|cuadriceps)s?\b/g, 'leg extension'], [/\bfemoral\b|\bisquios?\b/g, 'leg curl'], [/\bpec ?dec?k\b/g, 'contractora'], [/\bpredicador\b|\bscott\b/g, 'preacher'], [/\bhammer\b(?! strength)/g, 'hammer strength']];
export function buscarMaquinas(x, q, { marca = null, tipo = null } = {}) {
  let n = normal(q || '').trim(); for (const [re, por] of DE_LA_CALLE) n = n.replace(re, por);
  const ps = n.split(/\s+/).filter((p) => p.length > 1 || /\d/.test(p));
  return x.maquinas.filter((y) => (!marca || y.marca === marca) && (!tipo || y.tipos.includes(tipo)) && ps.every((p) => y.texto.includes(p)));
}
// Cuántas hay de cada tipo → [{ zona, tipos: [{ clave, nombre, n }] }], sin los que no tienen ninguna
export function porZonas(x, marca = null) {
  const n = new Map(); for (const y of x.maquinas) if (!marca || y.marca === marca) for (const k of y.tipos) n.set(k, (n.get(k) || 0) + 1);
  return ZONAS_MAQUINA.map(([zona, nombre]) => ({ zona, nombre, tipos: TIPOS_MAQUINA.filter((t) => t[2] === zona && n.get(t[0])).map((t) => ({ ...TIPO.get(t[0]), n: n.get(t[0]) })) })).filter((z) => z.tipos.length);
}

// ---------- Con la biblioteca ----------
// Los ejercicios de la biblioteca que se hacen en esos tipos de máquina, en su orden y sin repetir. Se reconocen por su ilustración, que
// es la misma aunque le cambie el nombre
export function ejerciciosDe(tipos, biblioteca = []) {
  const por = new Map(); for (const e of biblioteca) { if (e.activo === false) continue; const i = imagenEjercicio(e); if (i) por.set(i, [...(por.get(i) || []), e]); }
  return [...new Set([].concat(tipos).flatMap((k) => TIPO.get(k)?.img || []))].flatMap((i) => por.get(i) || []);
}
// La ilustración de un tipo: la suya (datos/imagenes-maquinas.json, que añade ui/Maquina.jsx) o la del primer ejercicio que se hace en ella.
// Donde la marca no dice la postura, ninguna: enseñaría una que puede no ser
const SIN_SABER = new Set(['curl_pierna', 'gemelo']);
// (con «join»: con una plantilla, el reparto de estilos creería que cualquier clase que empiece así sale aquí)
export const idDibujo = (k) => ['maq', k.replace(/_/g, '-')].join('-');
export function imagenMaquina(tipos) {
  for (const k of [].concat(tipos)) { if (fuenteImagen(idDibujo(k))) return idDibujo(k); if (!SIN_SABER.has(k) && TIPO.get(k)?.img[0]) return TIPO.get(k).img[0]; }
  return null;
}

// ---------- En «Tu gimnasio» ----------
// Los tipos de máquina de una casilla de las suyas («prensa» → inclinada, sentado, vertical)
export const tiposDeEquipo = (clave) => TIPOS_MAQUINA.filter((t) => t[3] === clave).map((t) => t[0]);
