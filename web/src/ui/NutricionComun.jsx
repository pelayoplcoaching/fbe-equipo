// Piezas de nutrición que comparten el atleta y el coach: el plan en una tarjeta, las barras de macros y la
// gráfica de lo comido cada día frente a lo que tocaba.
import { useId, useState } from 'preact/hooks';
import { vibrar } from './hapticos.js';
import { useAncho, Icono, DegradadoAro, useRaspado, CajaGrafica } from './comunes.jsx';
import { fmtCorta, fmtConDia, diasEntre } from '../logica/fechas.js';
import { NOMBRE_FASE, fmtKcal, kcalMediaPlan } from '../logica/nutricion.js';
import { macrosDia } from '../logica/diseno.js';
import { num } from '../logica/calculos.js';

// v0.50: los macros con sus propios colores (--macro-*): al menos 3:1 sobre el fondo en todos los temas, distintos de tono
// entre sí y siempre con su nombre
export const COLOR_MACRO = { kcal: 'var(--morado)', proteina: 'var(--macro-proteina)', carbos: 'var(--macro-carbos)', grasa: 'var(--macro-grasa)' };
export const NOMBRE_ESTADO_DIA = { si: 'en objetivo', casi: 'cerca', no: 'lejos del objetivo', en_curso: 'en curso', incompleto: 'a medias (no cuenta)', dato: 'apuntado', sin_dato: 'sin apuntar' };

// «−0,5 % a la semana»
export const textoRitmoCorto = (r) => (r == null ? null : Number(r) === 0 ? 'mantener el peso' : `${Number(r) > 0 ? '+' : '−'}${num(Math.abs(Number(r)), 2)} % a la semana`);

// Resumen del plan en una línea: «1895 kcal (descanso 1695) · P 125 · H 225 · G 55»
export function textoPlan(plan) {
  if (!plan) return 'Sin plan';
  if (plan.modo === 'sin_contar') return 'Sin contar: con pautas';
  const partes = [`${fmtKcal(plan.kcal)} kcal${plan.kcal_descanso != null ? ` (descanso ${fmtKcal(plan.kcal_descanso)})` : ''}`, `proteína ${plan.proteina_g} g`];
  if (plan.modo === 'macros') partes.push(`hidratos ${plan.carbos_g}${plan.carbos_descanso_g != null && plan.carbos_descanso_g !== plan.carbos_g ? `/${plan.carbos_descanso_g}` : ''} g`, `grasa ${plan.grasa_g}${plan.grasa_descanso_g != null && plan.grasa_descanso_g !== plan.grasa_g ? `/${plan.grasa_descanso_g}` : ''} g`);
  return partes.join(', ');
}

// Barra de un macro: lo comido frente al objetivo
export function BarraMacro({ nombre, valor, objetivo, color, unidad = 'g' }) {
  const frac = objetivo ? Math.max(0, Math.min(1, (Number(valor) || 0) / objetivo)) : 0;
  return (
    <div class="barra-macro" style={{ '--c': color }}>
      <span class="separa"><span class="peq">{nombre}</span><span class="num peq"><b>{valor == null ? '—' : num(valor, 0)}</b><span class="terciario"> / {num(objetivo, 0)} {unidad}</span></span></span>
      <span class="barra" role="img" aria-label={`${nombre}: ${valor == null ? 'sin apuntar' : `${num(valor, 0)} de ${num(objetivo, 0)} ${unidad}`}`}><i style={{ width: `${frac * 100}%` }} /></span>
    </div>
  );
}

