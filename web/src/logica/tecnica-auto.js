// (19/12/2026, análisis automático de los vídeos, puntos 1, 3 y 4; visto bueno de Pelayo: «1, 2, 3, 4, me fío de tu
// criterio») Lo que no depende de la pantalla ni del modelo: con los puntos del cuerpo de cada fotograma (los del modelo,
// en el propio móvil), las repeticiones, su recorrido y su ritmo, unas pocas comprobaciones por ejercicio y, antes de
// grabar, si el encuadre vale. Nada de esto sale del dispositivo ni se guarda.
//
// Cómo decide (propuesta del 19/12, «claude/propuesta-analisis-video-atletas.md» del proyecto):
//   · Mide solo lo que se mide bien con una cámara: de lado, la profundidad, el recorrido, el tronco, la trayectoria, el
//     ritmo y las repeticiones; de frente, poco más que la rodilla (y con margen). El plano de la cámara es lo que más
//     cambia los ángulos (Turner 2026): si el vídeo no está grabado como pide el ejercicio, no se comprueba lo que depende
//     de eso y se dice cómo grabarlo.
//   · Solo afirma lo que ve con claridad: si los puntos que hacen falta no se ven en la mayor parte de la repetición, esa
//     comprobación no sale. Los umbrales son amplios a propósito: mejor callar que corregir mal.
//   · Una cosa a mejorar (la primera, por importancia), como Tonal o Tempo; lo demás, a la vista de quien quiera verlo.
//   · Los criterios y las frases salen de las fichas de técnica de Pelayo (bajar «todo lo que puedas sin que la zona lumbar
//     se redondee», «cadera y pecho a la vez», la barra pegada, quieta en el suelo entre repeticiones, «tibias verticales»,
//     «si necesitas un golpe de rodillas, sobra peso»…). Nada de nota de 0 a 100 ni de avisos de lesión.
//
// Entradas: fotos [{ t, kp: [[x, y, visibilidad] × 33] }] (x e y de 0 a 1, como los da el modelo; t en s del vídeo),
// w y h (el tamaño del vídeo, para que los ángulos no se deformen) y el ejercicio ({ nombre, grupos_musculares, tipo }).
import { PUNTOS_POSE, VISIBLE_MIN, angulo, inclinacionTronco, repeticiones } from './analisis.js';
import { patronEjercicio } from './diseno.js';
import { normal as sinTildes } from './busqueda.js';

const esNum = (x) => typeof x === 'number' && Number.isFinite(x);
const r1 = (x) => Math.round(x * 10) / 10;
const r2 = (x) => Math.round(x * 100) / 100;
const mediana = (xs) => { const v = xs.filter(esNum).sort((a, b) => a - b); if (!v.length) return null; const m = v.length >> 1; return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2; };

// Los puntos de MediaPipe Pose que se usan aquí: [izquierda, derecha]
const IDX = { ...PUNTOS_POSE, nariz: [0, 0], boca: [9, 10], oreja: [7, 8] };

// ---------------------------------------------------------------- qué ejercicio es
// Los básicos, por su nombre (de más concreto a menos); el resto, por su patrón (solo lo común: repeticiones, recorrido y
// bajada). punto: lo que se sigue para contar repeticiones (sube en la subida); vistas: con qué encuadre se pueden medir
// sus comprobaciones (las que dependen del ángulo de la cámara).
const BASICOS = [
  ['hip_thrust', /\b(hip ?thrust|empuje de cadera|puentes? de gluteos?|glute bridge)\b/],
  ['rumano', /\b(rumano|rdl|piernas? rigidas?|stiff)\b/],
  ['peso_muerto', /\b(peso muerto|deadlift)\b/],
  ['unilateral', /\b(zancadas?|lunges?|bulgaras?|split ?squat|sentadilla dividida|step[- ]?ups?|subidas? al (cajon|banco))\b/],
  ['sentadilla', /\b(sentadillas?|squat|goblet)\b/],
  ['banca', /\b(press (de )?banca|bench|press plano|press inclinado|press declinado)\b/],
  ['press_militar', /\b(press militar|militar|press de hombros?|press hombros?|overhead|ohp|press por encima|shoulder press)\b/],
  ['dominada', /\b(dominadas?|chin-?ups?|pull-?ups?)\b/],
  ['remo', /\b(remos?|rows?|pendlay|yates)\b/],
];
// Lo que no es un básico aunque lo parezca por el nombre
const NO_BASICO = /\b(maquina|smith|multipower|hack|prensa|pendulo|jaca|belt|push press|remo al menton|al cuello|asistid[ao]s?|negativas?|isometric[ao]s?|una pierna|unilateral|pistol)\b/;
export const REGLAS_AUTO = {
  sentadilla: { punto: 'cadera', vistas: ['lado', '45'], orden: ['profundidad', 'pecho_cadera', 'talones', 'recorrido_igual', 'bajada'] },
  peso_muerto: { punto: 'muneca', vistas: ['lado'], orden: ['barra_pegada', 'despegue', 'bloqueo', 'rebote', 'recorrido_igual'] },
  rumano: { punto: 'muneca', vistas: ['lado'], orden: ['barra_pegada', 'bloqueo_cadera', 'recorrido_igual', 'bajada'] },
  hip_thrust: { punto: 'cadera', vistas: ['lado'], orden: ['extension', 'tibias', 'recorrido_igual', 'bajada'] },
  banca: { punto: 'muneca', vistas: ['lado', '45'], orden: ['recorrido_pecho', 'bloqueo_codos', 'pausa_pecho', 'recorrido_igual', 'bajada'] },
  press_militar: { punto: 'muneca', vistas: ['lado', '45'], orden: ['rodillas', 'tronco_recto', 'bloqueo_arriba', 'recorrido_igual', 'bajada'] },
  unilateral: { punto: 'cadera', vistas: ['frente', '45', 'lado'], orden: ['profundidad_u', 'rodilla_dentro', 'recorrido_igual', 'bajada'] },
  dominada: { punto: 'hombro', vistas: ['frente', '45', 'lado'], orden: ['barbilla', 'brazos_abajo', 'recorrido_igual', 'bajada'] },
  remo: { punto: 'muneca', vistas: ['lado', '45'], orden: ['tronco_quieto', 'estirar_abajo', 'recorrido_igual', 'bajada'] },
  otro: { punto: null, vistas: ['lado', '45', 'frente'], orden: ['recorrido_igual', 'bajada'] },
};
// Qué se sigue en lo que no es un básico, según su patrón
const PUNTO_PATRON = { sentadilla: 'cadera', unilateral: 'cadera', bisagra: 'cadera', empuje_h: 'muneca', empuje_v: 'muneca', tiron_h: 'muneca', tiron_v: 'hombro', brazo: 'muneca', pierna: null, core: null, cardio: null, otro: null };

