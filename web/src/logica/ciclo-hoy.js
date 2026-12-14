// (Nativas, 14/12/2026: Pelayo, «según tu criterio») El día del ciclo que enseña Hoy: solo con «Tu ciclo» activado en
// este móvil, de esta cuenta y de hoy (guardado: lo de la clave fbe-salud-extra). Sin fase ni consejos: es el mismo dato que ve en su tabla de Salud.
export function cicloDeHoy(guardado, atleta, hoy) {
  const c = guardado?.ciclo_hoy;
  if (!guardado || !atleta || guardado.atleta !== atleta || guardado.ciclo !== true || !c || c.f !== hoy) return null;
  const d = Number(c.d);
  return Number.isInteger(d) && d >= 1 && d <= 60 ? d : null;
}
