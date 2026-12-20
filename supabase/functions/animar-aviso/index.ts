// Función de Supabase «animar-aviso» (Deno): el botón «💪» de los avisos del iPhone (migración 144). Toda la lógica está en
// animar.js (la comprueba test/animar-aviso.test.mjs). Se despliega sin verificación de JWT (--no-verify-jwt): lo que manda el
// iPhone es un vale firmado por el servidor que envía los avisos, con el secreto AVISOS_FIRMA.
import { atender } from './animar.js';

Deno.serve((req: Request) => atender(req, { env: Deno.env.toObject() }));
