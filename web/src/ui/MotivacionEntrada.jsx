// La entrada de la sección «Motivación y concentración» de Protocolos (9/12/2026; aprobada por Pelayo el 9/12, «Visto bueno a
// todo»; Doc «Protocolos FBE: el marco y el primero»): no es un protocolo que se activa. Cómo se aprende algo difícil (cinco
// pasos, que llevan a los protocolos que ya hay), sus protocolos, lo que sabemos (con su sello y su fuente), lo que se dice
// revisado, sus preguntas, cuándo consultar antes (con el 024, para llamar con un toque), para escuchar y sus fuentes. Los
// textos, en logica/motivacion.js.
// Y, para la ficha de «Meta, obstáculo y plan», tu plan por escrito: los cuatro huecos, guardados solo en este móvil.
import { useState } from 'preact/hooks';
import { Icono } from './comunes.jsx';
import { Imagen, hayImagen } from './Imagen.jsx';
import { fechaMadrid, fmtCorta } from '../logica/fechas.js';
import { SELLOS, enlaceFuente, anioFuente, tipoFuente, TIPOS_FUENTE, protocoloPorId } from '../logica/protocolos.js';
import { AYUDA } from '../logica/estres.js';
import { ENTRADA_MOT, APRENDER, FUENTES_APRENDER, SABEMOS_MOT, VEREDICTOS_MOT, DICHOS_MOT, PREGUNTAS_MOT, CONSULTAR_MOT, CONSULTAR_ANIMO, ESCUCHAR_MOT,
  FUENTES_MOT, fuentesDichoMot, PLAN_HUECOS, clavePlan, planLimpio } from '../logica/motivacion.js';

const ico = (t, c = null) => ({ width: `var(--ico-${t})`, height: `var(--ico-${t})`, flex: 'none', ...(c ? { color: `var(--${c})` } : {}) });
const ICONO_SELLO = { solida: 'escudo', prometedora: 'estrella', debil: 'alerta' };
const ICONO_DICHO = { falso: 'cerrar', pruebas: 'pregunta', matiz: 'ajustes', nocompensa: 'alerta' };
// las mismas que en la ficha de cada protocolo (Protocolos.jsx): el sitio de cada pódcast o vídeo, con su color
const plataforma = (url) => (/spotify\./.test(url) ? 'spotify' : /youtube\.|youtu\.be/.test(url) ? 'youtube' : /ivoox\./.test(url) ? 'ivoox' : 'otra');
const NOMBRE_PLATAFORMA = { spotify: 'Spotify', youtube: 'YouTube', ivoox: 'iVoox', otra: 'Web' };
const COLOR_PLATAFORMA = { spotify: 'ok', youtube: 'alerta', ivoox: 'aviso', otra: 'morado' };

// Los botones de «ir a»: a un protocolo o a una sección (solo los que existen)
function BotonesIr({ ir, irA, clase = '' }) {
  const validos = (ir || []).filter(([tipo, id]) => tipo === 'seccion' || protocoloPorId(id));
  if (!validos.length) return null;
  return (
    <span class={`estr-ir ${clase}`}>{validos.map((v) => (
      <button key={v[1]} type="button" class="btn-texto mini mot-ir" onClick={() => irA(v)}>{v[2]} <Icono n="derecha" style={ico(12)} /></button>
    ))}</span>
  );
}

// Cómo se aprende algo difícil: cinco pasos, en su orden
function Aprender({ irA }) {
  return (
    <section class="panel panel-pad pila-s mot-aprender" aria-labelledby="mot-aprender-h">
      <h2 id="mot-aprender-h" class="etq prot-h"><Icono n="progreso" style={ico(16, 'morado')} /> Cómo se aprende algo difícil</h2>
      <ol class="mot-pasos">
        {APRENDER.map(([id, titulo, texto, icono, ir], i) => (
          <li key={id} class="mot-paso" data-p={id}>
            <span class="mot-paso-n" aria-hidden="true"><span class="num">{i + 1}</span></span>
            <span class="pila-xs">
              <span class="mot-paso-cab"><Icono n={icono} style={ico(16)} /><strong class="peq">{titulo}</strong></span>
              <span class="mini secundario">{texto}</span>
              <BotonesIr ir={ir} irA={irA} clase="mot-paso-ir" />
            </span>
          </li>
        ))}
      </ol>
      <p class="mini terciario mot-aprender-fuente">Fuentes: {FUENTES_APRENDER.map(([c, q, f], i) => (
        <span key={f}>{i > 0 ? ', ' : ''}<a href={enlaceFuente(f)} target="_blank" rel="noopener noreferrer" title={q}>{c}</a></span>
      ))}.</p>
    </section>
  );
}

