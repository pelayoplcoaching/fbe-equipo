// (4/12/2026, capítulo de distribución y frecuencia, punto 9, decisión B; aprobado por Pelayo el 3/12/2026 a las 20:35)
// FBE Esencial: el arranque suave. Las dos primeras semanas de una rutina de cuerpo entero de 4 o 5 días (los mismos
// músculos en días seguidos), el esfuerzo pautado baja a «te sobran 3 o más»; después, lo normal. Sin interruptor: es
// prudencia y no quita trabajo. No guarda nada ni cambia la pauta: se calcula con la fecha en que empezó la rutina (su
// bloque) y cambia lo que se enseña en la sesión; el motor lee lo que hizo con lo que apuntó. Lógica pura.
export const ARRANQUE = { semanas: 2, sobran: 3, rpe: 7 };
export const TEXTO_ARRANQUE = 'Estas dos primeras semanas de tu rutina, con margen: que te sobren 3 o más. Así las agujetas no estropean la sesión del día siguiente.';

// Las de cuerpo entero de 4 y 5 días del catálogo («4 días · Full body · …», como esCuerpoEnteroLargo de esencial-catalogo.js)
export const esCuerpoEnteroLargoNombre = (nombre) => /^[45] d\u00edas \u00b7 Full body( \u00b7 |$)/.test(String(nombre || ''));
const dias = (a, b) => Math.round((Date.parse(`${String(b).slice(0, 10)}T12:00:00Z`) - Date.parse(`${String(a).slice(0, 10)}T12:00:00Z`)) / 864e5);

// bloque: { nombre, fecha_inicio, es_plantilla }; lunes: el de la semana de la sesión → ¿toca el arranque suave?
export function enArranqueSuave({ bloque = null, lunes = null } = {}) {
  if (!bloque || bloque.es_plantilla || !bloque.fecha_inicio || !lunes || !esCuerpoEnteroLargoNombre(bloque.nombre)) return false;
  const d = dias(bloque.fecha_inicio, lunes);
  return Number.isFinite(d) && d >= 0 && d < ARRANQUE.semanas * 7;
}

// Los ejercicios de la sesión con el esfuerzo del arranque: «te sobran» 3 o más (o RPE 7 como mucho); lo que va por
// tiempo, igual. Sin arranque, tal cual.
const n = (x) => (x === null || x === undefined || x === '' || !Number.isFinite(Number(x)) ? null : Number(x));
export function conArranqueSuave(pautas = [], si = false) {
  if (!si) return pautas;
  return (pautas || []).map((p) => {
    if (!p || p.ejercicio?.por_tiempo) return p;
    const rir = n(p.rir_objetivo), rpe = n(p.rpe_objetivo);
    const det = Array.isArray(p.series_detalle) ? p.series_detalle.map((x) => (n(x?.rpe) > ARRANQUE.rpe ? { ...x, rpe: ARRANQUE.rpe } : x)) : p.series_detalle;
    if (rir != null) return rir < ARRANQUE.sobran ? { ...p, rir_objetivo: ARRANQUE.sobran, series_detalle: det } : { ...p, series_detalle: det };
    if (rpe != null) return rpe > ARRANQUE.rpe ? { ...p, rpe_objetivo: ARRANQUE.rpe, series_detalle: det } : { ...p, series_detalle: det };
    return { ...p, rir_objetivo: ARRANQUE.sobran, series_detalle: det };
  });
}
