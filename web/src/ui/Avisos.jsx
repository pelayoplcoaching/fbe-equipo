import { useState } from 'preact/hooks';
import { useApp, useCarga, Icono, Hoja, Cargando, usePreferencia, TresLineas } from './comunes.jsx';
import { hoyISO, desdeISO, instanteMadrid, fmtProgramado, sumarDias, fechaMadrid } from '../logica/fechas.js';
import { TextoConEnlaces } from './Enlaces.jsx';
import { LOBO } from './marca-lobo.js';
import { HojaProgramar } from './Programar.jsx';

const MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const corta = (iso) => { const d = desdeISO(iso); return `${d.getDate()} ${MES[d.getMonth()]}`; };
export function textoVigencia(a, hoy = hoyISO()) {
  if (a.desde > hoy) return a.hasta ? `Del ${corta(a.desde)} al ${corta(a.hasta)}` : `Desde el ${corta(a.desde)}`;
  return a.hasta ? `Hasta el ${corta(a.hasta)}` : 'Sin fecha de fin';
}

// A quién va un aviso (094: también a un grupo)
const paraQuien = (a, nombre) => (a.atleta_id ? `Para ${nombre[a.atleta_id] || 'un atleta'}` : a.grupo === 'esencial' ? 'Para los de FBE Esencial' : a.grupo === 'seguimiento' ? 'Para los que llevan seguimiento' : 'Para todos');

// Atleta: los avisos en vigor de su coach, fijados arriba en Hoy hasta que los cierra (en este móvil)
// enTramo: va bajo el título «De tu coach» de Hoy (vista 255): no lo repite (solo dice «Para ti» si es solo tuyo)
export function AvisosCoach({ enTramo = false }) {
  const { api, atleta } = useApp();
  const res = useCarga(() => api.avisos(atleta.id, hoyISO(), { esencial: atleta.modalidad === 'por_su_cuenta' }).catch(() => []), [atleta.id], { recuerdo: `avisos:${atleta.id}` });
  const [cerrados, setCerrados] = usePreferencia(`fbe-avisos-cerrados-${atleta.id}`, []);
  const lista = (res.datos || []).filter((a) => !cerrados.includes(a.id));
  // (FBE Esencial) quien va por su cuenta no tiene coach: sus avisos son de Pelayo
  const de = atleta.modalidad === 'por_su_cuenta' ? 'Pelayo' : 'tu coach';
  if (!lista.length) return null;
  return (
    <div class="pila-s">
      {lista.map((a) => (
        <section key={a.id} class="aviso-coach" aria-label={`Aviso de ${de}`}>
          <img class="aviso-lobo" src={LOBO} alt="" width="36" height="36" aria-hidden="true" />
          <div class="pila-xs">
            {enTramo ? a.atleta_id && <span class="mini aviso-de">Para ti</span> : <span class="mini aviso-de">De {de}{a.atleta_id ? ', para ti' : ''}</span>}
            {/* (vista 257) como mucho tres líneas, con «Leer más» (si lleva un vídeo, entero: el vídeo se ve debajo).
                (5/12/2026) su clase no es `aviso-texto`: esa es la de los avisos rojos de la carrera y lo pintaba en rojo */}
            {/youtu\.?be/i.test(a.texto) ? <TextoConEnlaces texto={a.texto} /> : <TresLineas como="div" clase="aviso-coach-texto"><TextoConEnlaces texto={a.texto} como="span" /></TresLineas>}
            {a.hasta && <span class="mini terciario">{textoVigencia(a)}</span>}
          </div>
          <button class="btn btn-icono plano amb-aviso-x" onClick={() => setCerrados([...cerrados, a.id].slice(-50))} aria-label="Ocultar el aviso"><Icono n="cerrar" /></button>
        </section>
      ))}
    </div>
  );
}

