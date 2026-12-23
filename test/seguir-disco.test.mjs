// (23/12/2026) El seguidor de la barra con sus dos ajustes (logica/seguir-disco.js): abstenerse cuando lo seguido deja de parecer
// un disco y recuperar el disco tras perderlo. Con escenas de mentira; con vídeos reales se mide en validacion-camara/.
import { crearSeguidor } from '../web/src/logica/analisis.js';
import { crearSeguidorDeDisco, discoAlli, discoEnLaFranja } from '../web/src/logica/seguir-disco.js';
let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
const W = 240, H = 320, R = 18;
let sem = 3; const azar = () => { sem = (sem * 16807) % 2147483647; return sem / 2147483647; };
// Un fondo con textura fija y, encima, lo que se pida: un disco (aro claro, centro oscuro), un cuadrado del mismo tamaño o nada
const fondo = new Uint8Array(W * H); for (let i = 0; i < W * H; i++) fondo[i] = 90 + Math.floor(azar() * 30) + (((i % W) >> 4) % 2) * 12;
function foto({ x, y, forma = 'disco', mezcla = 1 }) {
  const g = Uint8Array.from(fondo);
  if (forma === 'nada') return g;
  for (let j = Math.max(0, Math.floor(y - R - 2)); j < Math.min(H, y + R + 3); j++) for (let i = Math.max(0, Math.floor(x - R - 2)); i < Math.min(W, x + R + 3); i++) {
    const d = Math.hypot(i - x, j - y), c = Math.max(Math.abs(i - x), Math.abs(j - y));
    const enDisco = d <= R ? (d > R * 0.72 ? 215 : d < R * 0.2 ? 200 : 35) : null, enCuadro = c <= R ? (c > R * 0.72 ? 215 : c < R * 0.2 ? 200 : 35) : null;
    const a = enDisco, b = forma === 'disco' ? enDisco : enCuadro;
    const v = mezcla >= 1 ? b : (a == null && b == null ? null : (1 - mezcla) * (a ?? g[j * W + i]) + mezcla * (b ?? g[j * W + i]));
    if (v != null) g[j * W + i] = Math.round(v);
  }
  return g;
}
const c0 = { x: 120, y: 250, r: R };
// 1) ¿hay un disco ahí?
check(!!discoAlli(foto(c0), W, H, c0), 'discoAlli: ve el disco donde está');
check(!discoAlli(foto(c0), W, H, { x: 60, y: 80, r: R }), 'discoAlli: en el fondo no hay disco');
check(!discoAlli(foto({ ...c0, forma: 'cuadro' }), W, H, c0), 'discoAlli: un cuadrado del mismo tamaño no es un disco');
const f = discoEnLaFranja(foto({ x: 126, y: 120 }), W, H, c0);
check(!!f && Math.hypot(f.x - 126, f.y - 120) < 6, 'discoEnLaFranja: encuentra el disco 7 radios más arriba');
// 2) sin ajustes es el seguidor de siempre
const sube = (i) => ({ x: 120, y: 250 - 1.5 * i });
{ const a = crearSeguidor(foto(c0), W, H, c0), b = crearSeguidorDeDisco(foto(c0), W, H, c0); let igual = true;
  for (let i = 1; i <= 60; i++) { const g = foto(sube(i)), p = a.paso(g), q = b.paso(g); if (p.x !== q.x || p.y !== q.y || p.estado !== q.estado || p.conf !== q.conf) igual = false; }
  check(igual, 'sin ajustes da exactamente lo mismo que crearSeguidor'); }
// 3) abstenerse: sigue un disco limpio hasta el final; si lo seguido se va volviendo un cuadrado, se para y dice por qué
{ const s = crearSeguidorDeDisco(foto(c0), W, H, c0, { abstenerse: true }); let ultimo = null;
  for (let i = 1; i <= 90; i++) ultimo = s.paso(foto(sube(i)));
  check(s.esDisco && ultimo.estado === 'ok' && Math.abs(ultimo.y - sube(90).y) < 4, 'abstenerse: un disco que sube tres segundos se sigue hasta el final'); }
{ const base = crearSeguidor(foto(c0), W, H, c0), s = crearSeguidorDeDisco(foto(c0), W, H, c0, { abstenerse: true }); let b = null, r = null, en = null;
  for (let i = 1; i <= 150; i++) { const g = foto({ ...sube(i * 0.4), forma: 'cuadro', mezcla: Math.min(1, i / 40) }); b = base.paso(g); r = s.paso(g); if (r.estado === 'perdido' && en == null) en = i; }
  check(r.estado === 'perdido' && r.motivo === 'no parece un disco', `abstenerse: cuando lo seguido deja de ser un disco, se para (fotograma ${en}; el de siempre acaba «${b.estado}»)`); }
{ const cuadro = { ...c0, forma: 'cuadro' }, s = crearSeguidorDeDisco(foto(cuadro), W, H, c0, { abstenerse: true }); let r = null;
  for (let i = 1; i <= 90; i++) r = s.paso(foto({ ...sube(i), forma: 'cuadro' }));
  check(!s.esDisco && r.estado === 'ok', 'abstenerse: si lo tocado no era un disco (la punta de la barra), no se exige y sigue como siempre'); }
// 4) recuperar: el disco desaparece medio segundo (emborronado) y reaparece 6 radios más arriba
const salto = (i) => (i <= 20 ? { x: 120, y: 250 - i } : i <= 35 ? { x: 120, y: 0, forma: 'nada' } : { x: 124, y: 122 - 0.5 * (i - 35) });
{ const base = crearSeguidor(foto(c0), W, H, c0); let b = null; for (let i = 1; i <= 80; i++) { b = base.paso(foto(salto(i))); if (b.estado === 'perdido') break; }
  const s = crearSeguidorDeDisco(foto(c0), W, H, c0, { recuperar: true }); let r = null, vuelve = null;
  for (let i = 1; i <= 80; i++) { r = s.paso(foto(salto(i))); if (r.recuperado && vuelve == null) vuelve = i; }
  check(b.estado === 'perdido', 'recuperar: el seguidor de siempre la pierde en el salto');
  check(vuelve != null && r.estado === 'ok' && Math.hypot(r.x - salto(80).x, r.y - salto(80).y) < 5, `recuperar: la vuelve a encontrar (fotograma ${vuelve}) y acaba encima del disco`); }
{ const s = crearSeguidorDeDisco(foto(c0), W, H, c0, { recuperar: true }); let r = null, n = 0;
  for (let i = 1; i <= 120; i++) { r = s.paso(foto(i <= 20 ? sube(i) : { x: 0, y: 0, forma: 'nada' })); n = i; if (r.estado === 'perdido') break; }
  check(r.estado === 'perdido' && n < 90, `recuperar: si el disco no vuelve, se da por perdida (fotograma ${n})`); }
console.log(`\n${ok} correctas, ${fallos} fallidas`);
if (fallos) process.exit(1);
