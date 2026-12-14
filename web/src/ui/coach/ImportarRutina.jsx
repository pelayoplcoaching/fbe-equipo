// (IA del iPhone, tercera tanda, 14/12/2026) «Importar» en «Nuevo bloque»: pegar una rutina (de Notion, un PDF, una nota) o
// leerla de una foto o una captura en el iPhone, revisar lo que ha entendido y crear con ello las sesiones de la primera
// semana del bloque, en borrador. El lector es propio (logica/importar-rutina.js); en el iPhone con Apple Intelligence,
// para los nombres que no reconoce, el modelo solo elige entre los parecidos de la biblioteca (y queda marcado para mirarlo).
import { useEffect, useMemo, useState, useRef } from 'preact/hooks';
import { useApp, useCarga, Icono } from '../comunes.jsx';
import { pluginNativo } from '../nativo.js';
import { leerRutina, conBiblioteca, textoPauta, pautaParaGuardar, INSTRUCCIONES_EJERCICIO, textoParaEjercicio, leerEjercicioElegido } from '../../logica/importar-rutina.js';

const EJEMPLO = 'Día 1 · Torso\nPress banca 4x6-8 RIR 2 descanso 3 min\nRemo con barra 4x8-10 RIR 2\n\nDía 2 · Pierna\nSentadilla 4x6 RIR 2 descanso 3 min';

