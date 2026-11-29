// La escena del aullido (v0.305): lo que se ve, con Web Animations y estilos puestos desde aquí (la portada de
// index.html no cambia). Se pide solo si el lobo aúlla (ui/aullido.js decide); trae consigo los fotogramas.
// La cabeza que sube va en un trazado suyo (#fbe-aullido, en los defs de la portada) y, mientras aúlla, las capas de la
// portada (cuerpo, sombra, pelo, trazo y el recorte de la cara) apuntan a él en vez de a #fbe-lobo, así que salen solas con
// sus degradados de siempre. #fbe-lobo no se toca nunca: de él leen el lobo (loboD) la bienvenida, el carné o la escena
// final, que pueden estar montándose debajo de la portada mientras tanto.
import { planAullido, AULLIDO } from '../logica/aullido.js';
import { FOTOGRAMAS } from './aullido-fotogramas.js';
import { prepararVoz, sonar } from './aullido-voz.js';

const NS = 'http://www.w3.org/2000/svg';
const espera = (ms) => new Promise((r) => setTimeout(r, ms));

// Aúlla en la portada y resuelve cuando el lobo vuelve a ser el emblema (o si se corta, o si algo falla)
export function aullar(portada, conVoz) {
  return new Promise((listo) => escena(portada, conVoz, listo));
}

function escena(portada, conVoz, listo) {
  let hecho = false;
  const limpiar = [];
  const acabar = () => { if (hecho) return; hecho = true; for (const f of limpiar.splice(0)) { try { f(); } catch { /* lo siguiente */ } } listo(); };
  const voz = conVoz ? prepararVoz().catch(() => null) : Promise.resolve(null);
  const fotos = Promise.resolve(FOTOGRAMAS);
  // el lobo acaba antes su gesto (el trazo y el relleno; si la app ya está, ui/portada.js lo acelera)
  const gesto = Promise.all(portada.getAnimations({ subtree: true }).filter((x) => /^portada-(traza|rellena|lobo)$/.test(x.animationName || '')).map((x) => x.finished.catch(() => {})));
  Promise.all([fotos, gesto]).then(async ([F]) => {
    if (hecho) return;
    // el sonido, si aún no está, se espera un poco; si tarda más, aúlla sin él
    const v = conVoz ? await Promise.race([voz, espera(400).then(() => null)]) : null;
    if (hecho) return;
    if (!portada.isConnected || portada.hasAttribute('data-sale') || document.visibilityState === 'hidden' || !Array.isArray(F) || F.length < AULLIDO.sube) { acabar(); return; }
    correr(portada, F, v, acabar, limpiar);
  }).catch(acabar);
}

