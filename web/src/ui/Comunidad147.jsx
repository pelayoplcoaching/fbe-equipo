// (147, 20/12/2026) La comunidad, tanda B2 (quinta parte): quedadas de verdad. En cada evento: la salida de carrera con sus grupos
// de ritmo (y elegir el tuyo), el código para confirmar que estuviste (quien organiza lo ve; los demás lo ponen) y, después,
// «Fueron 6». En el formulario del evento, la salida de carrera. Sin la 147, nada.
import { useState } from 'preact/hooks';
import { useApp, useCarga, useUnaVez, Icono } from './comunes.jsx';
import { useComunidad1219 } from './AnioEquipo.jsx';
import { leerRitmos, kmValido, textoCarrera, gruposRitmo, eventoAbierto, yaEmpezo, limpiarCodigo, RESULTADO_ESTUVE, textoFuisteis, nombresPresentes } from '../logica/comunidad-147.js';

export function useCon147() {
  const c19 = useComunidad1219();
  const r = useCarga(() => c19.con147().catch(() => null), []);
  return r.datos == null ? null : r.datos === true;
}
// (lo de todos los eventos, una vez cada pocos segundos aunque haya varias tarjetas)
let cache = null;
const eventos147 = (c19, v) => {
  if (!cache || cache.v !== v || Date.now() - cache.t > 5000) cache = { v, t: Date.now(), p: c19.eventos147().catch(() => ({ ritmos: [], presentes: [] })) };
  return cache.p;
};

export function EventoVivo({ e, coach = false, gestiona = false, alCambiar }) {
  const { aviso } = useApp();
  const c19 = useComunidad1219();
  const con147 = useCon147();
  const [v, setV] = useState(0);
  const datos = useCarga(() => (con147 ? eventos147(c19, v) : Promise.resolve(null)), [con147, v, e.id]);
  const [codigo, setCodigo] = useState(null);   // el que ve quien organiza
  const [puesto, setPuesto] = useState('');
  const [ocupado, una] = useUnaVez();
  if (!con147 || !datos.datos) return null;
  const ritmos = datos.datos.ritmos.filter((x) => x.evento_id === e.id);
  const presentes = datos.datos.presentes.filter((x) => x.evento_id === e.id);
  const estuve = presentes.some((x) => x.yo);
  const abierto = eventoAbierto(e);
  const grupos = gruposRitmo(e.carrera, ritmos);
  const miRitmo = ritmos.find((x) => x.yo)?.ritmo || null;
  const recargar = () => { cache = null; setV((n) => n + 1); };
  const verCodigo = () => una(async () => { try { const c = await c19.codigoEvento(e.id); setCodigo(c || ''); if (!c) aviso('El código sale desde media hora antes de empezar', 'error'); } catch (err) { aviso(err.message, 'error'); } });
  const confirmar = (ev) => {
    ev.preventDefault();
    una(async () => {
      try {
        const r = await c19.estuveEvento(e.id, puesto);
        aviso(RESULTADO_ESTUVE[r] || 'Hecho', r === 'ok' || r === 'ya' ? undefined : 'error');
        if (r === 'ok' || r === 'ya') { setPuesto(''); recargar(); alCambiar?.(); }
      } catch (err) { aviso(err.message, 'error'); }
    });
  };
  const elegirRitmo = (r) => una(async () => {
    try { await c19.ritmoEvento(e.id, r); aviso(r ? `Vas en el grupo de ${r}/km` : 'Sin grupo de ritmo'); recargar(); } catch (err) { aviso(err.message, 'error'); }
  });
  const hayAlgo = e.carrera || (abierto && (gestiona || !coach)) || presentes.length;
  if (!hayAlgo) return null;
  return (
    <div class="c47-vivo pila-s">
      {e.carrera && (
        <div class="c47-carrera pila-xs">
          <span class="peq c47-car-t"><Icono n="intervalos" class="ieq-16" /> {textoCarrera(e.carrera)}</span>
          <ul class="lista c47-grupos" aria-label="Grupos de ritmo">
            {grupos.map((g) => (
              <li key={g.ritmo} class={`c47-grupo${miRitmo === g.ritmo ? ' c47-mio' : ''}`}>
                <span class="c47-ritmo num">{g.ritmo}/km</span>
                <span class="mini secundario">{g.nombres.length ? g.nombres.join(', ') : 'Nadie aún'}</span>
              </li>
            ))}
          </ul>
          {!coach && e.miRespuesta === true && !yaEmpezo(e) && (
            <div class="campo c47-mi-ritmo"><label for={`c47-r-${e.id}`}>Tu grupo de ritmo</label>
              <select id={`c47-r-${e.id}`} class="entrada" value={miRitmo || ''} disabled={ocupado} onChange={(ev) => elegirRitmo(ev.currentTarget.value || null)}>
                <option value="">Sin grupo</option>
                {e.carrera.ritmos.map((r) => <option key={r} value={r}>{`${r}/km`}</option>)}
              </select>
              <span class="ayuda">Lo ven los del equipo, para que nadie corra solo.</span></div>
          )}
        </div>
      )}
      {abierto && gestiona && (
        <div class="c47-codigo pila-xs">
          {codigo ? <><span class="c47-num num" aria-label={`Código: ${codigo.split('').join(' ')}`}>{codigo}</span>
            <span class="mini terciario">Díselo a quien venga: lo pone en la app y consta que estuvo. Vale hasta seis horas después de empezar.</span></>
            : <button type="button" class="btn btn-peq" disabled={ocupado} onClick={verCodigo}><Icono n="candado" /> Ver el código de la quedada</button>}
        </div>
      )}
      {abierto && !coach && !gestiona && !estuve && (
        <form class="c47-estuve" onSubmit={confirmar}>
          <label for={`c47-c-${e.id}`} class="peq">¿Estás aquí? Pon el código que te dé quien organiza</label>
          <span class="fila">
            <input id={`c47-c-${e.id}`} class="entrada entrada-num c47-input" inputMode="numeric" autoComplete="one-time-code" maxLength={4} value={puesto} onInput={(ev) => setPuesto(limpiarCodigo(ev.currentTarget.value))} placeholder="0000" />
            <button class="btn btn-peq btn-primario" disabled={ocupado || puesto.length !== 4}>Estuve</button>
          </span>
        </form>
      )}
      {presentes.length > 0 && yaEmpezo(e) && (
        <p class="peq c47-fueron"><Icono n="hecho" class="ieq-16" /> <strong>{textoFuisteis(presentes.length, estuve)}</strong>{`: ${nombresPresentes(presentes.map((x) => (x.yo ? 'tú' : x.nombre)))}.`}</p>
      )}
    </div>
  );
}

