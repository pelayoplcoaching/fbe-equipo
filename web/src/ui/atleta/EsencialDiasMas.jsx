// (4/12/2026, capítulo de nutrición, cardio y suplementos, punto 5, decisión C, P: 'dias_mas', apagado; frases aprobadas por
// Pelayo a las 11:08) Los días de más en FBE Esencial, bajo «Nutrición de hoy»: en un plan para perder grasa (del motor, con
// su mantenimiento), «¿Te vendría bien un respiro?…» con «Un día», «Dos días» y «Seguir igual». Nunca a quien tiene
// antecedente de trastorno de la conducta alimentaria. Lo elegido se guarda en el árbol (123); sin la 123, no sale.
import { useState } from 'preact/hooks';
import { useApp, useCarga } from '../comunes.jsx';
import { Arte } from './EsencialArte.jsx';
import { OFERTA_DIAS_MAS, BOTONES_DIAS_MAS, NO_CABE, DIAS_SEMANA, DIAS_MAS_DE_SERIE, planConDiasMas, repartoDiasMas, textoDiasMas } from '../../logica/dias-mas.js';

const datos = () => import('../../datos/api-dias-mas.js');
const leer = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const guardarLocal = (k, v) => { try { localStorage.setItem(k, v); } catch { /* sin almacenamiento */ } };

// r: su resumen de nutrición (api.resumenNutricion: el plan, ya con su reparto si lo eligió); alCambiar: volver a leerlo
export function DiasDeMas({ r, alCambiar = null }) {
  const { api, backend, atleta, aviso } = useApp();
  const plan = r?.plan || null;
  const puede = planConDiasMas(plan);
  const d = useCarga(() => (puede ? Promise.all([api.esencialTca(atleta.id).catch(() => null), import('../../datos/api-arbol.js').then((m) => m.hay123(backend)).catch(() => false), datos().then((m) => m.sexoDe(backend, atleta.id)).catch(() => null)])
    .then(([tca, hay, sexo]) => ({ tca: tca === true, hay, sexo })) : Promise.resolve(null)), [atleta.id, puede]);
  const kNo = `fbe-dias-mas-no:${atleta.id}`;
  const [no, setNo] = useState(() => leer(kNo) === '1');
  const [n, setN] = useState(null);           // eligiendo: 1 o 2 días
  const [dias, setDias] = useState([]);
  const [cambiar, setCambiar] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  if (!puede || !d.datos || d.datos.tca || !d.datos.hay) return null;
  const elegido = plan.dias_mas || null;
  const reparto = n ? repartoDiasMas(plan, dias, d.datos.sexo) : null;
  const elegir = (k) => { setN(k); setDias(DIAS_MAS_DE_SERIE[k]); };
  const tocarDia = (x) => setDias((ds) => (ds.includes(x) ? ds.filter((y) => y !== x) : [...ds, x].slice(-n)));
  const guardar = async (lista) => {
    setOcupado(true);
    const ok = await datos().then((m) => m.ponerDiasMas(backend, atleta.id, lista)).catch(() => false);
    setOcupado(false);
    if (!ok) { aviso('No se ha podido guardar. Prueba otra vez.'); return; }
    setN(null); setCambiar(false);
    if (lista) aviso(textoDiasMas(repartoDiasMas(plan, lista, d.datos.sexo)));
    alCambiar?.();
  };
  const seguirIgual = () => {
    if (elegido) { guardar(null); return; }
    guardarLocal(kNo, '1'); setNo(true); setN(null);
  };
  if (elegido && !cambiar && !n) {
    return (
      <section class="nota-coach vid-dias-mas" aria-label="Días de más" data-dias-mas="elegido">
        <div class="pila-s">
          <span class="peq">{textoDiasMas(elegido)}</span>
          <span class="fila-envolver"><button type="button" class="btn-texto mini" onClick={() => setCambiar(true)}>Cambiar</button></span>
        </div>
      </section>
    );
  }
  if (no && !elegido) return null;
  return (
    <section class="nota-coach vid-dias-mas" aria-label="Días de más" data-dias-mas="">
      <div class="pila-s">
        {!elegido && <Arte id="esencial-dias-de-mas" />}
        <span class="peq">{OFERTA_DIAS_MAS}</span>
        <div class="fila-envolver" role="group" aria-label="Días de más">
          {[1, 2].map((k) => <button type="button" key={k} class={`btn btn-peq${n === k ? ' btn-primario' : ''}`} aria-pressed={n === k ? 'true' : 'false'} disabled={ocupado} onClick={() => elegir(k)}>{BOTONES_DIAS_MAS[k - 1]}</button>)}
          <button type="button" class="btn btn-peq plano" disabled={ocupado} onClick={seguirIgual}>{BOTONES_DIAS_MAS[2]}</button>
        </div>
        {n && (
          <>
            <div class="fila-envolver" role="group" aria-label="Qué días">
              {DIAS_SEMANA.map((t, i) => <button type="button" key={t} class="chip-frase" aria-pressed={dias.includes(i + 1) ? 'true' : 'false'} onClick={() => tocarDia(i + 1)}>{t.slice(0, 3)}</button>)}
            </div>
            {dias.length === n && (reparto
              ? <><span class="peq" data-dias-mas-reparto="">{textoDiasMas(reparto)}</span><span class="fila-envolver"><button type="button" class="btn btn-peq btn-primario" disabled={ocupado} onClick={() => guardar(reparto.dias)}>Vale</button></span></>
              : <span class="peq" data-dias-mas-no-cabe="">{NO_CABE}</span>)}
          </>
        )}
      </div>
    </section>
  );
}

