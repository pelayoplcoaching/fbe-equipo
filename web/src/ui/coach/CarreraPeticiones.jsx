// (1.0.5, punto 9; migración 136) En el panel de Atletas: los atletas de FBE Equipo que piden un plan de carrera de 5 o
// 10 km. «Aceptar y preparar» le enciende la carrera y abre su ficha en Carrera con el asistente relleno con lo que pidió;
// «No aceptar», con lo que le quieras decir. Fuera del arranque.
import { useState } from 'preact/hooks';
import { useApp, useCarga, useUnaVez, Icono, Hoja, olvidarRecuerdos } from '../comunes.jsx';
import { textoPeticion, guardarIntencion, PEDIR_CARRERA } from '../../logica/carrera-esencial.js';
import { fmtCorta } from '../../logica/fechas.js';
import * as CE from '../../datos/api-carrera-esencial.js';

// Apagado (PEDIR_CARRERA), los atletas no pueden pedir: no se pregunta nada (salvo en la demo con «?previa=1»)
export function PeticionesCarrera(props) {
  const { modo } = useApp();
  let previa = false;
  try { previa = modo === 'demo' && /[?&]previa=1(&|$)/.test(location.search); } catch { /* */ }
  return PEDIR_CARRERA || previa ? <ListaPeticiones {...props} /> : null;
}
function ListaPeticiones({ abrir }) {
  const { backend, aviso } = useApp();
  // (como el resto del panel: al volver a Atletas a los pocos segundos, lo recordado, sin volver a preguntar)
  const lista = useCarga(() => CE.peticionesPendientes(backend), [], { recuerdo: 'carrera-peticiones' });
  const [no, setNo] = useState(null);
  const [texto, setTexto] = useState('');
  const [ocupado, una] = useUnaVez();
  const l = lista.datos || [];
  if (!l.length) return null;
  const aceptar = (p) => una(async () => {
    try {
      await CE.resolverPeticion(backend, p.id, 'aceptada');
      guardarIntencion(p);
      olvidarRecuerdos();
      aviso('Aceptada: prepara su plan con el asistente');
      lista.recargar(true);
      abrir(p.atleta_id, 'carrera');
    } catch (e) { aviso(e.message, 'error'); }
  });
  const rechazar = () => una(async () => {
    try {
      await CE.resolverPeticion(backend, no.id, 'rechazada', texto.trim() || null);
      setNo(null); setTexto('');
      aviso('Petición no aceptada: se lo hemos dicho');
      lista.recargar(true);
    } catch (e) { aviso(e.message, 'error'); }
  });
  return (
    <section class="panel panel-pad pila-s peticiones-carrera" aria-labelledby="pcar-titulo">
      <h2 id="pcar-titulo" class="h-panel"><Icono n="pasos" /> Te piden un plan de carrera</h2>
      <ul class="pila-s pcar-lista">
        {l.map((p) => (
          <li key={p.id} class="pila-xs">
            <span class="peq"><strong>{p.nombre || 'Un atleta'}</strong> <span class="mini terciario">· {fmtCorta(String(p.creada_en).slice(0, 10))}</span></span>
            <span class="peq secundario">{textoPeticion(p)}</span>
            {p.nota && <span class="mini terciario">«{p.nota}»</span>}
            <div class="fila-envolver">
              <button type="button" class="btn btn-peq btn-primario" disabled={ocupado} onClick={() => aceptar(p)}>Aceptar y preparar</button>
              <button type="button" class="btn btn-peq" disabled={ocupado} onClick={() => setNo(p)}>No aceptar</button>
            </div>
          </li>
        ))}
      </ul>
      {no && (
        <Hoja titulo="No aceptar la petición" alCerrar={() => setNo(null)} medio>
          <div class="pila-s">
            <p class="peq secundario">{no.nombre}: {textoPeticion(no)}</p>
            <label class="campo"><span class="etq">Lo que le dices (opcional; le llega como aviso)</span>
              <textarea class="entrada" rows={3} maxLength={500} placeholder="Mejor lo vemos después de…" value={texto} onInput={(e) => setTexto(e.currentTarget.value)} /></label>
            <div class="fila-envolver">
              <button type="button" class="btn btn-primario" disabled={ocupado} onClick={rechazar}>{ocupado ? 'Guardando…' : 'No aceptar'}</button>
              <button type="button" class="btn" onClick={() => setNo(null)}>Cancelar</button>
            </div>
          </div>
        </Hoja>
      )}
    </section>
  );
}