export function reglaDe(ejercicio = null) {
  const nombre = ejercicio?.nombre || '';
  const t = ` ${sinTildes(nombre)} `.replace(/[()/,.;:]+/g, ' ').replace(/\s+/g, ' ');
  const patron = patronEjercicio(nombre, ejercicio?.grupos_musculares || [], ejercicio?.tipo || []);
  let clave = 'otro';
  if (!NO_BASICO.test(t)) for (const [k, re] of BASICOS) if (re.test(t)) { clave = k; break; }
  const base = REGLAS_AUTO[clave];
  return { clave, patron, ...base, punto: base.punto || PUNTO_PATRON[patron] || null };
}

// ---------------------------------------------------------------- puntos de un fotograma
// Un punto en píxeles si se ve lo bastante (lado: 'izq' | 'der'; 'medio': el centro de los dos, si se ven los dos)
function pto(kp, nombre, lado, w, h, min = VISIBLE_MIN) {
  const [i, d] = IDX[nombre];
  const q = (j) => { const p = kp?.[j]; return p && esNum(p[0]) && esNum(p[1]) && (p[2] == null || p[2] >= min) ? [p[0] * w, p[1] * h] : null; };
  if (lado === 'medio') { const a = q(i), b = q(d); return a && b ? [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] : null; }
  return q(lado === 'der' ? d : i);
}
// Lo mismo, aunque se vea poco (para medir la posición de algo que el modelo estima igualmente, como el hombro de atrás)
const ptoAunque = (kp, nombre, lado, w, h) => pto(kp, nombre, lado, w, h, 0);
const dist = (a, b) => (a && b ? Math.hypot(a[0] - b[0], a[1] - b[1]) : null);

// El lado que mira a la cámara: el que mejor se ve
export function ladoDe(fotos) {
  let iz = 0, de = 0;
  for (const f of fotos || []) for (const n of ['hombro', 'codo', 'muneca', 'cadera', 'rodilla', 'tobillo']) { iz += f.kp?.[IDX[n][0]]?.[2] || 0; de += f.kp?.[IDX[n][1]]?.[2] || 0; }
  return de > iz ? 'der' : 'izq';
}

// ---------------------------------------------------------------- de lado, de frente o a 45°
// Lo separados que se ven los dos hombros y las dos caderas, comparado con lo largo que se ve el tronco: de lado, uno tapa
// al otro (cerca de 0); de frente, se ven a la anchura del cuerpo (más de la mitad del tronco). Sirve también tumbado.
export function separacionDe(kp, w = 1, h = 1) {
  const hi = ptoAunque(kp, 'hombro', 'izq', w, h), hd = ptoAunque(kp, 'hombro', 'der', w, h);
  const ci = ptoAunque(kp, 'cadera', 'izq', w, h), cd = ptoAunque(kp, 'cadera', 'der', w, h);
  if (!hi || !hd || !ci || !cd) return null;
  const tronco = dist([(hi[0] + hd[0]) / 2, (hi[1] + hd[1]) / 2], [(ci[0] + cd[0]) / 2, (ci[1] + cd[1]) / 2]);
  if (!(tronco > 0)) return null;
  return (dist(hi, hd) + dist(ci, cd)) / 2 / tronco;
}
export const VISTA_LADO_MAX = 0.25;
export const VISTA_FRENTE_MIN = 0.45;
export const vistaDeSeparacion = (s) => (!esNum(s) ? null : s < VISTA_LADO_MAX ? 'lado' : s > VISTA_FRENTE_MIN ? 'frente' : '45');
export function vistaDe(fotos, w = 1, h = 1) {
  const s = mediana((fotos || []).map((f) => separacionDe(f.kp, w, h)));
  return { vista: vistaDeSeparacion(s), separacion: s == null ? null : r2(s) };
}

// ---------------------------------------------------------------- antes de grabar: el encuadre
// Con los puntos de la cámara en directo: si se ve a alguien, si se le ve entero, si ocupa lo bastante y si está como pide
// el ejercicio (vista: 'lado' | 'frente' | '45'). → { estado: 'ok' | 'ajustar' | 'nadie', motivo, texto }
export const TEXTOS_ENCUADRE = {
  nadie: 'No te veo: ponte delante de la cámara.',
  pies: 'Que se te vean los pies: aleja el móvil o bájalo un poco.',
  cabeza: 'Que se te vea la cabeza: aleja el móvil un paso.',
  lados: 'Te sales por un lado: ponte en el centro.',
  pequeno: 'Acércate un poco: casi no se te ve.',
  lado: 'Ponte de lado a la cámara.',
  frente: 'Ponte de frente a la cámara.',
  ok: 'Bien encuadrado.',
};
const CUERPO = ['nariz', 'hombro', 'cadera', 'rodilla', 'tobillo'];
export function revisarEncuadre(kp, { vista = 'lado', w = 1, h = 1 } = {}) {
  const r = (motivo) => ({ estado: motivo === 'ok' ? 'ok' : motivo === 'nadie' ? 'nadie' : 'ajustar', motivo, texto: TEXTOS_ENCUADRE[motivo] });
  if (!Array.isArray(kp) || kp.length < 33) return r('nadie');
  const vis = (n) => Math.max(kp[IDX[n][0]]?.[2] || 0, kp[IDX[n][1]]?.[2] || 0);
  // ¿Hay alguien? (los hombros y las caderas, al menos)
  if (vis('hombro') < VISIBLE_MIN || vis('cadera') < VISIBLE_MIN) return r('nadie');
  // ¿Se le ve entero? Un punto que no se ve, o que está pegado al borde
  const borde = 0.02;
  const pies = ['tobillo', 'talon'].map((n) => [kp[IDX[n][0]], kp[IDX[n][1]]]).flat().filter(Boolean);
  if (vis('tobillo') < VISIBLE_MIN || pies.some((p) => p[2] >= VISIBLE_MIN && p[1] > 1 - borde)) return r('pies');
  const nariz = kp[IDX.nariz[0]];
  if (!nariz || (nariz[2] ?? 0) < VISIBLE_MIN || nariz[1] < borde) return r('cabeza');
  const xs = CUERPO.flatMap((n) => IDX[n].map((j) => kp[j]).filter((p) => p && (p[2] ?? 0) >= VISIBLE_MIN)).map((p) => p[0]);
  if (xs.some((x) => x < borde || x > 1 - borde)) return r('lados');
  // ¿Ocupa lo bastante? (de pie o tumbado: lo que mide su caja en la imagen)
  const ps = CUERPO.flatMap((n) => IDX[n].map((j) => kp[j]).filter((p) => p && (p[2] ?? 0) >= VISIBLE_MIN));
  const ancho = Math.max(...ps.map((p) => p[0])) - Math.min(...ps.map((p) => p[0]));
  const alto = Math.max(...ps.map((p) => p[1])) - Math.min(...ps.map((p) => p[1]));
  if (Math.max(ancho, alto) < 0.35) return r('pequeno');
  // ¿Como pide el ejercicio? (a 45° vale casi todo)
  const v = vistaDeSeparacion(separacionDe(kp, w, h));
  if (vista === 'lado' && v === 'frente') return r('lado');
  if (vista === 'frente' && v === 'lado') return r('frente');
  return r('ok');
}
// Lo último que se ha visto en directo, para no cambiar el aviso con cada fotograma: el mismo resultado n veces seguidas
export function crearEstabilizador(n = 3) {
  let ultimo = null, veces = 0, mostrado = null;
  return (res) => {
    const k = res?.motivo || 'nadie';
    if (k === ultimo) veces++; else { ultimo = k; veces = 1; }
    if (veces >= n || mostrado == null) mostrado = res;
    return mostrado;
  };
}

