// (1/1/2027, pedido de Pelayo) «Borradores de todos»: dentro de la revisión semanal. De una vez, la semana que viene de cada
// atleta según FBE, en borrador; y luego, uno a uno, se abre, se mira y se publica. Aquí nunca se publica nada.
import { useEffect, useRef, useState } from 'preact/hooks';
import { useApp, Icono, Cargando, ErrorCaja } from '../comunes.jsx';
import { HojaProgramar } from './RevisionTodo.jsx';
import { desdeISO, sumarDias, fmtCorta } from '../../logica/fechas.js';
import { textoCuenta } from '../../logica/borradores-semana.js';
import { leerBorradores, prepararTodos, lunesObjetivo } from '../../datos/borradores-semana.js';

const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const semanaDel = (lunes) => { const a = desdeISO(lunes), b = desdeISO(sumarDias(lunes, 6)); return `del ${a.getDate()}${a.getMonth() === b.getMonth() ? '' : ` de ${MES[a.getMonth()]}`} al ${b.getDate()} de ${MES[b.getMonth()]}`; };
// Por qué no se le prepara solo, y qué se puede hacer
const PORQUE = {
  sin_terminar: (x) => `Lleva ${x.hechas} de ${x.total} sesiones de esta semana`,
  nada_hecho: () => 'No hizo ninguna sesión de la semana anterior: no hay de dónde partir',
  tuya: (x) => `Su semana ${x.numero ?? ''} ya la has empezado tú: no la toco`.replace('  ', ' '),
  acaba: () => 'Su bloque termina esta semana: le toca uno nuevo',
  bloque_nuevo: () => 'Empieza bloque nuevo ese lunes, y está en borrador',
  esta_vacia: () => 'Tampoco tiene publicada la semana que corre',
  pausa: () => 'Esa semana está en pausa',
  error: (x) => `No se ha podido: ${x.error}`,
};
const NOMBRES = (xs) => xs.map((x) => x.nombre.split(' ')[0]).join(', ');

