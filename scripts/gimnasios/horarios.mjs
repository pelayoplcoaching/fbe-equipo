// Los horarios, a un solo formato (el de OpenStreetMap, «Mo-Fr 06:00-24:00; Sa,Su 08:00-21:00»), desde los datos estructurados de
// una web o desde sus líneas de texto. Si algo no cuadra, null: mejor sin horario que con uno malo.
const D = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];
const EN = { monday: 0, tuesday: 1, wednesday: 2, thursday: 3, friday: 4, saturday: 5, sunday: 6, mo: 0, tu: 1, we: 2, th: 3, fr: 4, sa: 5, su: 6, publicholidays: 7 };
const hh = (t) => { const m = /^(\d{1,2})(?::(\d{2}))?/.exec(String(t || '').trim()); if (!m || +m[1] > 24 || +(m[2] || 0) > 59) return null; return `${m[1].padStart(2, '0')}:${m[2] || '00'}`; };
const min = (t) => +t.slice(0, 2) * 60 + +t.slice(3);
export function escribir(dias) {   // dias: 8 huecos (7 = festivos) con ['06:00-23:00', …], [] cerrado o null si no se sabe
  if (!dias.slice(0, 7).some((x) => x?.length)) return null;
  const norm = dias.map((x) => (x ? (x.length ? [...new Set(x)].sort().join(',').replace(/-(00:00|23:59)/g, '-24:00') : 'off') : null));
  if (norm.slice(0, 7).every((x) => x === '00:00-24:00')) return '24/7';
  const out = [];
  for (let i = 0; i < 7;) { let j = i; while (j < 6 && norm[j + 1] === norm[i]) j += 1; if (norm[i]) out.push(`${D[i]}${j > i ? (j === i + 1 ? `,${D[j]}` : `-${D[j]}`) : ''} ${norm[i]}`); i = j + 1; }
  if (norm[7]) out.push(`PH ${norm[7]}`);
  return out.join('; ');
}
const vale = (a, b) => a && b && (a === '00:00' && (b === '00:00' || b === '23:59' || b === '24:00') ? true : min(b === '00:00' ? '24:00' : b) - min(a) >= 60 || (min(a) >= 300 && min(b) <= 180));
export function deLd(h) {
  if (!h) return null;
  if (typeof h === 'string' || (Array.isArray(h) && typeof h[0] === 'string')) {
    const t = [].concat(h).join('; '); if (/^Mo-Su 00:00-(23:59|24:00|00:00)$/.test(t.trim())) return '24/7';
    return /^((Mo|Tu|We|Th|Fr|Sa|Su)([-,](Mo|Tu|We|Th|Fr|Sa|Su))* \d{2}:\d{2}-\d{2}:\d{2}(; |$))+$/.test(t) ? t : null;
  }
  const dias = Array(8).fill(null);
  for (const x of [].concat(h)) {
    let ds = [].concat(x?.dayOfWeek || []).flatMap((d) => String(d?.['@id'] || d?.name || d).split(',')).map((d) => d.replace(/^https?:\/\/schema\.org\//, '').trim());
    if (!ds.length && x?.opens) ds = Object.keys(EN).slice(0, 7);
    const a = hh(x?.opens), b = hh(x?.closes);
    for (const d of ds) {
      const rango = /^([LMXJVSD])\s*-\s*([LMXJVSD])$/i.exec(d), i = EN[d.toLowerCase()] ?? (/^[LMXJVSD]$/i.test(d) ? 'lmxjvsd'.indexOf(d.toLowerCase()) : undefined);
      const donde = rango ? (() => { const p = 'lmxjvsd'.indexOf(rango[1].toLowerCase()), q = 'lmxjvsd'.indexOf(rango[2].toLowerCase()); return p <= q ? Array.from({ length: q - p + 1 }, (_, k) => p + k) : []; })() : i == null ? [] : [i];
      for (const k of donde) { if (a && b && a === b && a === '00:00' && /24|todo/i.test(JSON.stringify(x))) { (dias[k] ||= []).push('00:00-24:00'); } else if (!vale(a, b)) { if (a && b && a === b) dias[k] ||= []; } else (dias[k] ||= []).push(`${a}-${b}`); }
    }
  }
  return escribir(dias);
}

// ---- Desde texto: «Lunes a viernes: 7:00 a 23:00», «L-V : 6:00-23:00 h», «Sábados, domingos y festivos de 9:00h a 22:00h», «Domingo: Cerrado»
const DIAS_ES = [['lunes', 0], ['martes', 1], ['miercoles', 2], ['jueves', 3], ['viernes', 4], ['sabados?', 5], ['domingos?', 6], ['festivos?', 7], ['lu', 0], ['ma', 1], ['mi', 2], ['ju', 3], ['vi', 4], ['sa', 5], ['do', 6], ['fest', 7], ['l', 0], ['m', 1], ['x', 2], ['j', 3], ['v', 4], ['s', 5], ['d', 6], ['f', 7]];
const RDIA = '(?:lunes|martes|miercoles|jueves|viernes|sabados?|domingos?|festivos?|fest\\.?|lu|ma|mi|ju|vi|sa|do|[lmxjvsdf])';
const cual = (t) => { const x = t.replace(/\./g, ''); for (const [n, i] of DIAS_ES) if (new RegExp(`^${n}$`).test(x)) return i; return null; };
export function deTexto(lineas) {
  const t = lineas.join(' | ').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[–—]/g, '-').replace(/\bde lunes\b/g, 'lunes').replace(/(\d)\s*h(?:oras?|rs?)?\.?(\d{2})?/g, (_, a, b) => (b ? `${a}:${b}` : a)).replace(/(\d{1,2})[.](\d{2})/g, '$1:$2');
  const re = new RegExp(`((?:\\b${RDIA}\\b\\.?(?:\\s*(?:a|al|-|,|y|e|/|&)\\s*(?=${RDIA}\\b))?)+)[\\s:|.]*(?:de\\s+|desde\\s+(?:las\\s+)?)?((?:las\\s+)?\\d{1,2}(?::\\d{2})?\\s*(?:a|-|hasta|y)\\s*(?:las\\s+)?\\d{1,2}(?::\\d{2})?(?:\\s*(?:y|,|/)\\s*(?:de\\s+)?\\d{1,2}:\\d{2}\\s*(?:a|-)\\s*\\d{1,2}:\\d{2})?|cerrado|24 ?(?=\\||$| ))`, 'g');
  const dias = Array(8).fill(null);
  for (const m of t.matchAll(re)) {
    const ds = new Set(); const trozos = m[1].trim().split(/\s*(?:,|\by\b|\be\b|\/|&)\s*/).filter(Boolean);
    for (const x of trozos) { const r = /^(\S+?)\s*(?:a|al|-)\s*(\S+)$/.exec(x.trim()); if (r && cual(r[1]) != null && cual(r[2]) != null) { for (let i = cual(r[1]); i <= cual(r[2]); i++) ds.add(i); } else for (const y of x.trim().split(/\s+/)) if (cual(y) != null) ds.add(cual(y)); }
    if (!ds.size) continue;
    const hs = [...m[2].matchAll(/(\d{1,2}(?::\d{2})?)\s*(?:a|-|hasta|y)\s*(?:las\s+)?(\d{1,2}(?::\d{2})?)/g)].map((h) => [hh(h[1]), hh(h[2])]).filter(([a, b]) => vale(a, b)).map(([a, b]) => `${a}-${b}`);
    if (!hs.length && !/cerrado|^24/.test(m[2])) continue;
    for (const d of ds) if (dias[d] == null) dias[d] = /^24/.test(m[2]) && !hs.length ? ['00:00-24:00'] : hs;
  }
  if (!dias.slice(0, 5).some(Boolean)) return null;
  return escribir(dias);
}
