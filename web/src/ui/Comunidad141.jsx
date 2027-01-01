// La comunidad, tanda del 19/12, primera parte con base (migración 141): los retos entre amigos, las temporadas del ranking, la
// llama del equipo, «Mis personas», el gimnasio y el estado, las competiciones y «Me ha servido». Va con Comunidad.jsx (su mismo
// trozo perezoso). Lo que pide a la base, en datos/api-comunidad1219.js; sin la 141, nada de esto sale. Estilos: comunidad-1219.css.
import { createContext } from 'preact';
import { useContext, useEffect, useState } from 'preact/hooks';
import { useApp, useCarga, useUnaVez, Icono, Hoja, Avatar } from './comunes.jsx';
import { LoboCom } from './LoboCom.jsx';
import { useComunidad1219 } from './AnioEquipo.jsx';
import { useSinComparar } from './Comunidad1219.jsx';
import { ESTADOS_MIEMBRO, DEPORTES_COMPETICION } from '../datos/api-comunidad1219.js';
import { fmtCorta, fmtConDia, hoyISO, sumarDias, diasEntre } from '../logica/fechas.js';
import { MEDALLAS } from '../logica/comunidad.js';
import { nombreMes } from '../logica/mes.js';

const pl = (n, uno, varios) => (n === 1 ? uno : varios);

// ¿Tiene la base la 141? (null mientras se sabe)
export function useCon141() {
  const c19 = useComunidad1219();
  const r = useCarga(() => c19.con141().catch(() => null), []);
  return r.datos == null ? null : r.datos === true;
}

// El gimnasio y el estado de cada uno, una vez para toda la pantalla ({ [perfil_id]: { gimnasio, estado, estado_hasta } })
const FichasCtx = createContext({ fichas: {}, recargar: () => {} });
export function ConFichas({ children, cambios = 0 }) {
  const c19 = useComunidad1219();
  const con141 = useCon141();
  const [v, setV] = useState(0);
  const r = useCarga(() => (con141 ? c19.fichas().catch(() => ({})) : Promise.resolve({})), [con141, cambios, v]);
  return <FichasCtx.Provider value={{ fichas: r.datos || {}, recargar: () => setV((n) => n + 1) }}>{children}</FichasCtx.Provider>;
}
export const useFichas = () => useContext(FichasCtx);
const estadoDe = (k) => ESTADOS_MIEMBRO.find(([e]) => e === k) || null;
// Junto al nombre: «✈️ De viaje»
export function ChipEstado({ perfilId }) {
  const { fichas } = useFichas();
  const e = estadoDe(fichas[perfilId]?.estado);
  if (!e) return null;
  return <span class="chip c41-estado"><span aria-hidden="true">{e[1]}</span> {e[2]}</span>;
}

// El disco del puesto: oro, plata y bronce (las clases, enteras: así el reparto de estilos las encuentra)
const PUESTO = ['c41-p1', 'c41-p2', 'c41-p3'];

