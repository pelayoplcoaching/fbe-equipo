// (19/12/2026) El análisis automático de los vídeos de técnica (logica/tecnica-auto.js), con series de puntos del cuerpo
// inventadas (un monigote de lado o de frente que sube y baja): repeticiones, ritmo, comprobaciones de cada básico, el
// encuadre antes de grabar y que no diga nada de lo que no se ve bien.
import {
  reglaDe, analizarSerie, revisarEncuadre, vistaDe, crearEstabilizador, TEXTOS_COMPROBACION, REGLAS_AUTO, TEXTOS_AVISO,
  conCorrecciones, textoResumen, textoReps, textosPalanca, TEXTOS_PALANCA, PALANCA,
} from '../web/src/logica/tecnica-auto.js';

let ok = 0, mal = 0;
const check = (c, m) => { if (c) { ok++; console.log(`  ✓ ${m}`); } else { mal++; console.log(`  ✗ ${m}`); } };

// ---------------------------------------------------------------- el monigote
const W = 720, H = 1280;
const IDX = { nariz: [0, 0], boca: [9, 10], oreja: [7, 8], hombro: [11, 12], codo: [13, 14], muneca: [15, 16], cadera: [23, 24], rodilla: [25, 26], tobillo: [27, 28], talon: [29, 30], pie: [31, 32] };
const lerp = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
// Un fotograma: pose { nombre: [x, y] } (en píxeles) del lado izquierdo (el que mira a la cámara); el derecho, casi
// encima y poco visible (de lado) o el que se dé en pose.der (de frente)
function fotograma(pose, { frente = false, vis = 0.95, visOtro = 0.3, oculto = [] } = {}) {
  const kp = Array.from({ length: 33 }, () => [0.5, 0.5, 0.02]);
  for (const [n, [i, d]] of Object.entries(IDX)) {
    const p = pose[n];
    if (!p) continue;
    const v = oculto.includes(n) ? 0.1 : vis;
    kp[i] = [p[0] / W, p[1] / H, v];
    if (d !== i) {
      const q = frente ? pose.der?.[n] : [p[0] + 6, p[1] - 4];
      if (q) kp[d] = [q[0] / W, q[1] / H, frente ? v : visOtro];
    }
  }
  return kp;
}
// La fase de cada momento: 0 arriba, 1 abajo. Ciclo: pausa arriba, bajada, pausa abajo, subida
function fase(t, { reps = 5, inicio = 0.6, arriba = 0.4, bajada = 1.2, abajo = 0.1, subida = 0.8, empiezaAbajo = false }) {
  const T = arriba + bajada + abajo + subida;
  const x = t - inicio;
  if (x < 0) return { u: empiezaAbajo ? 1 : 0, tramo: 'antes' };
  if (x >= reps * T) return { u: empiezaAbajo ? 1 : 0, tramo: 'despues' };
  let c = x % T;
  if (empiezaAbajo) {
    // abajo (quieta), subida, arriba, bajada
    if (c < abajo) return { u: 1, tramo: 'abajo' };
    c -= abajo; if (c < subida) return { u: 1 - c / subida, tramo: 'subida', s: c / subida };
    c -= subida; if (c < arriba) return { u: 0, tramo: 'arriba' };
    c -= arriba; return { u: c / bajada, tramo: 'bajada' };
  }
  if (c < arriba) return { u: 0, tramo: 'arriba' };
  c -= arriba; if (c < bajada) return { u: c / bajada, tramo: 'bajada' };
  c -= bajada; if (c < abajo) return { u: 1, tramo: 'abajo' };
  c -= abajo; return { u: 1 - c / subida, tramo: 'subida', s: c / subida };
}
// Una serie: arriba y abajo son poses; mezcla(n, u, f) permite que un punto vaya a otro ritmo; reps, el ciclo
function serie(arriba, abajo, opc = {}) {
  const { dur = 14, paso = 1 / 15, ciclo = {}, mezcla = null, frente = false, vis, oculto, ultimaCorta = false, pasoVis } = opc;
  const fotos = [];
  for (let t = 0; t <= dur; t += paso) {
    const f = fase(t, ciclo);
    let u = f.u;
    if (ultimaCorta) { const T = (ciclo.arriba ?? 0.4) + (ciclo.bajada ?? 1.2) + (ciclo.abajo ?? 0.1) + (ciclo.subida ?? 0.8); if (t - (ciclo.inicio ?? 0.6) >= ((ciclo.reps ?? 5) - 1) * T) u *= 0.45; }
    const pose = {};
    for (const n of Object.keys(arriba)) {
      if (n === 'der') continue;
      const un = mezcla ? mezcla(n, u, f) : u;
      pose[n] = lerp(arriba[n], abajo[n] || arriba[n], un);
    }
    if (frente) { pose.der = {}; for (const n of Object.keys(arriba.der || {})) pose.der[n] = lerp(arriba.der[n], (abajo.der || arriba.der)[n], u); }
    fotos.push({ t: Math.round(t * 1000) / 1000, kp: fotograma(pose, { frente, vis: pasoVis ? pasoVis(t) : vis, oculto }) });
  }
  return fotos;
}
const estado = (res, id) => res.comprobaciones.find((c) => c.id === id)?.estado || 'nada';

