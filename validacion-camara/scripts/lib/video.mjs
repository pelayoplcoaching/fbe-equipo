// Lectura de vídeos para el banco de pruebas: ffprobe para los datos y ffmpeg para los fotogramas, reducidos igual que
// los reduce la app antes de pasarlos a su lógica (un lienzo más pequeño, interpolación bilineal). ffmpeg respeta la
// rotación del móvil, como el <video> del navegador. No se interpola ni se cambia la velocidad: «fps» solo elige, para
// cada instante pedido, el fotograma real más cercano (lo mismo que hace la app al ir a cada momento con currentTime).
import { spawn, spawnSync } from 'node:child_process';

const num = (x) => { const n = Number(x); return Number.isFinite(n) ? n : null; };
const fraccion = (s) => { if (!s) return null; const [a, b] = String(s).split('/').map(Number); return b ? a / b : num(a); };

// { w, h, fps, dur, fotogramas, codec, rotacion, audio } tal como se ve (con la rotación ya aplicada)
export function sondear(ruta) {
  const r = spawnSync('ffprobe', ['-v', 'error', '-print_format', 'json', '-show_format', '-show_streams', ruta], { encoding: 'utf8', maxBuffer: 1 << 26 });
  if (r.status !== 0) throw new Error(`ffprobe no puede leer ${ruta}: ${r.stderr.trim().split('\n').pop()}`);
  const j = JSON.parse(r.stdout);
  const v = (j.streams || []).find((s) => s.codec_type === 'video');
  if (!v) throw new Error(`${ruta} no tiene imagen`);
  const giro = (v.side_data_list || []).map((s) => num(s.rotation)).find((x) => x != null) ?? num(v.tags?.rotate) ?? 0;
  const tumbado = Math.abs(giro) % 180 === 90;
  const dur = num(v.duration) ?? num(j.format?.duration);
  const fps = fraccion(v.avg_frame_rate) || fraccion(v.r_frame_rate);
  return {
    w: tumbado ? v.height : v.width, h: tumbado ? v.width : v.height, fps: fps ? Math.round(fps * 1000) / 1000 : null,
    dur: dur != null ? Math.round(dur * 1000) / 1000 : null, fotogramas: num(v.nb_frames), codec: v.codec_name, pix: v.pix_fmt, rotacion: giro,
    audio: (j.streams || []).some((s) => s.codec_type === 'audio'), bytes: num(j.format?.size), contenedor: j.format?.format_name || null,
  };
}

// Los fotogramas en los instantes t0, t0 + 1/fps, …: un generador asíncrono de { i, t, datos } (datos: RGBA de w × h)
export async function* fotogramas(ruta, { fps, w, h, t0 = 0, t1 = null, pix = 'rgba' } = {}) {
  const porPixel = pix === 'gray' ? 1 : 4, tam = w * h * porPixel;
  const args = ['-v', 'error', '-nostdin'];
  if (t0 > 0) args.push('-ss', String(t0));
  args.push('-i', ruta);
  if (t1 != null) args.push('-t', String(Math.max(0, t1 - t0)));
  args.push('-an', '-vf', `fps=${fps}:round=near,scale=${w}:${h}:flags=bilinear`, '-f', 'rawvideo', '-pix_fmt', pix, '-');
  const p = spawn('ffmpeg', args, { stdio: ['ignore', 'pipe', 'pipe'] });
  let err = ''; p.stderr.on('data', (d) => { err += d; });
  let resto = Buffer.alloc(0), i = 0;
  for await (const trozo of p.stdout) {
    resto = resto.length ? Buffer.concat([resto, trozo]) : trozo;
    while (resto.length >= tam) {
      const datos = resto.subarray(0, tam); resto = resto.subarray(tam);
      yield { i, t: Math.round((t0 + i / fps) * 1000) / 1000, datos: Buffer.from(datos) };
      i++;
    }
  }
  const codigo = await new Promise((ok) => (p.exitCode != null ? ok(p.exitCode) : p.on('close', ok)));
  if (codigo !== 0 && i === 0) throw new Error(`ffmpeg no ha podido leer ${ruta}: ${err.trim().split('\n').pop()}`);
}

// Un solo fotograma (el más cercano a t), en RGBA de w × h
export async function fotogramaEn(ruta, t, { w, h, fps = 30 } = {}) {
  for await (const f of fotogramas(ruta, { fps, w, h, t0: Math.max(0, t), t1: Math.max(0, t) + 2 / fps })) return f.datos;
  return null;
}

// Guardar un fotograma (o un recorte) como JPEG, para mirarlo: RGBA → archivo
export function guardarJpeg(rgba, w, h, destino, { calidad = 4 } = {}) {
  const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${w}x${h}`, '-i', '-', '-frames:v', '1', '-q:v', String(calidad), destino], { input: rgba });
  if (r.status !== 0) throw new Error(`No se ha podido guardar ${destino}: ${String(r.stderr).trim()}`);
}

// Los tamaños a los que la app reduce cada cosa (los mismos números que en su código)
export const tamContador = (vw, vh) => { const k = Math.min(1, 256 / Math.max(vw, vh)); return { w: Math.round(vw * k), h: Math.round(vh * k), k }; };      // contar-camara.js
export const tamPose = (vw, vh) => { const k = Math.min(1, 360 / vw); return { w: Math.round(vw * k), h: Math.round(vh * k), k }; };                       // procesar.js, detectarPose
export const tamDisco = (vw, vh) => { const k = Math.min(1, 320 / Math.max(vw, vh)); return { w: Math.round(vw * k), h: Math.round(vh * k), k }; };        // buscar-disco.js
