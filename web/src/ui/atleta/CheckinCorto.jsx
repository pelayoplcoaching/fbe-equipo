// El check-in corto (2/1/2027): al acabar la última sesión de la semana, en el resumen, tres toques y enviar. Las reglas
// (cuándo sale, qué pregunta y cuándo toca el completo), en logica/checkin-corto.js. Solo FBE Equipo y con su
// consentimiento de salud. Si ya lo envió, no sale; lo enviado se ve y se cambia en Check-in, como siempre.
import { useState } from 'preact/hooks';
import { Icono, Segmentos, useApp, useCarga } from '../comunes.jsx';
import { Escena } from '../Escena.jsx';
import { ESCALAS, ZONAS } from '../../logica/calculos.js';
import { hoyISO, semanaCheckin, lunesDe } from '../../logica/fechas.js';
import { cabeCorto, datosCorto, listoCorto, semanaDelCorto, tocaCompleto } from '../../logica/checkin-corto.js';
import { borrarBorradorCheckin } from '../../logica/cierre.js';
import { vibrar } from '../hapticos.js';

const CINCO = [1, 2, 3, 4, 5].map((n) => [n, String(n)]);
// Antes de elegir, qué es cada extremo (en corto); al elegir, la frase entera de ESCALAS
const EXTREMOS = { energia: '1, exhausto; 5, con energía', recuperacion: '1, agotado; 5, sin fatiga' };

function Escala({ titulo, clave, valor, alCambiar }) {
  const frases = ESCALAS[clave];
  return (
    <div class="pila-xs">
      <strong class="peq">{titulo}</strong>
      <Segmentos etiqueta={titulo} valor={valor} alCambiar={alCambiar} opciones={CINCO.map(([n, t]) => [n, t, frases[n - 1]])} />
      <span class="escala-frase" aria-live="polite">{valor ? frases[valor - 1] : EXTREMOS[clave]}</span>
    </div>
  );
}

export function CheckinCorto({ sigue = null, conSemana = true, alCompleto = null }) {
  const { api, atleta, aviso } = useApp();
  const hoy = hoyISO();
  const lunes = semanaDelCorto({ hoy, sigue, conSemana });
  const d = useCarga(() => (lunes ? api.checkin(atleta.id, lunes) : Promise.resolve(null)), [atleta.id, lunes]);
  const [energia, setEnergia] = useState(null);
  const [recuperacion, setRecuperacion] = useState(null);
  const [molesta, setMolesta] = useState(null);
  const [zonas, setZonas] = useState({});
  const [conNota, setConNota] = useState(false);
  const [notas, setNotas] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [enviado, setEnviado] = useState(false);
  const x = d.datos;
  if (!x || (x.checkin && !enviado) || !cabeCorto(x.apartados)) return null;
  const completo = tocaCompleto(x.recientes || (x.anterior ? [x.anterior] : []), lunes);
  const marcadas = ZONAS.filter(([z]) => zonas[z] > 0);
  const falta = molesta === true && !marcadas.length;

  async function enviar() {
    setEnviando(true);
    try {
      const m = Object.fromEntries(ZONAS.map(([z]) => [z, molesta ? zonas[z] || 0 : 0]));
      await api.guardarCheckin(atleta.id, lunes, datosCorto({ energia, recuperacion, notas }, x.checkin), m);
      borrarBorradorCheckin(atleta.id, lunes);
      setEnviado(true);
      vibrar('checkin');
      try { window.dispatchEvent(new Event('fbe-checkin')); } catch { /* */ }
    } catch (e) { aviso(e.message, 'error'); } finally { setEnviando(false); }
  }

  if (enviado) {
    return (
      <section class="panel panel-pad pila-s checkin-corto" role="status">
        <Escena id="checkin-corto-hecho" clase="ckc-escena" />
        <p><span class="ckc-ok"><Icono n="hecho" /></span> <strong>Enviado a tu coach.</strong></p>
        {completo && alCompleto && (
          <>
            <p class="peq secundario">Este mes toca también el completo: sueño, motivación y alguna medida.</p>
            <div class="fila-envolver"><button type="button" class="btn btn-peq" onClick={alCompleto}>Hacerlo ahora</button></div>
          </>
        )}
      </section>
    );
  }
  return (
    <section class="panel panel-pad pila checkin-corto" aria-labelledby="ckc-titulo">
      <div class="pila-xs">
        <h2 id="ckc-titulo">{lunes === lunesDe(hoy) ? 'Tu semana, en tres toques' : 'Tu semana pasada, en tres toques'}</h2>
        <p class="peq secundario">Con esto tu coach prepara la siguiente.</p>
      </div>
      <Escala titulo="Energía" clave="energia" valor={energia} alCambiar={setEnergia} />
      <Escala titulo="Recuperación" clave="recuperacion" valor={recuperacion} alCambiar={setRecuperacion} />
      <div class="pila-s">
        <strong class="peq">¿Te ha molestado algo?</strong>
        <Segmentos etiqueta="¿Te ha molestado algo?" valor={molesta} alCambiar={setMolesta} opciones={[[false, 'No'], [true, 'Sí']]} />
        {molesta && (
          <div class="zonas ckc-zonas" role="group" aria-label="Zonas con molestias">
            {ZONAS.map(([z, nombre]) => <button type="button" key={z} aria-pressed={zonas[z] > 0 ? 'true' : 'false'} onClick={() => setZonas((m) => ({ ...m, [z]: m[z] > 0 ? 0 : 1 }))}>{nombre}</button>)}
          </div>
        )}
        {molesta && marcadas.map(([z, nombre]) => (
          <div class="zona-intensidad ckc-fila" key={z}>
            <span class="peq">{nombre}</span>
            <Segmentos clase="dolor" etiqueta={`Intensidad en ${nombre}`} valor={zonas[z]} alCambiar={(v) => setZonas((m) => ({ ...m, [z]: v ?? 1 }))}
              opciones={ESCALAS.molestia.slice(1).map((t, i) => [i + 1, ['Leve', 'Moderada', 'Grave'][i], t])} />
          </div>
        ))}
        {molesta && marcadas.length > 0 && <p class="peq secundario">Si un dolor es agudo o no mejora, avisa a tu coach directamente.</p>}
      </div>
      {conNota
        ? <div class="campo ckc-nota"><label for="ckc-nota">Algo más para tu coach</label><textarea id="ckc-nota" class="area" value={notas} onInput={(e) => setNotas(e.currentTarget.value)} placeholder="Viajes, cambios de horario, cómo te has sentido…" /></div>
        : <button type="button" class="btn-texto mini" style="justify-self:start" onClick={() => setConNota(true)}>Añadir una nota</button>}
      <button type="button" class="btn btn-primario btn-grande" disabled={enviando || falta || !listoCorto({ energia, recuperacion, molesta })} onClick={enviar}>
        {enviando ? 'Enviando…' : falta ? 'Marca la zona' : 'Enviar a tu coach'}
      </button>
    </section>
  );
}