// ---------------------------------------------------------------- qué ejercicio es
console.log('\nQué ejercicio es');
check(reglaDe({ nombre: 'Sentadilla trasera con barra alta' }).clave === 'sentadilla', 'sentadilla trasera → sentadilla');
check(reglaDe({ nombre: 'Sentadilla goblet' }).clave === 'sentadilla', 'goblet → sentadilla');
check(reglaDe({ nombre: 'Sentadilla búlgara' }).clave === 'unilateral' && reglaDe({ nombre: 'Zancada caminando' }).clave === 'unilateral', 'búlgara y zancada → unilateral (de frente)');
check(reglaDe({ nombre: 'Peso muerto convencional' }).clave === 'peso_muerto' && reglaDe({ nombre: 'Peso muerto rumano (RDL)' }).clave === 'rumano', 'peso muerto y rumano, por separado');
check(reglaDe({ nombre: 'Hip thrust con barra' }).clave === 'hip_thrust', 'hip thrust');
check(reglaDe({ nombre: 'Press de banca con barra (plano)' }).clave === 'banca' && reglaDe({ nombre: 'Press militar con barra de pie' }).clave === 'press_militar', 'banca y press militar');
check(reglaDe({ nombre: 'Dominadas' }).clave === 'dominada' && reglaDe({ nombre: 'Remo con barra' }).clave === 'remo', 'dominadas y remo');
check(reglaDe({ nombre: 'Prensa 45º', grupos_musculares: ['cuadriceps'] }).clave === 'otro' && reglaDe({ nombre: 'Prensa 45º', grupos_musculares: ['cuadriceps'] }).punto === 'cadera', 'la prensa no es la sentadilla (solo lo común)');
check(reglaDe({ nombre: 'Dominadas asistidas' }).clave === 'otro' && reglaDe({ nombre: 'Remo al mentón' }).clave === 'otro' && reglaDe({ nombre: 'Push press' }).clave === 'otro', 'asistidas, remo al mentón y push press: solo lo común');
check(reglaDe({ nombre: 'Curl con barra', grupos_musculares: ['biceps'], tipo: ['aislamiento'] }).punto === 'muneca', 'un curl: se siguen las muñecas');
check(Object.values(REGLAS_AUTO).every((r) => r.orden.every((id) => TEXTOS_COMPROBACION[id]?.bien && TEXTOS_COMPROBACION[id]?.mejorar)), 'cada comprobación tiene su «bien» y su «para la próxima»');

