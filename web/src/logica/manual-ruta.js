// (Manual de la app, 14/12/2026) Lo poco del manual que necesita la app al abrir (sin sus textos, que van en su trozo:
// logica/manual.js): si se ve y la ruta de la dirección. Los textos esperan el visto bueno de Pelayo: hasta entonces,
// MANUAL_PUBLICADO: Pelayo dio el visto bueno a los textos el 15/12/2026 a las 08:53 («Te doy el visto bueno a los textos»);
// desde la v0.326 lo ven todos. Con false, solo lo verían el coach (en Ajustes) y la demo con «?previa=1».
export const MANUAL_PUBLICADO = true;

// ¿Se ve el manual? Publicado, a todos; si no, al coach (su vista previa) y en la demo con «?previa=1»
// (15/12/2026) Quien va por su cuenta (FBE Esencial) aún no lo ve: varias fichas hablan de «tu coach», y FBE Esencial no
// tiene coach (lo vio la prueba de punta a punta al publicarlo). Sale cuando Pelayo apruebe sus frases sin coach.
export const MANUAL_ESENCIAL = false;
export function verManual({ coach = false, demo = false, previa = false, porSuCuenta = false, publicado = MANUAL_PUBLICADO, esencial = MANUAL_ESENCIAL } = {}) {
  if (porSuCuenta && !esencial && !coach && !(demo && previa)) return false;
  return !!(publicado || coach || (demo && previa));
}

// La ruta del manual en la dirección: «manual», «manual/sesion» o «manual/sesion/apuntar» → { cap, ficha } (los ids
// tal cual: el manual comprueba que existen); null si la dirección no es del manual
export function rutaManual(h) {
  const m = /^manual(?:\/([a-z0-9-]+))?(?:\/([a-z0-9-]+))?$/.exec(String(h || '').replace(/^#/, ''));
  return m ? { cap: m[1] || null, ficha: m[2] || null } : null;
}

// «?previa=1» en la dirección (la demo enseña lo que aún no está publicado)
export const conPrevia = () => { try { return new URLSearchParams(location.search).get('previa') === '1'; } catch { return false; } };
