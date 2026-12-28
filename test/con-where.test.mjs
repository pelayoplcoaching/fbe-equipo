// (28/12/2026) Supabase carga «safeupdate» para todo lo que llega por la app (y por las funciones del servidor, que entran por el mismo
// sitio): un «update» o un «delete» sin «where» da «UPDATE requires a WHERE clause», también dentro de una función. PGlite no lo trae, así
// que las pruebas de cada migración no lo ven: le pasó a garmin_abrir (161) el primer día. Aquí se mira en el texto de todas.
//   node test/con-where.test.mjs
import { readFileSync, readdirSync } from 'node:fs';
let ok = 0, fallos = 0;
const check = (c, t) => { if (c) { ok++; console.log('  ✓', t); } else { fallos++; console.log('  ✗', t); } };
const dir = new URL('../supabase/migraciones/', import.meta.url);

// Las funciones de un archivo: { nombre, cuerpo } (sin comentarios ni textos entre comillas)
export function funciones(sql) {
  const out = [];
  for (const m of sql.matchAll(/create\s+(?:or\s+replace\s+)?function\s+([\w.]+)[\s\S]*?\bas\s+(\$\w*\$)([\s\S]*?)\2/gi)) out.push({ nombre: m[1], cuerpo: m[3].replace(/--[^\n]*/g, '').replace(/'(?:[^']|'')*'/g, "''") });
  return out;
}
// Los «update» y «delete» que no dicen qué filas (el «do update set» de un «insert» no cuenta; «for update», tampoco)
export function sinWhere(cuerpo) {
  const malos = [];
  const re = /(?<!\b(?:do|for|no\s+key)\s)\b(?:update\s+(?:only\s+)?(?!set\b|of\b|skip\b|nowait\b)[a-z_][\w.]*(?:\s+(?:as\s+)?(?!set\b)\w+)?\s+set\b|delete\s+from\s+[\w.]+)/gi;
  for (const m of cuerpo.matchAll(re)) {
    // Hasta donde acaba esa orden: el punto y coma o el paréntesis que la encierra. Lo que va entre paréntesis dentro de ella no cuenta.
    let fuera = '', nivel = 0;
    for (let i = m.index + m[0].length; i < cuerpo.length; i++) {
      const c = cuerpo[i];
      if (c === '(') nivel++;
      else if (c === ')') { if (!nivel) break; nivel--; } else if (c === ';' && !nivel) break;
      else if (!nivel) fuera += c;
    }
    if (!/\bwhere\b/i.test(fuera)) malos.push((m[0] + fuera).replace(/\s+/g, ' ').trim().slice(0, 110));
  }
  return malos;
}

console.log('La comprobación');
check(sinWhere('update public.x set a = 1; ').length === 1 && sinWhere('if p then delete from public.x; end if').length === 1, 'caza los que no dicen qué filas');
check(!sinWhere("update public.x k set a = case when b then 1 else 2 end where k.id = p; delete from public.x using public.y where x.id = y.id; insert into public.x values (1) on conflict (id) do update set a = 1; select 1 from public.x for update").length, 'y deja pasar los demás');

check(sinWhere('with a as (update public.x set b = 1 returning id) select * from a where id = 2').length === 1 && sinWhere('update public.x set a = (select b from public.y where id = 1);').length === 1, 'un «where» de otra parte de la orden no vale');

console.log('Todas las funciones de la base');
// La última versión de cada una (una migración puede rehacer la de otra)
const ultima = new Map();
for (const f of ['../schema.sql', ...readdirSync(dir).filter((x) => /^\d{3}_.*\.sql$/.test(x)).sort()]) for (const x of funciones(readFileSync(new URL(f, dir), 'utf8'))) ultima.set(x.nombre, { ...x, f });
const malas = [...ultima.values()].flatMap((x) => sinWhere(x.cuerpo).map((s) => `${x.f} ${x.nombre}: ${s}`));
check(ultima.size > 500, `leídas ${ultima.size}`);
check(!malas.length, malas.length ? `sin «where»:\n      ${malas.join('\n      ')}` : 'ninguna cambia ni borra una tabla entera');
console.log(`\n${ok} correctas, ${fallos} fallidas`);
process.exit(fallos ? 1 : 0);
