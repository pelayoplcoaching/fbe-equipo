// (4/12/2026, capítulo de volumen, FBE Equipo, punto 16) «Especializar un músculo», en las series por músculo del editor y
// en la ficha del atleta. La app apunta el plan, lo enseña y recuerda cuándo volver a lo de antes; las series las pone el
// coach. Solo con atleta y con la tabla del árbol (migración 123): sin ella, no sale.
import { useState } from 'preact/hooks';
import { useApp, useCarga, Hoja, Segmentos, Icono } from '../comunes.jsx';
import { GRUPOS } from '../../logica/calculos.js';
import { hoyISO, lunesDe } from '../../logica/fechas.js';
import { pautadoPorGrupo, valorDeRango } from '../../logica/volumen.js';
import { tecnicaEspecial, textoTecnicaEspecial } from '../../logica/tecnica-arbol.js';
import { PCTS, SEMANAS, MAX_MUSCULOS, BOTON_ESPECIALIZAR, planEspecial, estadoEspecial, textoEspecial, textoTermina, recordatorioEspecial, sePuedeRecordar } from '../../logica/especializar.js';
import { usePanelCoach } from './PanelLista.jsx';

const primer = (nombre) => String(nombre || '').trim().split(/\s+/)[0] || null;

// lista: las del atleta ([] si no tiene; null si no se puede: no sale nada); pautas: las de la semana que se edita;
// lunesSemana: su lunes; alCambiar: vuelve a pedirlas
export function EspecializarSemana({ atletaId, nombre, lista, pautas, ejercicios, lunesSemana = null, alCambiar }) {
  const [abierto, setAbierto] = useState(false);
  if (!atletaId || !lista) return null;
  const hoy = hoyISO();
  const vigentes = lista.filter((e) => estadoEspecial(e, hoy) === 'vigente');
  return (
    <div class="pila-xs" data-especializar="">
      {(lista.length > 0 || abierto) && <Dentro atletaId={atletaId} nombre={nombre} lista={lista} pautas={pautas} ejercicios={ejercicios} lunesSemana={lunesSemana} abierto={abierto} cerrar={() => setAbierto(false)} alCambiar={alCambiar} />}
      {vigentes.length < MAX_MUSCULOS && <p><button type="button" class="btn-texto mini" data-especializar-abrir="" onClick={() => setAbierto(true)}>{BOTON_ESPECIALIZAR}</button></p>}
    </div>
  );
}

// (aparte, para pedir lo de la lista de atletas, donde va el recordatorio, solo si hay algo que enseñar o que apuntar)
function Dentro({ atletaId, nombre, lista, pautas, ejercicios, lunesSemana, abierto, cerrar, alCambiar }) {
  const { backend, aviso } = useApp();
  const pc = usePanelCoach();
  const hoy = hoyISO();
  // El recordatorio de su tarjeta: se pone, se cambia o se quita con lo que quede (sin pisar uno escrito por el coach)
  const recordar = (quedan) => {
    if (!pc.listo) return false;
    const rs = { ...(pc.ajustes.recordatorios || {}) };
    if (!sePuedeRecordar(rs[atletaId])) return false;
    const r = recordatorioEspecial(quedan.filter((e) => estadoEspecial(e, hoy) === 'vigente'));
    if (r) rs[atletaId] = r; else delete rs[atletaId];
    pc.guardarAjustes({ ...pc.ajustes, recordatorios: rs });
    return !!r;
  };
  const quitar = async (e, dicho) => {
    try {
      const m = await import('../../datos/api-especializar.js');
      await m.quitar(backend, atletaId, e.grupo);
      recordar(lista.filter((x) => x.grupo !== e.grupo));
      aviso(dicho);
      alCambiar?.();
    } catch (err) { aviso(err?.message || 'No se ha podido guardar', 'error'); }
  };
  return (
    <>
      {lista.map((e) => (estadoEspecial(e, hoy) === 'vigente'
        ? <div key={e.grupo} class="pila-xs"><p class="mini fila-envolver fb8-vigente" data-especial={e.grupo}><Icono n="calendario" /><span>{textoEspecial(e)}</span><button type="button" class="btn-texto mini" onClick={() => quitar(e, 'Especialización quitada')}>Quitar</button></p>
          {/* (capítulo de técnicas avanzadas, punto 13) una sugerencia: la técnica la pone el coach */}
          {(() => { const t = tecnicaEspecial(e.grupo, pautas, ejercicios); return t ? <p class="mini secundario" data-especial-tecnica={e.grupo}>{textoTecnicaEspecial(t)}</p> : null; })()}</div>
        : <p key={e.grupo} class="mini fila-envolver" data-especial-fin={e.grupo}><span class="chip aviso fb8-termina"><Icono n="calendario" />{textoTermina(e, primer(nombre), hoy)}</span><button type="button" class="btn btn-peq" onClick={() => quitar(e, 'Hecho')}>Hecho</button></p>))}
      {abierto && <HojaEspecializar atletaId={atletaId} lista={lista} pautas={pautas} ejercicios={ejercicios} lunesSemana={lunesSemana} recordar={recordar} alCerrar={cerrar} alCambiar={alCambiar} />}
    </>
  );
}

