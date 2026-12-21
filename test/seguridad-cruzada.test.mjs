// (21/12/2026) Auditoría de seguridad de la base (punto 31 de «claude/propuesta-alto-nivel-fable.md»), para que se quede: con el
// esquema de verdad (PGlite, RLS) y los datos de la demo, un atleta prueba con los identificadores de otra atleta en todas las
// tablas y en todas las funciones que reciben un identificador. No puede leer ni cambiar nada suyo. Y lo que no debe pasar
// nunca: una tabla sin RLS, una función con permisos de dueño sin search_path, o algo abierto a quien no ha entrado.
// Uso: node test/seguridad-cruzada.test.mjs
import { PGlite } from '@electric-sql/pglite';
import { aplicarEsquema } from './esquema.mjs';
import { semillaDemo } from '../web/src/datos/semilla-demo.js';

let ok = 0, fallos = 0;
const check = (c, t) => { if (c) { ok++; console.log(`  ✓ ${t}`); } else { fallos++; console.log(`  ✗ ${t}`); } };
const db = new PGlite();
await aplicarEsquema(db);
const q = async (s, p = []) => (await db.query(s, p)).rows;
const lista = (xs) => (xs.length ? `: ${xs.slice(0, 6).join(', ')}` : '');

console.log('Lo que no debe pasar nunca');
{
  const sinRls = (await q(`select c.relname t from pg_class c join pg_namespace n on n.oid = c.relnamespace where c.relkind in ('r', 'p') and n.nspname in ('public', 'fbe_privado') and not c.relrowsecurity`)).map((x) => x.t);
  check(!sinRls.length, `todas las tablas, con RLS${lista(sinRls)}`);
  const sinRuta = (await q(`select p.proname f from pg_proc p join pg_namespace n on n.oid = p.pronamespace where p.prosecdef and n.nspname in ('public', 'fbe_privado') and coalesce(array_to_string(p.proconfig, ','), '') not like '%search_path%'`)).map((x) => x.f);
  check(!sinRuta.length, `las funciones con permisos de dueño, con search_path fijo${lista(sinRuta)}`);
  const abiertas = (await q(`select p.proname f from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname in ('public', 'fbe_privado') and has_function_privilege('anon', p.oid, 'execute')`)).map((x) => x.f);
  check(abiertas.join() === 'comunidad_invitado_ver', `sin entrar solo se puede ver la semana de invitado (con su enlace)${lista(abiertas)}`);
  const tablasAnon = (await q(`select distinct table_name t from information_schema.role_table_grants where grantee = 'anon' and table_schema in ('public', 'fbe_privado')`)).map((x) => x.t);
  check(!tablasAnon.length, `ninguna tabla abierta a quien no ha entrado${lista(tablasAnon)}`);
  const vistas = (await q(`select c.relname v from pg_class c join pg_namespace n on n.oid = c.relnamespace where c.relkind in ('v', 'm') and n.nspname = 'public' and coalesce(array_to_string(c.reloptions, ','), '') not like '%security_invoker=true%'`)).map((x) => x.v);
  check(!vistas.length, `las vistas, con los permisos de quien pregunta${lista(vistas)}`);
}

