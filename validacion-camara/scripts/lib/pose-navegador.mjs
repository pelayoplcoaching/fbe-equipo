// Los puntos del cuerpo con el MISMO modelo que lleva la app en la web: @mediapipe/pose (la versión del package.json del
// repositorio), con las mismas opciones que web/src/ui/tecnica/analisis/pose.js, dentro de Chromium (Playwright). Los
// fotogramas se leen con ffmpeg (el Chromium de Playwright no trae H.264) y se pintan en un lienzo del tamaño que usa la
// app; el modelo recibe ese lienzo, como en la app.
//
// Lo que NO reproduce: el modelo del iPhone (Vision, nativa/ios/App/App/Pose.swift). En un iPhone los puntos son otros.
import http from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { fotogramas } from './video.mjs';

const aqui = dirname(fileURLToPath(import.meta.url));
export const RAIZ = join(aqui, '../../..');
const POSE_PAQUETE = join(RAIZ, 'node_modules/@mediapipe/pose');
export const VERSION_POSE = existsSync(join(POSE_PAQUETE, 'package.json')) ? JSON.parse(readFileSync(join(POSE_PAQUETE, 'package.json'), 'utf8')).version : null;

const TIPOS = { '.js': 'text/javascript', '.wasm': 'application/wasm', '.data': 'application/octet-stream', '.tflite': 'application/octet-stream', '.binarypb': 'application/octet-stream' };
const PAGINA = `<!doctype html><meta charset="utf-8"><title>pose</title><script src="/pose/pose.js"></script><script>
const r5 = (x) => Math.round(x * 1e5) / 1e5, r3 = (x) => Math.round(x * 1e3) / 1e3;
window.correr = async ({ id, complejidad, w, h }) => {
  const pose = new Pose({ locateFile: (f) => '/pose/' + f });
  // (las mismas opciones que crearDetector() en la app)
  pose.setOptions({ modelComplexity: complejidad === 1 ? 1 : 0, smoothLandmarks: true, enableSegmentation: false, smoothSegmentation: false, minDetectionConfidence: 0.5, minTrackingConfidence: 0.5, selfieMode: false });
  let pendiente = null;
  pose.onResults((r) => { const f = pendiente; pendiente = null; f && f(r && r.poseLandmarks || null); });
  await pose.initialize();
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  const out = []; let ms = 0;
  for (;;) {
    const r = await fetch('/siguiente?id=' + id);
    if (r.status === 204) break;
    if (!r.ok) throw new Error('fotograma: ' + r.status);
    const t = Number(r.headers.get('x-t'));
    ctx.putImageData(new ImageData(new Uint8ClampedArray(await r.arrayBuffer()), w, h), 0, 0);
    const t0 = performance.now();
    // (el tiempo del vídeo como marca de tiempo: lo que vería la cámara en directo, sin depender de lo que tarde este ordenador)
    const kp = await new Promise((ok, mal) => { pendiente = ok; pose.send({ image: c }, Math.round(t * 1000)).then(() => { if (pendiente === ok) { pendiente = null; ok(null); } }, (e) => { pendiente = null; mal(e); }); });
    ms += performance.now() - t0;
    out.push({ t, kp: kp && kp.length >= 33 ? kp.map((p) => [r5(p.x), r5(p.y), r3(p.visibility == null ? 1 : p.visibility)]) : null });
  }
  try { await pose.close(); } catch (e) {}
  return { fotos: out, msPorFoto: out.length ? ms / out.length : null };
};
</script>`;

// Un navegador y un servidor local (solo 127.0.0.1) para pasarle los fotogramas. extraer() se puede llamar varias veces.
export async function abrirPose() {
  if (!VERSION_POSE) throw new Error('Falta @mediapipe/pose: ejecuta «npm ci» en la raíz del repositorio.');
  const require = createRequire(join(RAIZ, 'package.json'));
  const { chromium } = require('playwright');
  const colas = new Map();
  const servidor = http.createServer(async (req, res) => {
    try {
      const u = new URL(req.url, 'http://x');
      if (u.pathname === '/') { res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); res.end(PAGINA); return; }
      if (u.pathname.startsWith('/pose/')) {
        const f = join(POSE_PAQUETE, u.pathname.slice(6).replace(/[^\w.\-]/g, ''));
        if (!existsSync(f)) { res.writeHead(404); res.end(); return; }
        res.writeHead(200, { 'content-type': TIPOS[extname(f)] || 'application/octet-stream', 'cache-control': 'max-age=3600' }); res.end(readFileSync(f)); return;
      }
      if (u.pathname === '/siguiente') {
        const it = colas.get(u.searchParams.get('id'));
        const x = it ? await it.next() : { done: true };
        if (x.done) { res.writeHead(204); res.end(); return; }
        res.writeHead(200, { 'content-type': 'application/octet-stream', 'x-t': String(x.value.t) }); res.end(x.value.datos); return;
      }
      res.writeHead(404); res.end();
    } catch (e) { res.writeHead(500); res.end(String(e?.message || e)); }
  });
  await new Promise((ok) => servidor.listen(0, '127.0.0.1', ok));
  const puerto = servidor.address().port;
  // (el Chromium que haya: el de Playwright o, si este entorno trae otro ya instalado, ese: FBE_CHROMIUM o /opt/pw-browsers/chromium)
  const args = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl', '--no-proxy-server', '--headless=new', '--no-sandbox'];
  const propio = process.env.FBE_CHROMIUM || (existsSync(chromium.executablePath()) ? null : ['/opt/pw-browsers/chromium'].find((f) => existsSync(f)) || null);
  const navegador = await chromium.launch({ args, ...(propio ? { executablePath: propio } : {}) });
  let n = 0;
  return {
    version: VERSION_POSE,
    // modo «vivo»: como contar-camara.js (lado mayor 256 px, modelo lite); «auto»: como AnalisisAuto (360 px de ancho, modelo full)
    async extraer(ruta, { w, h, fps, complejidad = 0, t0 = 0, t1 = null } = {}) {
      const id = String(++n);
      colas.set(id, fotogramas(ruta, { fps, w, h, t0, t1 }));
      const pagina = await navegador.newPage();
      const errores = [];
      pagina.on('pageerror', (e) => errores.push(String(e?.message || e)));
      try {
        await pagina.goto(`http://127.0.0.1:${puerto}/`);
        const r = await pagina.evaluate((a) => window.correr(a), { id, complejidad, w, h });
        return { ...r, w, h, fps, complejidad, modelo: `@mediapipe/pose ${VERSION_POSE} (${complejidad === 1 ? 'full' : 'lite'})` };
      } catch (e) { throw new Error(`${e?.message || e}${errores.length ? ` · ${errores.join(' · ')}` : ''}`); }
      finally { colas.delete(id); await pagina.close().catch(() => {}); }
    },
    async cerrar() { await navegador.close().catch(() => {}); await new Promise((ok) => servidor.close(ok)); },
  };
}
