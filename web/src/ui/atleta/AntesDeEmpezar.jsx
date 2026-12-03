import { useState } from 'preact/hooks';
import { Icono, useApp, useCarga } from '../comunes.jsx';
import { Imagen } from '../Imagen.jsx';
import { fichaDeEjercicio } from '../../datos/guias.js';
import { tresClaves, clavesDeFicha } from '../../logica/apuntes-practica.js';
import { esUnilateral, LINEA_UNILATERAL } from '../../logica/seleccion.js';

// (apuntes, tanda B) La primera vez que le toca un ejercicio (sin series de otras veces), antes de la primera serie: sus
// tres claves (de su ficha de técnica o, sin ficha, de las instrucciones), con veinte segundos que se llenan. Se apunta
// en este móvil (`fbe-antes-<atletaId>`) para no volver a salir.
// (3/12/2026, técnica 1) Con «Cómo se hace», que abre su ficha entera en «Técnica», y el recordatorio de «Cómo levantar el
// peso» (ritmo y recorrido), que vale para todos. (3/12/2026, capítulo de selección) En los de una pierna o un brazo, empezar
// por el lado más flojo.
const clave = (id) => `fbe-antes-${id}`;
const leer = (id) => { try { const x = JSON.parse(localStorage.getItem(clave(id)) || '[]'); return Array.isArray(x) ? x : []; } catch { return []; } };
export function AntesDeEmpezar({ ej, alVerFicha = null }) {
  const { atleta, backend } = useApp() || {};
  const [fuera, setFuera] = useState(() => !atleta?.id || leer(atleta.id).includes(ej.id));
  const ficha = useCarga(() => (!fuera && backend ? fichaDeEjercicio({ backend }, ej.id).catch(() => null) : Promise.resolve(null)), [ej.id, fuera], { recuerdo: !fuera ? `ficha-fbe:${ej.id}` : null });
  if (fuera || ficha.cargando) return null;
  const deFicha = clavesDeFicha(ficha.datos?.ficha);
  const claves = deFicha.length >= 2 ? deFicha : tresClaves(ej.instrucciones);
  if (claves.length < 2) return null;
  const listo = () => {
    try { localStorage.setItem(clave(atleta.id), JSON.stringify([...leer(atleta.id), ej.id].slice(-300))); } catch { /* sin almacenamiento: sale otra vez */ }
    setFuera(true);
  };
  return (
    <section class="antes-de-empezar" aria-label="Antes de la primera serie">
      <Imagen id="antes-de-empezar" clase="franja-ilu franja-antes" tamanos="(min-width: 640px) 520px, 88vw" />
      <p class="antes-cab"><Icono n="diana" /><strong>Es nuevo para ti: tres claves antes de empezar</strong></p>
      <ol>{claves.map((c, i) => <li key={i}>{c}</li>)}</ol>
      <p class="peq secundario antes-ritmo">Y como en todos: sube en un segundo y baja en uno a tres, siempre con el mismo recorrido.</p>
      {esUnilateral(ej) && <p class="peq secundario antes-ritmo">{LINEA_UNILATERAL}</p>}
      <span class="antes-tiempo" aria-hidden="true"><i /></span>
      <div class="fila-envolver">
        <button type="button" class="btn btn-peq" onClick={listo}>Vale, a por ello</button>
        {alVerFicha && <button type="button" class="btn btn-peq plano" onClick={alVerFicha}><Icono n="biblioteca" /> Cómo se hace</button>}
      </div>
    </section>
  );
}
