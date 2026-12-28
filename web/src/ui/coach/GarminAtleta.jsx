// (28/12/2026) El reloj Garmin, para el coach. Sin la migración 161 no sale nada.
//   · GarminAtleta, en la ficha (Seguimiento): si lo tiene conectado, cómo le va y mandarle ahora lo que haya
//   · GarminCuenta, en su Cuenta: a quién le sale (un atleta para probarlo, o todos) y quién lo tiene conectado
import { useState } from 'preact/hooks';
import { useApp, useCarga, Icono } from '../comunes.jsx';
import { garminDe, quienLoVe } from '../../logica/garmin.js';
import { garminEquipo, garminAlDia, garminAbrir } from '../../datos/api-garmin.js';

export function GarminAtleta({ atleta }) {
  const { backend, aviso } = useApp();
  const r = useCarga(() => garminEquipo(backend), [atleta.id]);
  const [ocupado, setOcupado] = useState(false);
  const d = r.datos?.conectados?.[atleta.id];
  if (!d) return null;
  const mandar = async () => {
    setOcupado(true);
    try { const e = await garminAlDia(backend, atleta.id); aviso(e === 'bien' ? 'Su Garmin está al día' : e === 'luego' ? 'Garmin va lento ahora: se manda solo en unos minutos' : garminDe({ estado: e }), e === 'bien' || e === 'luego' ? undefined : 'error'); r.recargar(true); } catch (e) { aviso(e.message, 'error'); } finally { setOcupado(false); }
  };
  return (
    <section class="seccion garmin-atleta">
      <h2>Su reloj Garmin</h2>
      <div class="panel panel-pad fila-entre">
        <span class="peq secundario">{garminDe(d)}</span>
        {d.estado === 'bien' && <button type="button" class="btn btn-peq" disabled={ocupado} onClick={mandar}><Icono n="reloj" /> {ocupado ? 'Mandando…' : 'Mandar ahora'}</button>}
      </div>
    </section>
  );
}

export function GarminCuenta() {
  const { backend, api, aviso } = useApp();
  const r = useCarga(() => garminEquipo(backend), []);
  const atletas = useCarga(() => (r.datos ? api.atletas().catch(() => []) : Promise.resolve([])), [!!r.datos]);
  const [elegido, setElegido] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const e = r.datos;
  if (!e) return null;
  const xs = atletas.datos || [], nombre = (id) => xs.find((a) => a.id === id)?.nombre || null;
  const abrir = async (id, si, dice) => {
    setOcupado(true);
    try { await garminAbrir(backend, id, si); setElegido(''); await r.recargar(true); aviso(dice); } catch (x) { aviso(x.message, 'error'); } finally { setOcupado(false); }
  };
  const libres = xs.filter((a) => a.estado !== 'baja' && a.entrenamiento !== false && !e.prueba.includes(a.id));
  const conectados = Object.entries(e.conectados).filter(([id]) => nombre(id));
  return (
    <section class="seccion garmin-cuenta">
      <h2>Reloj Garmin</h2>
      <div class="panel panel-pad pila">
        <p class="peq secundario">Las carreras y los entrenos de fuerza de cada semana publicada, en el Garmin de quien lo conecte. {quienLoVe(e, nombre)}</p>
        {!e.para_todos && e.prueba.filter(nombre).map((id) => (
          <div key={id} class="fila-entre"><span>{nombre(id)}</span><button type="button" class="btn btn-peq" disabled={ocupado} onClick={() => abrir(id, false, `A ${nombre(id)} ya no le sale`)}>Quitar<span class="sr"> a {nombre(id)}</span></button></div>
        ))}
        {!e.para_todos && (
          <div class="campo">
            <label for="garmin-quien">Probarlo con</label>
            <span class="fila">
              <select id="garmin-quien" class="entrada" value={elegido} onChange={(x) => setElegido(x.currentTarget.value)}>
                <option value="">Elige un atleta</option>
                {libres.map((a) => <option key={a.id} value={a.id}>{a.nombre}</option>)}
              </select>
              <button type="button" class="btn" disabled={!elegido || ocupado} onClick={() => abrir(elegido, true, `A ${nombre(elegido)} ya le sale, en su perfil`)}>Añadir</button>
            </span>
          </div>
        )}
        {conectados.length > 0 && (
          <ul class="pila-s garmin-conectados">{conectados.map(([id, d]) => <li key={id} class="peq"><strong>{nombre(id)}.</strong> {garminDe(d)}</li>)}</ul>
        )}
        <button type="button" class="btn-texto" disabled={ocupado} onClick={() => abrir(null, !e.para_todos, e.para_todos ? 'Solo lo ven los de la prueba y quien ya lo tiene conectado' : 'Ya les sale a todos')}>{e.para_todos ? 'Que deje de salirles a todos' : 'Que les salga a todos'}</button>
      </div>
    </section>
  );
}
