// (IA del iPhone, 13/12/2026) «Dictar la serie»: un toque, dices «ocho con cien, me sobraba una» y se rellenan las
// repeticiones, los kilos y el esfuerzo de la serie que toca. No se marca sola: el atleta lo revisa y la marca.
// En la app de iPhone escucha en el propio móvil (Speech) y, con Apple Intelligence, el modelo del iPhone ayuda con las
// frases sueltas o corregidas; fuera de la app, el dictado del navegador. Sin dictado posible, el botón no sale.
import { useEffect, useRef, useState } from 'preact/hooks';
import { Icono, Hoja, useApp } from '../comunes.jsx';
import { Imagen } from '../Imagen.jsx';
import { esApp } from '../nativo.js';
import { leerSerie, leerSeries, instruccionesSerie, leerRespuestaSerie, juntarSerie, algoEntendido, numerosEnCifras } from '../../logica/ia-serie.js';
import { estadoIA, pedirVoz, escuchar, pararEscucha, responder, hayVozEnLaWeb } from '../../datos/ia-iphone.js';
import { anadirImagenes } from '../../logica/imagenes.js';
import LISTA_TROZOS from '../../datos/imagenes-trozos.json';
// (IA del iPhone, 13/12/2026) sus ilustraciones viajan con este trozo (datos/imagenes-trozos.json), no con el arranque
anadirImagenes(LISTA_TROZOS);

// (la primera vez, cómo decirlo; después, directo)
const K_VISTO = 'fbe-dictar-serie-visto';
const yaVisto = () => { try { return !!localStorage.getItem(K_VISTO); } catch { return true; } };
const marcarVisto = () => { try { localStorage.setItem(K_VISTO, '1'); } catch { /* */ } };

// El modelo, solo si el lector propio no lo ha entendido entero o se corrige al hablar («ocho, no, siete»)
const pideModelo = (texto, propio, porTiempo) => !propio.reps || (!porTiempo && propio.kg == null)
  || /\b(no|perdon|bueno|mejor|digo|espera)\b/.test(numerosEnCifras(texto));

export function DictarSerie({ numero, porTiempo = false, libras = false, quedan = 1, alEntender, alEntenderVarias = null }) {
  const { aviso } = useApp();
  const [estado, setEstado] = useState(null);
  const [oyendo, setOyendo] = useState(false);
  const [parcial, setParcial] = useState('');
  const [ayuda, setAyuda] = useState(false);
  const vivo = useRef(true);
  useEffect(() => {
    vivo.current = true;
    if (esApp()) estadoIA().then((e) => { if (vivo.current) setEstado(e); }).catch(() => {});
    else setEstado({ voz: hayVozEnLaWeb() ? 'si' : 'no', modelo: 'no' });
    return () => { vivo.current = false; pararEscucha(); };
  }, []);
  if (!estado || estado.voz === 'no' || !numero) return null;
  const sinPermiso = () => aviso(esApp() ? 'Para dictar, permite el micrófono y el reconocimiento de voz a FBE Equipo en Ajustes del iPhone' : 'Para dictar, permite el micrófono en los ajustes del navegador', 'error');
  const empezar = async () => {
    let voz = estado.voz;
    if (voz === 'permiso') { voz = await pedirVoz(); if (vivo.current) setEstado((e) => ({ ...e, voz })); }
    if (voz === 'denegado') { sinPermiso(); return; }
    if (voz !== 'si') return;
    setOyendo(true); setParcial('');
    const r = await escuchar({ maxSeg: 20, alParcial: (t) => { if (vivo.current) setParcial(t); } });
    if (!vivo.current) return;
    setOyendo(false);
    if (!r.texto) {
      setParcial('');
      if (r.motivo === 'denegado' || r.motivo === 'permiso') sinPermiso();
      else if (r.motivo !== 'otra') aviso('No te he oído. Prueba otra vez, cerca del móvil', 'error');
      return;
    }
    const opciones = { porTiempo, libras };
    // (21/12/2026) varias seguidas («8 con 100, 8 con 100 y 7 con 100»): las lee el lector propio
    const varias = quedan > 1 && alEntenderVarias ? leerSeries(r.texto, opciones) : [];
    if (varias.length > 1) { setParcial(''); alEntenderVarias(varias); return; }
    const propio = leerSerie(r.texto, opciones);
    let final = propio;
    if (estado.modelo === 'si' && pideModelo(r.texto, propio, porTiempo)) {
      const t = await responder(instruccionesSerie(opciones), r.texto, { tope: 60 });
      if (t) final = juntarSerie(r.texto, leerRespuestaSerie(t, opciones), propio);
    }
    if (!vivo.current) return;
    setParcial('');
    if (!algoEntendido(final)) { aviso(`No lo he entendido («${r.texto.slice(0, 60)}»). Prueba con «8 con 100, esfuerzo 9»`, 'error'); return; }
    alEntender(final, r.texto);
  };
  return (
    <>
      <button type="button" class={`btn-texto dictar ${oyendo ? 'escuchando' : ''}`} aria-pressed={oyendo ? 'true' : 'false'}
        aria-label={oyendo ? 'Parar de escuchar' : `Dictar la serie ${numero}`} onClick={() => (oyendo ? pararEscucha() : yaVisto() ? empezar() : setAyuda(true))}>
        <Icono n="micro" /> {oyendo ? 'Te escucho…' : 'Dictar la serie'}
      </button>
      {oyendo && parcial && <span class="peq secundario" role="status">«{parcial}»</span>}
      {ayuda && (
        <Hoja titulo="Dicta tu serie" alCerrar={() => setAyuda(false)}>
          <div class="pila-s">
            <Imagen id="ia-dictar-serie" clase="franja-ilu franja-hoja" tamanos="(min-width: 640px) 560px, 92vw" />
            <p class="peq">Di las repeticiones, los kilos y, si quieres, el esfuerzo. Por ejemplo: «8 con 100», «100 kilos, 8 repeticiones, esfuerzo 9» o «6 con 60, me sobraban dos».</p>
            {alEntenderVarias && <p class="peq">También varias seguidas: «8 con 100, 8 con 100 y 7 con 100» o «8, 8 y 7 con 100».</p>}
            <p class="peq secundario">Se rellena la serie que toca y tú la revisas y la marcas como hecha. {esApp() ? 'Lo entiende tu iPhone, sin enviar nada.' : ''}</p>
            <button type="button" class="btn btn-primario" onClick={() => { marcarVisto(); setAyuda(false); empezar(); }}><Icono n="micro" /> Empezar a dictar</button>
          </div>
        </Hoja>
      )}
    </>
  );
}
