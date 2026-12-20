// (146, 20/12/2026) FBE Esencial, el grupo de salida: «Tus cuatro primeras semanas» (de la semana 1 a la 5) y la orla del grupo
// (de la 13 a la 20), en Hoy, junto a la tarjeta del grupo. Sin la 146, nada.
import { useState } from 'preact/hooks';
import { useApp, useCarga, useUnaVez, Icono } from '../comunes.jsx';
import { HojaCompartir } from '../Compartir.jsx';
import * as juntos from '../../datos/api-juntos.js';
import { ESTADO_SEMANA, lineaRetoInicio, lineaRetoGrupo, lineasOrla, nombresOrla } from '../../logica/juntos.js';
import { fechaLarga } from '../../logica/esencial-alta.js';
import { hoyISO } from '../../logica/fechas.js';

export function RetoInicio({ dep = 0 }) {
  const { backend, atleta } = useApp();
  const r = useCarga(() => juntos.retoInicio(backend).catch(() => null), [atleta?.id, dep]).datos;
  if (!r?.mias) return null;
  const grupo = lineaRetoGrupo(r);
  return (
    <section class="e46-reto" aria-labelledby="e46-reto-t">
      <div class="e46-cab">
        <span class="e46-sello" aria-hidden="true"><Icono n="bandera" width="18" height="18" /></span>
        <span class="pila-xs">
          <strong id="e46-reto-t" class="peq">Tus cuatro primeras semanas</strong>
          <span class="peq secundario">{lineaRetoInicio(r)}</span>
        </span>
      </div>
      <ol class="e46-semanas" aria-label="Tus cuatro primeras semanas">
        {r.mias.map((x, i) => (
          <li key={i} class={`e46-s e46-${x || 'luego'}${i + 1 === Number(r.semana) ? ' e46-ahora' : ''}`}>
            <span class="e46-punto" aria-hidden="true">{x === 'si' ? '✓' : x === 'no' ? '·' : x === 'pausa' ? '‖' : i + 1}</span>
            <span class="mini">{`Semana ${i + 1}`}<span class="sr">{`: ${x ? ESTADO_SEMANA[x] : 'por llegar'}`}</span></span>
          </li>
        ))}
      </ol>
      {grupo && <span class="mini terciario">{grupo} Solo cifras: nadie ve las tuyas.</span>}
    </section>
  );
}

export function OrlaGrupo({ dep = 0 }) {
  const { backend, atleta, aviso } = useApp();
  const [v, setV] = useState(0);
  const o = useCarga(() => juntos.orla(backend).catch(() => null), [atleta?.id, dep, v]).datos;
  const [ocupado, una] = useUnaVez();
  const [compartir, setCompartir] = useState(false);
  if (!o) return null;
  const nombres = nombresOrla(o.nombres || []);
  const cambiar = (si) => una(async () => {
    try { await juntos.orlaNombre(backend, si); aviso(si ? 'Sales con tu nombre en la orla' : 'Ya no sales con tu nombre en la orla'); setV((n) => n + 1); } catch (e) { aviso(e.message, 'error'); }
  });
  const datos = { tipo: 'reto', etiqueta: 'La orla del grupo', nombre: `Grupo del ${fechaLarga(String(o.lunes).slice(0, 10))}`, fecha: hoyISO(),
    cifra: { v: String(o.llegasteis), u: '', t: Number(o.llegasteis) === 1 ? 'ha llegado a la semana 12' : 'hemos llegado a la semana 12' },
    lineas: [`Empezamos ${o.empezasteis}`, `${o.sesiones} sesiones entre todos`, `${o.semanas} semanas cumplidas`], subtitulo: null };
  return (
    <section class="e46-orla" aria-labelledby="e46-orla-t">
      <div class="e46-cab">
        <span class="e46-sello e46-oro" aria-hidden="true"><Icono n="trofeo" width="18" height="18" /></span>
        <span class="pila-xs">
          <strong id="e46-orla-t">La orla de tu grupo</strong>
          <span class="mini terciario">{`Los que empezasteis el ${fechaLarga(String(o.lunes).slice(0, 10))}: doce semanas.`}</span>
        </span>
      </div>
      {lineasOrla(o).map((t) => <p key={t} class="peq e46-linea">{t}</p>)}
      {nombres && <p class="peq e46-nombres">{`En la orla: ${nombres}.`}</p>}
      <label class="e46-casilla">
        <input type="checkbox" checked={!!o.con_nombre} disabled={ocupado} onChange={(e) => cambiar(e.currentTarget.checked)} />
        <span class="pila-xs"><span class="peq">Salir con mi nombre en la orla</span><span class="mini terciario">Solo el de pila, y solo lo ven los de tu grupo. Lo quitas cuando quieras.</span></span>
      </label>
      <button type="button" class="btn btn-peq" style="justify-self:start" onClick={() => setCompartir(true)}><Icono n="compartir" /> Compartir la orla</button>
      {compartir && <HojaCompartir logro tipo="reto" titulo="Compartir la orla" datos={datos} nota="Solo lleva las cifras del grupo: ningún nombre." alCerrar={() => setCompartir(false)} />}
    </section>
  );
}
