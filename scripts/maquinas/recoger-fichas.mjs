// El nombre de cada máquina, de la página de su fabricante: dirección, título, encabezado y código del producto. Nada más: ni la
// descripción, ni las fotos, ni su dirección (son del fabricante). node scripts/maquinas/recoger-fichas.mjs <carpeta> [marca…]
import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { pedir, permitido, jsonLd } from '../gimnasios/red.mjs';
import { titulo, titulares } from '../gimnasios/leer.mjs';
const fuera = process.argv[2] || 'maquinas-datos'; mkdirSync(`${fuera}/fichas`, { recursive: true });
const solo = process.argv.slice(3), urls = (n) => { const x = JSON.parse(readFileSync(`${fuera}/explorar/${n}.json`, 'utf8')); return x.urls || []; };
const LEER = {
  lifefitness: () => urls('lifefitness').filter((u) => /\/strength-training\/[^/]+\/[^/]+$/.test(u)),
  gym80: () => urls('gym80').filter((u) => /\/en\/product\/[^/]+\/$/.test(u)),
  bodytone: () => urls('bodytone').filter((u) => /^https:\/\/pro\.bodytone\.eu\/products\/[^/]+$/.test(u)),
  nautilus: () => urls('nautilus').filter((u) => /^https:\/\/www\.corehandf\.com\/products\/[^/]+$/.test(u)),
  precor: () => urls('precor').filter((u) => /\/en-US\/strength/.test(u)),
};
const limpio = (s) => String(s || '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&(ndash|#8211);/g, '–').replace(/&reg;|®|™|&trade;/g, '').replace(/\s+/g, ' ').trim();
await Promise.all(Object.entries(LEER).filter(([n]) => !solo.length || solo.includes(n)).map(async ([n, f]) => {
  const out = []; let no = 0;
  for (const u of [...new Set(f())]) {
    try {
      if (!(await permitido(u))) { no += 1; continue; }
      const r = await pedir(u, { pausa: 900 }); if (!r?.ok) { out.push({ u, estado: r?.status }); continue; }
      const h = await r.text(), p = jsonLd(h).find((x) => /Product/.test([].concat(x?.['@type'] || []).join(' ')));
      out.push({ u: r.url, titulo: limpio(titulo(h)).slice(0, 140), h1: limpio(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i.exec(h)?.[1]).slice(0, 120), sku: p?.sku || null, tipo: limpio(p?.category).slice(0, 80) || null,
        migas: jsonLd(h).filter((x) => x?.['@type'] === 'BreadcrumbList').flatMap((x) => (x.itemListElement || []).map((y) => limpio(y.name || y.item?.name))).slice(0, 8), ...(n === 'precor' ? { titulares: titulares(h, 90) } : {}) });
    } catch (e) { out.push({ u, error: String(e).slice(0, 100) }); }
  }
  writeFileSync(`${fuera}/fichas/${n}.json`, JSON.stringify(out, null, 0)); console.log(n, out.length, 'sin permiso', no, 'con nombre', out.filter((x) => x.h1 || x.titulo).length);
}));
