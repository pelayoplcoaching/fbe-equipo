// (salud 1) Las piezas con las que se ve Salud del iPhone en toda la app, iguales en todas partes: el icono de cada dato,
// la minigráfica de los últimos días (con su banda habitual detrás y los días sin dato como hueco discontinuo), el medidor
// de media luna de «Cómo llegas hoy» y la gráfica por semanas o por meses (tocar un punto lee ese día; «Ver como tabla»
// para quien no puede verla). Cada dato tiene su color (tokens --salud-* en salud.css). Va en los trozos que lo usan.
import { useState } from 'preact/hooks';
import { P } from './comunes.jsx';
import { vibrar } from './hapticos.js';
import { datoSalud, cifraSalud, lecturaSalud, escalaMini } from '../logica/salud-vista.js';

// El color de cada dato, como variable del elemento (--sc): así no hace falta ninguna regla general en los estilos
export const scSalud = (c) => (c ? `--sc:var(--salud-${c})` : undefined);

// El corazón y la onda no están en los iconos comunes (no hace falta cargarlos al abrir la app): van aquí
const RUTA = {
  corazon: 'M12 20s-7.5-4.6-7.5-10.3A4.2 4.2 0 0 1 12 7.3a4.2 4.2 0 0 1 7.5 2.4C19.5 15.4 12 20 12 20z',
  onda: 'M3 12h3l2-5 3 10 3-8 2 3h5',
};
export function IcoSalud({ k, clase = '' }) {
  const d = datoSalud(k);
  const ruta = RUTA[d?.icono] || P[d?.icono] || P.pasos;
  return (
    <svg class={`sld-ico ${clase}`} style={scSalud(d?.color)} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d={ruta} />
    </svg>
  );
}

// Tramos con dato seguidos (la línea) y los huecos entre ellos (discontinua)
function tramos(pts) {
  const llenos = [], huecos = [];
  let actual = [], previo = null;
  pts.forEach((p) => {
    if (p) {
      if (!actual.length && previo) huecos.push([previo, p]);
      actual.push(p);
    } else if (actual.length) { previo = actual[actual.length - 1]; llenos.push(actual); actual = []; }
  });
  if (actual.length) llenos.push(actual);
  return { llenos, huecos };
}
// Un punto que no se deforma aunque el dibujo se estire (preserveAspectRatio="none"): una línea de largo cero con la
// punta redonda y el trazo sin escalar
function Punto({ x, y, clase = 'sld-punto' }) {
  return <line class={clase} x1={x} y1={y} x2={x} y2={y} />;
}
const linea = (pts) => pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');

// La cifra de un dato con su unidad pequeña («7 h 32 min», «54 lpm»)
export function CifraSalud({ k, v, clase = '' }) {
  const d = datoSalud(k);
  return <span class={`sld-cifra num ${clase}`}>{cifraSalud(k, v)}{v != null && d?.unidad && k !== 'pasos' && <span class="sld-u"> {d.unidad}</span>}</span>;
}

// Una tarjeta de dato (la ficha del coach y el informe para el médico): nombre, cifra, una nota y su minigráfica
export function TarjetaSalud({ k, v, nota = null, serie = null, base = null }) {
  const d = datoSalud(k);
  return (
    <div class="sld-tarjeta" style={scSalud(d?.color)}>
      <dt><IcoSalud k={k} />{d?.nombre}</dt>
      <dd><CifraSalud k={k} v={v} />{nota}</dd>
      {serie && <MiniSalud k={k} serie={serie} base={base} />}
    </div>
  );
}

// La minigráfica de los últimos días: banda habitual detrás, la línea, los huecos discontinuos y el último punto marcado
export function MiniSalud({ k, serie = [], base = null, alto = 32 }) {
  const esc = escalaMini(serie, { bajo: base?.bajo ?? null, alto: base?.alto ?? null });
  const d = datoSalud(k);
  if (!esc) return <svg class="sld-mini sld-mini-vacia" style={scSalud(d?.color)} viewBox={`0 0 100 ${alto}`} preserveAspectRatio="none" aria-hidden="true"><line x1="0" x2="100" y1={alto / 2} y2={alto / 2} class="sld-hueco" /></svg>;
  const Y = (v) => 3 + (esc.y(v) / 100) * (alto - 6);
  const n = serie.length;
  const pts = serie.map((x, i) => (x.v == null ? null : [n === 1 ? 50 : 2 + (i / (n - 1)) * 96, Y(x.v)]));
  const { llenos, huecos } = tramos(pts);
  const ultimo = [...pts].reverse().find(Boolean);
  return (
    <svg class="sld-mini" style={scSalud(d?.color)} viewBox={`0 0 100 ${alto}`} preserveAspectRatio="none" aria-hidden="true">
      {base && <rect class="sld-banda" x="0" width="100" y={Math.min(Y(base.alto), Y(base.bajo))} height={Math.max(1, Math.abs(Y(base.bajo) - Y(base.alto)))} />}
      {huecos.map(([a, b], i) => <line key={`h${i}`} class="sld-hueco" x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} />)}
      {llenos.map((t, i) => (t.length > 1 ? <polyline key={`l${i}`} class="sld-linea" points={linea(t)} /> : <Punto key={`p${i}`} x={t[0][0]} y={t[0][1]} />))}
      {ultimo && <><Punto x={ultimo[0]} y={ultimo[1]} clase="sld-ultimo-aro" /><Punto x={ultimo[0]} y={ultimo[1]} clase="sld-ultimo" /></>}
    </svg>
  );
}

