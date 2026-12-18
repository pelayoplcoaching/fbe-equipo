// Dos pantallas para la ficha de la 1.0.7 (1206 x 2622, como las capturas): la pantalla bloqueada con la sesion en vivo y
// sus cinco RPE, y la pantalla de inicio con los widgets (Menu de hoy con la foto del plato). Fondo: la imagen de arranque
// de la app; tarjetas: las de las capturas del simulador (rama capturas-widgets, app-ios-rpe-bloqueado).
// uso: FBE_FONDO=<app>/dist/imagenes/compartir/compartir-lobo-luna-1024.<hash>.webp node pantallas-bloqueo-widgets.mjs <app> <tarjetas> <salida>
// <tarjetas>: w-rpe.png, w-menu-med.png, w-menu-peq.png, w-hoy-peq.png y w-hoy-med.png, recortadas de las hojas del simulador
// con recortar-widgets.py. Luego, marcos-iphone.mjs con la lista de frases (las dos salen como 7-bloqueada-rpe y 8-widgets).
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
const [app, dir, out] = process.argv.slice(2);
const { chromium } = createRequire(`${app}/package.json`)('playwright');
const fondo = `file://${process.env.FBE_FONDO}`;
const base = `
*{box-sizing:border-box;margin:0}
html,body{width:402px;height:874px;overflow:hidden}
body{background:var(--suelo,#180649);font-family:'Inter Display','Inter',system-ui,sans-serif;color:#fff;position:relative}
.fondo{position:absolute;left:var(--izq,-120px);top:var(--baja);height:874px;width:auto;-webkit-mask-image:linear-gradient(180deg,#000 70%,transparent 100%);mask-image:linear-gradient(180deg,#000 70%,transparent 100%)}
.barra{position:absolute;top:17px;left:0;right:0;height:22px;display:flex;align-items:center;justify-content:space-between;padding:0 30px 0 44px;font:600 17px/1 'Inter',system-ui,sans-serif;letter-spacing:-.2px}
.iconos{display:flex;gap:6px;align-items:center}
.isla{position:absolute;top:11px;left:50%;transform:translateX(-50%);width:124px;height:36px;border-radius:20px;background:#000}
.tarjeta{position:absolute;overflow:hidden;box-shadow:0 10px 30px -8px rgba(0,0,0,.55)}
.tarjeta img{position:absolute;left:-1px;top:-1px;width:calc(100% + 2px);height:calc(100% + 2px)}
.raya{position:absolute;bottom:8px;left:50%;transform:translateX(-50%);width:140px;height:5px;border-radius:3px;background:rgba(255,255,255,.85)}
`;
const iconos = `<span class="iconos">
  <svg width="19" height="12" viewBox="0 0 19 12"><rect x="0" y="8" width="3" height="4" rx="1" fill="#fff"/><rect x="5" y="5.5" width="3" height="6.5" rx="1" fill="#fff"/><rect x="10" y="3" width="3" height="9" rx="1" fill="#fff"/><rect x="15" y="0" width="3" height="12" rx="1" fill="#fff"/></svg>
  <svg width="17" height="12" viewBox="0 0 17 12"><path d="M8.5 2.2c2.4 0 4.6.9 6.3 2.5l1.2-1.2C14 1.5 11.4.4 8.5.4S3 1.5 1 3.5l1.2 1.2C3.9 3.1 6.1 2.2 8.5 2.2zm0 3.4c1.5 0 2.8.5 3.9 1.5l1.2-1.2C12.2 4.6 10.4 3.8 8.5 3.8S4.8 4.6 3.4 5.9l1.2 1.2c1.1-1 2.4-1.5 3.9-1.5zm0 3.4c.6 0 1.1.2 1.5.6L8.5 11.1 7 9.6c.4-.4.9-.6 1.5-.6z" fill="#fff"/></svg>
  <svg width="27" height="13" viewBox="0 0 27 13"><rect x=".5" y=".5" width="23" height="12" rx="3.8" fill="none" stroke="rgba(255,255,255,.5)"/><rect x="2" y="2" width="17" height="9" rx="2.4" fill="#fff"/><path d="M25 4.5v4c.8-.3 1.3-1.1 1.3-2s-.5-1.7-1.3-2z" fill="rgba(255,255,255,.5)"/></svg>
</span>`;
const card = (img, x, y, w, h, r) => `<div class="tarjeta" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;border-radius:${r}px"><img src="file://${dir}/${img}"></div>`;