// alListo([{ nombre, ejercicios: [pauta para guardar] }]): lo revisado, para crear el bloque
export function ImportarRutina({ alListo }) {
  const { api, aviso } = useApp();
  const bib = useCarga(() => api.biblioteca(), []);
  const [texto, setTexto] = useState('');
  const [rutina, setRutina] = useState(null);
  const [modelo, setModelo] = useState(null);
  const [pensando, setPensando] = useState(false);
  const [leyendo, setLeyendo] = useState(false);
  const foto = useRef(null);
  const P = pluginNativo('FbeApp');
  useEffect(() => {
    if (!P?.iaResponder) return undefined;
    let vivo = true;
    import('../../datos/ia-iphone.js').then((m) => m.estadoIA()).then((e) => { if (vivo) setModelo(e.modelo); }).catch(() => {});
    return () => { vivo = false; };
  }, []);
  const lista = useMemo(() => [...(bib.datos || [])].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')), [bib.datos]);
  const porId = useMemo(() => Object.fromEntries(lista.map((e) => [e.id, e])), [lista]);
  const anadirLineas = (ls) => { const t = (ls || []).join('\n').trim(); if (t) setTexto((x) => (x.trim() ? `${x.trimEnd()}\n${t}` : t)); else aviso('No he leído texto en esa imagen', 'error'); };
  async function escanear() {
    setLeyendo(true);
    try { const r = await P.leerEtiqueta(); if (!r?.cancelado) anadirLineas(r?.lineas); } catch { aviso('No se ha podido abrir el escáner', 'error'); }
    setLeyendo(false);
  }
  async function deCaptura(archivo) {
    if (!archivo) return;
    setLeyendo(true);
    try {
      const { fotoParaModelo } = await import('../../logica/ia-comida.js');
      const r = await P.leerTextoFoto({ base64: await fotoParaModelo(archivo, { lado: 2200, calidad: 0.9 }) });
      anadirLineas(r?.lineas);
    } catch { aviso('No se ha podido leer la imagen', 'error'); }
    setLeyendo(false);
  }
  async function leer() {
    const r = conBiblioteca(leerRutina(texto), lista);
    if (!r.sesiones.length) { aviso('No he encontrado ejercicios con sus series: prueba con «Press banca 4x8» en cada línea', 'error'); return; }
    setRutina(r);
    // En el iPhone con Apple Intelligence: los que no reconoce, el modelo los elige de sus parecidos (como mucho 20)
    if (modelo !== 'si') return;
    const dudas = r.sesiones.flatMap((s, i) => s.ejercicios.map((x, j) => ({ i, j, x }))).filter((d) => !d.x.ejercicio_id && d.x.sugeridos.length).slice(0, 20);
    if (!dudas.length) return;
    setPensando(true);
    const ia = await import('../../datos/ia-iphone.js');
    for (const d of dudas) {
      const e = leerEjercicioElegido(await ia.responder(INSTRUCCIONES_EJERCICIO, textoParaEjercicio(d.x.nombre, d.x.sugeridos), { tope: 8 }).catch(() => null), d.x.sugeridos);
      if (e) setRutina((rr) => cambiar(rr, d.i, d.j, { ejercicio_id: e.id, ejercicio_nombre: e.nombre, deIA: true }));
    }
    setPensando(false);
  }
  const cambiar = (rr, i, j, c) => ({ ...rr, sesiones: rr.sesiones.map((s, k) => (k !== i ? s : { ...s, ejercicios: s.ejercicios.map((x, m) => (m !== j ? x : { ...x, ...c })) })) });
  if (!rutina) {
    return (
      <div class="pila-s imp-rutina">
        <p class="peq secundario">Pega la rutina tal cual (de Notion, un PDF o una nota){P?.leerEtiqueta || P?.leerTextoFoto ? ', o léela de una foto' : ''}: un ejercicio por línea con sus series y repeticiones («Press banca 4x6-8 RIR 2 descanso 3 min») y, si hay varias sesiones, su nombre en una línea («Día 1», «Lunes», «Torso A»).</p>
        <textarea class="area imp-texto" rows={8} value={texto} onInput={(e) => setTexto(e.currentTarget.value)} placeholder={EJEMPLO} aria-label="La rutina, en texto" />
        {(P?.leerEtiqueta || P?.leerTextoFoto) && (
          <div class="fila-envolver">
            {P?.leerEtiqueta && <button type="button" class="btn btn-peq" onClick={escanear} disabled={leyendo}><Icono n="camara" /> Escanear una hoja</button>}
            {P?.leerTextoFoto && <button type="button" class="btn btn-peq" onClick={() => foto.current?.click()} disabled={leyendo}><Icono n="imagen" /> Leer una captura</button>}
            <input ref={foto} type="file" accept="image/*" hidden onChange={(e) => { const f = e.currentTarget.files?.[0]; e.currentTarget.value = ''; deCaptura(f); }} />
            {leyendo && <span class="mini terciario" role="status">Leyendo la imagen en tu iPhone…</span>}
          </div>
        )}
        <button type="button" class="btn btn-primario" style="justify-self:start" disabled={!texto.trim() || !bib.datos} onClick={leer}><Icono n="hecho" /> Leer la rutina</button>
      </div>
    );
  }
  const todos = rutina.sesiones.flatMap((s) => s.ejercicios);
  const sinElegir = todos.filter((x) => !x.ejercicio_id).length;
  return (
    <div class="pila imp-rutina">
      <p class="peq secundario">Revisa lo que he entendido. Lo que no está en tu biblioteca, elígelo tú; lo que dejes sin elegir no se añade. Se crean las sesiones de la primera semana: las demás, en el editor, como siempre.</p>
      {pensando && <p class="mini terciario" role="status">Tu iPhone está buscando en tu biblioteca los que no he reconocido…</p>}
      {rutina.sesiones.map((s, i) => (
        <section key={i} class="panel panel-pad pila-s imp-sesion">
          <div class="campo"><label for={`imp-s-${i}`} class="mini terciario">Sesión {i + 1}</label>
            <input id={`imp-s-${i}`} class="entrada" maxLength={80} value={s.nombre} onInput={(e) => { const v = e.currentTarget.value; setRutina((rr) => ({ ...rr, sesiones: rr.sesiones.map((x, k) => (k === i ? { ...x, nombre: v } : x)) })); }} /></div>
          <ol class="pila-s imp-lista">
            {s.ejercicios.map((x, j) => (
              <li key={j} class={`imp-ej${x.ejercicio_id ? '' : ' imp-falta'}`}>
                <div class="fila-entre">
                  <span class="pila-xs">
                    <span class="mini terciario">{x.texto}</span>
                    {textoPauta(x) && <span class="peq num">{textoPauta(x)}</span>}
                  </span>
                  <button type="button" class="btn btn-icono plano" aria-label={`Quitar «${x.nombre}»`} onClick={() => setRutina((rr) => ({ ...rr, sesiones: rr.sesiones.map((y, k) => (k !== i ? y : { ...y, ejercicios: y.ejercicios.filter((_, m) => m !== j) })) }))}><Icono n="cerrar" /></button>
                </div>
                <select class="selector" aria-label={`Ejercicio de la biblioteca para «${x.nombre}»`} value={x.ejercicio_id || ''} onChange={(e) => { const id = e.currentTarget.value || null; setRutina((rr) => cambiar(rr, i, j, { ejercicio_id: id, ejercicio_nombre: porId[id]?.nombre || null, deIA: false })); }}>
                  <option value="">Sin reconocer: elige uno</option>
                  {x.sugeridos.length > 0 && <optgroup label="Parecidos">{x.sugeridos.map((y) => <option key={`p-${y.id}`} value={y.id}>{y.nombre}</option>)}</optgroup>}
                  <optgroup label="Toda la biblioteca">{lista.map((e) => <option key={e.id} value={e.id}>{e.nombre}</option>)}</optgroup>
                </select>
                {x.deIA && <span class="mini terciario">Elegido por tu iPhone entre los parecidos: compruébalo.</span>}
              </li>
            ))}
          </ol>
        </section>
      ))}
      {rutina.sinLeer.length > 0 && (
        <details class="peq secundario"><summary>Líneas que no he entendido ({rutina.sinLeer.length})</summary>
          <ul>{rutina.sinLeer.map((l, k) => <li key={k} class="mini">{l}</li>)}</ul></details>
      )}
      <p class="peq" role="status">{todos.length} {todos.length === 1 ? 'ejercicio' : 'ejercicios'} en {rutina.sesiones.length} {rutina.sesiones.length === 1 ? 'sesión' : 'sesiones'}{sinElegir ? `; ${sinElegir} sin elegir (no se añadirán)` : ''}.</p>
      <div class="fila-envolver">
        <button type="button" class="btn btn-primario" disabled={todos.length === sinElegir || pensando}
          onClick={() => alListo(rutina.sesiones.map((s) => ({ nombre: (s.nombre || '').trim() || 'Sesión', ejercicios: s.ejercicios.filter((x) => x.ejercicio_id).map(pautaParaGuardar) })).filter((s) => s.ejercicios.length))}>
          <Icono n="hecho" /> Usar esta rutina
        </button>
        <button type="button" class="btn" onClick={() => setRutina(null)}>Volver al texto</button>
      </div>
    </div>
  );
}

// Crea en la primera semana del bloque (ya creado, con tantas sesiones como la rutina) sus nombres y sus ejercicios
export async function ponerSesiones({ api, backend }, bloqueId, sesiones = []) {
  const [semana] = await backend.select('semanas', { eq: { bloque_id: bloqueId, numero: 1 } });
  if (!semana) return;
  const hechas = await backend.select('sesiones', { eq: { semana_id: semana.id }, order: [['orden', 'asc']] });
  for (const [k, s] of sesiones.entries()) {
    const ses = hechas[k];
    if (!ses) break;
    if (s.nombre && s.nombre !== ses.nombre) await api.actualizar('sesiones', ses.id, { nombre: s.nombre.slice(0, 80) });
    if (s.ejercicios.length) await api.nuevasPautas(ses.id, s.ejercicios);
  }
}

