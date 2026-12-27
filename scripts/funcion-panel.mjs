// Genera las funciones de Supabase en UN solo archivo cada una, para desplegarlas desde el panel de Supabase (Edge
// Functions → Deploy a new function → Via Editor) sin instalar nada en el ordenador:
//   supabase/enviar-notificaciones-panel.ts  (supabase/functions/enviar-notificaciones: index.ts, envio.js y webpush.js)
//   supabase/integraciones-panel.ts          (v0.105, supabase/functions/integraciones: el calendario y Salud del iPhone)
//   supabase/reloj-panel.ts                  (migración 058, supabase/functions/reloj: el modo reloj del Apple Watch)
//   supabase/youtube-canal-panel.ts          (059, supabase/functions/youtube-canal: los últimos vídeos del canal del coach)
//   supabase/apple-compras-panel.ts          (133, supabase/functions/apple-compras: FBE Esencial comprado con Apple)
//   supabase/stripe-esencial-panel.ts        (137, supabase/functions/stripe-esencial: FBE Esencial pagado en la web con Stripe)
//   supabase/animar-aviso-panel.ts           (144, supabase/functions/animar-aviso: el «💪» de los avisos del iPhone)
// Es exactamente el mismo código empaquetado; las pruebas comprueban que están al día: npm run funcion-panel
import { build } from 'esbuild';
import { writeFileSync, readFileSync } from 'node:fs';

const CABECERAS = {
  'enviar-notificaciones': [
    '// FBE Equipo · función «enviar-notificaciones» en un solo archivo (generado; no lo edites a mano).',
    '// Supabase → Edge Functions → Deploy a new function → Via Editor → nombre: enviar-notificaciones →',
    '// pega TODO este archivo → Deploy. Después, en sus ajustes, desactiva «Verify JWT» (la función comprueba',
    '// ella misma quién la llama). El código fuente está en supabase/functions/enviar-notificaciones.',
  ],
  integraciones: [
    '// FBE Equipo · función «integraciones» en un solo archivo (generado; no lo edites a mano).',
    '// Supabase → Edge Functions → Deploy a new function → Via Editor → nombre: integraciones → pega TODO este',
    '// archivo → Deploy. Después, en sus ajustes, desactiva «Verify JWT» (la llaman un calendario o un atajo, con el',
    '// enlace personal de cada atleta). No necesita secretos. El código fuente está en supabase/functions/integraciones.',
  ],
  reloj: [
    '// FBE Equipo · función «reloj» en un solo archivo (generado; no lo edites a mano).',
    '// Supabase → Edge Functions → Deploy a new function → Via Editor → nombre: reloj → pega TODO este archivo →',
    '// Deploy. Después, en sus ajustes, desactiva «Verify JWT» (la llama el atajo «FBE Reloj» del Apple Watch, con la',
    '// clave de cada atleta). No necesita secretos. El código fuente está en supabase/functions/reloj.',
  ],
  'youtube-canal': [
    '// FBE Equipo · función «youtube-canal» en un solo archivo (generado; no lo edites a mano).',
    '// Supabase → Edge Functions → Deploy a new function → Via Editor → nombre: youtube-canal → pega TODO este',
    '// archivo → Deploy. Deja «Verify JWT» PUESTO (la llaman la app del coach y la de sus atletas, con su sesión).',
    '// No necesita secretos. El código fuente está en supabase/functions/youtube-canal.',
  ],
  'apple-compras': [
    '// FBE Equipo · función «apple-compras» en un solo archivo (generado; no lo edites a mano).',
    '// Supabase → Edge Functions → Deploy a new function → Via Editor → nombre: apple-compras → pega TODO este archivo →',
    '// Deploy. Después, en sus ajustes, desactiva «Verify JWT» (la llama Apple, sin sesión; la de la app la comprueba ella).',
    '// Secretos: APPLE_COMPRAS_CLAVE (el .p8), APPLE_COMPRAS_CLAVE_ID y APPLE_COMPRAS_EMISOR. Código: supabase/functions/apple-compras.',
  ],
  'stripe-esencial': [
    '// FBE Equipo · función «stripe-esencial» en un solo archivo (generado; no lo edites a mano).',
    '// Supabase → Edge Functions → Deploy a new function → Via Editor → nombre: stripe-esencial → pega TODO este archivo →',
    '// Deploy. Después, en sus ajustes, desactiva «Verify JWT» (la llama Stripe, sin sesión; vale la firma de cada aviso).',
    '// Secreto: STRIPE_WEBHOOK_SECRET (el «Signing secret» del webhook en Stripe, whsec_…). Para el correo usa los de los avisos',
    '// (RESEND_API_KEY, AVISOS_REMITENTE y APP_URL). Necesita la migración 137 (y la 158: el plan para dos y los regalos). Código: supabase/functions/stripe-esencial.',
  ],
  'animar-aviso': [
    '// FBE Equipo · función «animar-aviso» en un solo archivo (generado; no lo edites a mano).',
    '// Supabase → Edge Functions → Deploy a new function → Via Editor → nombre: animar-aviso → pega TODO este archivo →',
    '// Deploy. Después, en sus ajustes, desactiva «Verify JWT» (la llama el iPhone desde un aviso, sin sesión; vale la firma del vale).',
    '// Secreto: AVISOS_FIRMA, el mismo que usa «enviar-notificaciones» (una frase larga, 16 letras o más). Necesita la migración 144.',
    '// Código: supabase/functions/animar-aviso.',
  ],
};

export async function generarFuncionPanel(nombre = 'enviar-notificaciones') {
  const r = await build({
    entryPoints: [new URL(`../supabase/functions/${nombre}/index.ts`, import.meta.url).pathname],
    bundle: true, format: 'esm', platform: 'neutral', target: 'es2022', write: false, charset: 'utf8',
    legalComments: 'none', logLevel: 'silent',
  });
  return [...CABECERAS[nombre], ''].join('\n') + r.outputFiles[0].text;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  for (const nombre of Object.keys(CABECERAS)) {
    const salida = new URL(`../supabase/${nombre}-panel.ts`, import.meta.url);
    writeFileSync(salida, await generarFuncionPanel(nombre));
    console.log(`supabase/${nombre}-panel.ts  ${Math.round(readFileSync(salida).length / 1024)} KB`);
  }
}
