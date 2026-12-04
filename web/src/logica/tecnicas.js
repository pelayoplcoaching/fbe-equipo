// (2/12/2026) Las técnicas de intensidad de las rutinas de hipertrofia y la superserie: su ficha en la sesión (textos
// aprobados por Pelayo el 2/12/2026). La nota del ejercicio nombra la técnica así: «Técnica (última serie): parciales en
// estiramiento.» (la escribe el SQL de las plantillas; en FBE Esencial la migración 118 la quita). Las imágenes
// (tecnica-*) entran cuando estén; sin ellas, la ficha va solo con el texto.
export const TECNICAS = [
  { id: 'superserie', nombre: 'Superserie', imagen: 'tecnica-superserie', ultima: false,
    texto: 'Dos ejercicios seguidos, sin descanso entre ellos; descansas al acabar los dos. Ahorra tiempo, sobre todo si trabajan músculos distintos (bíceps y tríceps, por ejemplo).' },
  { id: 'myo-reps', nombre: 'Myo-reps', imagen: 'tecnica-myo-reps', ultima: true,
    texto: 'Al acabar la serie, descansa unas pocas respiraciones (15-20 segundos) y haz 3-5 repeticiones más; repítelo 2 o 3 veces. Mucho trabajo útil en poco tiempo.' },
  { id: 'serie-descendente', nombre: 'Serie descendente', imagen: 'tecnica-serie-descendente', ultima: true,
    texto: 'Al acabar la serie, baja el peso un 20-30 % y haz de 3 a 5 repeticiones más, sin descansar. Una sola bajada. Mejor en máquinas y poleas, donde cambiar el peso es rápido.' },
  { id: 'parciales', nombre: 'Parciales en estiramiento', imagen: 'tecnica-parciales', ultima: true,
    texto: 'Cuando ya no sale una repetición completa, haz 4 o 5 medias repeticiones en la parte del recorrido en la que el músculo está más estirado. Van muy bien en curl femoral, jalones, remos, curl de bíceps y elevaciones laterales.' },
  { id: 'impulso', nombre: 'Repeticiones con impulso', imagen: 'tecnica-impulso', ultima: true,
    texto: 'En las dos o tres últimas repeticiones, un balanceo pequeño para arrancar el peso, bajando siempre con control. Solo en jalones, remos, curl de bíceps y elevaciones laterales. Si el esfuerzo se va a otro músculo, para.' },
  // (3/12/2026, capítulo de técnicas avanzadas; textos aprobados por Pelayo el 3/12/2026, 23:07)
  { id: 'estiramiento-carga', nombre: 'Estiramiento con carga', imagen: 'tecnica-estiramiento-carga', ultima: true,
    texto: 'Al acabar la última repetición, mantén de 10 a 20 segundos la posición en la que el músculo está más estirado, con el peso. Nunca bajo una barra que te pueda dejar atrapado.' },
  { id: 'bajada-lenta', nombre: 'Bajada lenta', imagen: 'tecnica-bajada-lenta', ultima: true,
    texto: 'Sube a tu ritmo y baja en 3 o 4 segundos. No hace crecer más por sí sola; te ayuda a notar el músculo y a no dejar caer el peso.' },
];
export const LINEA_ULTIMA = 'Solo en la última serie de este músculo.';
// La nota que nombra una técnica (la que escribe el SQL de las plantillas y, desde el 3/12/2026, el selector del editor)
export const notaDeTecnica = (id) => { const t = TECNICAS.find((x) => x.ultima && x.id === id); return t ? `Técnica (última serie): ${t.nombre.toLocaleLowerCase('es')}.` : ''; };
// La nota de un ejercicio con otra técnica (id) o sin ninguna (null): lo demás que haya escrito el coach se queda como está
export function ponerTecnica(nota, id) {
  const resto = String(nota || '').replace(/\s*T\u00e9cnica \(\u00faltima serie\): [^.]+\./, '').trim();
  const nueva = notaDeTecnica(id);
  return [resto, nueva].filter(Boolean).join(' ') || null;
}
export const tecnicaDe = (id) => TECNICAS.find((t) => t.id === id) || null;

