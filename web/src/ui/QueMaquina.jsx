// (25/12/2026, encargo de Pelayo) «¿Qué máquina es esta?»: una foto al rótulo (en la app de iPhone, que lee el texto en el propio móvil) o
// escribir lo que pone, y salen los modelos del directorio que pueden ser, con su foto. Al tocar uno, su ficha: qué se hace en ella y sus
// ejercicios. Solo lee el nombre: no reconoce la máquina por su aspecto. La foto ni se guarda ni sale del móvil. Lógica en logica/que-maquina.js.
import { useMemo, useRef, useState } from 'preact/hooks';
import { useApp, useCarga, Hoja, Icono, Cargando } from './comunes.jsx';
import { HojaMaquina, Modelos } from './Maquina.jsx';
import { buscarMaquinas } from '../logica/maquinas.js';
import { buscarPorRotulo } from '../logica/que-maquina.js';
import { cargarMaquinas } from '../datos/api-maquinas.js';
import { pluginNativo } from './nativo.js';
import { vibrar } from './hapticos.js';

const MAX = 12;
// alEjercicio(e): abrir su ficha. elegidaDe(y) / alElegir(y): solo en «Tu gimnasio», para decir que es la suya
export function HojaQueMaquina({ alCerrar, alEjercicio, elegidaDe = null, alElegir = null }) {
  const { api } = useApp();
  const c = useCarga(() => cargarMaquinas(), []), b = useCarga(() => api.biblioteca().catch(() => []), []);
  const [texto, setTexto] = useState('');
  const [leido, setLeido] = useState(null);          // lo que ha leído de la foto, renglón a renglón
  const [leyendo, setLeyendo] = useState(false);
  const [error, setError] = useState('');
  const [ver, setVer] = useState(null);
  const foto = useRef(null);
  const P = pluginNativo('FbeApp'), conFoto = !!P?.leerTextoFoto, x = c.datos;
  const r = useMemo(() => {
    if (!x) return null;
    if (leido) return buscarPorRotulo(x, leido, { max: MAX });
    if (texto.trim().length < 2) return null;
    // (escrito a mano: lo que pone en ella y, si así no sale, como en el buscador de siempre: «prensa», «hack panatta»)
    const s = buscarPorRotulo(x, texto, { max: MAX });
    return s.modelos.length ? s : { ...s, modelos: buscarMaquinas(x, texto).slice(0, MAX) };
  }, [x, leido, texto]);
  async function leer(archivo) {
    if (!archivo) return;
    setLeyendo(true); setError(''); setLeido(null);
    try {
      const { fotoParaModelo } = await import('../logica/ia-comida.js');
      const l = (await P.leerTextoFoto({ base64: await fotoParaModelo(archivo, { lado: 2200, calidad: 0.9 }) }))?.lineas || [];
      if (l.length) { setTexto(''); setLeido(l); vibrar('hecho'); } else setError('En esa foto no se lee nada. Acércate al nombre o escríbelo.');
    } catch { setError('No se ha podido leer la foto. Prueba otra vez o escribe lo que pone.'); }
    setLeyendo(false);
  }
  const nombreDe = (k) => x.marcas.find((m) => m.clave === k)?.nombre, cuantas = r?.modelos.length || 0;
  return (
    <Hoja titulo="¿Qué máquina es esta?" alCerrar={alCerrar}>
      <div class="pila maq-hoja">
        <p class="peq secundario">{conFoto ? 'Haz una foto a su nombre, que suele ir en una etiqueta o en el lateral, o escríbelo.' : 'Escribe el nombre que lleva puesto: suele ir en una etiqueta o en el lateral.'} Verás qué se hace en ella.</p>
        {conFoto && (
          <>
            <button type="button" class="btn btn-primario" disabled={leyendo || !x} onClick={() => foto.current?.click()}><Icono n="camara" /> {leyendo ? 'Leyendo la foto…' : leido ? 'Hacer otra foto' : 'Hacer una foto'}</button>
            <input ref={foto} type="file" accept="image/*" hidden onChange={(e) => { const f = e.currentTarget.files?.[0]; e.currentTarget.value = ''; leer(f); }} />
          </>
        )}
        <div class="buscador"><Icono n="buscar" /><input class="entrada" type="search" enterkeyhint="search" autocomplete="off" aria-label="Lo que pone en la máquina" placeholder="Low row, hack squat…" value={texto} onInput={(e) => { setLeido(null); setError(''); setTexto(e.currentTarget.value); }} /></div>
        {error && <div class="error" role="alert">{error}</div>}
        {c.error ? <div class="error" role="alert">{c.error.message} <button type="button" class="btn btn-peq" onClick={() => c.recargar()}>Probar otra vez</button></div> : !x && <Cargando texto="Bajando la lista" />}
        {r && (
          <div class="pila" data-que-maquina={cuantas}>
            <p class="peq secundario" role="status">{leido && <>Pone «{leido.join(' ').slice(0, 80)}». </>}{!cuantas ? 'No sale ninguna. Prueba con otra palabra de las que lleva puestas.' : cuantas === 1 ? 'Es esta:' : `Puede ser una de estas${r.marca ? ` de ${nombreDe(r.marca)}` : ''}. Compara la foto:`}</p>
            {cuantas > 0 && <Modelos xs={r.modelos} marcaDe={r.marca ? null : (y) => nombreDe(y.marca)} alVer={setVer} />}
          </div>
        )}
        {conFoto && <p class="mini terciario">La foto se lee en tu iPhone: ni se guarda ni nos llega.</p>}
      </div>
      {ver && <HojaMaquina key={ver.id} tipos={ver.tipos} modelo={ver} ejercicios={b.datos} alEjercicio={(e) => alEjercicio(e, b.datos)} elegida={elegidaDe?.(ver) || null} alCerrar={() => setVer(null)}
        alElegir={alElegir && ((y) => { alElegir(ver, y); setVer(null); alCerrar(); })} />}
    </Hoja>
  );
}
