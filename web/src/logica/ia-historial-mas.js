// (21/12/2026, punto 1 de «claude/propuesta-alto-nivel-fable.md») «Pregunta a tu historial», mucho más: si has mejorado, un periodo
// contra otro, tu mejor semana o mes, los ejercicios que más haces, tu media, qué días entrenas, las series de un músculo, tu
// mejor serie a N repeticiones y el parón más largo. Como lo de antes (ia-historial.js): un lector propio entiende la pregunta;
// si no la entiende y el iPhone tiene modelo, el modelo solo elige de una lista; y las cifras (y su gráfica) salen siempre de
// las series apuntadas, aquí.
import { e1rm, num, NOMBRE_GRUPO, GRUPOS } from './calculos.js';
import { lunesDe, sumarDias, fmtCorta, diasEntre } from './fechas.js';
import { pesoTxt, pesoNum, etiquetaPeso } from './unidades.js';
import { periodoDe, ejercicioDe } from './ia-historial.js';

const llano = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const DIAS = ['lunes', 'martes', 'mi\u00e9rcoles', 'jueves', 'viernes', 's\u00e1bado', 'domingo'];
const NUMS = { una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, ocho: 8, diez: 10, doce: 12 };
export const QUE_MAS = ['mejora', 'mejora_top', 'comparar', 'semana_top', 'mes_top', 'mas_hago', 'media', 'dia_semana', 'musculo', 'a_reps', 'paron'];

// El músculo del que habla (los nombres de la app y los de la calle)
const MUSCULOS = [
  ['pectoral', /\b(pectoral(es)?|pecho)\b/], ['espalda', /\b(espalda|dorsal(es)?)\b/], ['deltoides', /\b(deltoides|hombros?)\b/],
  ['cuadriceps', /\b(cuadriceps)\b/], ['gluteo', /\b(gluteos?)\b/], ['isquiotibiales', /\b(isquios?|isquiotibial(es)?|femoral(es)?)\b/],
  ['biceps', /\bbiceps\b/], ['triceps', /\btriceps\b/], ['abdominales', /\b(abdominal(es)?|abdomen|core)\b/], ['gemelo', /\b(gemelos?|pantorrillas?)\b/],
  ['antebrazo', /\bantebrazos?\b/], ['aductores', /\baductor(es)?\b/], ['lumbares', /\blumbar(es)?\b/],
];
const musculoDe = (t) => MUSCULOS.find(([, r]) => r.test(t))?.[0] || null;

// Dos periodos: «octubre contra noviembre», «este mes con el pasado», «ahora que hace tres meses»
function dosPeriodos(t, hoy) {
  const meses = [...t.matchAll(new RegExp(`\\b(${MESES.join('|')})\\b(?:\\s+(?:de|del)?\\s*(\\d{4}))?`, 'g'))];
  if (meses.length === 2) return meses.map((m) => periodoDe(`en ${m[0]}`, hoy));
  if (/\beste mes\b/.test(t) && /\b(mes pasado|mes anterior|el pasado|el anterior)\b/.test(t)) return [periodoDe('este mes', hoy), periodoDe('el mes pasado', hoy)];
  if (/\besta semana\b/.test(t) && /\b(semana pasada|semana anterior|la pasada|la anterior)\b/.test(t)) return [periodoDe('esta semana', hoy), periodoDe('la semana pasada', hoy)];
  if (/\beste ano\b/.test(t) && /\b(ano pasado|ano anterior|el pasado|el anterior)\b/.test(t)) return [periodoDe('este ano', hoy), periodoDe('el ano pasado', hoy)];
  // «más que hace tres meses»: las cuatro últimas semanas contra las cuatro que acababan entonces
  const h = t.match(/\bque hace (\d{1,2}|una|un|dos|tres|cuatro|cinco|seis|ocho|diez|doce) (semanas?|mes(?:es)?|anos?)\b/);
  if (h) {
    const n = Number(h[1]) || NUMS[h[1]] || 1, dias = /^semana/.test(h[2]) ? n * 7 : /^mes/.test(h[2]) ? n * 30 : n * 365;
    if (dias < 28) return null;
    const fin = sumarDias(hoy, -dias);
    return [{ desde: sumarDias(hoy, -27), hasta: hoy, etiqueta: 'en las \u00faltimas 4 semanas' }, { desde: sumarDias(fin, -27), hasta: fin, etiqueta: `hace ${n} ${h[2]}`.replace('anos', 'a\u00f1os').replace('ano', 'a\u00f1o') }];
  }
  return null;
}

