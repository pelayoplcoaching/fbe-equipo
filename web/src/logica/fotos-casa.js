// (9/12/2026, nutricion) Las fotos de la casa del recetario: una foto propia por receta, todas con la misma mesa, la misma
// vajilla y la misma luz, servidas como archivos de la app (web/imagenes/casa/, datos/imagenes-casa.json) y unidas a cada
// receta por su nombre (datos/fotos-casa.json: nombre en limpio -> numero de foto). La receta que aun no tiene la suya sigue
// con la que tenia. Aqui no hay nada del navegador: se prueba en test/fotos-casa.test.mjs.

// El nombre, en limpio: sin tildes, en minusculas, sin signos y con un solo espacio (asi «Çilbir» y «cilbir» son la misma)
export const claveReceta = (nombre) => String(nombre || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  .replace(/[^a-z0-9]+/g, ' ').trim();

// (17/12/2026) Nombres que han cambiado: mientras la base aún tenga el de antes, la receta sigue con su foto
export const NOMBRE_ANTES = {
  'heura al estilo fajita con arroz y alubias': 'tiras vegetales al estilo fajita con arroz y alubias',
  'hamburguesa de heura al plato con ensalada': 'hamburguesa vegetal al plato con ensalada',
};

// La imagen de la casa de una receta (su id en la lista de imagenes), o null si aun no tiene
export function idFotoCasa(nombres, nombre) {
  const k = NOMBRE_ANTES[claveReceta(nombre)] || claveReceta(nombre);
  const f = k && nombres ? nombres[k] : null;
  return f ? `casa-${f}` : null;
}
