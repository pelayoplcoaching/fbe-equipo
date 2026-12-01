// Protocolos FBE (propuesta del 1/12/2026, Claude Doc «Protocolos FBE: el marco y el primero»): hábitos con evidencia que
// cada atleta puede activar, con su recordatorio según el protocolo y su «Hecho» en Hoy (migración 115).
// Salen de los tipos del libro de protocolos que lee Pelayo, pasados por la evidencia y escritos con nuestras palabras (sin
// el nombre del autor ni textos del libro). Seis secciones de los diez tipos: Relaciones, Creatividad y Aprendizaje se
// quedan fuera (se salen de FBE) y el microbioma va dentro de Alimentación.
//
// Cada protocolo: su sección, su ilustración, la frase (y una corta, para la tarjeta de Hoy), el sello de la evidencia, cómo hacerlo, por qué funciona, sus
// preguntas, cuándo consultar antes, sus fuentes y su recordatorio. Las secciones sin protocolos salen con «Pronto».
// La pestaña se ve con algún protocolo (logica/protocolos-ver.js, HAY_PROTOCOLOS, aparte para que esto no vaya al arranque).

export const IMG_PORTADA = 'protocolos';
export const IMG_PRONTO = 'protocolos-pronto';

export const SECCIONES_PROTOCOLOS = [
  { id: 'sueno', titulo: 'Sueño', frase: 'Dormir mejor para recuperar mejor', img: 'protocolos-sueno' },
  { id: 'luz', titulo: 'Luz', frase: 'La luz del día ordena tu reloj', img: 'protocolos-luz' },
  { id: 'estres', titulo: 'Control del estrés', frase: 'Bajar revoluciones cuando lo necesitas', img: 'protocolos-estres' },
  { id: 'movimiento', titulo: 'Movimiento y entrenamiento', frase: 'Lo que suma a lo que ya entrenas', img: 'protocolos-movimiento' },
  { id: 'alimentacion', titulo: 'Alimentación', frase: 'Hábitos que valen con o sin plan de comida', img: 'protocolos-alimentacion' },
  { id: 'motivacion', titulo: 'Motivación y constancia', frase: 'Ponértelo fácil para no fallar', img: 'protocolos-motivacion' },
];

// Las del marco, para lo que llegue después («¿Me sirve?») y lo que ya se usa (el recordatorio y el «Hecho»)
export const IMG_MARCO = { recordatorio: 'protocolos-recordatorio', hecho: 'protocolos-hecho', meSirve: 'protocolos-me-sirve' };

export const SELLOS = {
  solida: ['Evidencia sólida', 'ok'],
  prometedora: ['Evidencia prometedora', 'morado'],
  debil: ['Evidencia débil', 'aviso'],
};

// Como mucho, a la vez (lo mismo que la migración 115)
export const MAX_ACTIVOS = 3;

// Los protocolos aprobados (texto aprobado por Pelayo: documento «Protocolos FBE: el marco y el primero»)
export const PROTOCOLOS = [
  {
    id: 'luz-manana', seccion: 'luz', titulo: 'Luz natural por la mañana', img: 'protocolo-luz-manana',
    corto: 'Unos minutos fuera, en la primera hora tras levantarte',
    frase: 'Sal fuera en la primera hora después de levantarte: la luz del día pone en hora tu reloj interno y te ayuda a dormir mejor por la noche.',
    sello: 'solida', selloPor: 'La luz de la mañana adelanta el reloj interno; los minutos son orientativos.',
    recordatorio: { pregunta: '¿A qué hora te levantas?', defecto: '07:00', minutos: 30, trasAmanecer: true },
    // Las ilustraciones de apoyo (1/12/2026, de Pelayo; propuesta en el Doc): cuánto rato según el cielo (en el paso 2, con sus
    // minutos, que pone la app: las imágenes no llevan números), moverse mientras (paso 3), el reloj interno y fuera o tras el
    // cristal (en «Por qué funciona») y madrugar (en su pregunta). Si falta una imagen, su sitio no sale.
    apoyo: {
      tira: { paso: 1, imagenes: [['protocolo-luz-sol', 'Con sol', '5-10 min'], ['protocolo-luz-nublado', 'Nublado', 'Unos 15 min'], ['protocolo-luz-encapotado', 'Muy encapotado', '30 min o más']] },
      pasos: { 2: 'protocolo-luz-paseo' },
      porque: ['protocolo-luz-reloj', 'protocolo-luz-ventana'],
      preguntas: { 0: 'protocolo-luz-madrugar' },
    },
    pasos: [
      'En la primera hora tras levantarte, sal fuera. Cuanto antes, mejor.',
      'Unos 5-10 minutos si hace sol, unos 15 si está nublado y 30 o más si está muy encapotado.',
      'No hace falta estar quieto: camina, ve andando al trabajo, saca al perro o tómate el café fuera. Y sumas pasos.',
      'Con la cara al cielo abierto. Nunca mires al sol directamente: si deslumbra, aparta la vista.',
      'Las gafas graduadas y las lentillas valen. Esos minutos, si puedes, sin gafas de sol.',
    ],
    porque: 'Tu reloj interno dura algo más de 24 horas y se pone en hora cada día con la luz que entra por los ojos. La luz fuerte de la mañana lo adelanta: estás más despierto de día y por la noche te entra el sueño a una hora más razonable. Dentro de casa suele haber al menos diez veces menos luz que fuera, incluso nublado.',
    preguntas: [
      ['¿Y si me levanto antes de que amanezca?', 'Enciende las luces de casa al levantarte y sal en cuanto haya luz; de camino al trabajo cuenta. En invierno puede ayudar una lámpara de luz intensa (10.000 lux), pero no es necesaria.'],
      ['¿Sirve si está nublado?', 'Sí: fuera hay mucha más luz que dentro aunque esté gris. Ese día, más rato.'],
      ['¿Vale a través de la ventana o del coche?', 'Mucho menos. Mejor que nada, pero si puedes, sal.'],
      ['¿Puedo llevar gafas o lentillas?', 'Sí. Las de sol, mejor quítatelas esos minutos, salvo que te las haya indicado tu oftalmólogo.'],
      ['¿Me puede dañar los ojos o la piel?', 'Por la mañana el sol pega mucho menos que al mediodía. No mires al sol directamente.'],
      ['¿Tengo que ver el amanecer?', 'No. Lo que cuenta es la luz de la primera hora después de levantarte.'],
      ['¿Y si un día no puedo?', 'No pasa nada: tu reloj depende de lo que haces varios días seguidos, no de uno.'],
      ['¿Cuenta si entreno fuera por la mañana?', 'Sí, y suma dos veces: luz y movimiento.'],
    ],
    consulta: 'Consulta antes si tienes trastorno bipolar o una enfermedad de la retina, o si tomas medicación que da fotosensibilidad (por la piel, sobre todo en verano). Lo mismo si vas a usar una lámpara de luz intensa.',
    fuentes: [
      ['Brown y cols., PLoS Biol 2022', 'Recomendaciones de luz de día, tarde y noche (consenso de expertos)', '10.1371/journal.pbio.3001571'],
      ['Khalsa y cols., J Physiol 2003', 'La luz fuerte adelanta o retrasa el reloj según la hora', '10.1113/jphysiol.2003.040477'],
      ['Wright y cols., Curr Biol 2013', 'El reloj interno con solo luz natural', '10.1016/j.cub.2013.06.039'],
      ['Stothard y cols., Curr Biol 2017', 'Un fin de semana de luz natural adelanta el reloj', '10.1016/j.cub.2016.12.041'],
      ['Figueiro y cols., Sleep Health 2017', 'Más luz por la mañana y mejor sueño en oficinistas', '10.1016/j.sleh.2017.03.005'],
      ['Windred y cols., PNAS 2024', 'Días más luminosos, noches más oscuras y salud (88.905 personas)', '10.1073/pnas.2405924121'],
    ],
  },
];

