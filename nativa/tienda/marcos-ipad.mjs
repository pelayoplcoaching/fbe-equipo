// Las capturas del iPad de 13" con su frase: 2064 x 2752. node marcos.mjs <app> <carpeta>
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
const [app, dir] = process.argv.slice(2);
const { chromium } = createRequire(`${app}/package.json`)('playwright');
const LISTA = [
  ['1-hoy', 'Tu sesión de hoy, lista'],
  ['2-sesion', 'Sabes qué toca y por qué'],
  ['3-menu', 'El menú de la semana, con su lista de la compra'],
  ['4-recetario', 'Más de 500 recetas ajustadas a tu plan'],
  ['5-progreso', 'Tu progreso, sin rellenar nada'],
  ['6-mensajes', 'Tu coach, a un mensaje'],
];
const html = (img, frase) => `<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:'Archivo Variable';font-weight:100 900;font-stretch:62% 125%;src:url('file://${app}/dist/fonts/archivo-latin.woff2') format('woff2-variations')}
*{box-sizing:border-box;margin:0}
html,body{width:1032px;height:1376px;overflow:hidden}
body{background:radial-gradient(120% 70% at 85% 0%, #4a36a8 0%, #2a1b63 45%, #180f3c 100%);font-family:'Archivo Variable',system-ui,sans-serif;color:#fff;position:relative}
h1{position:absolute;left:90px;right:90px;top:70px;height:150px;display:flex;align-items:center;font-size:58px;line-height:1.08;font-weight:800;font-stretch:118%;letter-spacing:-.01em;text-wrap:balance}
.tableta{position:absolute;left:90px;right:90px;top:258px;height:${Math.round(852 * 2752 / 2064)}px;border-radius:38px 38px 0 0;overflow:hidden;box-shadow:0 0 0 10px rgba(255,255,255,.14),0 40px 110px -14px rgba(0,0,0,.6);background:#f1eff7}
.tableta img{display:block;width:100%;height:auto}
</style><h1>${frase}</h1><div class="tableta"><img src="file://${dir}/${img}.png"></div>`;
const nav = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/opt/google/chrome/chrome' });
const ctx = await nav.newContext({ viewport: { width: 1032, height: 1376 }, deviceScaleFactor: 2 });
const p = await ctx.newPage();
let k = 0;
for (const [img, frase] of LISTA) {
  k++;
  writeFileSync(`${dir}/marco.html`, html(img, frase));
  await p.goto(`file://${dir}/marco.html`);
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(500);
  await p.screenshot({ path: `${dir}/ipad-${k}.png` });
  console.log('  ·', `ipad-${k}`);
}
await nav.close();
