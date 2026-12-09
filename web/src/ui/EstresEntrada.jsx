// La entrada de la sección «Control del estrés» de Protocolos (8/12/2026; aprobada por Pelayo el 8/12, «Visto bueno a todo»;
// Doc «Protocolos FBE: el marco y el primero»): no es un protocolo que se activa. Tu balancín (dónde estás ahora y qué hacer),
// sus protocolos, qué mueve tu balancín, lo que sabemos del estrés (con su sello y su fuente), los dichos revisados, sus
// preguntas, cuándo pedir ayuda y sus fuentes. Los textos, en logica/estres.js. No se guarda nada.
// (9/12/2026) Y «Tu día en dos tiempos» (por la mañana, enciende; por la noche, apaga), con enlaces a sus protocolos.
import { useState } from 'preact/hooks';
import { Icono } from './comunes.jsx';
import { Imagen, hayImagen } from './Imagen.jsx';
import { RespiracionGuiada } from './RespiracionGuiada.jsx';
import { SELLOS, enlaceFuente, anioFuente, tipoFuente, TIPOS_FUENTE, protocoloPorId } from '../logica/protocolos.js';
import { ENTRADA_ESTRES, BALANCIN, ELEGIBLES, puntoBalancin, MUEVE, SABEMOS, VEREDICTOS_DICHO, DICHOS, AYUDA, PREGUNTAS_ESTRES,
  FUENTES_ESTRES, DIA_DOS_TIEMPOS, fuentesDicho } from '../logica/estres.js';

const ico = (t, c = null) => ({ width: `var(--ico-${t})`, height: `var(--ico-${t})`, flex: 'none', ...(c ? { color: `var(--${c})` } : {}) });
const ICONO_SELLO = { solida: 'escudo', prometedora: 'estrella', debil: 'alerta' };
const ICONO_DICHO = { cambia: 'intercambiar', nobasta: 'alerta', matiz: 'ajustes' };

// Cuándo pedir ayuda: el médico, el 112 y el 024 (los números, para llamar con un toque)
function Ayuda({ clase = '' }) {
  return (
    <div class={`prot-consulta estr-ayuda ${clase}`} role="note">
      <span class="prot-consulta-ico" aria-hidden="true"><Icono n="alerta" /></span>
      <div class="pila-xs">
        <p>{AYUDA.texto}</p>
        {[AYUDA.urgente, AYUDA.dano].map(([antes, n, despues]) => <p key={n}>{antes}<a href={`tel:${n}`} class="estr-tel num">{n}</a>{despues}</p>)}
      </div>
    </div>
  );
}

