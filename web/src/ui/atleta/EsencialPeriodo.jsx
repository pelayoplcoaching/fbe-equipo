// (4/12/2026, capítulo de periodización, entrega 4: FBE Esencial; frases aprobadas por Pelayo a las 10:02) Lo que va a
// meses vista para quien va por su cuenta: la descarga ofrecida (punto 4, P: 'descarga_ofrecida', en Hoy, dentro de lo de
// arriba), «¿Y ahora qué?» al acabar las 12 semanas (punto 5), el final de una
// especialización (6) y la temporada con menos tiempo (7, P: 'temporada_corta'). Lo que se recuerda va
// en el árbol (123), con el prefijo 'periodo'. Sin la 123, no sale nada de lo que necesita recordar.
import { useState, useEffect } from 'preact/hooks';
import { useApp, useCarga, Icono, Hoja } from '../comunes.jsx';
import { perezoso } from '../perezoso.jsx';
import { Arte, ArteMini } from './EsencialArte.jsx';
import { CalendarioCasa } from './CalendarioCasa.jsx';
import { fechaCorta } from '../../logica/esencial-vida.js';
import { hoyISO } from '../../logica/fechas.js';
import { recomendar, rutinaDe } from '../../logica/esencial-catalogo.js';
import { encendido } from '../../logica/esencial-respuestas.js';
import { textoOfrecer, BOTONES_OFRECER, TEXTO_ACEPTADA, queAhora, finEspecial, CLAVE_ESPECIAL, CLAVE_TEMPORADA, MAS_ESPECIAL, enTemporada, temporadaAcabada, temporadaValida, textoTemporadaPuesta, textoEnTemporada, textoFinTemporada,
  BOTON_VOLVER_YA, PREGUNTA_TEMPORADA, TEMPORADA } from '../../logica/periodo-esencial.js';

import { bloqueActual, lineaBloque, nombreDeBloque, tocaCintura, CLAVE_BLOQUE, TEXTOS_BLOQUE } from '../../logica/bloques-esencial.js';
const HojaBloque = perezoso(() => import('./EsencialBloques.jsx'), 'default', { mientras: null });
const HojaPruebas = perezoso(() => import('./EsencialPruebas.jsx'), 'HojaPruebas', { mientras: null });

