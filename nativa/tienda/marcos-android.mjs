// La ficha de Google Play (16/12/2026): node marcos-android.mjs <carpeta de la app> <carpeta de capturas>
// · play-1..6.png: las capturas con su frase, 1080 x 1920 (9:16; Google no acepta más del doble de altas que de anchas).
// · funciones.png: el gráfico de funciones, 1024 x 500, sin transparencia.
// · icono-512.png: el icono, 512 x 512 (el de Android sin recortar: Google le pone él las esquinas).
// Frases: las aprobadas por Pelayo para el App Store. Sin precios, direcciones web ni distintivos de tiendas.
import { createRequire } from 'node:module';
import { writeFileSync, existsSync, copyFileSync } from 'node:fs';
const [app, dir] = process.argv.slice(2);
const { chromium } = createRequire(`${app}/package.json`)('playwright');
const LISTA = [
  ['1-hoy', 'Tu sesión de hoy, lista'],
  ['2-sesion', 'Sabes qué toca y por qué'],
  ['3-menu', 'El menú de la semana, con su lista de la compra'],
  ['4b-receta', 'Más de 500 recetas ajustadas a tu plan'],
  ['5-progreso', 'Tu progreso, sin rellenar nada'],
  ['6c-mensajes-tienda', 'Tu coach, a un mensaje'],
];
const letra = `@font-face{font-family:'Archivo Variable';font-weight:100 900;font-stretch:62% 125%;src:url('file://${app}/dist/fonts/archivo-latin.woff2') format('woff2-variations')}`;
const noche = 'radial-gradient(120% 70% at 85% 0%, #4a36a8 0%, #2a1b63 45%, #180f3c 100%)';
// 360 x 640 a 3 = 1080 x 1920. El móvil (412 x 915) a 268 de ancho: se ve su 80 % de arriba
const captura = (img, frase) => `<!doctype html><meta charset="utf-8"><style>${letra}
*{box-sizing:border-box;margin:0}
html,body{width:360px;height:640px;overflow:hidden}
body{background:${noche};font-family:'Archivo Variable',system-ui,sans-serif;color:#fff;position:relative}
h1{position:absolute;left:30px;right:30px;top:34px;height:100px;display:flex;align-items:center;justify-content:center;text-align:center;font-size:28px;line-height:1.08;font-weight:800;font-stretch:118%;letter-spacing:-.01em;text-wrap:balance}
.movil{position:absolute;left:46px;right:46px;top:156px;height:${Math.round(268 * 915 / 412)}px;border-radius:26px 26px 0 0;overflow:hidden;box-shadow:0 0 0 5px rgba(255,255,255,.14),0 22px 60px -8px rgba(0,0,0,.6);background:#f1eff7}
.movil img{display:block;width:100%;height:auto}
</style><h1>${frase}</h1><div class="movil"><img src="file://${dir}/${img}.png"></div>`;
// 1024 x 500, a 1. Google puede tapar las esquinas de abajo con el botón de reproducir si hay vídeo: lo importante, al centro
const funciones = `<!doctype html><meta charset="utf-8"><style>${letra}
*{box-sizing:border-box;margin:0}
html,body{width:1024px;height:500px;overflow:hidden}
body{position:relative;font-family:'Archivo Variable',system-ui,sans-serif;color:#fff;background:radial-gradient(90% 140% at 30% 0%, #4a36a8 0%, #2a1b63 50%, #150d36 100%)}
.aro{position:absolute;border-radius:50%;border:2px solid rgba(255,255,255,.07)}
.marca{position:absolute;left:84px;top:118px;display:flex;align-items:center;gap:18px}
.marca img{width:84px;height:84px;border-radius:20px;box-shadow:0 14px 40px -8px rgba(0,0,0,.55)}
.marca b{font-size:34px;font-weight:800;font-stretch:118%;letter-spacing:-.01em;opacity:.95}
h1{position:absolute;left:84px;top:236px;width:470px;font-size:52px;line-height:1.04;font-weight:800;font-stretch:118%;letter-spacing:-.012em;text-wrap:balance}
.movil{position:absolute;width:210px;border-radius:24px;overflow:hidden;background:#f1eff7;box-shadow:0 0 0 6px rgba(255,255,255,.14),0 30px 80px -10px rgba(0,0,0,.65)}
.movil img{display:block;width:100%;height:auto}
</style>
<div class="aro" style="width:900px;height:900px;left:420px;top:-560px"></div>
<div class="aro" style="width:600px;height:600px;left:570px;top:-380px"></div>
<div class="marca"><img src="file://${app}/web/iconos/icono-maskable-512.png"><b>FBE Equipo</b></div>
<h1>Tu entreno, tu nutrición y tu coach</h1>
<div class="movil" style="left:606px;top:70px;transform:rotate(-6deg)"><img src="file://${dir}/1-hoy.png"></div>
<div class="movil" style="left:792px;top:96px;transform:rotate(6deg)"><img src="file://${dir}/3-menu.png"></div>`;
const ruta = process.env.CHROME_PATH || '/opt/google/chrome/chrome';
const nav = await chromium.launch(existsSync(ruta) ? { executablePath: ruta } : {});
{
  const ctx = await nav.newContext({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 3 });
  const p = await ctx.newPage();
  let k = 0;
  for (const [img, frase] of LISTA) {
    k++;
    writeFileSync(`${dir}/marco.html`, captura(img, frase));
    await p.goto(`file://${dir}/marco.html`);
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(400);
    await p.screenshot({ path: `${dir}/play-${k}.png` });
    console.log('  ·', `play-${k}`, frase);
  }
  await ctx.close();
}
{
  const ctx = await nav.newContext({ viewport: { width: 1024, height: 500 }, deviceScaleFactor: 1 });
  const p = await ctx.newPage();
  writeFileSync(`${dir}/funciones.html`, funciones);
  await p.goto(`file://${dir}/funciones.html`);
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(600);
  await p.screenshot({ path: `${dir}/funciones.png` });
  console.log('  · funciones 1024 x 500');
  await ctx.close();
}
await nav.close();
copyFileSync(`${app}/web/iconos/icono-maskable-512.png`, `${dir}/icono-512.png`);
console.log('  · icono-512');