// ---------------------------------------------------------------- los datos de la demo, en la base
const S = semillaDemo();
const cols = {};
for (const c of await q(`select table_name t, column_name c, data_type d, udt_name u from information_schema.columns where table_schema = 'public'`)) (cols[c.t] ||= {})[c.c] = c;
await db.exec('set session_replication_role = replica');
for (const u of S.auth_users || []) await q('insert into auth.users (id, email) values ($1, $2) on conflict do nothing', [u.id, u.email]).catch(() => {});
let metidas = 0;
for (const [t, filas] of Object.entries(S)) {
  if (!cols[t] || !Array.isArray(filas)) continue;
  for (const f of filas) {
    const ks = Object.keys(f).filter((k) => cols[t][k] && f[k] !== undefined);
    const vs = ks.map((k) => (f[k] !== null && /json/.test(cols[t][k].d) ? JSON.stringify(f[k]) : f[k]));
    try { await q(`insert into public.${t} (${ks.map((k) => `"${k}"`).join()}) values (${ks.map((_, i) => `$${i + 1}`).join()}) on conflict do nothing`, vs); metidas++; } catch { /* (una columna que la demo no rellena) */ }
  }
}
await db.exec('set session_replication_role = origin');
const ats = await q('select id, nombre, perfil_id from public.atletas');
const yo = ats.find((a) => a.nombre.startsWith('Rubén')), otra = ats.find((a) => a.nombre.startsWith('Ana'));
check(metidas > 1500 && !!yo?.perfil_id && !!otra?.perfil_id, `la demo, en la base de verdad (${metidas} filas)`);
const entrar = (uid) => db.exec(`reset role; select set_config('request.jwt.claim.sub', '${uid}', false); select set_config('request.jwt.claims', '${JSON.stringify({ sub: uid, aal: 'aal1' })}', false); set role authenticated;`);
const DUENO = ['atleta_id', 'perfil_id', 'usuario_id', 'autor_id'];
const deQuien = (t) => { const c = DUENO.find((k) => cols[t]?.[k]); return c ? [c, c === 'atleta_id' ? otra.id : otra.perfil_id] : null; };
const tablas = (await q(`select c.relname t from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relkind = 'r' order by 1`)).map((x) => x.t);
const ids = new Map([['atletas', [otra.id]], ['perfiles', [otra.perfil_id]]]), textos = new Map();
for (const t of tablas) {
  const d = deQuien(t);
  if (!d) continue;
  const filas = await q(`select * from public.${t} where ${d[0]} = $1 limit 400`, [d[1]]);
  if (/^[0-9a-f-]{36}$/.test(String(filas[0]?.id))) ids.set(t, [filas[0].id, filas.at(-1).id]);
  if (!/^comunidad/.test(t)) for (const f of filas) for (const [k, x] of Object.entries(f)) if (cols[t][k].u === 'text' && typeof x === 'string' && x.length >= 12 && /\s/.test(x)) textos.set(x, `${t}.${k}`);
}
for (const [t, sql] of [
  ['semanas', 'select s.id from public.semanas s join public.bloques b on b.id = s.bloque_id where b.atleta_id = $1'],
  ['sesiones', 'select x.id from public.sesiones x join public.semanas s on s.id = x.semana_id join public.bloques b on b.id = s.bloque_id where b.atleta_id = $1'],
  ['sesion_ejercicios', 'select e.id from public.sesion_ejercicios e join public.sesiones x on x.id = e.sesion_id join public.semanas s on s.id = x.semana_id join public.bloques b on b.id = s.bloque_id where b.atleta_id = $1'],
]) { const r = await q(sql, [otra.id]); if (r[0]) ids.set(t, [r[0].id, r.at(-1).id]); }

console.log('\nTabla por tabla');
{
  const lee = [], escribe = [];
  let miradas = 0;
  for (const t of tablas) {
    const d = deQuien(t);
    if (!d) continue;
    miradas++;
    await entrar(yo.perfil_id);
    const n = await q(`select count(*)::int n from public.${t} where ${d[0]} = $1`, [d[1]]).then((r) => r[0].n, () => 0);
    if (n) lee.push(`${t} (${n})`);
    for (const op of [`update public.${t} set ${d[0]} = ${d[0]} where ${d[0]} = '${d[1]}'`, `delete from public.${t} where ${d[0]} = '${d[1]}'`]) {
      await db.exec('begin');
      try { const r = await db.query(op); if (r.affectedRows) escribe.push(`${t} (${op.split(' ')[0]})`); } catch { /* sin permiso */ }
      await db.exec('rollback');
      await entrar(yo.perfil_id);
    }
  }
  await db.exec('reset role');
  check(miradas > 60 && !lee.length, `en ${miradas} tablas con dueño, no lee ninguna fila de la otra${lista(lee)}`);
  check(!escribe.length, `ni las cambia ni las borra${lista(escribe)}`);
  // (control: la dueña sí las ve; si no, la prueba no probaría nada)
  await entrar(otra.perfil_id);
  let ve = 0;
  for (const t of tablas) { const d = deQuien(t); if (d) ve += await q(`select count(*)::int n from public.${t} where ${d[0]} = $1`, [d[1]]).then((r) => (r[0].n ? 1 : 0), () => 0); }
  await db.exec('reset role');
  check(ve >= 15, `(control) la dueña sí ve lo suyo, en ${ve} tablas`);
}

