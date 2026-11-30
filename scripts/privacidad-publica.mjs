// La política de privacidad de la app en una página pública (dist/privacidad.html): Apple pide su dirección para la ficha
// del App Store (https://atletas.fuerzabasadaenevidencia.com/privacidad.html). Es el mismo texto que se acepta dentro de la
// app (web/src/legal.js, que aquí no se toca), con una sola diferencia aprobada por Pelayo el 30/11/2026: el correo de
// contacto es el público (pelayofbe@fuerzabasadaenevidencia.com) y no el personal, que en la web no se publica nunca.
import { PRIVACIDAD, VERSION_LEGAL } from '../web/src/legal.js';

export const CORREO_PUBLICO = 'pelayofbe@fuerzabasadaenevidencia.com';
const CORREO_PERSONAL = /pelayoplcoaching@gmail\.com/gi;
const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const parrafos = (t) => String(t).replace(CORREO_PERSONAL, CORREO_PUBLICO).split(/\n+/).map((p) => p.trim()).filter(Boolean)
  .map((p) => `<p>${esc(p).replace(esc(CORREO_PUBLICO), `<a href="mailto:${CORREO_PUBLICO}">${CORREO_PUBLICO}</a>`)}</p>`).join('\n');

export function paginaPrivacidad() {
  const secciones = PRIVACIDAD.map(([titulo, texto]) => `<h2>${esc(titulo)}</h2>\n${parrafos(texto)}`).join('\n');
  return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Política de privacidad · FBE Equipo</title>
<meta name="description" content="Política de privacidad de FBE Equipo, la app de los atletas de FBE Coaching.">
<link rel="icon" href="icono.svg">
<style>
:root { color-scheme: light dark; --fondo: #f6f5fb; --texto: #1d1b2c; --suave: #5b5872; --marca: #5b3fd9; --linea: #e3e0f0; }
@media (prefers-color-scheme: dark) { :root { --fondo: #121019; --texto: #ecebf5; --suave: #a7a4bd; --marca: #a593ff; --linea: #2a2638; } }
* { box-sizing: border-box; }
body { margin: 0; background: var(--fondo); color: var(--texto); font: 17px/1.6 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
main { max-width: 680px; margin: 0 auto; padding: 32px max(20px, env(safe-area-inset-left)) 64px max(20px, env(safe-area-inset-right)); }
h1 { font-size: 1.7rem; line-height: 1.2; margin: 0 0 6px; text-wrap: balance; }
.v { color: var(--suave); margin: 0 0 28px; font-size: 0.95rem; }
h2 { font-size: 1.1rem; margin: 30px 0 6px; padding-top: 18px; border-top: 1px solid var(--linea); }
p { margin: 0 0 10px; }
a { color: var(--marca); }
</style>
</head>
<body>
<main>
<h1>Política de privacidad de FBE Equipo</h1>
<p class="v">La app de los atletas de FBE Coaching · versión ${esc(VERSION_LEGAL)}</p>
${secciones}
</main>
</body>
</html>
`;
}
