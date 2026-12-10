// (10/12/2026, nutricion, suelta 9) Tus platos: lo que el atleta come a menudo y no es una receta del recetario, guardado con
// su nombre y sus cifras (logica/mis-platos.js). Aqui, sus tres caras: ponerlos de un toque al anadir a una comida, guardar
// como plato algo que ya esta escrito en el menu y la hoja para verlos, cambiarlos y quitarlos. Las cifras las pone el.
// En su propio trozo: se pide al abrir «Anadir» o la hoja.
import { useState } from 'preact/hooks';
import { useApp, useUnaVez, Hoja, Icono, Paso, Vacio } from './comunes.jsx';
import { MAX_PLATOS, LARGO_NOMBRE, LARGO_NOTA, TOPES_PLATO, platosPara, datosDeMenu, textoCifrasPlato, errorDePlato, platoDeEntrada, platoPorNombre, lineasDeNota } from '../logica/mis-platos.js';

const datos = () => import('../datos/api-platos.js');
const VISTOS = 4;

// Al anadir a una comida: sus platos (los que no estan ya en ella), de un toque
export function PlatosAlAnadir({ platos = [], atletaId, fecha, toma, yaPuesto = [], esCoach = false, alGuardado, alCerrar, alGestionar = null }) {
  const { api, aviso } = useApp();
  const [ocupado, una] = useUnaVez();
  const [todos, setTodos] = useState(false);
  const xs = platosPara(platos, { yaPuesto });
  if (!platos.length) return null;
  const poner = (p) => una(async () => {
    try { await api.apuntarMenu(atletaId, datosDeMenu(p, { fecha, toma })); aviso('Añadido al menú'); alGuardado(); alCerrar(); } catch (e) { aviso(e.message, 'error'); }
  });
  return (
    <section class="pila-s" aria-labelledby="mip-t" data-mis-platos="">
      <div class="separa"><h3 class="etq" id="mip-t">{esCoach ? 'Sus platos' : 'Tus platos'}</h3>
        {alGestionar && <button type="button" class="btn-texto" data-platos-gestionar="" onClick={alGestionar}>Cambiarlos</button>}</div>
      {xs.length > 0 ? (
        <div class="panel"><ul class="lista">
          {(todos ? xs : xs.slice(0, VISTOS)).map((p) => (
            <li key={p.id}>
              <button type="button" class="respuesta mip-opcion" data-plato={p.id} disabled={ocupado} onClick={() => poner(p)}>
                <span class="pila-xs"><span class="nombre">{p.nombre}</span>{textoCifrasPlato(p) && <span class="mini terciario num">{textoCifrasPlato(p)}</span>}</span>
                <Icono n="mas" />
              </button>
            </li>
          ))}
        </ul></div>
      ) : <p class="mini terciario">Los que tienes guardados ya están en esta comida.</p>}
      {!todos && xs.length > VISTOS && <button type="button" class="btn btn-peq plano" onClick={() => setTodos(true)}>Ver los {xs.length}</button>}
    </section>
  );
}

// En algo escrito del menu (sin receta): guardarlo como plato, si aun no lo es
export function GuardarComoPlato({ e, platos = [], atletaId, alGuardado }) {
  const { backend, aviso } = useApp();
  const [ocupado, una] = useUnaVez();
  const p = platoDeEntrada(e);
  if (!p || e.con_foto || platoPorNombre(platos, p.nombre)) return null;
  const guardar = () => una(async () => {
    try { await (await datos()).guardarPlato(backend, atletaId, p); aviso('Guardado en tus platos'); alGuardado?.(); } catch (err) { aviso(err.message, 'error'); }
  });
  return <button type="button" class="btn plano" data-guardar-plato="" disabled={ocupado} onClick={guardar}><Icono n="mas" /> Guardarlo en tus platos</button>;
}

// La hoja: sus platos, uno nuevo, cambiar o quitar
export function HojaPlatos({ atletaId, platos = [], esCoach = false, alCerrar, alCambiar }) {
  const [abierto, setAbierto] = useState(null);   // null | 'nuevo' | plato
  if (abierto) return <FormularioPlato atletaId={atletaId} plato={abierto === 'nuevo' ? null : abierto} platos={platos} alCerrar={() => setAbierto(null)} alCambiar={alCambiar} />;
  return (
    <Hoja titulo={esCoach ? 'Sus platos' : 'Tus platos'} alCerrar={alCerrar}>
      <div class="pila" data-hoja-platos="">
        <p class="peq secundario">Lo que {esCoach ? 'come' : 'comes'} a menudo y no está en el recetario: {esCoach ? 'su' : 'tu'} desayuno de siempre, el bocadillo del trabajo. Con su nombre y sus cifras, se pone en el menú de un toque.</p>
        {platos.length > 0 ? (
          <div class="panel"><ul class="lista">
            {platos.map((p) => (
              <li key={p.id}>
                <button type="button" class="respuesta mip-opcion" data-plato={p.id} onClick={() => setAbierto(p)}>
                  <span class="pila-xs"><span class="nombre">{p.nombre}</span>
                    <span class="mini terciario num">{textoCifrasPlato(p) || 'Sin cifras'}{p.nota ? ` · ${lineasDeNota(p.nota).length === 1 ? 'lleva 1 cosa' : `lleva ${lineasDeNota(p.nota).length} cosas`}` : ''}</span></span>
                  <Icono n="derecha" />
                </button>
              </li>
            ))}
          </ul></div>
        ) : <div class="panel"><Vacio icono="receta" imagen="vacio-platos" titulo="Aún no hay ninguno">Guarda el primero: ponle nombre y, si las sabes, sus cifras.</Vacio></div>}
        {platos.length < MAX_PLATOS
          ? <button type="button" class="btn btn-primario" data-plato-nuevo="" onClick={() => setAbierto('nuevo')}><Icono n="mas" /> Nuevo plato</button>
          : <p class="mini terciario">Has llegado a los {MAX_PLATOS} platos: quita alguno que ya no uses para guardar otro.</p>}
      </div>
    </Hoja>
  );
}

