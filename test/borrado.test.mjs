// (112) «Borrar mi cuenta»: el atleta lo pide, le llega a Pelayo y él lo cierra en unos días (decisión del 29/11/2026).
// La base, en un Postgres local (PGlite): pedirla, anularla, la lista del coach, cerrarla (se borran la ficha y la cuenta
// de acceso) y quién puede qué. Y cómo va enchufado en la app.
// Uso: node test/borrado.test.mjs
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { aplicarEsquema } from './esquema.mjs';

let ok = 0, fallos = 0;
const check = (c, t) => { if (c) { ok++; console.log(`  ✓ ${t}`); } else { fallos++; console.log(`  ✗ ${t}`); } };
const leer = (r) => readFileSync(new URL(`../${r}`, import.meta.url), 'utf8');

const db = new PGlite();
await aplicarEsquema(db);
const claims = (uid) => `select set_config('request.jwt.claim.sub', '${uid}', false); select set_config('request.jwt.claims', '${uid ? JSON.stringify({ sub: uid, aal: 'aal1' }) : ''}', false);`;
const su = async () => db.exec(`reset role; ${claims('')}`);
const como = async (uid) => db.exec(`reset role; ${claims(uid)} set role authenticated;`);
const q = async (sql, params = []) => (await db.query(sql, params)).rows;
const r1 = async (sql, params = []) => (await q(sql, params))[0]?.r;
const falla = async (sql, params = []) => { try { await db.query(sql, params); return false; } catch { return true; } };
const usuario = async (email) => { await su(); return (await q('insert into auth.users (email) values ($1) returning id', [email]))[0].id; };

const coach = await usuario('coach@x.test');
await q(`update public.perfiles set rol = 'coach', nombre = 'Pelayo' where id = $1`, [coach]);
// (el coach tiene los avisos activados: un iPhone con la app)
await como(coach);
await q('select public.registrar_iphone_push($1)', ['ab'.repeat(32)]);
const ua = await usuario('ana@x.test'), ub = await usuario('bea@x.test');
const aa = (await q(`insert into public.atletas (nombre, perfil_id, estado) values ('Ana López', $1, 'activo') returning id`, [ua]))[0].id;
const ab = (await q(`insert into public.atletas (nombre, perfil_id, estado) values ('Bea', $1, 'activo') returning id`, [ub]))[0].id;
await q(`insert into public.habitos (atleta_id, nombre, tipo, objetivo, unidad, icono) values ($1, 'Pasos', 'numero', 8000, 'pasos', 'pasos')`, [aa]);

console.log('El atleta lo pide');
await como(ua);
const id = await r1('select public.solicitar_borrado_cuenta($1) as r', ['Ya no entreno']);
check(!!id && await r1('select public.solicitar_borrado_cuenta() as r') === id, 'se apunta la solicitud (y pedirla otra vez no crea otra)');
const mia = await r1('select public.mi_solicitud_borrado() as r');
check(mia?.id === id && !!mia.creada_en, 'la app sabe que la tiene pendiente, y desde cuándo');
check(await falla('select * from public.solicitudes_borrado'), 'pero no puede leer la tabla directamente (solo por las funciones)');
await su();
const aviso = (await q(`select tipo, titulo, cuerpo, url from public.notificaciones where usuario_id = $1 and clave = $2`, [coach, `borrar:${id}`]))[0];
check(aviso?.tipo === 'borrar_cuenta' && aviso.url === '#cuenta' && aviso.cuerpo.startsWith('Ana López ha pedido borrar su cuenta'), 'a Pelayo le llega un aviso, que lleva a su Cuenta');

console.log('Puede anularla mientras esté pendiente');
await como(ub);
const idB = await r1('select public.solicitar_borrado_cuenta() as r');
check(await r1('select public.anular_borrado_cuenta() as r') === true && await r1('select public.mi_solicitud_borrado() as r') === null, 'Bea la pide y la anula: ya no tiene ninguna');
check(await r1('select public.anular_borrado_cuenta() as r') === false, 'anular sin tener una no hace nada');
await su();
const anulada = (await q('select estado, nombre, motivo, cerrada_en from public.solicitudes_borrado where id = $1', [idB]))[0];
check(anulada.estado === 'anulada' && anulada.nombre === null && !!anulada.cerrada_en && (await q(`select count(*)::int as n from public.notificaciones where clave = $1 and estado = 'pendiente'`, [`borrar:${idB}`]))[0].n === 0,
  'queda como anulada, sin su nombre, y el aviso a Pelayo, si no había salido, se quita');

