// (salud 8, 30, 34, 35, 36) Su Salud en Progreso › Cuerpo: el sueño, los pasos, el pulso en reposo y la HRV por semanas
// (12) o por meses (6), con su banda habitual detrás (logica/salud-vista.js). Cada dato es una fila con su cifra y su
// minigráfica; al tocarla, la gráfica crece desde ella (sin hojas que se abren de golpe). Debajo, el mes con un puntito
// por día y dato que ha llegado. Solo con el consentimiento de salud y si algo ha llegado de Salud. Va en su trozo.
import { useMemo, useState } from 'preact/hooks';
import { useApp, useCarga, Icono, Segmentos } from '../comunes.jsx';
import { hoyISO, sumarDias } from '../../logica/fechas.js';
import { quienLee } from '../../logica/esencial.js';
import { DATOS_SALUD, porSemanas, porMeses, baseSalud, serieDias, lecturaSalud } from '../../logica/salud-vista.js';
import { IcoSalud, MiniSalud, GraficaSalud, CifraSalud, scSalud } from '../salud-graficas.jsx';
import { vibrar } from '../hapticos.js';

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

// El mes en curso, de lunes a domingo, con los datos de cada día
function CalendarioSalud({ dias, hoy }) {
  const por = new Map(dias.map((d) => [d.fecha, d]));
  const primero = `${hoy.slice(0, 7)}-01`;
  const dw = (new Date(`${primero}T12:00:00Z`).getUTCDay() + 6) % 7;
  const celdas = [];
  for (let i = 0; i < dw; i++) celdas.push(null);
  for (let f = primero; f.slice(0, 7) === hoy.slice(0, 7); f = sumarDias(f, 1)) celdas.push(f);
  const conAlgo = celdas.filter((f) => f && DATOS_SALUD.some((d) => por.get(f)?.[d.k] != null)).length;
  return (
    <div class="pila-s">
      <h3 class="peq">{MESES[Number(hoy.slice(5, 7)) - 1][0].toUpperCase() + MESES[Number(hoy.slice(5, 7)) - 1].slice(1)}, día a día</h3>
      <div class="sld-cal" role="img" aria-label={`${conAlgo} ${conAlgo === 1 ? 'día' : 'días'} de ${MESES[Number(hoy.slice(5, 7)) - 1]} con datos de Salud`}>
        {['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((d) => <span key={d} class="sld-cal-cab" aria-hidden="true">{d}</span>)}
        {celdas.map((f, i) => (f ? (
          <span key={f} class="sld-cal-dia" data-hoy={f === hoy ? '' : undefined} data-futuro={f > hoy ? '' : undefined} aria-hidden="true">
            <span class="num sld-cal-n" data-d={Number(f.slice(8, 10))} />
            <span class="sld-puntos">{DATOS_SALUD.map((d) => (por.get(f)?.[d.k] != null ? <i key={d.k} style={scSalud(d.color)} /> : null))}</span>
          </span>
        ) : <span key={`v${i}`} class="sld-cal-dia" data-vacio="" aria-hidden="true" />))}
      </div>
      <p class="sld-cal-ley mini terciario" aria-hidden="true">{DATOS_SALUD.map((d) => <span key={d.k} style={scSalud(d.color)}><i />{d.corto}</span>)}</p>
    </div>
  );
}

export function SaludProgreso() {
  const { api, atleta } = useApp();
  const hoy = hoyISO();
  const [modo, setModo] = useState('semanas');
  const [abierto, setAbierto] = useState(null);
  const r = useCarga(() => (api.saludDiaria ? api.saludDiaria(atleta.id, sumarDias(hoy, -190), hoy).catch(() => null) : Promise.resolve(null)), [atleta.id, hoy]);
  const dias = r.datos?.dias || [];
  const datos = useMemo(() => DATOS_SALUD.map((d) => {
    const serie = serieDias(dias, d.k, hoy, 7);
    const ultimo = [...serie].reverse().find((x) => x.v != null) || null;
    return { ...d, serie, ultimo, base: baseSalud(dias, d.k, hoy) };
  }).filter((d) => dias.some((x) => x[d.k] != null)), [r.datos, hoy]);
  if (!datos.length) return null;
  const tocar = (k) => { setAbierto(abierto === k ? null : k); vibrar('elegir'); };
  return (
    <section class="seccion sld-progreso" aria-labelledby="sld-progreso-t">
      <div class="seccion-cab">
        <h2 id="sld-progreso-t">Tu descanso y tu actividad</h2>
        <span class="peq secundario">Desde Salud del iPhone</span>
      </div>
      <div class="panel panel-pad pila">
        <ul class="sld-pfilas">
          {datos.map((d) => {
            const ab = abierto === d.k;
            return (
              <li key={d.k} class="sld-fila-prog" style={scSalud(d.color)} data-abierto={ab ? '' : undefined}>
                {/* (tanda del fin de semana, accesibilidad) el nombre empieza por lo que se ve: el dato y su cifra */}
                <button type="button" class="sld-pfila" aria-expanded={ab ? 'true' : 'false'} onClick={() => tocar(d.k)}>
                  <span class="sld-pfila-ico"><IcoSalud k={d.k} /></span>
                  <span class="sld-pfila-txt">
                    <b>{d.nombre}</b>{' '}
                    <CifraSalud k={d.k} v={d.ultimo?.v ?? null} />
                  </span>
                  <span class="sr">{d.ultimo ? `: ${lecturaSalud(d.k, d.ultimo.v)}` : ': sin datos esta semana'}. {ab ? 'Ocultar' : 'Ver'} la gráfica</span>
                  <MiniSalud k={d.k} serie={d.serie} base={d.base} />
                  <Icono n={ab ? 'arriba' : 'abajo'} class="sld-pfila-flecha" />
                </button>
                {ab && (
                  <div class="sld-crece">
                    <GraficaSalud k={d.k} base={d.base} puntos={modo === 'semanas' ? porSemanas(dias, d.k, hoy, 12) : porMeses(dias, d.k, hoy, 6)} />
                  </div>
                )}
              </li>
            );
          })}
        </ul>
        <Segmentos clase="sld-modo" etiqueta="Ver por" opciones={[['semanas', 'Por semanas'], ['meses', 'Por meses']]} valor={modo} alCambiar={(v) => { if (v) setModo(v); }} />
        <CalendarioSalud dias={dias} hoy={hoy} />
        <p class="mini terciario">La banda sombreada es tu rango habitual de las 4 últimas semanas. Lo ves tú y {quienLee(atleta)}.</p>
      </div>
    </section>
  );
}