// ---------------------------------------------------------------- sentadilla (de lado)
console.log('\nSentadilla de lado');
const sArriba = { nariz: [330, 400], boca: [334, 412], oreja: [316, 396], hombro: [305, 450], codo: [300, 500], muneca: [318, 440], cadera: [300, 700], rodilla: [312, 900], tobillo: [300, 1100], talon: [282, 1110], pie: [362, 1112] };
const sAbajo = { nariz: [440, 700], boca: [444, 712], oreja: [426, 696], hombro: [400, 760], codo: [392, 812], muneca: [412, 752], cadera: [240, 940], rodilla: [400, 930], tobillo: [300, 1100], talon: [282, 1110], pie: [362, 1112] };
const sq = { nombre: 'Sentadilla trasera con barra alta' };
let r = analizarSerie(serie(sArriba, sAbajo), { ejercicio: sq, w: W, h: H });
check(r.reps.length === 5, `cuenta las 5 repeticiones (${r.reps.length})`);
check(r.vista === 'lado' && r.lado === 'izq', `de lado y del lado izquierdo (${r.vista}, ${r.lado})`);
check(Math.abs(r.resumen.bajada - 1.2) <= 0.2 && Math.abs(r.resumen.subida - 0.8) <= 0.2, `bajada y subida medidas (${r.resumen.bajada} s y ${r.resumen.subida} s)`);
check(['profundidad', 'pecho_cadera', 'talones', 'recorrido_igual', 'bajada'].every((id) => estado(r, id) === 'bien') && r.principal === null, `bien hecha: todo «bien» y nada que mejorar (${r.comprobaciones.map((c) => `${c.id}:${c.estado}`).join(' ')})`);
check(textoResumen(r) === `5 repeticiones · bajada ${String(r.resumen.bajada).replace('.', ',')} s · subida ${String(r.resumen.subida).replace('.', ',')} s`, `el resumen en una línea («${textoResumen(r)}»)`);
// Corta: la cadera se queda muy por encima de la rodilla
const sCorta = { ...sAbajo, cadera: [270, 830], rodilla: [372, 912], hombro: [340, 600], nariz: [380, 548], boca: [384, 560], oreja: [366, 544], codo: [334, 650], muneca: [350, 592] };
r = analizarSerie(serie(sArriba, sCorta), { ejercicio: sq, w: W, h: H });
check(estado(r, 'profundidad') === 'mejorar' && r.principal === 'profundidad', 'media sentadilla: «Baja algo más» es lo primero');
check(r.comprobaciones.find((c) => c.id === 'profundidad').texto === TEXTOS_COMPROBACION.profundidad.mejorar, 'con la frase de la ficha (sin que la zona lumbar se redondee)');
// La cadera sube antes que el pecho (los hombros se quedan abajo al empezar a subir)
r = analizarSerie(serie(sArriba, sAbajo, { mezcla: (n, u, f) => (['hombro', 'nariz', 'boca', 'oreja', 'codo', 'muneca'].includes(n) && f.tramo === 'subida' ? (f.s < 0.6 ? 1 : 1 - (f.s - 0.6) / 0.4) : u) }), { ejercicio: sq, w: W, h: H });
check(estado(r, 'pecho_cadera') === 'mejorar' && estado(r, 'profundidad') === 'bien', 'la cadera sube primero: «que suban a la vez la cadera y el pecho»');
// Talones que se levantan abajo
r = analizarSerie(serie(sArriba, { ...sAbajo, talon: [286, 1070] }), { ejercicio: sq, w: W, h: H });
check(estado(r, 'talones') === 'mejorar', 'los talones se levantan: «mantén los talones apoyados»');
// Sin pies a la vista: no se dice nada de los talones, y se avisa
r = analizarSerie(serie(sArriba, sAbajo, { oculto: ['talon', 'pie'] }), { ejercicio: sq, w: W, h: H });
check(estado(r, 'talones') === 'nada' && r.avisos.includes('poco_pies'), 'si no se ven los pies, no comprueba los talones (y lo avisa)');
// La última repetición, a medias
r = analizarSerie(serie(sArriba, sAbajo, { ultimaCorta: true }), { ejercicio: sq, w: W, h: H });
const ri = r.comprobaciones.find((c) => c.id === 'recorrido_igual');
check(ri?.estado === 'mejorar' && ri.reps.join() === String(r.reps.length), `la última, más corta: «el mismo recorrido en todas» (${ri?.reps})`);
check(textoReps([5]) === 'En la 5' && textoReps([3, 5, 6]) === 'En la 3, la 5 y la 6', 'qué repeticiones, en palabras');
// Bajada en caída libre
r = analizarSerie(serie(sArriba, sAbajo, { ciclo: { bajada: 0.25, arriba: 1.1, subida: 0.8 } }), { ejercicio: sq, w: W, h: H });
check(estado(r, 'bajada') === 'mejorar', `bajada de menos de medio segundo: «controla la bajada» (${r.resumen.bajada} s)`);
// Grabada de frente: no mide la profundidad y pide grabar de lado
const deFrente = (p) => ({ ...p, der: Object.fromEntries(Object.entries(p).filter(([n]) => n !== 'der').map(([n, [x, y]]) => [n, [x + 160, y]])) });
r = analizarSerie(serie(deFrente(sArriba), deFrente(sAbajo), { frente: true }), { ejercicio: sq, w: W, h: H });
check(r.vista === 'frente' && estado(r, 'profundidad') === 'nada' && estado(r, 'pecho_cadera') === 'nada' && r.avisos.includes('vista_lado'), 'de frente: no comprueba lo que depende del ángulo y pide grabarla de lado');
check(r.reps.length === 5, 'pero cuenta las repeticiones igual');
// Casi no se ve a nadie
r = analizarSerie(serie(sArriba, sAbajo).slice(0, 4), { ejercicio: sq, w: W, h: H });
check(r.avisos.includes('sin_persona') && !r.reps.length && !r.comprobaciones.length, 'con casi nada del modelo: «casi no te encuentro», sin repeticiones ni comprobaciones');
// Quieto: sin repeticiones
r = analizarSerie(serie(sArriba, sArriba), { ejercicio: sq, w: W, h: H });
check(r.avisos.includes('sin_reps') && !r.comprobaciones.length, 'sin moverse: «no he encontrado repeticiones claras»');

