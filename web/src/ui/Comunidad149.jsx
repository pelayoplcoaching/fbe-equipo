// (149, 20/12/2026) La comunidad, tanda B2 (séptima parte): compromisos públicos y «Sé de esto». En Equipo, dos plegables
// («Compromisos» y «Quién sabe de qué»); en el perfil de alguien, de qué sabe; en los ajustes del equipo, elegir de qué sabes.
// Sin la 149, nada.
import { useState } from 'preact/hooks';
import { useApp, useCarga, useUnaVez, Icono, Hoja } from './comunes.jsx';
import { LoboCom } from './LoboCom.jsx';
import { useComunidad1219 } from './AnioEquipo.jsx';
import { PlegableEquipo } from './PlegableEquipo.jsx';
import { hoyISO, sumarDias, fmtCorta } from '../logica/fechas.js';
import { problemaCompromiso, textoFecha, textoAnimos, abiertosMios, MAX_COMPROMISO, MAX_ABIERTOS, DIAS_MAX_COMPROMISO, TEMAS_SE_DE, MAX_SE_DE, textoSeDe, porTema } from '../logica/comunidad-149.js';

export function useCon149() {
  const c19 = useComunidad1219();
  const r = useCarga(() => c19.con149().catch(() => null), []);
  return r.datos == null ? null : r.datos === true;
}
// («Sé de esto» de todos, una vez para toda la pantalla aunque haya varios perfiles)
let cacheSeDe = null;
const seDe149 = (c19, v) => {
  if (!cacheSeDe || cacheSeDe.v !== v || Date.now() - cacheSeDe.t > 10000) cacheSeDe = { v, t: Date.now(), p: c19.seDe().catch(() => []) };
  return cacheSeDe.p;
};

// ---------- 1. Compromisos públicos ----------
export function CompromisosEquipo({ coach = false, cambios = 0 }) {
  const con149 = useCon149();
  if (!con149) return null;
  return <PlegableEquipo id="compromisos" titulo="Compromisos" icono="bandera" cuenta=".c49-item"><Compromisos coach={coach} cambios={cambios} /></PlegableEquipo>;
}
function Compromisos({ coach, cambios }) {
  const { aviso } = useApp();
  const c19 = useComunidad1219();
  const [v, setV] = useState(0);
  const lista = useCarga(() => c19.compromisos(), [v, cambios]);
  const [nuevo, setNuevo] = useState(false);
  const [ocupado, una] = useUnaVez();
  const hoy = hoyISO();
  if (!lista.datos) return null;
  const hacer = (fn, ok) => una(async () => { try { await fn(); if (ok) aviso(ok); setV((n) => n + 1); } catch (e) { aviso(e.message, 'error'); } });
  const puedo = !coach && abiertosMios(lista.datos, hoy) < MAX_ABIERTOS;
  return (
    <div class="pila-s c49-compromisos">
      <p class="mini secundario">Un objetivo con fecha que el equipo ve y anima. Nada de peso corporal ni de calorías.</p>
      {lista.datos.length ? (
        <ul class="lista c49-lista">
          {lista.datos.map((c) => (
            <li key={c.id} class={c.cumplido_en ? 'c49-item c49-cumplido' : 'c49-item'}>
              <span class="c49-sello" aria-hidden="true"><Icono n={c.cumplido_en ? 'trofeo' : 'bandera'} /></span>
              <span class="pila-xs c49-texto">
                <span class="mini c49-quien">{c.mio ? 'Tu compromiso' : c.nombre}</span>
                <strong class="c49-t">{c.texto}</strong>
                <span class="mini secundario">{textoFecha(c, hoy, fmtCorta)}{c.animos ? ` · ${textoAnimos(c.animos)}` : ''}</span>
              </span>
              <span class="fila c49-acciones">
                {c.mio && !c.cumplido_en && <button type="button" class="btn btn-peq btn-primario" disabled={ocupado} onClick={() => hacer(() => c19.cumplirCompromiso(c.id), '¡Cumplido! El equipo lo celebra contigo 🎉')}>¡Cumplido!</button>}
                {!c.mio && !coach && !c.cumplido_en && (
                  <button type="button" class="btn btn-peq c49-animar" aria-pressed={c.animado ? 'true' : 'false'} disabled={ocupado}
                    aria-label={c.animado ? `Ya animas a ${c.nombre}` : `Animar a ${c.nombre}`} onClick={() => hacer(() => c19.animarCompromiso(c.id, !c.animado), c.animado ? null : `Ánimo mandado a ${c.nombre} 💪`)}>💪</button>
                )}
                {(c.mio || coach) && <button type="button" class="btn btn-icono plano" disabled={ocupado} aria-label={`Quitar «${c.texto}»`} onClick={() => hacer(() => c19.quitarCompromiso(c.id), 'Compromiso quitado')}><Icono n="basura" /></button>}
              </span>
            </li>
          ))}
        </ul>
      ) : <p class="peq secundario c49-vacio">{coach ? 'Aún nadie se ha comprometido a nada.' : '¿Tienes algo en mente para las próximas semanas? Dilo delante del equipo: ayuda a cumplirlo.'}</p>}
      {puedo && <button type="button" class="btn btn-peq c49-nuevo" onClick={() => setNuevo(true)}><Icono n="mas" /> Me comprometo a…</button>}
      {nuevo && <HojaCompromiso alCerrar={() => setNuevo(false)} alHecho={() => { setNuevo(false); setV((n) => n + 1); }} />}
    </div>
  );
}
function HojaCompromiso({ alCerrar, alHecho }) {
  const { aviso } = useApp();
  const c19 = useComunidad1219();
  const hoy = hoyISO();
  const [texto, setTexto] = useState('');
  const [fecha, setFecha] = useState(sumarDias(hoy, 30));
  const [ocupado, una] = useUnaVez();
  const guardar = (e) => {
    e.preventDefault();
    const p = problemaCompromiso(texto, fecha, hoy);
    if (p) { aviso(p, 'error'); return; }
    una(async () => { try { await c19.ponerCompromiso(texto, fecha); aviso('Compromiso puesto: el equipo ya lo ve'); alHecho(); } catch (err) { aviso(err.message, 'error'); } });
  };
  return (
    <Hoja titulo="Me comprometo a…" alCerrar={alCerrar}>
      <form class="pila" onSubmit={guardar}>
        <LoboCom id="compromiso" />
        <div class="campo"><label for="c49-texto">Tu compromiso</label>
          <input id="c49-texto" class="entrada" maxLength={MAX_COMPROMISO} value={texto} placeholder="Hacer mi primera dominada" onInput={(e) => setTexto(e.currentTarget.value)} /></div>
        <div class="campo"><label for="c49-fecha">Para cuándo</label>
          <input id="c49-fecha" type="date" class="entrada" min={sumarDias(hoy, 1)} max={sumarDias(hoy, DIAS_MAX_COMPROMISO)} value={fecha} onInput={(e) => setFecha(e.currentTarget.value)} /></div>
        <p class="mini secundario">Lo ve el equipo, con tu nombre, y puede animarte. Cuando lo cumplas, lo marcas y se lo decimos a quien te animó. Nada de peso corporal ni de calorías: eso, con tu coach.</p>
        <button class="btn btn-primario" disabled={ocupado}>Comprometerme</button>
      </form>
    </Hoja>
  );
}

