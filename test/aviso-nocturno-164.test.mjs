// (1/1/2027, migración 164) Sin «¿Apuntas lo que has comido hoy?»: la migración cambia solo ese trozo de la función de los recordatorios,
// también si la base la guardó con los finales de línea de Windows; se puede repetir y, si no reconoce el trozo, se para.
//   node test/aviso-nocturno-164.test.mjs
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { aplicarEsquema } from './esquema.mjs';
import { tiposAtleta } from '../web/src/logica/notificaciones.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
const lee = (n) => readFileSync(new URL(`../supabase/migraciones/${n}`, import.meta.url), 'utf8');
const M164 = lee('164_sin_aviso_nocturno.sql'), M111 = lee('111_constancia.sql');
const db = new PGlite();
await aplicarEsquema(db);
await db.exec('delete from public.fbe_migraciones where numero > 164;');   // (como si acabara en la 164, para poder repetirla)
const fuente = async () => (await db.query("select prosrc from pg_proc where proname = 'crear_recordatorios'")).rows[0].prosrc;
const acl = async () => (await db.query("select proacl::text a, prosecdef d, proconfig::text c from pg_proc where proname = 'crear_recordatorios'")).rows[0];

const nueva = await fuente();
check(!/has comido hoy|nutrición de hoy|registros_nutricion/.test(nueva) && /recordatorio_tarde/.test(nueva) && /hábitos de hoy/.test(nueva), 'el aviso de la tarde solo lleva los hábitos');
check(['recordatorio_sesion', 'recordatorio_checkin', 'esencial_pesarse', 'esencial_lunes'].every((x) => nueva.includes(x) || M111.indexOf(x) < 0), 'los demás avisos siguen en la función');
// La de la 111, tal cual, sin su trozo de la tarde, es igual que la de ahora sin el suyo
const def111 = /create or replace function public\.crear_recordatorios[\s\S]*?as \$\$([\s\S]*?)\$\$;/.exec(M111)[1];
const sinTrozo = (s) => { const t = s.replace(/\r/g, ''), a = t.indexOf('  -- Por la tarde, una sola'), b = t.indexOf('  -- (v0.69, 041)'); return [t.slice(0, a), t.slice(b)].join('|'); };
check(sinTrozo(def111) === sinTrozo(nueva), 'y no cambia nada más, ni una coma');

const permisos = await acl();
await db.exec(M164);
check(await fuente() === nueva, 'repetirla no cambia nada');
const crear = (cuerpo) => db.exec(`create or replace function public.crear_recordatorios(p_ahora timestamptz default now()) returns integer\n${/returns integer\s*\n?([\s\S]*?) as \$\$/.exec(M111.slice(M111.indexOf('function public.crear_recordatorios')))[1]} as $$${cuerpo}$$;`);
await crear(def111.replace(/\n/g, '\r\n'));
check(/has comido hoy/.test(await fuente()) && /\r\n/.test(await fuente()), '(la base de Pelayo: la de la 111, pegada desde Windows)');
await db.exec(M164.replace(/\n/g, '\r\n'));
check(await fuente() === nueva, 'con los finales de línea de Windows, en la base y en lo pegado, queda la misma');
const p2 = await acl();
check(JSON.stringify(p2) === JSON.stringify(permisos), 'con los mismos permisos');
await crear(def111.replace('¿Apuntas lo que has comido hoy?', 'Otra cosa'));
const otra = await fuente();
let error = '';
try { await db.exec(M164); } catch (e) { error = e.message; }
check(/no se ha cambiado nada/.test(error) && await fuente() === otra, 'si el trozo no es el que espera, se para sin tocar nada');
check(tiposAtleta().find(([t]) => t === 'nutricion')[2] === 'Tus comidas, a la hora que elijas', 'en Notificaciones, la nutrición son las comidas que cada uno enciende');

console.log(`\n${ok} comprobaciones correctas, ${fallos} fallos`);
process.exit(fallos ? 1 : 0);
