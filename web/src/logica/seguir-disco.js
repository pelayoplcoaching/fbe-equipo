// (23/12/2026, correcciones 4 y 5 de validacion-camara/INFORME.md, apartado 10) El seguidor de la barra de logica/analisis.js con dos
// ajustes más, que se piden aparte y están APAGADOS si no se piden (sin ellos devuelve el seguidor de siempre, tal cual):
// · abstenerse: cada medio segundo mira si lo que sigue todavía parece un disco del mismo tamaño. Si deja de parecerlo dos veces
//   seguidas, se para ahí («perdido», motivo «no parece un disco») en vez de seguir midiendo otra cosa. Solo se exige cuando lo
//   tocado al empezar SÍ parecía un disco: quien toca la punta de una barra sin discos, o un disco visto de canto, sigue como antes.
// · recuperar: cuando el seguidor duda o se pierde (un levantamiento rápido emborrona el disco), busca un disco del mismo tamaño
//   en la franja vertical por la que se mueve la barra y, si lo encuentra, sigue desde ahí.
// Sin cámara ni vídeo aquí: los fotogramas en gris los da quien llama. Medido con vídeos reales en validacion-camara/
// (probar-seguidor.mjs --ajustes=abstenerse,recuperar).
import { crearSeguidor } from './analisis.js';
import { buscarDisco } from './disco.js';

export const CADA = 15, FALLOS = 2, ESPERA = 45;      // (en fotogramas de 1/30 s: mirar cada 0,5 s; buscar hasta 1,5 s)
const TAM = [0.75, 1.3], VUELTA = 0.67;

function recorte(gris, w, h, x0, y0, x1, y1) {
  x0 = Math.max(0, Math.round(x0)); y0 = Math.max(0, Math.round(y0)); x1 = Math.min(w, Math.round(x1)); y1 = Math.min(h, Math.round(y1));
  const cw = x1 - x0, ch = y1 - y0;
  if (cw < 12 || ch < 12) return null;
  const d = new Uint8Array(cw * ch);
  for (let j = 0; j < ch; j++) d.set(gris.subarray((y0 + j) * w + x0, (y0 + j) * w + x1), j * cw);
  return { d, cw, ch, x0, y0, lado: Math.max(cw, ch) };
}

// ¿Hay un disco de radio parecido a r con el centro cerca de (x, y)? (todo en píxeles de la imagen que se pasa)
// Devuelve { x, y, r, vuelta } o null. Mira solo el recorte de alrededor, con el mismo detector que busca el disco al empezar.
export function discoAlli(gris, w, h, { x, y, r }, { margen = 2.2, cerca = 0.6, minVuelta = VUELTA, tam = TAM } = {}) {
  const c = recorte(gris, w, h, x - margen * r, y - margen * r, x + margen * r + 1, y + margen * r + 1);
  if (!c) return null;
  const d = buscarDisco(c.d, c.cw, c.ch, { min: (tam[0] * r) / c.lado, max: (tam[1] * r) / c.lado, minVuelta });
  if (!d) return null;
  const dx = c.x0 + d.x * c.cw, dy = c.y0 + d.y * c.ch;
  return Math.hypot(dx - x, dy - y) <= cerca * r ? { x: dx, y: dy, r: d.r * c.lado, vuelta: d.vuelta } : null;
}

// El disco del mismo tamaño en la franja por la que sube y baja la barra (ancho ±3,5 radios; alto ±10), lo más cerca de (x, y)
export function discoEnLaFranja(gris, w, h, { x, y, r }, { ancho = 3.5, alto = 10, minVuelta = 0.8, tam = TAM } = {}) {
  const c = recorte(gris, w, h, x - ancho * r, y - alto * r, x + ancho * r + 1, y + alto * r + 1);
  if (!c) return null;
  const d = buscarDisco(c.d, c.cw, c.ch, { min: (tam[0] * r) / c.lado, max: (tam[1] * r) / c.lado, minVuelta, pista: { x: (x - c.x0) / c.cw, y: (y - c.y0) / c.ch } });
  return d ? { x: c.x0 + d.x * c.cw, y: c.y0 + d.y * c.ch, r: d.r * c.lado, vuelta: d.vuelta } : null;
}

// Lo mismo que crearSeguidor(gris, w, h, { x, y, r }) → { plantilla, paso(g) → { x, y, conf, estado } }, con los ajustes pedidos.
// Además: esDisco (si lo tocado parecía un disco), y en cada paso «recuperado: true» cuando vuelve a encontrarlo.
export function crearSeguidorDeDisco(gris, w, h, c, { abstenerse = false, recuperar = false } = {}) {
  let seg = crearSeguidor(gris, w, h, c);
  if (!seg || (!abstenerse && !recuperar)) return seg;
  const esDisco = !!discoAlli(gris, w, h, c);
  let n = 0, malos = 0, buscando = 0, bien = { x: c.x, y: c.y }, fin = null;
  return {
    get plantilla() { return seg.plantilla; },
    esDisco,
    paso(g) {
      if (fin) return fin;
      n++;
      let res = buscando ? { x: bien.x, y: bien.y, conf: 0, estado: 'perdido' } : seg.paso(g);
      if (res.estado !== 'ok' && recuperar && esDisco) {
        // (mientras busca, cuenta como dudoso: quien llama no mide ese tramo; si en 1,5 s no aparece, se acabó)
        const d = (buscando % 2 === 0) ? discoEnLaFranja(g, w, h, { x: bien.x, y: bien.y, r: c.r }) : null;
        const nuevo = d ? crearSeguidor(g, w, h, { x: d.x, y: d.y, r: c.r }) : null;
        if (nuevo) { seg = nuevo; buscando = 0; malos = 0; bien = { x: d.x, y: d.y }; return { x: d.x, y: d.y, conf: d.vuelta, estado: 'ok', recuperado: true }; }
        if (res.estado === 'perdido') { buscando++; if (buscando > ESPERA) { fin = { ...res, estado: 'perdido' }; return fin; } return { ...res, estado: 'dudoso', buscando: true }; }
        return res;
      }
      if (res.estado === 'perdido') { fin = res; return res; }
      if (res.estado === 'ok') {
        bien = { x: res.x, y: res.y };
        if (abstenerse && esDisco && n % CADA === 0) {
          if (discoAlli(g, w, h, { x: res.x, y: res.y, r: c.r })) malos = 0;
          else if (++malos >= FALLOS) { fin = { x: res.x, y: res.y, conf: res.conf, estado: 'perdido', motivo: 'no parece un disco' }; return fin; }
        }
      }
      return res;
    },
  };
}