export const protocoloPorId = (id, lista = PROTOCOLOS) => lista.find((p) => p.id === id) || null;
export const protocolosDe = (seccion, lista = PROTOCOLOS) => lista.filter((p) => p.seccion === seccion);
export const hayProtocolos = (lista = PROTOCOLOS) => lista.length > 0;
export function resumenSeccion(seccion, lista = PROTOCOLOS) {
  const n = protocolosDe(seccion, lista).length;
  return n ? `${n} ${n === 1 ? 'protocolo' : 'protocolos'}` : 'Pronto';
}

// La hora del recordatorio a partir de la que pregunta el protocolo («07:00» + 30 min → «07:30»), entre las 5:00 y las 23:30
const aMin = (h) => (/^([01]\d|2[0-3]):[0-5]\d$/.test(h || '') ? Number(h.slice(0, 2)) * 60 + Number(h.slice(3)) : null);
const aHora = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
export function horaRecordatorio(hora, protocolo) {
  const m = aMin(hora);
  if (m == null) return null;
  return aHora(Math.min(23 * 60 + 30, Math.max(5 * 60, m + (protocolo?.recordatorio?.minutos || 0))));
}
// Y al revés, para enseñar la hora de levantarse que corresponde a un recordatorio guardado
export function horaDePregunta(aviso, protocolo) {
  const m = aMin(aviso);
  return m == null ? null : aHora(Math.max(0, m - (protocolo?.recordatorio?.minutos || 0)));
}
export const textoRecordatorio = (aviso, protocolo) => (!aviso ? 'Sin recordatorio'
  : `Recordatorio a las ${aviso}${protocolo?.recordatorio?.trasAmanecer ? ' (o al amanecer, si aún es de noche)' : ''}`);

// Lo suyo (lo que devuelve protocolos_de) de un protocolo: si lo tiene activo, su aviso, si lo ha hecho hoy y sus 7 días
function sumarDias(iso, d) { const t = new Date(`${iso}T12:00:00Z`); t.setUTCDate(t.getUTCDate() + d); return t.toISOString().slice(0, 10); }
export function estadoProtocolo(datos, id, hoy) {
  const fila = (datos?.protocolos || []).find((p) => p.protocolo === id && p.activo !== false) || null;
  const hechos = new Set((datos?.hechos || []).filter((h) => h.protocolo === id).map((h) => h.fecha));
  const semana = Array.from({ length: 7 }, (_, i) => { const f = sumarDias(hoy, i - 6); return { fecha: f, hecho: hechos.has(f) }; });
  return { activo: !!fila, aviso: fila?.aviso_hora || null, desde: fila?.desde || null, hoy: hechos.has(hoy), semana, hechos7: semana.filter((d) => d.hecho).length };
}
// Los activos, con su protocolo del catálogo (los que ya no estén en él no salen)
export function activosDe(datos, lista = PROTOCOLOS) {
  return (datos?.protocolos || []).filter((p) => p.activo !== false).map((p) => ({ fila: p, protocolo: protocoloPorId(p.protocolo, lista) })).filter((x) => x.protocolo);
}
// El cambio al marcar o desmarcar hoy (para que se vea al momento)
export function conHecho(datos, id, fecha, hecho) {
  const hechos = (datos?.hechos || []).filter((h) => !(h.protocolo === id && h.fecha === fecha));
  return { ...datos, hechos: hecho ? [...hechos, { protocolo: id, fecha }] : hechos };
}
