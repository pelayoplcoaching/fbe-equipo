// (27/12/2026, las seis mejoras de FBE Esencial, 5; clave 'dos_regalo', migración 158) El plan para dos y el regalo, en la app: qué
// se dice en cada momento. Se compran en la web; aquí, quien paga invita a la otra persona, quien recibe un regalo ve hasta cuándo
// dura y quien ya tiene cuenta usa el código en ella. Lógica pura (test/dos-regalo.test.mjs).
import { enlaceInvitacion } from './esencial-altas.js';
import { fechaLarga } from './esencial-alta.js';
import { textoMeses, fechaConAnio } from './regalo.js';
import { sumarDias, diasEntre } from './fechas.js';

export const CLAVE_DOS = 'dos_regalo';
const pila = (n) => String(n || '').trim().split(/\s+/)[0] || '';
const dia = (iso) => String(iso || '').slice(0, 10);
// (el regalo acaba al empezar el día «hasta»: el último día suyo es el de antes)
export const ultimoDia = (r) => sumarDias(dia(r.hasta), -1);
export const DIAS_AVISO_FIN = 21;

// ¿Sale en Hoy? d: esencial_dos() → 'invitar' | 'esperando' | 'caducada' | null
export const avisoDos = (d) => (d?.soy !== 'titular' ? null : { sin: 'invitar', invitada: 'esperando', caducada: 'caducada' }[d.estado] || null);
// r: mi_regalo() → 'acabado' | 'acaba' (los últimos 21 días) | 'empieza' (hasta que acaba su primera semana) | null
export function avisoRegalo(r, hoy) {
  if (!r) return null;
  if (r.acabado) return 'acabado';
  if (diasEntre(hoy, dia(r.hasta)) <= DIAS_AVISO_FIN) return 'acaba';
  return hoy < sumarDias(dia(r.inicio), 7) ? 'empieza' : null;
}

export const TEXTOS_DOS = {
  titulo: 'Tu plan para dos',
  sin: 'Falta la otra persona. Tendrá su propio plan, con su cuestionario, sus pesos y su cuenta.',
  esperando: (d) => `${pila(d.otra)} aún no ha entrado. Su enlace vale hasta el ${fechaLarga(dia(d.caduca))}.`,
  caducada: (d) => `El enlace de ${pila(d.otra)} ha caducado. Haz otro y mándaselo.`,
  dentro: (d) => `${pila(d.otra)} ya está dentro. Cada semana que cumplís suma en vuestra racha.`,
  segunda: (d) => `Tu FBE Esencial va en el plan de ${pila(d.otra)}. Tu plan es solo tuyo: de ti solo se ve si has cumplido la semana, en la racha compartida.`,
  mandado: 'El enlace sirve una sola vez. Si haces otro, este deja de valer.',
  quitar: (d) => (d.estado === 'dentro' ? `${pila(d.otra)} deja de tener FBE Esencial y conserva su historial. Después puedes invitar a otra persona.` : `La invitación de ${pila(d.otra)} deja de valer. Después puedes invitar a otra persona.`),
  salir: 'Tu FBE Esencial se para hoy. Tu historial se queda.',
  pago: (d) => `No ha entrado el último cobro del plan de ${pila(d.otra)}. En cuanto se cobre, tu plan sigue donde lo dejaste.`,
};
// El mensaje para mandárselo. i: esencial_dos_invitar()
export function mensajeDos(i, url) {
  return `Hola, ${pila(i.nombre)}. Tienes tu sitio en mi plan de FBE Esencial. Abre este enlace, que ya lleva tu código, y activa tu cuenta: ${enlaceInvitacion(url, i.codigo, true)}\n`
    + `Sirve una sola vez, hasta el ${fechaLarga(dia(i.caduca))}. Empiezas el ${fechaLarga(dia(i.inicio))}. Si ya tienes cuenta de FBE Esencial, ábrelo con ella iniciada y conservas tu historial.`;
}

export const TEXTOS_REGALO = {
  titulo: (r) => (r.de ? `Te lo regala ${r.de}` : 'Tu regalo'),
  tituloFin: (a) => (a === 'acabado' ? 'Tu regalo ha terminado' : 'Tu regalo se acaba'),
  dura: (r) => `${textoMeses(r.meses)} de FBE Esencial, hasta el ${fechaConAnio(ultimoDia(r))}. No se renueva y no se te cobra nada.`,
  acaba: (r) => `Dura hasta el ${fechaLarga(ultimoDia(r))}. No se renueva y no se te cobra nada.`,
  acabado: (r) => `Duró hasta el ${fechaLarga(ultimoDia(r))}. Puedes ver tu historial y descargar tus datos.`,
  seguir: 'Si quieres seguir, en la página de FBE Esencial tienes cómo hacerlo. Usa el correo de esta cuenta y continúas donde lo dejaste.',
  sinBaja: 'No tienes nada que cancelar: es un regalo, no se renueva y no se te cobra nada.',
};

export const TEXTOS_CODIGO = {
  titulo: 'Tienes un código de FBE Esencial',
  cuerpo: 'Puedes usarlo en esta cuenta. Tu plan y tu historial se quedan como están.',
  boton: 'Usarlo en mi cuenta',
};
// La respuesta de esencial_usar_codigo → { ok, texto, ojo }
export function resultadoCodigo(r) {
  if (!r?.ok) {
    return { ok: false, texto: {
      seguimiento: 'Llevas la asesoría de FBE Coaching, así que este código no te hace falta. Puedes dárselo a otra persona.',
      demasiados: 'Demasiados intentos con códigos que no valen. Prueba dentro de una hora.',
      propio: 'Este código es el de la persona que invitas: mándaselo a ella.',
    }[r?.error] || 'Ese código no vale: puede que esté mal escrito, que se haya usado o que haya caducado.' };
  }
  return r.que === 'dos'
    ? { ok: true, texto: 'Listo: ya estás en el plan para dos.', ojo: r.otra ? 'Sigues pagando tu propia suscripción. Date de baja en ella para no pagar dos veces.' : null }
    : { ok: true, texto: `Listo: tu regalo dura hasta el ${fechaConAnio(ultimoDia(r))}.`, ojo: r.otra ? 'Sigues con tu suscripción de siempre. Si no quieres pagarla mientras dure el regalo, date de baja en ella.' : null };
}