// ---------------------------------------------------------------- después de grabar: la serie
// Las frases (de las fichas de Pelayo): mejorar es lo que se dice como «Para la próxima»; bien, lo que se dice como «Bien».
export const TEXTOS_COMPROBACION = {
  profundidad: { bien: 'Buena profundidad.', mejorar: 'Baja algo más: todo lo que puedas sin que la zona lumbar se redondee.' },
  pecho_cadera: { bien: 'Al subir, la cadera y el pecho suben a la vez.', mejorar: 'Al subir, que suban a la vez la cadera y el pecho.' },
  talones: { bien: 'Talones apoyados.', mejorar: 'Mantén los talones apoyados: empuja el suelo con todo el pie.' },
  barra_pegada: { bien: 'La barra va pegada a las piernas.', mejorar: 'Lleva la barra pegada a las piernas, por encima del medio pie.' },
  despegue: { bien: 'Al despegar, la cadera y los hombros suben a la vez.', mejorar: 'Al despegar, que suban a la vez la cadera y los hombros.' },
  bloqueo: { bien: 'Terminas de pie del todo.', mejorar: 'Termina de pie del todo: cadera y rodillas estiradas arriba.' },
  bloqueo_cadera: { bien: 'Arriba, la cadera se estira del todo.', mejorar: 'Arriba, estira la cadera del todo antes de volver a bajar.' },
  rebote: { bien: 'La barra para en el suelo entre repeticiones.', mejorar: 'Entre repetición y repetición, deja la barra quieta un segundo en el suelo: sin rebotar.' },
  extension: { bien: 'Arriba, la cadera queda en línea con el tronco.', mejorar: 'Arriba, sube hasta que la cadera quede en línea con el tronco.' },
  tibias: { bien: 'Arriba, las tibias quedan verticales.', mejorar: 'Coloca los pies para que, arriba, las tibias queden verticales.' },
  recorrido_pecho: { bien: 'Bajas la barra hasta el pecho.', mejorar: 'Baja la barra hasta la parte baja del pecho.' },
  bloqueo_codos: { bien: 'Arriba, estiras los brazos.', mejorar: 'Arriba, estira los brazos del todo.' },
  pausa_pecho: { bien: 'Paras un instante abajo, sin rebotar.', mejorar: 'Para un instante abajo, sin rebotar la barra en el pecho.' },
  rodillas: { bien: 'Subes la barra sin ayudarte de las rodillas.', mejorar: 'Si para subirla necesitas un golpe de rodillas, sobra peso.' },
  tronco_recto: { bien: 'El tronco se mantiene recto.', mejorar: 'Mantén el tronco recto: aprieta glúteo y abdomen, sin echarte hacia atrás.' },
  bloqueo_arriba: { bien: 'Arriba, los brazos quedan estirados por encima de la cabeza.', mejorar: 'Arriba, estira los brazos del todo por encima de la cabeza.' },
  profundidad_u: { bien: 'Buena profundidad.', mejorar: 'Baja algo más: hasta que la rodilla de atrás casi toque el suelo.' },
  rodilla_dentro: { bien: 'La rodilla va en la línea del pie.', mejorar: 'Que la rodilla de delante vaya en la línea del pie, sin irse hacia dentro.' },
  barbilla: { bien: 'Subes hasta pasar la barbilla.', mejorar: 'Sube hasta que la barbilla pase la barra.' },
  brazos_abajo: { bien: 'Abajo, estiras los brazos.', mejorar: 'Abajo, estira los brazos del todo antes de volver a subir.' },
  tronco_quieto: { bien: 'El tronco se queda quieto.', mejorar: 'Mantén el tronco quieto: si tienes que balancearte, sobra peso.' },
  estirar_abajo: { bien: 'Abajo, estiras los brazos y la espalda.', mejorar: 'Abajo, estira los brazos para que se estire bien la espalda.' },
  recorrido_igual: { bien: 'El mismo recorrido en todas.', mejorar: 'Haz todas las repeticiones con el mismo recorrido.' },
  bajada: { bien: 'Bajada controlada.', mejorar: 'Controla la bajada: sin dejarte caer.' },
};
// Lo que se dice si no se ha podido medir algo por cómo está grabado
export const TEXTOS_AVISO = {
  sin_persona: 'Casi no te encuentro en el vídeo: que se te vea entero y con buena luz.',
  sin_reps: 'No he encontrado repeticiones claras en este vídeo.',
  vista_lado: 'Para medir más cosas, grábate de lado.',
  vista_frente: 'Para medir más cosas, grábate de frente.',
  poco_piernas: 'No se te ven bien las piernas: que se te vea entero.',
  poco_brazos: 'No se te ven bien los brazos: que se vean en todo momento.',
  poco_pies: 'No se te ven bien los pies.',
};