console.log('Solo el coach la ve y la cierra');
await como(ua);
check(await falla('select public.solicitudes_borrado_pendientes()') && await falla('select public.cerrar_solicitud_borrado($1)', [id]), 'un atleta no ve la lista ni puede cerrarla');
await como(coach);
check(await falla('select public.solicitar_borrado_cuenta()'), 'el coach no puede pedir que borren la suya desde aquí');
const lista = await r1('select public.solicitudes_borrado_pendientes() as r');
check(Array.isArray(lista) && lista.length === 1 && lista[0].id === id && lista[0].nombre === 'Ana López' && lista[0].atleta_id === aa && lista[0].motivo === 'Ya no entreno', 'Pelayo ve la de Ana: su nombre, su ficha y por qué');
check(await r1('select public.cerrar_solicitud_borrado($1) as r', [id]) === 'ok', 'y la cierra');
await su();
check((await q('select count(*)::int as n from auth.users where id = $1', [ua]))[0].n === 0 && (await q('select count(*)::int as n from public.perfiles where id = $1', [ua]))[0].n === 0, 'se borra la cuenta de acceso (y con ella su perfil)');
check((await q('select count(*)::int as n from public.atletas where id = $1', [aa]))[0].n === 0 && (await q('select count(*)::int as n from public.habitos where atleta_id = $1', [aa]))[0].n === 0, 'y su ficha con lo suyo (sus hábitos, por ejemplo)');
const hecha = (await q('select estado, nombre, motivo, usuario_id, atleta_id, cerrada_en from public.solicitudes_borrado where id = $1', [id]))[0];
check(hecha.estado === 'hecha' && hecha.nombre === null && hecha.motivo === null && hecha.usuario_id === null && hecha.atleta_id === null && !!hecha.cerrada_en, 'la solicitud queda como hecha, sin nada de ella (solo las fechas)');
check((await q('select count(*)::int as n from public.atletas where id = $1', [ab]))[0].n === 1, 'a los demás no les pasa nada');
await como(coach);
check(await r1('select public.cerrar_solicitud_borrado($1) as r', [id]) === 'no' && (await r1('select public.solicitudes_borrado_pendientes() as r')).length === 0, 'cerrarla otra vez no hace nada, y la lista queda vacía');
check(await r1('select public.borrado_112() as r') === true, 'la app sabe que la base ya tiene la 112');

console.log('Cómo va enchufado en la app');
{
  const api = leer('web/src/datos/api-borrado.js'), perfil = leer('web/src/ui/atleta/Perfil.jsx'), hoja = leer('web/src/ui/atleta/BorrarCuenta.jsx'), cuenta = leer('web/src/ui/coach/Cuenta.jsx');
  check(['solicitar_borrado_cuenta', 'anular_borrado_cuenta', 'mi_solicitud_borrado', 'solicitudes_borrado_pendientes', 'cerrar_solicitud_borrado'].every((f) => api.includes(`'${f}'`)), 'la app llama a las cinco funciones');
  check(perfil.includes('titulo="Borrar mi cuenta"') && perfil.includes("perezoso(() => import('./BorrarCuenta.jsx'), 'HojaBorrarCuenta'"), 'en Perfil → Cuenta, «Borrar mi cuenta» (la hoja va en su trozo)');
  check(hoja.includes('await solicitar(backend, motivo)') && hoja.includes('await anular(backend)') && hoja.includes('CORREO_CONTACTO'), 'la hoja la pide o la anula (y, sin la 112, dice a qué correo escribir)');
  check(cuenta.includes('SolicitudesBorrado') && cuenta.includes('api.borrarAtleta(') && cuenta.includes('cerrarSolicitudBorrado('), 'en la Cuenta del coach: la lista, y borrar la ficha con sus archivos antes de cerrar la solicitud');
}

console.log(`\n${ok} correctas, ${fallos} fallidas`);
process.exit(fallos ? 1 : 0);