// ---------------------------------------------------------------- peso muerto (de lado; empieza abajo)
console.log('\nPeso muerto de lado');
const dAbajo = { nariz: [420, 600], boca: [424, 612], oreja: [406, 596], hombro: [360, 640], codo: [345, 800], muneca: [330, 960], cadera: [230, 820], rodilla: [340, 960], tobillo: [300, 1100], talon: [282, 1110], pie: [370, 1112] };
const dArriba = { nariz: [322, 400], boca: [326, 412], oreja: [308, 396], hombro: [302, 450], codo: [305, 610], muneca: [312, 760], cadera: [300, 700], rodilla: [306, 900], tobillo: [300, 1100], talon: [282, 1110], pie: [370, 1112] };
const dm = { nombre: 'Peso muerto convencional' };
const cicloDm = { empiezaAbajo: true, abajo: 0.8, subida: 1.0, arriba: 0.4, bajada: 0.8 };
r = analizarSerie(serie(dArriba, dAbajo, { ciclo: cicloDm, dur: 16 }), { ejercicio: dm, w: W, h: H });
check(r.reps.length === 5, `cuenta las 5 desde el suelo (${r.reps.length})`);
check(['barra_pegada', 'despegue', 'bloqueo', 'rebote'].every((id) => estado(r, id) === 'bien') && !r.principal, `bien hecho: todo bien (${r.comprobaciones.map((c) => `${c.id}:${c.estado}`).join(' ')})`);
check(estado(r, 'bajada') === 'nada', 'en el peso muerto no se mira la bajada');
r = analizarSerie(serie({ ...dArriba, muneca: [420, 760], codo: [380, 610] }, { ...dAbajo, muneca: [440, 960], codo: [420, 800] }, { ciclo: cicloDm, dur: 16 }), { ejercicio: dm, w: W, h: H });
check(estado(r, 'barra_pegada') === 'mejorar' && r.principal === 'barra_pegada', 'la barra lejos del cuerpo: «llévala pegada a las piernas», lo primero');
r = analizarSerie(serie(dArriba, dAbajo, { ciclo: { ...cicloDm, abajo: 0 }, dur: 16 }), { ejercicio: dm, w: W, h: H });
check(estado(r, 'rebote') === 'mejorar', 'sin parar en el suelo: «deja la barra quieta un segundo, sin rebotar»');
r = analizarSerie(serie({ ...dArriba, cadera: [270, 720], rodilla: [330, 910], hombro: [340, 480] }, dAbajo, { ciclo: cicloDm, dur: 16 }), { ejercicio: dm, w: W, h: H });
check(estado(r, 'bloqueo') === 'mejorar', 'sin terminar de pie: «termina de pie del todo»');
r = analizarSerie(serie({ ...dArriba, cadera: [230, 700] }, dAbajo, { ciclo: cicloDm, dur: 16, mezcla: (n, u, f) => (f.tramo !== 'subida' ? u : n === 'cadera' ? 1 - Math.min(1, f.s / 0.4) : ['hombro', 'nariz', 'boca', 'oreja', 'codo', 'muneca'].includes(n) ? 1 - f.s ** 3 : u) }), { ejercicio: dm, w: W, h: H });
check(estado(r, 'despegue') === 'mejorar', 'la cadera se adelanta al despegar: «que suban a la vez la cadera y los hombros»');

// ---------------------------------------------------------------- banca (de lado, tumbado)
console.log('\nPress de banca');
const bArriba = { nariz: [330, 690], boca: [336, 692], oreja: [345, 680], hombro: [400, 700], codo: [402, 590], muneca: [404, 480], cadera: [700, 700], rodilla: [850, 640], tobillo: [900, 800], talon: [890, 815], pie: [940, 820] };
const bAbajo = { ...bArriba, codo: [330, 690], muneca: [430, 640] };
const bn = { nombre: 'Press de banca con barra (plano)' };
r = analizarSerie(serie(bArriba, bAbajo, { ciclo: { abajo: 0.4 }, dur: 16 }), { ejercicio: bn, w: W, h: H });
check(r.vista === 'lado' && r.reps.length === 5, `tumbado de lado: lado y 5 repeticiones (${r.vista}, ${r.reps.length})`);
check(estado(r, 'recorrido_pecho') === 'bien' && estado(r, 'bloqueo_codos') === 'bien' && estado(r, 'pausa_pecho') === 'bien', `hasta el pecho, brazos estirados y pausa abajo (${r.comprobaciones.map((c) => `${c.id}:${c.estado}`).join(' ')})`);
r = analizarSerie(serie(bArriba, { ...bArriba, codo: [372, 640], muneca: [420, 575] }, { ciclo: { abajo: 0.4 }, dur: 16 }), { ejercicio: bn, w: W, h: H });
check(estado(r, 'recorrido_pecho') === 'mejorar', 'se queda a medio camino: «baja la barra hasta la parte baja del pecho»');
r = analizarSerie(serie(bArriba, bAbajo, { ciclo: { abajo: 0 } }), { ejercicio: bn, w: W, h: H });
check(estado(r, 'pausa_pecho') === 'mejorar', 'rebota en el pecho: «para un instante abajo»');

