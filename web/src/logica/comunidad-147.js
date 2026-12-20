// (147, 20/12/2026) La comunidad, tanda B2 (quinta parte): quedadas de verdad. Lo puro: lo usan la app, la demo y las pruebas.

// ---------- Salidas de carrera en grupo ----------
export const RITMO = /^[3-9]:[0-5][0-9]$/;
export const MAX_RITMOS = 4;
// «5:00, 5:30 6:00» → ['5:00', '5:30', '6:00'] (sin repetir), o { error }
export function leerRitmos(t) {
  const partes = String(t || '').split(/[\s,;/]+/).map((x) => x.trim()).filter(Boolean).map((x) => x.replace(/^(\d)[.'h](\d\d)$/, '$1:$2'));
  if (!partes.length) return { error: 'Pon al menos un ritmo, como 5:30' };
  if (partes.some((x) => !RITMO.test(x))) return { error: 'Cada ritmo, en minutos y segundos por km, como 5:30 (de 3:00 a 9:59)' };
  const unicos = [...new Set(partes)];
  if (unicos.length > MAX_RITMOS) return { error: 'Como mucho 4 ritmos' };
  return { ritmos: unicos.sort() };
}
export const kmValido = (km) => Number.isFinite(Number(km)) && Number(km) >= 1 && Number(km) <= 50 && Math.round(Number(km) * 10) === Number(km) * 10;
export const textoKm = (km) => `${String(Number(km)).replace('.', ',')} km`;
export const textoCarrera = (c) => (c ? `Salida de carrera: ${textoKm(c.km)}, a ${c.ritmos.map((r) => `${r}/km`).join(', ')}` : '');
// Los grupos de un evento: [{ ritmo, nombres }] en el orden de la salida (también los vacíos)
export function gruposRitmo(carrera, filas = []) {
  if (!carrera) return [];
  return carrera.ritmos.map((r) => ({ ritmo: r, nombres: filas.filter((x) => x.ritmo === r).map((x) => x.nombre) }));
}

// ---------- Asistencia de verdad ----------
// ¿Se puede confirmar ahora? (como la base: de media hora antes a seis horas después, si no está cancelado)
export function eventoAbierto(e, ahora = Date.now()) {
  if (!e || e.cancelado_en) return false;
  const t = Date.parse(e.empieza_en);
  return ahora >= t - 30 * 60e3 && ahora <= t + 6 * 3600e3;
}
export const yaEmpezo = (e, ahora = Date.now()) => !!e && ahora >= Date.parse(e.empieza_en);
export const limpiarCodigo = (t) => String(t || '').replace(/\D/g, '').slice(0, 4);
export const RESULTADO_ESTUVE = {
  ok: '¡Hecho! Consta que estuviste',
  ya: 'Ya constaba que estuviste',
  mal: 'Ese no es el código: pídeselo otra vez a quien organiza',
  tope: 'Demasiados intentos: con este evento ya no se puede',
  cerrado: 'Ya no se puede confirmar: era hasta seis horas después de empezar',
};
// «Fuisteis 6» (o «Fuisteis 1»); quien mira, si estuvo, en primera persona
export const textoFuisteis = (n, yo = false) => (yo ? `Fuimos ${n}` : `Fueron ${n}`);
export function nombresPresentes(nombres = [], max = 4) {
  if (!nombres.length) return '';
  if (nombres.length <= max) return nombres.length === 1 ? nombres[0] : `${nombres.slice(0, -1).join(', ')} y ${nombres[nombres.length - 1]}`;
  return `${nombres.slice(0, max).join(', ')} y ${nombres.length - max} más`;
}