// La consulta: { que, ejercicio, otros, grupo, reps, periodo, contra } o null (no es de estas)
export function leerPreguntaMas(texto, { ejercicios = [], hoy }) {
  const t = ` ${llano(texto).replace(/[\u00bf?!\u00a1.,;:]/g, ' ').replace(/\s+/g, ' ').trim()} `;
  if (t.trim().length < 6) return null;
  const ej = ejercicioDe(t, ejercicios);
  const base = { ejercicio: ej?.ejercicio || null, otros: ej?.otros || [], grupo: null, reps: null, periodo: periodoDe(t, hoy), contra: null };
  const kg = /\b(kilos|volumen|tonelaje|peso)\b/.test(t), ser = /\bseries\b/.test(t);
  const metrica = /\b(kilos|volumen|tonelaje)\b/.test(t) ? 'volumen' : ser ? 'series' : 'dias';

  if (/\b(tiempo|dias|semanas)\b.*\b(sin entrenar|parado|parada|de paron)\b|\bparon mas largo\b|\bmas (dias|tiempo) sin entrenar\b/.test(t)) return { ...base, que: 'paron', ejercicio: null, otros: [] };
  if (/\bque dias? (de la semana )?(suelo |es el que )?(mas )?(entreno|entrenado|entrenar|entrene)\b|\bdias? de la semana\b/.test(t)) return { ...base, que: 'dia_semana', ejercicio: null, otros: [] };
  if (/\b(de media|media semanal|promedio|a la semana|por semana|cada semana)\b/.test(t) && /\b(cuant[oa]s?|media|promedio)\b/.test(t) && !musculoDe(t)) return { ...base, que: 'media', metrica };
  if (/\b(que|cual|mi|en que|cual fue|cual es)\b.*\bsemana\b.*\b(mas|mejor)\b|\b(mejor semana|semana (con|en la que|que) mas)\b/.test(t)) return { ...base, que: 'semana_top', metrica };
  if (/\b(que|cual|mi|en que)\b.*\bmes\b.*\b(mas|mejor)\b|\b(mejor mes|mes (con|en el que|que) mas)\b/.test(t)) return { ...base, que: 'mes_top', metrica };
  if (/\b(que|cual|cuales|en que|en cual)\b.*\b(mejorad[oa]|progresad[oa]|avanzad[oa]|subid[oa])\b.*\bmas\b|\bmas\b.*\b(he mejorado|he progresado|he avanzado|he subido)\b/.test(t) && !ej) return { ...base, que: 'mejora_top' };
  if (/\bejercicios?\b.*\b(que )?mas\b.*\b(hago|he hecho|hice|repito)\b|\bque ejercicios? (hago|he hecho|hice) mas\b|\bmas (hago|he hecho)\b.*\bejercicios?\b/.test(t)) return { ...base, que: 'mas_hago', ejercicio: null, otros: [] };
  const dos = dosPeriodos(t, hoy);
  if (dos && dos[0] && dos[1] && /\b(contra|frente|versus|vs|comparad?[oa]?r?|compara|que|con|o|mas|mejor|diferencia|y)\b/.test(t)) return { ...base, que: 'comparar', periodo: dos[0], contra: dos[1], metrica };
  if (/\b(he|hemos) (mejorado|progresado|avanzado|subido|bajado|perdido|empeorado)\b|\b(mejoro|progreso|avanzo|estoy (mejorando|progresando|estancad[oa]|mas fuerte)|evolucion(ado)?|como (voy|va|llevo) (en|con|de|mi)|voy (a mejor|mejor|a peor|peor))\b/.test(t)) {
    if (ej) return { ...base, que: 'mejora' };
    return /\b(mejorado|progresado|avanzado|subido|mas fuerte|mejorando|progresando)\b/.test(t) ? { ...base, que: 'mejora_top' } : null;
  }
  // «mi mejor serie de 5 en banca», «récord a 3 repeticiones»
  const rp = t.match(/\b(?:serie de|series de|a|de|con|para) (\d{1,2}|una|dos|tres|cuatro|cinco|seis|ocho|diez|doce)( repeticion(?:es)?| reps?)?\b/);
  if (ej && rp && /\b(mejor|record|maximo|max|marca|mas peso)\b/.test(t)) {
    const n = Number(rp[1]) || NUMS[rp[1]];
    if (n >= 1 && n <= 30 && (rp[2] || /\bseries? de\b/.test(t))) return { ...base, que: 'a_reps', reps: n };
  }
  const g = musculoDe(t);
  if (g && !ej && (ser || /\bcuant[oa]\b.*\b(hago|he hecho|hice|entreno|entrene|he entrenado|trabajo|trabaje|he trabajado)\b/.test(t)) && !(kg && !ser)) return { ...base, que: 'musculo', grupo: g };
  return null;
}

