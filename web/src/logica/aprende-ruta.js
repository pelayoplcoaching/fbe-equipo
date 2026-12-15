// (App Store, 15/12/2026) Los enlaces de «Aprende»: los que abre el buscador del iPhone (Spotlight) y los que se comparten.
//   #aprende/guia/<clave>[/<sección>]  una guía (y, si viene, esa sección: su número, «sueltas» o «ideas»)
//   #aprende/ficha/<id>                la ficha de técnica de un ejercicio
//   #aprende/buscar/<texto>            «Aprende» con ese texto buscado (las palabras del glosario)
// Fuera de la app (en otro iPhone con la app, el enlace la abre: enlaces universales; si no, la web) se comparte con la
// dirección de la web de los atletas: en la app la dirección es capacitor://, que no vale para nadie más.
export const WEB_ATLETAS = 'https://atletas.fuerzabasadaenevidencia.com/';
const SECCION = /^(\d{1,3}|sueltas|ideas)$/;
export const CLAVE = /^[a-z0-9][a-z0-9_-]{0,60}$/;
export function rutaAprende(h) {
  const m = /^#?aprende\/(guia|ficha|buscar)\/(.+)$/.exec(String(h || ''));
  if (!m) return null;
  let resto;
  try { resto = decodeURIComponent(m[2]); } catch { return null; }
  if (m[1] === 'guia') {
    const [clave, seccion] = resto.split('/');
    if (!CLAVE.test(clave)) return null;
    return { tipo: 'guia', valor: clave, seccion: seccion && SECCION.test(seccion) ? (/^\d+$/.test(seccion) ? Number(seccion) : seccion) : null };
  }
  if (m[1] === 'ficha') return /^[A-Za-z0-9-]{1,40}$/.test(resto) ? { tipo: 'ficha', valor: resto, seccion: null } : null;
  const t = resto.replace(/\s+/g, ' ').trim().slice(0, 60);
  return t.length >= 2 ? { tipo: 'buscar', valor: t, seccion: null } : null;
}
export function rutaDe(tipo, valor, seccion = null) {
  if (tipo === 'guia') return `#aprende/guia/${valor}${seccion != null ? `/${seccion}` : ''}`;
  if (tipo === 'ficha') return `#aprende/ficha/${valor}`;
  return `#aprende/buscar/${encodeURIComponent(String(valor || '').trim().slice(0, 60))}`;
}
export function enlaceAprende(tipo, valor, loc = typeof location !== 'undefined' ? location : null) {
  const web = loc && /^https?:$/.test(loc.protocol || '') ? `${loc.origin}${loc.pathname}` : WEB_ATLETAS;
  return `${web}${rutaDe(tipo, valor)}`;
}
