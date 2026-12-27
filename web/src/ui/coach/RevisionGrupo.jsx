// (27/12/2026, encargo de Pelayo) «Sin novedad», arriba de la revisión semanal: la app agrupa a quienes cumplen todo lo que él ha
// decidido, los ve por encima y los da por revisados de una vez, con «Deshacer». Los demás, uno a uno, con el porqué de cada uno. La
// semana que viene solo se publica si él marca la casilla, y solo la que ya tenía preparada: aquí no se programa ni se cambia nada.
import { useEffect, useMemo, useState } from 'preact/hooks';
import { useApp, useCarga, Hoja, Icono, Segmentos } from '../comunes.jsx';
import { repartirGrupo, lineaGrupo, destinatariosGrupo, normaLimpia, cualNorma, NORMAS, NOMBRE_NORMA, CONDICIONES, SESIONES_NORMA, PROGRESO_NORMA, SEGUIDAS_NORMA } from '../../logica/revision-grupo.js';
import { leerNorma, guardarNorma, extrasGrupo, borradoresDe, aprobarGrupo, deshacerGrupo, enGrupoAqui } from '../../datos/api-revision-grupo.js';
import { olvidarBandeja } from './RevisionTodo.jsx';
import { HojaLote } from './RevisionDetalle.jsx';
import { Imagen } from '../Imagen.jsx';

