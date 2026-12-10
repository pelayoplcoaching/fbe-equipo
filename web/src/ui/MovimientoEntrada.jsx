// La entrada de la sección «Movimiento y entrenamiento» de Protocolos (8/12/2026; aprobada por Pelayo, Doc «Protocolos FBE:
// el marco y el primero»): no es un protocolo que se activa. Tu semana base (las cuatro piezas, con lo que ya apuntas), lo
// que hace por ti (seis tarjetas con su sello y su fuente), el consejo clásico revisado (cada uno con su concepto de
// «Entrenar con cabeza»), sus preguntas, cuándo consultar antes, tus vídeos y sus fuentes. Los textos, en
// logica/semana-base.js. En FBE Equipo la semana base solo enseña; en FBE Esencial, si falta una pieza, propone cómo
// completarla. Si te falta el hábito de pasos o de movilidad, te lo puedes poner tú (habito_sugerido_activar, la 054).
import { useState } from 'preact/hooks';
import { useApp, Icono, useUnaVez } from './comunes.jsx';
import { Imagen, hayImagen } from './Imagen.jsx';
import { HojaConcepto, useLeidos, useEtapa } from './Conceptos.jsx';
import { conceptoDe } from '../logica/conceptos.js';
import { SELLOS, enlaceFuente, anioFuente, tipoFuente, TIPOS_FUENTE } from '../logica/protocolos.js';
import { ENTRADA, SEMANA_BASE_EXPLICA, PIEZAS, BENEFICIOS, CONSEJOS, VEREDICTOS, PREGUNTAS_ENTRADA, CONSULTA_ENTRADA, ESCUCHAR_ENTRADA,
  FUENTES_ENTRADA, propuestaEsencial, habitoParaPieza } from '../logica/semana-base.js';
import { useSemanaBase, PiezasSemanaBase, CabeceraSemanaBase } from './SemanaBase.jsx';

const ico = (t, c = null) => ({ width: `var(--ico-${t})`, height: `var(--ico-${t})`, flex: 'none', ...(c ? { color: `var(--${c})` } : {}) });
const ICONO_SELLO = { solida: 'escudo', prometedora: 'estrella', debil: 'alerta' };
const plataforma = (url) => (/spotify\./.test(url) ? 'spotify' : /youtube\.|youtu\.be/.test(url) ? 'youtube' : /ivoox\./.test(url) ? 'ivoox' : 'otra');
const NOMBRE_PLATAFORMA = { spotify: 'Spotify', youtube: 'YouTube', ivoox: 'iVoox', otra: 'Web' };
const COLOR_PLATAFORMA = { spotify: 'ok', youtube: 'alerta', ivoox: 'aviso', otra: 'morado' };
const ICONO_VEREDICTO = { si: 'hecho', opcional: 'opciones', matiz: 'ajustes', cambia: 'intercambiar' };
const BOTON_HABITO = { caminar: 'Apuntar mis pasos', movilidad: 'Apuntar mi movilidad' };
const AVISO_HABITO = { caminar: 'Hábito «Pasos» añadido: apúntalos en Hoy', movilidad: 'Hábito «10 min de movilidad» añadido: márcalo en Hoy' };

