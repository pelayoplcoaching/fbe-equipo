// (Mejoras nativas, 11/12/2026) Los valores de la tabla nutricional de un envase, del texto que lee el iPhone de la foto
// (nativa/ios/App/App/Comida.swift, Vision). Lo que se busca es la columna «por 100 g» (o 100 ml), que es la primera en
// las etiquetas de la UE: energía en kcal, grasas, hidratos de carbono, fibra y proteínas. Devuelve un producto como los de
// Open Food Facts (logica/alimentos.js: { nombre, por100, unidad }) para que la hoja de siempre pida los gramos y sume;
// o null si no encuentra al menos la energía y las proteínas. Si las cuentas no cuadran (4 kcal por gramo de proteína y
// de hidratos, 9 por gramo de grasa), lo marca como dudoso para que se revise antes de sumar.

const NUM = String.raw`(\d{1,4}(?:[.,]\d{1,2})?)`;
const num = (t) => Number(String(t).replace(',', '.'));
const sinTildes = (t) => { let o = ''; for (const ch of String(t || '').normalize('NFD')) { const c = ch.codePointAt(0); if (c < 0x300 || c > 0x36f) o += ch; } return o.toLowerCase(); };

// Cada valor: las palabras de su fila (español e inglés) y las que la descartan (las «de las cuales»)
const FILAS = {
  grasa_g: { si: /\b(grasas?|lipidos|fat|matieres grasses)\b/, no: /(saturad|saturat|insatur|mono|poli|trans)/ },
  carbos_g: { si: /\b(hidratos de carbono|carbohidratos|carbohydrates?|glucidos)\b/, no: /(azucar|sugar)/ },
  fibra_g: { si: /\b(fibra|fibre|fiber)\b/, no: null },
  proteina_g: { si: /\b(proteinas?|proteins?)\b/, no: null },
};

// El primer número en gramos de una línea (tras la palabra), o de la siguiente si la fila se partió
function gramosTras(lineas, i, re) {
  const resto = sinTildes(lineas[i]).replace(re, '|').split('|').slice(1).join(' ');
  const enLinea = new RegExp(`${NUM}\\s*g\\b`).exec(resto) || new RegExp(`^\\s*[:\\s]*${NUM}\\b`).exec(resto);
  if (enLinea) return num(enLinea[1]);
  const sig = sinTildes(lineas[i + 1] || '');
  const m = new RegExp(`^\\s*(?:<\\s*)?${NUM}\\s*g\\b`).exec(sig);
  return m ? num(m[1]) : null;
}

function kcal(lineas) {
  const l = lineas.map(sinTildes);
  // «1550 kJ / 370 kcal», «370 kcal», «kcal 370»
  for (let i = 0; i < l.length; i++) {
    const t = l[i] + ' ' + (l[i + 1] || '');
    if (!/(energ|valor energetico|kcal|calor)/.test(l[i])) continue;
    const a = new RegExp(`${NUM}\\s*kcal`).exec(t);
    if (a) return num(a[1]);
    const b = new RegExp(`kcal\\s*[:/]?\\s*${NUM}`).exec(t);
    if (b) return num(b[1]);
  }
  // Solo kJ: kcal = kJ / 4,184
  for (let i = 0; i < l.length; i++) {
    if (!/energ/.test(l[i])) continue;
    const k = new RegExp(`${NUM}\\s*kj`).exec(l[i] + ' ' + (l[i + 1] || ''));
    if (k) return Math.round(num(k[1]) / 4.184);
  }
  return null;
}

export function etiquetaDeTexto(lineas = []) {
  const ls = (Array.isArray(lineas) ? lineas : []).map((x) => String(x || '').replace(/\s+/g, ' ').trim()).filter(Boolean).slice(0, 120);
  if (!ls.length) return null;
  const por100 = { kcal: kcal(ls), proteina_g: null, carbos_g: null, grasa_g: null, fibra_g: null };
  for (const [k, f] of Object.entries(FILAS)) {
    for (let i = 0; i < ls.length && por100[k] == null; i++) {
      const t = sinTildes(ls[i]);
      if (!f.si.test(t) || (f.no && f.no.test(t))) continue;
      const g = gramosTras(ls, i, f.si);
      if (g != null && g >= 0 && g <= 100) por100[k] = Math.round(g * 10) / 10;
    }
  }
  if (por100.kcal == null || por100.proteina_g == null || por100.kcal < 0 || por100.kcal > 900) return null;
  const ml = ls.some((x) => /100\s*ml/i.test(x)) && !ls.some((x) => /100\s*g\b/i.test(x));
  const macros = (por100.proteina_g || 0) + (por100.carbos_g || 0) + (por100.grasa_g || 0);
  const calculadas = 4 * (por100.proteina_g || 0) + 4 * (por100.carbos_g || 0) + 9 * (por100.grasa_g || 0);
  const completo = por100.carbos_g != null && por100.grasa_g != null;
  const dudoso = macros > 100.5 || (completo && por100.kcal > 40 && Math.abs(calculadas - por100.kcal) / por100.kcal > 0.3);
  return { nombre: 'Producto de la etiqueta', por100, unidad: ml ? 'ml' : 'g', etiqueta: true, dudoso };
}