// ---------------------------------------------------------------- press militar
console.log('\nPress militar');
const pArriba = { nariz: [330, 400], boca: [334, 412], oreja: [316, 396], hombro: [305, 450], codo: [308, 340], muneca: [310, 230], cadera: [300, 700], rodilla: [304, 900], tobillo: [300, 1100], talon: [282, 1110], pie: [362, 1112] };
const pAbajo = { ...pArriba, codo: [350, 520], muneca: [340, 430] };
const pm = { nombre: 'Press militar con barra de pie' };
r = analizarSerie(serie(pArriba, pAbajo), { ejercicio: pm, w: W, h: H });
check(r.reps.length === 5 && ['rodillas', 'tronco_recto', 'bloqueo_arriba'].every((id) => estado(r, id) === 'bien'), `estricto: todo bien (${r.comprobaciones.map((c) => `${c.id}:${c.estado}`).join(' ')})`);
r = analizarSerie(serie(pArriba, { ...pAbajo, cadera: [290, 740], rodilla: [340, 920], hombro: [300, 490], nariz: [326, 440], boca: [330, 452], oreja: [312, 436] }), { ejercicio: pm, w: W, h: H });
check(estado(r, 'rodillas') === 'mejorar' && r.principal === 'rodillas', 'con golpe de rodillas: «si necesitas un golpe de rodillas, sobra peso»');
r = analizarSerie(serie({ ...pArriba, hombro: [210, 470], nariz: [230, 420], boca: [234, 432], oreja: [216, 416], codo: [220, 350], muneca: [230, 240] }, pAbajo), { ejercicio: pm, w: W, h: H });
check(estado(r, 'tronco_recto') === 'mejorar', 'se echa hacia atrás: «mantén el tronco recto»');

// ---------------------------------------------------------------- hip thrust
console.log('\nHip thrust');
const hArriba = { nariz: [210, 600], boca: [214, 605], oreja: [222, 590], hombro: [260, 620], codo: [300, 640], muneca: [420, 660], cadera: [470, 620], rodilla: [640, 600], tobillo: [650, 800], talon: [640, 812], pie: [700, 815] };
const hAbajo = { ...hArriba, cadera: [440, 790], muneca: [430, 760], codo: [330, 700] };
const ht = { nombre: 'Hip thrust con barra' };
r = analizarSerie(serie(hArriba, hAbajo), { ejercicio: ht, w: W, h: H });
check(r.reps.length === 5 && estado(r, 'extension') === 'bien' && estado(r, 'tibias') === 'bien', `cadera en línea y tibias verticales (${r.comprobaciones.map((c) => `${c.id}:${c.estado}`).join(' ')})`);
r = analizarSerie(serie({ ...hArriba, cadera: [460, 690], muneca: [425, 700] }, hAbajo), { ejercicio: ht, w: W, h: H });
check(estado(r, 'extension') === 'mejorar' && r.principal === 'extension', 'se queda corto arriba: «sube hasta que la cadera quede en línea con el tronco»');
r = analizarSerie(serie({ ...hArriba, tobillo: [800, 760], talon: [790, 772], pie: [850, 775] }, { ...hAbajo, tobillo: [800, 760], talon: [790, 772], pie: [850, 775] }), { ejercicio: ht, w: W, h: H });
check(estado(r, 'tibias') === 'mejorar', 'pies muy adelantados: «que las tibias queden verticales»');

// ---------------------------------------------------------------- zancada de frente
console.log('\nBúlgara de frente');
const uArriba = { nariz: [360, 380], boca: [360, 392], oreja: [330, 376], hombro: [290, 450], codo: [270, 560], muneca: [265, 660], cadera: [320, 700], rodilla: [320, 900], tobillo: [320, 1100], talon: [320, 1112], pie: [320, 1125],
  der: { nariz: [360, 380], boca: [360, 392], oreja: [390, 376], hombro: [450, 450], codo: [470, 560], muneca: [475, 660], cadera: [400, 700], rodilla: [410, 880], tobillo: [420, 960], talon: [420, 970], pie: [420, 975] } };
const uAbajo = { ...uArriba, nariz: [360, 560], boca: [360, 572], oreja: [330, 556], hombro: [290, 630], codo: [270, 740], muneca: [265, 840], cadera: [320, 880], rodilla: [320, 960],
  der: { ...uArriba.der, nariz: [360, 560], boca: [360, 572], oreja: [390, 556], hombro: [450, 630], codo: [470, 740], muneca: [475, 840], cadera: [400, 880], rodilla: [410, 1060] } };
const bu = { nombre: 'Sentadilla búlgara' };
r = analizarSerie(serie(uArriba, uAbajo, { frente: true }), { ejercicio: bu, w: W, h: H });
check(r.vista === 'frente' && r.reps.length === 5, `de frente y 5 repeticiones (${r.vista}, ${r.reps.length})`);
check(estado(r, 'profundidad_u') === 'bien' && estado(r, 'rodilla_dentro') === 'bien', `baja lo bastante y la rodilla va en su línea (${r.comprobaciones.map((c) => `${c.id}:${c.estado}`).join(' ')})`);
r = analizarSerie(serie(uArriba, { ...uAbajo, rodilla: [395, 960] }, { frente: true }), { ejercicio: bu, w: W, h: H });
check(estado(r, 'rodilla_dentro') === 'mejorar', 'la rodilla de delante se mete hacia dentro: «que vaya en la línea del pie»');
r = analizarSerie(serie(uArriba, { ...uArriba, nariz: [360, 420], hombro: [290, 490], cadera: [320, 740], rodilla: [320, 915], der: { ...uArriba.der, hombro: [450, 490], cadera: [400, 740], rodilla: [410, 920] } }, { frente: true }), { ejercicio: bu, w: W, h: H });
check(estado(r, 'profundidad_u') === 'mejorar', 'apenas baja: «baja algo más»');