// El medidor de media luna: el arco de su escala, su banda habitual en suave y la aguja en el dato de hoy
const ARCO = (a0, a1, r = 40) => {
  const pt = (a) => [50 + r * Math.cos(Math.PI - a * Math.PI), 50 - r * Math.sin(Math.PI - a * Math.PI)];
  const [x0, y0] = pt(a0), [x1, y1] = pt(a1);
  return `M${x0.toFixed(2)} ${y0.toFixed(2)} A${r} ${r} 0 0 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
};
export function MedidorLuna({ k, dato, titulo }) {
  const d = datoSalud(k);
  if (!dato) return null;
  const v = dato.v;
  // La escala: el sueño, de 4 a 10 horas (la banda, 7 o más, como siempre); la HRV y el pulso, su banda en el centro
  let lo, hi, bLo = null, bHi = null;
  if (k === 'sueno_min') { lo = 240; hi = 600; bLo = 420; bHi = 600; }
  else if (dato.base) { const w = Math.max(1, dato.base.alto - dato.base.bajo); lo = dato.base.bajo - w; hi = dato.base.alto + w; bLo = dato.base.bajo; bHi = dato.base.alto; }
  else { lo = v * 0.6; hi = v * 1.4; }
  const f = (x) => Math.max(0, Math.min(1, (x - lo) / (hi - lo)));
  const a = f(v);
  const ang = Math.PI - a * Math.PI;
  const [ax, ay] = [50 + 33 * Math.cos(ang), 50 - 33 * Math.sin(ang)];
  const estado = dato.estado || 'media';
  return (
    <figure class="sld-luna" style={scSalud(d?.color)} data-estado={estado}>
      <svg viewBox="0 0 100 56" role="img" aria-label={`${titulo || d?.corto}: ${lecturaSalud(k, v)}${dato.cual === 'ayer' ? ', de ayer' : ''}`}>
        <path class="sld-luna-fondo" d={ARCO(0, 1)} />
        {bLo != null && <path class="sld-luna-banda" d={ARCO(f(bLo), f(bHi))} />}
        <path class="sld-luna-valor" d={ARCO(0, Math.max(0.005, a))} />
        <line class="sld-luna-aguja" x1="50" y1="50" x2={ax.toFixed(2)} y2={ay.toFixed(2)} />
        <circle class="sld-luna-eje" cx="50" cy="50" r="3" />
      </svg>
      <figcaption>
        <span class="sld-luna-t"><IcoSalud k={k} />{titulo || d?.corto}</span>
        <b class="num">{cifraSalud(k, v)}{d?.unidad && k !== 'pasos' && <span class="sld-u"> {d.unidad}</span>}</b>
        {dato.cual === 'ayer' && <span class="mini terciario">de ayer</span>}
      </figcaption>
    </figure>
  );
}

const MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const etiqueta = (p) => (p.mes ? MES[Number(p.mes.slice(5, 7)) - 1] : `${Number(p.lunes.slice(8, 10))} ${MES[Number(p.lunes.slice(5, 7)) - 1]}`);
const etiquetaLarga = (p) => (p.mes ? `${MES[Number(p.mes.slice(5, 7)) - 1]} de ${p.mes.slice(0, 4)}` : `semana del ${Number(p.lunes.slice(8, 10))} de ${MES[Number(p.lunes.slice(5, 7)) - 1]}`);

// La gráfica por semanas o meses: barras (sueño y pasos) o línea con puntos (pulso y HRV), su banda detrás. Cada punto es
// un botón: tocarlo lo lee abajo (con una vibración suave). «Ver como tabla», para quien no puede ver la gráfica.
export function GraficaSalud({ k, puntos = [], base = null, titulo }) {
  const d = datoSalud(k);
  const [sel, setSel] = useState(null);
  const [tabla, setTabla] = useState(false);
  const vs = puntos.map((p) => p.v).filter((v) => v != null);
  if (!vs.length) return null;
  const barras = k === 'sueno_min' || k === 'pasos';
  let lo = barras ? 0 : Math.min(...vs, ...(base ? [base.bajo] : [])), hi = Math.max(...vs, ...(base ? [base.alto] : []));
  if (!barras) { const m = (hi - lo) * 0.15 || 1; lo -= m; hi += m; } else hi *= 1.08;
  const W = 100, H = 54, n = puntos.length, paso = W / n;
  const X = (i) => paso * i + paso / 2, Y = (v) => H - ((v - lo) / (hi - lo)) * H;
  const pts = puntos.map((p, i) => (p.v == null ? null : [X(i), Y(p.v)]));
  const { llenos, huecos } = tramos(pts);
  const elegido = sel != null ? puntos[sel] : [...puntos].reverse().find((p) => p.v != null);
  const leer = (i) => { setSel(i); vibrar('elegir'); };
  return (
    <div class="sld-graf" style={scSalud(d?.color)} data-barras={barras ? '' : undefined}>
      <div class="sld-graf-cab">
        <span class="sld-graf-t"><IcoSalud k={k} />{titulo || d?.nombre}</span>
        <span class="sld-graf-lectura" aria-live="polite">
          {elegido && <><b class="num">{cifraSalud(k, elegido.v)}{d?.unidad && k !== 'pasos' && <span class="sld-u"> {d.unidad}</span>}</b><span class="mini terciario"> · {etiquetaLarga(elegido)}</span></>}
        </span>
      </div>
      {!tabla ? (
        <div class="sld-graf-lienzo">
          <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true">
            {base && <rect class="sld-banda" x="0" width={W} y={Math.min(Y(base.alto), Y(base.bajo))} height={Math.max(0.5, Math.abs(Y(base.bajo) - Y(base.alto)))} />}
            {barras ? puntos.map((p, i) => (p.v == null ? <line key={i} class="sld-hueco" x1={X(i) - paso * 0.3} x2={X(i) + paso * 0.3} y1={H - 0.5} y2={H - 0.5} />
              : <rect key={i} class="sld-barra" data-sel={i === sel ? '' : undefined} x={X(i) - paso * 0.32} width={paso * 0.64} y={Y(p.v)} height={Math.max(0.6, H - Y(p.v))} rx="1" />))
              : (
                <>
                  {huecos.map(([a, b], i) => <line key={`h${i}`} class="sld-hueco" x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} />)}
                  {llenos.map((t, i) => (t.length > 1 ? <polyline key={`l${i}`} class="sld-linea" points={linea(t)} /> : null))}
                  {pts.map((p, i) => (p ? <Punto key={`c${i}`} x={p[0]} y={p[1]} clase={i === sel ? 'sld-punto sld-punto-sel' : 'sld-punto'} /> : null))}
                </>
              )}
          </svg>
          <div class="sld-graf-botones" style={`--n:${n}`}>
            {puntos.map((p, i) => (
              <button key={i} type="button" class="sld-graf-b" disabled={p.v == null} aria-pressed={i === sel ? 'true' : 'false'}
                aria-label={`${etiquetaLarga(p)}: ${p.v == null ? 'sin datos' : lecturaSalud(k, p.v)}`} onClick={() => leer(i)} />
            ))}
          </div>
          <div class="sld-graf-ejes mini terciario" aria-hidden="true" style={`--n:${n}`}>
            {puntos.map((p, i) => <span key={i}>{n <= 6 || i % 2 === (n - 1) % 2 ? etiqueta(p) : ''}</span>)}
          </div>
        </div>
      ) : (
        <div class="tabla-salud-caja">
          <table class="tabla-salud num">
            <thead><tr><th scope="col">{puntos[0]?.mes ? 'Mes' : 'Semana'}</th><th scope="col">{d?.corto}{d?.unidad && k !== 'pasos' ? ` (${d.unidad})` : ''}</th></tr></thead>
            <tbody>{[...puntos].reverse().map((p) => <tr key={p.mes || p.lunes}><th scope="row">{etiquetaLarga(p)}</th><td>{cifraSalud(k, p.v)}</td></tr>)}</tbody>
          </table>
        </div>
      )}
      <button type="button" class="btn-texto sld-graf-tabla" aria-pressed={tabla ? 'true' : 'false'} onClick={() => setTabla(!tabla)}>{tabla ? 'Ver la gráfica' : 'Ver como tabla'}</button>
    </div>
  );
}