// ---------------------------------------------------------------- las respuestas

const enP = (f, p) => !!f && (!p || (f >= p.desde && f <= p.hasta));
const plural = (n, uno, varios) => `${num(n, n % 1 ? 1 : 0)} ${n === 1 ? uno : varios}`;
const miles = (v) => `${String(Math.round(Number(pesoNum(v, 0).replace(',', '.')) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '.')} ${etiquetaPeso()}`;
const tonDe = (ss) => ss.reduce((t, s) => t + (Number(s.kg) || 0) * (Number(s.reps) || 0), 0);
const diasDe = (ss, sesiones, p) => new Set([...ss.map((s) => s.fecha), ...sesiones.filter((x) => enP(x.fecha, p)).map((x) => x.fecha)].filter(Boolean));
const mejorDia = (ss) => {
  const m = new Map();
  for (const s of ss) { const v = e1rm(s); if (v != null && s.fecha && (!m.has(s.fecha) || v > m.get(s.fecha).v)) m.set(s.fecha, { v, s }); }
  return [...m.entries()].sort(([a], [b]) => (a < b ? -1 : 1)).map(([x, { v, s }]) => ({ x, y: v, s }));
};
const signo = (v) => (v > 0 ? '+' : v < 0 ? '\u2212' : '');
const nMes = (ym) => `${MESES[Number(ym.slice(5, 7)) - 1]} de ${ym.slice(0, 4)}`;

// El cambio de un ejercicio: lo mejor de sus primeras 4 semanas contra lo mejor de las 4 últimas del periodo (o, si cabe
// menos, el primer día contra el último). null si no hay con qué
export function cambioDe(series, periodo = null) {
  const dias = mejorDia(series.filter((s) => enP(s.fecha, periodo)));
  if (dias.length < 2) return null;
  const a0 = dias[0].x, z = dias.at(-1).x, largo = diasEntre(a0, z);
  const ini = largo >= 56 ? dias.filter((d) => d.x <= sumarDias(a0, 27)) : [dias[0]];
  const fin = largo >= 56 ? dias.filter((d) => d.x >= sumarDias(z, -27)) : [dias.at(-1)];
  const mejor = (l) => l.reduce((m, d) => (d.y > m.y ? d : m));
  const de = mejor(ini), a = mejor(fin);
  return { de, a, dif: Math.round((a.y - de.y) * 10) / 10, pct: Math.round(((a.y - de.y) / de.y) * 100), dias, largo, bloques: largo >= 56 };
}

const vacio = (titulo, linea, ejercicio = null) => ({ titulo, lineas: [linea], ejercicio, vacio: true, grafica: null });

