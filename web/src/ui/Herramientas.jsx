import { sonarFBE } from './sonido.js';   // (sonido 2) las aproximaciones, más suaves que las efectivas
import { useState } from 'preact/hooks';
import { Hoja, Paso, Segmentos } from './comunes.jsx';
import { e1rm, tablaRpe, RPE_TABLA, discosPorLado, aproximaciones, num } from '../logica/calculos.js';
import { enLibras, etiquetaPeso, nombrePeso, barraVista, DISCOS_LB, vista, pesoTxt } from '../logica/unidades.js';
import { BARRAS, KG_BARRA, enVista, rango } from '../logica/barras.js';

const COLOR_PLACA = { 25: 'var(--disco-rojo)', 20: 'var(--disco-azul)', 15: 'var(--disco-amarillo)', 10: 'var(--disco-verde)' };
// (v0.112) los de libras, con los colores de los de competición en libras: 55 rojo, 45 azul, 35 amarillo, 25 verde
const COLOR_PLACA_LB = { 45: 'var(--disco-azul)', 35: 'var(--disco-amarillo)', 25: 'var(--disco-verde)' };

// Discos por lado, con los colores de los discos de competición
// v0.63: discos, los que hay (con el disco más pequeño de ese gimnasio); de serie, los de siempre
// v0.112: kg es la carga en la unidad de la app: en libras, con discos de libras (45, 35, 25, 10, 5 y 2,5) y barra de 45
export function Placas({ kg, barra = undefined, etiqueta = 'Por lado', discos = undefined }) {
  const lb = enLibras();
  const b = barra ?? barraVista();
  const lado = discosPorLado(kg, b, lb ? DISCOS_LB : discos);
  if (!lado) return null;
  const colores = lb ? COLOR_PLACA_LB : COLOR_PLACA;
  const claro = (d) => (lb ? d === 35 || d === 25 : d === 15 || d === 10);
  return (
    <span class="discos-ayuda" role="img" aria-label={lado.length ? `Por lado: ${lado.map((d) => num(d, 2)).join(' más ')} ${nombrePeso()}, con barra de ${b}` : `Solo la barra de ${b} ${nombrePeso()}`}>
      {etiqueta && <span class="terciario">{etiqueta}</span>}
      {lado.length ? lado.map((d, i) => (
        <span class="placa" key={`${i}-${d}`} style={{ '--i': i, '--c': colores[d] || 'var(--tinta-3)', '--t': claro(d) ? 'var(--sobre-disco-claro)' : 'var(--sobre-disco)', '--h': `${12 + Math.min(lb ? d * 0.55 : d, 25) * 0.6}px` }}>{num(d, 2)}</span>
      )) : <span class="secundario">solo la barra</span>}
    </span>
  );
}

// Calculadora: 1RM estimado de una serie, tabla de cargas por repeticiones y RPE, y discos para una carga
// v0.112: en la unidad de la app (inicial.kg ya viene en ella): en libras, saltos de 5 y barra de 45
// (25/12/2026) suya: la barra del ejercicio desde el que se abre ({ clase, kg }); alBarra(kg): recordarla para ese ejercicio
export function Calculadora({ inicial = {}, alCerrar, discos = undefined, suya = null, alBarra = null }) {
  const lb = enLibras();
  const u = etiquetaPeso();
  const salto = lb ? 5 : 2.5;
  const [clase, setClase] = useState(suya?.clase || 'olimpica');
  const [barra, setBarra] = useState(suya?.kg || enVista(KG_BARRA[suya?.clase || 'olimpica'][0]));
  const [kg, setKg] = useState(inicial.kg ?? (lb ? 135 : 60));
  const [reps, setReps] = useState(inicial.reps ?? 5);
  const [rpe, setRpe] = useState(inicial.rpe ?? 8);
  const [carga, setCarga] = useState(inicial.kg ?? (lb ? 135 : 60));
  const unoRM = e1rm({ kg, reps, rpe });
  const tabla = unoRM ? tablaRpe(unoRM, { paso: salto }) : [];
  return (
    <Hoja titulo="Calculadora" alCerrar={alCerrar} ancho={640}>
      <section class="pila">
        <h3 class="peq secundario">1RM estimado de una serie</h3>
        <div class="rejilla-3">
          <div class="campo"><label for="calc-kg">{lb ? 'Lb' : 'Kg'}</label><Paso id="calc-kg" valor={kg} paso={salto} min={0} max={lb ? 1100 : 500} dec={2} etiqueta={`${nombrePeso()} de la serie`} alCambiar={(v) => setKg(v ?? 0)} /></div>
          <div class="campo"><label for="calc-reps">Repeticiones</label><Paso id="calc-reps" valor={reps} paso={1} min={1} max={12} dec={0} etiqueta="repeticiones" alCambiar={(v) => setReps(v ?? 1)} /></div>
        </div>
        <div class="campo"><span class="etq">RPE</span><Segmentos etiqueta="RPE de la serie" clase="seg-rpe-serie" valor={rpe} alCambiar={(v) => setRpe(v ?? 10)} opciones={[[6, '6'], [7, '7'], [8, '8'], [9, '9'], [10, '10']]} /></div>
        <div class="cifra calc-cifra"><span class="v num">{unoRM ? num(unoRM) : '—'}</span><span class="u">{u} de 1RM estimado</span></div>
      </section>
      {unoRM && (
        <section class="pila-s">
          <h3 class="peq secundario">Cargas para ese 1RM</h3>
          <div class="tabla-env" tabIndex={0} role="region" aria-label="Cargas para ese 1RM">
            <table class="tabla-simple tabla-rpe">
              <thead><tr><th>Reps</th>{RPE_TABLA.map((r) => <th key={r}>@{r}</th>)}</tr></thead>
              <tbody>{tabla.map((f) => (
                <tr key={f.reps} class={f.reps === reps ? 'actual' : ''}><th scope="row">{f.reps}</th>{f.cargas.map((c) => <td key={c.rpe} class="num">{num(c.kg, 2)}</td>)}</tr>
              ))}</tbody>
            </table>
          </div>
          <p class="mini terciario">Epley contando las repeticiones en recámara (RPE 8 = 2 en recámara), redondeado a {num(salto, 1)} {u}. Es una estimación: el día manda.</p>
        </section>
      )}
      <section class="pila-s">
        <h3 class="peq secundario">Discos para una carga</h3>
        <Segmentos etiqueta="Qué barra es" clase="plato-tomas" valor={clase} opciones={BARRA_CALC} alCambiar={(k) => { if (!k) return; setClase(k); const n = enVista(KG_BARRA[k][0]); setBarra(n); setCarga((v) => Math.max(v, n)); }} />
        <div class="campo"><span class="etq" id="calc-pesa">Lo que pesa la barra</span>
          <Segmentos etiqueta="Lo que pesa la barra" clase="plato-tomas" valor={barra} opciones={KG_BARRA[clase].map((n) => [enVista(n), `${num(enVista(n), 1)} ${u}`])} alCambiar={(n) => { if (!n) return; setBarra(n); setCarga((v) => Math.max(v, n)); alBarra?.(KG_BARRA[clase].find((x) => enVista(x) === n)); }} />
          {clase !== 'olimpica' && <span class="ayuda">Según la marca, {rango(BARRAS.find((b) => b.clave === clase))}. Suele ir grabado en un extremo; si no, pésala una vez.</span>}</div>
        <Paso id="calc-carga" valor={carga} paso={salto} min={barra} max={lb ? 1100 : 500} dec={2} etiqueta="carga total en la barra" alCambiar={(v) => setCarga(v ?? barra)} />
        {discosPorLado(carga, barra, lb ? DISCOS_LB : discos) ? <Placas kg={carga} barra={barra} discos={discos} /> : <p class="peq secundario">Con discos estándar no se puede cargar exacto: prueba con {num(barra, 1)} más un múltiplo de {num(salto, 1)} {u}.</p>}
        <TodasLasBarras />
      </section>
    </Hoja>
  );
}

