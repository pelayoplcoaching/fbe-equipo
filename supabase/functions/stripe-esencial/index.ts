// Función de Supabase «stripe-esencial» (Deno): FBE Esencial pagado en la web con Stripe. Toda la lógica está en
// stripe.js (la comprueban las pruebas: test/stripe-esencial.test.mjs). Se despliega sin verificación de JWT
// (--no-verify-jwt): la llama Stripe, sin sesión; lo que vale es la firma de cada aviso (STRIPE_WEBHOOK_SECRET).
import { atender } from './stripe.js';

Deno.serve((req: Request) => atender(req, { env: Deno.env.toObject() }));
