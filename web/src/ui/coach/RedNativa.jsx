// (2/1/2027) Cuenta → Cómo va la app, solo en la app del iPhone: probar las «lecturas directas» y encenderlas en este
// iPhone. Apagadas para todos hasta que Pelayo las pruebe en el suyo (ver datos/red-nativa.js).
import { useState } from 'preact/hooks';
import { useApp, Icono, copiar } from '../comunes.jsx';
import { Interruptor } from '../Interruptor.jsx';
import { textoMs } from '../../logica/rendimiento.js';
import { encendida, encender, contado, borrarContado, cuenta, compararRedes } from '../../datos/red-nativa.js';

export const textoPrueba = (r) => (!r ? '' : r.error ? `La prueba no ha terminado: ${r.error}`
  : r.directas < 1 || r.vueltas > 0
    ? `No ha salido por la red del iPhone (${r.directas} directas, ${r.vueltas} de vuelta al navegador${r.motivo ? `: ${r.motivo}` : ''}). No lo enciendas.`
    : `Por el navegador: ${textoMs(r.web)} por consulta. Directas: ${textoMs(r.directa)}. Una lista de ${r.filas} filas: ${textoMs(r.grandeWeb)} y ${textoMs(r.grandeDirecta)}. Mismos datos: ${r.iguales ? 'sí' : 'NO (no lo enciendas)'}.`);

export function RedNativa() {
  const { backend, aviso } = useApp();
  const [si, setSi] = useState(encendida());
  const [probando, setProbando] = useState(false);
  const [r, setR] = useState(null);
  const [, repintar] = useState(0);
  const c = contado();
  const directas = c.directas + cuenta.directas, vueltas = c.vueltas + cuenta.vueltas;
  const probar = async () => {
    setProbando(true);
    try { setR(await compararRedes((t, f) => backend.select(t, f))); } catch (e) { setR({ error: e?.message || 'error' }); } finally { setProbando(false); setSi(encendida()); }
  };
  return (
    <div class="pila-s">
      <h3 class="etq">Lecturas directas · prueba, solo en este iPhone</h3>
      <p class="mini terciario">La app pide los datos a través de su navegador, que antes de cada consulta nueva manda una pregunta previa y espera la respuesta. Por la red del propio iPhone esa pregunta no hace falta. Prueba primero; si dice «Mismos datos: sí», enciéndelo y úsalo unos días. Solo cambia cómo se leen los datos en este iPhone: lo que se guarda va como siempre, y si una lectura no sale por aquí, se hace por el navegador.</p>
      <div class="fila-acciones" style="justify-content:flex-start">
        <button class="btn btn-peq" disabled={probando} onClick={probar}><Icono n="reloj" /> {probando ? 'Probando…' : 'Probar ahora'}</button>
        {r && <button class="btn btn-peq" onClick={async () => aviso((await copiar(`Lecturas directas. ${textoPrueba(r)} Encendido: ${si ? 'sí' : 'no'}. Desde que se apunta: ${directas} directas, ${vueltas} de vuelta${c.motivo ? ` (${c.motivo})` : ''}.`)) ? 'Copiado: pégaselo a Claude' : 'No se ha podido copiar')}><Icono n="copiar" /> Copiar para Claude</button>}
      </div>
      {r && <p class="peq" role="status">{textoPrueba(r)}</p>}
      <ul class="lista">
        <Interruptor id="red-nativa" texto="Usar lecturas directas en este iPhone" valor={si}
          ayuda={directas + vueltas > 0 ? `Hasta ahora: ${directas} directas y ${vueltas} de vuelta al navegador${c.motivo ? ` (${c.motivo})` : ''}.` : null}
          alCambiar={(v) => { encender(v); if (v) borrarContado(); setSi(encendida()); repintar((x) => x + 1); }} />
      </ul>
    </div>
  );
}
