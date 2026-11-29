// (app de iPhone) Actualizar la web de la app sin pasar por Apple (opción A, aprobada por Pelayo el 29/11/2026): la app
// lleva su copia de la web y, al abrirse, mira el manifiesto publicado con la web; si hay una versión nueva, baja solo los
// archivos que han cambiado (los demás los copia de lo que ya tiene) y la usa la vez siguiente (ui/app-arranque.js, con
// @capgo/capacitor-updater en modo propio; el manifiesto lo escribe scripts/build.mjs).
// NATIVO: la versión de lo nativo de la app (plugins y permisos). Súbela cuando cambie lo nativo y se suba a Apple una
// app nueva: una web que lo necesite no se manda a una app más vieja.
export const NATIVO = 1;
export const WEB_APP = 'https://atletas.fuerzabasadaenevidencia.com/';
export const MANIFIESTO_APP = 'app/manifiesto.json';
// ¿a es más nueva que b? (0.306.0 frente a 0.305.2)
export function versionMayor(a, b) {
  const x = String(a || '').split('.').map(Number), y = String(b || '').split('.').map(Number);
  for (let i = 0; i < Math.max(x.length, y.length); i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return d > 0; }
  return false;
}