// Un día de nutrición (v0.50): la barra de kcal (comido, objetivo y lo que queda o lo que se ha pasado) y un anillo por
// macro con su valor y su objetivo. Cada cifra va escrita: el color ayuda, pero no es lo único que lo dice.
// reg: lo apuntado ese día; obj: su objetivo (objetivoDelDia). Lo usan Hoy del atleta, su menú y la ficha del coach.
export function MacrosDia({ reg, obj, titulo = null, envolver = null, gira = false }) {
  // (belleza 578) en el menú de Comidas, los tres medidores se giran: un toque pasa de lo que llevas a lo que te queda
  // (cuántas veces se han girado: impar, lo que queda; y desde la primera, la cifra entra con su salto)
  const [giros, setGiros] = useState(0);
  const m = macrosDia(reg, obj);
  if (!m) return null;
  const k = m.kcal;
  const escala = Math.max(k.objetivo, k.valor || 0);
  const comido = k.valor == null ? 0 : (k.valor / escala) * 100;
  const marca = (k.objetivo / escala) * 100;
  const texto = k.valor == null ? `Kcal: sin apuntar, objetivo ${fmtKcal(k.objetivo)}`
    : `Kcal: ${fmtKcal(k.valor)} de ${fmtKcal(k.objetivo)}, ${k.quedan >= 0 ? `quedan ${fmtKcal(k.quedan)}` : `${fmtKcal(-k.quedan)} de más`}`;
  return (
    <div class="macros-dia">
      {titulo && <span class="mini terciario">{titulo}</span>}
      <div class={`kcal-dia ${k.estado}`}>
        <div class="kcal-dia-cifras num">
          <span><b>{k.valor == null ? '—' : fmtKcal(k.valor)}</b><span class="mini terciario"> kcal hoy</span></span>
          <span class="kcal-dia-quedan"><b>{k.valor == null ? fmtKcal(k.objetivo) : fmtKcal(Math.abs(k.quedan))}</b><span class="mini"> {k.valor == null ? 'por comer' : k.quedan >= 0 ? 'quedan' : 'de más'}</span></span>
        </div>
        {/* (belleza 577) en el menú de Comidas, la barra se abre por comidas: la envuelve quien la usa (ComidasComun) */}
        {(envolver || ((x) => x))(
          <span class="kcal-barra" role="img" aria-label={texto}>
            <i class="kcal-comido" style={{ width: `${Math.min(100, comido)}%` }} />
            {k.valor != null && k.valor > k.objetivo && <i class="kcal-exceso" style={{ left: `${marca}%`, width: `${Math.max(0, comido - marca)}%` }} />}
            <span class="kcal-objetivo" style={{ left: `${marca}%` }} />
          </span>, { escala, texto })}
        <span class="mini terciario num kcal-dia-obj">Objetivo {fmtKcal(k.objetivo)} kcal</span>
      </div>
      {m.macros.length > 0 && (
        <ul class="anillos-macro">
          {m.macros.map((x) => <AnilloMacro key={x.id} x={x} resto={gira && giros % 2 === 1} girado={giros > 0} alGirar={gira ? () => { vibrar('elegir'); setGiros((n) => n + 1); } : null} />)}
        </ul>
      )}
    </div>
  );
}

// (belleza 187) el vaso de la proteína: un poco más ancho arriba, con el fondo redondeado
const VASO = 'M15 8 H49 L44.5 54 Q44 58 40 58 H24 Q20 58 19.5 54 Z';
// el líquido hasta su nivel (f, de 0 a 1), con las paredes del vaso
const liquido = (f) => { const y = 58 - 50 * f, l = 15 + ((Math.min(54, y) - 8) / 46) * 4.5; return `M${l} ${y} H${64 - l} L44.5 54 Q44 58 40 58 H24 Q20 58 19.5 54 Z`; };
function AnilloMacro({ x, resto = false, girado = false, alGirar = null }) {
  const R = 26, C = 2 * Math.PI * R;
  const f = Math.min(1, x.frac);
  const deg = `aro-${useId()}`;
  // (578) lo que queda hasta el objetivo (o lo que sobra), con las palabras de la barra de kcal: «quedan» y «de más»
  // (con las dos cifras ya redondeadas, como se ven: 236 de 225 son 11 de más, no 10)
  const dif = x.valor == null ? null : Math.round(x.objetivo) - Math.round(x.valor);
  const ver = resto && dif != null;
  const dentro = (
    <>
      <span class="anillo-macro-dibujo" role="img" aria-label={`${x.nombre}: ${x.valor == null ? 'sin apuntar' : ver ? (dif >= 0 ? `quedan ${num(dif, 0)} g` : `${num(-dif, 0)} g de más`) : `${num(x.valor, 0)} de ${num(x.objetivo, 0)} g`}`}>
        {x.id === 'proteina' ? (
          // (belleza 187) la proteína, como un vaso que se llena: el líquido en un tinte de su color, con su filo (el dibujo
          // lleva su estilo dentro: en la hoja de estilos pesaría al abrir)
          <svg viewBox="0 0 64 64" aria-hidden="true" class="amb-vaso">
            {x.valor != null && f > 0 && <path d={liquido(f)} style="fill:color-mix(in srgb, var(--c) 30%, transparent);stroke:var(--c);stroke-width:2.5" />}
            <path d={VASO} style="fill:none;stroke:var(--c);stroke-opacity:.45;stroke-width:2.5" />
          </svg>
        ) : (
          <svg viewBox="0 0 64 64" aria-hidden="true">
            <DegradadoAro id={deg} gira />
            <circle class="carril" cx="32" cy="32" r={R} />
            {x.valor != null && f > 0 && <circle class="lleno" style={{ stroke: `url(#${deg})` }} cx="32" cy="32" r={R} stroke-dasharray={C} stroke-dashoffset={C * (1 - f)} transform="rotate(-90 32 32)" />}
          </svg>
        )}
        <span class={`anillo-macro-v num${girado ? ' kd-cambia' : ''}`} key={ver ? 'r' : 'v'} aria-hidden="true">{x.valor == null ? '—' : ver ? num(Math.abs(dif), 0) : num(x.valor, 0)}</span>
      </span>
      <span class="anillo-macro-nombre" aria-hidden="true">{x.nombre}</span>
      <span class="anillo-macro-obj num" aria-hidden="true">{ver ? (dif >= 0 ? 'g quedan' : 'g de más') : `de ${num(x.objetivo, 0)} g`}</span>
    </>
  );
  return (
    <li class={`anillo-macro m-${x.id} ${x.estado}`}>
      {alGirar ? <button type="button" class="kd-gira" aria-pressed={resto ? 'true' : 'false'} onClick={alGirar}>{dentro}</button> : dentro}
    </li>
  );
}

