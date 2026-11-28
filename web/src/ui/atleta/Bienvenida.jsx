import { useEffect, useState } from 'preact/hooks';
import { Icono } from '../comunes.jsx';
import { Imagen, hayImagen } from '../Imagen.jsx';
import { perezoso } from '../perezoso.jsx';

// ---------- Bienvenida: las pantallas de la primera vez que entra un atleta nuevo ----------
// (belleza 471 a 476, v0.295) Solo se ven una vez en la vida de una cuenta: van en su trozo (./PrimeraVez.jsx), con sus
// dibujos y sus estilos, y dejan de pesar en el arranque de cada día. Mientras llega, la misma noche (sin fotograma de Hoy).
// (v0.296) Esa espera ya es la ventana: lleva su nombre y, como ella, Escape la salta. Antes era un fondo mudo, y quien
// pulsaba Escape en ese instante (o una prueba que cierra las ventanas nada más entrar) se encontraba la bienvenida después.
// (su nombre no es el de la bienvenida: quien la busca por su nombre, un lector de pantalla o una prueba, encuentra la de
// verdad cuando llega, no este hueco)
function Espera({ alTerminar = null }) {
  useEffect(() => {
    const tecla = (e) => { if (e.key === 'Escape') alTerminar?.(); };
    document.addEventListener('keydown', tecla);
    return () => document.removeEventListener('keydown', tecla);
  }, []);
  return <div class="bienvenida prm-espera" role="dialog" aria-modal="true" aria-busy="true" aria-label="Cargando" />;
}
const mientras = (p) => <Espera alTerminar={p.alTerminar} />;
export const Bienvenida = perezoso(() => import('./PrimeraVez.jsx'), 'Bienvenida', { mientras });
export const Pantallas = perezoso(() => import('./PrimeraVez.jsx'), 'Pantallas', { mientras });
export const PrimeraSesion = perezoso(() => import('./PrimeraVez.jsx'), 'PrimeraSesion', { mientras: null });
export const esIosNavegador = () => typeof navigator !== 'undefined' && /iphone|ipad|ipod/i.test(navigator.userAgent);
export const esAppInstalada = () => typeof window !== 'undefined' && !!(window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone);

// ---------- Primeros pasos: una lista corta en Hoy hasta que el atleta la completa (o la oculta) ----------
export function PrimerosPasos({ pasos, alOcultar }) {
  const hechos = pasos.filter((x) => x.hecho).length;
  const [abierto, setAbierto] = useState(null);
  return (
    <section class={`panel primeros-pasos${hayImagen('primer-mes') ? ' con-ilu' : ''}`} aria-label="Primeros pasos">
      {/* (imágenes de las 48 h) el camino con sus faroles hasta la puerta abierta */}
      <Imagen id="primer-mes" clase="franja-ilu primeros-pasos-ilu" tamanos="(min-width: 640px) 560px, 100vw" />
      <div class="panel-pad pila-s">
        <div class="separa">
          <strong>Primeros pasos</strong>
          <span class="fila" style="gap:4px"><span class="peq secundario num">{hechos} de {pasos.length}</span>
            <button class="btn btn-icono plano" onClick={alOcultar} aria-label="Ocultar los primeros pasos"><Icono n="cerrar" /></button></span>
        </div>
        <div class="progreso-barra" role="img" aria-label={`${hechos} de ${pasos.length} hechos`}><span style={{ width: `${(hechos / pasos.length) * 100}%` }} /></div>
      </div>
      <ul class="lista">
        {pasos.map((x) => (
          <li key={x.id} class={`paso-inicio ${x.hecho ? 'hecho' : ''}`}>
            <span class="paso-marca" aria-hidden="true">{x.hecho && <Icono n="hecho" />}</span>
            <span class="pila-xs">
              <span class={x.hecho ? 'tachado' : ''}>{x.texto}<span class="sr">{x.hecho ? ', hecho' : ', pendiente'}</span></span>
              {abierto === x.id && x.ayuda && <span class="peq secundario">{x.ayuda}</span>}
            </span>
            {!x.hecho && (x.accion
              ? <button class="btn btn-peq" onClick={() => (x.ayuda && abierto !== x.id ? setAbierto(x.id) : x.accion())}>{x.ayuda && abierto !== x.id ? 'Cómo' : x.etiqueta}</button>
              : <span />)}
          </li>
        ))}
      </ul>
    </section>
  );
}
