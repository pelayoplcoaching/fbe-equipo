// La marca de dentro de la app (v0.302): el emblema del icono nuevo, en pequeño, para la cabecera y para las notas del
// coach. Sale del mismo dibujo que los iconos (scripts/iconos.mjs, talla «mini»: la cabeza sola, que es lo que se lee a
// 24-44 px), pintado a 352 px y encogido hasta 80 px, en WebP (unos 3 KB cada uno, dentro del código).
//   node scripts/marca-lobo.mjs        vuelve a escribir web/src/ui/marca-lobo.js (necesita el navegador de las pruebas)
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { icono } from './iconos.mjs';

const LADO = 80, CALIDAD = 0.86;

export async function hacerMarca({ chrome = process.env.CHROME_PATH || '/opt/google/chrome/chrome' } = {}) {
  const { chromium } = await import('playwright');
  const nav = await chromium.launch({ executablePath: chrome });
  const p = await nav.newPage();
  const una = (tema) => p.evaluate(async ({ svg, lado, calidad }) => {
    const img = new Image();
    await new Promise((ok, mal) => { img.onload = ok; img.onerror = mal; img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`; });
    let c = Object.assign(document.createElement('canvas'), { width: lado * 4, height: lado * 4 });
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    while (c.width > lado) {
      const d = Object.assign(document.createElement('canvas'), { width: c.width / 2, height: c.height / 2 });
      const x = d.getContext('2d'); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, d.width, d.height);
      c = d;
    }
    return c.toDataURL('image/webp', calidad);
  }, { svg: icono({ tema, talla: 'mini' }), lado: LADO, calidad: CALIDAD });
  const equipo = await una('equipo'), esencial = await una('esencial');
  await nav.close();
  return { equipo, esencial };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { equipo, esencial } = await hacerMarca();
  if (!/^data:image\/webp;base64,/.test(equipo) || !/^data:image\/webp;base64,/.test(esencial)) throw new Error('el navegador no ha sabido hacer el WebP');
  writeFileSync(new URL('../web/src/ui/marca-lobo.js', import.meta.url), `// El lobo de FBE en pequeño (80 px), para la marca de la cabecera y las notas del coach: el emblema del icono nuevo
// (v0.297), la cabeza sola sobre su fondo. Lo escribe scripts/marca-lobo.mjs a partir del dibujo de scripts/iconos.mjs:
// no se edita a mano. LOBO, el de FBE Equipo; LOBO_ESENCIAL, el de FBE Esencial (su noche azul).
export const LOBO = '${equipo}';
export const LOBO_ESENCIAL = '${esencial}';
`);
  console.log(`marca-lobo.js: ${equipo.length} y ${esencial.length} caracteres`);
}