// ---------------------------------------------------------------- 1. Retos entre amigos
const DURACIONES = [[14, '2 semanas'], [28, '4 semanas'], [56, '8 semanas']];
export function RetosAmigos({ cambios = 0 }) {
  const { aviso } = useApp();
  const c19 = useComunidad1219();
  const con141 = useCon141();
  const [v, setV] = useState(0);
  const lista = useCarga(() => (con141 ? c19.retosAmigos() : Promise.resolve([])), [con141, cambios, v]);
  const [hoja, setHoja] = useState(null);   // 'crear' | 'codigo'
  const [ocupado, una] = useUnaVez();
  if (!con141) return null;
  const hoy = hoyISO();
  const retos = lista.datos || [];
  const salir = (r) => una(async () => {
    try { await c19.salirRetoAmigos(r.id); aviso(r.mio ? 'Reto borrado' : 'Has salido del reto'); setV((n) => n + 1); } catch (e) { aviso(e.message, 'error'); }
  });
  const copiar = async (codigo) => { try { await navigator.clipboard.writeText(codigo); aviso('Código copiado'); } catch { aviso(`El código es ${codigo}`); } };
  return (
    <section class="pila-s c41-amigos" aria-labelledby="c41-amigos-t">
      <div class="c41-cab">
        <span class="c41-sello c41-sello-amigos" aria-hidden="true"><Icono n="equipo" class="c41-sello-i" /></span>
        <h2 id="c41-amigos-t" class="c41-t">Entre amigos</h2>
        <span class="fila-envolver c41-cab-acc">
          <button type="button" class="btn btn-peq" onClick={() => setHoja('codigo')}>Tengo un código</button>
          <button type="button" class="btn btn-peq btn-primario" onClick={() => setHoja('crear')}><Icono n="mas" /> Crear uno</button>
        </span>
      </div>
      {!retos.length && <p class="peq secundario c41-amigos-vacio">Retos pequeños, de 2 a 10 personas, que montáis vosotros: una meta entre todos o una clasificación. Se entra con un código.</p>}
      {retos.map((r) => {
        const total = r.personas.reduce((a, x) => a + x.valor, 0);
        const u = (n) => (r.medida === 'semanas' ? pl(n, 'semana completa', 'semanas completas') : pl(n, 'sesión', 'sesiones'));
        const orden = [...r.personas].sort((a, b) => b.valor - a.valor || a.nombre.localeCompare(b.nombre, 'es'));
        // (belleza) la barrita de cada uno: en la meta común, su parte del total; en la clasificación, respecto al que más lleva
        const tope = r.tipo === 'meta' ? Math.max(1, total) : Math.max(1, ...r.personas.map((x) => x.valor));
        const terminado = r.hasta < hoy;
        const pct = r.objetivo ? Math.min(100, Math.round((total / r.objetivo) * 100)) : 0;
        return (
          <article key={r.id} class={`panel panel-pad pila-s c41-reto c41-reto-${r.tipo === 'meta' ? 'meta' : 'clas'}${terminado ? ' c41-reto-fin' : ''}${r.tipo === 'meta' && total >= r.objetivo ? ' c41-reto-ok' : ''}`} aria-label={`Reto entre amigos: ${r.titulo}`}>
            <div class="pila-xs">
              <strong class="c41-reto-t">{r.titulo}</strong>
              <span class="mini terciario">{r.tipo === 'meta' ? 'Meta común' : 'Clasificación'} · {fmtCorta(r.desde)} – {fmtCorta(r.hasta)} · {terminado ? 'Terminado' : diasEntre(hoy, r.hasta) === 0 ? 'Último día' : `Quedan ${diasEntre(hoy, r.hasta)} días`}</span>
            </div>
            {r.tipo === 'meta' && (
              <>
                <p class="c41-reto-total"><strong class="num c41-total-n">{total}</strong> <span class="secundario c41-total-de">de {r.objetivo} {u(r.objetivo)} entre todos</span>{total >= r.objetivo && <span class="chip ok"><Icono n="trofeo" /> ¡Conseguido!</span>}</p>
                <span class="c41-barra" role="progressbar" aria-valuemin="0" aria-valuemax={r.objetivo} aria-valuenow={Math.min(total, r.objetivo)} aria-label={`Entre todos: ${total} de ${r.objetivo}`}><span class="c41-barra-l" style={{ width: `${pct}%` }} /><Icono n="bandera" class="c41-barra-meta" /></span>
              </>
            )}
            <ol class="lista c41-personas">
              {orden.map((x, i) => (
                <li key={x.perfil_id} class={`c41-persona${x.yo ? ' c41-yo' : ''}`}>
                  {r.tipo === 'ranking' && <span class={`c41-pos num ${PUESTO[i] || 'c41-pn'}`} aria-hidden="true">{i + 1}</span>}
                  <Avatar nombre={x.nombre} />
                  <span class="c41-persona-n">{x.nombre}{x.yo ? ' (tú)' : ''}</span>
                  <span class="num c41-persona-v"><strong>{x.valor}</strong> <span class="mini terciario">{u(x.valor)}</span></span>
                  <span class="c41-persona-barra" aria-hidden="true" style={{ '--p': `${Math.round((x.valor / tope) * 100)}%` }} />
                </li>
              ))}
            </ol>
            <div class="separa c41-reto-pie">
              {!terminado ? <button type="button" class="btn btn-peq plano c41-codigo-b" onClick={() => copiar(r.codigo)} aria-label={`Código ${r.codigo}: copiarlo para invitar`}><Icono n="copiar" /> Código <span class="num c41-codigo">{r.codigo}</span></button> : <span />}
              <button type="button" class="btn-texto mini" disabled={ocupado} onClick={() => salir(r)}>{r.mio ? 'Borrar el reto' : 'Salir del reto'}</button>
            </div>
          </article>
        );
      })}
      {hoja === 'crear' && <HojaRetoAmigos alCerrar={() => setHoja(null)} alCrear={() => { setV((n) => n + 1); }} />}
      {hoja === 'codigo' && <HojaCodigoReto alCerrar={() => setHoja(null)} alEntrar={() => { setHoja(null); setV((n) => n + 1); }} />}
    </section>
  );
}
function HojaRetoAmigos({ alCerrar, alCrear }) {
  const { aviso } = useApp();
  const c19 = useComunidad1219();
  const [f, setF] = useState({ titulo: '', tipo: 'meta', medida: 'sesiones', objetivo: '20', dias: 28 });
  const [hecho, setHecho] = useState(null);
  const [ocupado, una] = useUnaVez();
  const crear = (e) => {
    e.preventDefault();
    una(async () => {
      try {
        const hoy = hoyISO();
        const r = await c19.crearRetoAmigos({ titulo: f.titulo, tipo: f.tipo, medida: f.medida, objetivo: f.tipo === 'meta' ? Number(f.objetivo) : null, desde: hoy, hasta: sumarDias(hoy, f.dias - 1) });
        setHecho(r); alCrear?.();
      } catch (err) { aviso(err.message, 'error'); }
    });
  };
  const copiar = async () => { try { await navigator.clipboard.writeText(hecho.codigo); aviso('Código copiado'); } catch { /* */ } };
  const seg = (campo, opciones, etiqueta) => (
    <div class={`segmentos${opciones.some((o) => o[2]) ? ' c41-seg' : ''}`} role="group" aria-label={etiqueta}>
      {opciones.map(([k, t, ico]) => <button key={k} type="button" aria-pressed={f[campo] === k ? 'true' : 'false'} onClick={() => setF({ ...f, [campo]: k })}>{ico && <Icono n={ico} class="c41-seg-i" />}{t}</button>)}
    </div>
  );
  return (
    <Hoja titulo="Reto entre amigos" alCerrar={alCerrar}>
      {hecho ? (
        <div class="pila">
          <LoboCom id="reto-amigos" />
          <p>Reto creado. Pásales este código a quien quieras que entre (hasta 10 personas del equipo):</p>
          <p class="c41-codigo-grande num" aria-label={`Código ${hecho.codigo.split('').join(' ')}`}>{hecho.codigo}</p>
          <div class="fila-envolver">
            <button type="button" class="btn" onClick={copiar}><Icono n="copiar" /> Copiar el código</button>
            <button type="button" class="btn btn-primario" onClick={alCerrar}>Hecho</button>
          </div>
        </div>
      ) : (
        <form class="pila" onSubmit={crear}>
          <LoboCom id="reto-amigos" />
          <div class="campo"><label for="c41-ra-titulo">Título</label>
            <input id="c41-ra-titulo" class="entrada" maxLength={60} placeholder="Diciembre sin fallar" value={f.titulo} onInput={(e) => setF({ ...f, titulo: e.currentTarget.value })} /></div>
          <div class="campo"><span class="etiqueta">Cómo se juega</span>{seg('tipo', [['meta', 'Meta común', 'diana'], ['ranking', 'Clasificación', 'trofeo']], 'Cómo se juega')}
            <span class="ayuda">{f.tipo === 'meta' ? 'Sumáis entre todos hasta llegar a la meta.' : 'Cada uno suma lo suyo y se ve quién lleva más.'}</span></div>
          <div class="campo"><span class="etiqueta">Qué cuenta</span>{seg('medida', [['sesiones', 'Sesiones', 'rayo'], ['semanas', 'Semanas completas', 'calendario']], 'Qué cuenta')}
            <span class="ayuda">Solo constancia: nunca kilos ni nada de salud.</span></div>
          {f.tipo === 'meta' && (
            <div class="campo"><label for="c41-ra-obj">Meta entre todos</label>
              <input id="c41-ra-obj" class="entrada c41-obj" type="number" inputMode="numeric" min="1" max="2000" value={f.objetivo} onInput={(e) => setF({ ...f, objetivo: e.currentTarget.value })} /></div>
          )}
          <div class="campo"><span class="etiqueta">Cuánto dura (empieza hoy)</span>{seg('dias', DURACIONES, 'Cuánto dura')}</div>
          <p class="mini c41-priv"><Icono n="ojo" class="c41-priv-i" /><span>Quien entre verá lo que lleváis los demás del reto (sesiones o semanas completas), salgáis o no en el ranking.</span></p>
          <button class="btn btn-primario" disabled={ocupado || f.titulo.trim().length < 3 || (f.tipo === 'meta' && !(Number(f.objetivo) >= 1))}>{ocupado ? 'Creando…' : 'Crear el reto'}</button>
        </form>
      )}
    </Hoja>
  );
}
function HojaCodigoReto({ alCerrar, alEntrar }) {
  const { aviso } = useApp();
  const c19 = useComunidad1219();
  const [codigo, setCodigo] = useState('');
  const [ocupado, una] = useUnaVez();
  const entrar = (e) => {
    e.preventDefault();
    una(async () => { try { await c19.unirmeRetoAmigos(codigo); aviso('Ya estás en el reto'); alEntrar?.(); } catch (err) { aviso(err.message, 'error'); } });
  };
  return (
    <Hoja titulo="Entrar en un reto" alCerrar={alCerrar}>
      <form class="pila" onSubmit={entrar}>
        <LoboCom id="entrar-reto" />
        <div class="campo"><label for="c41-cod">Código del reto</label>
          <input id="c41-cod" class="entrada c41-cod-entrada" maxLength={6} autoCapitalize="characters" autoComplete="off" placeholder="ABC234" value={codigo} onInput={(e) => setCodigo(e.currentTarget.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))} /></div>
        <p class="mini c41-priv"><Icono n="ojo" class="c41-priv-i" /><span>Al entrar, los demás del reto verán lo que llevas (sesiones o semanas completas), salgas o no en el ranking.</span></p>
        <button class="btn btn-primario" disabled={ocupado || codigo.length !== 6}>{ocupado ? 'Entrando…' : 'Entrar'}</button>
      </form>
    </Hoja>
  );
}