// alIr({ seccion, protocolo }): ir a otra sección o a un protocolo; children: los protocolos de la sección
export function EntradaEstres({ alIr = null, children = null }) {
  const [punto, setPunto] = useState(null);
  const [sp, setSp] = useState(false);
  const p = punto ? puntoBalancin(punto) : null;
  const irProtocolo = (id) => { const x = protocoloPorId(id); if (x) alIr?.({ seccion: x.seccion, protocolo: id }); };
  const irA = ([tipo, id]) => (tipo === 'seccion' ? alIr?.({ seccion: id, protocolo: null }) : irProtocolo(id));
  return (
    <div class="pila estr-entrada">
      <p class="prot-entrada estr-intro">{ENTRADA_ESTRES}</p>

      {/* Tu balancín: de la calma a la alerta; tocas dónde estás y te dice qué hacer */}
      <section class="panel panel-pad pila-s estr-panel" aria-label="Tu balancín">
        <h2 class="etq prot-h"><Icono n="ajustes" style={ico(16, 'morado')} /> Tu balancín</h2>
        <div class="estr-balancin" style={`--ang:${p ? p.ang : 0}`} data-punto={punto || undefined} aria-hidden="true">
          <span class="estr-lado mini" data-l="calma">Calma</span>
          <span class="estr-eje"><span class="estr-viga"><i data-l="calma" /><i data-l="alerta" /></span><span class="estr-apoyo" /></span>
          <span class="estr-lado mini" data-l="alerta">Alerta</span>
        </div>
        <ol class="estr-escala" aria-label="La escala, de la calma a la alerta">
          {BALANCIN.map((x) => <li key={x.id} data-ahora={x.id === punto ? '' : undefined}><span class="sr">{x.titulo}</span></li>)}
        </ol>
        <span class="peq">¿Dónde estás ahora?</span>
        <div class="estr-puntos" role="radiogroup" aria-label="Dónde estás ahora">
          {ELEGIBLES.map((x) => (
            <button key={x.id} type="button" role="radio" class="estr-punto" data-p={x.id} aria-checked={punto === x.id ? 'true' : 'false'} onClick={() => setPunto(x.id)}>{x.titulo}</button>
          ))}
        </div>
        {p && (
          <div class="pila-s estr-dice" aria-live="polite" data-p={p.id}>
            <p class="peq">{p.frase}</p>
            {p.accion === 'suspiro' && <button type="button" class="btn btn-primario estr-suspiro-b" onClick={() => setSp(true)}><Icono n="viento" /> Suspiro ahora</button>}
            {p.ir && <div class="estr-ir">{p.ir.map(([id, t]) => <button key={id} type="button" class="btn btn-peq plano" onClick={() => irProtocolo(id)}>{t} <Icono n="derecha" style={ico(14)} /></button>)}</div>}
            {p.ayuda && <Ayuda clase="estr-ayuda-p" />}
          </div>
        )}
        <p class="mini terciario">No se guarda nada: es para que sepas dónde estás.</p>
      </section>

      {children}

      <section class="pila-s prot-parte estr-parte">
        <h2 class="etq prot-h"><Icono n="ajustes" style={ico(16, 'morado')} /> Qué mueve tu balancín</h2>
        <ul class="estr-mueve">
          {MUEVE.map((x) => (
            <li key={x.id} class="estr-mueve-t" data-m={x.id}>
              <span class="estr-mueve-img" aria-hidden="true">{hayImagen(x.img) ? <Imagen id={x.img} clase="prot-img" tamanos="(min-width: 720px) 160px, 40vw" /> : <Icono n={x.icono} style={ico(24)} />}</span>
              <strong class="peq">{x.titulo}</strong>
              <span class="mini secundario">{x.texto}</span>
              {x.ir.length > 0 && <span class="estr-ir">{x.ir.map((d) => <button key={d[1]} type="button" class="btn-texto mini" onClick={() => irA(d)}>{d[2]} <Icono n="derecha" style={ico(12)} /></button>)}</span>}
            </li>
          ))}
        </ul>
      </section>

      {/* (9/12/2026) Tu día en dos tiempos: por la mañana, enciende; por la noche, apaga */}
      <section class="pila-s prot-parte estr-parte">
        <h2 class="etq prot-h"><Icono n="reloj" style={ico(16, 'morado')} /> Tu día en dos tiempos</h2>
        <ul class="estr-dia">
          {DIA_DOS_TIEMPOS.map((x) => (
            <li key={x.id} class="estr-dia-t" data-d={x.id}>
              <span class="estr-dia-img" aria-hidden="true">{hayImagen(x.img) ? <Imagen id={x.img} clase="prot-img" tamanos="(min-width: 720px) 300px, 45vw" /> : <Icono n={x.icono} style={ico(24)} />}</span>
              <strong class="peq">{x.titulo}</strong>
              <span class="mini secundario">{x.texto}</span>
              <span class="estr-ir">{x.ir.map((d) => <button key={d[1]} type="button" class="btn-texto mini" onClick={() => irA(d)}>{d[2]} <Icono n="derecha" style={ico(12)} /></button>)}</span>
            </li>
          ))}
        </ul>
      </section>

      <section class="pila-s prot-parte estr-parte">
        <h2 class="etq prot-h"><Icono n="estrella" style={ico(16, 'morado')} /> Lo que sabemos del estrés</h2>
        <ul class="mov-ben-lista">
          {SABEMOS.map((x) => (
            <li key={x.id}>
              <details class="mov-ben estr-sabe" data-s={x.id}>
                <summary>
                  <span class="mov-ben-img" aria-hidden="true">{hayImagen(x.img) ? <Imagen id={x.img} clase="prot-img" tamanos="(min-width: 720px) 200px, 30vw" /> : <Icono n={x.icono} style={ico(20)} />}</span>
                  <span class="pila-xs"><strong>{x.titulo}</strong>
                    <span class={`chip ${SELLOS[x.sello][1]} prot-chip mov-ben-sello`}><Icono n={ICONO_SELLO[x.sello]} style={ico(12)} /> {SELLOS[x.sello][0]}</span></span>
                </summary>
                <p class="peq">{x.texto}</p>
                <ul class="mov-fuentes">{x.fuentes.map(([c, q, d]) => <li key={d} class="mini"><a href={enlaceFuente(d)} target="_blank" rel="noopener noreferrer">{c}</a> <span class="terciario">{q}</span></li>)}</ul>
                {x.ir && <span class="estr-ir estr-ir-sabe">{x.ir.map((d) => <button key={d[1]} type="button" class="btn-texto mini" onClick={() => irA(d)}>{d[2]} <Icono n="derecha" style={ico(12)} /></button>)}</span>}
              </details>
            </li>
          ))}
        </ul>
      </section>

      <section class="pila-s prot-parte estr-parte">
        <h2 class="etq prot-h"><Icono n="historial" style={ico(16, 'morado')} /> Dichos revisados</h2>
        {hayImagen('estres-dichos') && <span class="mov-consejo-img" aria-hidden="true"><Imagen id="estres-dichos" clase="prot-img" tamanos="(min-width: 720px) 640px, 100vw" /></span>}
        <p class="mini secundario">Lo que se dice cuando alguien está estresado, uno a uno.</p>
        <ol class="mov-consejos">
          {DICHOS.map(([t, v, pq, f]) => (
            <li key={t} class="mov-consejo estr-dicho" data-v={v}>
              <span class="mov-consejo-cab"><strong class="peq">{t}</strong>
                <span class={`chip ${VEREDICTOS_DICHO[v][1]} prot-chip mov-veredicto`}><Icono n={ICONO_DICHO[v]} style={ico(12)} /> {VEREDICTOS_DICHO[v][0]}</span></span>
              <span class="mini secundario">{pq}{fuentesDicho(f).map((x) => <span key={x[2]}> <a href={enlaceFuente(x[2])} target="_blank" rel="noopener noreferrer">({x[0]})</a></span>)}</span>
            </li>
          ))}
        </ol>
      </section>

      <section class="pila-s prot-parte estr-parte">
        <h2 class="etq prot-h"><Icono n="pregunta" style={ico(16, 'morado')} /> Preguntas frecuentes</h2>
        <div class="prot-dudas">{PREGUNTAS_ESTRES.map(([q, r, ir], i) => (
          <details key={q} class="prot-duda"><summary><span class="prot-duda-n" aria-hidden="true">{i + 1}</span>{q}</summary><p class="secundario">{r}</p>
            {ir && <button type="button" class="btn-texto mini estr-duda-ir" onClick={() => irA(ir)}>{ir[2]} <Icono n="derecha" style={ico(12)} /></button>}</details>
        ))}</div>
      </section>

      <Ayuda />

      <section class="pila-s prot-parte estr-parte">
        <h2 class="etq prot-h"><Icono n="documento" style={ico(16, 'morado')} /> Fuentes</h2>
        <details class="prot-fuentes-pl">
          <summary class="peq">{`Ver las ${FUENTES_ESTRES.length} fuentes de la sección`}</summary>
          <ol class="prot-fuentes">
            {FUENTES_ESTRES.map(([cita, que, doi]) => {
              const tipo = tipoFuente(cita, que);
              return <li key={doi}><span class="prot-fuente-meta"><span class="prot-anio num">{anioFuente(cita)}</span><span class="mini terciario prot-tipo"><Icono n={TIPOS_FUENTE[tipo][1]} style={ico(12)} /> {TIPOS_FUENTE[tipo][0]}</span></span>
                <a href={enlaceFuente(doi)} target="_blank" rel="noopener noreferrer">{cita}</a> <span class="mini terciario">{que}</span></li>;
            })}
          </ol>
        </details>
        <p class="mini terciario">Las de cada tarjeta y cada dicho van con ellos.</p>
      </section>

      {sp && <RespiracionGuiada modo="ahora" alCerrar={() => setSp(false)} />}
    </div>
  );
}
