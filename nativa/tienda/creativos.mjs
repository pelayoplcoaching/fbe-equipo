// Los componentes creativos de la ficha (iOS 27): cabecera 3840 x 1646 (area segura 1646 x 661 en x 1097, y 493) y
// resultados de busqueda 3840 x 2560 (area segura 2168 x 1030 en x 836, y 765). node creativos.mjs <app> <capturas> <salida> [guias]
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
const [app, cap, out, guias] = process.argv.slice(2);
const { chromium } = createRequire(`${app}/package.json`)('playwright');
const base = (w, h, cuerpo, css) => `<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:'Archivo Variable';font-weight:100 900;font-stretch:62% 125%;src:url('file://${app}/dist/fonts/archivo-latin.woff2') format('woff2-variations')}
*{box-sizing:border-box;margin:0}
html,body{width:${w}px;height:${h}px;overflow:hidden}
body{position:relative;font-family:'Archivo Variable',system-ui,sans-serif;color:#fff;background:radial-gradient(90% 120% at 50% 0%, #4a36a8 0%, #2a1b63 48%, #150d36 100%)}
.aro{position:absolute;border-radius:50%;border:3px solid rgba(255,255,255,.07)}
h1{position:absolute;margin:0;font-weight:800;font-stretch:118%;letter-spacing:-.012em;line-height:1.04;text-align:center;text-wrap:balance}
.movil{position:absolute;border-radius:9% / 4.2%;overflow:hidden;background:#f1eff7;box-shadow:0 0 0 14px rgba(255,255,255,.14),0 60px 160px -20px rgba(0,0,0,.65)}
.movil img{display:block;width:100%;height:auto}
.segura{position:absolute;outline:6px dashed #ff5;outline-offset:-3px;${guias ? '' : 'display:none;'}}
${css}</style>${cuerpo}`;
const PIEZAS = [
  ['cabecera', 3840, 1646, `
    <div class="aro" style="width:2600px;height:2600px;left:620px;top:-1500px"></div>
    <div class="aro" style="width:1700px;height:1700px;left:1070px;top:-1050px"></div>
    <div class="movil" style="width:740px;left:250px;top:170px;transform:rotate(-7deg)"><img src="file://${cap}/1-hoy.png"></div>
    <div class="movil" style="width:740px;right:250px;top:170px;transform:rotate(7deg)"><img src="file://${cap}/3-menu.png"></div>
    <h1 style="left:1097px;width:1646px;top:493px;height:661px;display:flex;align-items:center;justify-content:center;font-size:168px">Tu entreno,<br>tu nutrición<br>y tu coach</h1>
    <div class="segura" style="left:1097px;top:493px;width:1646px;height:661px"></div>`, ''],
  ['busqueda', 3840, 2560, `
    <div class="aro" style="width:3000px;height:3000px;left:420px;top:-1700px"></div>
    <div class="aro" style="width:2000px;height:2000px;left:920px;top:-1150px"></div>
    <img src="file://${app}/web/iconos/icono.svg" style="position:absolute;left:1770px;top:230px;width:300px;height:300px;border-radius:66px;box-shadow:0 30px 90px -10px rgba(0,0,0,.55)">
    <div style="position:absolute;left:0;right:0;top:570px;text-align:center;font-size:88px;font-weight:800;font-stretch:118%;letter-spacing:-.01em;opacity:.92">FBE Equipo</div>
    <h1 style="left:836px;width:2168px;top:775px;height:330px;display:flex;align-items:center;justify-content:center;font-size:150px">Tu entreno, tu nutrición<br>y tu coach</h1>
    <div class="movil" style="width:640px;left:856px;top:1170px"><img src="file://${cap}/1-hoy.png"></div>
    <div class="movil" style="width:640px;left:1600px;top:1170px"><img src="file://${cap}/3-menu.png"></div>
    <div class="movil" style="width:640px;left:2344px;top:1170px"><img src="file://${cap}/6c-mensajes-tienda.png"></div>
    <div class="segura" style="left:836px;top:765px;width:2168px;height:1030px"></div>`, ''],
];
const nav = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/opt/google/chrome/chrome' });
for (const [nombre, w, h, cuerpo, css] of PIEZAS) {
  const ctx = await nav.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  const p = await ctx.newPage();
  writeFileSync(`${out}/${nombre}.html`, base(w, h, cuerpo, css));
  await p.goto(`file://${out}/${nombre}.html`);
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(600);
  await p.screenshot({ path: `${out}/${nombre}${guias ? '-guias' : ''}.png` });
  console.log('  ·', nombre, w, h);
  await ctx.close();
}
await nav.close();