const primer = (n) => String(n || '').trim().split(/\s+/)[0];
const enumerar = (xs) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} y ${xs[xs.length - 1]}`);

// Quién va en el grupo. filas: las que cuentan, con su progreso (undefined: aún no ha llegado). → null mientras no se sabe
export function useGrupo({ filas, lunes, activo }) {
  const { api, backend } = useApp();
  const norma = useCarga(() => (activo ? leerNorma(backend).catch(() => normaLimpia(null)) : Promise.resolve(null)), [activo]);
  const ids = filas.map((f) => f.atleta_id).sort().join();
  const extras = useCarga(() => (activo && lunes ? extrasGrupo(api, backend, filas, lunes).catch(() => ({})) : Promise.resolve(null)), [activo, lunes, ids]);
  const [mia, setMia] = useState(null);
  const n = mia || norma.datos;
  const conProgreso = filas.every((f) => f.progreso !== undefined);
  const reparto = useMemo(() => {
    if (!activo || !n || !extras.datos || !conProgreso) return null;
    const aqui = enGrupoAqui();
    const xs = filas.map((f) => ({ ...f, historial: (f.historial || []).map((h) => (h.enGrupo || !(aqui[h.lunes] || []).includes(f.atleta_id) ? h : { ...h, enGrupo: true })) }));
    return repartirGrupo(xs, n, { lunes, extras: extras.datos });
  }, [activo, n, extras.datos, conProgreso, filas, lunes]);
  return reparto && { ...reparto, norma: n, extras: extras.datos, guardar: async (x) => { setMia(normaLimpia(x)); await guardarNorma(backend, x); } };
}

// g: lo de useGrupo; alMarcar(ids, cambios): pinta en la lista lo que se ha dado por revisado (o se ha deshecho); alUno(id): uno a uno
export function GrupoSinNovedad({ g, lunes, alMarcar, alUno, alRecargar }) {
  const { api, backend, aviso } = useApp();
  const [fuera, setFuera] = useState(() => new Set());
  const [publicar, setPublicar] = useState(false);
  const [avance, setAvance] = useState(null);      // { n, de } mientras se aprueba
  const [hechos, setHechos] = useState(null);      // las filas del último «dar por revisados», para escribirles
  const [hoja, setHoja] = useState(null);          // 'norma' | 'mensaje'
  const { grupo, resto, norma, extras } = g;
  const elegidos = grupo.filter((f) => !fuera.has(f.atleta_id));
  const claves = grupo.map((f) => f.atleta_id).join();
  const borr = useCarga(() => borradoresDe(backend, grupo, lunes).catch(() => ({})), [claves, lunes]);
  const B = borr.datos || {};
  const listas = elegidos.filter((f) => B[f.atleta_id]?.estado === 'lista'), copias = elegidos.filter((f) => B[f.atleta_id]?.estado === 'copia');
  useEffect(() => { if (!listas.length) setPublicar(false); }, [listas.length]);

  const aprobar = async () => {
    setAvance({ n: 0, de: elegidos.length });
    const semanas = publicar ? Object.fromEntries(listas.map((f) => [f.atleta_id, B[f.atleta_id].semanaId])) : {};
    const r = await aprobarGrupo(api, backend, elegidos, { lunes, semanas, alAvanzar: (n) => setAvance({ n, de: elegidos.length }) });
    olvidarBandeja(); setAvance(null); setPublicar(false);
    const ids = r.bien.map((x) => x.atleta_id);
    alMarcar(r.bien.map((x) => [x.atleta_id, { hecha: true, ...(x.semanaId ? { proxima: 'publicada' } : {}) }]));
    setHechos(elegidos.filter((f) => ids.includes(f.atleta_id)));
    // (al irse la lista, la pantalla se queda abajo: vuelve a la tarjeta, que es donde pone lo que ha pasado)
    requestAnimationFrame(() => document.querySelector('[data-grupo-sin-novedad]')?.scrollIntoView({ block: 'center' }));
    const nPub = r.bien.filter((x) => x.semanaId).length;
    const dicho = `${ids.length === 1 ? '1 revisado' : `${ids.length} revisados`}${nPub ? ` y ${nPub === 1 ? '1 semana publicada' : `${nPub} semanas publicadas`}` : ''}`;
    const mal = [r.mal.length ? `no se ha podido con ${enumerar(r.mal.map(primer))}` : '', r.sinPublicar.length ? `sin publicar la semana de ${enumerar(r.sinPublicar.map(primer))}` : ''].filter(Boolean);
    aviso(`${dicho}${mal.length ? `. ${mal.join('; ')}` : ''}`, mal.length ? 'error' : 'ok', !ids.length ? undefined : { texto: 'Deshacer', fn: async () => {
      await deshacerGrupo(api, backend, r.bien, lunes);
      olvidarBandeja(); setHechos(null);
      alMarcar(r.bien.map((x) => [x.atleta_id, { hecha: false, ...(x.semanaId ? { proxima: 'borrador' } : {}) }]));
      alRecargar?.();
    } });
  };

  return (
    <section class="panel panel-pad sng" aria-labelledby="sng-t" data-grupo-sin-novedad={grupo.length}>
      <div class="sng-cab">
        <Imagen id={grupo.length ? 'coach-sin-novedad' : hechos?.length ? 'coach-sin-novedad-hecho' : 'coach-sin-novedad-nadie'} clase="sng-foto" tamanos="56px" />
        <h2 id="sng-t" class="h-panel">{grupo.length ? `Sin novedad (${grupo.length})` : hechos?.length ? 'Sin novedad' : 'Nadie va sin novedad'}</h2>
        <button type="button" class="btn-texto mini sng-que" onClick={() => setHoja('norma')}><Icono n="ajustes" /> Qué es «sin novedad»</button>
      </div>
      {hechos?.length > 0 && (
        <p class="sng-hecho" role="status">
          <span><Icono n="hecho" /> {hechos.length === 1 ? `${primer(hechos[0].nombre)}, revisado.` : `${hechos.length} revisados de una vez.`}</span>
          <button type="button" class="btn btn-peq" onClick={() => setHoja('mensaje')}><Icono n="mensaje" /> {hechos.length === 1 ? 'Escribirle' : 'Escribirles'}</button>
        </p>
      )}
      {grupo.length > 0 ? (
        <>
          <p class="peq secundario">Cumplen todo lo que has marcado. Míralos por encima y dalos por revisados de una vez. Quita a quien quieras ver con calma.</p>
          <ul class="sng-lista">
            {grupo.map((f) => {
              const dentro = !fuera.has(f.atleta_id), dicho = extras[f.atleta_id]?.escrito || [], bo = B[f.atleta_id];
              return (
                <li key={f.atleta_id} data-sng={f.atleta_id}>
                  <label>
                    <input type="checkbox" checked={dentro} disabled={!!avance} onChange={() => setFuera((s) => { const x = new Set(s); if (x.has(f.atleta_id)) x.delete(f.atleta_id); else x.add(f.atleta_id); return x; })} />
                    <span class="pila-xs"><strong>{f.nombre}</strong><span class="mini secundario num">{lineaGrupo(f)}{f.proxima === 'sin' ? ', sin la semana que viene' : bo?.estado === 'copia' ? ', la semana que viene sin tocar' : ''}</span></span>
                  </label>
                  <button type="button" class="btn-texto mini sng-ver" aria-label={`Ver a ${f.nombre} con calma`} onClick={() => alUno(f.atleta_id)}>Ver</button>
                  {dicho.length > 0 && <ul class="sng-dicho">{dicho.map((x, i) => <li key={i} class="peq"><span class="mini terciario">{x.donde}</span> «{x.texto}»</li>)}</ul>}
                </li>
              );
            })}
          </ul>
          {listas.length > 0 && (
            <label class="sng-publicar">
              <input type="checkbox" checked={publicar} disabled={!!avance} onChange={(e) => setPublicar(e.currentTarget.checked)} />
              <span class="peq">Publicar también la semana que viene de {listas.length === 1 ? primer(listas[0].nombre) : `${listas.length}: ${enumerar(listas.map((f) => primer(f.nombre)))}`}, que ya la {listas.length === 1 ? 'tiene' : 'tienen'} en borrador</span>
            </label>
          )}
          {copias.length > 0 && <p class="mini secundario">La semana que viene de {enumerar(copias.map((f) => primer(f.nombre)))} está en borrador, pero es igual que la de ahora: no se publica desde aquí, por si aún no la has tocado.</p>}
          <button type="button" class="btn btn-primario sng-dar" disabled={!!avance || !elegidos.length} aria-busy={avance ? 'true' : undefined} onClick={aprobar}>
            <Icono n="hecho" /> {avance ? `Un momento (${avance.n} de ${avance.de})` : elegidos.length === 1 ? `Dar por revisado a ${primer(elegidos[0].nombre)}` : `Dar por revisados a los ${elegidos.length}`}
          </button>
        </>
      ) : !hechos?.length && <p class="peq secundario">De los que te faltan, todos tienen algo que mirar.</p>}
      {resto.length > 0 && (
        <details class="sng-resto">
          <summary>Por qué {resto.length === 1 ? `${primer(resto[0].f.nombre)} va` : `${resto.length} van`} uno a uno</summary>
          <ul>{resto.map(({ f, motivos: ms }) => (
            <li key={f.atleta_id} class="peq"><button type="button" class="btn-texto sng-quien" onClick={() => alUno(f.atleta_id)}>{f.nombre}</button> <span class="secundario">{ms.map((x) => x.texto).join('. ')}.</span></li>
          ))}</ul>
        </details>
      )}
      {hoja === 'norma' && <HojaNorma norma={norma} personas={[...grupo, ...resto.map((x) => x.f)]} alGuardar={g.guardar} alCerrar={() => setHoja(null)} />}
      {hoja === 'mensaje' && hechos && <HojaLote titulo={hechos.length === 1 ? `Escribir a ${primer(hechos[0].nombre)}` : 'Escribir a los del grupo'} destinatarios={destinatariosGrupo(hechos)} alCerrar={(enviado) => { setHoja(null); if (enviado) { alMarcar(hechos.map((f) => [f.atleta_id, { escritos: (f.escritos || 0) + 1 }])); setHechos(null); } }} />}
    </section>
  );
}

// Qué es «sin novedad»: una de las tres normas o condición a condición, y quién va siempre uno a uno
function HojaNorma({ norma, personas, alGuardar, alCerrar }) {
  const { aviso } = useApp();
  const [n, setN] = useState(() => normaLimpia(norma));
  const [ocupado, setOcupado] = useState(false);
  const cual = cualNorma(n);
  const cambiar = (c) => setN((x) => ({ ...x, ...c }));
  const orden = [...personas].sort((a, b) => String(a.nombre).localeCompare(String(b.nombre), 'es'));
  const guardar = async () => {
    setOcupado(true);
    try { await alGuardar(n); aviso('Guardado: el grupo ya va con eso'); alCerrar(); } catch (e) { aviso(e?.message || 'No se ha podido guardar', 'error'); setOcupado(false); }
  };
  return (
    <Hoja titulo="Qué es «sin novedad»" alCerrar={alCerrar} ancho={600}>
      <div class="pila sng-norma">
        <p class="peq secundario">Quien lo cumpla todo va en el grupo. En cuanto falle una cosa, uno a uno.</p>
        <div class="selector-chips" role="group" aria-label="Partir de una norma">
          {Object.keys(NORMAS).map((k) => <button key={k} type="button" aria-pressed={cual === k ? 'true' : 'false'} onClick={() => cambiar(NORMAS[k])}>{NOMBRE_NORMA[k]}</button>)}
          {!cual && <span class="chip morado">A tu medida</span>}
        </div>
        <Fila t="Sus sesiones de la semana"><Segmentos opciones={SESIONES_NORMA} valor={n.sesiones} alCambiar={(v) => v != null && cambiar({ sesiones: v })} etiqueta="Sus sesiones de la semana" /></Fila>
        <Fila t="Su progreso (peso, medidas, comida y descanso)"><Segmentos opciones={PROGRESO_NORMA} valor={n.progreso} alCambiar={(v) => v != null && cambiar({ progreso: v })} etiqueta="Su progreso" /></Fila>
        <fieldset class="sng-cond"><legend class="peq secundario">Y además</legend>
          {CONDICIONES.map(([k, t]) => <label key={k}><input type="checkbox" checked={n[k]} onChange={(e) => cambiar({ [k]: e.currentTarget.checked })} /> <span class="peq">{t}</span></label>)}
        </fieldset>
        {!n.escrito && <p class="mini terciario">Lo que escriba en el check-in o en sus sesiones lo verás en el propio grupo, debajo de su nombre.</p>}
        <Fila t="Semanas seguidas que puede ir en el grupo"><Segmentos opciones={SEGUIDAS_NORMA} valor={n.seguidas} alCambiar={(v) => v != null && cambiar({ seguidas: v })} etiqueta="Semanas seguidas en el grupo" /></Fila>
        <details class="sng-resto"><summary>Siempre uno a uno{n.siempre.length ? ` (${n.siempre.length})` : ''}</summary>
          <div class="sng-cond">{orden.map((f) => <label key={f.atleta_id}><input type="checkbox" checked={n.siempre.includes(f.atleta_id)} onChange={(e) => cambiar({ siempre: e.currentTarget.checked ? [...n.siempre, f.atleta_id] : n.siempre.filter((x) => x !== f.atleta_id) })} /> <span class="peq">{f.nombre}</span></label>)}</div>
        </details>
        <button type="button" class="btn btn-primario btn-grande" disabled={ocupado} onClick={guardar}>{ocupado ? 'Guardando…' : 'Guardar'}</button>
      </div>
    </Hoja>
  );
}
const Fila = ({ t, children }) => <div class="pila-xs"><span class="peq secundario">{t}</span>{children}</div>;
