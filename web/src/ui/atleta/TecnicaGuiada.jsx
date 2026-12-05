// (4/12/2026, capítulo de técnicas avanzadas, puntos 6 y 7; frases aprobadas el 3/12/2026) Debajo de «lo que toca» al acabar
// la última serie de un ejercicio con técnica: el reloj de las myo-reps (15-20 segundos, hasta tres veces) y el del
// estiramiento con carga (15 segundos) y, con la migración 125, «¿Cuántas de más?» (o «Hecho» en el estiramiento), que se
// apunta en esa serie (series.tecnica y series.reps_extra) sin sumarse a sus repeticiones.
import { useEffect, useRef, useState } from 'preact/hooks';
import { useApp, useCarga, Icono } from '../comunes.jsx';
import { vibrar } from '../hapticos.js';
import { DE_MAS, masDe, RELOJ_TECNICA } from '../../logica/tecnicas.js';

function RelojTecnica({ id }) {
  const cfg = RELOJ_TECNICA[id];
  const [fin, setFin] = useState(null);      // cuándo acaba la cuenta que está en marcha (ms)
  const [hechas, setHechas] = useState(0);
  const [ahora, setAhora] = useState(Date.now());
  const t = useRef(null);
  useEffect(() => {
    if (!fin) return undefined;
    t.current = setInterval(() => {
      const n = Date.now();
      setAhora(n);
      if (n >= fin) { clearInterval(t.current); setFin(null); setHechas((h) => h + 1); vibrar('cierre'); }
    }, 200);
    return () => clearInterval(t.current);
  }, [fin]);
  if (!cfg) return null;
  const quedan = fin ? Math.max(0, Math.ceil((fin - ahora) / 1000)) : null;
  const acabado = hechas >= cfg.veces;
  const empezar = () => { vibrar('elegir'); setAhora(Date.now()); setFin(Date.now() + cfg.seg * 1000); };
  const etiqueta = id === 'myo-reps'
    ? (hechas === 0 ? `Pausa de ${cfg.seg} segundos` : `Otra pausa (${hechas + 1} de ${cfg.veces})`)
    : `Mantener ${cfg.seg} segundos`;
  return (
    <p class="fila-envolver tec-reloj" data-tecnica-reloj={id}>
      {fin ? <span class="chip" role="timer" aria-live="off" data-tec-quedan={quedan}><Icono n="reloj" width={14} height={14} /> {quedan} s</span>
        : acabado ? <span class="chip ok" data-tec-reloj-fin=""><Icono n="hecho" width={14} height={14} /> {id === 'myo-reps' ? 'Las tres, hechas' : 'Hecho'}</span>
          : <button type="button" class="btn btn-peq plano" onClick={empezar}><Icono n="reloj" width={14} height={14} /> {etiqueta}</button>}
      {fin && <button type="button" class="btn-texto" onClick={() => { setFin(null); }}>Parar</button>}
      {/* (5/12/2026, belleza 12.14) las pausas de myo-reps, como puntos que se llenan */}
      {cfg.veces > 1 && <span class="fbB12-p" aria-hidden="true">{Array.from({ length: cfg.veces }, (_, i) => <i key={i} data-h={i < hechas ? '' : undefined} />)}</span>}
    </p>
  );
}

// tecnica: id; pautaId y numero: la serie (la última) en la que se apunta; serie: lo guardado de esa serie (por si ya lo apuntó)
export function TecnicaMas({ tecnica, pautaId, numero, serie = null }) {
  const { backend, aviso } = useApp();
  const hay = useCarga(() => import('../../datos/api-tecnica.js').then((m) => m.hay125(backend)).catch(() => false), [backend]);
  const ya = serie?.tecnica ? masDe(serie) : '';
  const [puesto, setPuesto] = useState(null);       // lo que acaba de apuntar aquí
  const [cambiando, setCambiando] = useState(false);
  const [n, setN] = useState(serie?.reps_extra != null ? String(serie.reps_extra) : '');
  const [guardando, setGuardando] = useState(false);
  const cuenta = !!DE_MAS[tecnica];
  const apuntar = async () => {
    const x = cuenta ? Number(String(n).replace(',', '.')) : null;
    if (cuenta && !(Number.isFinite(x) && x >= 0 && x <= 40)) { aviso('Pon cuántas repeticiones hiciste de más (de 0 a 40).'); return; }
    setGuardando(true);
    const m = await import('../../datos/api-tecnica.js');
    const ok = await m.ponerDeMas(backend, { sesion_ejercicio_id: pautaId, numero, tecnica, reps_extra: x }).catch(() => false);
    setGuardando(false);
    if (!ok) { aviso('No se ha podido guardar. Prueba otra vez.'); return; }
    vibrar('hecho');
    setPuesto(masDe({ tecnica, reps_extra: x }));
    setCambiando(false);
  };
  const visto = puesto ?? ya;
  return (
    <div class="pila-xs tec-mas">
      <RelojTecnica id={tecnica} />
      {hay.datos && (visto && !cambiando ? (
        <p class="fila-envolver" data-tec-mas-hecho="">
          <span class="chip ok"><Icono n="hecho" width={14} height={14} /> {visto}</span>
          {cuenta && <button type="button" class="btn-texto fb12-cambiar" onClick={() => setCambiando(true)}><Icono n="editar" width="14" height="14" />Cambiar</button>}
        </p>
      ) : cuenta ? (
        <form class="fila-envolver tec-mas-campo" data-tec-mas="" onSubmit={(ev) => { ev.preventDefault(); apuntar(); }}>
          <label class="peq" for={`tec-mas-${pautaId}`}>¿Cuántas de más?</label>
          <input id={`tec-mas-${pautaId}`} class="entrada entrada-num tec-mas-n" inputMode="numeric" maxLength={2} placeholder="5" value={n} onInput={(ev) => setN(ev.currentTarget.value.replace(/[^0-9]/g, ''))} />
          <button type="submit" class="btn btn-peq" disabled={guardando || n === ''}>Apuntar</button>
        </form>
      ) : (
        <p class="fila-envolver" data-tec-mas="">
          <button type="button" class="btn btn-peq plano" disabled={guardando} onClick={apuntar}><Icono n="hecho" width={14} height={14} /> Hecho</button>
        </p>
      ))}
    </div>
  );
}