console.log('\nFunción por función');
{
  const fs = await q(`select p.oid::regprocedure::text firma, p.proname nombre, p.proretset conj, p.proargnames nombres,
      (select array_agg(format_type(t, null) order by o) from unnest(p.proargtypes) with ordinality x(t, o)) args
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and has_function_privilege('authenticated', p.oid, 'execute') and p.prorettype <> 'trigger'::regtype`);
  const conId = fs.filter((f) => (f.args || []).some((a) => /^uuid(\[\])?$/.test(a)));
  const candidatos = [...ids].flatMap(([t, l]) => [...new Set(l)].map((i) => [t, i]));
  const valor = (tipo, id) => (tipo === 'uuid' ? id : tipo === 'uuid[]' ? `{${id}}` : /^(integer|bigint|smallint|numeric|real|double)/.test(tipo) ? '1' : tipo === 'boolean' ? 'true' : tipo === 'date' ? '2026-12-14'
    : /timestamp/.test(tipo) ? '2026-12-14T10:00:00Z' : /jsonb?$/.test(tipo) || /\[\]$/.test(tipo) ? '{}' : /^time/.test(tipo) ? '10:00' : 'prueba');
  // las tablas en las que un atleta escribe lo suyo con un identificador que pone su propia app
  const SUYAS = new Set(['travesia_semanas', 'travesia_envios']);
  const escritas = async () => new Map((await q(`select relname t, n_tup_ins + n_tup_upd + n_tup_del n from pg_stat_xact_user_tables where n_tup_ins + n_tup_upd + n_tup_del > 0`)).map((x) => [x.t, Number(x.n)]));
  const probar = async (uid) => {
    const fugas = [], cambios = []; let mal = false;
    // (lo que ya llevaban contado las pruebas de antes no es de nadie: se parte de ahí. Sin esto, según lo que tardara Postgres en
    // recoger sus cuentas, la primera función cargaba con los cambios de «Tabla por tabla»: falló así una vez, el 21/12/2026)
    let llamadas = 0, antes = await escritas();
    for (const f of conId) for (const [t, id] of candidatos) {
      await db.exec('begin');
      await entrar(uid);
      llamadas++;
      try {
        const res = await db.exec(`select ${f.conj ? 'to_jsonb(z)' : 'z'} as r from public.${f.nombre}(${f.args.map((a) => `'${valor(a, id)}'::${a}`).join()}) z`);
        const s = JSON.stringify(res.at(-1)?.rows || []);
        for (const [x, de] of textos) if (s.includes(JSON.stringify(x).slice(1, -1))) { fugas.push(`${f.nombre} (${de})`); break; }
        await db.exec('reset role');
        // (las cuentas de Postgres suman también lo deshecho: se mira lo que sube)
        const ahora = await escritas();
        for (const [k, n] of ahora) if (n > (antes.get(k) || 0) && !SUYAS.has(k)) cambios.push(`${f.nombre} con un id de ${t} \u2192 ${k}`);
        antes = ahora;
      } catch { mal = true; /* la base dice que no */ }
      await db.exec('rollback');
      await db.exec('reset role');
      if (mal) { antes = await escritas(); mal = false; }   // (y lo que dejó a medias una que falla no es de la siguiente)
    }
    return { llamadas, fugas: [...new Set(fugas)], cambios: [...new Set(cambios)] };
  };
  const r = await probar(yo.perfil_id);
  check(conId.length > 150 && r.llamadas > 5000 && !r.fugas.length, `${conId.length} funciones con los identificadores de la otra (${r.llamadas} llamadas): ninguna enseña sus textos${lista(r.fugas)}`);
  check(!r.cambios.length, `ni cambia nada suyo${lista(r.cambios)}`);
  const c = await probar(otra.perfil_id);
  check(c.cambios.length >= 1, `(control) con su propia cuenta, sí se nota cuando algo cambia${lista(c.cambios)}`);
}
console.log(`\n${ok} correctas, ${fallos} fallidas`);
if (fallos) process.exit(1);
