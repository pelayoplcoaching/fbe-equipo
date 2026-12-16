// (personalización 2, tanda 3) Que la app le conozca, en la sesión y en su perfil: «la última vez…» contado como persona,
// el descanso que de verdad hace (preguntando), su molestia por zona (el texto del coach, con su consentimiento de
// salud), cómo está hoy (consejo, la pauta es la del coach) y sus momentos buenos.
import { useState } from 'preact/hooks';
import { useApp, useCarga, Icono } from '../comunes.jsx';
import { sinTuCoach, esPorSuCuenta } from '../../logica/esencial.js';
import { useTrato } from '../trato.js';
import { fraseUltimaVez, propuestaDescanso, descansoReal, textoSuelo, avisoZona, hoyPorComoEstas, mejorMomento, momentoZona, ZONAS_AVISO } from '../../logica/conocerte.js';
import { mensajeDe } from '../../logica/personal.js';
import { SUELO_DESCANSO, tipoDescanso } from '../../logica/calculos.js';
import { hoyISO, sumarDias } from '../../logica/fechas.js';
import { comoLlegasHoy, cifraSalud } from '../../logica/salud-vista.js';
import { usePiezaWidget, esAppAndroid } from '../nativo.js';
import { MedidorLuna } from '../salud-graficas.jsx';
import { leerPreferencia, guardarPreferencia } from '../preferencias.js';
import { vibrar } from '../hapticos.js';
import { Imagen } from '../Imagen.jsx';

const mmss = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

// Lo que la sesión necesita saber de él: sus zonas (del cuestionario, solo con el consentimiento de salud) y los
// avisos del coach por zona
export function useConocerte(salud) {
  const { api, atleta, propio } = useApp();
  const con = !!salud && !propio && !!atleta?.id;
  const d = useCarga(() => (con ? Promise.all([api.cuestionario(atleta.id).catch(() => null), api.mensajesCoach().catch(() => [])]) : Promise.resolve([null, []])), [atleta?.id, con]);
  const [cuest, mensajes] = d.datos || [null, []];
  const textos = Object.fromEntries(ZONAS_AVISO.map((z) => [z, mensajeDe(mensajes, momentoZona(z))]).filter(([, t]) => t));
  return { avisoDe: (ej) => (con ? avisoZona(ej, cuest?.lesiones || [], textos) : null) };
}

export function AvisoZona({ aviso }) {
  if (!aviso) return null;
  return <p class="aviso-zona" data-zona={aviso.zona}><Icono n="escudo" /><span><strong>{aviso.titulo}: </strong>{aviso.texto}</span></p>;
}

export function FraseUltimaVez({ ultimas }) {
  const trato = useTrato();
  const f = fraseUltimaVez(ultimas, trato, { hoy: hoyISO() });
  return f ? <p class="ultima-vez-frase">{f}</p> : null;
}

// «La última vez descansaste unos 2:30: ¿lo dejo así?» (solo si el coach no ha puesto descanso; «No» se recuerda)
const claveNo = (atletaId, ejId) => `fbe-costumbre-descanso:${atletaId}:${ejId}`;
export function CostumbreDescanso({ ej, ultimas, descanso, elegir }) {
  const { atleta } = useApp();
  const [no, setNo] = useState(() => leerPreferencia(claveNo(atleta.id, ej.id), null) === 'no');
  // (capítulo de descansos) nunca por debajo del suelo de su tipo de ejercicio: si descansa menos, se le propone el suelo
  const suelo = SUELO_DESCANSO[tipoDescanso(ej)];
  const seg = propuestaDescanso({ series: ultimas?.series || [], actual: descanso?.seg ?? null, delCoach: descanso?.origen === 'coach', rechazada: no, suelo });
  if (!seg) return null;
  const corto = (descansoReal(ultimas?.series || []) || seg) < suelo;
  return (
    <div class="costumbre" role="group" aria-label="Tu descanso de verdad">
      <p><Icono n="reloj" /><span>{corto ? textoSuelo(ej.nombre, mmss(seg)) : <>La última vez descansaste unos <strong class="num">{mmss(seg)}</strong> entre series. ¿Pongo tu descanso de {ej.nombre.toLocaleLowerCase('es')} en {mmss(seg)}?</>}</span></p>
      <span class="costumbre-botones">
        <button type="button" class="btn btn-peq" onClick={() => { vibrar('toque'); elegir(seg); setNo(true); }}>Sí, {mmss(seg)}</button>
        <button type="button" class="btn-texto" onClick={() => { guardarPreferencia(claveNo(atleta.id, ej.id), 'no'); setNo(true); }}>No, déjalo</button>
      </span>
    </div>
  );
}

