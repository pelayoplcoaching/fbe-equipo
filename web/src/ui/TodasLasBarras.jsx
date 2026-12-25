// (25/12/2026) «Cuánto pesa cada barra», al pie de la calculadora: lo que publica cada marca, con su página. En kilos, como en la ficha.
import { num } from '../logica/calculos.js';
import { BARRAS, rango } from '../logica/barras-marcas.js';

export function TodasLasBarras() {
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