// ---------------------------------------------------------------- dominada de frente
console.log('\nDominada de frente');
const doAbajo = { nariz: [360, 520], boca: [360, 535], oreja: [330, 515], hombro: [300, 590], codo: [285, 450], muneca: [280, 320], cadera: [325, 840], rodilla: [330, 1000], tobillo: [335, 1150],
  der: { nariz: [360, 520], boca: [360, 535], oreja: [390, 515], hombro: [420, 590], codo: [435, 450], muneca: [440, 320], cadera: [395, 840], rodilla: [390, 1000], tobillo: [385, 1150] } };
const doArriba = { ...doAbajo, nariz: [360, 300], boca: [360, 315], oreja: [330, 295], hombro: [300, 370], codo: [240, 380], cadera: [325, 620], rodilla: [330, 780], tobillo: [335, 930],
  der: { ...doAbajo.der, nariz: [360, 300], boca: [360, 315], oreja: [390, 295], hombro: [420, 370], codo: [480, 380], cadera: [395, 620], rodilla: [390, 780], tobillo: [385, 930] } };
const dmd = { nombre: 'Dominadas' };
// (en una dominada, lo de arriba es la subida: la fase 1 es abajo)
r = analizarSerie(serie(doArriba, doAbajo, { frente: true }), { ejercicio: dmd, w: W, h: H });
check(r.reps.length === 5 && estado(r, 'barbilla') === 'bien' && estado(r, 'brazos_abajo') === 'bien', `barbilla por encima y brazos estirados abajo (${r.comprobaciones.map((c) => `${c.id}:${c.estado}`).join(' ')})`);
r = analizarSerie(serie({ ...doArriba, nariz: [360, 400], boca: [360, 415], hombro: [300, 470], cadera: [325, 720], der: { ...doArriba.der, nariz: [360, 400], boca: [360, 415], hombro: [420, 470], cadera: [395, 720] } }, doAbajo, { frente: true }), { ejercicio: dmd, w: W, h: H });
check(estado(r, 'barbilla') === 'mejorar' && r.principal === 'barbilla', 'se queda abajo: «sube hasta que la barbilla pase la barra»');

// ---------------------------------------------------------------- remo
console.log('\nRemo con barra');
const reAbajo = { nariz: [520, 620], boca: [524, 630], oreja: [500, 610], hombro: [470, 640], codo: [480, 780], muneca: [485, 920], cadera: [260, 720], rodilla: [330, 900], tobillo: [300, 1100], talon: [282, 1110], pie: [362, 1112] };
const reArriba = { ...reAbajo, codo: [400, 640], muneca: [470, 760] };
const rm = { nombre: 'Remo con barra' };
r = analizarSerie(serie(reArriba, reAbajo), { ejercicio: rm, w: W, h: H });
check(r.reps.length === 5 && estado(r, 'tronco_quieto') === 'bien' && estado(r, 'estirar_abajo') === 'bien', `tronco quieto y brazos estirados abajo (${r.comprobaciones.map((c) => `${c.id}:${c.estado}`).join(' ')})`);
r = analizarSerie(serie({ ...reArriba, hombro: [400, 560], nariz: [450, 530], boca: [454, 540], oreja: [430, 520], codo: [340, 580], muneca: [420, 700] }, reAbajo), { ejercicio: rm, w: W, h: H });
check(estado(r, 'tronco_quieto') === 'mejorar', 'se balancea: «mantén el tronco quieto: si tienes que balancearte, sobra peso»');

// ---------------------------------------------------------------- lo que no se ve bien
console.log('\nSolo lo que se ve');
r = analizarSerie(serie(sArriba, sAbajo, { vis: 0.3 }), { ejercicio: sq, w: W, h: H });
check(!r.comprobaciones.some((c) => c.estado === 'mejorar'), 'con los puntos mal vistos no corrige nada');
// Un ejercicio que no es un básico: solo repeticiones, recorrido y bajada
r = analizarSerie(serie(sArriba, sAbajo), { ejercicio: { nombre: 'Prensa 45º', grupos_musculares: ['cuadriceps'] }, w: W, h: H });
check(r.regla === 'otro' && r.reps.length === 5 && r.comprobaciones.every((c) => ['recorrido_igual', 'bajada'].includes(c.id)), 'otro ejercicio: solo lo común (recorrido igual y bajada)');
check(conCorrecciones('esencial') && conCorrecciones('coach') && !conCorrecciones('atleta'), 'FBE Esencial y el coach ven las correcciones; un atleta de FBE Equipo, solo lo medido');
check(Object.values(TEXTOS_AVISO).every((t) => typeof t === 'string' && t.length > 10), 'cada aviso tiene su frase');