function FormularioPlato({ atletaId, plato, platos, alCerrar, alCambiar }) {
  const { backend, aviso } = useApp();
  const [f, setF] = useState(() => ({ id: plato?.id || null, nombre: plato?.nombre || '', kcal: plato?.kcal ?? null, proteina_g: plato?.proteina_g ?? null, carbos_g: plato?.carbos_g ?? null, grasa_g: plato?.grasa_g ?? null, nota: plato?.nota || '' }));
  const [quitar, setQuitar] = useState(false);
  const [ocupado, una] = useUnaVez();
  const pon = (k) => (v) => setF((x) => ({ ...x, [k]: v }));
  const error = f.nombre.trim() ? errorDePlato(f, platos) : null;
  const guardar = (ev) => {
    ev.preventDefault();
    una(async () => {
      try { await (await datos()).guardarPlato(backend, atletaId, f); aviso(plato ? 'Plato cambiado' : 'Plato guardado'); alCambiar?.(); alCerrar(); } catch (err) { aviso(err.message, 'error'); }
    });
  };
  const borrar = () => una(async () => {
    try { await (await datos()).borrarPlato(backend, atletaId, plato.id); aviso('Plato quitado'); alCambiar?.(); alCerrar(); } catch (err) { aviso(err.message, 'error'); }
  });
  return (
    <Hoja titulo={plato ? 'Cambiar el plato' : 'Nuevo plato'} alCerrar={alCerrar}>
      <form class="pila" onSubmit={guardar} data-plato-form="">
        <div class="campo"><label for="mip-nombre">Nombre</label>
          <input id="mip-nombre" class="entrada" maxLength={LARGO_NOMBRE} value={f.nombre} onInput={(e) => pon('nombre')(e.currentTarget.value)} placeholder="Avena con plátano, bocadillo de tortilla…" /></div>
        <p class="mini terciario">Las cifras son de una ración y las pones tú, de la etiqueta o de donde las tengas. Deja en blanco las que no sepas.</p>
        <div class="rejilla-campos">
          <div class="campo"><label for="mip-kcal">Kcal</label><Paso id="mip-kcal" valor={f.kcal} paso={50} min={0} max={TOPES_PLATO.kcal} dec={0} etiqueta="kcal" alCambiar={pon('kcal')} /></div>
          <div class="campo"><label for="mip-prot">Proteína (g)</label><Paso id="mip-prot" valor={f.proteina_g} paso={5} min={0} max={TOPES_PLATO.proteina_g} dec={0} etiqueta="gramos de proteína" alCambiar={pon('proteina_g')} /></div>
          <div class="campo"><label for="mip-carb">Hidratos (g)</label><Paso id="mip-carb" valor={f.carbos_g} paso={5} min={0} max={TOPES_PLATO.carbos_g} dec={0} etiqueta="gramos de hidratos" alCambiar={pon('carbos_g')} /></div>
          <div class="campo"><label for="mip-grasa">Grasa (g)</label><Paso id="mip-grasa" valor={f.grasa_g} paso={5} min={0} max={TOPES_PLATO.grasa_g} dec={0} etiqueta="gramos de grasa" alCambiar={pon('grasa_g')} /></div>
        </div>
        <div class="campo"><label for="mip-nota">Qué lleva <span class="terciario">(si quieres)</span></label>
          <textarea id="mip-nota" class="area" rows={4} maxLength={LARGO_NOTA} value={f.nota} onInput={(e) => pon('nota')(e.currentTarget.value)} placeholder={'60 g de copos de avena\n1 plátano\n200 ml de leche'} />
          <span class="mini terciario">Una cosa por línea. Sale en la lista de la compra las semanas en que el plato está en el menú.</span></div>
        {error && <p class="mini mip-error" role="alert">{error}</p>}
        <button class="btn btn-primario" disabled={ocupado || !f.nombre.trim() || !!error}>{plato ? 'Guardar los cambios' : 'Guardar el plato'}</button>
        {plato && (quitar
          ? <div class="pila-s"><p class="mini secundario">Lo que ya está en el menú no cambia.</p><button type="button" class="btn btn-peligro" data-plato-quitar-si="" disabled={ocupado} onClick={borrar}><Icono n="basura" /> Sí, quitarlo</button></div>
          : <button type="button" class="btn plano" data-plato-quitar="" disabled={ocupado} onClick={() => setQuitar(true)}><Icono n="basura" /> Quitar el plato</button>)}
      </form>
    </Hoja>
  );
}
