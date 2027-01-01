// (1/1/2027, pedido de Pelayo) Los borradores de la semana que viene de todos, de una vez: a quién le toca, qué semana, y por
// qué a alguno no se le prepara solo. Lógica pura: las lecturas y lo que se guarda, en datos/borradores-semana.js.
import { lunesDe, sumarDias, desdeISO } from './fechas.js';
import { esCarrera } from './semana-natural.js';
import { leerRegistro } from './motor/index.js';

export const AJUSTE_COPIA = { n: 1, kg: 'igual', rpe: 0, rir: 0, reps: 0 };
const deFuerza = (s) => (s.tipo || 'fuerza') === 'fuerza';

// Qué semana se le prepara. falta: 'siguiente' (la del lunes que viene) o 'esta' (la que corre, si está sin publicar hasta el jueves;
// de viernes en adelante ya no tiene sentido y se dice). Devuelve { objetivo, base, destino } (base y destino pueden faltar)
export function semanasDelAtleta({ semanas = [], falta, hoy }) {
  const lunes = lunesDe(hoy), objetivo = falta === 'esta' ? lunes : sumarDias(lunes, 7);
  const destino = semanas.find((w) => w.fecha_inicio === objetivo) || null;
  const base = destino ? semanas.find((w) => w.numero === destino.numero - 1) || null : semanas.find((w) => w.fecha_inicio === sumarDias(objetivo, -7)) || null;
  return { objetivo, base, destino };
}

// Cómo está cada uno antes de tocar nada:
//   por_preparar   se le prepara
//   sin_terminar   le quedan sesiones de la semana y la semana no ha acabado: aún no se le prepara
//   borrador       ya tiene borrador hecho con las reglas FBE
//   tuya           su semana ya la has empezado tú a mano: no se toca
//   nada_hecho     acabó la semana sin hacer ninguna sesión: no hay de dónde partir
//   acaba          su bloque termina: le toca uno nuevo
//   esta_vacia     tampoco tiene publicada la que corre, y ya es viernes o más tarde
//   pausa          está en pausa esa semana
// sesiones: { semana_id: [] } (con tipo, completada, cardio) · carril: le va la carrera por calendario
export function estadoDe({ falta, hoy, base, destino, sesiones = {}, pausa = null, carril = false }) {
  if (pausa) return { estado: 'pausa' };
  if (falta === 'esta' && [0, 5, 6].includes(desdeISO(hoy).getDay())) return { estado: 'esta_vacia' };
  if (!destino) return { estado: base ? 'acaba' : 'nada_hecho' };
  const registro = leerRegistro(destino.propuesta_motor);
  if (registro) return { estado: 'borrador', cuenta: cuentaDeRegistro(registro) };
  const suyas = sesiones[destino.id] || [];
  const soloCarreras = suyas.length > 0 && suyas.every((s) => esCarrera(s) && !s.completada);
  if (suyas.some(deFuerza)) return { estado: 'tuya', copia: true };   // puede ser una copia sin tocar: se mira al preparar
  if (suyas.length && !(soloCarreras && carril)) return { estado: 'tuya' };
  return deLaBase({ base, sesiones, hoy });
}
// La semana de la que se parte: cuántas sesiones de fuerza hizo
export function deLaBase({ base, sesiones = {}, hoy }) {
  const ss = (base && sesiones[base.id] || []).filter(deFuerza), hechas = ss.filter((s) => s.completada).length;
  const acabada = !base?.fecha_inicio || sumarDias(base.fecha_inicio, 7) <= hoy;
  return { estado: ss.length && hechas < ss.length && !acabada ? 'sin_terminar' : !hechas ? 'nada_hecho' : 'por_preparar', hechas, total: ss.length };
}

// Lo que cambia, contado por tipos: { kilos, reps, series, baja, igual }
const CLASE = { subir: 'kilos', reps: 'reps', peaking: 'reps', series: 'series', bajar: 'baja', menos: 'baja', descarga: 'baja', vuelta: 'baja', mantenimiento: 'baja' };
export function contar(filas) {
  const c = { kilos: 0, reps: 0, series: 0, baja: 0, igual: 0 };
  for (const { tipo, aplicada } of filas) c[(aplicada && CLASE[tipo]) || 'igual'] += 1;
  return c;
}
export const cuentaDeRegistro = (registro) => contar((registro?.filas || []).filter((x) => x.d !== 'fuera').map((x) => ({ tipo: x.t, aplicada: x.d === 'aplicada' || x.d === 'alternativa' })));
// «Suben kilos en 6, una repetición más en 9 e igual en 2»
export function textoCuenta(c) {
  if (!c) return '';
  const de = (n, t) => (n ? `${t} en ${n}` : null);
  const xs = [de(c.kilos, 'más kilos'), de(c.reps, 'más repeticiones'), de(c.series, 'una serie más'), de(c.baja, 'menos carga'), de(c.igual, 'igual')].filter(Boolean);
  if (!xs.length) return 'Sin ejercicios de fuerza';
  const t = xs.length === 1 ? xs[0] : `${xs.slice(0, -1).join(', ')} ${xs[xs.length - 1].startsWith('i') ? 'e' : 'y'} ${xs[xs.length - 1]}`;
  return t.charAt(0).toUpperCase() + t.slice(1);
}

// Lo que conviene mirar en el borrador de cada uno, en corto
const SEMANA = { repetir: 'Semana a medias: sin cambios', vuelta: 'Vuelve de un parón: sin cambios', mantenimiento: 'En mantenimiento: sin cambios', descarga: 'Semana de descarga' };
export function queMirar({ r, vistas = [], marcadas = new Set(), fijos = new Set(), checkin = null, hechas = 0, total = 0 }) {
  const out = [], n = (k, uno, varios) => k > 0 && out.push(k === 1 ? uno : `${k} ${varios}`);
  if (SEMANA[r.semana.tipo]) out.push(SEMANA[r.semana.tipo]);
  if (r.descarga.propuesta) out.push(r.descarga.recomendada ? 'Descarga recomendada' : 'Podría tocar descarga');
  if (total > hechas && r.semana.tipo !== 'repetir') out.push(`Hizo ${hechas} de ${total} sesiones`);
  if (!checkin) out.push('Sin check-in todavía');
  else if ([checkin.energia, checkin.recuperacion].some((x) => x != null && Number(x) <= 2)) out.push('Energía o recuperación baja');
  const marca = (m) => vistas.filter((v) => marcadas.has(v.f.pauta_id) && v.f.progresion?.marca === m).length;
  n(marca('atasco'), '1 atascado: baja un 10 %', 'atascados: bajan un 10 %');
  n(marca('baja_salto'), '1 baja un salto', 'bajan un salto');
  n(vistas.filter((v) => v.f.tipo === 'tope').length, '1 sin peso siguiente', 'sin peso siguiente');
  n(vistas.filter((v) => (v.f.avisos || []).some((a) => a.tipo === 'molestia')).length, 'Molestias en 1 ejercicio', 'ejercicios con molestias');
  n(vistas.filter((v) => v.cambia && !marcadas.has(v.f.pauta_id) && !(v.actual && fijos.has(v.actual.ejercicio_id)) && r.semana.tipo === 'normal').length, '1 dudoso, sin tocar', 'dudosos, sin tocar');
  n(vistas.filter((v) => /sin RPE|falta el RPE/i.test(v.f.motivo || '')).length, '1 sin RPE apuntado', 'sin RPE apuntado');
  return out;
}
