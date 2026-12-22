// (v0.362.3) Las declaraciones que nunca llegan a verse, fuera del CSS que se publica.
// Los estilos se han ido escribiendo por capas: una regla dice «box-shadow: A» y, más abajo, otra con el MISMO selector dice
// «box-shadow: B». La primera no gana nunca (misma especificidad, va antes) pero viajaba al móvil igual: unos 20 KB. Aquí se
// quitan al montar la app; en los archivos de estilos se quedan, que cuentan de dónde viene cada cosa.
// Solo se quita lo que es seguro:
//   · la misma propiedad, con el mismo selector (en una lista «.a, .b», los dos tienen que estar pisados);
//   · la que la pisa va después y vale siempre que valga la primera: fuera de todo @media, o dentro del mismo;
//   · una con !important solo la quita otra con !important;
//   · si la que pisa usa algo que un navegador de los que usamos puede no entender, la primera se queda, que es su red.
const QUIZA_NO = /\b\d*\.?\d+(?:[dsl]v[hwib]|v[ib]|cq(?:w|h|i|b|min|max))\b|light-dark\(|\blinear\(\s*[\d.]|anchor|round\(|oklch\(|sin\(|cos\(|sqrt\(|pow\(|fit-content|stretch|allow-discrete|interpolate-size|view\(|scroll\(/;
const PROP_QUIZA_NO = /^(?:text-wrap|animation|animation-timeline|animation-range|transition|display|background-clip|-webkit-|-moz-|-ms-|position|appearance|mask|content-visibility|contain)/;
const SELECTOR_QUIZA_NO = /::-|:has\(|:popover|:user-|:fullscreen|::backdrop|::details|::view-transition|:autofill|:open|::part|:state|::highlight|:dir\(/;
const DENTRO = /^@(?:media|supports|container)\b/;

// Trozos de un nivel: [{ cabeza, cuerpo }] (o { suelta } para «@import …;»), respetando comillas y paréntesis
export function trozos(css) {
  const out = [];
  let i = 0, ini = 0, par = 0;
  while (i < css.length) {
    const c = css[i];
    if (c === '"' || c === "'") { i = trasComillas(css, i); continue; }
    if (c === '/' && css[i + 1] === '*') { const f = css.indexOf('*/', i + 2); i = f < 0 ? css.length : f + 2; continue; }
    if (c === '\\') { i += 2; continue; }
    if (c === '(') par++; else if (c === ')') par--;
    else if (c === ';' && !par) { out.push({ suelta: css.slice(ini, i + 1) }); ini = i + 1; }
    else if (c === '{' && !par) {
      const fin = cierre(css, i);
      out.push({ cabeza: css.slice(ini, i), cuerpo: css.slice(i + 1, fin) });
      i = fin + 1; ini = i; continue;
    }
    i++;
  }
  if (css.slice(ini).trim()) out.push({ suelta: css.slice(ini) });
  return out;
}
function trasComillas(s, i) { const q = s[i]; i++; while (i < s.length && s[i] !== q) i += s[i] === '\\' ? 2 : 1; return i + 1; }
function cierre(s, i) {
  let n = 0;
  while (i < s.length) {
    const c = s[i];
    if (c === '"' || c === "'") { i = trasComillas(s, i); continue; }
    if (c === '\\') { i += 2; continue; }
    if (c === '{') n++; else if (c === '}' && --n === 0) return i;
    i++;
  }
  throw new Error('css-muertas: una llave sin cerrar');
}
// Parte por un separador que no esté entre paréntesis, corchetes ni comillas
export function partir(s, sep) {
  const out = [];
  let i = 0, ini = 0, par = 0;
  while (i < s.length) {
    const c = s[i];
    if (c === '"' || c === "'") { i = trasComillas(s, i); continue; }
    if (c === '\\') { i += 2; continue; }
    if (c === '(' || c === '[') par++; else if (c === ')' || c === ']') par--;
    else if (c === sep && !par) { out.push(s.slice(ini, i)); ini = i + 1; }
    i++;
  }
  out.push(s.slice(ini));
  return out.map((x) => x.trim()).filter(Boolean);
}

export function sinMuertas(css) {
  let quitadas = 0;
  const cuales = []; // [selector, propiedad], para comprobarlo en el navegador
  const vistas = new Map(); // «contexto|selector|propiedad» → 1 (normal) o 2 (con !important)
  const mira = (donde, sel, prop, imp) => {
    const v = Math.max(vistas.get(`|${sel}|${prop}`) || 0, donde ? vistas.get(`${donde}|${sel}|${prop}`) || 0 : 0);
    return imp ? v === 2 : v > 0;
  };
  // De abajo arriba: lo que ya se ha visto es lo que va después
  const nivel = (texto, donde) => {
    const partes = trozos(texto);
    for (let k = partes.length - 1; k >= 0; k--) {
      const t = partes[k];
      if (t.suelta != null) continue;
      const cab = t.cabeza.trim();
      if (cab.startsWith('@')) {
        if (DENTRO.test(cab)) { t.cuerpo = nivel(t.cuerpo, `${donde}${cab}{`); if (!t.cuerpo.trim()) t.fuera = true; }
        continue;
      }
      if (/[{}]/.test(t.cuerpo) && trozos(t.cuerpo).some((x) => x.cuerpo != null)) continue; // reglas anidadas: no se tocan
      const lista = partir(cab, ',');
      const claves = SELECTOR_QUIZA_NO.test(cab) ? [cab] : lista;
      const ds = partir(t.cuerpo, ';').map((d) => { const p = d.indexOf(':'); const v = d.slice(p + 1).trim(); return { d, prop: d.slice(0, p).trim(), v, imp: /!\s*important$/.test(v) }; });
      const quedan = ds.filter((x) => { const muerta = claves.every((s) => mira(donde, s, x.prop, x.imp)); if (muerta) { quitadas++; cuales.push([cab, x.prop]); } return !muerta; });
      for (const x of quedan) {
        if (QUIZA_NO.test(x.v) || (PROP_QUIZA_NO.test(x.prop))) continue;
        for (const s of claves) { const c = `${donde}|${s}|${x.prop}`; vistas.set(c, Math.max(vistas.get(c) || 0, x.imp ? 2 : 1)); }
      }
      if (quedan.length !== ds.length) { t.cuerpo = quedan.map((x) => x.d).join(';'); if (!quedan.length) t.fuera = true; }
    }
    return partes.filter((t) => !t.fuera).map((t) => (t.suelta != null ? t.suelta : `${t.cabeza}{${t.cuerpo}}`)).join('');
  };
  const salida = nivel(css, '');
  return { css: salida, quitadas, cuales };
}