// ---------------------------------------------------------------- 2. La temporada (en Ranking)
const nombreTemporada = (desde) => { const m = Number(String(desde).slice(5, 7)); return `${['Invierno', 'Primavera', 'Verano', 'Otoño'][Math.floor((m - 1) / 3)]} ${String(desde).slice(0, 4)}`; };
export function Temporada({ alAbrirPerfil = null }) {
  const c19 = useComunidad1219();
  const [sinComparar] = useSinComparar();
  const t = useCarga(() => c19.temporada(), []);
  const x = t.datos;
  if (!x) return null;
  const yo = x.filas.find((f) => f.yo);
  const filas = x.filas.filter((f) => !f.fuera && (f.semanas > 0 || f.sesiones > 0 || f.yo));
  const quedan = Math.max(0, diasEntre(hoyISO(), x.hasta));
  return (
    <section class="panel panel-pad pila-s c41-temporada" aria-labelledby="c41-temp-t">
      <div class="c41-cab">
        <span class="c41-sello c41-sello-temp" aria-hidden="true"><Icono n="trofeo" class="c41-sello-i" /></span>
        <h2 id="c41-temp-t" class="c41-t">Temporada: {nombreTemporada(x.desde).toLowerCase()}</h2>
        <span class="mini terciario c41-cab-sub">De {nombreMes(x.desde)} a {nombreMes(x.hasta)} · {quedan === 0 ? 'último día' : `quedan ${quedan} días`}. Cuentan las semanas completas; a igualdad, las sesiones.</span>
      </div>
      {sinComparar || yo?.fuera ? (
        yo && <p class="peq c41-temp-mia">Tu temporada: <strong class="num">{yo.semanas}</strong> {pl(yo.semanas, 'semana completa', 'semanas completas')} y <strong class="num">{yo.sesiones}</strong> {pl(yo.sesiones, 'sesión', 'sesiones')}.</p>
      ) : !filas.length ? <p class="peq secundario">Aún no hay semanas completas esta temporada.</p> : (
        <ol class="lista c41-temp-lista">
          {filas.map((f, i) => (
            <li key={f.perfil_id} class={`c41-temp-fila${f.yo ? ' c41-yo' : ''}`}>
              <span class={`c41-pos num ${PUESTO[i] || 'c41-pn'}`} aria-hidden="true">{i + 1}</span>
              {alAbrirPerfil ? <button type="button" class="btn-texto c41-temp-n" onClick={() => alAbrirPerfil(f.perfil_id)}>{f.nombre}{f.yo ? ' (tú)' : ''}</button> : <span class="c41-temp-n">{f.nombre}{f.yo ? ' (tú)' : ''}</span>}
              <span class="num c41-temp-v"><strong>{f.semanas}</strong> <span class="mini terciario">{pl(f.semanas, 'semana', 'semanas')}</span></span>
              <span class="num mini terciario c41-temp-s">{f.sesiones} {pl(f.sesiones, 'sesión', 'sesiones')}</span>
            </li>
          ))}
        </ol>
      )}
      {!sinComparar && x.anterior.podio.length > 0 && (
        <p class="peq c41-podio-antes"><span class="mini terciario">El podio de {nombreTemporada(x.anterior.desde).toLowerCase()}:</span>{' '}
          {x.anterior.podio.map((p, i) => <span key={p.perfil_id} class="c41-podio-p"><span role="img" aria-label={MEDALLAS[i + 1][1]}>{MEDALLAS[i + 1][0]}</span> {p.nombre}</span>)}</p>
      )}
    </section>
  );
}

