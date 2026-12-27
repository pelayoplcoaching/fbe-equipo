// (27/12/2026, las seis mejoras de FBE Esencial, 1 y 4; decisiones de Pelayo del 27/12 a las 16:48, formulario: 1a, 2a, 3a, 4a,
// 10a, 11a y 12a) Los bloques de FBE Esencial: al acabar sus 12 semanas, cada uno empieza otro bloque con su meta. La app
// propone uno, dice por qué, y la persona elige. Son cuatro: ganar músculo, fuerza en los básicos, fuerza 45+ y adelgazar sin
// perder músculo. Un bloque es una meta y una de las rutinas del catálogo: las reglas con que se progresa no cambian. Lo que
// hay que recordar va en esencial_arbol (123), con la clave 'periodo:bloque'. Sin migración. Lógica pura.
// Clave: 'bloques'.
import { recomendar, rutinaDe, DE_TEMPORADA } from './esencial-catalogo.js';
import { nivelDe, enGimnasio } from './esencial-gustos.js';

export const CLAVE_BLOQUE = 'periodo:bloque';
export const SEMANAS_BLOQUE = 12;
export const ESTANCADOS_CAMBIA = 3;      // (como ESTANCADOS_PARA_CAMBIAR del catálogo)
export const RECUERDA = 8;               // los bloques de antes que se guardan
export const SEMANAS_CINTURA = [1, 4, 8, 12];   // en «adelgazar», las semanas en que se recuerda medirse la cintura

// id: { nombre, que (qué es), meta (qué se mira), fin (qué cuenta como conseguido) }
export const BLOQUES = {
  musculo: { nombre: 'Ganar músculo', que: 'Más trabajo por músculo, con los mismos ejercicios de una semana a otra.', meta: 'Subir repeticiones y kilos en tus ejercicios.' },
  fuerza: { nombre: 'Fuerza en los básicos', que: 'Sentadilla, press banca y peso muerto con barra, con menos repeticiones y más peso.', meta: 'Subir tus kilos en los tres.' },
  45: { nombre: 'Fuerza 45+', que: 'Dos o tres días de cuerpo entero, con descanso entre ellos, y las pruebas de la silla y del equilibrio al empezar y al acabar.', meta: 'Subir kilos y mejorar tus pruebas.' },
  adelgazar: { nombre: 'Adelgazar sin perder músculo', que: 'Dos o tres días de cuerpo entero, para conservar el músculo mientras bajas de peso.', meta: 'Mantener los kilos en tus ejercicios y bajar la cintura. Mantenerlos ya cuenta como conseguido.' },
};
export const ORDEN_BLOQUES = ['musculo', 'fuerza', '45', 'adelgazar'];
export const nombreDeBloque = (id) => BLOQUES[id]?.nombre || null;

// ---------- Fechas ----------
const d10 = (x) => String(x || '').slice(0, 10);
const ms = (iso) => Date.parse(`${d10(iso)}T12:00:00Z`);
const esFecha = (x) => /^\d{4}-\d{2}-\d{2}$/.test(d10(x));
export const lunesDe = (f) => { const t = ms(f); return new Date(t - ((new Date(t).getUTCDay() + 6) % 7) * 864e5).toISOString().slice(0, 10); };
export const sumar = (iso, n) => new Date(ms(iso) + n * 864e5).toISOString().slice(0, 10);

