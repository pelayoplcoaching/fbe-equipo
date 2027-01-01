// (4/12/2026, capítulo de periodización, entrega 3, migración 126; frases aprobadas por Pelayo a las 10:02) El plan del año
// en la ficha del atleta (pestaña Programa, arriba): sus fases con sus fechas, sus bloques y una nota que solo ves tú; la
// fecha clave y cuánto falta; el aviso de la fase que acaba sin bloque para lo siguiente; los siete planes de partida y, al
// acabar un bloque, qué fase toca, con «Nuevo bloque» apuntando a ella. Opcional: sin la 126 o sin plan, como siempre.
import { useState } from 'preact/hooks';
import { useApp, useCarga, Icono, Hoja } from '../comunes.jsx';
import { Escena } from '../Escena.jsx';
import { Imagen } from '../Imagen.jsx';
import { LineaFases } from '../LineaFases.jsx';
import { perezoso } from '../perezoso.jsx';
import '../conceptos-imagenes.js';
import { hoyISO } from '../../logica/fechas.js';
import { TIPOS_FASE, NOMBRE_TIPO, PLANES, planDe as planPorId, fasesDePlan, semanasDePlan, errorFase, errorClave, dondeEnPlan, textoFaltan,
  avisoSinBloque, bloquesDeFase, faseTrasBloque, textoTocaFase, fechaCorta, lunesDe, masDias } from '../../logica/plan-anual.js';

const datosPlan = () => import('../../datos/api-plan.js');
// (27/12/2026) preparar una fecha: competición de fuerza, Hyrox u oposición. En su trozo
const HojaPreparar = perezoso(() => import('./PrepararFecha.jsx'), 'HojaPreparar', { mientras: null });
const BotonPrueba = perezoso(() => import('./PrepararFecha.jsx'), 'BotonPrueba', { mientras: null });