// ---------------------------------------------------------------- 3. La llama del equipo
export function LlamaEquipo({ coach = false }) {
  const { aviso } = useApp();
  const c19 = useComunidad1219();
  const [v, setV] = useState(0);
  const r = useCarga(() => c19.llama(), [v]);
  const [ocupado, una] = useUnaVez();
  const x = r.datos;
  if (!x) return null;
  const esta = x.esta || { con_plan: 0, completas: 0 };
  const hacenFalta = Math.ceil((x.pct * esta.con_plan) / 100);
  const yaSuma = esta.con_plan >= 2 && esta.completas * 100 >= x.pct * esta.con_plan;
  const cambiar = (pct) => una(async () => { try { await c19.ajustarLlama(pct); aviso(`La llama, con el ${pct} % del equipo`); setV((n) => n + 1); } catch (e) { aviso(e.message, 'error'); } });
  return (
    <section class={`panel panel-pad pila-xs c41-llama${x.semanas > 0 ? ' c41-encendida' : ''}`} aria-labelledby="c41-llama-t">
      <div class="c41-cab">
        <span class="c41-sello c41-sello-llama" aria-hidden="true">🔥</span>
        <h2 id="c41-llama-t" class="c41-t">La llama del equipo: <span class="num c41-llama-n">{x.semanas}</span> {pl(x.semanas, 'semana', 'semanas')}</h2>
        <p class="peq secundario c41-cab-sub">Semanas seguidas en que al menos el {x.pct} % del equipo completa su semana.</p>
      </div>
      {esta.con_plan >= 2 && (
        <div class={`pila-xs c41-semana${yaSuma ? ' c41-semana-ok' : ''}`}>
          {/* la barra dice lo mismo que la frase: cuántos la han completado y dónde está el listón */}
          <span class="c41-meta" aria-hidden="true" style={{ '--v': `${Math.min(100, Math.round((esta.completas / esta.con_plan) * 100))}%`, '--m': `${Math.min(100, x.pct)}%` }}><span class="c41-meta-l" /><span class="c41-meta-m" /></span>
          <p class="peq c41-semana-t">{yaSuma ? `Esta semana ya suma: la han completado ${esta.completas} de ${esta.con_plan}.` : `Esta semana: ${esta.completas} de ${esta.con_plan} la han completado; hacen falta ${hacenFalta}.`}</p>
        </div>
      )}
      {coach && (
        <div class="campo c41-llama-pct"><label for="c41-llama-pct" class="peq">Cuánta gente tiene que cumplir</label>
          <select id="c41-llama-pct" class="entrada entrada-peq" value={x.pct} disabled={ocupado} onChange={(e) => cambiar(Number(e.currentTarget.value))}>
            {[40, 50, 60, 70, 80, 90, 100].map((p) => <option key={p} value={p}>{p} %</option>)}
          </select></div>
      )}
    </section>
  );
}

