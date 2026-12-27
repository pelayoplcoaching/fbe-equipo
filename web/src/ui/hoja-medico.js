// (27/12/2026) La hoja para su médico, en PDF: se dibuja en el móvil (nada sale de él hasta que la comparte) y se guarda cada página
// como una imagen dentro del PDF. Blanco y negro, para que se imprima bien. Sin colores según el número: la app no interpreta nada.
import { grafica, porSemanas, sitioDeSemana, SEMANAS_HOJA } from '../logica/tension.js';
import { lunesDe, sumarDias } from '../logica/fechas.js';

// ---------------------------------------------------------------- el PDF (lo mínimo: una imagen JPEG por página, en A4)
const octetos = (t) => Uint8Array.from(t, (c) => c.charCodeAt(0) & 255);
// paginas: [{ jpeg: Uint8Array, w, h }]. titulo, solo con letras sin tilde (va en los datos del archivo)
export function pdfDeImagenes(paginas, titulo = 'Hoja para mi medico') {
  const A4 = [595, 842], trozos = [], sitios = [];
  let largo = 0;
  const pon = (x) => { const o = typeof x === 'string' ? octetos(x) : x; trozos.push(o); largo += o.length; };
  const objeto = (n, cuerpo) => { sitios[n] = largo; pon(`${n} 0 obj\n`); for (const c of cuerpo) pon(c); pon('\nendobj\n'); };
  pon('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
  const ids = paginas.map((_, i) => 4 + i * 3), total = 3 + paginas.length * 3;
  objeto(1, ['<< /Type /Catalog /Pages 2 0 R /Lang (es-ES) >>']);
  objeto(2, [`<< /Type /Pages /Count ${paginas.length} /Kids [${ids.map((n) => `${n} 0 R`).join(' ')}] >>`]);
  objeto(3, [`<< /Title (${titulo.replace(/[^ -~]|[()\\]/g, '')}) /Producer (FBE) >>`]);
  paginas.forEach((p, i) => {
    const n = ids[i], dibujo = `q ${A4[0]} 0 0 ${A4[1]} 0 0 cm /P Do Q`;
    objeto(n, [`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${A4[0]} ${A4[1]}] /Resources << /XObject << /P ${n + 1} 0 R >> >> /Contents ${n + 2} 0 R >>`]);
    objeto(n + 1, [`<< /Type /XObject /Subtype /Image /Width ${p.w} /Height ${p.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${p.jpeg.length} >>\nstream\n`, p.jpeg, '\nendstream']);
    objeto(n + 2, [`<< /Length ${dibujo.length} >>\nstream\n${dibujo}\nendstream`]);
  });
  const tabla = largo;
  pon(`xref\n0 ${total + 1}\n0000000000 65535 f \n`);
  for (let n = 1; n <= total; n++) pon(`${String(sitios[n]).padStart(10, '0')} 00000 n \n`);
  pon(`trailer\n<< /Size ${total + 1} /Root 1 0 R /Info 3 0 R >>\nstartxref\n${tabla}\n%%EOF\n`);
  const todo = new Uint8Array(largo);
  let i = 0;
  for (const t of trozos) { todo.set(t, i); i += t.length; }
  return todo;
}

// ---------------------------------------------------------------- las páginas
const W = 1654, H = 2339, M = 130, LETRA = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
// (en papel: negro y los grises de la paleta)
const NEGRO = '#000000', GRIS = '#4F4E5E', LINEA = '#C7C6CF', FONDO = '#EEEEF2';
export function dibujarHoja(h, { tomas = [], sesiones = null, hoy, crear = () => document.createElement('canvas') } = {}) {
  const paginas = [];
  let x = null, y = 0;
  const letra = (t, peso = 400) => { x.font = `${peso} ${t}px ${LETRA}`; };
  const pagina = () => {
    const c = crear(); c.width = W; c.height = H; x = c.getContext('2d');
    x.fillStyle = '#FFFFFF'; x.fillRect(0, 0, W, H); x.fillStyle = NEGRO; x.textBaseline = 'alphabetic';
    paginas.push(c); y = M;
  };
  const cabe = (alto) => { if (y + alto > H - M - 60) pagina(); };
  const partir = (texto, ancho) => {
    const L = []; let l = '';
    for (let p of String(texto).split(' ')) {
      while (x.measureText(p).width > ancho) { let n = p.length - 1; while (n > 1 && x.measureText(p.slice(0, n)).width > ancho) n--; if (l) { L.push(l); l = ''; } L.push(p.slice(0, n)); p = p.slice(n); }
      const t = l ? `${l} ${p}` : p;
      if (x.measureText(t).width > ancho && l) { L.push(l); l = p; } else l = t;
    }
    if (l) L.push(l);
    return L.length ? L : [''];
  };
  const parrafo = (texto, { t = 32, peso = 400, color = NEGRO, tras = 14 } = {}) => {
    letra(t, peso);
    for (const l of partir(texto, W - 2 * M)) { cabe(t * 1.4); letra(t, peso); x.fillStyle = color; y += t; x.fillText(l, M, y); y += t * 0.4; }
    y += tras; x.fillStyle = NEGRO;
  };
  const tabla = (b) => {
    const n = b.cab.length, total = W - 2 * M, hueco = 28;
    letra(30, 400);
    const quiere = b.cab.map((c, i) => Math.max(...[c, ...b.filas.map((f) => f[i] || '')].map((t) => x.measureText(String(t)).width)) + hueco);
    const min = b.cab.map((c, i) => Math.min(quiere[i], x.measureText(c).width + hueco + 40));
    const suma = quiere.reduce((a, v) => a + v, 0), sobra = Math.max(0, total - min.reduce((a, v) => a + v, 0)), falta = quiere.map((q, i) => q - min[i]), f = falta.reduce((a, v) => a + v, 0) || 1;
    const anchos = suma <= total ? quiere : min.map((m, i) => m + sobra * falta[i] / f);
    const cab = () => { letra(26, 700); x.fillStyle = GRIS; let cx = M; y += 28; b.cab.forEach((c, i) => { x.fillText(c, cx, y); cx += anchos[i]; }); y += 14; x.fillStyle = NEGRO; x.fillRect(M, y, total, 3); y += 6; };
    cabe(150); cab();
    for (const fila of b.filas) {
      letra(30, 400);
      const celdas = fila.map((c, i) => partir(c, anchos[i] - hueco)), alto = Math.max(...celdas.map((c) => c.length)) * 38 + 18;
      if (y + alto > H - M - 60) { pagina(); cab(); }
      letra(30, 400);
      let cx = M;
      celdas.forEach((ls, i) => { x.fillStyle = NEGRO; if (i === (b.k === 'tension' ? b.cab.indexOf('Alta/baja') : 1)) letra(30, 700); else letra(30, 400); ls.forEach((l, k) => x.fillText(l, cx, y + 36 + k * 38)); cx += anchos[i]; });
      y += alto; x.fillStyle = LINEA; x.fillRect(M, y, total, 1.5); y += 2;
    }
    x.fillStyle = NEGRO; y += 14;
    void n;
  };
  // La gráfica: cada toma, una barra de la baja a la alta; debajo, las sesiones de cada semana, con el mismo calendario
  const dibujo = () => {
    const desde = sumarDias(lunesDe(hoy), -7 * (SEMANAS_HOJA - 1)), hasta = hoy, g = grafica(tomas, { desde, hasta });
    if (g.puntos.length < 2) return;
    const alto = 380, altoS = sesiones ? 130 : 0, izq = M + 70, ancho = W - M - izq;
    cabe(alto + altoS + 110);
    y += 16;
    const Y = (v) => y + alto - ((v - g.min) / (g.max - g.min)) * alto;
    letra(24, 400); x.textAlign = 'right';
    for (const m of g.marcas) { x.fillStyle = LINEA; x.fillRect(izq, Y(m), ancho, 1.5); x.fillStyle = GRIS; x.fillText(String(m), izq - 14, Y(m) + 8); }
    x.textAlign = 'left'; x.strokeStyle = NEGRO; x.lineWidth = 9; x.lineCap = 'round';
    for (const p of g.puntos) { x.beginPath(); x.moveTo(izq + p.x * ancho, Y(p.sistolica)); x.lineTo(izq + p.x * ancho, Y(p.diastolica)); x.stroke(); }
    y += alto + 12;
    if (sesiones) {
      const ss = porSemanas(sesiones, desde, hasta), tope = Math.max(4, ...ss.map((s) => s.n));
      for (const s of ss) {
        const [a, b] = sitioDeSemana(s.lunes, { desde, hasta }), hh = (s.n / tope) * (altoS - 44);
        x.fillStyle = FONDO; x.fillRect(izq + a * ancho + 4, y + 4, (b - a) * ancho - 8, altoS - 44);
        x.fillStyle = GRIS; x.fillRect(izq + a * ancho + 4, y + 4 + altoS - 44 - hh, (b - a) * ancho - 8, hh);
        x.textAlign = 'center'; letra(22, 400); x.fillStyle = NEGRO; if (s.n) x.fillText(String(s.n), izq + ((a + b) / 2) * ancho, y + altoS - 14); x.textAlign = 'left';
      }
      y += altoS;
    }
    y += 8;
    parrafo(`Últimas ${SEMANAS_HOJA} semanas. Arriba, cada toma: de la baja a la alta, en mmHg.${sesiones ? ' Abajo, las sesiones de entreno de cada semana.' : ''}`, { t: 26, color: GRIS, tras: 18 });
  };
  pagina();
  parrafo(h.titulo, { t: 54, peso: 800, tras: 10 });
  parrafo([h.nombre, h.fecha].filter(Boolean).join(' · '), { t: 34, color: GRIS, tras: 26 });
  for (const b of h.bloques) {
    cabe(220); y += 22;
    parrafo(b.titulo, { t: 38, peso: 700, tras: 4 });
    if (b.k === 'tension') dibujo();
    if (b.cab) tabla(b);
    for (const l of b.lineas || []) parrafo(l, { t: 30 });
    if (b.pie) parrafo(b.pie, { t: 28, color: GRIS });
  }
  paginas.forEach((c, i) => {
    x = c.getContext('2d'); letra(24, 400); x.fillStyle = GRIS; x.textAlign = 'left'; x.fillText(h.pie, M, H - M + 30);
    if (paginas.length > 1) { x.textAlign = 'right'; x.fillText(`${i + 1} de ${paginas.length}`, W - M, H - M + 30); }
    x.textAlign = 'left';
  });
  return paginas;
}
const aJpeg = (c) => new Promise((si, no) => c.toBlob(async (b) => { if (!b) no(new Error('No se ha podido hacer la hoja')); else si({ jpeg: new Uint8Array(await b.arrayBuffer()), w: c.width, h: c.height }); }, 'image/jpeg', 0.9));
export async function hojaPdf(h, datos) {
  const ps = [];
  for (const c of dibujarHoja(h, datos)) ps.push(await aJpeg(c));
  return new Blob([pdfDeImagenes(ps)], { type: 'application/pdf' });
}