// { titulo, lineas, ejercicio | null, vacio, grafica: null | { tipo: 'linea', puntos: [{x, y}], unidad } | { tipo: 'barras', filas: [{ t, n, txt, si }] } }
export function responderHistorialMas(c, { series = [], sesiones = [], hoy, enKg = (v) => v }) {
  const { que, ejercicio: ej, periodo } = c;
  const cuando = periodo ? periodo.etiqueta : 'desde que apuntas';
  const validas = series.filter((s) => s.fecha && Number(s.reps) > 0 && (!ej || s.ejercicio_id === ej.id));
  const enSu = validas.filter((s) => enP(s.fecha, periodo));
  const nombre = ej ? ej.nombre : null;
  const ses = ej ? [] : sesiones;

  if (que === 'mejora') {
    const titulo = `${nombre}: tu evoluci\u00f3n${periodo ? `, ${periodo.etiqueta}` : ''}`;
    const x = cambioDe(enSu, null);
    if (!x) {
      // (sin peso, por repeticiones)
      const reps = new Map();
      for (const s of enSu) reps.set(s.fecha, Math.max(reps.get(s.fecha) || 0, Number(s.reps)));
      const f = [...reps.entries()].sort(([a], [b]) => (a < b ? -1 : 1));
      if (f.length < 2) return vacio(titulo, `A\u00fan no hay bastante para comparar: hacen falta dos d\u00edas de ${nombre.toLowerCase()} ${cuando}.`, ej);
      const d = f.at(-1)[1] - f[0][1];
      return { titulo, ejercicio: ej, vacio: false, grafica: { tipo: 'linea', puntos: f.map(([a, y]) => ({ x: a, y })), unidad: 'reps' },
        lineas: [`Tu mejor serie: de ${plural(f[0][1], 'repetici\u00f3n', 'repeticiones')} (${fmtCorta(f[0][0])}) a ${plural(f.at(-1)[1], 'repetici\u00f3n', 'repeticiones')} (${fmtCorta(f.at(-1)[0])})${d ? `: ${signo(d)}${Math.abs(d)}` : ': igual'}.`] };
    }
    const serie = (d) => `${pesoTxt(d.s.kg, 2)} \u00d7 ${d.s.reps}, ${fmtCorta(d.x)}`;
    return { titulo, ejercicio: ej, vacio: false, grafica: { tipo: 'linea', puntos: x.dias.map((d) => ({ x: d.x, y: Math.round(enKg(d.y) * 10) / 10 })), unidad: etiquetaPeso() },
      lineas: [
        x.dif === 0 ? 'Tu 1RM estimado est\u00e1 igual.' : `Tu 1RM estimado ha ${x.dif > 0 ? 'subido' : 'bajado'} ${pesoTxt(Math.abs(x.dif), 1)} (${signo(x.pct)}${Math.abs(x.pct)} %).`,
        `${x.bloques ? 'Tus primeras 4 semanas' : 'El primer d\u00eda'}: ${pesoTxt(x.de.y, 1)} (${serie(x.de)}).`,
        `${x.bloques ? 'Las 4 \u00faltimas' : 'El \u00faltimo'}: ${pesoTxt(x.a.y, 1)} (${serie(x.a)}).`,
      ] };
  }

  if (que === 'mejora_top') {
    const titulo = `En lo que m\u00e1s has mejorado${periodo ? `, ${periodo.etiqueta}` : ''}`;
    const por = new Map();
    for (const s of enSu) { if (!por.has(s.ejercicio_id)) por.set(s.ejercicio_id, []); por.get(s.ejercicio_id).push(s); }
    const l = [...por.values()].map((ss) => ({ n: ss[0].ejercicio, x: cambioDe(ss) })).filter((r) => r.n && r.x && r.x.dias.length >= 4 && r.x.largo >= 28 && r.x.dif > 0)
      .sort((a, b) => b.x.pct - a.x.pct || b.x.dif - a.x.dif).slice(0, 5);
    if (!l.length) return vacio(titulo, `Ning\u00fan ejercicio con cuatro d\u00edas o m\u00e1s y cuatro semanas de recorrido ha subido ${cuando}, o a\u00fan no hay bastante apuntado.`);
    return { titulo, ejercicio: null, vacio: false, lineas: ['El cambio de tu 1RM estimado, en porcentaje.'], grafica: { tipo: 'barras', filas: l.map((r, i) => ({ t: r.n, n: r.x.pct, txt: `+${r.x.pct} % (${pesoTxt(r.x.dif, 1)})`, si: i === 0 })) } };
  }

  if (que === 'comparar') {
    const A = periodo, B = c.contra;
    const lado = (p) => { const ss = validas.filter((s) => enP(s.fecha, p)); return { ss, dias: diasDe(ss, ses, p).size, ton: tonDe(ss), mejor: ej ? mejorDia(ss).reduce((m, d) => (!m || d.y > m.y ? d : m), null) : null }; };
    const a = lado(A), b = lado(B);
    const May = (s) => s[0].toUpperCase() + s.slice(1);
    const titulo = `${nombre ? `${nombre}: ` : ''}${nombre ? A.etiqueta : May(A.etiqueta)} y ${B.etiqueta}`;
    if (!a.dias && !b.dias) return vacio(titulo, 'No tienes nada apuntado en ninguno de los dos periodos.', ej);
    const linea = (p, x) => `${May(p.etiqueta)}: ${plural(x.dias, 'd\u00eda', 'd\u00edas')}, ${plural(x.ss.length, 'serie', 'series')}${x.ton > 0 ? ` y ${miles(x.ton)} movidos` : ''}${x.mejor ? `; 1RM estimado, ${pesoTxt(x.mejor.y, 1)}` : ''}.`;
    const lineas = [linea(A, a), linea(B, b)];
    if (a.mejor && b.mejor) { const d = Math.round((a.mejor.y - b.mejor.y) * 10) / 10; lineas.push(d === 0 ? 'El 1RM estimado, igual en los dos.' : `Diferencia en el 1RM estimado: ${signo(d)}${pesoTxt(Math.abs(d), 1)}.`); }
    if (A.hasta === hoy && A.desde.slice(8) === '01' && diasEntre(A.desde, hoy) < 27) lineas.push('Ojo: el periodo de ahora a\u00fan no ha terminado.');
    const v = c.metrica === 'volumen' ? [a.ton, b.ton] : c.metrica === 'dias' && !ej ? [a.dias, b.dias] : [a.ss.length, b.ss.length];
    const txt = c.metrica === 'volumen' ? miles : c.metrica === 'dias' && !ej ? (n) => plural(n, 'd\u00eda', 'd\u00edas') : (n) => plural(n, 'serie', 'series');
    return { titulo, ejercicio: ej, vacio: false, lineas, grafica: { tipo: 'barras', filas: [{ t: May(A.etiqueta), n: v[0], txt: txt(v[0]), si: v[0] >= v[1] }, { t: May(B.etiqueta), n: v[1], txt: txt(v[1]), si: v[1] > v[0] }] } };
  }

  // Por semanas o por meses
  const agrupar = (clave) => {
    const m = new Map();
    const de = (k) => { if (!m.has(k)) m.set(k, { k, dias: new Set(), series: 0, volumen: 0 }); return m.get(k); };
    for (const s of enSu) { const x = de(clave(s.fecha)); x.dias.add(s.fecha); x.series += 1; x.volumen += (Number(s.kg) || 0) * (Number(s.reps) || 0); }
    for (const x of ses) if (enP(x.fecha, periodo)) de(clave(x.fecha)).dias.add(x.fecha);
    return [...m.values()].map((x) => ({ ...x, dias: x.dias.size })).sort((a, b) => (a.k < b.k ? -1 : 1));
  };
  const M = { dias: ['d\u00edas', (x) => plural(x, 'd\u00eda', 'd\u00edas')], series: ['series', (x) => plural(x, 'serie', 'series')], volumen: ['kilos', miles] }[c.metrica || 'dias'];

  if (que === 'semana_top' || que === 'mes_top') {
    const sem = que === 'semana_top';
    const l = agrupar(sem ? lunesDe : (f) => f.slice(0, 7));
    const titulo = `${sem ? 'Tu semana' : 'Tu mes'} con m\u00e1s ${M[0]}${nombre ? ` de ${nombre.toLowerCase()}` : ''}${periodo ? `, ${periodo.etiqueta}` : ''}`;
    if (!l.length) return vacio(titulo, `No tienes nada apuntado ${cuando}.`, ej);
    const k = c.metrica || 'dias';
    // (a igual, la de m\u00e1s series)
    const top = l.reduce((m, x) => (x[k] > m[k] || (x[k] === m[k] && x.series > m.series) ? x : m));
    const t = sem ? `la del ${fmtCorta(top.k)} al ${fmtCorta(sumarDias(top.k, 6))} de ${sumarDias(top.k, 6).slice(0, 4)}` : nMes(top.k);
    const iguales = l.filter((x) => x[k] === top[k]).length;
    const ult = l.slice(-8), filas = (ult.some((x) => x.k === top.k) ? ult : [top, ...ult.slice(-7)]).map((x) => ({ t: sem ? `${fmtCorta(x.k)}` : nMes(x.k).replace(/ de \d{4}$/, (y) => (x.k.slice(0, 4) === hoy.slice(0, 4) ? '' : y)), n: x[k], txt: M[1](x[k]), si: x.k === top.k }));
    return { titulo, ejercicio: ej, vacio: false, grafica: { tipo: 'barras', filas },
      lineas: [`${t[0].toUpperCase()}${t.slice(1)}: ${plural(top.dias, 'd\u00eda', 'd\u00edas')}, ${plural(top.series, 'serie', 'series')}${top.volumen > 0 ? ` y ${miles(top.volumen)} movidos` : ''}.`, ...(iguales > 1 && k === 'dias' ? [`Hay ${iguales} con los mismos d\u00edas; de esas, la de m\u00e1s series.`] : [])] };
  }

  if (que === 'media') {
    const l = agrupar(lunesDe);
    const titulo = `Tu media a la semana${nombre ? ` de ${nombre.toLowerCase()}` : ''}${periodo ? `, ${periodo.etiqueta}` : ''}`;
    // semanas enteras: desde la primera apuntada (o el principio del periodo) hasta la pasada; las que no entrenaste tambi\u00e9n cuentan
    const fin = periodo && periodo.hasta < hoy ? lunesDe(periodo.hasta) : sumarDias(lunesDe(hoy), -7);
    const dentro = l.filter((x) => x.k <= fin);
    if (!dentro.length) return vacio(titulo, `A\u00fan no hay una semana entera apuntada ${cuando}.`, ej);
    const n = diasEntre(dentro[0].k, fin) / 7 + 1, suma = (k) => dentro.reduce((t, x) => t + x[k], 0) / n;
    const vacias = n - dentro.length;
    return { titulo, ejercicio: ej, vacio: false, grafica: { tipo: 'barras', filas: dentro.slice(-8).map((x) => ({ t: fmtCorta(x.k), n: x[c.metrica || 'dias'], txt: M[1](x[c.metrica || 'dias']) })) },
      lineas: [`${plural(Math.round(suma('dias') * 10) / 10, 'd\u00eda', 'd\u00edas')} y ${plural(Math.round(suma('series')), 'serie', 'series')} por semana${suma('volumen') > 0 ? `, con ${miles(suma('volumen'))} movidos` : ''}.`, `Cuenta ${plural(n, 'semana entera', 'semanas enteras')}${vacias ? `, ${vacias === 1 ? 'una' : vacias} sin entrenar` : ''}.`] };
  }

  if (que === 'dia_semana') {
    const titulo = `Los d\u00edas que m\u00e1s entrenas${periodo ? `, ${periodo.etiqueta}` : ''}`;
    const dias = [...diasDe(enSu, ses, periodo)];
    if (!dias.length) return vacio(titulo, `No tienes entrenos apuntados ${cuando}.`);
    const n = Array(7).fill(0);
    for (const d of dias) n[diasEntre(lunesDe(d), d)] += 1;
    const max = Math.max(...n), tops = DIAS.filter((_, i) => n[i] === max);
    return { titulo, ejercicio: null, vacio: false, lineas: [`${tops.length > 1 ? `${tops.slice(0, -1).join(', ')} y ${tops.at(-1)}` : `El ${tops[0]}`}: ${plural(max, 'vez', 'veces')}${tops.length > 1 ? ' cada uno' : ''}, de ${plural(dias.length, 'entreno', 'entrenos')}.`.replace(/^./, (x) => x.toUpperCase())],
      grafica: { tipo: 'barras', filas: DIAS.map((d, i) => ({ t: d[0].toUpperCase() + d.slice(1), n: n[i], txt: String(n[i]), si: n[i] === max })) } };
  }

  if (que === 'mas_hago') {
    const titulo = `Los ejercicios que m\u00e1s haces${periodo ? `, ${periodo.etiqueta}` : ''}`;
    const m = new Map();
    for (const s of enSu) { if (!s.ejercicio) continue; const x = m.get(s.ejercicio_id) || { t: s.ejercicio, dias: new Set(), series: 0 }; x.dias.add(s.sesion_id || s.fecha); x.series += 1; m.set(s.ejercicio_id, x); }
    const l = [...m.values()].sort((a, b) => b.dias.size - a.dias.size || b.series - a.series).slice(0, 6);
    if (!l.length) return vacio(titulo, `No tienes series apuntadas ${cuando}.`);
    return { titulo, ejercicio: null, vacio: false, lineas: ['Por n\u00famero de sesiones.'], grafica: { tipo: 'barras', filas: l.map((x, i) => ({ t: x.t, n: x.dias.size, txt: plural(x.dias.size, 'sesi\u00f3n', 'sesiones'), si: i === 0 })) } };
  }

  if (que === 'musculo') {
    const g = c.grupo, nom = (NOMBRE_GRUPO[g] || g).toLowerCase();
    const titulo = `${NOMBRE_GRUPO[g] || g}: tus series${periodo ? `, ${periodo.etiqueta}` : ''}`;
    const peso = (s) => { const i = (s.grupos || []).indexOf(g); return i < 0 ? 0 : i === 0 ? 1 : 0.5; };
    const ss = enSu.filter((s) => peso(s) > 0);
    if (!ss.length) return vacio(titulo, `No tienes series de ${nom} ${cuando}.`);
    const total = ss.reduce((t, s) => t + peso(s), 0);
    const por = new Map();
    for (const s of ss) { const k = lunesDe(s.fecha); por.set(k, (por.get(k) || 0) + peso(s)); }
    const filas = [...por.entries()].sort(([a], [b]) => (a < b ? -1 : 1)).slice(-8).map(([k, n]) => ({ t: fmtCorta(k), n, txt: num(n, n % 1 ? 1 : 0) }));
    return { titulo, ejercicio: null, vacio: false, lineas: [`${plural(total, 'serie', 'series')} en ${plural(new Set(ss.map((s) => s.fecha)).size, 'd\u00eda', 'd\u00edas')}.`, 'Cuentan como en tu reparto: una entera si es el m\u00fasculo principal del ejercicio y media si ayuda.'], grafica: filas.length > 1 ? { tipo: 'barras', filas } : null };
  }

  if (que === 'a_reps') {
    const titulo = `${nombre}: tu mejor serie de ${c.reps}${periodo ? `, ${periodo.etiqueta}` : ''}`;
    const conKg = enSu.filter((s) => Number(s.kg) > 0);
    const top = (l) => l.reduce((m, s) => (!m || Number(s.kg) > Number(m.kg) || (Number(s.kg) === Number(m.kg) && s.fecha < m.fecha) ? s : m), null);
    const justo = top(conKg.filter((s) => Number(s.reps) === c.reps)), mas = top(conKg.filter((s) => Number(s.reps) > c.reps));
    if (!justo && !mas) return vacio(titulo, `No tienes series de ${c.reps} repeticiones o m\u00e1s con peso ${cuando}.`, ej);
    const lineas = [justo ? `${pesoTxt(justo.kg, 2)} \u00d7 ${justo.reps} (${fmtCorta(justo.fecha)}).` : `Ninguna de ${c.reps} justas.`];
    if (mas && (!justo || Number(mas.kg) >= Number(justo.kg))) lineas.push(`Y con m\u00e1s repeticiones: ${pesoTxt(mas.kg, 2)} \u00d7 ${mas.reps} (${fmtCorta(mas.fecha)}).`);
    return { titulo, ejercicio: ej, vacio: false, lineas, grafica: null };
  }

  if (que === 'paron') {
    const titulo = `Tu par\u00f3n m\u00e1s largo${periodo ? `, ${periodo.etiqueta}` : ''}`;
    const d = [...diasDe(enSu, ses, periodo)].sort();
    if (d.length < 2) return vacio(titulo, 'Hacen falta al menos dos entrenos apuntados.');
    let m = null;
    for (let i = 1; i < d.length; i++) { const n = diasEntre(d[i - 1], d[i]) - 1; if (!m || n > m.n) m = { n, a: d[i - 1], b: d[i] }; }
    const ahora = diasEntre(d.at(-1), hoy);
    return { titulo, ejercicio: null, vacio: false, grafica: null, lineas: [m.n > 0 ? `${plural(m.n, 'd\u00eda', 'd\u00edas')} sin entrenar, entre el ${fmtCorta(m.a)} y el ${fmtCorta(m.b)} de ${m.b.slice(0, 4)}.` : 'No has dejado ning\u00fan d\u00eda en medio.', ...(!periodo || periodo.hasta === hoy ? [ahora === 0 ? 'Hoy has entrenado.' : `Llevas ${plural(ahora, 'd\u00eda', 'd\u00edas')} desde el \u00faltimo.`] : [])] };
  }
  return null;
}