// La técnica que nombra la nota del ejercicio (o null)
export function tecnicaDeNota(nota) {
  const m = /T\u00e9cnica \(\u00faltima serie\): ([^.]+)\./.exec(String(nota || ''));
  if (!m) return null;
  const n = m[1].trim().toLocaleLowerCase('es');
  return TECNICAS.find((t) => t.ultima && t.nombre.toLocaleLowerCase('es') === n) || null;
}

// Lo que se enseña bajo el ejercicio: la técnica de su nota y, si va en superserie, la superserie
export const tecnicasDe = (pauta) => [tecnicaDeNota(pauta?.notas_coach), pauta?.superserie ? tecnicaDe('superserie') : null].filter(Boolean);

// ---------- (3/12/2026, capítulo de técnicas avanzadas) «Antes de publicar»: lo que parece un despiste ----------
// Las reglas del capítulo: solo en la última serie de un músculo, en máquinas, poleas y ejercicios pequeños (nunca en un
// básico con barra), una por músculo y sesión, no en descarga y no para quien lleva menos de un año. Avisan; no impiden.
// sesiones: [{ id, nombre }]; pautas: { [sesion_id]: [{ ejercicio_id, notas_coach }] }; ejercicios: { id: { nombre, tipo,
// grupos_musculares } }; foco: el de la semana; experiencia: la de su cuestionario; nombresGrupo: { grupo: 'Pecho' }
// → [{ sesion, texto, pautaId, clave }]
export const POCA_EXPERIENCIA = ['ninguna', 'menos_1'];
export function avisosTecnicas({ sesiones = [], pautas = {}, ejercicios = {}, foco = null, experiencia = null, nombresGrupo = {} } = {}) {
  const out = [];
  let alguna = false;
  for (const s of sesiones || []) {
    const porMusculo = {};
    for (const p of pautas?.[s.id] || []) {
      const t = tecnicaDeNota(p.notas_coach);
      if (!t) continue;
      alguna = true;
      const e = ejercicios?.[p.ejercicio_id] || {};
      if ((Array.isArray(e.tipo) ? e.tipo : []).includes('basico')) out.push({ sesion: s.nombre || '', pautaId: p.id ?? null, clave: 'basico', texto: `${e.nombre || 'Un ejercicio'} lleva ${t.nombre.toLocaleLowerCase('es')}: en un básico con barra, mejor no.` });
      const g = (e.grupos_musculares || [])[0];
      if (g) porMusculo[g] = (porMusculo[g] || 0) + 1;
    }
    for (const [g, n] of Object.entries(porMusculo)) if (n > 1) out.push({ sesion: s.nombre || '', pautaId: null, clave: 'dos', texto: `Dos técnicas para ${String(nombresGrupo[g] || g).toLocaleLowerCase('es')} en esta sesión: con una basta.` });
  }
  if (alguna && foco === 'descarga') out.push({ sesion: '', pautaId: null, clave: 'descarga', texto: 'Semana de descarga con técnicas pautadas: esta semana sobran.' });
  if (alguna && POCA_EXPERIENCIA.includes(experiencia)) out.push({ sesion: '', pautaId: null, clave: 'experiencia', texto: 'Lleva menos de un año entrenando: las técnicas avanzadas aún no le aportan.' });
  return out;
}