// 1 · Pantalla bloqueada: la hora arriba, la luna y el lobo en medio, la sesion en vivo con sus cinco RPE abajo
const wR = 372, hR = Math.round(wR * 371 / 740);
const bloqueada = `<!doctype html><meta charset="utf-8"><style>${base}
.fondo{--baja:-230px;--izq:-150px}
.candado{position:absolute;top:58px;left:50%;transform:translateX(-50%)}
.fecha{position:absolute;top:84px;left:0;right:0;text-align:center;font:600 21px/1 'Inter Display','Inter',sans-serif;color:rgba(255,255,255,.92)}
.hora{position:absolute;top:104px;left:0;right:0;text-align:center;font:700 108px/1 'Inter Display','Inter',sans-serif;letter-spacing:-3px;color:rgba(248,245,255,.96);text-shadow:0 2px 24px rgba(120,90,255,.35)}
.boton{position:absolute;bottom:44px;width:52px;height:52px;border-radius:50%;background:rgba(20,14,48,.45);backdrop-filter:blur(8px);display:grid;place-items:center;box-shadow:inset 0 0 0 .5px rgba(255,255,255,.25)}
</style>
<img class="fondo" src="${fondo}">
<div class="isla"></div>
<div class="barra"><span></span>${iconos}</div>
<svg class="candado" width="14" height="19" viewBox="0 0 14 19"><path d="M3 8V5.5a4 4 0 0 1 8 0V8" fill="none" stroke="#fff" stroke-width="2"/><rect x="0" y="8" width="14" height="11" rx="2.5" fill="#fff"/></svg>
<div class="fecha">jueves, 10 de diciembre</div>
<div class="hora">18:42</div>
${card('w-rpe.png', (402 - wR) / 2, 874 - 128 - hR, wR, hR, 24)}
<div class="boton" style="left:46px"><svg width="16" height="24" viewBox="0 0 16 24"><path d="M2 1h12v5l-3 4v13H5V10L2 6z" fill="none" stroke="#fff" stroke-width="1.8" stroke-linejoin="round"/></svg></div>
<div class="boton" style="right:46px"><svg width="26" height="20" viewBox="0 0 26 20"><path d="M3 5h4l2-3h8l2 3h4v13H3z" fill="none" stroke="#fff" stroke-width="1.8" stroke-linejoin="round"/><circle cx="13" cy="11" r="4" fill="none" stroke="#fff" stroke-width="1.8"/></svg></div>
<div class="raya"></div>`;

// 2 · Pantalla de inicio con los widgets: Menu de hoy (con la foto) arriba, Hoy y Menu pequenos, Hoy mediano
const M = 19, G = 24, S = 170, Wm = 402 - 2 * M;
const y1 = 68, y2 = y1 + S + G + 12, y3 = y2 + S + G + 12;
const inicio = `<!doctype html><meta charset="utf-8"><style>${base}
.fondo{--baja:40px;--izq:-150px}
.velo{position:absolute;inset:0;background:linear-gradient(180deg,rgba(14,6,44,.35),rgba(14,6,44,.62))}
.nombre{position:absolute;font:500 12px/1 'Inter',sans-serif;color:rgba(255,255,255,.88);text-align:center;text-shadow:0 1px 4px rgba(0,0,0,.75)}
.puntos{position:absolute;bottom:118px;left:50%;transform:translateX(-50%);display:flex;gap:8px}
.puntos i{width:7px;height:7px;border-radius:50%;background:rgba(255,255,255,.4)}
.puntos i:first-child{background:#fff}
.buscar{position:absolute;bottom:62px;left:50%;transform:translateX(-50%);height:34px;padding:0 16px;border-radius:17px;background:rgba(30,22,70,.45);backdrop-filter:blur(10px);display:flex;align-items:center;gap:6px;font:500 15px/1 'Inter',sans-serif;color:rgba(255,255,255,.9);box-shadow:inset 0 0 0 .5px rgba(255,255,255,.25)}
</style>
<img class="fondo" src="${fondo}"><div class="velo"></div>
<div class="isla"></div>
<div class="barra"><span>18:42</span>${iconos}</div>
${card('w-menu-med.png', M, y1, Wm, S, 23)}
<div class="nombre" style="left:${M}px;width:${Wm}px;top:${y1 + S + 6}px">FBE Equipo</div>
${card('w-hoy-peq.png', M, y2, S, S, 23)}
<div class="nombre" style="left:${M}px;width:${S}px;top:${y2 + S + 6}px">FBE Equipo</div>
${card('w-menu-peq.png', 402 - M - S, y2, S, S, 23)}
<div class="nombre" style="left:${402 - M - S}px;width:${S}px;top:${y2 + S + 6}px">FBE Equipo</div>
${card('w-hoy-med.png', M, y3, Wm, S, 23)}
<div class="nombre" style="left:${M}px;width:${Wm}px;top:${y3 + S + 6}px">FBE Equipo</div>
<div class="puntos"><i></i><i></i><i></i></div>
<div class="buscar"><svg width="14" height="14" viewBox="0 0 14 14"><circle cx="6" cy="6" r="4.6" fill="none" stroke="#fff" stroke-width="1.6"/><path d="M9.5 9.5L13 13" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/></svg>Buscar</div>
<div class="raya"></div>`;

const nav = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/opt/google/chrome/chrome' });
const ctx = await nav.newContext({ viewport: { width: 402, height: 874 }, deviceScaleFactor: 3 });
const p = await ctx.newPage();
for (const [n, h] of [['7-bloqueada-rpe', bloqueada], ['8-widgets', inicio]]) {
  writeFileSync(`${out}/${n}.html`, h);
  await p.goto(`file://${out}/${n}.html`);
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(500);
  await p.screenshot({ path: `${out}/${n}.png` });
  console.log('  ·', n);
}
await nav.close();
