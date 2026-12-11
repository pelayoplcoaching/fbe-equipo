// (11/12/2026) Los iconos oscuro y tintado de la app de iPhone (iOS 18 y 26), del mismo dibujo que el normal
// (scripts/iconos.mjs): el oscuro, la luna y el lobo sin el fondo morado (el sistema pone el fondo oscuro); el tintado,
// lo mismo en grises (el sistema le da el color que elija cada uno). Escribe los PNG de 1024 en el AppIcon de nativa/ y su
// Contents.json con las tres apariencias.
//   node scripts/iconos-ios.mjs
import { writeFileSync } from 'node:fs';
import { icono } from './iconos.mjs';

const carpeta = new URL('../nativa/ios/App/App/Assets.xcassets/AppIcon.appiconset/', import.meta.url).pathname;
const { chromium } = await import('playwright');
const nav = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const p = await nav.newPage();
async function pintar(svg, gris) {
  return p.evaluate(async ({ svg, gris }) => {
    const img = new Image();
    await new Promise((r) => { img.onload = r; img.onerror = r; img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.replace('<svg ', '<svg width="2048" height="2048" '))}`; });
    let g = document.createElement('canvas'); g.width = 2048; g.height = 2048; g.getContext('2d').drawImage(img, 0, 0, 2048, 2048);
    const c = document.createElement('canvas'); c.width = 1024; c.height = 1024; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(g, 0, 0, 1024, 1024);
    if (gris) {
      const d = x.getImageData(0, 0, 1024, 1024);
      for (let i = 0; i < d.data.length; i += 4) { const v = Math.round(0.2126 * d.data[i] + 0.7152 * d.data[i + 1] + 0.0722 * d.data[i + 2]); d.data[i] = d.data[i + 1] = d.data[i + 2] = v; }
      x.putImageData(d, 0, 0);
    }
    return c.toDataURL('image/png').split(',')[1];
  }, { svg, gris });
}
const emblema = icono({ tema: 'equipo', sinFondo: true });
writeFileSync(`${carpeta}AppIcon-oscuro.png`, Buffer.from(await pintar(emblema, false), 'base64'));
writeFileSync(`${carpeta}AppIcon-tintado.png`, Buffer.from(await pintar(emblema, true), 'base64'));
await nav.close();
const img = (filename, apariencia) => ({ ...(apariencia ? { appearances: [{ appearance: 'luminosity', value: apariencia }] } : {}), filename, idiom: 'universal', platform: 'ios', size: '1024x1024' });
writeFileSync(`${carpeta}Contents.json`, `${JSON.stringify({ images: [img('AppIcon-512@2x.png'), img('AppIcon-oscuro.png', 'dark'), img('AppIcon-tintado.png', 'tinted')], info: { author: 'xcode', version: 1 } }, null, 2)}\n`);
console.log('AppIcon: normal, oscuro y tintado');
