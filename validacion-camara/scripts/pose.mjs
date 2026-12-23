#!/usr/bin/env node
// Saca los puntos del cuerpo de cada vídeo del manifiesto con el modelo que lleva la app en la web (@mediapipe/pose) y los
// guarda en local/cache/pose/<id>.<modo>.json, para que las pruebas no tengan que repetirlo (es lo que más tarda).
//   modo «vivo»: como el contador mientras se graba (contar-camara.js): cada 0,1 s, imagen de 256 px de lado mayor, modelo lite
//   modo «auto»: como el análisis automático del vídeo (procesar.js, detectarPose): cada 2/30 s, 360 px de ancho, modelo full,
//                y solo los primeros 60 s (como la app)
//
//   node validacion-camara/scripts/pose.mjs [--modo=vivo] [--filtro=<regex del id>] [--procesos=3] [--rehacer]
import { existsSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { VIDEOS, CACHE, asegurar, leerManifiesto, argumentos, rutaPose } from './lib/comun.mjs';
import { abrirPose } from './lib/pose-navegador.mjs';
import { tamContador, tamPose } from './lib/video.mjs';

const arg = argumentos();
const modo = arg.modo === 'auto' ? 'auto' : 'vivo';
const procesos = Math.max(1, Number(arg.procesos) || 3);
const dir = asegurar(join(CACHE, 'pose'));

const cola = leerManifiesto({ filtro: arg.filtro }).filter((v) => arg.rehacer || !existsSync(rutaPose(v.id, modo)));
console.log(`${cola.length} vídeos por pasar (modo ${modo}, ${procesos} navegadores) → ${dir}`);
let hechos = 0; const total = cola.length, t0 = Date.now();
async function obrero() {
  const pose = await abrirPose();
  try {
    for (;;) {
      const v = cola.shift(); if (!v) break;
      const ruta = join(VIDEOS, v.archivo);
      const tam = modo === 'auto' ? tamPose(v.w, v.h) : tamContador(v.w, v.h);
      const op = modo === 'auto' ? { fps: 15, complejidad: 1, t1: Math.min(v.dur, 60) } : { fps: 10, complejidad: 0 };
      try {
        const r = await pose.extraer(ruta, { w: tam.w, h: tam.h, ...op });
        const { fotos, ...resto } = r;
        writeFileSync(rutaPose(v.id, modo), JSON.stringify({ id: v.id, modo, ...resto, n: fotos.length, conPersona: fotos.filter((f) => f.kp).length, fotos }));
        hechos++;
        const quedan = ((Date.now() - t0) / hechos) * (total - hechos) / 60000;
        console.log(`[${hechos}/${total}] ${v.id}: ${r.fotos.length} fotogramas, ${r.fotos.filter((f) => f.kp).length} con persona, ${Math.round(r.msPorFoto)} ms/fotograma · quedan ~${Math.round(quedan)} min`);
      } catch (e) { console.log(`[fallo] ${v.id}: ${e.message}`); }
    }
  } finally { await pose.cerrar(); }
}
await Promise.all(Array.from({ length: Math.min(procesos, Math.max(1, cola.length)) }, obrero));
console.log(`Hecho: ${hechos} de ${total} en ${Math.round((Date.now() - t0) / 60000)} min`);
