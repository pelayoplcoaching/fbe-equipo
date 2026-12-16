// Las capturas del App Store con su frase encima: 1320 x 2868. node marcos.mjs <carpeta de la app> <carpeta de capturas> [lista.json]
// (16/12/2026) con un tercer argumento, otra lista de [captura, frase] (la de la página de FBE Esencial: frases-esencial.json)
import { createRequire } from 'node:module';
import { writeFileSync, readFileSync, existsSync } from 'node:fs';
const [app, dir, otra] = process.argv.slice(2);
const { chromium } = createRequire(`${app}/package.json`)('playwright');
const LISTA = otra ? JSON.parse(readFileSync(otra, 'utf8')) : [
  ['1-hoy', 'Tu sesión de hoy, lista'],
  ['2-sesion', 'Sabes qué toca y por qué'],
  ['3-menu', 'El menú de la semana, con su lista de la compra'],
  ['4b-receta', 'Más de 500 recetas ajustadas a tu plan'],
  ['5-progreso', 'Tu progreso, sin rellenar nada'],
  ['6c-mensajes-tienda', 'Tu coach, a un mensaje'],
];
const html = (img, frase) => `<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:'Archivo Variable';font-weight:100 900;font-stretch:62% 125%;src:url('file://${app}/dist/fonts/archivo-latin.woff2') format('woff2-variations')}
*{box-sizing:border-box;margin:0}
html,body{width:402px;height:874px;overflow:hidden}
body{background:radial-gradient(120% 70% at 85% 0%, #4a36a8 0%, #2a1b63 45%, #180f3c 100%);font-family:'Archivo Variable',system-ui,sans-serif;color:#fff;position:relative}
h1{position:absolute;left:31.1px;right:31.1px;top:49.3px;height:109.6px;display:flex;align-items:center;font-size:32.0px;line-height:1.08;font-weight:800;font-stretch:118%;letter-spacing:-.01em;text-wrap:balance}
.movil{position:absolute;left:34.7px;right:34.7px;top:179.1px;height:${Math.round((402 - 2 * 34.7) * 2622 / 1206)}px;border-radius:34.7px 34.7px 0 0;overflow:hidden;box-shadow:0 0 0 6.4px rgba(255,255,255,.14),0 27.4px 73.1px -9.1px rgba(0,0,0,.6);background:#f1eff7}
.movil img{display:block;width:100%;height:auto}
</style><h1>${frase}</h1><div class="movil"><img src="file://${dir}/${img}.png"></div>`;
const ruta = process.env.CHROME_PATH || '/opt/google/chrome/chrome';
const nav = await chromium.launch(existsSync(ruta) ? { executablePath: ruta } : {});
const ctx = await nav.newContext({ viewport: { width: 402, height: 874 }, deviceScaleFactor: 3 });
const p = await ctx.newPage();
let k = 0;
for (const [img, frase] of LISTA) {
  k++;
  writeFileSync(`${dir}/marco.html`, html(img, frase));
  await p.goto(`file://${dir}/marco.html`);
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(400);
  await p.screenshot({ path: `${dir}/tienda-${k}.png` });
  console.log('  ·', `tienda-${k}`, frase);
}
await nav.close();
