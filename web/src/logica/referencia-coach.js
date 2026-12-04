// (4/12/2026, capítulo de esfuerzo, punto 20) «Pedir serie de referencia»: en FBE Equipo la pide el coach, con un toque en
// el editor. Queda marcada en la nota del ejercicio (como la técnica de la última serie: sin datos nuevos), el atleta la
// ve en su sesión con la misma tarjeta que en FBE Esencial y el resultado le llega al coach en su revisión. La app no
// cambia nada de lo pautado: solo enseña lo que haría el motor.
import { lecturaReferencia } from './calibracion.js';

const fmt = (x) => String(Math.round(Number(x) * 2) / 2).replace('.', ',');

// ---------- La marca en la nota del ejercicio ----------
export const MARCA_REFERENCIA = 'Serie de referencia en la última serie.';
// (la tilde, escrita con su código: un carácter con tilde dentro de una expresión regular rompe la app empaquetada)
const RE_MARCA = /\s*Serie de referencia en la \u00faltima serie\./i;
export const pideReferencia = (nota) => RE_MARCA.test(String(nota || ''));
// La nota con la marca (si = true) o sin ella: lo demás que haya escrito el coach se queda como está
export function ponerReferencia(nota, si) {
  const resto = String(nota || '').replace(RE_MARCA, '').trim();
  return [resto, si ? MARCA_REFERENCIA : ''].filter(Boolean).join(' ') || null;
}
export const BOTON_PEDIR_REFERENCIA = 'Pedir serie de referencia';
export const BOTON_QUITAR_REFERENCIA = 'Serie de referencia pedida';

// ---------- Lo que lee el atleta al acabarla (la app no decide nada: se lo pasa a su coach) ----------
// lectura: la de lecturaReferencia → { titulo, texto } | null
export function lecturaConCoach(lectura) {
  if (!lectura) return null;
  const texto = lectura.clave === 'bien' ? 'Calculas bien: te sobraba lo que decías.'
    : lectura.clave === 'justo' ? 'Vas más justo de lo que apuntas. Tu coach lo verá en su revisión.'
      : `${lectura.clave === 'mucho' ? 'Te sobraban muchas más' : 'Te quedas algo corto'}: te sobraban ${fmt(lectura.real)}, no ${fmt(lectura.dicho)}. Tu coach lo verá en su revisión.`;
  return { ...lectura, texto, accion: null };
}

// ---------- Lo que lee el coach en su revisión ----------
// Lo que haría el motor de FBE Esencial con ese resultado (aquí no lo hace: lo decide el coach)
export const QUE_HARIA = { bien: 'Calcula bien: no hay que tocar nada.', algo: 'El motor subiría un salto.', mucho: 'El motor recalcularía el peso.', justo: 'El motor no subiría esta semana.' };
// refs: sus series de referencia ([{ fecha, ejercicio_id, dicho, real, ojo }]); lunes y fin: la semana; nombres: { id: nombre }
// → [{ id, texto, clave, ojo }] de las de esa semana, de la más reciente a la más antigua
export function referenciasDeLaSemana(refs = [], lunes, fin, nombres = {}) {
  return (refs || []).filter((r) => r && r.fecha >= lunes && r.fecha <= fin).sort((a, b) => String(b.fecha).localeCompare(String(a.fecha))).map((r) => {
    const l = lecturaReferencia({ real: r.real, dicho: r.dicho });
    const ej = String(nombres[r.ejercicio_id] || '').toLowerCase();
    const donde = ej ? ` en ${ej}` : '';
    const texto = r.ojo ? `Lo que viste en su vídeo${donde}: apuntaba que le sobraban ${fmt(r.dicho)} y viste ${Number(r.real) >= 4 ? '4 o más' : fmt(r.real)}.`
      : `Serie de referencia${donde}: apuntaba que le sobraban ${fmt(r.dicho)} y le sobraban ${fmt(r.real)}. ${l ? QUE_HARIA[l.clave] : ''}`.trim();
    return { id: r.id ?? `${r.fecha}-${r.ejercicio_id}`, texto, clave: l?.clave || null, ojo: !!r.ojo };
  });
}
