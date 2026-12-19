// (A2 #45, 19/12/2026) El calendario del mes del coach: en una sola vista, los eventos y quedadas, lo programado
// (avisos y encuestas que aún no han salido), cuándo empieza y acaba cada reto del equipo y las competiciones
// que han apuntado los atletas. Lo puro: juntar todo por día (fecha de Madrid) y ordenarlo.
//
// Cada cosa del calendario: { clave, tipo, fecha 'AAAA-MM-DD', hora 'HH:MM' | null, titulo, detalle, x }
//   tipo: 'evento' | 'programado' | 'reto' | 'competicion'
//   x: el objeto de origen (el evento, el post programado, el reto o la competición)

export const TIPOS_CALENDARIO = [
  ['evento', 'Eventos y quedadas'],
  ['programado', 'Programado'],
  ['reto', 'Retos'],
  ['competicion', 'Competiciones'],
];

const d10 = (v) => String(v || '').slice(0, 10);
const recorta = (t, n = 70) => { const s = String(t || '').replace(/\s+/g, ' ').trim(); return s.length > n ? `${s.slice(0, n - 1).trimEnd()}\u2026` : s; };

// partes: (iso) => { fecha, hora } en Madrid (la de logica/fechas.js); deporte: (clave) => nombre
export function cosasDelMes({ clave, eventos = [], programados = [], retos = [], competiciones = [], partes, deporte = (k) => k }) {
  const del = (f) => !!f && f.startsWith(clave);
  const out = [];
  for (const e of eventos) {
    const p = partes(e.empieza_en);
    if (!del(p.fecha)) continue;
    out.push({ clave: `e-${e.id}`, tipo: 'evento', fecha: p.fecha, hora: p.hora, titulo: e.titulo, detalle: null, x: e });
  }
  for (const x of programados) {
    if (!x?.publicar_en) continue;
    const p = partes(x.publicar_en);
    if (!del(p.fecha)) continue;
    const enc = x.tipo === 'encuesta';
    out.push({ clave: `p-${x.id}`, tipo: 'programado', fecha: p.fecha, hora: p.hora,
      titulo: enc ? 'Encuesta programada' : 'Aviso programado', detalle: recorta(x.texto), x });
  }
  for (const r of retos) {
    const desde = d10(r.desde), hasta = d10(r.hasta);
    if (del(desde)) out.push({ clave: `r-${r.id}-a`, tipo: 'reto', fecha: desde, hora: null, titulo: `Empieza el reto \u00ab${r.titulo}\u00bb`, detalle: null, x: r });
    if (hasta !== desde && del(hasta)) out.push({ clave: `r-${r.id}-b`, tipo: 'reto', fecha: hasta, hora: null, titulo: `Acaba el reto \u00ab${r.titulo}\u00bb`, detalle: null, x: r });
  }
  for (const c of competiciones) {
    const f = d10(c.fecha);
    if (!del(f)) continue;
    out.push({ clave: `c-${c.id}`, tipo: 'competicion', fecha: f, hora: null,
      titulo: `Compite ${c.nombre}: ${c.titulo}`, detalle: [deporte(c.deporte), c.lugar].filter(Boolean).join(' \u00b7 '), x: c });
  }
  // Por día; dentro del día, lo que no tiene hora primero (retos y competiciones duran el día) y luego por hora
  const orden = { reto: 0, competicion: 1, evento: 2, programado: 3 };
  return out.sort((a, b) => a.fecha.localeCompare(b.fecha)
    || (a.hora ? 1 : 0) - (b.hora ? 1 : 0)
    || String(a.hora || '').localeCompare(String(b.hora || ''))
    || orden[a.tipo] - orden[b.tipo]
    || String(a.titulo).localeCompare(String(b.titulo), 'es'));
}

// Cuántas hay de cada tipo (para la leyenda): solo los tipos con alguna
export function cuentaPorTipo(cosas) {
  const n = {};
  for (const c of cosas) n[c.tipo] = (n[c.tipo] || 0) + 1;
  return TIPOS_CALENDARIO.filter(([k]) => n[k]).map(([k, t]) => ({ tipo: k, texto: t, n: n[k] }));
}

// La etiqueta de un día para los lectores de pantalla: «lunes 22 de diciembre: 3 en el calendario (hoy)»
export const textoDiaCalendario = (dia, n, esHoy, fmt) => `${fmt(dia)}${n ? `: ${n} en el calendario` : ''}${esHoy ? ' (hoy)' : ''}`;