// Umbrales (amplios a propósito: mejor callar que corregir mal). Los ángulos, en grados; las distancias, en proporción de
// un segmento del propio cuerpo medido en el vídeo (así no dependen de lo lejos que esté la cámara).
export const UMBRALES = {
  profundidad: 0.3,     // cadera por encima de la rodilla más de un 30 % del muslo (muslo claramente por encima del paralelo)
  pechoCadera: 12,      // al subir, el tronco se inclina 12° o más antes de llegar a media subida
  talon: 0.2,           // el talón se levanta más de un 20 % de lo que mide el pie
  barraLejos: 0.2,      // la muñeca (la barra) se separa del medio pie más de un 20 % de la pierna
  despegue: 10,         // al despegar, el tronco se inclina 10° o más
  bloqueo: 160,         // cadera y rodilla, al menos 160° arriba
  rebote: 0.25,         // menos de 0,25 s abajo entre repeticiones (peso muerto)
  extension: 160,       // hip thrust: cadera a 160° o más arriba
  tibias: 25,           // hip thrust: tibia a más de 25° de la vertical arriba
  codoAbajo: 115,       // banca: el codo no baja de 115° (no llega al pecho)
  codoArriba: 150,      // brazos estirados arriba: 150° o más
  pausaPecho: 0.07,     // banca: sin un solo fotograma de pausa abajo
  rodillasPress: 12,    // press militar: las rodillas se doblan 12° o más al empezar a subir
  troncoPress: 20,      // press militar: el tronco se inclina más de 20°
  profundidadU: 0.3,    // zancada y búlgara: la cadera baja menos de un 30 % del muslo
  rodillaDentro: 0.12,  // de frente: la rodilla se mete más de un 12 % de la pierna
  barbilla: 0.1,        // dominada: la boca se queda más de un 10 % del tronco por debajo de las manos
  brazosAbajo: 145,     // dominada y remo: el codo, al menos 145° abajo
  troncoRemo: 15,       // remo: el tronco se mueve más de 15° en una repetición
  recorridoIgual: 0.7,  // una repetición con menos del 70 % del recorrido de la mediana
  bajada: 0.4,          // bajada de menos de 0,4 s (mediana; medida con el suavizado, unas décimas más larga que la de verdad)
  visible: 0.6,         // fracción de fotogramas de la repetición en que se tienen que ver los puntos
};
const U = UMBRALES;

// La serie analizada. → { regla, lado, vista, reps: [{ n, t: [ini, abajo, arriba], bajada, subida, rom }], resumen,
// comprobaciones: [{ id, estado: 'bien' | 'mejorar', reps: [n], texto }], principal, avisos: [clave] }
export function analizarSerie(fotos, { ejercicio = null, w = 1, h = 1 } = {}) {
  const regla = reglaDe(ejercicio);
  const avisos = [];
  const fs = (fotos || []).filter((f) => esNum(f?.t) && Array.isArray(f.kp) && f.kp.length >= 33).sort((a, b) => a.t - b.t);
  const vacio = (extra = []) => ({ regla: regla.clave, lado: null, vista: null, reps: [], resumen: null, comprobaciones: [], principal: null, avisos: [...avisos, ...extra] });
  if (fs.length < 6) return vacio(['sin_persona']);
  const lado = ladoDe(fs);
  const { vista, separacion } = vistaDe(fs, w, h);
  const vistaOk = !vista || regla.vistas.includes(vista);
  if (!vistaOk) avisos.push(regla.vistas[0] === 'frente' ? 'vista_frente' : 'vista_lado');
  // Qué se sigue: el punto de la regla (de lado, el del lado que se ve; de frente, el centro de los dos) o, si no se sabe,
  // el que más sube y baja de los posibles
  const comoSeguir = (punto) => (vista === 'frente' || punto === 'hombro' ? 'medio' : punto === 'muneca' ? 'medioOLado' : lado);
  const trayDe = (punto) => {
    const modo = comoSeguir(punto);
    return fs.map((f) => {
      let p = modo === 'medioOLado' ? (pto(f.kp, punto, 'medio', w, h) || pto(f.kp, punto, lado, w, h)) : pto(f.kp, punto, modo, w, h);
      if (!p && modo === 'medio') p = pto(f.kp, punto, lado, w, h);
      return p ? [f.t, p[0] / w, p[1] / h] : null;
    }).filter(Boolean);
  };
  let punto = regla.punto;
  if (!punto) {
    let mejor = 0;
    for (const c of ['cadera', 'muneca', 'hombro']) { const tr = trayDe(c); if (tr.length < fs.length * 0.5) continue; const ys = tr.map((p) => p[2]); const rango = Math.max(...ys) - Math.min(...ys); if (rango > mejor) { mejor = rango; punto = c; } }
  }
  if (!punto) return vacio(['sin_reps']);
  const tray = trayDe(punto);
  if (tray.length < fs.length * 0.5) return vacio([punto === 'muneca' ? 'poco_brazos' : 'poco_piernas']);
  const crudas = repeticiones(tray, { sigma: 1 });
  if (!crudas.length) return vacio(['sin_reps']);
  // Cada repetición: su bajada (si bajó antes), su subida y su recorrido (lo que sube el punto, en píxeles)
  const yEn = (t) => { let mejorP = null; for (const p of tray) if (!mejorP || Math.abs(p[0] - t) < Math.abs(mejorP[0] - t)) mejorP = p; return mejorP ? mejorP[2] * h : null; };
  const reps = crudas.map((r, i) => {
    const yAbajo = yEn(r.t[1]), yArriba = yEn(r.t[2]);
    // La bajada: de cuando empieza a bajar a cuando llega abajo (a menos de un 3 % de su recorrido de lo más bajo; sin contar
    // la pausa de abajo)
    let llega = r.t[1];
    if (esNum(yAbajo) && esNum(yArriba) && yAbajo > yArriba) {
      const cerca = tray.filter((p) => p[0] >= r.t[0] - 1e-6 && p[0] <= r.t[1] + 1e-6);
      const yMax = Math.max(...cerca.map((p) => p[2] * h));
      const p = cerca.find((q) => q[2] * h >= yMax - 0.03 * (yAbajo - yArriba));
      if (p) llega = p[0];
    }
    const bajada = llega - r.t[0] > 0.05 ? r2(llega - r.t[0]) : null;
    return { n: i + 1, t: r.t, bajada, subida: r.dc, rom: esNum(yAbajo) && esNum(yArriba) ? Math.max(0, yAbajo - yArriba) : null };
  });
  const resumen = {
    n: reps.length,
    bajada: mediana(reps.map((r) => r.bajada)) != null ? r1(mediana(reps.map((r) => r.bajada))) : null,
    subida: mediana(reps.map((r) => r.subida)) != null ? r1(mediana(reps.map((r) => r.subida))) : null,
    vista, separacion, punto,
  };
  // Medidas del cuerpo (en píxeles, la mediana de todo el vídeo)
  const seg = (a, b, l = lado) => mediana(fs.map((f) => dist(pto(f.kp, a, l, w, h), pto(f.kp, b, l, w, h))));
  const S = { muslo: seg('cadera', 'rodilla'), pierna: seg('cadera', 'tobillo'), tronco: seg('hombro', 'cadera'), pie: seg('talon', 'pie') };
  const ctx = { fs, reps, lado, vista, vistaOk, w, h, S, tray, regla, avisos };
  const comprobaciones = [];
  for (const id of regla.orden) {
    const fn = COMPROBAR[id];
    if (!fn) continue;
    const res = fn(ctx);
    if (!res) continue;
    const malas = res.malas || [];
    const medidas = res.medidas ?? reps.length;
    if (!medidas) continue;
    // Se dice que hay que mejorarlo si pasa en la mitad o más de las repeticiones que se han podido medir (o si la regla
    // ya lo decide para la serie entera)
    const mejorar = res.serie != null ? res.serie : malas.length > 0 && malas.length * 2 >= medidas;
    comprobaciones.push({ id, estado: mejorar ? 'mejorar' : 'bien', reps: malas, texto: TEXTOS_COMPROBACION[id][mejorar ? 'mejorar' : 'bien'], ...(res.valor != null ? { valor: res.valor } : {}) });
  }
  const principal = comprobaciones.find((c) => c.estado === 'mejorar')?.id || null;
  const palanca = palancaDe(ctx);
  return { regla: regla.clave, lado, vista, reps, resumen, comprobaciones, principal, avisos: [...new Set(avisos)], ...(palanca ? { palanca } : {}) };
}