function HojaEspecializar({ atletaId, lista, pautas, ejercicios, lunesSemana, recordar, alCerrar, alCambiar }) {
  const { backend, aviso } = useApp();
  const hoy = hoyISO();
  const pg = pautadoPorGrupo(pautas, ejercicios);
  const vigentes = lista.filter((e) => estadoEspecial(e, hoy) === 'vigente');
  const caben = MAX_MUSCULOS - vigentes.length;
  const opciones = GRUPOS.filter(([g]) => valorDeRango(g, pg[g]) > 0 && !lista.some((e) => e.grupo === g));
  const [elegidos, setElegidos] = useState([]);
  const [pct, setPct] = useState(PCTS[0]);
  const [semanas, setSemanas] = useState(8);
  const [ocupado, setOcupado] = useState(false);
  const desde = lunesSemana && lunesSemana >= lunesDe(hoy) ? lunesSemana : lunesDe(hoy);
  const planes = elegidos.map((g) => planEspecial({ grupo: g, antes: valorDeRango(g, pg[g]), pct, semanas, desde })).filter(Boolean);
  const elegir = (g) => setElegidos((xs) => (xs.includes(g) ? xs.filter((x) => x !== g) : xs.length >= caben ? [...xs.slice(1), g] : [...xs, g]));
  const guardar = async (ev) => {
    ev.preventDefault();
    if (!planes.length) return;
    setOcupado(true);
    try {
      const m = await import('../../datos/api-especializar.js');
      for (const p of planes) await m.poner(backend, atletaId, p);
      const puesto = recordar([...lista, ...planes]);
      aviso(puesto ? 'Apuntado. Te lo recordaré en su tarjeta de la lista de atletas' : 'Apuntado');
      alCambiar?.();
      alCerrar();
    } catch (err) { aviso(err?.message || 'No se ha podido guardar', 'error'); } finally { setOcupado(false); }
  };
  return (
    <Hoja titulo={BOTON_ESPECIALIZAR} alCerrar={alCerrar}>
      <form class="pila" onSubmit={guardar} data-especializar-hoja="">
        <p class="peq secundario">Sube uno o dos músculos durante unas semanas y vuelve después a lo de antes. La app lo apunta y te avisa de cuándo volver; las series las pones tú.</p>
        {opciones.length === 0 ? <p class="peq">Esta semana no hay series de ningún músculo que se pueda especializar.</p> : (
          <>
            <div class="pila-xs">
              <span class="peq secundario" id="esp-musculo">{caben > 1 ? 'Músculo (uno o dos)' : 'Músculo'}</span>
              <div class={`fila-envolver fb8-musc${elegidos.length >= caben ? ' fb8-llenos' : ''}`} role="group" aria-labelledby="esp-musculo">
                {opciones.map(([g, n]) => <button type="button" key={g} class="btn btn-peq" data-g={g} aria-pressed={elegidos.includes(g) ? 'true' : 'false'} onClick={() => elegir(g)}>{n}</button>)}
              </div>
            </div>
            <div class="pila-xs">
              <span class="peq secundario">Cuánto subir</span>
              <Segmentos etiqueta="Cuánto subir" opciones={PCTS.map((p) => [p, `${p} %`])} valor={pct} alCambiar={(v) => v != null && setPct(v)} />
            </div>
            <div class="campo"><label for="esp-semanas">Cuántas semanas</label>
              <select id="esp-semanas" class="selector" value={semanas} onChange={(e) => setSemanas(Number(e.currentTarget.value))}>{SEMANAS.map((n) => <option key={n} value={n}>{n} semanas</option>)}</select></div>
            {planes.map((p) => <p key={p.grupo} class="peq fb8-plan" data-especial-plan={p.grupo}><Icono n="calendario" /><span>{textoEspecial(p)}</span></p>)}
            <div class="fila-envolver">
              <button type="submit" class="btn btn-primario" disabled={ocupado || !planes.length}><Icono n="hecho" />Apuntar</button>
              <button type="button" class="btn" onClick={alCerrar}>Cancelar</button>
            </div>
            <p class="mini terciario fb8-nota"><Icono n="alerta" />Tiene poca investigación detrás: úsalo con quien ya lleva tiempo entrenando y se recupera bien. Parte de las series pautadas esta semana; en bíceps y tríceps, de las directas.</p>
          </>
        )}
      </form>
    </Hoja>
  );
}

// En su ficha, bajo «Volumen objetivo»: lo que tiene apuntado (se pone y se quita en el editor)
export function EspecialesFicha({ atleta }) {
  const { backend } = useApp();
  const d = useCarga(() => import('../../datos/api-especializar.js').then((m) => m.deAtleta(backend, atleta.id)).catch(() => []), [atleta.id]);
  const hoy = hoyISO();
  if (!d.datos?.length) return null;
  return (
    <div class="pila-xs" data-especiales-ficha="">
      {d.datos.map((e) => <p key={e.grupo} class="peq">{estadoEspecial(e, hoy) === 'vigente' ? textoEspecial(e) : textoTermina(e, primer(atleta.nombre), hoy)}</p>)}
      <p class="mini terciario">Se apunta y se quita en el editor de su programa, en las series por músculo.</p>
    </div>
  );
}