// El plan en una tarjeta (lo que ve el atleta y la cabecera del coach)
export function TarjetaPlan({ plan, siguiente = null, diasEntreno = 4, acciones = null }) {
  if (!plan && !siguiente) return null;
  const p = plan || siguiente;
  const cifras = p.modo !== 'sin_contar';
  return (
    <div class="panel panel-pad pila tarjeta-plan" data-fase={p.fase || undefined}>
      <div class="separa">
        <span class="pila-xs">
          <strong>{NOMBRE_FASE[p.fase] || 'Plan'}{p.ritmo_pct != null ? `: ${textoRitmoCorto(p.ritmo_pct)}` : ''}</strong>
          <span class="mini terciario">{plan ? `Desde el ${fmtConDia(plan.desde)}` : `Empieza el ${fmtConDia(siguiente.desde)}`}</span>
        </span>
        {acciones}
      </div>
      {cifras && (
        <dl class="cifras-plan num">
          <div data-m="kcal"><dt>Kcal{p.kcal_descanso != null ? ', entreno' : ''}</dt><dd>{fmtKcal(p.kcal)}</dd></div>
          {p.kcal_descanso != null && <div data-m="descanso"><dt>Kcal, descanso</dt><dd>{fmtKcal(p.kcal_descanso)}</dd></div>}
          <div data-m="proteina"><dt>Proteína</dt><dd>{p.proteina_g} g</dd></div>
          {p.modo === 'macros' && <div data-m="carbos"><dt>Hidratos</dt><dd>{p.carbos_g}{p.carbos_descanso_g != null && p.carbos_descanso_g !== p.carbos_g ? ` / ${p.carbos_descanso_g}` : ''} g</dd></div>}
          {p.modo === 'macros' && <div data-m="grasa"><dt>Grasa</dt><dd>{p.grasa_g}{p.grasa_descanso_g != null && p.grasa_descanso_g !== p.grasa_g ? ` / ${p.grasa_descanso_g}` : ''} g</dd></div>}
          {p.fibra_g != null && <div data-m="fibra"><dt>Fibra</dt><dd>{p.fibra_g} g</dd></div>}
        </dl>
      )}
      {cifras && p.kcal_descanso != null && <p class="mini terciario">De media, unas {fmtKcal(kcalMediaPlan(p, diasEntreno))} kcal al día con {diasEntreno} {diasEntreno === 1 ? 'día' : 'días'} de entreno a la semana.</p>}
      {plan?.motivo && <p class="peq nota"><Icono n="mensaje" /> {plan.motivo}</p>}
      {siguiente && plan && <p class="peq aviso-plan"><Icono n="calendario" /> Desde el {fmtConDia(siguiente.desde)}: {textoPlan(siguiente)}{siguiente.motivo ? `. ${siguiente.motivo}` : ''}</p>}
    </div>
  );
}

