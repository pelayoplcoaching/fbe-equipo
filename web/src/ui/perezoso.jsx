// (pulido 2.10) Pantallas que se cargan al abrirlas. Lo que no hace falta para arrancar (la pestaña Equipo, el
// check-in de la semana) va en su propio trozo: no se descarga ni se procesa al abrir la app, sino al entrar en esa
// pantalla o, antes, en cuanto la app se queda quieta (precargarEnReposo), para que al tocarla ya esté. El service
// worker guarda esos trozos con lo demás, así que también abren sin conexión.
//   const Equipo = perezoso(() => import('./Comunidad.jsx'), 'Equipo');
//   <Equipo …/>   ·   Equipo.precargar()
import { useEffect, useState } from 'preact/hooks';
import { estilosPendientes } from './estilos-trozo.js';
import { Siluetas, cargaVisible, cuandoQuieta } from './comunes.jsx';
import { recargarPorTrozo, reintentarCarga } from './recarga-trozo.js';

// cargar: () => import(…); nombre: lo que exporta el módulo; mientras: lo que se pinta mientras llega (de serie, unas
// siluetas de pantalla; null para una hoja o algo que sale encima de otra cosa)
export function perezoso(cargar, nombre, { mientras } = {}) {
  let Cargado = null;
  let pidiendo = null;
  const pedir = () => {
    // (v0.211) con sus estilos ya puestos (los pide el propio trozo al cargarse: ui/estilos-trozo.js)
    pidiendo ||= cargar().then((m) => estilosPendientes().then(() => { Cargado = m[nombre]; return Cargado; })).catch((e) => { pidiendo = null; throw e; });
    return pidiendo;
  };
  function Perezoso(props) {
    const [C, setC] = useState(() => Cargado);
    const [error, setError] = useState(null);
    // (pulido 4, rendimiento) mientras llega el trozo, la pantalla aún no está lista
    const traer = () => { setError(null); const lista = mientras === null ? null : cargaVisible(); pedir().then((x) => setC(() => x)).catch((e) => { if (!recargarPorTrozo(e)) setError(e); }).finally(() => lista?.()); };
    useEffect(() => { if (!C) traer(); }, []);
    if (C) return <C {...props} />;
    if (mientras === null) return null;
    if (error) {
      return (
        <div class="contenido"><div class="pila">
          <div class="error" role="alert">No se ha podido cargar esta pantalla. Comprueba la conexión y vuelve a intentarlo.</div>
          <button class="btn" onClick={() => reintentarCarga(error, traer)}>Reintentar</button>
        </div></div>
      );
    }
    // (v0.296) «mientras» también puede ser una función de lo que recibe la pantalla (para una espera que ya responda)
    return mientras === undefined ? <div class="contenido"><Siluetas forma="lista" n={4} texto="Cargando" /></div> : typeof mientras === 'function' ? mientras(props) : mientras;
  }
  Perezoso.precargar = () => pedir().then(() => true, () => false);
  return Perezoso;
}

// Pide por detrás, una a una y sin prisa, las pantallas perezosas (o cualquier función que devuelva una promesa),
// cuando la app lleva un momento quieta. Devuelve cómo cancelarlo.
// (2/1/2027) quieta: además, espera a que no quede nada cargándose a la vista (o 15 s): al abrir la app, Hoy tarda unos
// segundos en traer lo suyo y traer a la vez el código de una docena de pantallas le quitaba sitio
export function precargarEnReposo(lista, { espera = 2500, quieta = false } = {}) {
  if (typeof window === 'undefined') return () => {};
  let vivo = true, t2 = null;
  const reposo = (fn) => (window.requestIdleCallback ? window.requestIdleCallback(fn, { timeout: 4000 }) : setTimeout(fn, 300));
  const t = setTimeout(async () => {
    if (quieta) await new Promise((ok) => { t2 = setTimeout(ok, 15000); cuandoQuieta(ok, 15000); });
    clearTimeout(t2);
    for (const x of lista) {
      if (!vivo) return;
      await new Promise((ok) => { reposo(ok); });
      if (!vivo) return;
      try { await (x.precargar ? x.precargar() : x()); } catch { /* ya se pedirá al abrirla */ }
    }
  }, espera);
  return () => { vivo = false; clearTimeout(t); clearTimeout(t2); };
}
