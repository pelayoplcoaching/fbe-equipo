// La web de cada gimnasio que no es de una de las cadenas grandes: portada y hasta cuatro páginas suyas que hablen de la sala o del
// material. Respeta robots.txt, una petición por segundo a cada sitio, 40 sitios a la vez. Se guarda solo lo que dice del material,
// las líneas de dirección y horario y los datos estructurados. node scripts/gimnasios/recoger-webs.mjs <carpeta>
import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { pedir, permitido } from './red.mjs';
import { lineas, material, pistas, fichaLd, titulo, deQueVa } from './leer.mjs';
const fuera = process.argv[2] || 'gimnasios-datos'; mkdirSync(`${fuera}/webs`, { recursive: true });
const TOPE = Date.now() + 4.5 * 3600e3;
// La lista la prepara scripts/gimnasios/unir.mjs --webs (<carpeta>/webs-pendientes.json): [[id, url]]
const lista = JSON.parse(readFileSync(`${fuera}/webs-pendientes.json`, 'utf8'));
const sal = `${fuera}/webs/webs.json`, ya = existsSync(sal) ? JSON.parse(readFileSync(sal, 'utf8')) : {};
const NO = /facebook|instagram|twitter|x\.com|tiktok|youtube|wa\.me|whatsapp|linktr\.ee|google\.|goo\.gl|bit\.ly|paginasamarillas|tripadvisor|wikipedia|gympass|wellhub|classpass|groupon|booking\.com|linkedin/i;
const INTERES = /(instalacion|sala|fitness|musculaci|equipami|maquin|gimnasio|servicio|peso-libre|fuerza|quienes|nosotros|centro|club|horario|equipment|gym|installacions|maquinari)/i;
const NOPAG = /(blog|noticia|politica|privacidad|cookie|aviso|legal|tienda|shop|carrito|cart|login|wp-|feed|tag|category|producto|empleo|contacto\/?$|\.(pdf|jpe?g|png|webp|zip|mp4)$)/i;
let hechas = 0, bien = 0;
async function una([id, url]) {
  const r = { u: url };
  try {
    if (!/^https?:/.test(url)) url = `https://${url}`;
    if (NO.test(url)) return;
    if (!(await permitido(url))) { r.no = 'robots'; return r; }
    let p = null; try { p = await pedir(url, { intentos: 1, tope: 20000 }); } catch { p = await pedir(url.replace(/^https:/, 'http:'), { intentos: 1, tope: 20000 }); }
    if (!p?.ok || !/html/i.test(p.headers.get('content-type') || 'html')) { r.no = p?.status || 'sin respuesta'; return r; }
    const h = await p.text(), base = p.url, host = new URL(base).host; r.f = base; r.t = titulo(h);
    if (NO.test(base)) { r.no = 'red'; return r; }
    r.ld = fichaLd(h); let ls = lineas(h).slice(0, 1500); r.p = pistas(ls, 14); r.m = material(ls); r.l = ls.join(' ').length; r.v = deQueVa(ls);
    const enl = new Map();
    for (const m of h.matchAll(/<a\b[^>]*href=["']([^"'#]+)["'][^>]*>([\s\S]*?)<\/a>/gi)) { try { const u = new URL(m[1].replace(/&amp;/g, '&'), base); u.hash = ''; const tx = `${u.pathname} ${m[2].replace(/<[^>]+>/g, ' ')}`.slice(0, 200); if (u.host === host && u.href !== base && !NOPAG.test(u.pathname) && INTERES.test(tx)) enl.set(u.href, (/(instalacion|equipami|maquin|musculaci|peso-libre|installacions)/i.test(tx) ? 3 : /(sala|fitness|fuerza|gimnasio|gym)/i.test(tx) ? 2 : 1)); } catch { /* */ } }
    r.pags = 0;
    for (const [u] of [...enl].sort((a, b) => b[1] - a[1] || a[0].length - b[0].length).slice(0, 4)) {
      if (!(await permitido(u))) continue;
      try { const q = await pedir(u, { intentos: 1, tope: 20000 }); if (!q?.ok) continue; const h2 = await q.text(); ls = lineas(h2).slice(0, 1500); const m2 = material(ls); r.pags += 1;
        for (const [k, v] of Object.entries(m2)) { if (k === 'marcas') r.m.marcas = [...new Set([...(r.m.marcas || []), ...v])]; else if (k === 'm2') r.m.m2 = Math.max(r.m.m2 || 0, v); else if (!r.m[k]) { r.m[k] = v; (r.d ||= {})[k] = u; } }
        if (!r.ld) r.ld = fichaLd(h2); if (r.p.length < 6) r.p.push(...pistas(ls, 8)); } catch { /* esa página, no */ }
    }
    bien += 1;
  } catch (e) { r.no = String(e?.cause?.code || e?.name || e).slice(0, 60); }
  return r;
}
const cola = lista.filter(([id]) => !ya[id]); console.log(lista.length, 'webs;', cola.length, 'por leer');
const guardar = () => writeFileSync(sal, JSON.stringify(ya));
await Promise.all(Array.from({ length: 60 }, async () => {
  while (cola.length && Date.now() < TOPE) { const x = cola.shift(); const r = await una(x); if (r) ya[x[0]] = r; hechas += 1; if (hechas % 250 === 0) { guardar(); console.log(hechas, 'leídas;', bien, 'bien'); } }
}));
guardar(); console.log('fin:', hechas, 'leídas;', bien, 'bien;', cola.length, 'sin leer');
