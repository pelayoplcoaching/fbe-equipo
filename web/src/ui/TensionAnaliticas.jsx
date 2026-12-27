// (27/12/2026, encargo de Pelayo) «Tu tensión y tus analíticas», en las dos apps: en Progreso › Cuerpo del atleta (y en Seguimiento del
// coach, solo si el atleta lo enciende). Se apuntan, se ven junto al entreno y salen en una hoja para su médico. La app no interpreta
// nada: ni colores, ni «normal», ni medias, ni avisos (la lógica, en logica/tension.js). Con su propio consentimiento y la migración
// 160; sin ella, nada de esto sale. En su trozo: no pesa al abrir.
import { useState } from 'preact/hooks';
import { useApp, useCarga, useUnaVez, Hoja, Icono, Segmentos } from './comunes.jsx';
import { hoyISO, sumarDias, lunesDe, fmtCorta } from '../logica/fechas.js';
import { esPorSuCuenta } from '../logica/esencial.js';
import { conEntrenamiento } from '../logica/nivel.js';
import * as T from '../logica/tension.js';
import * as A from '../datos/api-tension.js';
import { Arte } from './atleta/EsencialArte.jsx';

const DIAS_CARGA = 400;
const conAnio = (f, hoy) => (String(f).slice(0, 4) === hoy.slice(0, 4) ? fmtCorta(f) : `${fmtCorta(f)} de ${String(f).slice(0, 4)}`);
const ahoraHora = () => { const d = new Date(); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
const errorDe = (e) => (/foreign key|row-level/.test(e?.message || '') ? 'Para apuntarlo, actívalo primero.' : e?.message || 'No se ha podido guardar: vuelve a intentarlo');

function useApuntes(atletaId, vuelta, entrena) {
  const { backend } = useApp();
  return useCarga(async () => {
    const d = await A.leerApuntes(backend, atletaId);
    const sesiones = d.permiso && entrena ? await A.sesionesDesde(backend, atletaId, sumarDias(hoyISO(), -DIAS_CARGA)).catch(() => null) : null;
    return { ...d, tomas: T.ordenar(d.tomas), analiticas: T.ordenar(d.analiticas), sesiones };
  }, [atletaId, vuelta]);
}

// ---------------------------------------------------------------- la gráfica: cada toma, una barra; debajo, las sesiones de cada semana
const GW = 340, GH = 132, GS = 40, GI = 30;
function Grafica({ tomas, sesiones, vista, hoy, suya = false }) {
  const desde = sumarDias(lunesDe(hoy), 7 - 7 * Math.ceil(T.diasDeVista(vista) / 7)), hasta = hoy;
  const g = T.grafica(tomas, { desde, hasta });
  if (!g.puntos.length) return <p class="peq secundario">No hay tomas en estas fechas.</p>;
  const ancho = GW - GI - 4, X = (t) => GI + t * ancho, Y = (v) => 6 + (1 - (v - g.min) / (g.max - g.min)) * (GH - 12);
  const ss = sesiones ? T.porSemanas(sesiones, desde, hasta) : [];
  const tope = Math.max(4, ...ss.map((s) => s.n)), total = ss.reduce((a, s) => a + s.n, 0);
  return (
    <figure class="tya-graf">
      <svg class="tya-svg" viewBox={`0 0 ${GW} ${GH + (ss.length ? GS : 0)}`} role="img"
        aria-label={`${g.puntos.length === 1 ? '1 toma' : `${g.puntos.length} tomas`} de tensión${ss.length ? ` y ${total === 1 ? '1 sesión' : `${total} sesiones`} de entreno` : ''} desde el ${conAnio(desde, hoy)}. Los números, en la lista.`}>
        {g.marcas.map((m) => <g key={m}><line x1={GI} x2={GW - 4} y1={Y(m)} y2={Y(m)} class="tya-eje" /><text x={GI - 6} y={Y(m) + 3.5} text-anchor="end" class="tya-num">{m}</text></g>)}
        {g.puntos.map((p, i) => <line key={p.id || i} x1={X(p.x)} x2={X(p.x)} y1={Y(p.sistolica)} y2={Y(p.diastolica)} class="tya-toma" />)}
        {ss.map((s) => { const [a, b] = T.sitioDeSemana(s.lunes, { desde, hasta }), h = (s.n / tope) * (GS - 12); return (
          <g key={s.lunes}><rect x={X(a) + 0.8} y={GH + 8} width={Math.max(1, (b - a) * ancho - 1.6)} height={GS - 12} rx="1.5" class="tya-hueco" /><rect x={X(a) + 0.8} y={GH + GS - 4 - h} width={Math.max(1, (b - a) * ancho - 1.6)} height={h} rx="1.5" class="tya-ses" /></g>); })}
      </svg>
      <figcaption class="mini terciario">Cada barra es una toma: de la baja a la alta, en mmHg.{ss.length ? ` Abajo, ${suya ? 'sus' : 'tus'} sesiones de cada semana.` : ''}</figcaption>
    </figure>
  );
}

// ---------------------------------------------------------------- las listas
function Tomas({ tomas, sesiones, hoy, alTocar = null, cuantas = 3 }) {
  const [todas, setTodas] = useState(false);
  const xs = todas ? tomas : tomas.slice(0, cuantas);
  return (
    <>
      <ul class="tya-lista" aria-label="Tomas de tensión, de la última a la primera">
        {xs.map((t) => {
          const ese = sesiones ? T.entrenoDeEseDia(t.fecha, sesiones) : [];
          return (
            <li key={t.id} class="tya-fila">
              <span class="tya-cifra num">{T.tensionTxt(t)}</span>
              <span class="tya-txt">
                <span class="peq">{conAnio(t.fecha, hoy)}{T.horaTxt(t) ? `, ${T.horaTxt(t)}` : ''}{t.pulso != null ? ` · pulso ${t.pulso}` : ''}</span>
                {ese.length > 0 && <span class="mini terciario">Ese día: {ese.join(', ')}</span>}
                {t.nota && <span class="mini secundario">{t.nota}</span>}
              </span>
              {alTocar && <button type="button" class="btn btn-icono plano" aria-label={`Cambiar la toma del ${conAnio(t.fecha, hoy)}: ${T.tensionTxt(t)}`} onClick={() => alTocar(t)}><Icono n="editar" /></button>}
            </li>
          );
        })}
      </ul>
      {tomas.length > cuantas && <button type="button" class="btn-texto tya-mas" aria-expanded={todas ? 'true' : 'false'} onClick={() => setTodas(!todas)}>{todas ? 'Ver menos' : `Ver las ${tomas.length} tomas`}</button>}
    </>
  );
}
function Analitica({ a, todas, sesiones, hoy, abierta = false, alTocar = null }) {
  const antes = sesiones ? T.entrenoAntes(a.fecha, sesiones) : null, xs = T.conAnterior(a, todas);
  return (
    <details class="tya-anal" open={abierta}>
      <summary class="tya-sum"><Icono n="documento" /><span><strong>{conAnio(a.fecha, hoy)}</strong> <span class="mini terciario">{a.valores.length === 1 ? '1 valor' : `${a.valores.length} valores`}</span></span><Icono n="abajo" /></summary>
      <div class="pila-s tya-dentro">
        <div class="tya-tabla-env" tabIndex={0} role="group" aria-label={`Valores del ${conAnio(a.fecha, hoy)}`}>
          <table class="tya-tabla">
            <thead><tr>{['Valor', 'Resultado', xs.some((x) => x.r) && 'Rango del laboratorio', xs.some((x) => x.antes) && 'La vez anterior'].filter(Boolean).map((t) => <th key={t} scope="col" class="tya-td tya-th">{t}</th>)}</tr></thead>
            <tbody>{xs.map((x, i) => (
              <tr key={i}><th scope="row" class="tya-td">{x.n}</th><td class="num tya-td tya-res"><strong>{T.valorTxt(x)}</strong></td>{xs.some((y) => y.r) && <td class="num tya-td tya-res">{x.r || '—'}</td>}
                {xs.some((y) => y.antes) && <td class="num tya-td tya-res">{x.antes ? `${x.antes.v} (${conAnio(x.antes.fecha, hoy)})` : '—'}</td>}</tr>
            ))}</tbody>
          </table>
        </div>
        {antes && <p class="mini terciario">{antes}</p>}
        {a.nota && <p class="mini secundario">{a.nota}</p>}
        {alTocar && <button type="button" class="btn-texto peq tya-mas" onClick={() => alTocar(a)}><Icono n="editar" /> Cambiar o borrar</button>}
      </div>
    </details>
  );
}

// ---------------------------------------------------------------- apuntar (y cambiar o borrar)
// (la imagen, solo en la primera toma: después se apunta a menudo y estorbaría)
function HojaToma({ atletaId, toma = null, primera = false, alCerrar }) {
  const { backend, aviso } = useApp();
  const hoy = hoyISO();
  const [d, setD] = useState(() => (toma ? { fecha: toma.fecha, hora: T.horaTxt(toma), sistolica: String(toma.sistolica), diastolica: String(toma.diastolica), pulso: toma.pulso ?? '', nota: toma.nota || '' }
    : { fecha: hoy, hora: ahoraHora(), sistolica: '', diastolica: '', pulso: '', nota: '' }));
  const [error, setError] = useState(null);
  const [borrar, setBorrar] = useState(false);
  const [ocupado, una] = useUnaVez();
  const pon = (k) => (e) => { setD({ ...d, [k]: e.currentTarget.value }); setError(null); };
  const guardar = (e) => { e.preventDefault(); una(async () => {
    const r = T.tomaLimpia(d, hoy);
    if (r.error) { setError(r.error); return; }
    try { await A.guardarApunte(backend, atletaId, 'toma', r.fila, toma?.id || null); aviso('Guardado'); alCerrar(true); } catch (x) { setError(errorDe(x)); }
  }); };
  const quitar = () => una(async () => { try { await A.borrarApunte(backend, atletaId, 'toma', toma.id); aviso('Borrada'); alCerrar(true); } catch (x) { setError(errorDe(x)); } });
  return (
    <Hoja titulo={toma ? 'Tu toma' : 'Apuntar tensión'} alCerrar={() => alCerrar(false)} ancho={520}>
      <form class="pila" onSubmit={guardar} data-tya="toma">
        {primera && !toma && <Arte id="esencial-tension-toma" />}
        <div class="tya-tres">
          <div class="campo"><label for="tya-alta">Alta</label><input id="tya-alta" class="entrada num" inputMode="numeric" autocomplete="off" maxLength={3} aria-describedby="tya-uni" value={d.sistolica} onInput={pon('sistolica')} /></div>
          <div class="campo"><label for="tya-baja">Baja</label><input id="tya-baja" class="entrada num" inputMode="numeric" autocomplete="off" maxLength={3} aria-describedby="tya-uni" value={d.diastolica} onInput={pon('diastolica')} /></div>
          <div class="campo"><label for="tya-pulso">Pulso</label><input id="tya-pulso" class="entrada num" inputMode="numeric" autocomplete="off" maxLength={3} value={d.pulso} onInput={pon('pulso')} /></div>
        </div>
        <p class="mini terciario" id="tya-uni">Como salen en el aparato, en mmHg. El pulso, solo si quieres.</p>
        <div class="tya-dos">
          <div class="campo"><label for="tya-dia">Día</label><input id="tya-dia" class="entrada" type="date" required max={hoy} value={d.fecha} onInput={pon('fecha')} /></div>
          <div class="campo"><label for="tya-hora">Hora</label><input id="tya-hora" class="entrada" type="time" value={d.hora} onInput={pon('hora')} /></div>
        </div>
        <div class="campo"><label for="tya-nota">Nota (si quieres)</label><input id="tya-nota" class="entrada" maxLength={200} placeholder="al levantarme, tras 5 minutos en reposo" value={d.nota} onInput={pon('nota')} /></div>
        {error && <p class="error" role="alert">{error}</p>}
        <span class="fila-envolver"><button class="btn btn-primario" disabled={ocupado}><Icono n="guardar" /> Guardar</button>
          {toma && (borrar ? <button type="button" class="btn btn-peligro" disabled={ocupado} onClick={quitar}><Icono n="basura" /> Sí, borrarla</button> : <button type="button" class="btn" onClick={() => setBorrar(true)}><Icono n="basura" /> Borrar</button>)}</span>
      </form>
    </Hoja>
  );
}
function HojaAnalitica({ atletaId, analitica = null, alCerrar }) {
  const { backend, aviso } = useApp();
  const hoy = hoyISO();
  const [fecha, setFecha] = useState(analitica?.fecha || hoy);
  const [xs, setXs] = useState(() => (analitica ? analitica.valores.map((v) => ({ n: v.n, v: v.v, u: v.u || '', r: v.r || '' })) : []));
  const [nota, setNota] = useState(analitica?.nota || '');
  const [error, setError] = useState(null);
  const [borrar, setBorrar] = useState(false);
  const [ocupado, una] = useUnaVez();
  const pon = (i, k) => (e) => { const v = e.currentTarget.value; setXs(xs.map((x, j) => (j === i ? { ...x, [k]: v } : x))); setError(null); };
  const grupo = (k) => setXs([...xs, ...T.filasDeGrupo(k).filter((f) => !xs.some((x) => x.n === f.n))]);
  const guardar = (e) => { e.preventDefault(); una(async () => {
    const r = T.analiticaLimpia({ fecha, valores: xs, nota }, hoy);
    if (r.error) { setError(r.error); return; }
    try { await A.guardarApunte(backend, atletaId, 'analitica', r.fila, analitica?.id || null); aviso('Guardada'); alCerrar(true); } catch (x) { setError(errorDe(x)); }
  }); };
  const quitar = () => una(async () => { try { await A.borrarApunte(backend, atletaId, 'analitica', analitica.id); aviso('Borrada'); alCerrar(true); } catch (x) { setError(errorDe(x)); } });
  return (
    <Hoja titulo={analitica ? 'Tu analítica' : 'Apuntar analítica'} alCerrar={() => alCerrar(false)} ancho={620}>
      <form class="pila" onSubmit={guardar} data-tya="analitica">
        {!analitica && <Arte id="esencial-analitica" />}
        <div class="campo"><label for="tya-adia">Día de la extracción</label><input id="tya-adia" class="entrada" type="date" required max={hoy} value={fecha} onInput={(e) => { setFecha(e.currentTarget.value); setError(null); }} /></div>
        <div class="pila-xs">
          <span class="etq" id="tya-anadir">Añade lo que quieras guardar</span>
          <div class="fila-envolver" role="group" aria-labelledby="tya-anadir">
            {T.GRUPOS_ANALITICA.map(([k, t]) => <button type="button" key={k} class="btn btn-peq" onClick={() => grupo(k)}><Icono n="mas" /> {t}</button>)}
            <button type="button" class="btn btn-peq" onClick={() => setXs([...xs, { n: '', v: '', u: '', r: '' }])}><Icono n="mas" /> Otro</button>
          </div>
        </div>
        {xs.length > 0 && (
          <ul class="tya-valores" aria-label="Valores">
            {xs.map((x, i) => (
              <li key={i} class="tya-val">
                <div class="campo tya-vn"><label for={`tya-n${i}`}>Qué es</label><input id={`tya-n${i}`} class="entrada tya-in" maxLength={60} value={x.n} onInput={pon(i, 'n')} /></div>
                <div class="campo"><label for={`tya-v${i}`}>Resultado</label><input id={`tya-v${i}`} class="entrada num tya-in" inputMode="decimal" autocomplete="off" maxLength={20} value={x.v} onInput={pon(i, 'v')} /></div>
                <div class="campo"><label for={`tya-u${i}`}>Unidad</label><input id={`tya-u${i}`} class="entrada tya-in" maxLength={20} value={x.u} onInput={pon(i, 'u')} /></div>
                <div class="campo"><label for={`tya-r${i}`}>Rango</label><input id={`tya-r${i}`} class="entrada tya-in" autocomplete="off" maxLength={40} value={x.r} onInput={pon(i, 'r')} /></div>
                <button type="button" class="btn btn-icono plano tya-fuera" aria-label={`Quitar ${x.n || 'este valor'}`} onClick={() => setXs(xs.filter((_, j) => j !== i))}><Icono n="cerrar" /></button>
              </li>
            ))}
          </ul>
        )}
        <p class="mini terciario">Copia el resultado, la unidad y el rango como vienen en tu informe. Lo que dejes sin resultado no se guarda.</p>
        <div class="campo"><label for="tya-anota">Nota (si quieres)</label><input id="tya-anota" class="entrada" maxLength={500} value={nota} onInput={(e) => setNota(e.currentTarget.value)} /></div>
        {error && <p class="error" role="alert">{error}</p>}
        <span class="fila-envolver"><button class="btn btn-primario" disabled={ocupado}><Icono n="guardar" /> Guardar</button>
          {analitica && (borrar ? <button type="button" class="btn btn-peligro" disabled={ocupado} onClick={quitar}><Icono n="basura" /> Sí, borrarla</button> : <button type="button" class="btn" onClick={() => setBorrar(true)}><Icono n="basura" /> Borrar</button>)}</span>
      </form>
    </Hoja>
  );
}

// ---------------------------------------------------------------- empezar, y luego quién lo ve
function Ensenar({ quien, si, alCambiar, disabled = false }) {
  return (
    <label class="tya-ver"><span class="tya-vtxt"><strong class="peq">Que lo vea también {quien}</strong><span class="mini terciario">Lo puedes apagar cuando quieras.</span></span>
      <input type="checkbox" role="switch" class="interruptor" checked={si} disabled={disabled} onChange={(e) => alCambiar(e.currentTarget.checked)} /></label>
  );
}
function HojaEmpezar({ atletaId, quien, alCerrar }) {
  const { backend, aviso } = useApp();
  const [ve, setVe] = useState(false);
  const [ok, setOk] = useState(false);
  const [error, setError] = useState(null);
  const [ocupado, una] = useUnaVez();
  const activar = () => una(async () => { try { await A.darPermiso(backend, atletaId, ve); aviso('Activado'); alCerrar(true); } catch (e) { setError(errorDe(e)); } });
  return (
    <Hoja titulo="Tu tensión y tus analíticas" alCerrar={() => alCerrar(false)} ancho={560}>
      <div class="pila" data-tya="empezar">
        <p>{T.QUE_HACE}</p>
        <p class="secundario peq">{T.SI_TE_ENCUENTRAS_MAL}</p>
        <Ensenar quien={quien} si={ve} alCambiar={setVe} />
        <label class="tya-ok"><input type="checkbox" class="tya-caja" checked={ok} onChange={(e) => { setOk(e.currentTarget.checked); setError(null); }} /><span class="peq">{T.TEXTO_PERMISO}</span></label>
        <p class="mini terciario">Es aparte de tu consentimiento de salud de siempre. Si lo retiras, se borra todo lo que hayas apuntado aquí.</p>
        {error && <p class="error" role="alert">{error}</p>}
        <button type="button" class="btn btn-primario" disabled={!ok || ocupado} onClick={activar}>Activar</button>
      </div>
    </Hoja>
  );
}
function HojaQuien({ atletaId, quien, permiso, cuantos, alCerrar }) {
  const { backend, aviso } = useApp();
  const [ve, setVe] = useState(!!permiso.ve_coach);
  const [borrar, setBorrar] = useState(false);
  const [error, setError] = useState(null);
  const [cambio, setCambio] = useState(false);
  const [ocupado, una] = useUnaVez();
  const cambiar = (si) => una(async () => { setVe(si); setCambio(true); try { await A.ensenarAlCoach(backend, atletaId, si); } catch (e) { setVe(!si); setError(errorDe(e)); } });
  const retirar = () => una(async () => { try { await A.retirarPermiso(backend, atletaId); aviso('Borrado todo'); alCerrar(true); } catch (e) { setError(errorDe(e)); } });
  return (
    <Hoja titulo="Quién lo ve" alCerrar={() => alCerrar(cambio)} ancho={520}>
      <div class="pila" data-tya="quien">
        <Arte id="esencial-quien-lo-ve" />
        <p class="peq">Lo ves solo tú{ve ? ` y ${quien}` : ''}. {T.QUE_HACE}</p>
        <Ensenar quien={quien} si={ve} alCambiar={cambiar} disabled={ocupado} />
        {error && <p class="error" role="alert">{error}</p>}
        {borrar ? (
          <div class="nota pila-s" role="group" aria-label="Borrarlo todo"><span class="peq">Se {cuantos === 1 ? 'borra el apunte' : cuantos ? `borran los ${cuantos} apuntes` : 'retira tu permiso'} y no se puede recuperar.{cuantos ? ' Si lo quieres guardar, saca antes la hoja.' : ''}</span>
            <span class="fila-envolver"><button type="button" class="btn btn-peligro" disabled={ocupado} onClick={retirar}><Icono n="basura" /> Sí, borrarlo todo</button><button type="button" class="btn" onClick={() => setBorrar(false)}>No</button></span></div>
        ) : <button type="button" class="btn-texto tya-mas" onClick={() => setBorrar(true)}><Icono n="basura" /> Retirar mi permiso y borrarlo todo</button>}
      </div>
    </Hoja>
  );
}

// ---------------------------------------------------------------- la hoja para su médico
function HojaMedico({ d, atleta, alCerrar }) {
  const { backend, aviso } = useApp();
  const hoy = hoyISO();
  const [nombre, setNombre] = useState('');
  const [ocupado, una] = useUnaVez();
  const pr = useCarga(async () => {
    if (!conEntrenamiento(atleta)) return [];
    const [m, P] = await Promise.all([import('../datos/api-pruebas.js'), import('../logica/esencial-pruebas.js')]);
    const filas = (await m.hay108(backend)) ? await m.pruebas(backend, atleta.id) : [], u = P.ultimasPruebas(filas);
    return P.PRUEBAS.filter((k) => u[k]?.ultima).map((k) => ({ nombre: P.NOMBRE_INFORME[k], valor: P.valorTexto(k, u[k].ultima.valor), fecha: String(u[k].ultima.fecha).slice(0, 10) }));
  }, [atleta.id]);
  const h = T.hojaMedico({ hoy, nombre, tomas: d.tomas, analiticas: d.analiticas, sesiones: d.sesiones, pruebas: pr.datos || [] });
  const texto = T.textoHoja(h);
  const archivo = `hoja-medico-${hoy}.pdf`;
  const sacar = () => una(async () => {
    try {
      const { hojaPdf } = await import('./hoja-medico.js');
      const pdf = new File([await hojaPdf(h, { tomas: d.tomas, sesiones: d.sesiones, hoy })], archivo, { type: 'application/pdf' });
      if (navigator.canShare?.({ files: [pdf] })) { try { await navigator.share({ files: [pdf], title: h.titulo }); } catch (e) { if (e?.name !== 'AbortError') throw e; } return; }
      const a = document.createElement('a'); a.href = URL.createObjectURL(pdf); a.download = archivo; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      aviso('Guardada en tus descargas');
    } catch { aviso('No se ha podido hacer el PDF: prueba a copiarla', 'error'); }
  });
  const copiar = async () => { try { await navigator.clipboard.writeText(texto); aviso('Copiada'); } catch { aviso('No se ha podido copiar: selecciónala a mano', 'error'); } };
  return (
    <Hoja titulo="Hoja para tu médico" alCerrar={() => alCerrar(false)} ancho={620}>
      <div class="pila" data-tya="hoja">
        <Arte id="esencial-informe-medico" />
        <p class="secundario peq">Tu tensión, tus analíticas y tu entreno en una hoja, para enseñarla en la consulta. Se hace en tu móvil y solo sale si la compartes tú.</p>
        <div class="campo"><label for="tya-nombre">Tu nombre (si quieres; no se guarda)</label><input id="tya-nombre" class="entrada" autocomplete="name" maxLength={80} value={nombre} onInput={(e) => setNombre(e.currentTarget.value)} /></div>
        <pre class="tya-hoja mini" tabIndex={0} aria-label="Lo que lleva la hoja">{texto}</pre>
        <span class="fila-envolver"><button type="button" class="btn btn-primario" disabled={ocupado || pr.cargando} onClick={sacar}><Icono n="documento" /> {ocupado ? 'Haciendo la hoja…' : 'Sacarla en PDF'}</button>
          <button type="button" class="btn" onClick={copiar}><Icono n="copiar" /> Copiar el texto</button></span>
      </div>
    </Hoja>
  );
}

// ---------------------------------------------------------------- las dos pantallas
function Cuerpo({ d, hoy, alToma = null, alAnalitica = null }) {
  const [vista, setVista] = useState('12s');
  const { tomas, analiticas, sesiones } = d;
  return (
    <>
      {tomas.length > 0 && (
        <div class="pila-s">
          <div class="tya-cab"><h3 class="peq">Tensión</h3><Segmentos opciones={T.VISTAS.map(([k, t]) => [k, t])} valor={vista} alCambiar={(v) => { if (v) setVista(v); }} etiqueta="Cuánto tiempo ver" /></div>
          <Grafica tomas={tomas} sesiones={sesiones} vista={vista} hoy={hoy} suya={!alToma} />
          <Tomas tomas={tomas} sesiones={sesiones} hoy={hoy} alTocar={alToma} />
        </div>
      )}
      {analiticas.length > 0 && (
        <div class="pila-s"><h3 class="peq">Analíticas</h3>
          {analiticas.map((a, i) => <Analitica key={a.id} a={a} todas={analiticas} sesiones={sesiones} hoy={hoy} abierta={i === 0} alTocar={alAnalitica} />)}</div>
      )}
    </>
  );
}
export function TensionProgreso() {
  const { atleta } = useApp();
  const hoy = hoyISO(), quien = esPorSuCuenta(atleta) ? 'Pelayo' : 'tu coach';
  const [vuelta, setVuelta] = useState(0);
  const [hoja, setHoja] = useState(null);
  const r = useApuntes(atleta.id, vuelta, conEntrenamiento(atleta));
  const d = r.datos;
  if (!d?.hay) return null;
  const cerrar = (cambio) => { setHoja(null); if (cambio) setVuelta((v) => v + 1); };
  const algo = d.tomas.length + d.analiticas.length;
  return (
    <section class="seccion" aria-labelledby="tya-t" data-tension={d.permiso ? 'si' : 'no'}>
      <div class="seccion-cab"><h2 id="tya-t">Tu tensión y tus analíticas</h2>
        {d.permiso && <button type="button" class="btn-texto" onClick={() => setHoja({ que: 'quien' })}>Quién lo ve</button>}</div>
      <div class="panel panel-pad pila">
        {!d.permiso ? (
          <><Arte id="esencial-tension-analiticas" />
            <p class="peq">Si te tomas la tensión o te haces una analítica, apúntala aquí. La verás junto a tu entreno y podrás sacar una hoja para tu médico.</p>
            <button type="button" class="btn btn-peq tya-mas" onClick={() => setHoja({ que: 'empezar' })}>Empezar</button></>
        ) : (
          <>
            {!algo && <><Arte id="esencial-tension-entreno" /><p class="peq secundario">Aún no has apuntado nada.</p></>}
            <span class="fila-envolver"><button type="button" class="btn btn-peq" onClick={() => setHoja({ que: 'toma' })}><Icono n="mas" /> Tensión</button>
              <button type="button" class="btn btn-peq" onClick={() => setHoja({ que: 'analitica' })}><Icono n="mas" /> Analítica</button>
              {algo > 0 && <button type="button" class="btn btn-peq" onClick={() => setHoja({ que: 'hoja' })}><Icono n="documento" /> Hoja para tu médico</button>}</span>
            <Cuerpo d={d} hoy={hoy} alToma={(t) => setHoja({ que: 'toma', x: t })} alAnalitica={(a) => setHoja({ que: 'analitica', x: a })} />
            <p class="mini terciario">La app no mira si está bien o mal ni avisa a nadie. {d.permiso.ve_coach ? `Lo veis tú y ${quien}.` : 'Lo ves solo tú.'}</p>
          </>
        )}
      </div>
      {hoja?.que === 'empezar' && <HojaEmpezar atletaId={atleta.id} quien={quien} alCerrar={cerrar} />}
      {hoja?.que === 'quien' && <HojaQuien atletaId={atleta.id} quien={quien} permiso={d.permiso} cuantos={algo} alCerrar={cerrar} />}
      {hoja?.que === 'toma' && <HojaToma atletaId={atleta.id} toma={hoja.x || null} primera={!d.tomas.length} alCerrar={cerrar} />}
      {hoja?.que === 'analitica' && <HojaAnalitica atletaId={atleta.id} analitica={hoja.x || null} alCerrar={cerrar} />}
      {hoja?.que === 'hoja' && <HojaMedico d={d} atleta={atleta} alCerrar={cerrar} />}
    </section>
  );
}
// En la ficha del coach, solo si el atleta se lo enseña (la base no se lo da si no). Solo para mirar
export function TensionCoach({ atleta }) {
  const r = useApuntes(atleta.id, 0, conEntrenamiento(atleta));
  const d = r.datos;
  if (!d?.permiso || !(d.tomas.length + d.analiticas.length)) return null;
  return (
    <section class="seccion" aria-labelledby="tya-ct" data-tension="coach">
      <div class="seccion-cab"><h2 id="tya-ct">Su tensión y sus analíticas</h2></div>
      <div class="panel panel-pad pila"><Cuerpo d={d} hoy={hoyISO()} />
        <p class="mini terciario">Lo ves porque te lo enseña: puede apagarlo cuando quiera. La app no lo interpreta, no te avisa de nada y no va en tu copia.</p></div>
    </section>
  );
}
