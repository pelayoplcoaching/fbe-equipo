// La comunidad, tanda del 19/12/2026 (aprobada por Pelayo a las 15:49 y a las 15:52: «Ponte con todo», «Ponte con todas»):
// lo que piden las piezas nuevas de Equipo que no necesitan nada nuevo en la base. Va aparte de datos/api.js, que se carga al
// abrir la app: la pantalla lo usa con comunidad1219(api, backend) (useComunidad1219, en ui/Comunidad1219.jsx).
import { hoyISO } from '../logica/fechas.js';
import { mesesDeAnio, resumenAnioEquipo } from '../logica/anio-equipo.js';
import { preguntasPendientes, resumenAusencia, compararConstancia } from '../logica/comunidad-1219.js';

const hechas = new WeakMap();
export function comunidad1219(api, b) {
  let f = hechas.get(api);
  if (!f) { f = crear(api, b); hechas.set(api, f); }
  return f;
}

function crear(api, b) {
  const f = {
    // «El año del equipo» (logica/anio-equipo.js): los «<Mes> en el equipo» del año sumados (comunidad_mes_equipo, 045), las
    // quedadas y quién ha entrado. Sin la 045 (o sin nada que contar), null
    async anioEquipo(anio, hoy = hoyISO()) {
      const meses = mesesDeAnio(anio, hoy);
      const [porMes, eventos, miembros] = await Promise.all([
        Promise.all(meses.map((m) => api.mesEquipoComunidad(m))),
        api.eventosComunidad({ desde: `${anio}-01-01T00:00:00.000Z` }).catch(() => null),
        api.miembrosComunidad(),
      ]);
      if (!porMes.some((x) => x?.equipo)) return null;
      return resumenAnioEquipo({ porMes, eventos, miembros }, anio, hoy);
    },
    // Las preguntas para el coach de los últimos 30 días que aún no tienen respuesta suya (logica/comunidad-1219.js), con
    // quién pregunta. Sin la 043 (los temas), null
    async preguntasPendientes() {
      const desde = new Date(Date.now() - 30 * 864e5).toISOString();
      let posts;
      try { posts = await b.select('comunidad_posts', { eq: { tema: 'pregunta' }, gte: { creado_en: desde }, cols: 'id,autor_id,texto,creado_en,oculta', order: [['creado_en', 'desc']], limit: 60 }); } catch { return null; }
      if (!posts.length) return [];
      const [comentarios, personas] = await Promise.all([
        b.select('comunidad_comentarios', { in: { post_id: posts.map((x) => x.id) }, cols: 'id,post_id,autor_id' }).catch(() => []),
        api.personasComunidad(),
      ]);
      return preguntasPendientes(posts.filter((x) => personas[x.autor_id]), comentarios, (id) => !!personas[id]?.coach)
        .map((x) => ({ ...x, autor: personas[x.autor_id] }));
    },
    // Tu primera semana en el equipo: qué pasos llevas (logica/comunidad-1219.js). Cada cosa, de lo que ya hay
    async primeraSemana() {
      const yo = api.uid();
      const [mios, reacciones, animos, intenciones] = await Promise.all([
        b.select('comunidad_posts', { eq: { autor_id: yo, tipo: 'post' }, cols: 'id', limit: 1 }).catch(() => []),
        b.select('comunidad_reacciones', { eq: { autor_id: yo }, cols: 'post_id', limit: 1 }).catch(() => []),
        api.animosComunidad().catch(() => null),
        api.intencionesComunidad().catch(() => []),
      ]);
      return { publicado: mios.length > 0, reaccionado: reacciones.length > 0, animado: (animos?.mandados?.size || 0) > 0, intencion: (intenciones || []).some((x) => x.soy_yo) };
    },
    // Tú y otra persona (logica/comunidad-1219.js): la semana, la racha y las insignias de los dos, y lo que tenéis en común.
    // retosOtro: los títulos de sus retos conseguidos (los trae su perfil). null si alguno de los dos no sale en el ranking
    async comparar(otroId, retosOtro = []) {
      const yo = api.uid();
      const [ranking, miembro, insignias, retos] = await Promise.all([
        api.rankingComunidad(), api.miembroComunidad(), api.insigniasComunidad().catch(() => ({})), api.retosComunidad().catch(() => []),
      ]);
      return compararConstancia({ ranking, otroId, yoFuera: !!miembro?.sin_ranking, insYo: insignias[yo] || [], insOtro: insignias[otroId] || [],
        retosYo: retos.filter((r) => r.conseguido).map((r) => r.titulo), retosOtro });
    },
    // Cuándo se publicó el último aviso del coach que ya se ve (para el punto de la pestaña «Avisos»); sin ninguno, null
    async ultimoAviso() {
      const filas = await b.select('comunidad_posts', { eq: { tipo: 'aviso' }, cols: 'id,creado_en', order: [['creado_en', 'desc']], limit: 3 }).catch(() => []);
      return filas.find((x) => Date.parse(x.creado_en) <= Date.now() + 20000)?.creado_en || null;
    },
    // «Mientras no estabas»: lo que ha pasado desde la última visita (ultima: ISO). Con menos de dos semanas fuera, null
    async ausencia(ultima, hoy = hoyISO()) {
      if (!resumenAusencia({}, ultima)) return null;
      const yo = api.uid();
      const [posts, retos, miembros, eventos, personas] = await Promise.all([
        b.select('comunidad_posts', { gte: { creado_en: ultima }, cols: 'id,autor_id,creado_en,tipo', order: [['creado_en', 'desc']], limit: 200 }).catch(() => []),
        b.select('comunidad_retos', { gte: { creado_en: ultima }, cols: 'id,creado_en,hasta' }).catch(() => []),
        api.miembrosComunidad(),
        b.select('comunidad_eventos', { gte: { creado_en: ultima }, cols: 'id,creado_en,empieza_en,cancelado_en' }).catch(() => []),
        api.personasComunidad(),
      ]);
      return resumenAusencia({
        posts: posts.filter((x) => x.tipo !== 'momento' && personas[x.autor_id]).map((x) => ({ ...x, mio: x.autor_id === yo, autor: personas[x.autor_id] })),
        retos, miembros, eventos,
      }, ultima, { hoy, yo });
    },
  };
  return f;
}