// ---------- (capítulo de técnicas avanzadas) En la sesión: la técnica, guiada, y cuándo no toca ----------
// El peso de la bajada de una serie descendente: entre un 20 y un 30 % menos, redondeado a los saltos de siempre (de 5 en
// 5 desde 40 kg, de 2,5 hasta 10 y de 1 por debajo). Sin peso (o con muy poco), null: se dice en porcentaje.
export function kgDescendente(kg) {
  const k = Number(kg);
  if (!(k >= 4)) return null;
  const paso = k >= 40 ? 5 : k >= 10 ? 2.5 : 1;
  const r = Math.round((k * 0.75) / paso) * paso;
  return r > 0 && r < k ? r : null;
}
// Lo que toca al acabar la última serie: id de la técnica, kilos de esa serie y cómo escribirlos (kg o lb) → frase | null
// (el impulso y la bajada lenta van dentro de la serie: no tienen paso de después)
export function guiaTecnica(id, { kg = null, textoKg = (x) => `${x} kg` } = {}) {
  if (id === 'serie-descendente') { const b = kgDescendente(kg); return b ? `Ahora, serie descendente: baja a ${textoKg(b)} y haz de 3 a 5 más, sin descansar.` : 'Ahora, serie descendente: quita un 20-30 % y haz de 3 a 5 más, sin descansar.'; }
  if (id === 'myo-reps') return 'Myo-reps: respira 15-20 segundos y haz de 3 a 5 más. Hasta tres veces.';
  if (id === 'parciales') return 'Ahora, 4 o 5 medias repeticiones desde abajo.';
  if (id === 'estiramiento-carga') return 'Mantén el peso en la posición estirada 15 segundos.';
  return null;
}
// Cuándo no toca: en semana de descarga, el día que llega mal o con un aviso de molestia en la zona de ese ejercicio
export const LINEA_SIN_TECNICA = 'Hoy, sin la técnica: haz la serie normal.';
export const sinTecnicaHoy = ({ foco = null, diaMalo = false, molestia = false } = {}) => foco === 'descarga' || !!diaMalo || !!molestia;

// ---------- (4/12/2026, capítulo de técnicas avanzadas, puntos 7 y 9, migración 125) Lo que se hace de más ----------
// Las técnicas que se apuntan en la serie (series.tecnica) y, las tres primeras, con cuántas de más (series.reps_extra). El
// impulso y la bajada lenta van dentro de la serie: no se apuntan aparte.
export const DE_MAS = { parciales: 'parciales', 'serie-descendente': 'en la descendente', 'myo-reps': 'en myo-reps' };
export const SE_APUNTA = [...Object.keys(DE_MAS), 'estiramiento-carga'];
// (punto 6) el reloj: la pausa de las myo-reps (15-20 segundos, hasta tres veces) y el estiramiento con carga (15 segundos)
export const RELOJ_TECNICA = { 'myo-reps': { seg: 20, veces: 3 }, 'estiramiento-carga': { seg: 15, veces: 1 } };
// «+5 parciales», «+4 en la descendente», «estiramiento con carga» (o '' si no hizo ninguna)
export function masDe(s) {
  const t = s?.tecnica;
  if (!t || !SE_APUNTA.includes(t)) return '';
  const n = Number(s.reps_extra);
  if (DE_MAS[t] && n > 0) return `+${n} ${DE_MAS[t]}`;
  return t === 'estiramiento-carga' ? 'estiramiento con carga' : (tecnicaDe(t)?.nombre || '').toLocaleLowerCase('es');
}

// ---------- (capítulo de técnicas avanzadas, punto 12, P: 'arbol_tecnica') En la sesión: la técnica del árbol ----------
// estado: lo guardado de un atasco ('atasco:<ejercicio>'): con su segundo peldaño con técnica ({ peldano: 2, tecnica, desde }),
// sus dos semanas llevan esa técnica en la última serie. La pauta no cambia: la sesión le pone la nota de la técnica.
export function enTecnicaArbol(estado, hoy) {
  if (!estado || estado.peldano !== 2 || !SE_APUNTA.includes(estado.tecnica) || !estado.desde || !hoy) return null;
  const d = String(estado.desde).slice(0, 10), h = String(hoy).slice(0, 10);
  return h >= d && (Date.parse(`${h}T12:00:00Z`) - Date.parse(`${d}T12:00:00Z`)) / 864e5 < 14 ? estado.tecnica : null;
}
export const conTecnicaArbol = (pautas = [], estados = {}, hoy = null) => (!estados ? pautas : (pautas || []).map((p) => {
  const t = enTecnicaArbol(estados[`atasco:${p.ejercicio_id}`], hoy);
  return t && !tecnicaDeNota(p.notas_coach) ? { ...p, notas_coach: ponerTecnica(p.notas_coach, t) } : p;
}));