// ---------------------------------------------------------------- la palanca (punto 7)
console.log('\nLa palanca (abajo en la sentadilla y el rumano, al despegar en el peso muerto)');
// Abajo: el hombro (la barra) y dónde quedan la cadera y la rodilla respecto a su vertical
const conAbajo = (cambios) => ({ ...sAbajo, ...cambios });
const muyCadera = conAbajo({ hombro: [420, 760], cadera: [240, 940], rodilla: [440, 930] });
const muyRodilla = conAbajo({ hombro: [330, 720], nariz: [360, 660], boca: [364, 672], oreja: [346, 656], codo: [330, 770], muneca: [345, 712], cadera: [250, 930], rodilla: [470, 920] });
const parecida = conAbajo({ hombro: [360, 740], nariz: [390, 680], boca: [394, 692], oreja: [376, 676], codo: [356, 790], muneca: [372, 732], cadera: [250, 930], rodilla: [470, 920] });
r = analizarSerie(serie(sArriba, muyCadera), { ejercicio: sq, w: W, h: H });
check(r.palanca?.reps.length === 5 && r.palanca.momento === 'abajo' && r.palanca.carga === 'hombro', `una por repetición, abajo y con la barra en el hombro (${r.palanca?.reps.length})`);
check(r.palanca.reparto === 'cadera' && textosPalanca(r.palanca).reparto.startsWith('Abajo, la línea de la carga pasa más lejos de tu cadera'), `tronco inclinado: «le exige más a la cadera» (${r.palanca.reps[0].brazo.cadera} / ${r.palanca.reps[0].brazo.rodilla} muslos)`);
const p0 = r.palanca.reps[0];
check(Math.abs(p0.puntos.carga[0] - 420 / W) < 0.01 && Math.abs(p0.puntos.cadera[0] - 240 / W) < 0.01 && Math.abs(p0.puntos.rodilla[1] - 930 / H) < 0.01, 'con los puntos del momento (para dibujarlos), de 0 a 1 como el vídeo');
check(Math.abs(p0.t - r.reps[0].t[1]) < 0.01, 'en el momento de abajo de cada repetición');
r = analizarSerie(serie(sArriba, muyRodilla), { ejercicio: sq, w: W, h: H });
check(r.palanca.reparto === 'rodilla' && /le exige más a la rodilla/.test(textosPalanca(r.palanca).reparto), `tronco recto y rodillas delante: «le exige más a la rodilla» (${r.palanca.reps[0].brazo.cadera} / ${r.palanca.reps[0].brazo.rodilla})`);
r = analizarSerie(serie(sArriba, parecida), { ejercicio: sq, w: W, h: H });
check(r.palanca.reparto === 'repartido' && /se reparte entre las dos/.test(textosPalanca(r.palanca).reparto), `a una distancia parecida: «se reparte entre las dos» (${r.palanca.reps[0].brazo.cadera} / ${r.palanca.reps[0].brazo.rodilla})`);
check(r.palanca.cambio === null && textosPalanca(r.palanca).cambio === null, 'igual en todas: no dice que cambie');
// Las dos últimas, con el tronco más inclinado (como al cansarse): la carga se aleja de la cadera
{
  const ciclo = { reps: 5, inicio: 0.6, arriba: 0.4, bajada: 1.2, abajo: 0.1, subida: 0.8 };
  const T = 2.5, fotos = [];
  for (let t = 0; t <= 14; t += 1 / 15) {
    const f = fase(t, ciclo);
    const i = Math.floor((t - ciclo.inicio) / T);
    const abajo = i >= 3 ? muyCadera : parecida;
    const pose = {};
    for (const n of Object.keys(sArriba)) pose[n] = lerp(sArriba[n], abajo[n], f.u);
    fotos.push({ t: Math.round(t * 1000) / 1000, kp: fotograma(pose) });
  }
  r = analizarSerie(fotos, { ejercicio: sq, w: W, h: H });
  check(r.palanca.cambio === 'cadera_mas' && textosPalanca(r.palanca).cambio === TEXTOS_PALANCA.cadera_mas, `de la primera a la última, la carga se aleja de la cadera: «la cadera trabaja más que al principio» (${r.palanca.reps.map((x) => x.brazo.cadera).join(' → ')})`);
}
// Peso muerto: al despegar, con las manos (la barra) delante de la rodilla y lejos de la cadera
r = analizarSerie(serie(dArriba, dAbajo, { ciclo: cicloDm, dur: 16 }), { ejercicio: dm, w: W, h: H });
check(r.palanca?.momento === 'despegue' && r.palanca.carga === 'muneca' && r.palanca.reps.length === 5, 'peso muerto: al despegar la barra, con la carga en las manos');
check(r.palanca.reparto === 'cadera' && textosPalanca(r.palanca).reparto.startsWith('Al despegar la barra, la línea de la carga pasa más lejos de tu cadera'), `y, como es normal al despegar, le exige más a la cadera (${r.palanca.reps[0].brazo.cadera} / ${r.palanca.reps[0].brazo.rodilla})`);
check(Math.abs(r.palanca.reps[0].puntos.carga[1] - 960 / H) < 0.02, 'el momento es con la barra aún abajo (al empezar a subir)');
// Rumano: abajo; de frente: no se ve la palanca y pide grabar de lado; los demás ejercicios: no hay palanca
r = analizarSerie(serie(dArriba, dAbajo, { ciclo: { abajo: 0.2, subida: 1.0, arriba: 0.4, bajada: 1.2 } }), { ejercicio: { nombre: 'Peso muerto rumano' }, w: W, h: H });
check(r.palanca?.momento === 'abajo' && r.palanca.reps.length >= 4 && textosPalanca(r.palanca).reparto.startsWith('Abajo,'), `rumano: abajo (${r.palanca?.reps.length})`);
r = analizarSerie(serie(deFrente(sArriba), deFrente(sAbajo), { frente: true }), { ejercicio: sq, w: W, h: H });
check(r.palanca?.necesita === 'lado' && textosPalanca(r.palanca).necesita === 'Para ver la palanca, graba la serie de lado.', 'de frente: «para ver la palanca, graba la serie de lado» (y nada más)');
r = analizarSerie(serie(sArriba, sAbajo), { ejercicio: { nombre: 'Press de banca' }, w: W, h: H });
check(!r.palanca && !PALANCA.banca, 'en la banca (y el resto), no hay palanca');
check(Object.values(TEXTOS_PALANCA).flatMap((v) => (typeof v === 'string' ? [v] : Object.values(v))).every((t) => !/\d/.test(t)), 'sin cifras en las frases (nada de cargas en la articulación)');