// En el formulario del evento: la salida de carrera (opcional)
export function CarreraEnEvento({ valor, alCambiar }) {
  const con147 = useCon147();
  if (!con147) return null;
  const v = valor || { si: false, km: '', ritmos: '' };
  return (
    <div class="pila-s c47-form">
      <label class="c47-casilla"><input type="checkbox" checked={v.si} onChange={(e) => alCambiar({ ...v, si: e.currentTarget.checked })} /> <span class="peq">Es una salida de carrera</span></label>
      {v.si && (
        <div class="rejilla-campos">
          <div class="campo"><label for="ev-km">Distancia (km)</label><input id="ev-km" type="number" inputMode="decimal" min="1" max="50" step="0.1" class="entrada entrada-num" value={v.km} onInput={(e) => alCambiar({ ...v, km: e.currentTarget.value })} placeholder="10" /></div>
          <div class="campo"><label for="ev-ritmos">Ritmos (por km)</label><input id="ev-ritmos" class="entrada" value={v.ritmos} onInput={(e) => alCambiar({ ...v, ritmos: e.currentTarget.value })} placeholder="5:00, 5:30, 6:00" /></div>
        </div>
      )}
      {v.si && <span class="ayuda">Hasta cuatro grupos de ritmo: quien va elige el suyo y lo ven los del equipo.</span>}
    </div>
  );
}
// Comprobarla antes de guardar: { km, ritmos } | { error } | null (si no es salida de carrera)
export function carreraDelFormulario(v) {
  if (!v?.si) return null;
  if (!kmValido(v.km)) return { error: 'La distancia, de 1 a 50 km (con un decimal como mucho)' };
  const r = leerRitmos(v.ritmos);
  return r.error ? r : { km: Number(v.km), ritmos: r.ritmos };
}