// bloques: los del atleta ([{ id, numero, nombre, estado, fecha_inicio, fecha_fin, fase_id }]); alNuevoBloque(faseId)
export function PlanAnual({ atleta, bloques = [], alNuevoBloque = null }) {
  const { backend, aviso } = useApp();
  const d = useCarga(() => datosPlan().then((m) => m.planDe(backend, atleta.id)).catch(() => null), [atleta.id], { recuerdo: `plan-anual:${atleta.id}` });
  const [hoja, setHoja] = useState(null);   // { tipo: 'fase', fase? } | { tipo: 'clave' } | { tipo: 'plan' }
  if (!d.datos) return null;
  const hoy = hoyISO();
  const { fases, clave } = d.datos;
  const recargar = () => d.recargar(true);
  const cerrar = (cambio) => { setHoja(null); if (cambio) recargar(); };
  const vacio = !fases.length && !clave;
  const { ahora } = dondeEnPlan(fases, hoy);
  const faltan = textoFaltan(clave, hoy);
  const sinBloque = avisoSinBloque({ fases, bloques, hoy });
  // (16) con su último bloque acabado (y ninguno en marcha ni por empezar), la fase que toca
  const vivos = (bloques || []).filter((b) => ['activo', 'ajustado', 'planificado'].includes(b.estado));
  const ultimo = [...(bloques || [])].filter((b) => b.estado === 'finalizado' && b.fecha_fin).sort((a, b) => String(b.fecha_fin).localeCompare(String(a.fecha_fin)))[0] || null;
  const toca = !vivos.length && ultimo ? faseTrasBloque(fases, ultimo.fecha_fin) : null;
  const quitar = async (f) => {
    try { await (await datosPlan()).quitarFase(backend, f.id); aviso(`Fase quitada: ${f.nombre}`); recargar(); } catch (e) { aviso(e.message, 'error'); }
  };
  return (
    <section class="panel panel-pad pila-s plan-anual" aria-labelledby="plan-anual-t" data-plan-anual="">
      {vacio && <Imagen id="concepto-plan-fases" clase="franja-ilu franja-pegada" tamanos="(min-width: 640px) 560px, 100vw" />}
      <div class="separa">
        <h2 id="plan-anual-t" class="sub-seccion">Plan del año</h2>
        <span class="fila-envolver">
          {vacio && <button type="button" class="btn btn-peq btn-primario" onClick={() => setHoja({ tipo: 'plan' })}>Empezar con un plan</button>}
          <button type="button" class="btn btn-peq" onClick={() => setHoja({ tipo: 'preparar' })}><Icono n="bandera" /> Preparar una fecha</button>
          <button type="button" class="btn btn-peq" onClick={() => setHoja({ tipo: 'fase' })}><Icono n="mas" /> Añadir fase</button>
          <button type="button" class="btn btn-peq" onClick={() => setHoja({ tipo: 'clave' })}><Icono n="calendario" /> Fecha clave</button>
        </span>
      </div>
      {vacio && <p class="peq secundario">Opcional: las fases del año con sus fechas y, si la hay, una fecha clave. Tú ves cuánto falta y qué viene después; {atleta.nombre?.split(' ')[0] || 'el atleta'} ve por dónde va (sin tus notas).</p>}
      {/* (belleza 13.18) con la bandera y la frase más grande */}
      {faltan && <p class="peq fb13-faltan" data-plan-faltan=""><Icono n="bandera" width="18" height="18" style={{ verticalAlign: '-3px', marginRight: 'var(--esp-6)', color: 'var(--morado)' }} /><strong>{faltan}</strong>{clave ? <span class="terciario"> ({fechaCorta(clave.fecha)})</span> : null}</p>}
      {clave && <BotonPrueba atleta={atleta} clave={clave} />}
      {sinBloque && <p class="mini"><span class="chip aviso" data-plan-aviso="">{sinBloque}</span></p>}
      {toca && (
        <p class="peq fila-envolver" data-plan-toca="">
          <span>{textoTocaFase(toca.nombre)}</span>
          {alNuevoBloque && <button type="button" class="btn btn-peq btn-primario" onClick={() => alNuevoBloque(toca.id)}><Icono n="mas" /> Nuevo bloque</button>}
        </p>
      )}
      <LineaFases fases={fases} hoy={hoy} />
      {fases.length > 0 && (
        <ol class="plan-fases">
          {fases.map((f) => {
            const bs = bloquesDeFase(f, bloques);
            const esAhora = ahora?.id === f.id;
            return (
              <li key={f.id} class={`plan-fase fb13-f plan-${f.tipo}${esAhora ? ' plan-ahora' : ''}${String(f.hasta) < hoy ? ' plan-pasada' : ''}`} data-fase={f.id}>
                <div class="separa">
                  <span class="pila-xs">
                    <strong>{f.nombre}{esAhora && <span class="chip morado" style="margin-left:6px">Ahora</span>}</strong>
                    <span class="mini terciario">{NOMBRE_TIPO[f.tipo]} · del {fechaCorta(f.desde)} al {fechaCorta(f.hasta)}</span>
                  </span>
                  <span class="fila-envolver">
                    <button type="button" class="btn-texto mini" onClick={() => setHoja({ tipo: 'fase', fase: f })}>Cambiar</button>
                    <button type="button" class="btn-texto mini" onClick={() => quitar(f)}>Quitar</button>
                  </span>
                </div>
                {bs.length > 0 && <span class="mini">{bs.map((b) => `Bloque ${b.numero}: ${b.nombre}`).join(' · ')}</span>}
                {f.nota && <span class="mini secundario">{f.nota}</span>}
              </li>
            );
          })}
        </ol>
      )}
      {hoja?.tipo === 'preparar' && <HojaPreparar atleta={atleta} fases={fases} clave={clave} alCerrar={cerrar} />}
      {hoja?.tipo === 'fase' && <HojaFase atleta={atleta} fase={hoja.fase || null} fases={fases} alCerrar={cerrar} />}
      {hoja?.tipo === 'clave' && <HojaClave atleta={atleta} clave={clave} alCerrar={cerrar} />}
      {hoja?.tipo === 'plan' && <HojaPlanes atleta={atleta} alCerrar={cerrar} />}
    </section>
  );
}