// ---------------------------------------------------------------- las comprobaciones
// Cada una: (ctx) → { malas: [n de repetición], medidas: cuántas se han podido medir, serie?: decide para toda la serie,
// valor? } o null si no se puede comprobar (y, si es por cómo está grabado, deja su aviso en ctx.avisos)
const fotosEntre = (ctx, a, b) => ctx.fs.filter((f) => f.t >= a - 1e-6 && f.t <= b + 1e-6);
const fotoEn = (ctx, t) => { let m = null; for (const f of ctx.fs) if (!m || Math.abs(f.t - t) < Math.abs(m.t - t)) m = f; return m && Math.abs(m.t - t) <= 0.2 ? m : null; };
// ¿Se ven estos puntos (del lado de la cámara) en la mayor parte de la repetición?
function seVen(ctx, r, nombres, l = ctx.lado) {
  const fsr = fotosEntre(ctx, r.t[0], r.t[2]);
  if (fsr.length < 2) return false;
  const ok = fsr.filter((f) => nombres.every((n) => pto(f.kp, n, l, ctx.w, ctx.h))).length;
  return ok / fsr.length >= U.visible;
}
// Recorre las repeticiones en que se ven los puntos; f(r) → true si está mal, false si está bien, null si no se puede medir
function porRep(ctx, nombres, f, { aviso = null, l = ctx.lado, desde = 0 } = {}) {
  const malas = [];
  let medidas = 0, ocultas = 0;
  for (const r of ctx.reps.slice(desde)) {
    if (!seVen(ctx, r, nombres, l)) { ocultas++; continue; }
    const x = f(r);
    if (x == null) continue;
    medidas++;
    if (x) malas.push(r.n);
  }
  if (!medidas) { if (ocultas && aviso) ctx.avisos.push(aviso); return null; }
  return { malas, medidas };
}
const conVista = (ctx, vistas) => !!ctx.vista && vistas.includes(ctx.vista);
const P = (ctx, f, n, l = ctx.lado) => (f ? pto(f.kp, n, l, ctx.w, ctx.h) : null);
const angEn = (ctx, f, a, b, c, l = ctx.lado) => { const A = P(ctx, f, a, l), B = P(ctx, f, b, l), C = P(ctx, f, c, l); return A && B && C ? angulo(A, B, C) : null; };
const troncoEn = (ctx, f, l = ctx.lado) => { const c = P(ctx, f, 'cadera', l), s = P(ctx, f, 'hombro', l); return c && s ? inclinacionTronco(c, s) : null; };
// El fotograma más bajo (o más alto) de un punto dentro de [a, b]
function extremo(ctx, a, b, nombre, masBajo = true, l = ctx.lado) {
  let m = null, ym = null;
  for (const f of fotosEntre(ctx, a, b)) { const p = P(ctx, f, nombre, l); if (!p) continue; if (ym == null || (masBajo ? p[1] > ym : p[1] < ym)) { ym = p[1]; m = f; } }
  return m;
}
// Cuánto tiempo se queda abajo el punto seguido (a menos de un 5 % de su recorrido de lo más bajo), alrededor de «abajo»
function tiempoAbajo(ctx, r) {
  if (!esNum(r.rom) || r.rom <= 0) return null;
  const cerca = ctx.tray.filter((p) => Math.abs(p[0] - r.t[1]) <= 1.2);
  if (cerca.length < 3) return null;
  const yMin = Math.max(...cerca.map((p) => p[2] * ctx.h));
  const dentro = (p) => p[2] * ctx.h >= yMin - 0.05 * r.rom;
  let i = cerca.reduce((k, p, j) => (Math.abs(p[0] - r.t[1]) < Math.abs(cerca[k][0] - r.t[1]) ? j : k), 0);
  if (!dentro(cerca[i])) return 0;
  let a = i, b = i;
  while (a > 0 && dentro(cerca[a - 1])) a--;
  while (b < cerca.length - 1 && dentro(cerca[b + 1])) b++;
  return cerca[b][0] - cerca[a][0];
}

