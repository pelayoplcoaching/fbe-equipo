// (150, 20/12/2026) La comunidad, tanda B2 (octava parte): la pareja del mes y la cápsula del tiempo. Lo puro (sin base ni
// pantalla): lo usan la app, la demo y las pruebas.
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
// '2027-02-01' → 'febrero'
export const nombreMes = (iso) => (/^\d{4}-\d{2}/.test(String(iso || '')) ? MESES[Number(String(iso).slice(5, 7)) - 1] || '' : '');

// ---------- La pareja del mes ----------
// Lo que dice la tarjeta según cómo está: { titulo, texto }
export function estadoPareja(p) {
  if (!p) return null;
  const mes = nombreMes(p.mes);
  if (!p.apuntado && !p.tengo) return { titulo: 'La pareja del mes', texto: 'Cada mes, conoce a otra persona del equipo, al azar. Solo entre quienes se apuntan.' };
  if (!p.tengo) return { titulo: 'La pareja del mes', texto: 'Te has apuntado. Las parejas salen al empezar cada mes: la tuya, en el próximo.' };
  if (!p.pareja) return { titulo: `Tu pareja de ${mes}`, texto: 'Este mes os habéis apuntado impares y te has quedado sin pareja. El mes que viene, otra vuelta.' };
  return { titulo: `Tu pareja de ${mes}`, texto: p.me_saluda ? `${p.pareja.nombre} te ha saludado 👋` : 'Salúdala: le llega un aviso.' };
}
export const textoParejasCoach = (p) => (p?.coach ? `${p.apuntados} ${Number(p.apuntados) === 1 ? 'apuntado' : 'apuntados'} · ${p.parejas} ${Number(p.parejas) === 1 ? 'pareja' : 'parejas'} este mes` : '');

// ---------- La cápsula del tiempo ----------
export const MIN_CAPSULA = 3;
export const MAX_CAPSULA = 1000;
export const capsulaValida = (t) => { const s = String(t ?? '').trim(); return s.length >= MIN_CAPSULA && s.length <= MAX_CAPSULA; };
// Qué se enseña: 'escribir' (enero y febrero), 'abierta' (diciembre, si hay), 'cerrada' (el resto del año, si hay) o null
export function vistaCapsula(c) {
  if (!c) return null;
  if (c.escribir) return 'escribir';
  if (c.hay && c.abierta) return 'abierta';
  if (c.hay) return 'cerrada';
  return null;
}