// Lo comido cada día (barras, con el color de cómo fue) frente a lo que tocaba (raya). dias: [{ iso, kcal, objetivo, estado }]
// (v0.204) La proteína de cada día, a la vista: una barra por día con la franja de su objetivo detrás (del 90 % del
// objetivo, lo que ya cuenta como cumplido, hasta el objetivo). dias: [{ iso, prot, objetivo, estado }]
export function GraficaProteina({ dias, alto = 120 }) {
  const [W, ref] = useAncho();
  const n = dias?.length || 0;
  const H = alto, izq = 34, der = 8, arr = 8, abj = 20;
  const valores = (dias || []).flatMap((d) => [d.prot, d.objetivo]).filter((v) => v != null);
  const hi = Math.max(1, ...valores) * 1.1, lo = 0;
  const ancho = (W - izq - der) / Math.max(1, n);
  const X = (i) => izq + i * ancho;
  const Y = (v) => arr + (1 - (v - lo) / (hi - lo)) * (H - arr - abj);
  const xs = (dias || []).map((_, i) => X(i) + ancho / 2);
  const raspado = useRaspado(n, xs);
  if (!n || !dias.some((d) => d.prot != null)) return null;
  // hoy, aún en curso: sin color de cumplido (como la barra de las calorías)
  const tono = (d) => (d.prot == null || !d.objetivo ? '' : d.prot >= d.objetivo * 0.9 ? 'si' : d.estado === 'en_curso' ? 'curso' : d.prot >= d.objetivo * 0.75 ? 'casi' : 'no');
  const conDato = dias.filter((d) => d.prot != null && d.estado !== 'en_curso' && d.estado !== 'incompleto');
  const media = conDato.length ? Math.round(conDato.reduce((t, d) => t + d.prot, 0) / conDato.length) : null;
  const enFranja = dias.filter((d) => tono(d) === 'si').length;
  const textoDia = (i) => { const d = dias[i]; return d.prot == null ? `${fmtConDia(d.iso)}: proteína sin apuntar` : `${fmtConDia(d.iso)}: ${d.prot} g de proteína${d.objetivo ? ` de ${d.objetivo} g` : ''}`; };
  const resumen = `Proteína de cada día: ${dias.filter((d) => d.prot != null).length} días apuntados${media != null ? `, media ${media} g` : ''}; ${enFranja} en la franja de su objetivo (del 90 % en adelante)`;
  const sel = raspado.sel;
  // la franja del objetivo, por tramos de días con el mismo objetivo
  const tramos = [];
  dias.forEach((d, i) => { const u = tramos[tramos.length - 1]; if (d.objetivo && u && u.obj === d.objetivo && u.fin === i - 1) u.fin = i; else if (d.objetivo) tramos.push({ obj: d.objetivo, ini: i, fin: i }); });
  const etiquetasX = [0, Math.floor((n - 1) / 2), n - 1];
  return (
    <CajaGrafica raspado={raspado} n={n} W={W} xs={xs} ys={dias.map((d) => Y(d.prot ?? d.objetivo ?? lo))} etiqueta="Proteína de cada día" textoPunto={textoDia} resumen={resumen}>
      <svg class="grafica grafica-proteina" ref={ref} viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
        {tramos.map((t) => <rect key={t.ini} class="franja-proteina" x={X(t.ini)} width={X(t.fin) + ancho - X(t.ini)} y={Y(t.obj)} height={Math.max(1, Y(t.obj * 0.9) - Y(t.obj))} rx="2" />)}
        {[Math.round(hi * 0.45 / 10) * 10, Math.round(hi * 0.85 / 10) * 10].filter((t, i, a) => t > 0 && a.indexOf(t) === i).map((t) => (
          <g key={t}><line class="eje" x1={izq} x2={W - der} y1={Y(t)} y2={Y(t)} stroke-dasharray="2 4" /><text x={izq - 6} y={Y(t) + 4} text-anchor="end">{t} g</text></g>
        ))}
        {dias.map((d, i) => d.prot != null && (
          <rect key={d.iso} class={`barra-proteina ${tono(d)} ${i === sel ? 'elegida' : ''}`} x={X(i) + ancho * 0.22} width={Math.max(2, ancho * 0.56)} y={Y(d.prot)} height={Math.max(1, Y(lo) - Y(d.prot))} rx="2" />
        ))}
        {etiquetasX.map((i, k) => <text key={k} x={X(i) + ancho / 2} y={H - 4} text-anchor={k === 0 ? 'start' : k === 2 ? 'end' : 'middle'}>{fmtCorta(dias[i].iso)}</text>)}
      </svg>
    </CajaGrafica>
  );
}

