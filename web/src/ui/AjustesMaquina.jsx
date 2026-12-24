// (24/12/2026, encargo de Pelayo) Los ajustes de cada máquina, en pantalla: lo apuntado (asiento 4, respaldo 2) junto a la serie y la hoja
// donde se apuntan. Se guardan por ejercicio y por sitio. Lógica en logica/ajustes-maquina.js; se guardan con datos/api-ajustes.js.
import { useState } from 'preact/hooks';
import { useApp, Hoja, Icono } from './comunes.jsx';
import { LARGO_AJUSTE, LARGO_OTRO, ajusteEn, camposDe, datosAjuste, enOtrosSitios, limpiarAjuste, nombreAjuste, textoAjuste } from '../logica/ajustes-maquina.js';
import { vibrar } from './hapticos.js';

// Lo apuntado, en una fila que se toca para cambiarlo; nada si no hay nada
export function AjustesPuestos({ valor, sitio, alAbrir }) {
  const d = ajusteEn(valor, sitio); if (!d) return null;
  return (
    <button type="button" class="ajm-fila" onClick={alAbrir}>
      <Icono n="ajustes" width="18" height="18" />
      <span class="ajm-datos"><span class="sr">Tus ajustes:</span>{datosAjuste(d).map(([n, v]) => <span class="ajm-dato" key={n}><span>{n}</span> <b>{v}</b></span>)}{d.otro && <span class="ajm-dato ajm-otro">{d.otro}</span>}<span class="sr">Cambiar</span></span>
    </button>
  );
}

// (con «join»: con una plantilla, el reparto de estilos creería que cualquier clase que empiece así sale aquí)
const idDe = (k) => ['ajm', k].join('-');
const DONDE = { casa: 'en casa', viaje: 'de viaje', gimnasio: 'en el gimnasio' };
// alGuardar(d): promesa. nota: la nota fija que ya tenga en el ejercicio (muchas dicen justo esto)
export function HojaAjustes({ ejercicio, lista, valor, sitio, nota = null, alGuardar, alCerrar }) {
  const { aviso } = useApp();
  const ya = ajusteEn(valor, sitio), campos = [...new Set([...camposDe(ejercicio, lista), ...Object.keys(ya || {}).filter((k) => k !== 'otro')])], otros = enOtrosSitios(valor, sitio);
  const [d, setD] = useState(ya || {});
  const [ocupado, setOcupado] = useState(false);
  const pon = (k) => (e) => setD({ ...d, [k]: e.currentTarget.value });
  const guardar = async (x) => {
    if (ocupado) return; setOcupado(true);
    try { await alGuardar(x); vibrar('hecho'); aviso(limpiarAjuste(x) ? 'Ajustes guardados' : 'Ajustes quitados'); alCerrar(); } catch (e) { aviso(e.message, 'error'); setOcupado(false); }
  };
  return (
    <Hoja titulo="Tus ajustes" alCerrar={alCerrar}>
      <form class="pila ajm-hoja" noValidate onSubmit={(e) => { e.preventDefault(); guardar(d); }}>
        <p class="peq secundario"><strong>{ejercicio.nombre}</strong>. Apúntalos una vez y te salen cada vez que lo hagas {sitio.nombre ? `en ${sitio.nombre}` : DONDE[sitio.clave] || DONDE.gimnasio}.</p>
        <div class="ajm-campos">
          {campos.map((k) => (
            <div class="campo" key={k}><label for={idDe(k)}>{nombreAjuste(k)}</label>
              <input id={idDe(k)} class="entrada" maxLength={LARGO_AJUSTE} autocomplete="off" enterkeyhint="next" value={d[k] || ''} onInput={pon(k)} /></div>
          ))}
        </div>
        <div class="campo"><label for={idDe('otro')}>Otra cosa (si hace falta)</label>
          <input id={idDe('otro')} class="entrada" maxLength={LARGO_OTRO} autocomplete="off" enterkeyhint="done" value={d.otro || ''} onInput={pon('otro')} /></div>
        {nota && <p class="peq secundario">Tu nota dice: «{nota}»</p>}
        {otros.map((o) => <p class="peq secundario" key={o.nombre}>{o.nombre}: {o.texto}.</p>)}
        <button type="submit" class="btn btn-primario btn-grande" disabled={ocupado || (!limpiarAjuste(d) && !ya)}>Guardar</button>
        {ya && <button type="button" class="btn" disabled={ocupado} onClick={() => guardar({})}>Quitar los ajustes</button>}
      </form>
    </Hoja>
  );
}
