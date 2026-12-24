// Cómo está hecha la web de cada marca de máquinas: qué sitemaps tiene, qué direcciones de productos y qué datos estructurados da cada
// ficha. Solo guarda eso (direcciones, títulos y JSON-LD), nunca la página ni sus fotos. node scripts/maquinas/recoger-explorar.mjs <carpeta>
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { pedir, permitido, jsonLd, delSitemap } from '../gimnasios/red.mjs';
const fuera = process.argv[2] || 'maquinas-datos'; mkdirSync(`${fuera}/explorar`, { recursive: true });
const lista = JSON.parse(readFileSync(new URL('./explorar.json', import.meta.url), 'utf8'));
await Promise.all(Object.entries(lista).map(async ([n, c]) => {
  const x = { sitio: c.sitio };
  try {
    const rb = await pedir(`${c.sitio}/robots.txt`); x.robots = rb?.ok ? (await rb.text()).slice(0, 3000) : `HTTP ${rb?.status}`;
    const mapas = [...new Set([...(c.mapas || []), ...[...String(x.robots).matchAll(/^\s*sitemap:\s*(\S+)/gim)].map((m) => m[1]), `${c.sitio}/sitemap.xml`, `${c.sitio}/sitemap_index.xml`])];
    let urls = []; for (const m of mapas.slice(0, 6)) { try { urls.push(...await delSitemap(m, { max: 30 })); } catch { /* */ } }
    urls = [...new Set(urls)]; x.nurls = urls.length;
    const re = new RegExp(c.club || 'gimnasio|club|centro', 'i'); const clubes = urls.filter((u) => re.test(u)); x.clubes = clubes.length; x.urls = clubes.slice(0, 1500);
    if (!clubes.length) x.otras = urls.slice(0, 150);
    x.paginas = [];
    for (const u of [c.sitio, ...(c.ver || []), ...clubes.slice(0, 2)]) {
      if (!(await permitido(u))) { x.paginas.push({ u, robots: false }); continue; }
      const r = await pedir(u); const h = r?.ok ? await r.text() : '';
      x.paginas.push({ u, estado: r?.status, largo: h.length, titulo: /<title[^>]*>([^<]*)/i.exec(h)?.[1]?.trim(), ld: jsonLd(h).slice(0, 8),
        enlaces: [...new Set([...h.matchAll(/href=["']([^"'#]+)["']/g)].map((m) => { try { return new URL(m[1], u).href; } catch { return ''; } }).filter((y) => y.startsWith(new URL(c.sitio).origin) && re.test(y)))].slice(0, 300),
        coords: [...h.matchAll(/(-?\d{1,2}\.\d{4,})["',\s:a-z]+(-?\d{1,2}\.\d{4,})/gi)].slice(0, 6).map((m) => m[0].slice(0, 80)),
        datos: [...h.matchAll(/<script[^>]*(?:id=["'](__NEXT_DATA__|__NUXT__|[\w-]*js-extra)["'])[^>]*>/gi)].map((m) => m[1]) });
    }
  } catch (e) { x.error = String(e); }
  writeFileSync(`${fuera}/explorar/${n}.json`, JSON.stringify(x, null, 1)); console.log(n, x.nurls, x.clubes, x.error || '');
}));