// ---------------------------------------------------------------- el encuadre antes de grabar
console.log('\nEl encuadre antes de grabar');
const kpDe = (pose, o) => fotograma(pose, o);
check(revisarEncuadre(kpDe(sArriba), { vista: 'lado', w: W, h: H }).estado === 'ok', 'de lado y entero: «Bien encuadrado»');
check(revisarEncuadre(null).motivo === 'nadie' && revisarEncuadre(Array.from({ length: 33 }, () => [0.5, 0.5, 0.01])).motivo === 'nadie', 'sin nadie: «No te veo»');
const cortado = Object.fromEntries(Object.entries(sArriba).map(([n, [x, y]]) => [n, [x, y + 250]]));
check(revisarEncuadre(kpDe(cortado, { oculto: ['tobillo', 'talon', 'pie'] }), { vista: 'lado', w: W, h: H }).motivo === 'pies', 'los pies fuera: «que se te vean los pies»');
const arribaDel = Object.fromEntries(Object.entries(sArriba).map(([n, [x, y]]) => [n, [x, y - 400]]));
check(revisarEncuadre(kpDe(arribaDel), { vista: 'lado', w: W, h: H }).motivo === 'cabeza', 'la cabeza cortada: «que se te vea la cabeza»');
const pequeno = Object.fromEntries(Object.entries(sArriba).map(([n, [x, y]]) => [n, [360 + (x - 300) * 0.3, 640 + (y - 700) * 0.3]]));
check(revisarEncuadre(kpDe(pequeno), { vista: 'lado', w: W, h: H }).motivo === 'pequeno', 'muy lejos: «acércate un poco»');
check(revisarEncuadre(kpDe(deFrente(sArriba), { frente: true }), { vista: 'lado', w: W, h: H }).motivo === 'lado', 'de frente cuando pide de lado: «ponte de lado»');
check(revisarEncuadre(kpDe(sArriba), { vista: 'frente', w: W, h: H }).motivo === 'frente', 'de lado cuando pide de frente: «ponte de frente»');
check(revisarEncuadre(kpDe(deFrente(sArriba), { frente: true }), { vista: '45', w: W, h: H }).estado === 'ok', 'a 45° vale casi todo');
const est = crearEstabilizador(3);
const a1 = est({ motivo: 'ok', estado: 'ok' }); const a2 = est({ motivo: 'pies', estado: 'ajustar' }); const a3 = est({ motivo: 'pies', estado: 'ajustar' }); const a4 = est({ motivo: 'pies', estado: 'ajustar' });
check(a1.motivo === 'ok' && a2.motivo === 'ok' && a3.motivo === 'ok' && a4.motivo === 'pies', 'el aviso no cambia con cada fotograma: hacen falta tres seguidos');
check(vistaDe(serie(sArriba, sAbajo), W, H).vista === 'lado' && vistaDe(serie(deFrente(sArriba), deFrente(sAbajo), { frente: true }), W, H).vista === 'frente', 'distingue de lado y de frente en una serie');

console.log(`\n${ok} correctas, ${mal} fallidas`);
if (mal) process.exit(1);