// alIr({ seccion, protocolo }): ir a otra sección o a un protocolo; children: los protocolos de la sección
export function EntradaMotivacion({ alIr = null, children = null }) {
  const irProtocolo = (id) => { const x = protocoloPorId(id); if (x) alIr?.({ seccion: x.seccion, protocolo: id }); };
  const irA = ([tipo, id]) => (tipo === 'seccion' ? alIr?.({ seccion: id, protocolo: null }) : irProtocolo(id));
  return (
    <div class="pila mot-entrada">
      <p class="prot-entrada mot-intro">{ENTRADA_MOT}</p>

      <Aprender irA={irA} />

      {children}

      <section class="pila-s prot-parte mot-bloque">
        <h2 class="etq prot-h"><Icono n="estrella" style={ico(16, 'morado')} /> Lo que sabemos</h2>
        <ul class="mov-ben-lista">
          {SABEMOS_MOT.map((x) => (
            <li key={x.id}>
              <details class="mov-ben mot-sabe" data-s={x.id}>
                <summary>
                  <span class="mov-ben-img" aria-hidden="true">{hayImagen(x.img) ? <Imagen id={x.img} clase="prot-img" tamanos="(min-width: 720px) 200px, 30vw" /> : <Icono n={x.icono} style={ico(20)} />}</span>
                  <span class="pila-xs"><strong>{x.titulo}</strong>
                    <span class={`chip ${SELLOS[x.sello][1]} prot-chip mov-ben-sello`}><Icono n={ICONO_SELLO[x.sello]} style={ico(12)} /> {SELLOS[x.sello][0]}</span></span>
                </summary>
                <p class="peq">{x.texto}</p>
                <ul class="mov-fuentes">{x.fuentes.map(([c, q, f]) => <li key={f} class="mini"><a href={enlaceFuente(f)} target="_blank" rel="noopener noreferrer">{c}</a> <span class="terciario">{q}</span></li>)}</ul>
                <BotonesIr ir={x.ir} irA={irA} clase="estr-ir-sabe" />
              </details>
            </li>
          ))}
        </ul>
      </section>

      <section class="pila-s prot-parte mot-bloque">
        <h2 class="etq prot-h"><Icono n="historial" style={ico(16, 'morado')} /> Lo que se dice, revisado</h2>
        {hayImagen('mot-dichos') && <span class="mov-consejo-img" aria-hidden="true"><Imagen id="mot-dichos" clase="prot-img" tamanos="(min-width: 720px) 640px, 100vw" /></span>}
        <p class="mini secundario">Lo que se oye sobre concentrarse, estudiar y no dejarlo, uno a uno.</p>
        <ol class="mov-consejos">
          {DICHOS_MOT.map(([t, v, pq, f]) => (
            <li key={t} class="mov-consejo mot-dicho" data-v={v}>
              <span class="mov-consejo-cab"><strong class="peq">{t}</strong>
                <span class={`chip ${VEREDICTOS_MOT[v][1]} prot-chip mov-veredicto`}><Icono n={ICONO_DICHO[v]} style={ico(12)} /> {VEREDICTOS_MOT[v][0]}</span></span>
              <span class="mini secundario">{pq}{fuentesDichoMot(f).map((x) => <span key={x[2]}> <a href={enlaceFuente(x[2])} target="_blank" rel="noopener noreferrer">({x[0]})</a></span>)}</span>
            </li>
          ))}
        </ol>
      </section>

      <section class="pila-s prot-parte mot-bloque">
        <h2 class="etq prot-h"><Icono n="pregunta" style={ico(16, 'morado')} /> Preguntas frecuentes</h2>
        <div class="prot-dudas">{PREGUNTAS_MOT.map(([q, r, ir], i) => (
          <details key={q} class="prot-duda"><summary><span class="prot-duda-n" aria-hidden="true">{i + 1}</span>{q}</summary><p class="secundario">{r}</p>
            <BotonesIr ir={ir} irA={irA} clase="estr-duda-ir" /></details>
        ))}</div>
      </section>

      {/* Cuándo consultar antes: una tarjeta para toda la sección, con el 024 para llamar con un toque */}
      <div class="prot-consulta mot-consulta" role="note">
        <span class="prot-consulta-ico" aria-hidden="true"><Icono n="alerta" /></span>
        <div class="pila-xs"><p><strong>Cuándo consultar antes</strong></p>
          <ul class="mot-consulta-l">
            {CONSULTAR_MOT.map((t) => <li key={t} class="peq">{t}</li>)}
            <li class="peq">{CONSULTAR_ANIMO} {AYUDA.dano[0]}<a href={`tel:${AYUDA.dano[1]}`} class="estr-tel num">{AYUDA.dano[1]}</a>{AYUDA.dano[2]}</li>
          </ul></div>
      </div>

      <section class="pila-s prot-parte mot-bloque">
        <h2 class="etq prot-h"><Icono n="altavoz" style={ico(16, 'morado')} /> Para escuchar</h2>
        <ul class="prot-lista prot-escuchar">
          {ESCUCHAR_MOT.map(([t, de, url, tipo]) => (
            <li key={url}><a class="prot-fila prot-escucha" href={url} target="_blank" rel="noopener noreferrer" data-plataforma={plataforma(url)}>
              <span class="prot-escucha-ico" aria-hidden="true" data-p={plataforma(url)}><Icono n={tipo === 'video' ? 'video' : 'play'} style={ico(18, COLOR_PLATAFORMA[plataforma(url)])} /></span>
              <span class="pila-xs"><strong>{t}</strong><span class="mini secundario">{de}</span>
                <span class="prot-sitio mini" data-p={plataforma(url)}>{NOMBRE_PLATAFORMA[plataforma(url)]} · {tipo === 'video' ? 'Vídeo' : 'Pódcast'}</span></span><Icono n="enlace" />
            </a></li>
          ))}
        </ul>
        <p class="mini terciario">Se abren fuera de la app.</p>
      </section>

      <section class="pila-s prot-parte mot-bloque">
        <h2 class="etq prot-h"><Icono n="documento" style={ico(16, 'morado')} /> Fuentes</h2>
        <details class="prot-fuentes-pl">
          <summary class="peq">{`Ver las ${FUENTES_MOT.length} fuentes de la sección`}</summary>
          <ol class="prot-fuentes">
            {FUENTES_MOT.map(([cita, que, f]) => {
              const tipo = tipoFuente(cita, que);
              return <li key={f}><span class="prot-fuente-meta"><span class="prot-anio num">{anioFuente(cita)}</span><span class="mini terciario prot-tipo"><Icono n={TIPOS_FUENTE[tipo][1]} style={ico(12)} /> {TIPOS_FUENTE[tipo][0]}</span></span>
                <a href={enlaceFuente(f)} target="_blank" rel="noopener noreferrer">{cita}</a> <span class="mini terciario">{que}</span></li>;
            })}
          </ol>
        </details>
        <p class="mini terciario">Las de cada tarjeta y cada dicho van con ellos; las de cada protocolo, en su ficha.</p>
      </section>
    </div>
  );
}