export function BorradoresTodos({ hoy, abrirAtleta, alVolver }) {
  const { api, backend, aviso } = useApp();
  const [filas, setFilas] = useState(null);
  const [error, setError] = useState(null);
  const [nota, setNota] = useState(false);
  const [marcha, setMarcha] = useState(null);   // { hechos, total } mientras prepara
  const [abierta, setAbierta] = useState(null); // la fila abierta en el editor
  const parar = useRef(false);
  const vivo = useRef(true);
  useEffect(() => () => { vivo.current = false; parar.current = true; }, []);
  // (quien ya no falta es que se ha publicado: se queda en la lista, con su marca, hasta salir)
  const leer = async () => {
    try {
      const xs = await leerBorradores({ api, backend }, hoy);
      if (!vivo.current) return;
      setFilas((antes) => {
        const de = Object.fromEntries((antes || []).map((x) => [x.atleta_id, x])), ahora = new Set(xs.map((x) => x.atleta_id));
        return [...xs.map((x) => (x.estado === 'borrador' && de[x.atleta_id]?.mirar ? { ...x, mirar: de[x.atleta_id].mirar, cuenta: de[x.atleta_id].cuenta } : x)),
          ...(antes || []).filter((x) => !ahora.has(x.atleta_id)).map((x) => ({ ...x, estado: 'publicada' }))].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
      });
      setError(null);
    } catch (e) { if (vivo.current) setError(e); }
  };
  useEffect(() => { leer(); }, []);

  if (error && !filas) return <ErrorCaja error={error} reintentar={leer} />;
  const de = (...es) => (filas || []).filter((x) => es.includes(x.estado));
  const porHacer = de('por_preparar'), listos = de('borrador'), publicadas = de('publicada');
  const resto = (filas || []).filter((x) => PORQUE[x.estado]);
  // (de viernes a domingo, todos son de la semana que viene; un lunes puede haber de la que empieza y de la siguiente)
  const deQue = [...new Set((resto.length === (filas || []).length ? filas || [] : (filas || []).filter((x) => x.estado !== 'sin_terminar')).map((x) => x.objetivo))];
  const titulo = deQue.length > 1 ? 'Borradores de la semana' : `Borradores ${semanaDel(deQue[0] || lunesObjetivo(hoy))}`;
  const lanzar = async (cuales) => {
    if (marcha || !cuales.length) return;
    parar.current = false;
    setMarcha({ hechos: 0, total: cuales.length });
    let bien = 0;
    try {
      await prepararTodos({ api, backend }, cuales, { hoy, nota, parar: () => parar.current,
        alAvanzar: (id, res) => {
          if (res.estado === 'borrador') bien += 1;
          if (!vivo.current) return;
          setFilas((xs) => xs.map((x) => (x.atleta_id === id ? { ...x, ...res, numero: res.numero ?? x.numero } : x)));
          setMarcha((m) => (m ? { ...m, hechos: m.hechos + 1 } : m));
        } });
      if (vivo.current) aviso(bien === 1 ? '1 borrador preparado' : `${bien} borradores preparados`, bien ? 'ok' : 'error');
    } catch (e) { aviso(e?.message || 'No se ha podido preparar', 'error'); } finally { if (vivo.current) setMarcha(null); }
  };
  const fila = (x, accion) => (
    <li key={x.atleta_id} class="rev-borrador" data-estado={x.estado} data-borrador-de={x.atleta_id}>
      <span class="rev-borrador-txt">
        <strong>{x.nombre}</strong>
        <span class="peq secundario">{PORQUE[x.estado] ? PORQUE[x.estado](x) : x.estado === 'publicada' ? 'Publicada' : textoCuenta(x.cuenta)}</span>
        {x.mirar?.length > 0 && x.estado === 'borrador' && <span class="fila-envolver rev-borrador-mirar">{x.mirar.map((t) => <span key={t} class="chip aviso">{t}</span>)}</span>}
      </span>
      {accion}
    </li>
  );
  return (
    <div class="pila">
      <div class="panel panel-pad pila-s rev-borradores">
        <div><button type="button" class="btn btn-peq" disabled={!!marcha} onClick={alVolver}><span aria-hidden="true">‹</span> Volver a la revisión</button></div>
        <h2>{titulo}</h2>
        <p class="peq secundario">La app prepara la semana de cada uno con tus reglas, igual que si abrieras «Programar según FBE» en su ficha, y la deja en borrador. Nadie ve nada hasta que la publiques tú.</p>
        {!filas ? <Cargando texto="Mirando a quién le falta la semana" /> : !filas.length ? <p class="peq">Todos tienen ya publicada la semana que viene.</p> : marcha ? (
          <>
            <p class="peq" role="status"><strong class="num">{marcha.hechos} de {marcha.total}</strong> preparados. No cierres la app.</p>
            <div class="barra-revision" role="progressbar" aria-label="Borradores preparados" aria-valuemin="0" aria-valuemax={marcha.total} aria-valuenow={marcha.hechos}><span style={{ width: `${Math.round((marcha.hechos / marcha.total) * 100)}%` }} /></div>
            <div><button type="button" class="btn btn-peq" onClick={() => { parar.current = true; }}>Parar</button></div>
          </>
        ) : porHacer.length > 0 ? (
          <>
            <label class="rev-marcar rev-opcion"><input type="checkbox" checked={nota} onChange={(e) => setNota(e.currentTarget.checked)} /> <span>Escribir también la nota de la semana, con lo que le cambia a cada uno (la verás antes de publicar)</span></label>
            <div><button type="button" class="btn btn-primario" data-preparar-todos="" onClick={() => lanzar(porHacer)}><Icono n="diana" /> {porHacer.length === 1 ? `Preparar el de ${porHacer[0].nombre.split(' ')[0]}` : `Preparar ${porHacer.length} borradores`}</button></div>
            {porHacer.length > 1 && <p class="mini terciario">{NOMBRES(porHacer)}.</p>}
          </>
        ) : listos.length > 0 ? <p class="peq">Todo lo que se podía preparar está preparado. Ábrelos, míralos y publícalos.</p> : null}
      </div>
      {listos.length > 0 && (
        <section class="pila-s" aria-label="Por revisar y publicar">
          <h2 class="sub-seccion">Por revisar y publicar ({listos.length})</h2>
          <div class="panel"><ul class="lista">{listos.map((x) => fila(x, <button type="button" class="btn btn-peq btn-primario" disabled={!!marcha} aria-label={`Abrir la semana de ${x.nombre}`} onClick={() => setAbierta(x)}>Abrir</button>))}</ul></div>
        </section>
      )}
      {resto.length > 0 && (
        <section class="pila-s" aria-label="Sin preparar">
          <h2 class="sub-seccion">Sin preparar ({resto.length})</h2>
          <div class="panel"><ul class="lista">{resto.map((x) => fila(x, x.estado === 'sin_terminar' && x.hechas > 0 ? <button type="button" class="btn btn-peq" disabled={!!marcha} aria-label={`Prepararlo ya: ${x.nombre}`} onClick={() => lanzar([{ ...x, forzar: true }])}>Prepararlo ya</button>
            : x.estado === 'error' ? <button type="button" class="btn btn-peq" disabled={!!marcha} aria-label={`Reintentar con ${x.nombre}`} onClick={() => lanzar([x])}>Reintentar</button>
              : <button type="button" class="btn btn-peq" disabled={!!marcha} aria-label={`Abrir el programa de ${x.nombre}`} onClick={() => setAbierta(x)}>Abrir</button>))}</ul></div>
        </section>
      )}
      {publicadas.length > 0 && (
        <section class="pila-s" aria-label="Publicadas">
          <h2 class="sub-seccion">Publicadas ({publicadas.length})</h2>
          <div class="panel"><ul class="lista">{publicadas.map((x) => fila(x, <span class="chip ok"><Icono n="hecho" /> Publicada</span>))}</ul></div>
        </section>
      )}
      {abierta && <HojaProgramar f={{ atleta_id: abierta.atleta_id, nombre: abierta.nombre, bloque: { id: abierta.bloque_id } }} modo="semana" abrirAtleta={abrirAtleta} alCerrar={() => { setAbierta(null); leer(); }} />}
    </div>
  );
}
