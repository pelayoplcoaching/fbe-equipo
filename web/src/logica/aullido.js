// El aullido del lobo en la portada (v0.305): la primera vez que se abre la app cada día, al acabar de dibujarse, el lobo
// levanta la cabeza, aúlla y vuelve a ser el emblema de siempre. Aquí, lo que se prueba sin navegador: cuándo toca y su
// línea de tiempo. Lo que se ve y lo que suena, en ui/aullido.js; los fotogramas, en ui/aullido-fotogramas.js.

// Los tiempos, en segundos desde que el lobo empieza a subir la cabeza (los de la vista previa que aprobó Pelayo)
export const AULLIDO = {
  fps: 24,
  sube: 10,                       // fotogramas de subida (del 1 al 10; el 0 es el propio lobo, que no se toca)
  baja: [8, 7, 6, 5, 4, 3, 1, 0], // los de bajada, de vuelta al emblema
  sostener: 0.55,                 // sin sonido, lo que aguanta arriba con la boca abierta
  voz: 6.5 / 24,                  // con sonido, la voz arranca justo cuando abre la boca
  bajaConVoz: 1.72,               // con sonido, empieza a bajar la cabeza a esto de la voz, cuando cae el tono
  tarde: 1.7,                     // si la app llega más tarde (segundos desde que se abrió la página), no aúlla: no se espera más
};

// Cuándo aúlla. corta: la portada corta (ya se abrió hoy, o se viene de un aviso o un enlace); quieto: «reducir movimiento»;
// ligero: el modo ligero o un móvil lento; oculta: la página no se ve; automatico: un navegador de pruebas (solo si la
// prueba lo pide: probar); guardada: la app ya está guardada en el móvil (la primera vez, los fotogramas aún no están);
// t: segundos desde que se abrió la página.
export function debeAullar({ corta = false, quieto = false, ligero = false, oculta = false, automatico = false, probar = false, guardada = false, t = 0 } = {}) {
  if (automatico && !probar) return false;
  if (corta || quieto || ligero || oculta) return false;
  if (!guardada && !probar) return false;
  return Number.isFinite(t) && t >= 0 && t <= AULLIDO.tarde;
}

// La línea de tiempo: [segundo, qué, valor], en orden. «f»: el fotograma que se pinta; «aulla»: 1 al llegar arriba (el
// lobo se eleva un poco y le brillan los ojos), 0 al empezar a bajar; «ondas»: salen las ondas, el halo de la luna y las
// estrellas del Lobo; «fin»: el lobo vuelve a ser el emblema y la portada ya se puede ir.
export function planAullido({ conVoz = false } = {}) {
  const { fps, sube, baja, sostener, voz, bajaConVoz } = AULLIDO;
  const arriba = sube / fps;
  const bajar = conVoz ? voz + bajaConVoz : arriba + sostener;
  const p = [];
  for (let i = 1; i <= sube; i++) p.push([i / fps, 'f', i]);
  p.push([arriba - 1 / fps, 'aulla', 1], [arriba, 'ondas', 1], [bajar, 'aulla', 0]);
  baja.forEach((k, j) => p.push([bajar + (j + 1) / fps, 'f', k]));
  p.push([bajar + baja.length / fps, 'fin', 0]);
  return p.sort((a, b) => a[0] - b[0]);
}

// Lo que dura, del primer movimiento al emblema (sin sonido, 1,3 s; con sonido, 2,3 s)
export const duracionAullido = (conVoz = false) => { const p = planAullido({ conVoz }); return p[p.length - 1][0]; };
