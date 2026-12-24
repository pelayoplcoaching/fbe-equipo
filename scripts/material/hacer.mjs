// (24/12/2026) scripts/material/material.txt → web/src/datos/material-ejercicios.json: { clave de la ilustración: 'pieza+pieza|pieza; nota' }
import { readFileSync, writeFileSync } from 'node:fs';
import { PIEZAS } from '../../web/src/logica/piezas.js';
const de = new URL('./material.txt', import.meta.url), a = new URL('../../web/src/datos/material-ejercicios.json', import.meta.url), x = {};
for (const l of readFileSync(de, 'utf8').split('\n')) {
  if (!l.trim() || l.startsWith('#')) continue;
  const m = /^([a-z0-9-]+): ([^;]+?)(?:; (.+))?$/.exec(l.trim()); if (!m) throw new Error(`no se entiende: ${l}`);
  const [, k, que, nota] = m; if (x[k]) throw new Error(`repetido: ${k}`);
  for (const p of que.split(/[|+]/).map((y) => y.trim())) if (p !== 'M' && p !== '-' && !PIEZAS[p]) throw new Error(`${k}: no hay ninguna pieza «${p}»`);
  x[k] = que.replace(/\s/g, '') + (nota ? `;${nota}` : '');
}
writeFileSync(a, `${JSON.stringify(x, null, 1)}\n`); console.log(`${Object.keys(x).length} ejercicios`);