// ---------- 2. «Sé de esto» ----------
// En los ajustes del equipo: de qué sabes (hasta tres)
export function FichaSeDe() {
  const { aviso } = useApp();
  const c19 = useComunidad1219();
  const con149 = useCon149();
  const [v, setV] = useState(0);
  const lista = useCarga(() => (con149 ? seDe149(c19, v) : Promise.resolve(null)), [con149, v]);
  const [ocupado, una] = useUnaVez();
  if (!con149 || !lista.datos) return null;
  const mios = lista.datos.find((x) => x.yo)?.temas || [];
  const cambiar = (k) => {
    const n = mios.includes(k) ? mios.filter((x) => x !== k) : [...mios, k];
    if (n.length > MAX_SE_DE) { aviso(`Como mucho ${MAX_SE_DE}: quita una antes`, 'error'); return; }
    una(async () => { try { await c19.ponerSeDe(n); cacheSeDe = null; setV((x) => x + 1); } catch (e) { aviso(e.message, 'error'); } });
  };
  return (
    <div class="campo c49-se-de"><span id="c49-sd-t" class="etiqueta">Sé de esto (opcional)</span>
      <div class="c49-temas" role="group" aria-labelledby="c49-sd-t">
        {TEMAS_SE_DE.map(([k, n]) => (
          <button key={k} type="button" class="c49-tema" aria-pressed={mios.includes(k) ? 'true' : 'false'} disabled={ocupado} onClick={() => cambiar(k)}>{n}</button>
        ))}
      </div>
      <span class="ayuda">Hasta tres cosas en las que puedes echar una mano. Lo ve el equipo en tu perfil y en «Quién sabe de qué».</span></div>
  );
}
// En el perfil de alguien: de qué sabe
export function SeDeEnPerfil({ perfilId, yo = false }) {
  const c19 = useComunidad1219();
  const con149 = useCon149();
  const lista = useCarga(() => (con149 ? seDe149(c19, 0) : Promise.resolve(null)), [con149, perfilId]);
  if (!con149 || !lista.datos) return null;
  const temas = lista.datos.find((x) => x.perfil_id === perfilId)?.temas || [];
  if (!temas.length) return null;
  return <p class="peq c49-en-perfil"><span class="c49-fp-sello" aria-hidden="true">💡</span><span>{yo ? 'Sabes de' : 'Sabe de'} <strong>{textoSeDe(temas)}</strong></span></p>;
}
// En Equipo: quién sabe de qué
export function QuienSabe({ cambios = 0 }) {
  const c19 = useComunidad1219();
  const con149 = useCon149();
  const lista = useCarga(() => (con149 ? seDe149(c19, cambios) : Promise.resolve(null)), [con149, cambios]);
  if (!con149 || !lista.datos) return null;
  const temas = porTema(lista.datos);
  return (
    <PlegableEquipo id="sabe" titulo="Quién sabe de qué" icono="pregunta" cuenta=".c49-sabe-item">
      <LoboCom id="sabe-de" apartado />
      {temas.length ? (
        <ul class="lista c49-sabe">
          {temas.map((x) => <li key={x.tema} class="c49-sabe-item"><strong class="peq">{x.nombre}</strong><span class="peq secundario">{x.personas.join(', ')}</span></li>)}
        </ul>
      ) : <p class="peq secundario">Nadie lo ha dicho todavía. Elige de qué sabes en los ajustes del equipo (la rueda, arriba).</p>}
      <p class="mini terciario">Para pedir una mano, pregunta en el muro y menciona a quien sepa.</p>
    </PlegableEquipo>
  );
}