const BARRA_CALC = [['olimpica', 'Olímpica'], ['z', 'Barra Z'], ['hex', 'Hexagonal'], ['safety', 'Safety']];
// Cuánto pesa cada barra, con la página de su marca. En kilos: es lo que pone la ficha
function TodasLasBarras() {
  return (
    <details class="barras-todas"><summary>Cuánto pesa cada barra</summary>
      <ul class="lista">{BARRAS.map((b) => (
        <li key={b.clave} class="pila-s"><span class="barras-cab"><strong>{b.nombre}</strong><span class="num">{rango(b)}</span></span>
          <span class="peq secundario">{b.que}</span>
          <span class="mini terciario">{b.ejemplos.map((x, i) => <span key={x.marca}>{i > 0 && ' · '}<a href={x.url} target="_blank" rel="noopener noreferrer">{x.marca}</a>, {num(x.kg, 1)} kg</span>)}</span></li>
      ))}</ul>
      <p class="mini terciario">Son las cifras que publica cada marca o quien la vende (vistas el 25/12/2026). La barra de la multipower depende de la máquina: mírala en «Tu gimnasio».</p>
    </details>
  );
}

// Series de aproximación hasta la carga de trabajo, con sus discos
// v0.112: kg en kilos (la carga de trabajo); la lista se hace en la unidad de la app (en libras, de 5 en 5 y barra de 45)
export function Aproximacion({ nombre, kg, reps, conBarra: lleva = true, suya = null, alCerrar }) {
  const [hechas, setHechas] = useState(new Set());
  const lb = enLibras();
  // (con una barra que no ha dicho cuánto pesa, sin discos: solo los kilos de cada una)
  const conBarra = lleva && (!suya || !!suya.kg), pesa = suya?.kg || barraVista();
  const lista = aproximaciones(vista(kg), reps, conBarra ? { barra: pesa, paso: lb ? 5 : 2.5 } : { barra: 0, paso: lb ? 5 : /mancuerna/i.test(nombre) ? 2 : 2.5 });
  return (
    <Hoja titulo="Series de aproximación" alCerrar={alCerrar}>
      <p class="peq secundario">{nombre}: hasta {pesoTxt(kg, 2)} × {reps}. Descansa lo justo entre ellas (1–2 min) y no las registres.</p>
      {!lista.length ? <p class="secundario">Con esta carga no hacen falta: calienta con 1 o 2 series ligeras.</p> : (
        <ul class="lista aproximaciones">
          {lista.map((a, i) => (
            <li key={i}>
              <label class="casilla">
                <input type="checkbox" checked={hechas.has(i)} onChange={() => setHechas((h) => { const n = new Set(h); if (n.has(i)) n.delete(i); else { n.add(i); sonarFBE('aproximacion', { n: i + 1 }); } return n; })} />
                <span><strong class="num">{num(a.kg, 2)} {etiquetaPeso()} × {a.reps}</strong>{conBarra && <Placas kg={a.kg} barra={pesa} etiqueta="" />}</span>
              </label>
            </li>
          ))}
        </ul>
      )}
    </Hoja>
  );
}

// Historial de un ejercicio: mejor marca estimada, evolución, récords por repeticiones y sesiones
// La ficha completa del ejercicio (gráficas, récords, historial y técnica) está en FichaEjercicio.jsx
export { FichaEjercicio as HistorialEjercicio } from './FichaEjercicio.jsx';