// ---------------------------------------------------------------- el modelo (solo elige)

export function instruccionesMas(ejercicios = [], hoy) {
  return [
    'Lees preguntas de un atleta sobre su propio historial de entrenamiento en una app.',
    'No contestas la pregunta ni das cifras: solo dices qu\u00e9 hay que mirar. Contesta exactamente con cuatro l\u00edneas:',
    'ejercicio: el nombre copiado tal cual de la lista de abajo, o ninguno',
    `musculo: uno de estos (${GRUPOS.map(([g]) => g).join(', ')}) o ninguno`,
    'periodo: AAAA-MM para un mes, AAAA para un a\u00f1o, desde AAAA-MM, semana, semana pasada, mes, mes pasado, hoy, ayer o siempre',
    'que: mejor (su r\u00e9cord), ultima (la \u00faltima vez), veces (cu\u00e1ntos d\u00edas), volumen (kilos en total), mejora (si ha progresado en un ejercicio), mejora_top (en qu\u00e9 ha mejorado m\u00e1s), semana_top (su mejor semana), mes_top (su mejor mes), mas_hago (los ejercicios que m\u00e1s hace), media (cu\u00e1nto entrena por semana), dia_semana (qu\u00e9 d\u00edas entrena), musculo (series de un m\u00fasculo), paron (su par\u00f3n m\u00e1s largo) o resumen',
    `Hoy es ${hoy}.`,
    `Ejercicios del atleta: ${ejercicios.slice(0, 70).map((e) => e.nombre).join('; ') || 'ninguno'}.`,
  ].join('\n');
}

