// Función de Supabase «apple-compras» (Deno): FBE Esencial comprado con Apple. Toda la lógica está en apple.js y en
// web/src/logica/compras-apple.js (la comprueban las pruebas: test/esencial-apple.test.mjs). Se despliega sin verificación
// de JWT (--no-verify-jwt): la llama Apple, sin sesión; la sesión de la app la comprueba la propia función.
import { atender } from './apple.js';

Deno.serve((req: Request) => atender(req, { env: Deno.env.toObject() }));