const COMPROBAR = {
  // --- sentadilla
  profundidad(ctx) {
    if (!conVista(ctx, ['lado', '45'])) return null;
    if (!(ctx.S.muslo > 0)) { ctx.avisos.push('poco_piernas'); return null; }
    return porRep(ctx, ['cadera', 'rodilla'], (r) => {
      const f = extremo(ctx, r.t[0], r.t[2], 'cadera');
      const c = P(ctx, f, 'cadera'), k = P(ctx, f, 'rodilla');
      if (!c || !k) return null;
      return (k[1] - c[1]) / ctx.S.muslo > U.profundidad;
    }, { aviso: 'poco_piernas' });
  },
  pecho_cadera(ctx) {
    if (!conVista(ctx, ['lado', '45'])) return null;
    return porRep(ctx, ['cadera', 'hombro'], (r) => {
      const t0 = troncoEn(ctx, fotoEn(ctx, r.t[1])), tm = troncoEn(ctx, fotoEn(ctx, r.t[1] + (r.t[2] - r.t[1]) * 0.5));
      return t0 == null || tm == null ? null : tm - t0 >= U.pechoCadera;
    }, { aviso: 'poco_piernas' });
  },
  talones(ctx) {
    if (!conVista(ctx, ['lado', '45'])) return null;
    if (!(ctx.S.pie > 0)) { ctx.avisos.push('poco_pies'); return null; }
    return porRep(ctx, ['talon', 'pie'], (r) => {
      const alto = (f) => { const ta = P(ctx, f, 'talon'), pi = P(ctx, f, 'pie'); return ta && pi ? (pi[1] - ta[1]) / ctx.S.pie : null; };
      const arriba = alto(fotoEn(ctx, r.t[2])), abajo = alto(extremo(ctx, r.t[0], r.t[2], 'cadera'));
      return arriba == null || abajo == null ? null : abajo - arriba > U.talon;
    }, { aviso: 'poco_pies' });
  },
  // --- peso muerto y rumano
  barra_pegada(ctx) {
    if (!conVista(ctx, ['lado'])) return null;
    if (!(ctx.S.pierna > 0)) { ctx.avisos.push('poco_piernas'); return null; }
    return porRep(ctx, ['muneca', 'tobillo'], (r) => {
      let peor = null;
      for (const f of fotosEntre(ctx, r.t[1], r.t[2])) {
        const m = P(ctx, f, 'muneca'), ta = P(ctx, f, 'talon'), pi = P(ctx, f, 'pie'), to = P(ctx, f, 'tobillo'), ro = P(ctx, f, 'rodilla');
        if (!m) continue;
        if (ctx.regla.clave === 'peso_muerto' && ro && m[1] < ro[1]) break;   // en el peso muerto, hasta que pasa la rodilla
        const medio = ta && pi ? (ta[0] + pi[0]) / 2 : to ? to[0] : null;
        if (medio == null) continue;
        const d = Math.abs(m[0] - medio) / ctx.S.pierna;
        if (peor == null || d > peor) peor = d;
      }
      return peor == null ? null : peor > U.barraLejos;
    }, { aviso: 'poco_brazos' });
  },
  despegue(ctx) {
    if (!conVista(ctx, ['lado'])) return null;
    return porRep(ctx, ['cadera', 'hombro', 'muneca'], (r) => {
      // Del suelo a cuando la barra ha subido un 15 % de su recorrido
      if (!esNum(r.rom) || r.rom <= 0) return null;
      const f0 = fotoEn(ctx, r.t[1]);
      const m0 = P(ctx, f0, 'muneca');
      if (!m0) return null;
      let f1 = null;
      for (const f of fotosEntre(ctx, r.t[1], r.t[2])) { const m = P(ctx, f, 'muneca'); if (m && m0[1] - m[1] >= 0.15 * r.rom) { f1 = f; break; } }
      // El tronco de la colocación (lo más erguido del medio segundo antes de que la barra se mueva: si la cadera sube antes
      // que la barra, eso ya cuenta) frente al de cuando la barra ha subido un poco
      const antes = fotosEntre(ctx, r.t[1] - 0.5, r.t[1]).map((f) => troncoEn(ctx, f)).filter(esNum);
      const a = antes.length ? Math.min(...antes) : null, b = troncoEn(ctx, f1);
      return a == null || b == null ? null : b - a >= U.despegue;
    }, { aviso: 'poco_piernas' });
  },
  bloqueo(ctx) {
    if (!conVista(ctx, ['lado'])) return null;
    return porRep(ctx, ['hombro', 'cadera', 'rodilla', 'tobillo'], (r) => {
      let cad = null, rod = null;
      for (const f of fotosEntre(ctx, r.t[2] - 0.25, r.t[2] + 0.35)) { const c = angEn(ctx, f, 'hombro', 'cadera', 'rodilla'), k = angEn(ctx, f, 'cadera', 'rodilla', 'tobillo'); if (c != null) cad = Math.max(cad ?? 0, c); if (k != null) rod = Math.max(rod ?? 0, k); }
      return cad == null || rod == null ? null : cad < U.bloqueo || rod < U.bloqueo;
    }, { aviso: 'poco_piernas' });
  },
  bloqueo_cadera(ctx) {
    if (!conVista(ctx, ['lado'])) return null;
    return porRep(ctx, ['hombro', 'cadera', 'rodilla'], (r) => {
      let cad = null;
      for (const f of fotosEntre(ctx, r.t[2] - 0.25, r.t[2] + 0.35)) { const c = angEn(ctx, f, 'hombro', 'cadera', 'rodilla'); if (c != null) cad = Math.max(cad ?? 0, c); }
      return cad == null ? null : cad < U.bloqueo;
    }, { aviso: 'poco_piernas' });
  },
  rebote(ctx) {
    // Desde la segunda (la primera empieza quieta en el suelo)
    if (ctx.reps.length < 2) return null;
    return porRep(ctx, ['muneca'], (r) => { const t = tiempoAbajo(ctx, r); return t == null ? null : t < U.rebote; }, { aviso: 'poco_brazos', desde: 1 });
  },
  // --- hip thrust
  extension(ctx) {
    if (!conVista(ctx, ['lado'])) return null;
    return porRep(ctx, ['hombro', 'cadera', 'rodilla'], (r) => {
      const f = extremo(ctx, r.t[1], r.t[2] + 0.35, 'cadera', false);
      const a = angEn(ctx, f, 'hombro', 'cadera', 'rodilla');
      return a == null ? null : a < U.extension;
    }, { aviso: 'poco_piernas' });
  },
  tibias(ctx) {
    if (!conVista(ctx, ['lado'])) return null;
    return porRep(ctx, ['rodilla', 'tobillo'], (r) => {
      const f = extremo(ctx, r.t[1], r.t[2] + 0.35, 'cadera', false);
      const k = P(ctx, f, 'rodilla'), a = P(ctx, f, 'tobillo');
      if (!k || !a) return null;
      const g = (Math.atan2(Math.abs(a[0] - k[0]), Math.abs(a[1] - k[1])) * 180) / Math.PI;
      return g > U.tibias;
    }, { aviso: 'poco_piernas' });
  },
  // --- banca
  recorrido_pecho(ctx) {
    if (!conVista(ctx, ['lado', '45'])) return null;
    return porRep(ctx, ['hombro', 'codo', 'muneca'], (r) => {
      let m = null;
      for (const f of fotosEntre(ctx, r.t[0], r.t[2])) { const a = angEn(ctx, f, 'hombro', 'codo', 'muneca'); if (a != null) m = Math.min(m ?? 180, a); }
      return m == null ? null : m > U.codoAbajo;
    }, { aviso: 'poco_brazos' });
  },
  bloqueo_codos(ctx) {
    return porRep(ctx, ['hombro', 'codo', 'muneca'], (r) => {
      let m = null;
      for (const f of fotosEntre(ctx, r.t[2] - 0.25, r.t[2] + 0.35)) { const a = angEn(ctx, f, 'hombro', 'codo', 'muneca'); if (a != null) m = Math.max(m ?? 0, a); }
      return m == null ? null : m < U.codoArriba;
    }, { aviso: 'poco_brazos' });
  },
  pausa_pecho(ctx) {
    return porRep(ctx, ['muneca'], (r) => { const t = tiempoAbajo(ctx, r); return t == null ? null : t < U.pausaPecho; }, { aviso: 'poco_brazos' });
  },
  // --- press militar
  rodillas(ctx) {
    if (!conVista(ctx, ['lado', '45'])) return null;
    return porRep(ctx, ['cadera', 'rodilla', 'tobillo'], (r) => {
      let arriba = null, min = null;
      for (const f of fotosEntre(ctx, r.t[2] - 0.2, r.t[2] + 0.3)) { const a = angEn(ctx, f, 'cadera', 'rodilla', 'tobillo'); if (a != null) arriba = Math.max(arriba ?? 0, a); }
      for (const f of fotosEntre(ctx, r.t[1] - 0.35, r.t[1] + 0.35)) { const a = angEn(ctx, f, 'cadera', 'rodilla', 'tobillo'); if (a != null) min = Math.min(min ?? 180, a); }
      return arriba == null || min == null ? null : arriba - min >= U.rodillasPress;
    }, { aviso: 'poco_piernas' });
  },
  tronco_recto(ctx) {
    if (!conVista(ctx, ['lado', '45'])) return null;
    return porRep(ctx, ['cadera', 'hombro'], (r) => {
      let m = null;
      for (const f of fotosEntre(ctx, r.t[1], r.t[2])) { const a = troncoEn(ctx, f); if (a != null) m = Math.max(m ?? 0, a); }
      return m == null ? null : m > U.troncoPress;
    }, { aviso: 'poco_piernas' });
  },
  bloqueo_arriba(ctx) {
    return porRep(ctx, ['hombro', 'codo', 'muneca'], (r) => {
      let codo = null, encima = false;
      for (const f of fotosEntre(ctx, r.t[2] - 0.25, r.t[2] + 0.35)) {
        const a = angEn(ctx, f, 'hombro', 'codo', 'muneca'); if (a != null) codo = Math.max(codo ?? 0, a);
        const m = P(ctx, f, 'muneca'), n = pto(f.kp, 'nariz', 'izq', ctx.w, ctx.h);
        if (m && n && m[1] < n[1]) encima = true;
      }
      return codo == null ? null : codo < U.codoArriba || !encima;
    }, { aviso: 'poco_brazos' });
  },
  // --- zancada y búlgara
  profundidad_u(ctx) {
    if (!(ctx.S.muslo > 0)) return null;
    const l = ctx.vista === 'frente' ? 'medio' : ctx.lado;
    return porRep(ctx, ['cadera'], (r) => (esNum(r.rom) ? r.rom / ctx.S.muslo < U.profundidadU : null), { aviso: 'poco_piernas', l });
  },
  rodilla_dentro(ctx) {
    // Solo de frente (de lado no se ve si la rodilla se mete)
    if (ctx.vista !== 'frente' || !(ctx.S.pierna > 0)) return null;
    return porRep(ctx, ['cadera', 'rodilla', 'tobillo'], (r) => {
      const f = extremo(ctx, r.t[0], r.t[2], 'cadera', true, 'medio');
      if (!f) return null;
      // La pierna de delante: la de la rodilla más alta abajo (la de atrás casi toca el suelo)
      const ki = P(ctx, f, 'rodilla', 'izq'), kd = P(ctx, f, 'rodilla', 'der');
      if (!ki || !kd) return null;
      const l = ki[1] < kd[1] ? 'izq' : 'der';
      const c = P(ctx, f, 'cadera', l), k = P(ctx, f, 'rodilla', l), a = P(ctx, f, 'tobillo', l);
      const medio = P(ctx, f, 'cadera', 'medio');
      if (!c || !k || !a || !medio) return null;
      // Distancia de la rodilla a la línea cadera–tobillo, positiva si se va hacia el centro del cuerpo
      const dx = a[0] - c[0], dy = a[1] - c[1], L = Math.hypot(dx, dy);
      if (!(L > 0)) return null;
      const cruz = (dx * (k[1] - c[1]) - dy * (k[0] - c[0])) / L;
      const lineaX = c[0] + dx * ((k[1] - c[1]) / (dy || 1));
      const haciaDentro = Math.sign(medio[0] - lineaX) === Math.sign(k[0] - lineaX);
      return haciaDentro && Math.abs(cruz) / ctx.S.pierna > U.rodillaDentro;
    }, { aviso: 'poco_piernas', l: 'medio' });
  },
  // --- dominada
  barbilla(ctx) {
    if (!(ctx.S.tronco > 0)) return null;
    return porRep(ctx, ['hombro', 'muneca'], (r) => {
      const f = extremo(ctx, r.t[1], r.t[2] + 0.35, 'hombro', false, 'medio');
      if (!f) return null;
      const b = pto(f.kp, 'boca', 'medio', ctx.w, ctx.h) || pto(f.kp, 'nariz', 'izq', ctx.w, ctx.h);
      const m = pto(f.kp, 'muneca', 'medio', ctx.w, ctx.h) || P(ctx, f, 'muneca');
      return !b || !m ? null : (b[1] - m[1]) / ctx.S.tronco > U.barbilla;
    }, { aviso: 'poco_brazos', l: 'medio' });
  },
  brazos_abajo(ctx) {
    return porRep(ctx, ['hombro', 'codo', 'muneca'], (r) => {
      let m = null;
      for (const f of fotosEntre(ctx, r.t[1] - 0.35, r.t[1] + 0.2)) { const a = angEn(ctx, f, 'hombro', 'codo', 'muneca'); if (a != null) m = Math.max(m ?? 0, a); }
      return m == null ? null : m < U.brazosAbajo;
    }, { aviso: 'poco_brazos' });
  },
  // --- remo
  tronco_quieto(ctx) {
    if (!conVista(ctx, ['lado', '45'])) return null;
    return porRep(ctx, ['cadera', 'hombro'], (r) => {
      const xs = fotosEntre(ctx, r.t[0], r.t[2]).map((f) => troncoEn(ctx, f)).filter(esNum);
      return xs.length < 2 ? null : Math.max(...xs) - Math.min(...xs) > U.troncoRemo;
    }, { aviso: 'poco_piernas' });
  },
  estirar_abajo(ctx) {
    return COMPROBAR.brazos_abajo(ctx);
  },
  // --- común
  recorrido_igual(ctx) {
    const roms = ctx.reps.map((r) => r.rom);
    if (ctx.reps.length < 3) return null;
    const m = mediana(roms);
    if (!(m > 0)) return null;
    const malas = ctx.reps.filter((r) => esNum(r.rom) && r.rom < U.recorridoIgual * m).map((r) => r.n);
    return { malas, medidas: ctx.reps.length, serie: malas.length > 0 };
  },
  bajada(ctx) {
    if (ctx.regla.clave === 'peso_muerto') return null;
    const bs = ctx.reps.map((r) => r.bajada).filter(esNum);
    if (bs.length < 2) return null;
    const m = mediana(bs);
    return { malas: ctx.reps.filter((r) => esNum(r.bajada) && r.bajada < U.bajada).map((r) => r.n), medidas: bs.length, serie: m < U.bajada };
  },
};