export function GraficaIngesta({ dias, alto = 150, etiqueta }) {
  const [W, ref] = useAncho();
  const n = dias?.length || 0;
  const H = alto, izq = 34, der = 8, arr = 10, abj = 22;
  const valores = (dias || []).flatMap((d) => [d.kcal, d.objetivo]).filter((v) => v != null);
  const hi = Math.max(1, ...valores) * 1.08, lo = 0;
  const ancho = (W - izq - der) / Math.max(1, n);
  const X = (i) => izq + i * ancho;
  const Y = (v) => arr + (1 - (v - lo) / (hi - lo)) * (H - arr - abj);
  // (visual 11) tocar o arrastrar para leer cada día, como en las gráficas de línea
  const xs = (dias || []).map((_, i) => X(i) + ancho / 2);
  const raspado = useRaspado(n, xs);
  if (!n || !valores.length) return null;
  const ticks = [Math.round(hi * 0.5 / 500) * 500, Math.round(hi * 0.9 / 500) * 500].filter((t, i, a) => t > 0 && a.indexOf(t) === i);
  // La media, de los días acabados y completos (como la de la tabla)
  const conDato = dias.filter((d) => d.kcal != null && d.estado !== 'en_curso' && d.estado !== 'incompleto');
  const media = conDato.length ? Math.round(conDato.reduce((t, d) => t + d.kcal, 0) / conDato.length) : null;
  const etiquetasX = [0, Math.floor((n - 1) / 2), n - 1];
  const textoDia = (i) => { const d = dias[i]; return d.kcal == null ? `${fmtConDia(d.iso)}: sin apuntar` : `${fmtConDia(d.iso)}: ${fmtKcal(d.kcal)} kcal${d.objetivo ? ` de ${fmtKcal(d.objetivo)}` : ''}${NOMBRE_ESTADO_DIA[d.estado] ? ` (${NOMBRE_ESTADO_DIA[d.estado]})` : ''}`; };
  const resumen = etiqueta || `Kcal de cada día, ${diasEntre(dias[0].iso, dias[n - 1].iso) + 1} días: ${dias.filter((d) => d.kcal != null).length} apuntados${media != null ? `, media de los completos ${fmtKcal(media)} kcal` : ''}`;
  const sel = raspado.sel;
  return (
    <CajaGrafica raspado={raspado} n={n} W={W} xs={xs} ys={dias.map((d) => Y(d.kcal ?? d.objetivo ?? lo))} etiqueta="Kcal de cada día" textoPunto={textoDia} resumen={resumen}>
    <svg class="grafica grafica-ingesta" ref={ref} viewBox={`0 0 ${W} ${H}`} role="img" aria-hidden="true" aria-label={resumen}>
      {ticks.map((t) => (
        <g key={t}><line class="eje" x1={izq} x2={W - der} y1={Y(t)} y2={Y(t)} stroke-dasharray="2 4" /><text x={izq - 6} y={Y(t) + 4} text-anchor="end">{num(t / 1000, 1)}k</text></g>
      ))}
      {dias.map((d, i) => d.kcal != null && (
        <rect key={d.iso} class={`barra-dia ${d.estado} ${i === sel ? 'elegida' : ''}`} x={X(i) + ancho * 0.18} width={Math.max(2, ancho * 0.64)} y={Y(d.kcal)} height={Math.max(1, Y(lo) - Y(d.kcal))} rx="2" />
      ))}
      {dias.map((d, i) => d.objetivo != null && <line key={`o${d.iso}`} class="objetivo-dia" x1={X(i) + 1} x2={X(i) + ancho - 1} y1={Y(d.objetivo)} y2={Y(d.objetivo)} />)}
      {etiquetasX.map((i, k) => (
        <text key={k} x={X(i) + ancho / 2} y={H - 4} text-anchor={k === 0 ? 'start' : k === 2 ? 'end' : 'middle'}>{fmtCorta(dias[i].iso)}</text>
      ))}
    </svg>
    </CajaGrafica>
  );
}
