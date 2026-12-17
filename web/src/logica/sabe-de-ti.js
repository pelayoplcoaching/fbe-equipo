// (ajustes, 17/12/2026, punto 4) «Lo que la app sabe de ti», en FBE Esencial: todo lo que la app usa para elegir tu rutina
// y para preparar cada semana, con lo que cambia cada cosa y dónde se cambia. Idea de Whoop («My Memory», mayo de 2026).
// Lógica pura. Lo que dice cada dato sale del código que lo usa (para que no prometa nada que la app no hace):
//   · la rutina: recomendar() de logica/esencial-catalogo.js y necesitaPrimeras() de logica/esencial-gustos.js;
//   · cada semana: logica/esencial-motor.js (lo que apuntas, el check-in, la descarga por señales), dolor-sesion.js (las
//     molestias, reglas M3-M7), esencial-vida.js («Me voy de viaje») y la temporada con menos tiempo;
//   · lo que no lo cambia: lo que prefieres evitar (solo lo ve el editor del coach) y «Lo tuyo».
// ir: la clave de «#hoy/<clave>» que abre su hoja en «¿Qué necesitas?» (AVISO_ABRE de esencial-respuestas.js).
import { EXPERIENCIA, LUGARES, MATERIAL, OBJETIVOS } from './cuestionario.js';
import { GUSTOS } from './esencial-gustos.js';

const de = (lista, k) => (lista.find(([v]) => v === k) || [])[1] || null;
const gusto = (id, v) => de(GUSTOS.find((p) => p.id === id)?.opciones || [], v);
const unir = (xs) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} y ${xs[xs.length - 1]}`);

// c: su cuestionario (con c.gustos). → [{ id, titulo, pie, datos: [{ id, t, v, cambia, ir?, boton? }], ir?, boton? }]
export function loQueSabe(c = {}) {
  const g = (c && typeof c.gustos === 'object' && c.gustos) || {};
  const dias = Math.round(Number(c?.dias_semana)) || null;
  const min = Number(c?.minutos_sesion) || null;
  const mat = Array.isArray(c?.material) ? c.material.map((m) => de(MATERIAL, m)).filter(Boolean) : [];
  const objetivos = (Array.isArray(c?.objetivos) ? c.objetivos : c?.objetivo ? [c.objetivo] : []).map((o) => de(OBJETIVOS, o)).filter(Boolean);
  const lugar = de(LUGARES, c?.lugar);
  const rutina = [
    { id: 'experiencia', t: 'Tu experiencia', v: de(EXPERIENCIA, c?.experiencia),
      cambia: 'Si nunca has entrenado fuerza, empiezas por «Primeras 4 semanas». Después, solo te recomienda rutinas de tu nivel (uno menos si llevas meses parado o no te manejas con los movimientos básicos).' },
    { id: 'dias', t: 'Tus días a la semana', v: dias ? `${dias} ${dias === 1 ? 'día' : 'días'}` : null, ir: 'sabe_dias', boton: 'Cambiar mis días',
      cambia: 'Las rutinas de esos días. Con poca experiencia, o con 60 años o más, te recomienda como mucho 4.' },
    { id: 'minutos', t: 'Tiempo por sesión', v: min ? `${min} minutos` : null,
      cambia: 'Con 45 minutos o menos, suben las rutinas de sesiones más cortas.' },
    { id: 'lugar', t: 'Dónde entrenas y con qué', v: [lugar, mat.length ? unir(mat).toLowerCase() : null].filter(Boolean).join(': ') || null, ir: 'sabe_sitio', boton: 'Entreno en otro sitio',
      cambia: 'En casa, solo las rutinas que se hacen con tu material. En el gimnasio, las de barra solo si te manejas con ella.' },
    { id: 'objetivo', t: 'Tu objetivo', v: objetivos.length ? objetivos.join(' · ') : null,
      cambia: 'Si buscas ganar músculo, suben las rutinas pensadas para eso.' },
    { id: 'prioridad', t: 'Qué quieres priorizar', v: gusto('prioridad', g.prioridad),
      cambia: 'Glúteo y pierna, torso o tus marcas en los básicos: sube la opción de rutina que más lo trabaja.' },
    { id: 'otro', t: 'Otro deporte', v: gusto('otro', g.otro),
      cambia: 'Si corres o haces otro deporte, van primero las rutinas pensadas para acompañarlo.' },
    { id: 'mayor', t: '60 años o más', v: gusto('mayor', g.mayor),
      cambia: 'Van primero las que dejan un día de descanso entre sesiones, y nunca más de cuatro días.' },
  ];
  return [
    { id: 'rutina', titulo: 'Para elegir tu rutina', pie: 'Lo usa al empezar y cada vez que cambias de rutina (lo normal, cada 12 semanas). De tu cuestionario y de «Tus gustos».',
      datos: rutina, ir: 'rutina', boton: 'Cambiar de rutina' },
    { id: 'semana', titulo: 'Para preparar cada semana', pie: 'Cada semana, la app prepara la siguiente con esto, y te dice el porqué de cada cambio.',
      datos: [
        { id: 'series', t: 'Lo que apuntas en cada serie', cambia: 'Los kilos, las repeticiones y las que te sobraban: según eso, cada ejercicio sube, repite o baja.' },
        { id: 'checkin', t: 'Tu check-in', cambia: 'Con la energía o la recuperación bajas, no te añade series.' },
        { id: 'molestia', t: 'Si te duele algo', ir: 'molestia', boton: 'Me duele algo',
          cambia: 'Mientras dura, los ejercicios que cargan esa zona no suben; si va a más, baja la carga o pasa a otro ejercicio.' },
        { id: 'viaje', t: 'Si te vas de viaje', ir: 'sabe_viaje', boton: 'Me voy de viaje',
          cambia: 'Esas semanas, una rutina de viaje; a la vuelta, la tuya con tus kilos.' },
        { id: 'temporada', t: 'Si viene una temporada con menos tiempo', ir: 'sabe_temporada', boton: 'Viene una temporada con menos tiempo',
          cambia: 'Esas semanas, un plan mínimo para no perder lo ganado.' },
        { id: 'senales', t: 'Si dos semanas seguidas llegas regular o mal y tus marcas bajan', cambia: 'Te adelanta la semana de descarga.' },
      ] },
    { id: 'nada', titulo: 'Lo que guardas y no cambia tu plan', pie: 'Sirve para la app y para ti, pero no toca tu rutina ni tus kilos.',
      datos: [
        { id: 'evitar', t: 'Lo que prefieres evitar', ir: 'sabe_ejercicio', boton: 'Cambiar un ejercicio',
          cambia: 'No quita ejercicios de tu rutina: para eso, «Cambiar un ejercicio».' },
        { id: 'pruebas', t: 'Tus pruebas', cambia: 'Te dicen cómo estás; los resultados no cambian tu plan.' },
        { id: 'tuyo', t: 'Lo tuyo', cambia: 'Tu porqué, tus tres ejercicios, tu música, tus guardias y lo demás: para tu día a día en la app.' },
      ] },
  ];
}