// ---------------------------------------------------------------- la palanca (19/12/2026, punto 7: «biomecánica a lo Cualigrafía»)
// En el momento más difícil de cada repetición (abajo en la sentadilla y el rumano; al despegar la barra del suelo en el
// peso muerto), la línea vertical de la carga (por la barra: el hombro en la sentadilla, las manos en el peso muerto y el
// rumano) y lo lejos que pasa de la cadera y de la rodilla: el brazo de palanca de la carga sobre cada una. Cuanto más
// lejos, más fuerza tiene que hacer esa articulación. Solo de lado (de frente o a 45° no se ve esa distancia) y sin cifras
// de carga en la articulación: lo que se dice es cuál de las dos se lleva más y si cambia de la primera a la última.
// Es una aproximación: la carga se toma en la barra y no cuenta el peso del propio cuerpo.
export const PALANCA = {
  sentadilla: { carga: 'hombro', momento: 'abajo' },
  rumano: { carga: 'muneca', momento: 'abajo' },
  peso_muerto: { carga: 'muneca', momento: 'despegue' },
};
// En largos de muslo: diferencia entre los dos brazos para decir que una se lleva más; cambio de la primera a la última
export const UMBRALES_PALANCA = { reparto: 0.25, cambio: 0.15 };
const r4 = (x) => Math.round(x * 10000) / 10000;
function palancaDe(ctx) {
  const cfg = PALANCA[ctx.regla.clave];
  if (!cfg || !ctx.reps.length) return null;
  if (ctx.vista !== 'lado') return { necesita: 'lado', momento: cfg.momento };
  const muslo = ctx.S.muslo;
  if (!(muslo > 0)) return null;
  const l = ctx.lado;
  const donde = (f, n) => (n === 'muneca' ? P(ctx, f, 'muneca', 'medio') || P(ctx, f, 'muneca', l) : P(ctx, f, n, l));
  const norm = (q) => (q ? [r4(q[0] / ctx.w), r4(q[1] / ctx.h)] : null);
  const reps = [];
  for (const r of ctx.reps) {
    // El momento: el fotograma de «abajo» (cuando empieza a subir) y sus vecinos, con la mediana para quitar el temblor
    const cerca = fotosEntre(ctx, r.t[1] - 0.07, r.t[1] + 0.07);
    if (!cerca.length) continue;
    const medio = (n) => {
      const ps = cerca.map((f) => donde(f, n)).filter(Boolean);
      return ps.length * 2 >= cerca.length ? [mediana(ps.map((q) => q[0])), mediana(ps.map((q) => q[1]))] : null;
    };
    const carga = medio(cfg.carga), cadera = medio('cadera'), rodilla = medio('rodilla');
    if (!carga || !cadera || !rodilla) continue;
    reps.push({
      n: r.n, t: r2(r.t[1]),
      puntos: { carga: norm(carga), hombro: norm(medio('hombro')), cadera: norm(cadera), rodilla: norm(rodilla), tobillo: norm(medio('tobillo')) },
      brazo: { cadera: r2(Math.abs(cadera[0] - carga[0]) / muslo), rodilla: r2(Math.abs(rodilla[0] - carga[0]) / muslo) },
    });
  }
  if (!reps.length) return null;
  const d = mediana(reps.map((x) => x.brazo.cadera - x.brazo.rodilla));
  const reparto = d >= UMBRALES_PALANCA.reparto ? 'cadera' : d <= -UMBRALES_PALANCA.reparto ? 'rodilla' : 'repartido';
  let cambio = null;
  if (reps.length >= 3) {
    const a = reps[0].brazo, b = reps[reps.length - 1].brazo;
    const dc = b.cadera - a.cadera, dr = b.rodilla - a.rodilla;
    if (dc >= UMBRALES_PALANCA.cambio && dc >= dr) cambio = 'cadera_mas';
    else if (dr >= UMBRALES_PALANCA.cambio) cambio = 'rodilla_mas';
  }
  return { momento: cfg.momento, carga: cfg.carga, reparto, cambio, reps };
}
export const TEXTOS_PALANCA = {
  momento: { abajo: 'Abajo', despegue: 'Al despegar la barra' },
  cadera: '{momento}, la línea de la carga pasa más lejos de tu cadera que de tu rodilla: le exige más a la cadera.',
  rodilla: '{momento}, la línea de la carga pasa más lejos de tu rodilla que de tu cadera: le exige más a la rodilla.',
  repartido: '{momento}, la línea de la carga pasa a una distancia parecida de tu cadera y de tu rodilla: se reparte entre las dos.',
  cadera_mas: 'En las últimas repeticiones, la carga se aleja de tu cadera: la cadera trabaja más que al principio.',
  rodilla_mas: 'En las últimas repeticiones, la carga se aleja de tu rodilla: la rodilla trabaja más que al principio.',
  por_que: 'Cuanto más lejos pasa la línea de la carga de una articulación, más palanca tiene sobre ella y más fuerza tiene que hacer.',
  aproximacion: 'Es una aproximación: toma la carga en la barra y no cuenta el peso de tu cuerpo.',
  necesita_lado: 'Para ver la palanca, graba la serie de lado.',
};
// Las frases de la palanca de una serie: { reparto, cambio } (o { necesita } si no está grabada de lado)
export function textosPalanca(p) {
  if (!p) return null;
  if (p.necesita) return { necesita: TEXTOS_PALANCA.necesita_lado };
  const m = TEXTOS_PALANCA.momento[p.momento] || TEXTOS_PALANCA.momento.abajo;
  return { reparto: TEXTOS_PALANCA[p.reparto].replace('{momento}', m), cambio: p.cambio ? TEXTOS_PALANCA[p.cambio] : null };
}

