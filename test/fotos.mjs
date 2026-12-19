// Capturas para comparar el antes y el después de un cambio de diseño: solo con FOTOS=<carpeta>. Sin eso, no hace nada.
//   FOTOS=/ruta node test/e2e-comunidad-141.mjs
import { mkdirSync } from 'node:fs';

export async function foto(p, nombre, loc = null) {
  const dir = process.env.FOTOS;
  if (!dir) return;
  try {
    mkdirSync(dir, { recursive: true });
    if (loc) { await loc.first().scrollIntoViewIfNeeded(); await p.waitForTimeout(200); await loc.first().screenshot({ path: `${dir}/${nombre}.png` }); }
    else await p.screenshot({ path: `${dir}/${nombre}.png` });
  } catch { /* una captura que no sale no es un fallo de la prueba */ }
}
