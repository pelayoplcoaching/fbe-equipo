// Lo común de los recolectores del directorio de gimnasios: pedir con calma, reintentar y respetar robots.txt.
export const QUIEN = 'FBE-Directorio/1.0 (+https://fuerzabasadaenevidencia.com)';
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
const ultima = new Map();   // host → cuándo se le pidió por última vez

// Una petición cada `pausa` ms por sitio, con dos reintentos si el sitio falla o pide calma
export async function pedir(url, { pausa = 1000, intentos = 3, tope = 45000, ...op } = {}) {
  const host = new URL(url).host;
  for (let i = 0; i < intentos; i++) {
    const espera = (ultima.get(host) || 0) + pausa - Date.now();
    ultima.set(host, Date.now() + Math.max(0, espera));
    if (espera > 0) await dormir(espera);
    try {
      const r = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(tope), ...op, headers: { 'user-agent': QUIEN, 'accept-language': 'es-ES,es;q=0.9', ...(op.headers || {}) } });
      if (r.ok || (r.status < 500 && r.status !== 429)) return r;
      if (i === intentos - 1) return r;
    } catch (e) { if (i === intentos - 1) throw e; }
    await dormir(4000 * (i + 1));
  }
  return null;
}

// robots.txt: lo que vale para todos («*») o para nosotros. Sin robots o sin poder leerlo, se puede.
const robots = new Map();
export async function permitido(url) {
  const u = new URL(url);
  if (!robots.has(u.origin)) {
    let reglas = [];
    try {
      const r = await pedir(`${u.origin}/robots.txt`, { intentos: 2, tope: 15000 });
      if (r?.ok) reglas = leerRobots(await r.text());
    } catch { /* sin robots */ }
    robots.set(u.origin, reglas);
  }
  return puedePedir(robots.get(u.origin), u.pathname + u.search);
}
export function leerRobots(txt) {
  const grupos = []; let g = null, enAgentes = false;
  for (const l of String(txt).split(/\r?\n/)) {
    const m = /^\s*(user-agent|allow|disallow)\s*:\s*([^#]*)/i.exec(l); if (!m) continue;
    const k = m[1].toLowerCase(), v = m[2].trim();
    if (k === 'user-agent') { if (!enAgentes) { g = { agentes: [], reglas: [] }; grupos.push(g); } g.agentes.push(v.toLowerCase()); enAgentes = true; }
    else { enAgentes = false; if (g && v) g.reglas.push([k === 'allow', v]); }
  }
  const mio = grupos.filter((x) => x.agentes.some((a) => a !== '*' && 'fbe-directorio'.startsWith(a)));
  return (mio.length ? mio : grupos.filter((x) => x.agentes.includes('*'))).flatMap((x) => x.reglas);
}
export function puedePedir(reglas = [], ruta = '/') {
  let mejor = [true, -1];
  for (const [si, patron] of reglas) {
    const re = new RegExp(`^${patron.replace(/[.+?^{}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\\?\$$/, '$')}`);
    if (re.test(ruta) && (patron.length > mejor[1] || (patron.length === mejor[1] && si))) mejor = [si, patron.length];
  }
  return mejor[0];
}

// Los bloques JSON-LD de una página, en una lista llana
export function jsonLd(html) {
  const out = [];
  for (const m of String(html).matchAll(/<script[^>]*type=["']?application\/ld\+json["']?[^>]*>([\s\S]*?)<\/script>/gi)) {
    try { const j = JSON.parse(m[1].trim().replace(/[\u0000-\u001f]+/g, ' ')); for (const x of Array.isArray(j) ? j : j['@graph'] || [j]) out.push(x); } catch { /* mal hecho */ }
  }
  return out;
}
// Todas las direcciones de un sitemap (entra en los índices que casen)
export async function delSitemap(url, { entrar = /./, max = 60 } = {}) {
  const vistas = new Set(), out = [], cola = [url];
  while (cola.length && vistas.size < max) {
    const u = cola.shift(); if (vistas.has(u)) continue; vistas.add(u);
    let t = ''; try { const r = await pedir(u); if (!r?.ok) continue; t = await r.text(); } catch { continue; }
    const locs = [...t.matchAll(/<loc>\s*(?:<!\[CDATA\[)?\s*([^<\]]+?)\s*(?:\]\]>)?\s*<\/loc>/g)].map((m) => m[1].replace(/&amp;/g, '&'));
    if (/<sitemapindex/i.test(t)) cola.push(...locs.filter((x) => entrar.test(x))); else out.push(...locs);
  }
  return [...new Set(out)];
}