function HojaFase({ atleta, fase = null, fases = [], alCerrar }) {
  const { backend, aviso } = useApp();
  const hoy = hoyISO();
  // (una nueva empieza el día siguiente a la última)
  const ultima = fases.length ? fases[fases.length - 1] : null;
  const ini = fase?.desde || (ultima && ultima.hasta >= hoy ? masDias(ultima.hasta, 1) : lunesDe(hoy));
  const [f, setF] = useState({ tipo: fase?.tipo || 'musculo', nombre: fase?.nombre || '', desde: String(ini).slice(0, 10), hasta: String(fase?.hasta || masDias(ini, 8 * 7 - 1)).slice(0, 10), nota: fase?.nota || '' });
  const [error, setError] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  const cambiar = (k) => (e) => setF({ ...f, [k]: e.currentTarget.value });
  async function guardar(e) {
    e.preventDefault();
    const nombre = f.nombre.trim() || NOMBRE_TIPO[f.tipo];
    const err = errorFase({ ...f, nombre });
    if (err) { setError(err); return; }
    setOcupado(true);
    try {
      await (await datosPlan()).guardarFase(backend, atleta.id, { ...f, nombre, id: fase?.id || null });
      aviso(fase ? 'Fase guardada' : `Fase añadida: ${nombre}`);
      alCerrar(true);
    } catch (err2) { setError(err2.message); setOcupado(false); }
  }
  return (
    <Hoja titulo={fase ? 'Cambiar la fase' : 'Añadir fase'} alCerrar={() => alCerrar(false)}>
      <form class="pila" onSubmit={guardar} data-plan-hoja-fase="">
        <div class="campo"><label for="pf-tipo">Tipo</label>
          <select id="pf-tipo" class="selector" value={f.tipo} onChange={cambiar('tipo')}>{TIPOS_FASE.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></div>
        <div class="campo"><label for="pf-nombre">Nombre</label><input id="pf-nombre" class="entrada" maxLength={60} placeholder={NOMBRE_TIPO[f.tipo]} value={f.nombre} onInput={cambiar('nombre')} /></div>
        <div class="rejilla-campos">
          <div class="campo"><label for="pf-desde">Desde</label><input id="pf-desde" class="entrada" type="date" required value={f.desde} onInput={cambiar('desde')} /></div>
          <div class="campo"><label for="pf-hasta">Hasta</label><input id="pf-hasta" class="entrada" type="date" required value={f.hasta} min={f.desde} onInput={cambiar('hasta')} /></div>
        </div>
        <div class="campo"><label for="pf-nota">Nota (solo la ves tú)</label><textarea id="pf-nota" class="entrada" rows={3} maxLength={600} value={f.nota} onInput={cambiar('nota')} /></div>
        {error && <p class="error" role="alert">{error}</p>}
        <button class="btn btn-primario btn-grande" disabled={ocupado}>{ocupado ? 'Guardando…' : fase ? 'Guardar' : 'Añadir fase'}</button>
      </form>
    </Hoja>
  );
}

function HojaClave({ atleta, clave = null, alCerrar }) {
  const { backend, aviso } = useApp();
  const [f, setF] = useState({ fecha: clave?.fecha || '', que: clave?.que || '' });
  const [error, setError] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  async function guardar(e) {
    e.preventDefault();
    const err = errorClave(f);
    if (err) { setError(err); return; }
    setOcupado(true);
    try { await (await datosPlan()).ponerClave(backend, atleta.id, f); aviso('Fecha clave guardada'); alCerrar(true); } catch (err2) { setError(err2.message); setOcupado(false); }
  }
  const quitarla = async () => {
    setOcupado(true);
    try { await (await datosPlan()).ponerClave(backend, atleta.id, null); aviso('Fecha clave quitada'); alCerrar(true); } catch (err2) { setError(err2.message); setOcupado(false); }
  };
  return (
    <Hoja titulo="Fecha clave" alCerrar={() => alCerrar(false)}>
      <form class="pila" onSubmit={guardar} data-plan-hoja-clave="">
        <p class="peq secundario">Una competición, una boda, un viaje: el día para el que se prepara. Lo ve también {atleta.nombre?.split(' ')[0] || 'el atleta'}.</p>
        <div class="rejilla-campos">
          <div class="campo"><label for="pc-fecha">Fecha</label><input id="pc-fecha" class="entrada" type="date" required value={f.fecha} onInput={(e) => setF({ ...f, fecha: e.currentTarget.value })} /></div>
          <div class="campo"><label for="pc-que">Qué es</label><input id="pc-que" class="entrada" maxLength={60} placeholder="el campeonato" value={f.que} onInput={(e) => setF({ ...f, que: e.currentTarget.value })} /></div>
        </div>
        {error && <p class="error" role="alert">{error}</p>}
        <span class="fila-envolver">
          <button class="btn btn-primario" disabled={ocupado}>Guardar</button>
          {clave && <button type="button" class="btn" disabled={ocupado} onClick={quitarla}>Quitar la fecha clave</button>}
        </span>
      </form>
    </Hoja>
  );
}

// (9) Los siete planes de partida: elige uno, su fecha (la de inicio o, si lo pide, la fecha clave) y se crean sus fases,
// con sus notas, para ajustarlas después
function HojaPlanes({ atleta, alCerrar }) {
  const { backend, aviso } = useApp();
  const hoy = hoyISO();
  const [id, setId] = useState(PLANES[0].id);
  const [desde, setDesde] = useState(masDias(lunesDe(hoy), 7));
  const [fecha, setFecha] = useState('');
  const [que, setQue] = useState('');
  const [error, setError] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  const plan = planPorId(id);
  const conClave = plan.clave != null;
  const previa = conClave ? (fecha ? fasesDePlan(plan, { clave: fecha }) : []) : fasesDePlan(plan, { desde });
  async function crear(e) {
    e.preventDefault();
    if (conClave) { const err = errorClave({ fecha, que }); if (err) { setError(err); return; } }
    if (!previa.length) { setError('Pon la fecha.'); return; }
    setOcupado(true);
    try {
      await (await datosPlan()).aplicarPlan(backend, atleta.id, plan, { desde, clave: conClave ? { fecha, que } : null });
      aviso(`Plan creado: ${plan.titulo}. Ajusta fechas y notas a tu gusto.`);
      alCerrar(true);
    } catch (err2) { setError(err2.message); setOcupado(false); }
  }
  return (
    <Hoja titulo="Empezar con un plan" alCerrar={() => alCerrar(false)}>
      <Escena id="coach-plan-anual" />
      <form class="pila" onSubmit={crear} data-plan-hoja-planes="">
        <div class="campo"><label for="pp-plan">Plan</label>
          <select id="pp-plan" class="selector" value={id} onChange={(e) => { setId(e.currentTarget.value); setError(null); }}>{PLANES.map((p) => <option key={p.id} value={p.id}>{p.titulo}</option>)}</select></div>
        {conClave ? (
          <div class="rejilla-campos">
            <div class="campo"><label for="pp-fecha">Fecha clave</label><input id="pp-fecha" class="entrada" type="date" required value={fecha} min={hoy} onInput={(e) => setFecha(e.currentTarget.value)} /></div>
            <div class="campo"><label for="pp-que">Qué es</label><input id="pp-que" class="entrada" maxLength={60} placeholder="el campeonato" value={que} onInput={(e) => setQue(e.currentTarget.value)} /></div>
          </div>
        ) : <div class="campo"><label for="pp-desde">Empieza el lunes</label><input id="pp-desde" class="entrada" type="date" required value={desde} onInput={(e) => setDesde(e.currentTarget.value)} /></div>}
        <p class="mini terciario">{semanasDePlan(plan)} semanas en {plan.fases.length} fases{conClave ? ', contadas hacia atrás desde la fecha clave' : ''}. Cada fase lleva una nota para ti: revísala antes de usarla.</p>
        <LineaFases fases={previa} />
        {previa.length > 0 && (
          <ol class="plan-fases plan-previa" aria-label="Así quedaría">
            {previa.map((f, i) => <li key={i} class={`plan-fase plan-${f.tipo}`}><strong>{f.nombre}</strong><span class="mini terciario">del {fechaCorta(f.desde)} al {fechaCorta(f.hasta)}</span><span class="mini secundario">{f.nota}</span></li>)}
          </ol>
        )}
        {error && <p class="error" role="alert">{error}</p>}
        <button class="btn btn-primario btn-grande" disabled={ocupado}>{ocupado ? 'Creando…' : 'Crear las fases'}</button>
      </form>
    </Hoja>
  );
}