// ---------- En qué bloque está ----------
// Los de antes de que hubiera bloques (o quien acaba de llegar) también están en uno: el que dice su rutina
export function bloqueDeRutina(nombre) {
  const r = rutinaDe(nombre);
  if (!r) return null;
  if (r.para.includes('salud')) return '45';
  if (r.para.includes('fuerza')) return 'fuerza';
  return r.familia === 'hipertrofia' ? 'musculo' : null;
}
// estado: lo guardado ({ id, rutina, desde, antes }); inicio: el lunes en que empezó su plan; rutina: la que lleva
// → { id | null (sus primeras doce semanas), desde, semana (1…), acaba (es la doce o más), siguiente (ya ha elegido y empieza el lunes) }
export function bloqueActual({ estado = null, inicio = null, rutina = null, hoy } = {}) {
  const l = lunesDe(hoy);
  const semana = (desde) => Math.round((ms(l) - ms(lunesDe(desde))) / (7 * 864e5)) + 1;
  const vale = estado && BLOQUES[estado.id] && esFecha(estado.desde) ? estado : null;
  // (elegido, y empieza el lunes que viene: hasta entonces sigue en el de antes)
  if (vale && d10(vale.desde) > l) {
    const antes = (vale.antes || [])[(vale.antes || []).length - 1] || null;
    const desde = antes?.desde || inicio;
    const n = esFecha(desde) ? semana(desde) : null;
    return { id: antes?.id || null, desde: d10(desde) || null, semana: n, acaba: false, siguiente: { id: vale.id, rutina: vale.rutina || null, desde: d10(vale.desde) } };
  }
  if (vale) { const n = semana(vale.desde); return { id: String(vale.id), desde: d10(vale.desde), semana: n, acaba: n >= SEMANAS_BLOQUE, siguiente: null }; }
  if (!esFecha(inicio) || d10(inicio) > hoy) return null;
  const n = semana(inicio);
  return { id: bloqueDeRutina(rutina), desde: d10(inicio), semana: n, acaba: n >= SEMANAS_BLOQUE, siguiente: null };
}
// (lleva: la rutina que lleva ahora) Lo que se guarda al elegir: el nuevo y los de antes (como mucho RECUERDA). Elegir otra vez antes de su lunes cambia el elegido.
export function alElegir({ estado = null, actual = null, lleva = null, id, rutina, desde }) {
  if (!BLOQUES[id] || !rutinaDe(rutina) || !esFecha(desde)) return null;
  const pendiente = !!actual?.siguiente;
  const antes = [...(estado?.antes || [])];
  if (!pendiente && actual?.desde) antes.push({ id: actual.id || null, rutina: lleva || estado?.rutina || null, desde: actual.desde });
  return { id: String(id), rutina, desde: d10(desde), antes: antes.slice(-RECUERDA) };
}

// ---------- A quién le vale cada uno ----------
// edad: 'menos_45' | '45_59' | '60_64' | '65' | null (no la ha dicho); no: lo que lo impide (tca: antecedente de un trastorno
// de la conducta alimentaria; embarazo; lactancia)
export const desde45 = (g = {}) => ['45_59', '60_64', '65'].includes(g.edad) || g.mayor === 'si';
export const desde60 = (g = {}) => ['60_64', '65'].includes(g.edad) || g.mayor === 'si';
export const faltaEdad = (g = {}) => !g.edad && g.mayor !== 'si';   // (dijo «menos de 60» antes de que se preguntara por tramos, o nada)
export const conBarra = (c = {}, g = {}) => enGimnasio(c) && nivelDe(c.experiencia) >= 2 && g.barra === 'si' && g.ahora !== 'parado' && (!(c.material || []).length || c.material.includes('barra'));
export function noLeVale(id, { cuestionario: c = {}, gustos: g = {}, no = {} } = {}) {
  if (id === 'fuerza' && !conBarra(c, g)) return !enGimnasio(c) ? 'Pide barra y rack: es de gimnasio.' : 'Es para quien lleva un año o más y hace sentadilla, press banca y peso muerto con barra, con buena técnica.';
  if (id === '45' && !desde45(g)) return faltaEdad(g) ? null : 'Es desde los 45 años.';
  if (id === 'adelgazar' && (no.tca || no.embarazo || no.lactancia)) return 'Ahora no es el momento de adelgazar.';
  return null;
}

// ---------- Sus rutinas ----------
const cuerpoEntero = (r) => r.dias <= 3 && !r.para.includes('especializacion') && !r.para.includes('correr') && !r.para.includes('deporte')
  && (['fullbody', 'fullbody_torso', 'pierna_torso_fb', 'mancuernas'].includes(r.familia) || /Full body|solo m\u00e1quinas|Iniciaci\u00f3n|Salud y mayores/.test(r.nombre));