// children: los protocolos de la sección (van justo después de «Tu semana base»)
export function EntradaMovimiento({ salud = false, esencial = false, children = null }) {
  const { atleta, api, aviso } = useApp();
  const base = useSemanaBase({ atletaId: atleta?.id, salud });
  const b = base.datos;
  const [concepto, setConcepto] = useState(null);
  const { leidos, marcar } = useLeidos();
  const etapa = useEtapa();
  const [ocupado, una] = useUnaVez();
  const prop = esencial ? propuestaEsencial(b) : null;
  const faltaHabito = b && atleta?.estado !== 'baja' && api?.activarHabitoSugerido ? b.piezas.filter((p) => BOTON_HABITO[p.id] && p.sinHabito) : [];
  const ponerHabito = (id) => una(async () => {
    try { await api.activarHabitoSugerido(habitoParaPieza(id, b?.edad)); aviso(AVISO_HABITO[id]); await base.recargar(true); } catch (e) { aviso(e.message, 'error'); }
  });
  return (
    <div class="pila mov-entrada">
      <p class="prot-entrada mov-intro">{ENTRADA}</p>

      {atleta && (
        <section class="panel panel-pad pila-s smb-panel" aria-label="Tu semana base">
          <CabeceraSemanaBase base={b} />
          <p class="mini secundario">{SEMANA_BASE_EXPLICA}</p>
          {b ? <PiezasSemanaBase base={b} />
            : base.cargando ? <p class="mini terciario smb-cargando">Mirando tu semana…</p>
              : <p class="mini secundario">Ahora no se puede leer tu semana. Prueba más tarde.</p>}
          {prop && <p class="peq smb-propuesta" data-pieza={prop.id}><Icono n="diana" style={ico(16, 'morado')} /> {prop.texto}</p>}
          {faltaHabito.length > 0 && (
            <div class="smb-habitos">
              {faltaHabito.map((p) => <button key={p.id} type="button" class="btn btn-peq plano smb-habito-b" disabled={ocupado} onClick={() => ponerHabito(p.id)}><Icono n={p.icono} style={ico(16)} /> {BOTON_HABITO[p.id]}</button>)}
            </div>
          )}
          <details class="smb-que">
            <summary class="mini">Qué mira cada pieza</summary>
            <ul class="smb-que-l">{PIEZAS.map((p) => <li key={p.id} class="mini"><strong>{p.titulo}.</strong> {p.mira}. Para completarla: {p.meta}. <span class="terciario">({p.fuente})</span></li>)}</ul>
            <p class="mini terciario">Si no tienes una pieza apuntada, sale «Sin apuntar», nunca un cero. Los pasos no se suman al cardio, para no contar dos veces.</p>
          </details>
        </section>
      )}

      {children}

      <section class="pila-s prot-parte mov-parte">
        <h2 class="etq prot-h"><Icono n="estrella" style={ico(16, 'morado')} /> Lo que hace por ti</h2>
        <ul class="mov-ben-lista">
          {BENEFICIOS.map((x) => (
            <li key={x.id}>
              <details class="mov-ben" data-ben={x.id}>
                <summary>
                  <span class="mov-ben-img" aria-hidden="true">{hayImagen(x.img) ? <Imagen id={x.img} clase="prot-img" tamanos="(min-width: 720px) 200px, 30vw" /> : <Icono n={x.icono} style={ico(20)} />}</span>
                  <span class="pila-xs"><strong>{x.titulo}</strong>
                    <span class={`chip ${SELLOS[x.sello][1]} prot-chip mov-ben-sello`}><Icono n={ICONO_SELLO[x.sello]} style={ico(12)} /> {SELLOS[x.sello][0]}</span></span>
                </summary>
                <p class="peq">{x.texto}</p>
                <ul class="mov-fuentes">{x.fuentes.map(([c, q, d]) => <li key={d} class="mini"><a href={enlaceFuente(d)} target="_blank" rel="noopener noreferrer">{c}</a> <span class="terciario">{q}</span></li>)}</ul>
              </details>
            </li>
          ))}
        </ul>
      </section>

      <section class="pila-s prot-parte mov-parte">
        <h2 class="etq prot-h"><Icono n="historial" style={ico(16, 'morado')} /> El consejo clásico, revisado</h2>
        {hayImagen('consejo-clasico') && <span class="mov-consejo-img" aria-hidden="true"><Imagen id="consejo-clasico" clase="prot-img" tamanos="(min-width: 720px) 640px, 100vw" /></span>}
        <p class="mini secundario">Lo que dice el entrenador de toda la vida, uno a uno. Cada consejo enlaza a su concepto de «Entrenar con cabeza».</p>
        <ol class="mov-consejos">
          {CONSEJOS.map(([t, v, pq, cid, f]) => {
            const c = conceptoDe(cid);
            return (
              <li key={t} class="mov-consejo" data-v={v}>
                <span class="mov-consejo-cab"><strong class="peq">{t}</strong>
                  <span class={`chip ${VEREDICTOS[v][1]} prot-chip mov-veredicto`}><Icono n={ICONO_VEREDICTO[v]} style={ico(12)} /> {VEREDICTOS[v][0]}</span></span>
                <span class="mini secundario">{pq}{f && <> <a href={enlaceFuente(f[2])} target="_blank" rel="noopener noreferrer">({f[0]})</a></>}</span>
                {c && <button type="button" class="btn-texto peq mov-concepto-b" onClick={() => setConcepto(c)}><Icono n="biblioteca" style={ico(14)} /> {c.titulo}</button>}
              </li>
            );
          })}
        </ol>
      </section>

      <section class="pila-s prot-parte mov-parte">
        <h2 class="etq prot-h"><Icono n="pregunta" style={ico(16, 'morado')} /> Preguntas frecuentes</h2>
        <div class="prot-dudas">{PREGUNTAS_ENTRADA.map(([q, r], i) => <details key={q} class="prot-duda"><summary><span class="prot-duda-n" aria-hidden="true">{i + 1}</span>{q}</summary><p class="secundario">{r}</p></details>)}</div>
      </section>

      <div class="prot-consulta" role="note"><span class="prot-consulta-ico" aria-hidden="true"><Icono n="alerta" /></span><p>{CONSULTA_ENTRADA}</p></div>

      <section class="pila-s prot-parte mov-parte">
        <h2 class="etq prot-h"><Icono n="altavoz" style={ico(16, 'morado')} /> Para escuchar mientras entrenas</h2>
        <ul class="prot-lista prot-escuchar">
          {ESCUCHAR_ENTRADA.map(([t, de, url, tipo]) => (
            <li key={url}><a class="prot-fila prot-escucha" href={url} target="_blank" rel="noopener noreferrer" data-plataforma={plataforma(url)}>
              <span class="prot-escucha-ico" aria-hidden="true" data-p={plataforma(url)}><Icono n={tipo === 'video' ? 'video' : 'play'} style={ico(18, COLOR_PLATAFORMA[plataforma(url)])} /></span>
              <span class="pila-xs"><strong>{t}</strong><span class="mini secundario">{de}</span>
                <span class="prot-sitio mini" data-p={plataforma(url)}>{NOMBRE_PLATAFORMA[plataforma(url)]} · {tipo === 'video' ? 'Vídeo' : 'Pódcast'}</span></span><Icono n="enlace" />
            </a></li>
          ))}
        </ul>
        <p class="mini terciario">Se abren fuera de la app.</p>
      </section>

      <section class="pila-s prot-parte mov-parte">
        <h2 class="etq prot-h"><Icono n="documento" style={ico(16, 'morado')} /> Fuentes</h2>
        <details class="prot-fuentes-pl">
          <summary class="peq">{`Ver las ${FUENTES_ENTRADA.length} fuentes de la semana base`}</summary>
          <ol class="prot-fuentes">
            {FUENTES_ENTRADA.map(([cita, que, doi]) => {
              const tipo = tipoFuente(cita, que);
              return <li key={doi}><span class="prot-fuente-meta"><span class="prot-anio num">{anioFuente(cita)}</span><span class="mini terciario prot-tipo"><Icono n={TIPOS_FUENTE[tipo][1]} style={ico(12)} /> {TIPOS_FUENTE[tipo][0]}</span></span>
                <a href={enlaceFuente(doi)} target="_blank" rel="noopener noreferrer">{cita}</a> <span class="mini terciario">{que}</span></li>;
            })}
          </ol>
        </details>
        <p class="mini terciario">Las de cada tarjeta y cada consejo van con ellos.</p>
      </section>

      {concepto && <HojaConcepto concepto={concepto} etapa={etapa} leida={leidos.has(concepto.id)} alMarcar={atleta ? () => marcar(concepto.id) : null} alCerrar={() => setConcepto(null)} />}
    </div>
  );
}

// En la ficha de «Caminar cada día»: tus pasos de esta semana frente a tu meta (si los apuntas o llegan de Salud)
export function PasosDeLaSemana({ salud = false }) {
  const { atleta } = useApp();
  const base = useSemanaBase({ atletaId: atleta?.id, salud });
  const p = base.datos?.piezas.find((x) => x.id === 'caminar');
  if (!p || p.sinApuntar) return null;
  return (
    <p class="peq smb-pasos-ficha" data-completa={p.completa ? '' : undefined}><Icono n="pasos" style={ico(16, p.completa ? 'ok' : 'morado')} /> {`Esta semana: ${p.texto} · ${p.nota.charAt(0).toLowerCase()}${p.nota.slice(1)}`}</p>
  );
}