// Lo que dice el modelo, solo si es de las de aquí (las de antes las lee leerRespuestaHistorial). null: no vale
export function leerRespuestaMas(texto, { ejercicios = [], hoy }) {
  const t = String(texto || '');
  const campo = (k) => (t.match(new RegExp(`^\\s*${k}\\s*:\\s*(.+)$`, 'im')) || [])[1]?.trim().replace(/^["\u00ab]|["\u00bb.]$/g, '') || '';
  const que = llano(campo('que')).split(/\s/)[0], nombre = llano(campo('ejercicio')), mus = llano(campo('musculo')), per = llano(campo('periodo'));
  if (!QUE_MAS.includes(que) || que === 'comparar' || que === 'a_reps') return null;
  const ej = nombre && nombre !== 'ninguno' ? ejercicios.find((e) => llano(e.nombre) === nombre) : null;
  if (nombre && nombre !== 'ninguno' && !ej) return null;
  if (que === 'mejora' && !ej) return null;
  const grupo = GRUPOS.find(([g]) => g === mus)?.[0] || null;
  if (que === 'musculo' && !grupo) return null;
  const m = per.match(/^(desde )?(\d{4})-(\d{2})$/);
  let periodo = null;
  if (m) { const mes = MESES[Number(m[3]) - 1]; if (!mes) return null; periodo = periodoDe(`${m[1] || ''}${mes} de ${m[2]}`, hoy); if (!periodo) return null; }
  else if (/^\d{4}$/.test(per)) { periodo = periodoDe(`en ${per}`, hoy); if (!periodo) return null; }
  else if (per && per !== 'siempre') { periodo = periodoDe({ semana: 'esta semana', mes: 'este mes' }[per] || per, hoy); if (!periodo) return null; }
  const sinEj = ['mejora_top', 'mas_hago', 'dia_semana', 'musculo', 'paron'].includes(que);
  return { que, ejercicio: sinEj ? null : ej || null, otros: [], grupo: que === 'musculo' ? grupo : null, reps: null, periodo, contra: null, metrica: 'dias', deModelo: true };
}