// Qué ve cada uno: en FBE Esencial (sin coach) y el coach, todo; un atleta de FBE Equipo, solo lo medido (las repeticiones,
// el ritmo y el recorrido): la técnica se la corrige su coach.
export const MODOS_AUTO = ['esencial', 'coach', 'atleta'];
export const conCorrecciones = (modo) => modo === 'esencial' || modo === 'coach';

// Un texto corto del ritmo: «6 repeticiones · bajada 1,8 s · subida 0,9 s»
const coma = (x) => String(x).replace('.', ',');
export function textoResumen(res) {
  const r = res?.resumen;
  if (!r?.n) return '';
  const partes = [`${r.n} ${r.n === 1 ? 'repetición' : 'repeticiones'}`];
  if (esNum(r.bajada)) partes.push(`bajada ${coma(r.bajada)} s`);
  if (esNum(r.subida)) partes.push(`subida ${coma(r.subida)} s`);
  return partes.join(' · ');
}
// «En la 5 y la 6», «En la 3»
export function textoReps(ns = []) {
  const xs = [...new Set(ns)].sort((a, b) => a - b);
  if (!xs.length) return '';
  if (xs.length === 1) return `En la ${xs[0]}`;
  return `En la ${xs.slice(0, -1).join(', la ')} y la ${xs[xs.length - 1]}`;
}
