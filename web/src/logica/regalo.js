// (27/12/2026, «13a 14a») FBE Esencial de regalo: 3 o 12 meses, un pago único en la web. Aquí, lo que comparten la función
// stripe-esencial (el correo a quien lo compra), la tarjeta para imprimir (regalo.html) y la app: la dirección de la tarjeta y sus
// frases. Los datos de la tarjeta van detrás de la almohadilla (#): no salen del navegador de quien la abre.
import { enlaceInvitacion } from './esencial-altas.js';

export const MESES_REGALO = [3, 12];
export const textoMeses = (m) => (Number(m) === 12 ? 'Un año' : `${Number(m)} meses`);
export const FORMATO_CODIGO = /^FBE-[A-Z2-9]{5}-[A-Z2-9]{5}$/;
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
// (con el año: el código vale doce meses)
export const fechaConAnio = (iso) => { const [a, m, d] = String(iso).slice(0, 10).split('-').map(Number); return `${d} de ${MESES[m - 1]} de ${a}`; };
const limpio = (t, max) => String(t || '').replace(/\s+/g, ' ').trim().slice(0, max);
const nombreDe = (t) => limpio(t, 60).split(' ')[0] || '';

// r: { codigo, meses, para, de, caduca } → https://atletas…/regalo.html#codigo=…&meses=3&para=Papá&de=Ana&hasta=2027-12-27
export function enlaceTarjeta(app, r) {
  const q = new URLSearchParams();
  q.set('codigo', r.codigo); q.set('meses', String(r.meses));
  if (limpio(r.para, 60)) q.set('para', limpio(r.para, 60));
  if (nombreDe(r.de)) q.set('de', nombreDe(r.de));
  if (r.caduca) q.set('hasta', String(r.caduca).slice(0, 10));
  return `${String(app || '').replace(/[?#].*$/, '').replace(/\/?$/, '/')}regalo.html#${q}`;
}
export function leerTarjeta(hash) {
  const q = new URLSearchParams(String(hash || '').replace(/^#/, ''));
  const codigo = String(q.get('codigo') || '').trim().toUpperCase(), meses = Number(q.get('meses')), hasta = q.get('hasta');
  if (!FORMATO_CODIGO.test(codigo) || !MESES_REGALO.includes(meses)) return null;
  return { codigo, meses, para: limpio(q.get('para'), 60), de: limpio(q.get('de'), 60), hasta: /^\d{4}-\d{2}-\d{2}$/.test(hasta || '') ? hasta : null };
}
export const enlaceRegalo = (app, codigo) => enlaceInvitacion(app, codigo, true);

// Las frases de la tarjeta
export const TEXTOS_TARJETA = {
  titulo: (r) => (r.para ? `Para ${r.para}` : 'Un regalo para ti'),
  que: (r) => `${textoMeses(r.meses)} de FBE Esencial`,
  detalle: 'Un plan de fuerza hecho para ti, en tu móvil: qué hacer cada día, con qué peso y cómo seguir.',
  de: (r) => (r.de ? `Te lo regala ${r.de}` : ''),
  pasos: ['Escanea el código o entra en atletas.fuerzabasadaenevidencia.com y toca «Activa tu cuenta».', 'Escribe tu código y responde al cuestionario.', 'Empiezas el lunes siguiente.'],
  pie: (r) => `${r.hasta ? `El código vale hasta el ${fechaConAnio(r.hasta)}. ` : ''}No se renueva ni se cobra nada después.`,
};

// El correo a quien lo compra
export const ASUNTO_REGALO = 'Tu regalo de FBE Esencial: el código y la tarjeta';
export function mensajeRegalo(r, app) {
  const n = nombreDe(r.nombre), tarjeta = enlaceTarjeta(app, { ...r, de: r.nombre }), dura = Number(r.meses) === 12 ? 'El año cuenta' : `Los ${r.meses} meses cuentan`;
  return {
    tarjeta,
    parrafos: [
      `${n ? `Hola, ${n}. ` : 'Hola. '}Gracias por regalar FBE Esencial: ${textoMeses(r.meses).toLowerCase()}${limpio(r.para, 60) ? ` para ${limpio(r.para, 60)}` : ''}.`,
      `Su código es ${r.codigo}.${r.caduca ? ` Vale hasta el ${fechaConAnio(r.caduca)} y sirve una sola vez.` : ' Sirve una sola vez.'}`,
      `Aquí tienes la tarjeta, para imprimirla o mandarla por el móvil: ${tarjeta}`,
      `Para usarlo, basta con abrir el enlace o escanear la tarjeta y activar la cuenta. Empieza el lunes siguiente al día en que lo use. ${dura} desde ese lunes.`,
      'Es un pago único: no se renueva y a esa persona no se le cobra nada. Si ya entrena con FBE Esencial, puede usar el código en su cuenta de siempre.',
      'Si tienes cualquier duda, responde a este correo.',
    ],
  };
}
