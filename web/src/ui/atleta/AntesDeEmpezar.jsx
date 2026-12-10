import { useState } from 'preact/hooks';
import { Icono, useApp, useCarga } from '../comunes.jsx';
import { Imagen, hayImagen } from '../Imagen.jsx';
import { imagenEjercicio } from '../../logica/imagenes.js';
import { trozos, fichaParaLeer } from '../../logica/guias.js';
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
// (5/12/2026, belleza 4.19) las palabras en negrita de su ficha, también aquí
const esc = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
function conNegrita(c, p) {
  const ns = trozos(p || '').filter((x) => x.n).map((x) => x.t.trim()).filter((x) => x.length > 2 && c.includes(x));
  if (!ns.length) return c;
  return c.split(new RegExp(`(${ns.map(esc).join('|')})`)).map((t, i) => (ns.includes(t) ? <strong key={i}>{t}</strong> : t));
}
const leer = (id) => { try { const x = JSON.parse(localStorage.getItem(clave(id)) || '[]'); return Array.isArray(x) ? x : []; } catch { return []; } };
export function AntesDeEmpezar({ ej, alVerFicha = null }) {
  const { atleta, backend } = useApp() || {};
  const [fuera, setFuera] = useState(() => !atleta?.id || leer(atleta.id).includes(ej.id));
  // (belleza 4.24) vista, se pliega en una línea que se vuelve a abrir; (4.22) la barra, llena, con su check
  const [plegada, setPlegada] = useState(false);
  const [llena, setLlena] = useState(false);
  const ficha = useCarga(() => (!fuera && backend ? fichaDeEjercicio({ backend }, ej.id).catch(() => null) : Promise.resolve(null)), [ej.id, fuera], { recuerdo: !fuera ? `ficha-fbe:${ej.id}` : null });
  if (fuera || ficha.cargando) return null;
  const deFicha = clavesDeFicha(ficha.datos?.ficha);
  const claves = deFicha.length >= 2 ? deFicha : tresClaves(ej.instrucciones);
  if (claves.length < 2) return null;
  const listo = () => {
    try { localStorage.setItem(clave(atleta.id), JSON.stringify([...leer(atleta.id), ej.id].slice(-300))); } catch { /* sin almacenamiento: sale otra vez */ }
    setPlegada(true);
  };
  if (plegada) {
    return <button type="button" class="fb4-claves-linea" onClick={() => setPlegada(false)}><Icono n="diana" /><span>Tres claves</span><Icono n="abajo" /></button>;
  }
  const pasos = fichaParaLeer(ficha.datos?.ficha || {}).pasos || [];
  const imgEj = hayImagen(imagenEjercicio(ej)) ? imagenEjercicio(ej) : null;
  return (
    <section class="antes-de-empezar" aria-label="Antes de la primera serie">
      {/* (belleza 4.20 y 4.21) con su figura, pequeña al lado del título; sin ella, la franja, más baja */}
      {imgEj ? (
        <div class="fb4-claves-cab">
          <Imagen id={imgEj} clase="fb4-claves-fig" tamanos="5rem" />
          <p class="antes-cab"><Icono n="diana" /><strong>Es nuevo para ti: tres claves antes de empezar</strong></p>
        </div>
      ) : (
        <>
          <Imagen id="antes-de-empezar" clase="franja-ilu franja-antes fb4-franja" tamanos="(min-width: 640px) 520px, 88vw" />
          <p class="antes-cab"><Icono n="diana" /><strong>Es nuevo para ti: tres claves antes de empezar</strong></p>
        </>
      )}
      {/* (belleza 4.18 y 4.19) los números en círculo de la ficha y sus palabras clave en negrita */}
      <ol class="fb4-claves">{claves.map((c, i) => <li key={i}><span>{deFicha.length >= 2 ? conNegrita(c, pasos[i]) : c}</span></li>)}</ol>
      {/* (belleza 4.23) el ritmo, con su icono y aparte */}
      <p class="peq secundario antes-ritmo fb4-ritmo"><Icono n="reloj" /><span>Y como en todos: sube en un segundo y baja en uno a tres, siempre con el mismo recorrido.</span></p>
      {esUnilateral(ej) && <p class="peq secundario antes-ritmo fb4-ritmo fbA4-uni"><Icono n="intercambiar" /><span>{LINEA_UNILATERAL}</span></p>}
      <span class="antes-tiempo fb4-tiempo" data-llena={llena ? '' : undefined} aria-hidden="true"><i onAnimationEnd={() => setLlena(true)} />{llena && <Icono n="hecho" />}</span>
      <div class="fila-envolver">
        <button type="button" class="btn btn-peq btn-primario" onClick={listo}><Icono n="hecho" />Vale, a por ello</button>
        {alVerFicha && <button type="button" class="btn btn-peq plano" onClick={alVerFicha}><Icono n="biblioteca" /> Cómo se hace</button>}
      </div>
    </section>
  );
}