const VALEN = {
  // (en el gimnasio, las veinte hechas para ganar músculo y, con prioridad de glúteo, también las suyas; en casa, las de casa)
  musculo: (r, { c = {}, g = {} } = {}) => !r.para.includes('salud') && !r.para.includes('iniciacion') && !r.para.includes('fuerza')
    && (!enGimnasio(c) || r.familia === 'hipertrofia' || (g.prioridad === 'gluteo' && r.para.includes('gluteo') && !r.para.includes('especializacion'))),
  fuerza: (r) => r.para.includes('fuerza'),
  45: cuerpoEntero,
  adelgazar: cuerpoEntero,
};
// Las dos o tres rutinas del bloque, de la que más le encaja a la que menos: [{ rutina, porque, nota, suya }]. La suya, si
// sigue subiendo y sirve para la meta, la primera: lo que funciona no se toca. Es el recomendador de siempre con la meta puesta.
export function rutinasDeBloque(id, { cuestionario: c = {}, gustos: g = {}, disponibles = null, actual = null, bien = false, incompletas = null } = {}) {
  if (!VALEN[id]) return [];
  const vale = (r) => VALEN[id](r, { c, g });
  const objetivos = Array.isArray(c.objetivos) ? c.objetivos : c.objetivo ? [c.objetivo] : [];
  const dias = Math.min(Math.max(Number(c.dias_semana) || 3, 2), 6);
  const cc = id === 'musculo' ? { ...c, objetivos: [...new Set([...objetivos, 'musculo'])] } : ['adelgazar', '45'].includes(id) ? { ...c, dias_semana: Math.min(dias, 3) } : { ...c };
  const gg = id === 'fuerza' ? { ...g, prioridad: 'fuerza' } : id === 'musculo' && ['fuerza', 'salud'].includes(g.prioridad) ? { ...g, prioridad: 'equilibrado' } : { ...g };
  const suya = rutinaDe(actual);
  const sigue = bien && suya && !DE_TEMPORADA.includes(suya.familia) && suya.familia !== 'primeras' && (vale(suya) || suya.familia === 'novato' || (id === 'musculo' && !suya.para.includes('salud'))) && !(id === 'fuerza' && !suya.para.includes('fuerza'));
  const lista = recomendar({ cuestionario: cc, gustos: gg, disponibles, actual, incompletas, solo: vale }).map((x) => ({ ...x, suya: false }));
  const pedidos = Number(c.dias_semana) || null;
  for (const x of lista) x.nota = pedidos && x.rutina.dias !== pedidos ? `Es de ${x.rutina.dias} días: al elegirla, tus días pasan a ser ${x.rutina.dias}.` : null;
  return (sigue ? [{ rutina: suya, porque: ['Sigues subiendo con ella: lo que funciona no se toca', 'Empieza con una semana suave'], nota: null, suya: true }, ...lista] : lista).slice(0, 3);
}

// ---------- Cuál le propone ----------
// pruebas: { silla: 'bajo' | 'medio' | 'alto' | null, equilibrio: true | false | null } (las últimas; solo ordenan lo que se
// propone, 10a). suben y total: sus ejercicios que subieron en las últimas cuatro semanas; estancados: los que llevan tres sin subir.
export const PRUEBAS_FLOJAS = (p = {}) => [p.silla === 'bajo' ? 'la silla' : null, p.equilibrio === false ? 'el equilibrio' : null].filter(Boolean);
export function proponerBloque({ cuestionario: c = {}, gustos: g = {}, anterior = null, pruebas = {}, no = {} } = {}) {
  const puede = (id) => !noLeVale(id, { cuestionario: c, gustos: g, no }) && !(id === '45' && !desde45(g));
  const objetivos = Array.isArray(c.objetivos) ? c.objetivos : c.objetivo ? [c.objetivo] : [];
  const flojas = desde45(g) ? PRUEBAS_FLOJAS(pruebas) : [];
  const orden = [];
  const pon = (id, porque) => { if (puede(id) && !orden.some((x) => x.id === id)) orden.push({ id, porque }); };
  if (objetivos.includes('perder_grasa') && anterior !== 'adelgazar') pon('adelgazar', 'Dijiste que quieres perder grasa, y así no pierdes músculo por el camino.');
  if (flojas.length && anterior !== '45') pon('45', `En tus pruebas, ${flojas.join(' y ')} ${flojas.length > 1 ? 'son' : 'es'} lo que más margen tiene.`);
  if (desde60(g) && anterior !== '45') pon('45', 'Es el que está hecho para tu edad: piernas, descanso entre sesiones y equilibrio.');
  if ((g.prioridad === 'fuerza' || objetivos.includes('fuerza')) && anterior !== 'fuerza') pon('fuerza', 'Quieres ganar fuerza y ya te manejas con la barra.');
  if (anterior === 'musculo') pon('fuerza', 'Vienes de un bloque de músculo y ya te manejas con la barra.');
  if (anterior === 'adelgazar') pon('musculo', 'Vienes de adelgazar: ahora, comiendo lo que gastas, toca volver a subir.');
  if (anterior === 'fuerza') pon('musculo', 'Vienes de un bloque de fuerza: ahora, más repeticiones y más trabajo por músculo.');
  if (objetivos.includes('musculo')) pon('musculo', 'Dijiste que quieres ganar músculo.');
  if (desde45(g) && anterior !== '45') pon('45', 'Es el que está pensado desde los 45, con las pruebas de la silla y del equilibrio.');
  pon('musculo', 'Es el que mejor sigue a lo que has hecho hasta ahora.');
  return orden[0] || { id: 'musculo', porque: 'Es el que mejor sigue a lo que has hecho hasta ahora.' };
}
// ¿Le va bien con su rutina? (para proponerle seguir con ella)
export const vaBien = ({ suben = 0, total = 0, estancados = 0 } = {}) => Number(estancados) < ESTANCADOS_CAMBIA && Number(total) > 0 && Number(suben) * 2 >= Number(total);