// ---------------------------------------------------------------- 4. «Mis personas»
// A quién sigo de cerca ({ [perfil_id]: { avisar } }); null sin la 141
export function useMisPersonas(cambios = 0) {
  const c19 = useComunidad1219();
  const con141 = useCon141();
  const [v, setV] = useState(0);
  useEffect(() => {
    const otra = () => setV((n) => n + 1);
    window.addEventListener('fbe-mis-personas', otra);
    return () => window.removeEventListener('fbe-mis-personas', otra);
  }, []);
  const r = useCarga(() => (con141 ? c19.misPersonas() : Promise.resolve(null)), [con141, cambios, v]);
  return con141 ? r.datos || {} : null;
}
// En el perfil de otra persona: seguirla de cerca y, si quiero, que me avise cuando publique
export function SeguirDeCerca({ perfilId, nombre }) {
  const { aviso } = useApp();
  const c19 = useComunidad1219();
  const mias = useMisPersonas();
  const [ocupado, una] = useUnaVez();
  if (!mias) return null;
  const sigo = mias[perfilId] || null;
  const hacer = (seguir, avisar, texto) => una(async () => {
    try { await c19.seguirPersona(perfilId, seguir, avisar); aviso(texto); window.dispatchEvent(new Event('fbe-mis-personas')); } catch (e) { aviso(e.message, 'error'); }
  });
  return (
    <div class="pila-xs c41-seguir">
      <button type="button" class={`btn c41-seguir-b${sigo ? ' hecho c41-seguir-si' : ''}`} aria-pressed={sigo ? 'true' : 'false'} disabled={ocupado}
        onClick={() => hacer(!sigo, false, sigo ? `${nombre} ya no está en «Mis personas»` : `${nombre}, en «Mis personas»: lo suyo, junto en el muro`)}>
        <Icono n={sigo ? 'hecho' : 'equipo'} /> {sigo ? 'En «Mis personas»' : 'Añadir a «Mis personas»'}
      </button>
      {sigo && (
        <label class="casilla casilla-peq c41-avisar"><input type="checkbox" checked={!!sigo.avisar} disabled={ocupado}
          onChange={(e) => hacer(true, e.currentTarget.checked, e.currentTarget.checked ? `Te avisaré cuando ${nombre} publique` : 'Sin avisos de sus publicaciones')} /><span>Avisarme cuando publique</span></label>
      )}
      <span class="mini c41-priv"><Icono n="candado" class="c41-priv-i" /><span>Solo lo ves tú: nadie sabe quién le sigue de cerca.</span></span>
    </div>
  );
}

// ---------------------------------------------------------------- 5. Tu gimnasio y tu estado (en los ajustes del equipo)
export function FichaMiembro({ miembro }) {
  const { aviso } = useApp();
  const c19 = useComunidad1219();
  const con141 = useCon141();
  const { recargar } = useFichas();
  const [gim, setGim] = useState(miembro?.gimnasio || '');
  const [estado, setEstado] = useState(miembro?.estado || '');
  const [ocupado, una] = useUnaVez();
  if (!con141) return null;
  const guardarGim = (e) => { e.preventDefault(); una(async () => { try { await c19.guardarGimnasio(gim); aviso(gim.trim() ? 'Gimnasio guardado' : 'Gimnasio quitado'); recargar(); } catch (err) { aviso(err.message, 'error'); } }); };
  const cambiarEstado = (k) => una(async () => { try { await c19.guardarEstado(k || null); setEstado(k); aviso(k ? 'Estado puesto' : 'Estado quitado'); recargar(); } catch (err) { aviso(err.message, 'error'); } });
  return (
    <div class="pila-s c41-ficha">
      <form class="pila-xs" onSubmit={guardarGim}>
        <div class="campo"><label for="c41-gim">Tu gimnasio (opcional)</label>
          <input id="c41-gim" class="entrada c41-gim" maxLength={60} placeholder="Dónde entrenas" value={gim} onInput={(e) => setGim(e.currentTarget.value)} />
          <span class="ayuda">Lo ve el equipo en tu perfil, por si alguien entrena en el mismo. Déjalo vacío para quitarlo.</span></div>
        <button class="btn btn-peq" style="justify-self:start" disabled={ocupado || gim.trim() === (miembro?.gimnasio || '')}>Guardar el gimnasio</button>
      </form>
      <div class="campo"><span id="c41-estado-t" class="etiqueta">Tu estado (opcional)</span>
        {/* las opciones, en fichas que se tocan (antes, un desplegable); la pulsada lleva aria-pressed */}
        <div class="c41-estados" role="group" aria-labelledby="c41-estado-t">
          {[['', '', 'Sin estado'], ...ESTADOS_MIEMBRO].map(([k, emoji, t]) => (
            <button key={k || 'nada'} type="button" class={k ? 'c41-est' : 'c41-est c41-est-nada'} aria-pressed={estado === k ? 'true' : 'false'} disabled={ocupado} onClick={() => estado !== k && cambiarEstado(k)}>
              {emoji ? <span aria-hidden="true">{emoji}</span> : null} {t}
            </button>
          ))}
        </div>
        <span class="ayuda">Sale junto a tu nombre en tu perfil, para que se entienda una ausencia. Nada de salud.</span></div>
    </div>
  );
}
// En el perfil de alguien: dónde entrena, su estado y a cuántas personas ha ayudado
export function FichaEnPerfil({ perfilId, yo = false }) {
  const c19 = useComunidad1219();
  const con141 = useCon141();
  const { fichas } = useFichas();
  const ayudados = useCarga(() => (con141 ? c19.ayudados(perfilId).catch(() => 0) : Promise.resolve(0)), [con141, perfilId]);
  if (!con141) return null;
  const f = fichas[perfilId] || {};
  const e = estadoDe(f.estado);
  if (!f.gimnasio && !e && !ayudados.datos) return null;
  return (
    <ul class="lista c41-ficha-perfil">
      {e && <li><span class="chip c41-estado"><span aria-hidden="true">{e[1]}</span> {e[2]}{f.estado_hasta ? ` hasta el ${fmtCorta(f.estado_hasta)}` : ''}</span></li>}
      {f.gimnasio && <li class="peq c41-fp"><span class="c41-fp-sello" aria-hidden="true">📍</span><span>Entrena en <strong>{f.gimnasio}</strong></span></li>}
      {ayudados.datos > 0 && <li class="peq c41-fp"><span class="c41-fp-sello" aria-hidden="true">🤝</span><span>{yo ? 'Has ayudado' : 'Ha ayudado'} a <strong class="num">{ayudados.datos}</strong> {pl(ayudados.datos, 'persona', 'personas')} con sus respuestas</span></li>}
    </ul>
  );
}