// ---------------------------------------------------------------- tu plan por escrito (ficha de «Meta, obstáculo y plan»)
// Solo en este móvil (fbe-meta-plan:<atleta>): no se manda a ningún sitio ni lo ve tu coach
const VACIO = Object.fromEntries(PLAN_HUECOS.map(([k]) => [k, '']));
function leerPlan(clave) {
  try { return planLimpio(JSON.parse(localStorage.getItem(clave) || 'null')); } catch { return null; }
}

export function PlanEscrito({ atletaId = null }) {
  const clave = clavePlan(atletaId);
  const [guardado, setGuardado] = useState(() => leerPlan(clave));
  const [texto, setTexto] = useState(() => ({ ...VACIO, ...(guardado || {}) }));
  const [estado, setEstado] = useState(null);   // 'guardado' | 'borrar' (¿seguro?) | 'borrado' | 'sin-sitio'
  const limpio = planLimpio(texto);
  const cambiado = PLAN_HUECOS.some(([k]) => (texto[k] || '').trim() !== (guardado?.[k] || ''));
  const guardar = (e) => {
    e.preventDefault();
    if (!limpio || !cambiado) return;
    const n = { ...limpio, fecha: fechaMadrid() };
    try { localStorage.setItem(clave, JSON.stringify(n)); } catch { setEstado('sin-sitio'); return; }
    setGuardado(n);
    setEstado('guardado');
  };
  const borrar = () => {
    try { localStorage.removeItem(clave); } catch { /* sin almacenamiento: se borra de la pantalla */ }
    setGuardado(null);
    setTexto({ ...VACIO });
    setEstado('borrado');
  };
  const nota = estado === 'guardado' ? 'Guardado en este móvil.' : estado === 'borrado' ? 'Borrado.' : estado === 'sin-sitio' ? 'No se ha podido guardar en este móvil: cópialo en papel.'
    : guardado?.fecha ? `Guardado el ${fmtCorta(guardado.fecha)}.` : '';
  return (
    <section class="panel panel-pad pila-s mot-plan" aria-labelledby="mot-plan-h" data-guardado={guardado ? '' : undefined}>
      <h3 id="mot-plan-h" class="etq prot-h"><Icono n="editar" style={ico(16, 'morado')} /> Escríbelo aquí</h3>
      <p class="mini terciario mot-plan-priv"><Icono n="candado" style={ico(12)} /> Se queda solo en este móvil: no se manda a ningún sitio.</p>
      <form class="pila-s" onSubmit={guardar}>
        {PLAN_HUECOS.map(([k, etiqueta, ejemplo], i) => (
          <div key={k} class="campo mot-plan-hueco" data-k={k}>
            <label class="mot-plan-etq" for={`mot-plan-${k}`}><span class="mot-plan-n num" aria-hidden="true">{i + 1}</span> {etiqueta}</label>
            <textarea id={`mot-plan-${k}`} class="area mot-plan-in" rows={k === 'plan' ? 3 : 2} maxLength={400} placeholder={ejemplo} value={texto[k]}
              onInput={(ev) => { const v = ev.currentTarget.value; setTexto((t) => ({ ...t, [k]: v })); if (estado !== 'borrar') setEstado(null); }} />
          </div>
        ))}
        <div class="mot-plan-botones">
          <button type="submit" class="btn btn-primario btn-peq mot-plan-guardar" disabled={!limpio || !cambiado}><Icono n="guardar" style={ico(16)} /> Guardar</button>
          {guardado && (estado === 'borrar' ? (
            <span class="mot-plan-seguro" role="group" aria-label="¿Borrar tu plan?">
              <span class="mini">¿Borrarlo?</span>
              <button type="button" class="btn btn-peq mot-plan-si" onClick={borrar}>Sí, borrar</button>
              <button type="button" class="btn-texto mini mot-plan-no" onClick={() => setEstado(null)}>No</button>
            </span>
          ) : (
            <button type="button" class="btn-texto mini mot-plan-borrar" onClick={() => setEstado('borrar')}><Icono n="basura" style={ico(14)} /> Borrar</button>
          ))}
        </div>
        <p class="mini terciario mot-plan-estado" role="status" aria-live="polite">{nota}</p>
      </form>
    </section>
  );
}