// Coach: crear, ver y quitar avisos
export function HojaAvisos({ alCerrar }) {
  const { api, aviso } = useApp();
  const avisos = useCarga(() => api.avisosCoach(), []);
  const atletas = useCarga(() => api.atletas(), []);
  const hoy = hoyISO();
  const [f, setF] = useState({ texto: '', para: '', desde: hoy, hasta: '', programar: false, dia: sumarDias(fechaMadrid(), 1), hora: '08:00' });
  const [cambiar, setCambiar] = useState(null); // v0.48: un aviso programado a cambiar
  const [ocupado, setOcupado] = useState(false);
  const nombre = Object.fromEntries((atletas.datos || []).map((a) => [a.id, a.nombre]));
  const instante = f.programar ? instanteMadrid(f.dia, f.hora) : null;
  const futuro = !f.programar || (!!instante && Date.parse(instante) > Date.now() + 60000);
  const desdeReal = f.programar ? f.dia : f.desde;
  const valido = /[^\s\u200b\ufeff]/.test(f.texto) && desdeReal && (!f.hasta || f.hasta >= desdeReal) && futuro;
  const [verCaducados, setVerCaducados] = useState(false);
  const todos = avisos.datos || [];
  const vigentes = todos.filter((a) => !a.hasta || a.hasta >= hoy);
  const caducados = todos.filter((a) => a.hasta && a.hasta < hoy).reverse();
  async function publicar(e) {
    e.preventDefault();
    if (!valido) return;
    setOcupado(true);
    try {
      const grupo = f.para.startsWith('grupo:') ? f.para.slice(6) : null;
      await api.guardarAviso({ texto: f.texto.trim(), atleta_id: grupo ? null : f.para || null, grupo, desde: f.desde, hasta: f.hasta || null, enviarEn: instante });
      aviso(instante ? `Aviso programado para el ${fmtProgramado(instante)}` : 'Aviso publicado');
      setF({ ...f, texto: '', para: '', desde: hoy, hasta: '', programar: false });
      avisos.recargar(true);
    } catch (err) { aviso(err.message, 'error'); } finally { setOcupado(false); }
  }
  async function quitar(a) {
    try { await api.borrar('avisos', a.id); aviso('Aviso quitado'); avisos.recargar(true); } catch (err) { aviso(err.message, 'error'); }
  }
  return (
    <Hoja titulo="Avisos para tus atletas" alCerrar={alCerrar} ancho={620}>
      <p class="peq secundario">Aparecen fijados arriba en su pantalla de Hoy mientras estén en vigor. Cada atleta puede cerrarlos.</p>
      {avisos.cargando && !avisos.datos ? <Cargando /> : vigentes.length > 0 && (
        <ul class="lista avisos-lista">
          {vigentes.map((a) => (
            <li key={a.id} class="panel-pad aviso-fila">
              <div class="pila-xs">
                <span class="mini terciario">{paraQuien(a, nombre)}. {a.programado ? `Programado para el ${fmtProgramado(a.enviar_en)}` : a.desde > hoy ? 'Programado' : 'En vigor'}{a.programado && !a.hasta ? '' : `: ${textoVigencia(a, hoy).toLowerCase()}`}</span>
                <span>{a.texto}</span>
                {a.programado && <button class="btn-texto mini" style="justify-self:start" onClick={() => setCambiar(a)}><Icono n="editar" /> Cambiar</button>}
              </div>
              <button class="btn btn-icono plano" onClick={() => quitar(a)} aria-label={`Quitar el aviso «${a.texto.slice(0, 40)}»`}><Icono n="basura" /></button>
            </li>
          ))}
        </ul>
      )}
      {caducados.length > 0 && (
        <div class="pila-s">
          <button type="button" class="btn-texto mini" style="justify-self:start" aria-expanded={verCaducados ? 'true' : 'false'} onClick={() => setVerCaducados(!verCaducados)}>{verCaducados ? 'Ocultar' : 'Ver'} los caducados ({caducados.length})</button>
          {verCaducados && (
            <ul class="lista avisos-lista caducados">
              {caducados.map((a) => (
                <li key={a.id} class="panel-pad aviso-fila">
                  <div class="pila-xs">
                    <span class="mini terciario">{paraQuien(a, nombre)}. Caducó el {corta(a.hasta)}</span>
                    <span>{a.texto}</span>
                  </div>
                  <button class="btn btn-icono plano" onClick={() => quitar(a)} aria-label={`Borrar el aviso caducado «${a.texto.slice(0, 40)}»`}><Icono n="basura" /></button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      <form class="pila" onSubmit={publicar}>
        <div class="campo">
          <label for="av-texto">Nuevo aviso</label>
          <textarea id="av-texto" class="area" rows={3} maxLength={600} placeholder="Del 3 al 9 de noviembre estoy de congreso: os respondo por la tarde." value={f.texto} onInput={(e) => setF({ ...f, texto: e.currentTarget.value })} />
          <span class="ayuda num">{f.texto.length}/600</span>
        </div>
        <div class="campo">
          <label for="av-para">Para</label>
          <select id="av-para" class="selector" value={f.para} onChange={(e) => setF({ ...f, para: e.currentTarget.value })}>
            <option value="">Todos tus atletas</option>
            {/* (094) con atletas de FBE Esencial: un aviso solo para ellos o solo para los que llevan seguimiento */}
            {(atletas.datos || []).some((a) => a.modalidad === 'por_su_cuenta' && a.estado !== 'baja') && (
              <>
                <option value="grupo:esencial">Todos los de FBE Esencial</option>
                <option value="grupo:seguimiento">Todos los que llevan seguimiento</option>
              </>
            )}
            {(atletas.datos || []).filter((a) => a.estado !== 'baja').map((a) => <option key={a.id} value={a.id}>{a.nombre}</option>)}
          </select>
        </div>
        <label class="casilla"><input type="checkbox" checked={f.programar} onChange={(e) => setF({ ...f, programar: e.currentTarget.checked })} /><span>Programar el envío (a una hora concreta)</span></label>
        <div class="fila-campos">
          {f.programar ? (
            <>
              <div class="campo"><label for="av-dia">Sale el</label><input id="av-dia" class="entrada" type="date" required min={fechaMadrid()} max={sumarDias(fechaMadrid(), 89)} value={f.dia} onInput={(e) => setF({ ...f, dia: e.currentTarget.value })} /></div>
              <div class="campo"><label for="av-hora">A las</label><input id="av-hora" class="entrada" type="time" required step="300" value={f.hora} onInput={(e) => setF({ ...f, hora: e.currentTarget.value })} /></div>
            </>
          ) : <div class="campo"><label for="av-desde">Desde</label><input id="av-desde" class="entrada" type="date" required value={f.desde} onInput={(e) => setF({ ...f, desde: e.currentTarget.value })} /></div>}
          <div class="campo"><label for="av-hasta">Hasta (opcional)</label><input id="av-hasta" class="entrada" type="date" value={f.hasta} min={desdeReal} onInput={(e) => setF({ ...f, hasta: e.currentTarget.value })} /></div>
        </div>
        {f.programar && <span class={`peq ${futuro ? 'secundario' : 'error-campo'}`}>{futuro && instante ? `Saldrá el ${fmtProgramado(instante)} (hora de Madrid): hasta entonces no lo ven ni les llega nada.` : 'Esa hora ya ha pasado: elige una más adelante.'}</span>}
        {f.hasta && f.hasta < desdeReal && <span class="error-campo">La fecha de fin es anterior a la de inicio.</span>}
        <button class="btn btn-primario btn-grande" disabled={!valido || ocupado}><Icono n={f.programar ? 'reloj' : 'altavoz'} /> {f.programar ? 'Programar aviso' : 'Publicar aviso'}</button>
      </form>
      {cambiar && (
        <HojaProgramar titulo="Cambiar el aviso programado" inicial={cambiar.enviar_en} conTexto texto={cambiar.texto} boton="Guardar" alCerrar={() => setCambiar(null)}
          alGuardar={async ({ enviarEn, texto }) => { try { await api.guardarAviso({ texto, atleta_id: cambiar.atleta_id, hasta: cambiar.hasta && cambiar.hasta >= fechaMadrid(new Date(enviarEn)) ? cambiar.hasta : null, enviarEn }, cambiar.id); aviso(`Ahora sale el ${fmtProgramado(enviarEn)}`); setCambiar(null); avisos.recargar(true); } catch (e) { aviso(e.message, 'error'); } }}
          alEnviarYa={async ({ texto }) => { try { await api.guardarAviso({ texto, atleta_id: cambiar.atleta_id, desde: hoy, hasta: cambiar.hasta, enviarEn: null }, cambiar.id); aviso('Aviso publicado'); setCambiar(null); avisos.recargar(true); } catch (e) { aviso(e.message, 'error'); } }} />
      )}
    </Hoja>
  );
}
