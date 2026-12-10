// (9/12/2026) «Agua repartida en el día» (protocolo 21): el contador de vasos, aparte y pequeño para que la tarjeta de Hoy no
// arrastre los textos de Alimentación. Un vaso, 250 ml. Sin hábito: la meta orientativa de 6-8 vasos (1,5-2 litros de
// bebida); el «hecho» se ofrece desde 6. Con el hábito «Agua» que pone el coach (en litros o en ml), su objetivo manda y cada
// vaso le suma 250 ml (así no se apunta dos veces). Sin hábito, los vasos del día se quedan en este móvil.
export const VASO_L = 0.25;
export const META_VASOS = [6, 8];
export const MAX_VASOS = 40;
const num = (v) => (v == null || v === '' || !Number.isFinite(Number(v)) ? null : Number(v));
const unidad = (h) => String(h?.unidad || '').trim().toLowerCase().replace(/\.$/, '');
const enMl = (h) => unidad(h) === 'ml';
// Un hábito de agua que se apunta en cantidad: el icono del agua (o que se llame «Agua…»), en litros o en ml, de «al menos»
export const esHabitoAgua = (h) => !!h && h.activo !== false && h.tipo !== 'si_no' && h.sentido !== 'como_mucho'
  && (h.icono === 'agua' || /^agua\b/i.test(String(h.nombre || '').trim())) && ['l', 'litro', 'litros', 'ml'].includes(unidad(h));
// Lo que suma un vaso al hábito, en su unidad
export const vasoEn = (h) => (enMl(h) ? 250 : VASO_L);
export function metaAgua(habito = null) {
  const obj = num(habito?.objetivo);
  if (esHabitoAgua(habito) && obj > 0) { const v = Math.max(1, Math.round(obj / vasoEn(habito))); return { min: v, max: v, deHabito: true }; }
  return { min: META_VASOS[0], max: META_VASOS[1], deHabito: false };
}
// Lo apuntado en el hábito, en vasos (redondeado al más cercano)
export const vasosDe = (valor, h = null) => Math.max(0, Math.round((num(valor) || 0) / vasoEn(h)));
// Un vaso más (o menos) sobre lo apuntado en el hábito, sin perder lo que no sea un vaso justo; a cero o menos, se borra (null)
export function conVaso(valor, h = null, signo = 1) {
  const v = Math.round(((num(valor) || 0) + signo * vasoEn(h)) * 100) / 100;
  return v <= 0 ? null : Math.min(v, MAX_VASOS * vasoEn(h));
}
export function textoVasos(n, meta) {
  const m = meta.min === meta.max ? `${meta.max}` : `${meta.min}-${meta.max}`;
  return `${n} ${n === 1 ? 'vaso' : 'vasos'} de ${m}`;
}
export const aguaCumplida = (n, meta) => n >= meta.min;
// Los vasos de hoy sin hábito, en este móvil: { fecha, n } (otro día, cero)
export const CLAVE_VASOS = 'fbe-protocolos-agua';
export function vasosGuardados(guardado, hoy) { return guardado && guardado.fecha === hoy ? Math.max(0, Math.min(MAX_VASOS, Math.round(num(guardado.n) || 0))) : 0; }
