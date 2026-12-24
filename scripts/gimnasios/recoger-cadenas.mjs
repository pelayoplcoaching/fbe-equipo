// Las cadenas, desde su propia web: la lista de clubes (sitemap o página de clubes) y la ficha de cada uno.
// node scripts/gimnasios/recoger-cadenas.mjs <carpeta> [cadena…]
import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { pedir, permitido, delSitemap } from './red.mjs';
import { lineas, material, pistas, fichaLd, titulo, titulares, frases, avisos } from './leer.mjs';
const fuera = process.argv[2] || 'gimnasios-datos'; mkdirSync(`${fuera}/cadenas`, { recursive: true });
// (cadenas-solo.txt: para repetir solo algunas)
const conSolo = new URL('./cadenas-solo.txt', import.meta.url);
const solo = process.argv.length > 3 ? process.argv.slice(3) : existsSync(conSolo) ? readFileSync(conSolo, 'utf8').split(/\s+/).filter(Boolean) : [];
const enlaces = (h, u) => [...new Set([...h.matchAll(/href=["']([^"'#]+)["']/g)].map((m) => { try { return new URL(m[1].replace(/&amp;/g, '&'), u).href; } catch { return ''; } }).filter(Boolean))];
const atp = (n) => { const f = `${fuera}/abiertos/atp-${n}.json`; return existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')).map((x) => x.website).filter(Boolean) : []; };
// { mapa, entrar, club: qué direcciones son clubes } o { lista: páginas con los enlaces, club }; marcadores: la página con el mapa
const CADENAS = {
  basicfit: { lista: Array.from({ length: 23 }, (_, i) => `https://www.basic-fit.com/es-es/gimnasios?s=${i * 12}&sz=12`), club: /\/es-es\/clubs\/basic-fit-[^/]+\.html$/ },
  vivagym: { mapa: 'https://www.vivagym.com/es-es/sitemap.xml', entrar: /vg_gym/, club: /\/es-es\/gimnasios\/[^/]+\/[^/]+\/[^/]+\/$/ },
  altafit: { mapa: 'https://altafitgymclub.com/sitemaps_paginas_club.xml', mapa2: 'https://altafitgymclub.com/sitemap_index.xml', club: /\/gimnasios\/[^/]+\/$/ },
  synergym: { mapa: 'https://synergym.es/sitemap_index.xml', mapa2: 'https://synergym.es/sitemap.xml', club: /^https:\/\/synergym\.es\/gimnasios\/(?!preapertura)[^/]+\/$/, marcadores: 'https://synergym.es' },
  fitnesspark: { mapa: 'https://www.fitnesspark.es/sitemap.xml', club: /\/club\/[^/]+\/$/ },
  anytime: { mapa: 'https://www.anytimefitness.com/es-es/sitemap_index.xml', club: /\/es-es\/locations\/[^/]+\/?$/, mas: () => atp('anytime_fitness') },
  forus: { lista: ['https://forus.es/centros-deportivos'], club: /^https:\/\/(?!www\.|info\.|forus\.)[a-z0-9]+\.forus\.es\/?(ca|es)?\/?$/ },
  dir: { mapa: 'https://www.dir.cat/sitemap.xml', club: /\/es\/gim[a-z]+-barcelona\/[^/]+$/ },
  metropolitan: { mapa: 'https://clubmetropolitan.com/sitemap_index.xml', club: /^https:\/\/clubmetropolitan\.com\/club\/[^/]+\/[^/]+\/$/ },
  supera: { lista: ['https://www.centrosupera.com/centros/'], club: /^$/, mas: () => atp('supera') },
  gofit: { mapa: 'https://go-fit.es/center-sitemap.xml', club: /\/centros\/[^/]+\/$/, mas: () => atp('go_fit') },
  dreamfit: { lista: ['https://dreamfit.es/centros'], club: /\/centros\/[^/]+$/ },
  planetfitness: { lista: ['https://www.planetfitness.es/gimnasios.html'], club: /\/gimnasios\/[^/]+\.html$/ },
  beone: { lista: ['https://beone.es/centros-deportivos'], club: /\/centros-deportivos\/[^/]+\/[^/]+\/?$/, marcadores: 'https://beone.es/centros-deportivos' },
  areafit: { mapa: 'https://www.areafit.es/sitemap.xml', club: /gimnasio-en|centro-areafit|-gimnasio-/ },
  o2: { lista: ['https://www.o2centrowellness.com/gimnasios/', 'https://www.o2centrowellness.com/gimnasios/madrid/', 'https://www.o2centrowellness.com/gimnasios/girona/'], club: /\/gimnasios\/[^/]+(\/[^/]+)?\/$/ },
};
const informe = {};
async function cadena(n, c) {
  let urls = []; const r = { n: 0, bien: 0, no: 0 };
  try {
    if (c.mapa) urls.push(...await delSitemap(c.mapa, { entrar: c.entrar || /./, max: 40 }));
    if (c.mapa2) urls.push(...await delSitemap(c.mapa2, { entrar: c.entrar || /./, max: 40 }));
    r.enMapa = urls.length;
    for (const l of c.lista || []) { if (!(await permitido(l))) continue; const p = await pedir(l, { tope: 90000 }); if (p?.ok) urls.push(...enlaces(await p.text(), l)); }
    urls = urls.filter((u) => c.club.test(u.split('?')[0])); if (c.mas) urls.push(...c.mas());
    urls = [...new Set(urls)]; r.n = urls.length;
    const out = [];
    if (c.marcadores) {
      const p = await pedir(c.marcadores, { tope: 90000 }); r.marcadores = p?.status; const h = p?.ok ? await p.text() : '';
      writeFileSync(`${fuera}/cadenas/${n}-marcadores.json`, JSON.stringify([...h.matchAll(/\{[^{}]*["']?lat(?:itude)?["']?\s*:[^{}]*\}|\[\s*["']?-?\d{1,2}\.\d{4,}["']?\s*,\s*["']?-?\d{1,3}\.\d{3,}["']?\s*,[^\]]{5,700}\]/g)].map((m) => m[0].slice(0, 900)).slice(0, 500)));
    }
    for (const u of urls) {
      try {
        if (!(await permitido(u))) { r.no += 1; continue; }
        const p = await pedir(u, { pausa: 700 }); if (!p?.ok) { out.push({ u, estado: p?.status }); continue; }
        const h = await p.text(), ls = lineas(h);
        out.push({ u: p.url, titulo: titulo(h), ld: fichaLd(h), pistas: pistas(ls), material: material(ls), titulares: titulares(h), frases: frases(ls), avisos: avisos(ls), servicios: [...new Set(ls.filter((l) => l.length < 32))].slice(0, 160).filter((l) => /zona|sala|peso|pesas|m[aá]quina|box|funcional|fuerza|power|lift|glute|gl[uú]te|sauna|piscina|24|performance|disco|rack|calisten|halter|hyrox/i.test(l)).slice(0, 30), coord: /["']?lat(?:itude)?["']?\s*[:=]\s*["']?(-?\d{1,2}\.\d{3,})["']?[\s\S]{0,60}?["']?(?:lng|lon|long|longitude)["']?\s*[:=]\s*["']?(-?\d{1,3}\.\d{3,})/i.exec(h)?.slice(1, 3) || /[@!](?:3d)?(\d{2}\.\d{4,}),?(?:!4d)?(-?\d{1,2}\.\d{4,})/.exec(h)?.slice(1, 3) || /destination=(\d{2}\.\d{4,})(?:,|%2C)(-?\d{1,2}\.\d{4,})/i.exec(h)?.slice(1, 3) || null });
        r.bien += 1;
      } catch (e) { out.push({ u, error: String(e).slice(0, 120) }); }
    }
    writeFileSync(`${fuera}/cadenas/${n}.json`, JSON.stringify(out));
  } catch (e) { r.error = String(e).slice(0, 200); }
  informe[n] = r; console.log(n, JSON.stringify(r));
}
await Promise.all(Object.entries(CADENAS).filter(([n]) => !solo.length || solo.includes(n)).map(([n, c]) => cadena(n, c)));
const inf = `${fuera}/cadenas/informe.json`, antes = existsSync(inf) ? JSON.parse(readFileSync(inf, 'utf8')).informe : {};
writeFileSync(inf, JSON.stringify({ cuando: new Date().toISOString(), informe: { ...antes, ...informe } }, null, 1));
