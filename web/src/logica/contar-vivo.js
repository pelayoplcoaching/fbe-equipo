// (21/12/2026, punto 13 de «claude/propuesta-alto-nivel-fable.md») Contar las repeticiones mientras se graba, con los puntos del cuerpo
// que va dando el modelo (el del iPhone o el de la web): el mismo punto y el mismo detector que el análisis del vídeo
// (tecnica-auto.js y analisis.js), pero con lo que hay hasta ahora. Sin pantalla. Al acabar, dónde empieza y dónde acaba la
// serie, para proponer el recorte, y el momento de cada repetición.
import { PUNTOS_POSE, VISIBLE_MIN, repeticiones } from './analisis.js';
import { reglaDe } from './tecnica-auto.js';

const esNum = (x) => typeof x === 'number' && Number.isFinite(x);
const mediana = (xs) => { const v = xs.filter(esNum).sort((a, b) => a - b); return v.length ? v[Math.floor((v.length - 1) / 2)] : null; };
const IDX = { ...PUNTOS_POSE };
const CANDIDATOS = ['cadera', 'muneca', 'hombro'];

// (23/12/2026, validación con vídeos reales: validacion-camara/INFORME.md) EXPERIMENTAL: se pide con
// crearContador({ experimental: true }), y desde el 23/12 lo pide la cámara en todos los ejercicios (contar-camara.js). Dos cosas que hacían que las flexiones se quedaran en 1:
// · con las manos quietas (flexiones, fondos) las muñecas no se mueven: se sigue el hombro;
// · quien se echa al suelo o se tumba recorre mucho más que una repetición, y el detector (que pide un 30 % del recorrido de
//   todo lo grabado) deja de verlas: se cuenta dentro de la postura en la que se queda.
const MANOS_QUIETAS = /\b(flexiones|flexion de brazos|push-?ups?|lagartijas?|fondos|dips?)\b/;
const sinTildes = (x) => String(x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const POSTURA_MIN_S = 3, POSTURA_REPS = 4, POSTURA_ROM = 0.05;
// (23/12/2026, tarde: medido con los puntos del cuerpo de las 516 series) Y tres más, que son lo que hace el cuerpo en cada caso:
// · PESO MUERTO Y RUMANO: se sigue el hombro (las muñecas quedan tapadas por los discos abajo y daban repeticiones fantasma). Una
//   repetición lo es cuando después la barra vuelve a bajar: levantarse al final, ya sin ella, se ve igual pero no baja. En pantalla,
//   el número sale al bajar (el rumano acaba de pie: ahí vale sin bajar). Dos seguidas demasiado juntas son una con un temblor.
// · BRAZO Y REMO: la muñeca respecto al hombro. Al agacharse a por las mancuernas bajan los dos: eso ya no parece una repetición.
// · BRAZO: cada mano por su lado (dosMunecas), para el curl alterno.
// · OTROS PESOS MUERTOS Y BUENOS DÍAS: también el hombro; la cadera casi no se mueve. (Hip thrust y puentes también son bisagras,
//   pero ahí lo que se mueve es la cadera y los hombros están quietos: se quedan como estaban, y sin lo de abajo.)
// · COGER Y DEJAR EL PESO (sentadilla, zancada, rumano y los de arriba, remo y brazo): se ve igual que una repetición, pero
//   las manos bajan por debajo de la rodilla y bastante más que en las demás. Las del principio y las del final que son así no
//   cuentan. En las zancadas las manos bajan casi igual en cada una: ahí lo que las distingue es el tronco, que al coger el peso se
//   dobla y en la zancada va erguido. En los demás no se aplica: en flexiones, press u olímpicos las manos bajan como parte del propio gesto.
const VUELVE = 0.6, JUNTAS = 0.45, VISTO = 0.5;
const DE_PIE = /\b(peso muerto|buenos dias|good mornings?)\b/;
const COGE = new Set(['sentadilla', 'unilateral', 'tiron_h', 'brazo']), COGE_MANOS = 0.3, COGE_MIN = 3, COGE_TRONCO = 0.75;
// Los trozos seguidos de al menos 3 s a un mismo lado de la altura media entre lo más alto y lo más bajo de lo grabado
function posturas(t) {
  let lo = Infinity, hi = -Infinity;
  for (const p of t) { if (p[2] < lo) lo = p[2]; if (p[2] > hi) hi = p[2]; }
  const medio = (lo + hi) / 2, out = [];
  let a = 0;
  for (let i = 1; i <= t.length; i++) {
    if (i < t.length && (t[i][2] > medio) === (t[a][2] > medio)) continue;
    if (t[i - 1][0] - t[a][0] >= POSTURA_MIN_S) out.push(t.slice(a, i));
    a = i;
  }
  return out;
}

// (23/12/2026, correcciones 3, 6 y 7 de validacion-camara/INFORME.md, apartado 10) Tres ajustes más, cada uno APAGADO si no
// se pide, para poder medirlos de uno en uno con el banco de vídeos reales (probar-contador.mjs --ajustes=…):
// · esperarSerie: mientras se graba, el número no aparece hasta que hay dos repeticiones seguidas parecidas.
// · finCompleto: al parar, la última repetición solo cuenta si había llegado arriba (como ya se hace mientras se graba).
// · dosMunecas: cada muñeca por su lado; si las repeticiones de una y otra se alternan (curl alterno), se suman.
// (Hubo un cuarto, sinSueltas, que quitaba las repeticiones sueltas: mejoraba 26 series y estropeaba 10 de 516. Quitado el 23/12.)
const SERIE_MIN = 4, SEGUIDAS_ROM = 0.6, ALTERNO_MIN = 0.6, ALTERNO_VISTA = 0.7, ALTERNO_TURNOS = 0.7, ALTERNO_ROM = 0.6;
const solapan = (a, b) => Math.min(a.t[2], b.t[2]) - Math.max(a.t[1], b.t[1]) > 0.5 * Math.min(a.t[2] - a.t[1], b.t[2] - b.t[1]);

// Un contador: poner(t, kp) con cada fotograma (t en s desde que empieza a grabar; kp, los 33 puntos o null) → { n, listo }
export function crearContador({ ejercicio = null, experimental = false, esperarSerie = false, finCompleto = false, dosMunecas = false } = {}) {
  const regla = reglaDe(ejercicio);
  const manosQuietas = experimental && MANOS_QUIETAS.test(sinTildes(ejercicio?.nombre));
  const suelo = experimental && !manosQuietas && (regla.clave === 'peso_muerto' || regla.clave === 'rumano');
  const bisagra = experimental && !manosQuietas && !suelo && regla.patron === 'bisagra' && DE_PIE.test(sinTildes(ejercicio?.nombre));
  const coge = experimental && !manosQuietas && (bisagra || regla.clave === 'rumano' || regla.clave === 'sentadilla' || COGE.has(regla.patron));
  const manos = [], troncos = [];         // (coge) [t, la mano más baja, la rodilla más baja] y [lo alto, lo largo, t] del tronco
  const deBrazo = experimental && !manosQuietas && regla.punto === 'muneca' && (regla.patron === 'brazo' || regla.patron === 'tiron_h');
  const porManos = dosMunecas || (deBrazo && regla.patron === 'brazo');
  const tr = { cadera: [], muneca: [], hombro: [], brazo: [] };   // (brazo: la muñeca respecto al hombro)
  const lados = [[], []];                // (dosMunecas) la muñeca izquierda y la derecha, cada una por su lado
  let iz = 0, de = 0, ultimo = { n: 0, listo: false }, vistos = 0, total = 0, ensenando = false, tFin = 0;
  const punto = (kp, n) => {
    const [a, b] = IDX[n];
    const q = (j) => { const p = kp[j]; return p && esNum(p[0]) && esNum(p[1]) && (p[2] == null || p[2] >= VISIBLE_MIN) ? p : null; };
    const pa = q(a), pb = q(b);
    // (de lado se ve uno; si se ven los dos, el centro: así no salta de uno a otro)
    if (pa && pb && Math.abs(pa[1] - pb[1]) < 0.08) return [(pa[0] + pb[0]) / 2, (pa[1] + pb[1]) / 2];
    return (de > iz ? pb || pa : pa || pb) || null;
  };
  const elegido = () => {
    if (manosQuietas || suelo || bisagra) return 'hombro';
    if (deBrazo && tr.brazo.length >= VISTO * tr.muneca.length) return 'brazo';
    if (regla.punto) return regla.punto;
    let mejor = null, rango = 0;
    for (const c of CANDIDATOS) { const ys = tr[c].map((p) => p[2]); if (ys.length < total * 0.5) continue; const r = Math.max(...ys) - Math.min(...ys); if (r > rango) { rango = r; mejor = c; } }
    return mejor;
  };
  // Las repeticiones de lo que hay: las del detector, sin las que recorren mucho menos que las demás (colocarse, soltar la barra)
  // (tt: el trozo en el que se buscan; de: la trayectoria entera a la que pertenece)
  const medir = (tt, de = tt) => {
    const yEn = (s) => { let m = de[0]; for (const x of de) if (Math.abs(x[0] - s) < Math.abs(m[0] - s)) m = x; return m[2]; };
    const x = repeticiones(tt, { sigma: 1 }).map((r) => ({ t: r.t, rom: yEn(r.t[1]) - yEn(r.t[2]), arriba: yEn(r.t[2]), de })).filter((r) => r.rom > 0);
    const med = mediana(x.map((r) => r.rom));
    return x.filter((r) => r.rom >= 0.5 * med);
  };
  // ¿ha vuelto a bajar después? El momento en que ya está abajo (casi todo lo que baja), o null
  const bajada = (r) => {
    let m = r.arriba;
    for (const x of r.de) if (x[0] > r.t[2] && x[2] > m) m = x[2];
    if (m - r.arriba < VUELVE * r.rom) return null;
    return r.de.find((x) => x[0] > r.t[2] && x[2] >= r.arriba + 0.9 * (m - r.arriba))?.[0] ?? null;
  };
  // ¿ha llegado arriba la última? Ha recorrido casi lo de las demás o se ha parado
  const arriba = (l) => {
    const z = l.at(-1), t = z.de, ahora = t.at(-1);
    if (ahora[0] - z.t[2] >= 0.12) return true;
    const antes = mediana(l.slice(0, -1).map((r) => r.rom));
    const k = t.length - 1, v = k >= 2 ? Math.abs(t[k][2] - t[k - 2][2]) / Math.max(0.01, t[k][0] - t[k - 2][0]) : 1;
    return antes ? z.rom >= 0.82 * antes : v < 0.35 * (z.rom / Math.max(0.2, z.t[2] - z.t[1]));
  };
  // sin las del principio y las del final en las que las manos van al suelo (coger y dejar el peso)
  const sinCoger = (l) => {
    if (!coge || l.length < COGE_MIN || !troncos.length) return l;
    // (lo que mide de pie: al doblarse se ve más bajo; y tumbado, que no tiene altura, lo que mide de largo)
    const tronco = Math.max(troncos.map((x) => x[0]).sort((x, y) => x - y)[Math.floor(troncos.length * 0.9)], mediana(troncos.map((x) => x[1])));
    const m = l.map((r) => manos.reduce((z, x) => (x[0] >= r.t[0] - 0.2 && x[0] <= r.t[2] && (!z || x[1] > z[1]) ? x : z), null));
    const med = mediana(m.map((x) => x?.[1]));
    // (zancadas) lo alto que se ve el tronco abajo del todo, comparado con lo normal en la serie
    const alto = regla.patron !== 'unilateral' ? [] : l.map((r) => mediana(troncos.filter((x) => Math.abs(x[2] - r.t[1]) <= 0.3).map((x) => x[0]))), altoMed = mediana(alto);
    const suelta = m.map((x, i) => !!x && x[2] != null && x[1] >= x[2] && (x[1] - med > COGE_MANOS * tronco || (alto[i] != null && alto[i] < COGE_TRONCO * altoMed)));
    let a = 0, b = l.length;
    while (a < b && suelta[a]) a++;
    while (b > a && suelta[b - 1]) b--;
    return l.slice(a, b);
  };
  const reps = (enVivo) => {
    const p = elegido();
    if (!p) return [];
    const t = tr[p];
    if (t.length < 6) return [];
    let l = medir(t);
    if (porManos && (p === 'muneca' || p === 'brazo')) {
      // cada muñeca por su lado: si lo que hace una no coincide en el tiempo con lo que hace la otra, es un ejercicio alterno
      // (las dos se tienen que ver casi todo el rato, hacer más o menos las mismas, con un recorrido parecido, y turnarse)
      const [a, b] = lados.map((x) => (x.length >= 6 && x.length >= ALTERNO_VISTA * total ? medir(x).map((r) => ({ ...r, lado: x })) : []));
      const [mas, menos] = a.length >= b.length ? [a, b] : [b, a];
      const aparte = menos.filter((r) => !mas.some((q) => solapan(q, r)));
      if (mas.length >= 2 && aparte.length >= 2 && aparte.length >= ALTERNO_MIN * mas.length) {
        const junto = [...mas, ...aparte].sort((x, y) => x.t[2] - y.t[2]);
        const turnos = junto.slice(1).filter((r, i) => r.lado !== junto[i].lado).length / (junto.length - 1);
        const ra = mediana(mas.map((r) => r.rom)), rb = mediana(aparte.map((r) => r.rom));
        if (turnos >= ALTERNO_TURNOS && Math.min(ra, rb) >= ALTERNO_ROM * Math.max(ra, rb)) l = junto;
      }
    }
    if (experimental && l.length <= 2) {
      // casi nada en todo lo grabado: ¿hay una serie dentro de una postura? (sin lo que recorre mucho más que las demás: levantarse)
      let mejor = null;
      for (const z of posturas(t)) {
        const x = medir(z, t), med = mediana(x.map((r) => r.rom));
        const y = x.filter((r) => r.rom <= 1.6 * med);
        if (y.length >= POSTURA_REPS && med >= POSTURA_ROM && (!mejor || y.length > mejor.length)) mejor = y;
      }
      if (mejor) l = mejor;
    }
    if (suelo && l.length >= SERIE_MIN) {
      const paso = mediana(l.slice(1).map((r, i) => r.t[2] - l[i].t[2])), q = [];
      for (const r of l) { const z = q.at(-1); if (!z || r.t[2] - z.t[2] >= JUNTAS * paso) q.push(r); else if (r.rom > z.rom) q[q.length - 1] = r; }
      l = q;
    }
    l = sinCoger(l);
    // (al parar, si solo hay una se queda: quien suelta la barra desde arriba no la baja)
    if (suelo && regla.clave !== 'rumano') return l.length && (enVivo || l.length > 1) && !bajada(l.at(-1)) ? l.slice(0, -1) : l;
    // la última, solo cuando ha llegado arriba (mientras se graba; con finCompleto, también al parar)
    // (al parar, solo si la grabación acaba ahí de verdad: si lo que pasa es que el punto dejó de verse, no se sabe y se queda)
    if ((enVivo || (finCompleto && tFin - l.at(-1)?.de.at(-1)[0] < 0.25)) && l.length && !arriba(l)) l = l.slice(0, -1);
    return l;
  };
  return {
    poner(t, kp) {
      total++; tFin = t;
      if (Array.isArray(kp) && kp.length >= 33) {
        vistos++;
        for (const n of ['hombro', 'cadera', 'rodilla']) { iz += kp[IDX[n][0]]?.[2] || 0; de += kp[IDX[n][1]]?.[2] || 0; }
        if (coge) {
          const ve = (n, k) => IDX[n].map((j) => (kp[j] && (kp[j][2] == null || kp[j][2] >= VISIBLE_MIN) ? kp[j][k] : null)).filter(esNum);
          const mu = ve('muneca', 1), ro = ve('rodilla', 1), al = [0, 1].map((k) => { const a = mediana(ve('hombro', k)), b = mediana(ve('cadera', k)); return a == null || b == null ? null : Math.abs(a - b); });
          if (mu.length) manos.push([t, Math.max(...mu), ro.length ? Math.max(...ro) : null]);
          if (al[0] != null && al[1] != null) troncos.push([al[1], Math.hypot(...al), t]);
        }
        const v = {};
        for (const c of CANDIDATOS) { const p = v[c] = punto(kp, c); if (p) tr[c].push([t, p[0], p[1]]); }
        const h = deBrazo ? v.hombro : null;
        if (h && v.muneca) tr.brazo.push([t, v.muneca[0], 0.5 + v.muneca[1] - h[1]]);
        if (porManos && (h || !deBrazo)) IDX.muneca.forEach((j, k) => { const q = kp[j]; if (q && esNum(q[0]) && esNum(q[1]) && (q[2] == null || q[2] >= VISIBLE_MIN)) lados[k].push([t, q[0], h ? 0.5 + q[1] - h[1] : q[1]]); });
      }
      // (no baja a la vista por un fotograma malo: solo si el detector lo dice dos veces seguidas)
      const l = reps(true);
      let n = l.length;
      if (esperarSerie && !ensenando) {
        // nada en pantalla hasta que haya dos seguidas parecidas: la primera sola puede ser colocarse
        const [y, z] = l.slice(-2);
        ensenando = !!z && Math.min(y.rom, z.rom) >= SEGUIDAS_ROM * Math.max(y.rom, z.rom);
        if (!ensenando) n = 0;
      }
      const x = n >= ultimo.n ? n : ultimo.duda === n ? n : ultimo.n;
      ultimo = { n: x, duda: n < ultimo.n ? n : null, listo: vistos >= 3 };
      return { n: ultimo.n, listo: ultimo.listo };
    },
    // Al parar: { n, reps: [[empieza, abajo, arriba]], recorte: { desde, hasta } | null }. duracion: la del vídeo (s)
    acabar(duracion = null) {
      const l = reps(false);
      if (!l.length) return { n: 0, reps: [], recorte: null };
      const fin = esNum(duracion) ? duracion : Infinity;
      const desde = Math.max(0, Math.min(l[0].t[0], l[0].t[1] - 0.3) - 1.5), hasta = Math.min(fin, Math.max(l.at(-1).t[2], (suelo && bajada(l.at(-1))) || 0) + 1.5);
      // (si solo se quitaría un par de segundos, no merece la pena recortar)
      const quita = desde + (esNum(duracion) ? duracion - hasta : 0);
      return { n: l.length, reps: l.map((r) => r.t.map((x) => Math.round(x * 100) / 100)), recorte: quita >= 2 && hasta - desde >= 2 ? { desde: Math.round(desde * 10) / 10, hasta: Math.round(hasta * 10) / 10 } : null };
    },
  };
}
