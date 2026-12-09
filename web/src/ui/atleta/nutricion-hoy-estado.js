// (9/12/2026, nutrición: unir lo que hay) Lo mínimo que «Tu menú de hoy» necesita saber de «Nutrición de hoy» para ofrecer
// «Apuntar el día con tu menú»: si su plan cuenta kcal y si hoy ya está apuntado. La tarjeta de nutrición lo dice aquí y la
// del menú lo escucha; al tocarlo, la del menú avisa (EVENTO_APUNTAR_MENU) y la de nutrición abre su hoja con el menú puesto.
import { useEffect, useState } from 'preact/hooks';

export const EVENTO_APUNTAR_MENU = 'fbe-apuntar-menu';
let estado = null;   // { fecha, cuenta, apuntado } | null (no hay tarjeta de nutrición a la vista)
const oyentes = new Set();
export function decirNutricionHoy(e) {
  const nuevo = e ? { fecha: e.fecha, cuenta: !!e.cuenta, apuntado: !!e.apuntado } : null;
  if (JSON.stringify(nuevo) === JSON.stringify(estado)) return;
  estado = nuevo;
  for (const fn of oyentes) fn();
}
export function useNutricionHoyEstado() {
  const [, pinta] = useState(0);
  useEffect(() => { const fn = () => pinta((x) => x + 1); oyentes.add(fn); return () => oyentes.delete(fn); }, []);
  return estado;
}