// (lo apagado se enseña en la demo con «?previa=1», como en el resto de FBE Esencial)
export function usePreviaPeriodo() {
  const { modo } = useApp();
  try { return modo === 'demo' && /[?&]previa=1(&|$)/.test(location.search); } catch { return false; }
}
// (quien guarda algo del periodo lo dice con «fbe-periodo»: la línea de la temporada en «Tu rutina» lo vuelve a leer)
const avisarPeriodo = () => { try { window.dispatchEvent(new Event('fbe-periodo')); } catch { /* sin eventos */ } };
const masDias = (iso, n) => new Date(Date.parse(`${iso}T12:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
const usaPeriodo = (backend, atletaId) => import('../../datos/api-arbol.js').then(async (m) => ((await m.hay123(backend)) ? m.estadosArbol(backend, atletaId, 'periodo') : null)).catch(() => null);
const guardar = (backend, atletaId, clave, valor) => import('../../datos/api-arbol.js').then((m) => m.guardarArbol(backend, atletaId, clave, valor)).catch(() => false);

// ---------- (4) La descarga ofrecida ----------
// alContestar(si): para que Hoy vuelva a leer sus notas (con «Sí», la semana que viene sale como suave)
export function DescargaOfrecida({ alContestar = null }) {
  const { api, backend, atleta, aviso } = useApp();
  const d = useCarga(() => import('../../datos/api-periodo.js').then((m) => m.ofertaDescarga(api, backend, atleta.id)).catch(() => null), [atleta.id]);
  const [dicho, setDicho] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  if (d.cargando || !d.datos || dicho) return null;
  const contestar = async (si) => {
    if (ocupado) return;
    setOcupado(true);
    const ok = await import('../../datos/api-periodo.js').then((m) => m.contestarDescarga(backend, atleta.id, { si, estado: d.datos.estado })).catch(() => false);
    setOcupado(false);
    if (!ok) { aviso('No se ha podido guardar. Prueba otra vez.'); return; }
    setDicho(true);
    if (si) aviso(TEXTO_ACEPTADA);
    alContestar?.(si);
  };
  return (
    <section class="nota-coach vid-descarga" aria-label="Una semana suave" data-descarga-ofrecida="">
      <div class="pila-s">
        <Arte id="esencial-descarga-ofrecida" />
        <span class="peq">{textoOfrecer(d.datos.semanas)}</span>
        <div class="fila-envolver">
          <button type="button" class="btn btn-primario btn-peq" disabled={ocupado} onClick={() => contestar(true)}>{BOTONES_OFRECER[0]}</button>
          <button type="button" class="btn btn-peq" disabled={ocupado} onClick={() => contestar(false)}>{BOTONES_OFRECER[1]}</button>
        </div>
      </div>
    </section>
  );
}

// ---------- (5) «¿Y ahora qué?» ----------
// s: situacionRutina; estancados: los que llevan tres semanas sin subir; elegir(nombre, texto); abrir(nombre): su ficha
export function QueAhora({ s, estancados = 0, cuestionario = null, rutina = '', elegir, abrir, siNo = null }) {
  const { api, backend, atleta } = useApp();
  const d = useCarga(() => import('../../datos/api-esencial.js').then((m) => m.subenUltimas(api, backend, atleta.id)).catch(() => null), [atleta.id, s.bloque?.id, s.semanas]);
  const sig = (() => { try { return recomendar({ cuestionario: cuestionario || {}, gustos: cuestionario?.gustos || {}, actual: s.bloque?.nombre || null })[0]?.rutina || null; } catch { return null; } })();
  const q = d.cargando ? null : queAhora({ semanas: s.semanas, rutina, suben: d.datos?.suben || 0, total: d.datos?.total || 0, estancados, siguiente: sig ? { nombre: sig.nombre, titulo: rutinaDe(sig.nombre)?.titulo || sig.nombre } : null });
  if (!q) return siNo;
  return (
    <div class="pila-xs" data-que-ahora={q.tipo}>
      <p class="peq"><strong>{q.cabecera}</strong> {q.texto}</p>
      <span class="fila-envolver">
        <button type="button" class="btn btn-peq btn-primario" onClick={() => (q.tipo === 'seguir' ? elegir(s.bloque.nombre, 'Sigues con tu rutina: la semana que viene, suave', { suave: true }) : abrir(sig?.nombre))}>{q.boton}</button>
        <button type="button" class="btn btn-peq" onClick={() => abrir(null)}>{q.otra}</button>
      </span>
    </div>
  );
}

// ---------- (27/12/2026, las seis mejoras de FBE Esencial, 1; clave 'bloques') Su bloque de 12 semanas ----------
// En qué bloque está y qué semana es: { b: bloqueActual() | null, estado, recargar }. Sin la 123, o apagado, b es null y todo
// sigue como antes («¿Y ahora qué?»)
export function useBloque(p, si = true) {
  const { backend, atleta } = useApp();
  const est = useCarga(() => (si ? usaPeriodo(backend, atleta.id) : Promise.resolve(null)), [atleta.id, si]);
  useEffect(() => {
    const oir = () => est.recargar?.(true);
    window.addEventListener('fbe-periodo', oir);
    return () => window.removeEventListener('fbe-periodo', oir);
  }, []);
  if (!si || !est.datos) return { b: null, estado: null, listo: !si || !est.cargando };
  const inicio = (p?.bloques || []).filter((x) => x.estado !== 'cancelado' && x.fecha_inicio).map((x) => String(x.fecha_inicio).slice(0, 10)).sort()[0] || null;
  const estado = est.datos[CLAVE_BLOQUE] || null;
  return { b: bloqueActual({ estado, inicio, rutina: p?.bloque?.nombre || null, hoy: hoyISO() }), estado, listo: true };
}
const claveLuego = (id) => `fbe-bloque-luego:${id}`;
const leerLuego = (id) => { try { return localStorage.getItem(claveLuego(id)); } catch { return null; } };
export const bloqueLuego = (id, hoy = hoyISO()) => { const x = leerLuego(id); return !!x && x > hoy; };
// En «Tu rutina»: la línea del bloque y, desde su última semana, «Tu siguiente bloque». enHoy: con «Ahora no» (dos semanas)
export function MiBloque({ p, b, estado = null, cuestionario = null, estancados = 0, enHoy = false, yaDicho = false, alCambiar = null }) {
  const { atleta } = useApp();
  const [hoja, setHoja] = useState(null);   // null | 'bloque' | 'cintura'
  const [luego, setLuego] = useState(false);
  if (!b) return null;
  const linea = lineaBloque(b);
  const callado = enHoy && (luego || bloqueLuego(atleta.id));
  return (
    <div class="pila-xs" data-mi-bloque={b.acaba ? 'acaba' : b.siguiente ? 'elegido' : 'dentro'}>
      {linea && <p class="peq"><strong>{linea}</strong></p>}
      {b.siguiente && !yaDicho && <p class="peq secundario">Desde el {fechaCorta(b.siguiente.desde)}: {nombreDeBloque(b.siguiente.id)}.</p>}
      {tocaCintura(b) && !enHoy && (
        <span class="fila-envolver"><span class="peq secundario">Esta semana, mídete la cintura: en este bloque cuenta tanto como los kilos.</span>
          <button type="button" class="btn btn-peq" onClick={() => setHoja('cintura')}>Medirla</button></span>
      )}
      {b.acaba && !callado && (
        <>
          <Arte id="esencial-bloque-siguiente" />
          <p class="peq secundario">{TEXTOS_BLOQUE.acaba(b.semana)}</p>
          <span class="fila-envolver">
            <button type="button" class="btn btn-peq btn-primario" onClick={() => setHoja('bloque')}>Ver mi siguiente bloque</button>
            {enHoy && <button type="button" class="btn btn-peq" onClick={() => { try { localStorage.setItem(claveLuego(atleta.id), masDias(hoyISO(), 14)); } catch { /* */ } setLuego(true); }}>Ahora no</button>}
          </span>
        </>
      )}
      {hoja === 'bloque' && <HojaBloque p={p} b={b} estado={estado} cuestionario={cuestionario} estancados={estancados} alCerrar={() => setHoja(null)} alGuardar={() => { avisarPeriodo(); alCambiar?.(); }} />}
      {hoja === 'cintura' && <HojaPruebas p={p} inicial="cintura" alCerrar={() => setHoja(null)} />}
    </div>
  );
}
// En «Tu trimestre», en lugar de «seguir» y «cambiar de rutina», cuando su bloque acaba
export function BloqueTrimestre({ p, cuestionario = null, recargar = null, siNo = null }) {
  const bl = useBloque(p, encendido('bloques', usePreviaPeriodo()));
  return bl.b?.acaba && !bl.b.siguiente ? <MiBloque p={p} b={bl.b} estado={bl.estado} cuestionario={cuestionario} alCambiar={() => recargar?.()} /> : siNo;
}

// ---------- (6) El final de una especialización ----------
export function FinEspecial({ s, actual, anterior = null, elegir, abrir }) {
  const { backend, atleta, aviso } = useApp();
  const est = useCarga(() => usaPeriodo(backend, atleta.id), [atleta.id]);
  const [mas, setMas] = useState(null);
  if (est.cargando || !est.datos) return null;
  const e = { ...(est.datos[CLAVE_ESPECIAL] || {}), ...(mas != null ? { mas } : {}) };
  if (e.rutina && e.rutina !== s.bloque?.nombre) e.mas = 0;
  const musculo = String(actual?.titulo || '').replace(/^Especializaci\u00f3n de /, '') || 'ese músculo';
  const f = finEspecial({ esEspecial: actual?.familia === 'esp', semanas: s.semanas, musculo, anterior, estado: e });
  if (!f) return null;
  const dosMas = async () => {
    const n = (Number(e.mas) || 0) + MAS_ESPECIAL;
    setMas(n);
    const ok = await guardar(backend, atleta.id, CLAVE_ESPECIAL, { mas: n, rutina: s.bloque.nombre });
    aviso(ok ? 'Dos semanas más con ella' : 'No se ha podido guardar. Prueba otra vez.');
  };
  return (
    <div class="pila-xs" data-fin-especial="">
      <p class="peq">{f.texto}</p>
      <span class="fila-envolver">
        <button type="button" class="btn btn-peq btn-primario" onClick={() => (anterior ? elegir(anterior.nombre, `Vuelves a tu rutina: ${anterior.titulo}`) : abrir(null))}>{f.botones[0]}</button>
        <button type="button" class="btn btn-peq" onClick={dosMas}>{f.botones[1]}</button>
      </span>
    </div>
  );
}

// ---------- (7) La temporada con menos tiempo ----------
// En «Tu rutina»: mientras dura, la línea y «Volver ya a mi rutina»; al acabar, una vez, «Se acabó la temporada corta…»
export function TemporadaCorta({ rutina = '' }) {
  const { backend, atleta, aviso } = useApp();
  const est = useCarga(() => usaPeriodo(backend, atleta.id), [atleta.id]);
  const [puesto, setPuesto] = useState(null);
  useEffect(() => {
    const oir = () => { setPuesto(null); est.recargar?.(true); };
    window.addEventListener('fbe-periodo', oir);
    return () => window.removeEventListener('fbe-periodo', oir);
  }, []);
  if (est.cargando || !est.datos) return null;
  const hoy = hoyISO();
  const e = puesto ?? est.datos[CLAVE_TEMPORADA] ?? null;
  const cambiar = async (nuevo, dicho) => {
    setPuesto(nuevo);
    const ok = await guardar(backend, atleta.id, CLAVE_TEMPORADA, nuevo);
    if (!ok) { setPuesto(null); aviso('No se ha podido guardar. Prueba otra vez.'); return; }
    if (dicho) aviso(dicho);
  };
  if (enTemporada(e, hoy)) {
    return (
      <div class="pila-xs" data-temporada-corta="">
        {/* (5/12/2026, belleza 13.40 y 13.41) la temporada en su tarjeta con el reloj, y «Volver ya…» con su icono.
            (ronda B) el dibujo, pequeño y al lado (la tarjeta de «Tu rutina» se hacía muy alta), y la fecha en negrita */}
        <div class="fbB13-temp-fila"><ArteMini id="esencial-temporada-corta" />
          <p class="peq fb13-temp"><Icono n="reloj" width={16} height={16} /> <span>{textoEnTemporada(e.hasta).split(/(\d+\/\d+)/).map((x, i) => (i % 2 ? <b key={i}>{x}</b> : x))}</span></p></div>
        <span class="fila-envolver"><button type="button" class="btn btn-peq plano fb13-volver" onClick={() => cambiar({ ...e, quitada: hoy }, 'Vuelves a tu rutina')}><Icono n="reiniciar" />{BOTON_VOLVER_YA}</button></span>
      </div>
    );
  }
  if (temporadaAcabada(e, hoy)) {
    return (
      <div class="pila-xs" data-temporada-corta-fin="">
        {/* (5/12/2026, belleza ronda B) el final de la temporada, con el verde de lo conseguido, y «Vale» con su check */}
        <p class="peq fbB13-fin"><Icono n="hecho" width={16} height={16} /><span>{textoFinTemporada(rutina)}</span></p>
        <span class="fila-envolver"><button type="button" class="btn btn-peq" onClick={() => cambiar({ ...e, vista: hoy }, null)}><Icono n="hecho" /> Vale</button></span>
      </div>
    );
  }
  return null;
}

// La hoja de «¿Qué necesitas?»: «Viene una temporada con menos tiempo» → «¿De cuándo a cuándo?»
export function HojaTemporada({ alCerrar, alGuardar = null }) {
  const { backend, atleta, aviso } = useApp();
  const hoy = hoyISO();
  const [desde, setDesde] = useState(hoy);
  const [hasta, setHasta] = useState(() => masDias(hoy, 27));
  const [error, setError] = useState(null);
  const vale = temporadaValida(desde, hasta, hoy);
  const poner = async () => {
    if (!vale) { setError(`De una a ${TEMPORADA.maxSemanas} semanas, y que no haya pasado ya.`); return; }
    const ok = await guardar(backend, atleta.id, CLAVE_TEMPORADA, { desde, hasta, puesta: hoy });
    if (!ok) { setError('No se ha podido guardar. Prueba otra vez.'); return; }
    aviso(textoTemporadaPuesta(desde, hasta));
    avisarPeriodo();
    alGuardar?.();
    alCerrar();
  };
  return (
    <Hoja titulo="Una temporada con menos tiempo" alCerrar={alCerrar}>
      <div class="pila">
        <Arte id="esencial-temporada-corta" />
        <p class="secundario">Exámenes, un pico de trabajo, un bebé: esas semanas, tu plan mínimo (dos días cortos) sin tener que pedirlo cada lunes. Al acabar, vuelves a tu rutina.</p>
        <strong>{PREGUNTA_TEMPORADA}</strong>
        {/* el calendario de la casa, como el del viaje: el primer toque es el primer día; el segundo, el último */}
        <div class="vid-fechas clc-resumen" aria-live="polite">
          <span class="clc-fecha" data-on={desde && !hasta ? undefined : ''}><span class="mini terciario">Desde el</span><strong>{desde ? fechaCorta(desde) : 'Toca el día'}</strong></span>
          <span class="clc-fecha" data-on={desde && !hasta ? '' : undefined}><span class="mini terciario">Hasta el</span><strong>{hasta ? fechaCorta(hasta) : desde ? 'Toca el último' : '—'}</strong></span>
        </div>
        <CalendarioCasa tramo valor={{ desde, hasta }} alCambiar={(t) => { setDesde(t.desde); setHasta(t.hasta); setError(null); }} min={hoy} max={masDias(hoy, 7 * (TEMPORADA.maxSemanas + 8))} etiqueta="Las fechas de tu temporada" />
        {error && <p class="error" role="alert">{error}</p>}
        <button type="button" class="btn btn-primario btn-grande" disabled={!desde || !hasta} onClick={poner}>Ponerla</button>
      </div>
    </Hoja>
  );
}