// En la portada: «Hoy, por cómo estás» (lo que llega de Salud y lo que contestó en «¿Cómo llegas hoy?»).
// (salud 7 y 31) Con Salud del iPhone, además, tres medidores de media luna (el sueño de anoche, la HRV y el pulso en
// reposo frente a su media de las 4 semanas anteriores, con los mismos umbrales que la revisión semanal) y una frase.
// Solo informa: en FBE Equipo nunca cambia la sesión.
export function HoyComoEstas({ salud, prep }) {
  const { api, atleta, propio } = useApp();
  const trato = useTrato();
  const hoy = hoyISO();
  const s = useCarga(() => (salud && !propio ? api.saludDiaria(atleta.id, sumarDias(hoy, -30), hoy).catch(() => null) : Promise.resolve(null)), [salud, atleta?.id]);
  // (Widgets) «Cómo llegas hoy» en la app de iPhone: el sueño de anoche y la primera frase de la de aquí (solo informa)
  const lW = salud && !propio && s.datos?.dias?.length ? comoLlegasHoy(s.datos.dias, hoy) : null;
  const suenoW = lW?.sueno && lW.sueno.fecha === hoy ? cifraSalud('sueno_min', lW.sueno.v) : null;
  const fraseW = lW?.frase ? `${sinTuCoach(lW.frase.texto, atleta).split('. ')[0].replace(/\.$/, '')}.` : null;
  usePiezaWidget('llegas', suenoW || fraseW ? { sueno: suenoW, frase: fraseW, nivel: lW?.frase?.nivel === 'regular' ? 'medio' : 'bien' } : null);
  if (!salud || propio) return null;
  const dias = s.datos?.dias || [];
  const sueno = dias.find((x) => x.fecha === hoy)?.sueno_min ?? null;
  const c = hoyPorComoEstas({ suenoMin: sueno, prep: prep || null }, trato);
  const l = dias.length ? comoLlegasHoy(dias, hoy) : null;
  const medidores = l && [l.sueno, l.hrv, l.fc].filter(Boolean).length >= 2;
  if (!c && !medidores) return null;
  return (
    <div class="hoy-como-estas-salud" data-widget="llegas">
      {c && <p class={`hoy-como-estas nivel-${c.nivel}`}><Imagen id="como-estas" clase="ico-ilu" tamanos="44px" alternativa={<Icono n="sueno" />} /><span><strong>Hoy, por cómo estás. </strong>{sinTuCoach(c.texto, atleta)}</span></p>}
      {medidores && (
        <>
          <div class="sld-lunas" role="group" aria-label={`Cómo llegas hoy, desde ${esAppAndroid() ? 'Health Connect' : 'Salud del iPhone'}`}>
            <MedidorLuna k="sueno_min" dato={l.sueno} titulo="Sueño" />
            <MedidorLuna k="hrv" dato={l.hrv} titulo="HRV" />
            <MedidorLuna k="fc_reposo" dato={l.fc} titulo="Pulso" />
          </div>
          {l.frase && <p class="hoy-como-estas-frase" data-nivel={l.frase.nivel}>{sinTuCoach(l.frase.texto, atleta)}</p>}
        </>
      )}
    </div>
  );
}

// En el perfil: sus momentos buenos, y proponérselo a su coach (con un mensaje, si quiere)
export function MejorMomento({ entrenos, hoy }) {
  const { api, atleta, aviso, propio } = useApp();
  const m = mejorMomento(entrenos, hoy);
  const [enviado, setEnviado] = useState(false);
  if (!m) return null;
  const proponer = async () => {
    try { await api.enviarMensaje(atleta.id, { autor: 'atleta', texto: m.propuesta }); setEnviado(true); vibrar('hecho'); aviso('Enviado a tu coach'); } catch (e) { aviso(e.message, 'error'); }
  };
  return (
    <section class="panel panel-pad mejor-momento" aria-label="Tu mejor momento">
      <p><Imagen id="mejor-momento" clase="mejor-momento-img" tamanos="56px" alternativa={<Icono n="rayo" />} /><span>{m.texto}</span></p>
      {!propio && !esPorSuCuenta(atleta) && (enviado ? <span class="mini secundario">Se lo has propuesto a tu coach.</span>
        : <button type="button" class="btn btn-peq" onClick={proponer}>Proponer a mi coach poner ahí la sesión más dura</button>)}
    </section>
  );
}

// (personalización 2, tanda 4) La vuelta de un viaje: se apunta en el móvil dónde fue la última sesión con series; si
// fue de viaje y esta (sin series aún) es en el gimnasio, sale el mensaje «viaje» del coach. Escribe solo si cambia.
export function vueltaDeViaje(atletaId, sesionId, { lugar = 'gimnasio', conSeries = false, completada = false } = {}) {
  const clave = `fbe-ultimo-lugar:${atletaId}`;
  const u = leerPreferencia(clave, null);
  if (conSeries) {
    if (!u || u.sesion !== sesionId || u.lugar !== lugar) guardarPreferencia(clave, { sesion: sesionId, lugar });
    return false;
  }
  return !completada && lugar === 'gimnasio' && !!u && u.sesion !== sesionId && u.lugar === 'viaje';
}