// (FBE Equipo) El mismo cálculo para el coach, en la nutrición de su atleta: elige uno o dos días y ve el reparto (o que no
// cabe). Lo guarda en el mismo sitio; su atleta lo ve en sus objetivos de cada día. Solo con un plan para perder grasa con
// su mantenimiento y sin trastorno de la conducta alimentaria.
export function DiasDeMasCoach({ atleta, r, alCambiar = null }) {
  const { api, backend, aviso } = useApp();
  const plan = r?.plan || null;
  const puede = planConDiasMas(plan);
  const d = useCarga(() => (puede ? Promise.all([api.esencialTca(atleta.id).catch(() => null), import('../../datos/api-arbol.js').then((m) => m.hay123(backend)).catch(() => false), datos().then((m) => m.sexoDe(backend, atleta.id)).catch(() => null)])
    .then(([tca, hay, sexo]) => ({ tca: tca === true, hay, sexo })) : Promise.resolve(null)), [atleta.id, puede]);
  const [dias, setDias] = useState(() => plan?.dias_mas?.dias || []);
  const [ocupado, setOcupado] = useState(false);
  if (!puede || !d.datos || d.datos.tca || !d.datos.hay) return null;
  const reparto = dias.length ? repartoDiasMas(plan, dias, d.datos.sexo) : null;
  const tocarDia = (x) => setDias((ds) => (ds.includes(x) ? ds.filter((y) => y !== x) : [...ds, x].slice(-2)));
  const guardar = async (lista) => {
    setOcupado(true);
    const ok = await datos().then((m) => m.ponerDiasMas(backend, atleta.id, lista)).catch(() => false);
    setOcupado(false);
    if (!ok) { aviso('No se ha podido guardar. Prueba otra vez.'); return; }
    if (!lista) setDias([]);
    aviso(lista ? 'Días de más guardados' : 'Días de más quitados');
    alCambiar?.();
  };
  const cambiado = JSON.stringify([...dias].sort()) !== JSON.stringify(plan.dias_mas?.dias || []);
  return (
    <section class="panel panel-pad pila-s" aria-labelledby="dm-coach-t" data-dias-mas-coach="">
      <h3 id="dm-coach-t" class="sub-seccion">Días de más</h3>
      <p class="mini terciario">Uno o dos días a mantenimiento y el resto, lo justo por debajo para que la media no cambie, sin pasar de los suelos.</p>
      <div class="fila-envolver" role="group" aria-label="Qué días">
        {DIAS_SEMANA.map((t, i) => <button type="button" key={t} class="chip-frase" aria-pressed={dias.includes(i + 1) ? 'true' : 'false'} onClick={() => tocarDia(i + 1)}>{t.slice(0, 3)}</button>)}
      </div>
      {dias.length > 0 && (reparto ? <span class="peq" data-dias-mas-reparto="">{textoDiasMas(reparto)}</span> : <span class="peq" data-dias-mas-no-cabe="">{NO_CABE}</span>)}
      <span class="fila-envolver">
        {reparto && cambiado && <button type="button" class="btn btn-peq btn-primario" disabled={ocupado} onClick={() => guardar(reparto.dias)}>Guardar</button>}
        {plan.dias_mas && <button type="button" class="btn btn-peq" disabled={ocupado} onClick={() => guardar(null)}>Quitar</button>}
      </span>
    </section>
  );
}