// ---------------------------------------------------------------- 6. Competiciones del equipo
export function Competiciones({ cambios = 0, coach = false }) {
  const { aviso } = useApp();
  const c19 = useComunidad1219();
  const con141 = useCon141();
  const [v, setV] = useState(0);
  const lista = useCarga(() => (con141 ? c19.competiciones() : Promise.resolve([])), [con141, cambios, v]);
  const [hoja, setHoja] = useState(null);   // { tipo: 'nueva' } | { tipo: 'resultado', c }
  const [ocupado, una] = useUnaVez();
  if (!con141) return null;
  const hoy = hoyISO();
  const filas = lista.datos || [];
  if (!filas.length && coach) return null;
  const otra = () => setV((n) => n + 1);
  const suerte = (c) => una(async () => { try { await c19.suerteCompeticion(c.id, !c.yo_suerte); if (!c.yo_suerte) aviso(`Le has deseado suerte a ${c.nombre} 🍀`); otra(); } catch (e) { aviso(e.message, 'error'); } });
  const borrar = (c) => una(async () => { try { await c19.borrarCompeticion(c.id); aviso('Competición quitada'); otra(); } catch (e) { aviso(e.message, 'error'); } });
  const deporte = (k) => DEPORTES_COMPETICION.find(([d]) => d === k)?.[1] || 'Otro';
  return (
    <section class="pila-s c41-comp" aria-label="Competiciones del equipo">
      {!filas.length ? <p class="peq secundario c41-comp-vacio">¿Vas a competir? Apúntalo y el equipo te desea suerte.</p> : (
        <ul class="lista c41-comp-lista">
          {filas.map((c) => {
            const pasada = c.fecha < hoy;
            const d = diasEntre(hoy, c.fecha);
            return (
              <li key={c.id} class={`c41-comp-fila comp-item${pasada ? ' c41-pasada' : ''}`}>
                {/* la hoja del calendario repite la fecha de la línea de abajo */}
                <span class="c41-dia" aria-hidden="true"><span class="c41-dia-m">{fmtCorta(c.fecha).split(' ')[1]}</span><span class="c41-dia-n num">{fmtCorta(c.fecha).split(' ')[0]}</span></span>
                <span class="pila-xs c41-comp-cuerpo">
                  <strong class="c41-comp-t">{c.titulo}</strong>
                  <span class="mini terciario">{c.mia ? 'Tú' : c.nombre} · {deporte(c.deporte)} · {fmtConDia(c.fecha)}{c.lugar ? ` · ${c.lugar}` : ''}{!pasada ? ` · ${d === 0 ? 'hoy' : d === 1 ? 'mañana' : `en ${d} días`}` : ''}</span>
                  {c.resultado && <span class="peq c41-resultado"><Icono n="trofeo" class="c19-ico" /> {c.resultado}</span>}
                  {c.suerte > 0 && <span class="mini c41-suerte-n">{c.suerte} {pl(c.suerte, 'persona le desea suerte', 'personas le desean suerte')}</span>}
                </span>
                <span class="fila-envolver c41-comp-acc">
                  {!c.mia && !pasada && <button type="button" class={`btn btn-peq c41-suerte-b${c.yo_suerte ? ' hecho' : ''}`} aria-pressed={c.yo_suerte ? 'true' : 'false'} disabled={ocupado} onClick={() => suerte(c)}><span aria-hidden="true">🍀</span> {c.yo_suerte ? 'Suerte deseada' : 'Desear suerte'}</button>}
                  {c.mia && pasada && <button type="button" class="btn btn-peq" onClick={() => setHoja({ tipo: 'resultado', c })}>{c.resultado ? 'Cambiar el resultado' : 'Contar cómo fue'}</button>}
                  {(c.mia || coach) && <button type="button" class="btn btn-icono btn-peq plano" aria-label={`Quitar «${c.titulo}»`} disabled={ocupado} onClick={() => borrar(c)}><Icono n="basura" /></button>}
                </span>
              </li>
            );
          })}
        </ul>
      )}
      {!coach && <button type="button" class="btn btn-peq" style="justify-self:start" onClick={() => setHoja({ tipo: 'nueva' })}><Icono n="mas" /> Apuntar una competición</button>}
      {hoja?.tipo === 'nueva' && <HojaCompeticion alCerrar={() => setHoja(null)} alGuardar={() => { setHoja(null); otra(); }} />}
      {hoja?.tipo === 'resultado' && <HojaResultado c={hoja.c} alCerrar={() => setHoja(null)} alGuardar={() => { setHoja(null); otra(); }} />}
    </section>
  );
}
function HojaCompeticion({ alCerrar, alGuardar }) {
  const { aviso } = useApp();
  const c19 = useComunidad1219();
  const hoy = hoyISO();
  const [f, setF] = useState({ titulo: '', deporte: 'powerlifting', fecha: '', lugar: '' });
  const [ocupado, una] = useUnaVez();
  const guardar = (e) => { e.preventDefault(); una(async () => { try { await c19.guardarCompeticion(f); aviso('Competición apuntada: el equipo ya la ve'); alGuardar?.(); } catch (err) { aviso(err.message, 'error'); } }); };
  return (
    <Hoja titulo="Apuntar una competición" alCerrar={alCerrar}>
      <form class="pila" onSubmit={guardar}>
        <LoboCom id="competicion" />
        <div class="campo"><label for="c41-co-t">Qué competición</label><input id="c41-co-t" class="entrada" maxLength={80} placeholder="Campeonato regional" value={f.titulo} onInput={(e) => setF({ ...f, titulo: e.currentTarget.value })} /></div>
        <div class="campo"><label for="c41-co-d">Deporte</label>
          <select id="c41-co-d" class="entrada" value={f.deporte} onChange={(e) => setF({ ...f, deporte: e.currentTarget.value })}>{DEPORTES_COMPETICION.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></div>
        <div class="campo"><label for="c41-co-f">Día</label><input id="c41-co-f" class="entrada" type="date" min={hoy} max={sumarDias(hoy, 400)} value={f.fecha} onInput={(e) => setF({ ...f, fecha: e.currentTarget.value })} /></div>
        <div class="campo"><label for="c41-co-l">Dónde (opcional)</label><input id="c41-co-l" class="entrada" maxLength={80} placeholder="Ciudad" value={f.lugar} onInput={(e) => setF({ ...f, lugar: e.currentTarget.value })} /></div>
        <p class="mini c41-priv"><Icono n="ojo" class="c41-priv-i" /><span>La ve todo el equipo, con tu nombre. La quitas cuando quieras.</span></p>
        <button class="btn btn-primario" disabled={ocupado || f.titulo.trim().length < 3 || !f.fecha}>{ocupado ? 'Guardando…' : 'Apuntarla'}</button>
      </form>
    </Hoja>
  );
}
function HojaResultado({ c, alCerrar, alGuardar }) {
  const { aviso } = useApp();
  const c19 = useComunidad1219();
  const [t, setT] = useState(c.resultado || '');
  const [ocupado, una] = useUnaVez();
  const guardar = (e) => { e.preventDefault(); una(async () => { try { await c19.resultadoCompeticion(c.id, t); aviso(t.trim() ? 'Resultado guardado' : 'Resultado quitado'); alGuardar?.(); } catch (err) { aviso(err.message, 'error'); } }); };
  return (
    <Hoja titulo="Cómo fue" alCerrar={alCerrar}>
      <form class="pila" onSubmit={guardar}>
        <LoboCom id="como-fue" />
        <div class="campo"><label for="c41-res">Tu resultado en «{c.titulo}»</label>
          <textarea id="c41-res" class="area" rows={3} maxLength={200} placeholder="Tercera de mi categoría, y con buenas sensaciones" value={t} onInput={(e) => setT(e.currentTarget.value)} />
          <span class="ayuda">Lo ve el equipo. Solo lo que quieras contar; déjalo vacío para quitarlo.</span></div>
        <button class="btn btn-primario" disabled={ocupado}>{ocupado ? 'Guardando…' : 'Guardar'}</button>
      </form>
    </Hoja>
  );
}

// ---------------------------------------------------------------- 7. «Me ha servido» (en los comentarios)
// Las cuentas de los comentarios de una publicación ({ [id]: { n, mio } }) y cómo marcarlo
export function useServido(ids = []) {
  const { aviso } = useApp();
  const c19 = useComunidad1219();
  const con141 = useCon141();
  const [v, setV] = useState(0);
  const firma = ids.join(',');
  const r = useCarga(() => (con141 && ids.length ? c19.servidoCuentas(ids).catch(() => ({})) : Promise.resolve({})), [con141, firma, v]);
  const marcar = async (id, si) => { try { await c19.meHaServido(id, si); setV((n) => n + 1); } catch (e) { aviso(e.message, 'error'); } };
  return { con141: !!con141, cuentas: r.datos || {}, marcar };
}
export function BotonServido({ c, servido, ocupado = false }) {
  if (!servido?.con141 || c.oculto || c.retenido) return null;
  const x = servido.cuentas[c.id] || { n: 0, mio: false };
  if (c.mio) return x.n > 0 ? <span class="mini terciario c41-servido-n"><span aria-hidden="true">🤝</span> Le ha servido a {x.n}</span> : null;
  return (
    <button type="button" class="btn-texto mini c41-servido" aria-pressed={x.mio ? 'true' : 'false'} disabled={ocupado} onClick={() => servido.marcar(c.id, !x.mio)}
      aria-label={`Me ha servido${x.n ? `: ${x.n}` : ''}`}>
      <span aria-hidden="true">🤝</span> Me ha servido{x.n > 0 && <span class="num" aria-hidden="true"> {x.n}</span>}
    </button>
  );
}

// ---------------------------------------------------------------- 8. Un vídeo de técnica, en el muro
// Qué publicaciones de las que hay en pantalla llevan vídeo ({ [post_id]: { tecnica } }), en una sola consulta
const VideosCtx = createContext(null);
export function ConVideosMuro({ posts = [], children }) {
  const c19 = useComunidad1219();
  const con141 = useCon141();
  const ids = posts.filter((x) => x.tipo === 'post' && x.tema === 'tecnica').map((x) => x.id);
  const r = useCarga(() => (con141 && ids.length ? c19.videosDePosts(ids).catch(() => ({})) : Promise.resolve({})), [con141, ids.join(',')]);
  return <VideosCtx.Provider value={r.datos || {}}>{children}</VideosCtx.Provider>;
}
// En la tarjeta de una publicación: su vídeo (se pide al tocarlo) y la corrección del coach
export function VideoDePost({ post }) {
  const c19 = useComunidad1219();
  const con141 = useCon141();
  const delMuro = useContext(VideosCtx);
  const candidato = post.tipo === 'post' && post.tema === 'tecnica';
  const suelto = useCarga(() => (con141 && candidato && !delMuro ? c19.videosDePosts([post.id]).catch(() => ({})) : Promise.resolve(null)), [con141, post.id, !!delMuro]);
  const [url, setUrl] = useState(null);
  const [estado, setEstado] = useState('quieto');   // 'quieto' | 'pidiendo' | 'fallo'
  const v = (delMuro || suelto.datos || {})[post.id];
  if (!v) return null;
  const t = v.tecnica || {};
  const ver = async () => {
    setEstado('pidiendo');
    const u = await c19.urlVideoDePost(post.id);
    if (u) { setUrl(u); setEstado('quieto'); } else setEstado('fallo');
  };
  const bien = (t.puntos || []).filter((k) => k.e === 'bien'), mal = (t.puntos || []).filter((k) => k.e === 'mal');
  return (
    <div class="pila-s c41-video">
      {url ? <video class="c41-video-v" src={url} controls playsInline preload="metadata" aria-label={`Vídeo de técnica de ${post.autor?.nombre || 'un compañero'}${t.ejercicio ? `: ${t.ejercicio}` : ''}`} />
        : (
          <button type="button" class={`c41-video-ver${estado === 'fallo' ? ' c41-video-fallo' : estado === 'pidiendo' ? ' c41-video-pide' : ''}`} disabled={estado === 'pidiendo'} onClick={ver}>
            <span class="c41-video-disco" aria-hidden="true"><Icono n="play" class="c41-video-play" /></span>
            <span class="c41-video-txt">{estado === 'pidiendo' ? 'Cargando el vídeo…' : estado === 'fallo' ? 'Este vídeo ya no se puede ver' : `Ver el vídeo${t.ejercicio ? ` de ${t.ejercicio}` : ' de técnica'}`}</span>
          </button>
        )}
      {(t.nota || bien.length > 0 || mal.length > 0) && (
        <div class="pila-xs c41-correccion">
          <span class="c41-correccion-cab">
            <span class="mini c41-correccion-t">La corrección del coach{t.nota ? <> · técnica <strong class="num">{t.nota}</strong> de 5</> : null}</span>
            {/* la nota, en cinco puntos (la frase ya la dice) */}
            {t.nota ? <span class="c41-nota" aria-hidden="true">{[1, 2, 3, 4, 5].map((k) => <i key={k} class={k <= t.nota ? 'c41-nota-p c41-nota-si' : 'c41-nota-p'} />)}</span> : null}
          </span>
          {(bien.length > 0 || mal.length > 0) && (
            <ul class="lista c41-puntos">
              {bien.map((k) => <li key={`b${k.t}`} class="c41-punto"><span class="c41-p c41-p-ok" aria-hidden="true"><Icono n="hecho" class="c41-p-i" /></span><span><span class="sr">Bien: </span>{k.t}</span></li>)}
              {mal.map((k) => <li key={`m${k.t}`} class="c41-punto c41-punto-mal"><span class="c41-p c41-p-mal" aria-hidden="true"><Icono n="cerrar" class="c41-p-i" /></span><span><span class="sr">A mejorar: </span>{k.t}</span></li>)}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