function correr(portada, F, voz, acabar, limpiar) {
  const svg = portada.querySelector('.portada-lobo');
  const relleno = svg && svg.querySelector('.portada-lobo-relleno');
  const defs = svg && svg.querySelector('defs');
  const usos = [...portada.querySelectorAll('use')].filter((u) => u.getAttribute('href') === '#fbe-lobo');
  if (!svg || !relleno || !defs || !usos.length) { acabar(); return; }
  const conVoz = !!voz;
  const fijos = [...svg.querySelectorAll('.portada-lobo-cara circle, .portada-lobo-cara ellipse')];
  const brillos = [...svg.querySelectorAll('.portada-lobo-fondo circle')].slice(0, 2);
  const ojosBrillo = [...svg.querySelectorAll('ellipse.portada-ojo')].slice(0, 2);
  const B0 = brillos.map((x) => [x.getAttribute('cx'), x.getAttribute('cy')]);
  const O0 = ojosBrillo.map((x) => [x.getAttribute('cx'), x.getAttribute('cy')]);
  const nuevos = [];   // dentro del lobo: se quitan al acabar, antes de que el lobo viaje a la cabecera
  const adornos = [];  // las ondas y el halo: se quitan solos al acabar su animación (o ya, si se corta)
  const anims = [];
  const enSvg = (padre, tag, attrs) => { const el = document.createElementNS(NS, tag); for (const k of Object.keys(attrs)) el.setAttribute(k, attrs[k]); padre.appendChild(el); return el; };

  // Los ojos de oro de los fotogramas, con su degradado
  const oro = enSvg(defs, 'linearGradient', { id: 'fbe-aullido-oro', x1: '0', y1: '0', x2: '0', y2: '1' });
  // (los tonos de la paleta: oro 100 y 300, ámbar 400)
  for (const [o, c] of [['0', '#FEEDC9'], ['.45', '#EBC166'], ['1', '#EC940D']]) enSvg(oro, 'stop', { offset: o, 'stop-color': c });
  const ojos = [0, 1].map(() => enSvg(relleno, 'path', { fill: 'url(#fbe-aullido-oro)', 'fill-rule': 'evenodd', d: '' }));
  // La cabeza de cada fotograma (con pathLength 1, como el lobo: el trazo de la portada lo necesita)
  const cabeza = enSvg(defs, 'path', { id: 'fbe-aullido', pathLength: '1', d: '' });
  nuevos.push(oro, ...ojos, cabeza);
  const apuntar = (id) => { for (const u of usos) if (u.getAttribute('href') !== id) u.setAttribute('href', id); };

  // Las ondas, sobre la caja del lobo (en sus medidas), y el halo, detrás de la luna
  const rp = portada.getBoundingClientRect(), rs = svg.getBoundingClientRect();
  const capa = document.createElement('span');
  capa.setAttribute('aria-hidden', 'true');
  Object.assign(capa.style, { position: 'absolute', left: `${rs.left - rp.left}px`, top: `${rs.top - rp.top}px`, width: `${rs.width}px`, height: `${rs.height}px`, pointerEvents: 'none', zIndex: '3' });
  const ondas = document.createElementNS(NS, 'svg');
  ondas.setAttribute('viewBox', svg.getAttribute('viewBox') || '150 82 954 1092');
  ondas.setAttribute('width', '100%'); ondas.setAttribute('height', '100%');
  ondas.style.overflow = 'visible';
  const R = 400, a0 = -Math.PI * 0.86, a1 = -Math.PI * 0.14;
  const arco = `M${(627 + R * Math.cos(a0)).toFixed(1)} ${(272 + R * Math.sin(a0)).toFixed(1)}A${R} ${R} 0 0 1 ${(627 + R * Math.cos(a1)).toFixed(1)} ${(272 + R * Math.sin(a1)).toFixed(1)}`;
  const arcos = ['2.6', '2', '1.5'].map((ancho) => {
    const p = enSvg(ondas, 'path', { d: arco, fill: 'none', stroke: '#EEECFF', 'stroke-width': ancho, 'stroke-linecap': 'round', 'vector-effect': 'non-scaling-stroke' });
    Object.assign(p.style, { opacity: '0', transformBox: 'view-box', transformOrigin: '627px 272px' });
    return p;
  });
  capa.appendChild(ondas);
  portada.appendChild(capa);
  adornos.push(capa);
  const noche = portada.querySelector('.portada-noche');
  let halo = null;
  if (noche) {
    halo = document.createElement('span');
    halo.setAttribute('aria-hidden', 'true');
    Object.assign(halo.style, { position: 'absolute', left: '50%', top: '45.97%', width: '150%', aspectRatio: '1', transform: 'translate(-50%,-50%)', borderRadius: '50%', background: 'radial-gradient(closest-side,rgba(190,196,255,.45),rgba(150,140,255,.16) 62%,transparent)', opacity: '0', pointerEvents: 'none', zIndex: '-1' });
    noche.insertBefore(halo, noche.firstChild);
    adornos.push(halo);
  }
  const lupus = [...portada.querySelectorAll('.portada-lupus')];

  const mostrar = (i) => {
    if (i === 0) {
      apuntar('#fbe-lobo');
      for (const x of fijos) x.style.visibility = '';
      for (const o of ojos) o.setAttribute('d', '');
      brillos.forEach((x, k) => { x.setAttribute('cx', B0[k][0]); x.setAttribute('cy', B0[k][1]); });
      ojosBrillo.forEach((x, k) => { x.setAttribute('cx', O0[k][0]); x.setAttribute('cy', O0[k][1]); });
      return;
    }
    const f = F[i - 1];
    cabeza.setAttribute('d', f.d);
    apuntar('#fbe-aullido');
    for (const x of fijos) x.style.visibility = 'hidden';
    ojos[0].setAttribute('d', f.oi); ojos[1].setAttribute('d', f.od);
    const g = [f.gi, f.gd];
    brillos.forEach((x, k) => { x.setAttribute('cx', g[k][0]); x.setAttribute('cy', g[k][1]); });
    ojosBrillo.forEach((x, k) => { x.setAttribute('cx', g[k][0]); x.setAttribute('cy', g[k][1]); });
  };

  // Arriba, el lobo se eleva un poco y le brillan los ojos; al bajar, vuelve
  const ARRIBA = { translate: '0 -1.6%', scale: '1.015' }, ABAJO = { translate: '0 0', scale: '1' };
  const BRILLO = 'drop-shadow(0 0 5px rgba(255,190,61,.95))';
  let subida = null, brillo = [];
  const aulla = (si) => {
    if (si) {
      subida = svg.animate([ABAJO, ARRIBA], { duration: 260, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'forwards' });
      brillo = ojos.map((o) => o.animate([{ filter: 'none' }, { filter: BRILLO }], { duration: 300, fill: 'forwards' }));
      anims.push(subida, ...brillo);
      return;
    }
    anims.push(svg.animate([ARRIBA, ABAJO], { duration: 300, easing: 'cubic-bezier(.3,0,.2,1)' }), ...ojos.map((o) => o.animate([{ filter: BRILLO }, { filter: 'none' }], { duration: 300 })));
    if (subida) subida.cancel();
    for (const b of brillo) b.cancel();
  };
  // Las ondas que salen del hocico, el halo de la luna y las estrellas del Lobo (con sonido, duran lo que la voz)
  const salenOndas = () => {
    const largo = conVoz ? 1600 : 1050, paso = conVoz ? 300 : 170, luz = conVoz ? 2100 : 1200;
    const curva = 'cubic-bezier(.15,.6,.3,1)';
    const suyas = arcos.map((p, i) => p.animate([{ opacity: 0, transform: 'scale(.42)', easing: curva }, { opacity: 0.95, offset: 0.14, easing: curva }, { opacity: 0.5, offset: 0.6, easing: curva }, { opacity: 0, transform: 'scale(1.25)' }], { duration: largo, delay: i * paso, fill: 'both' }));
    if (halo) suyas.push(halo.animate([{ opacity: 0, easing: 'ease-out' }, { opacity: 1, offset: 0.28, easing: 'ease-out' }, { opacity: 0 }], { duration: luz, fill: 'both' }));
    anims.push(...suyas, ...lupus.map((x) => x.animate([{ filter: 'brightness(1)', easing: 'ease-out' }, { filter: 'brightness(2.3) drop-shadow(0 0 3px #fff)', offset: 0.35, easing: 'ease-out' }, { filter: 'brightness(1)' }], { duration: conVoz ? 2100 : 1300 })));
    Promise.all(suyas.map((x) => x.finished.catch(() => {}))).then(() => { for (const el of adornos) el.remove(); });
  };

  const plan = planAullido({ conVoz });
  const callar = conVoz ? sonar(voz, AULLIDO.voz) : null;
  let raf = 0;
  // Un toque (o irse de la app) lo corta: el emblema de siempre, ya
  const cortar = () => {
    if (callar) callar();
    for (const x of anims) { try { x.cancel(); } catch { /* ya no está */ } }
    for (const el of adornos) el.remove();
    acabar();
  };
  const alOcultar = () => { if (document.visibilityState === 'hidden') cortar(); };
  portada.addEventListener('pointerdown', cortar, true);
  document.addEventListener('visibilitychange', alOcultar);
  limpiar.push(() => {
    cancelAnimationFrame(raf);
    portada.removeEventListener('pointerdown', cortar, true);
    document.removeEventListener('visibilitychange', alOcultar);
    mostrar(0);
    for (const el of nuevos) el.remove();
  });
  const t0 = performance.now();
  const paso = () => {
    if (!portada.isConnected) { cortar(); return; }
    const t = (performance.now() - t0) / 1000;
    while (plan.length && plan[0][0] <= t) {
      const [, que, v] = plan.shift();
      if (que === 'f') mostrar(v);
      else if (que === 'aulla') aulla(v === 1);
      else if (que === 'ondas') salenOndas();
      else if (que === 'fin') { acabar(); return; }
    }
    raf = requestAnimationFrame(paso);
  };
  raf = requestAnimationFrame(paso);
}
