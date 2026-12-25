// (11/12/2026) El archivo con el que Apple comprueba que la web y la app de iPhone son del mismo dueño
// (.well-known/apple-app-site-association): con él, los enlaces de la web abren la app (enlaces universales) y el Llavero
// ofrece en la app las contraseñas guardadas de la web. Lo escribe la publicación (.github/workflows/publicar.yml) en
// dist, con el Team ID de la cuenta de Apple (secreto APPLE_TEAM_ID); sin él, no escribe nada.
//   APPLE_TEAM_ID=XXXXXXXXXX node scripts/aasa.mjs dist
// Abren la app la página de la app con cualquier pantalla (#hoy, #mensajes/…); NO: los enlaces de entrar o cambiar la
// contraseña (llevan sus claves tras la #, y la web los resuelve), la carpeta de la app de iPhone (/app/), las páginas de
// instalar y de licencias, y los archivos (imágenes, iconos, sonidos, modelos).
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export const BUNDLE = 'com.fuerzabasadaenevidencia.equipo';
export function aasa(equipo) {
  const app = `${equipo}.${BUNDLE}`;
  const no = (x) => ({ ...x, exclude: true });
  return {
    applinks: {
      details: [{
        appIDs: [app],
        components: [
          no({ '#': '*access_token*' }), no({ '#': '*type=recovery*' }), no({ '#': '*error*' }), no({ '?': { code: '*' } }),
          no({ '/': '/app/*' }), no({ '/': '/instalar*' }), no({ '/': '/licencias*' }), no({ '/': '/imagenes/*' }), no({ '/': '/iconos/*' }),
          no({ '/': '/sonidos/*' }), no({ '/': '/modelos/*' }), no({ '/': '/gimnasios/*' }), no({ '/': '/maquinas/*' }), no({ '/': '/super/*' }),
          { '/': '/' }, { '/': '/index.html' },
        ],
      }],
    },
    webcredentials: { apps: [app] },
  };
}

if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) {
  const equipo = String(process.env.APPLE_TEAM_ID || '').trim();
  const dist = process.argv[2] || 'dist';
  if (!/^[A-Z0-9]{10}$/.test(equipo)) { console.log('Sin APPLE_TEAM_ID: no se escribe apple-app-site-association'); process.exit(0); }
  mkdirSync(join(dist, '.well-known'), { recursive: true });
  writeFileSync(join(dist, '.well-known', 'apple-app-site-association'), `${JSON.stringify(aasa(equipo))}\n`);
  console.log('apple-app-site-association escrito');
}
