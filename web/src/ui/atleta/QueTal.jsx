// (3/12/2026, capítulo de selección, migración 121) FBE Esencial: al acabar un ejercicio que no es básico, una vez,
// «¿Qué tal este ejercicio?». Con «No lo noto» o «No me gusta», propone cambiarlo por su alternativa del mismo movimiento
// (para siempre, como «Cambiar un ejercicio») y lo apunta en «Lo que prefiero evitar» con su motivo. La app nunca lo cambia
// sola: solo con «Cambiar por…». En FBE Equipo no sale (el plan es de su coach).
import { useState } from 'preact/hooks';
import { useApp, useUnaVez, Icono } from '../comunes.jsx';
import { esPorSuCuenta } from '../../logica/esencial.js';
import { tipoDe, porMovimiento, PREGUNTA_QUE_TAL, textoQueTal, claveQueTal } from '../../logica/seleccion.js';
import { alternarEvitado } from '../../logica/perfil-mas.js';

const leer = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const guardar = (k, v) => { try { localStorage.setItem(k, v); } catch { /* sin almacenamiento: puede volver a salir */ } };

// e: la pauta (con su ejercicio y sus alternativas); ej: con el que lo ha hecho; sesionId: esta sesión (ya va cambiada)
export function QueTal({ e, ej, sesionId = null }) {
  const { api, atleta, propio, aviso } = useApp();
  const [paso, setPaso] = useState(() => (atleta?.id && ej?.id && leer(claveQueTal(atleta.id, ej.id)) ? 'hecho' : 'pregunta'));
  const [motivo, setMotivo] = useState(null);
  const [ocupado, una] = useUnaVez();
  if (paso === 'hecho' || propio || !esPorSuCuenta(atleta) || !ej?.id || ej.id !== e?.ejercicio?.id || ej.por_tiempo) return null;
  const tipo = tipoDe(ej);
  if (!tipo || tipo === 'basico') return null;
  const alt = porMovimiento(ej, (e.alternativas || []).filter((a) => a?.id && a.id !== ej.id && a.activo !== false && !a.por_tiempo))[0] || null;
  const cerrar = () => { guardar(claveQueTal(atleta.id, ej.id), '1'); setPaso('hecho'); };
  const responder = (m) => { if (!m || !alt) { cerrar(); return; } setMotivo(m); setPaso('cambiar'); };
  const cambiar = () => una(async () => {
    try {
      await api.esencialAlternativa(e.ejercicio.id, alt.id, { excepto: sesionId });
      try {
        const personal = await api.personal();
        await api.guardarPerfil4({ evitados: alternarEvitado(personal?.evitados || [], ej.id, motivo) });
      } catch { /* lo de evitar es un extra: el cambio ya está hecho */ }
      aviso(`Hecho: tus próximas sesiones ya vienen con ${alt.nombre.toLowerCase()}`, 'ok');
      cerrar();
    } catch (err) { aviso(err.message, 'error'); }
  });
  return (
    <section class="panel panel-pad pila-s fb5-quetal" aria-label={PREGUNTA_QUE_TAL}>
      {paso === 'pregunta' ? (
        <>
          <strong class="peq fb5-quetal-t"><Icono n="pregunta" />{PREGUNTA_QUE_TAL}</strong>
          {/* (belleza 5.33 y 5.34) tres botones grandes, cada uno con su icono */}
          <div class="fb5-quetal-b" role="group" aria-label={`${PREGUNTA_QUE_TAL} ${ej.nombre}`}>
            <button type="button" class="btn" onClick={() => responder(null)}><Icono n="hecho" />Bien</button>
            <button type="button" class="btn" onClick={() => responder('no_noto')}><Icono n="diana" />No lo noto</button>
            <button type="button" class="btn" onClick={() => responder('gusto')}><Icono n="cerrar" />No me gusta</button>
          </div>
        </>
      ) : (
        <>
          <span class="peq">{textoQueTal(alt.nombre.toLowerCase())}</span>
          <div class="fila-envolver">
            <button type="button" class="btn btn-peq btn-primario" disabled={ocupado} onClick={cambiar}>{`Cambiar por ${alt.nombre.toLowerCase()}`}</button>
            <button type="button" class="btn btn-peq btn-texto" onClick={cerrar}>Ahora no</button>
          </div>
        </>
      )}
    </section>
  );
}