// ---------- Lo que ha conseguido ----------
// lineas: las de «Tu trimestre» (logica/esencial-cerca.js, trimestreDe: { nombre, dif, texto, sube }); cintura: { antes, ahora } | null
export function finDeBloque({ id = null, lineas = [], cintura = null } = {}) {
  const con = lineas.filter((l) => l.ud);
  const suben = con.filter((l) => l.sube).length, mantiene = con.filter((l) => (l.dif || 0) >= 0).length;
  const n = con.length, ej = (k) => (k === 1 ? '1 ejercicio' : `${k} ejercicios`);
  const c = cintura && Number(cintura.antes) > 0 && Number(cintura.ahora) > 0 ? Math.round((Number(cintura.ahora) - Number(cintura.antes)) * 10) / 10 : null;
  const cm = c == null ? null : c < 0 ? `${String(Math.abs(c)).replace('.', ',')} cm menos de cintura` : c > 0 ? `${String(c).replace('.', ',')} cm más de cintura` : 'la misma cintura';
  if (!n) return { logrado: false, texto: 'Aún no hay bastante apuntado para comparar.' };
  if (id === 'adelgazar') {
    const logrado = mantiene * 2 >= n;
    return { logrado, texto: `Mantienes o subes los kilos en ${mantiene} de ${n} ejercicios${cm ? `, con ${cm}` : ''}.${logrado ? ' Es lo que buscaba este bloque.' : ''}` };
  }
  return { logrado: suben > 0, texto: `Más kilos en ${suben} de ${ej(n)}${cm && c < 0 ? `, con ${cm}` : ''}.` };
}

// ---------- Los textos ----------
export const TEXTOS_BLOQUE = {
  titulo: 'Tu siguiente bloque',
  acaba: (n) => (n > SEMANAS_BLOQUE ? `Llevas ${n} semanas con él. Mira lo que has conseguido y elige el siguiente.` : 'Es su última semana. Mira lo que has conseguido y elige el siguiente.'),
  propone: 'Te propongo',
  otros: 'O elige otro',
  primeras: 'Tus primeras 12 semanas',
  sinPrisa: 'No hay prisa: si no eliges, sigues como estás.',
  // (antes de «adelgazar»: no se guarda lo que contesta)
  antesAdelgazar: '¿Estás embarazada o dando el pecho, o has tenido un trastorno de la conducta alimentaria?',
  noAdelgazar: 'Entonces este bloque no es para ahora. Háblalo con tu médico y elige otro: ganar fuerza te viene bien igual.',
  noSeGuarda: 'Lo que contestes aquí no se guarda.',
  edad: '¿Cuántos años tienes?',
};
// «Bloque de fuerza 45+ · semana 3 de 12»
export const lineaBloque = (b) => (b?.semana ? `${b.id ? `Bloque: ${nombreDeBloque(b.id)}` : TEXTOS_BLOQUE.primeras} · semana ${Math.min(b.semana, SEMANAS_BLOQUE)} de ${SEMANAS_BLOQUE}` : null);
export const tocaCintura = (b) => b?.id === 'adelgazar' && !b.siguiente && SEMANAS_CINTURA.includes(b.semana);
