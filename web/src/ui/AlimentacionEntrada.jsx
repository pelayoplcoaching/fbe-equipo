// La entrada de la sección «Alimentación» de Protocolos (9/12/2026; aprobada por Pelayo el 9/12 en el formulario, «Sí, a todo»;
// Doc «Protocolos FBE: el marco y el primero»): no es un protocolo que se activa. Tu plato (un día normal y uno de entreno duro,
// con tu ración), sus protocolos, lo que sabemos (con su sello y su fuente), lo que se dice revisado, sus preguntas, cuándo
// consultar antes, para escuchar y sus fuentes. Regla de fondo: si llevas plan de comida, tu plan manda. Los textos, en
// logica/alimentacion.js. No se guarda nada.
import { useState } from 'preact/hooks';
import { useApp, Icono } from './comunes.jsx';
import { Imagen, hayImagen } from './Imagen.jsx';
import { useAlimentacion } from './AlimentacionFicha.jsx';
import { HojaSuplementos, useSuplementos } from './atleta/Suplementos.jsx';
import { SELLOS, enlaceFuente, anioFuente, tipoFuente, TIPOS_FUENTE, protocoloPorId } from '../logica/protocolos.js';
import { ENTRADA_ALIMENTACION, PLAN_MANDA, PLATOS, JUNTO_AL_PLATO, FUENTES_PLATO, textoRacion, notaRacion, SABEMOS_ALI, VEREDICTOS_ALI, DICHOS_ALI,
  CONSULTAR_ALI, PREGUNTAS_ALI, ESCUCHAR_ALI, FUENTES_ALI, fuentesDichoAli } from '../logica/alimentacion.js';

const ico = (t, c = null) => ({ width: `var(--ico-${t})`, height: `var(--ico-${t})`, flex: 'none', ...(c ? { color: `var(--${c})` } : {}) });
const ICONO_SELLO = { solida: 'escudo', prometedora: 'estrella', debil: 'alerta' };
const ICONO_DICHO = { falso: 'cerrar', sano: 'cerrar', matiz: 'ajustes' };
const ICONO_JUNTO = { oliva: 'escudo', agua: 'agua', verdura: 'verdura' };
const ICONO_PARTE = { verdura: 'verdura', proteina: 'proteina', hidratos: 'receta' };

// El plato dibujado (si no está su ilustración): medio de verdura, un cuarto de proteína y el resto de hidratos
function PlatoDibujado({ partes }) {
  const a = Math.round(partes[0][1] * 100), b = a + Math.round(partes[1][1] * 100);
  return <span class="ali-plato-dib" style={`--a:${a}%;--b:${b}%`}><i /></span>;
}

// Su suplementos, solo al abrir (los del atleta, con la lista corta de la app para añadir)
function Suplementos({ alCerrar }) {
  const estado = useSuplementos();
  return <HojaSuplementos estado={estado} alCerrar={alCerrar} />;
}

// alIr({ seccion, protocolo }): ir a un protocolo; children: los protocolos de la sección
export function EntradaAlimentacion({ alIr = null, children = null }) {
  const { atleta, propio } = useApp();
  const d = useAlimentacion(!!atleta?.id);
  const [dia, setDia] = useState('normal');
  const [supl, setSupl] = useState(false);
  const pl = PLATOS[dia];
  const racion = d.datos?.racion || null;
  const irProtocolo = (id) => { const x = protocoloPorId(id); if (x) alIr?.({ seccion: x.seccion, protocolo: id }); };
  const conSupl = !!atleta?.id && !propio;
  const irA = ([tipo, id]) => (tipo === 'pantalla' ? (id === 'suplementos' && conSupl ? setSupl(true) : null) : tipo === 'seccion' ? alIr?.({ seccion: id, protocolo: null }) : irProtocolo(id));
  const descripcion = pl.partes.map(([, , t]) => t.toLowerCase()).join(', ');
  return (
    <div class="pila ali-entrada">
      <p class="prot-entrada ali-intro">{ENTRADA_ALIMENTACION}</p>

      {/* Tu plato: dos versiones que se cambian con un toque; cada parte lleva a su protocolo */}
      <section class="panel panel-pad pila-s ali-plato-panel" aria-label="Tu plato" data-dia={dia}>
        <h2 class="etq prot-h"><Icono n="receta" style={ico(16, 'morado')} /> Tu plato</h2>
        <div class="ali-dias" role="radiogroup" aria-label="Qué día">
          {Object.entries(PLATOS).map(([k, x]) => (
            <button key={k} type="button" role="radio" class="ali-dia" data-d={k} aria-checked={dia === k ? 'true' : 'false'} onClick={() => setDia(k)}>
              <Icono n={k === 'entreno' ? 'rayo' : 'sol'} style={ico(14)} /> {x.titulo}</button>
          ))}
        </div>
        <div class="ali-plato-fila">
          <figure class="ali-plato" role="img" aria-label={`${pl.titulo}: ${descripcion}`}>
            {hayImagen(pl.img) ? <Imagen id={pl.img} clase="prot-img" tamanos="(min-width: 720px) 240px, 42vw" /> : <PlatoDibujado partes={pl.partes} />}
          </figure>
          <ul class="ali-partes">
            {pl.partes.map(([id, f, titulo, texto, prot]) => (
              <li key={id}>
                <button type="button" class="ali-trozo" data-p={id} onClick={() => irProtocolo(prot)}>
                  <span class="ali-trozo-ico" data-p={id} aria-hidden="true"><Icono n={ICONO_PARTE[id]} style={ico(16)} /></span>
                  <span class="pila-xs"><strong class="peq">{titulo}</strong>
                    {id === 'proteina'
                      ? <span class="mini secundario ali-trozo-racion"><span>Tu ración: </span><b class="num">{textoRacion(racion)}</b><span class="terciario">{`. ${notaRacion(racion)}`}</span></span>
                      : <span class="mini secundario">{texto}</span>}</span>
                  <span class="mini terciario num ali-trozo-f" aria-hidden="true">{`${Math.round(f * 100)} %`}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
        <ul class="ali-junto" aria-label="Junto al plato">
          {JUNTO_AL_PLATO.map(([id, t]) => (
            <li key={id}><button type="button" class="ali-junto-b" data-j={id} onClick={() => irProtocolo(id)}><Icono n={ICONO_JUNTO[id]} style={ico(14)} /> {t}</button></li>
          ))}
        </ul>
        <p class="peq ali-manda"><Icono n="documento" style={ico(14, 'morado')} /> {PLAN_MANDA}</p>
        <p class="mini terciario ali-plato-fuentes">Fuentes: {FUENTES_PLATO.map(([c, q, f], i) => <span key={f}>{i ? '; ' : ''}<a href={enlaceFuente(f)} target="_blank" rel="noopener noreferrer" title={q}>{c}</a></span>)}.</p>
      </section>

      {children}

      <section class="pila-s prot-parte ali-bloque">
        <h2 class="etq prot-h"><Icono n="estrella" style={ico(16, 'morado')} /> Lo que sabemos</h2>
        <ul class="mov-ben-lista">
          {SABEMOS_ALI.map((x) => (
            <li key={x.id}>
              <details class="mov-ben ali-sabe" data-s={x.id}>
                <summary>
                  <span class="mov-ben-img" aria-hidden="true">{hayImagen(x.img) ? <Imagen id={x.img} clase="prot-img" tamanos="(min-width: 720px) 200px, 30vw" /> : <Icono n={x.icono} style={ico(20)} />}</span>
                  <span class="pila-xs"><strong>{x.titulo}</strong>
                    <span class={`chip ${SELLOS[x.sello][1]} prot-chip mov-ben-sello`}><Icono n={ICONO_SELLO[x.sello]} style={ico(12)} /> {SELLOS[x.sello][0]}</span></span>
                </summary>
                <p class="peq">{x.texto}</p>
                <ul class="mov-fuentes">{x.fuentes.map(([c, q, f]) => <li key={f} class="mini"><a href={enlaceFuente(f)} target="_blank" rel="noopener noreferrer">{c}</a> <span class="terciario">{q}</span></li>)}</ul>
                {x.ir && <span class="estr-ir estr-ir-sabe">{x.ir.map((v) => <button key={v[1]} type="button" class="btn-texto mini" onClick={() => irA(v)}>{v[2]} <Icono n="derecha" style={ico(12)} /></button>)}</span>}
              </details>
            </li>
          ))}
        </ul>
      </section>

      <section class="pila-s prot-parte ali-bloque">
        <h2 class="etq prot-h"><Icono n="historial" style={ico(16, 'morado')} /> Lo que se dice, revisado</h2>
        {hayImagen('ali-dichos') && <span class="mov-consejo-img" aria-hidden="true"><Imagen id="ali-dichos" clase="prot-img" tamanos="(min-width: 720px) 640px, 100vw" /></span>}
        <p class="mini secundario">Lo que se oye sobre comer, uno a uno.</p>
        <ol class="mov-consejos">
          {DICHOS_ALI.map(([t, v, pq, f]) => (
            <li key={t} class="mov-consejo ali-dicho" data-v={v}>
              <span class="mov-consejo-cab"><strong class="peq">{t}</strong>
                <span class={`chip ${VEREDICTOS_ALI[v][1]} prot-chip mov-veredicto`}><Icono n={ICONO_DICHO[v]} style={ico(12)} /> {VEREDICTOS_ALI[v][0]}</span></span>
              <span class="mini secundario">{pq}{fuentesDichoAli(f).map((x) => <span key={x[2]}> <a href={enlaceFuente(x[2])} target="_blank" rel="noopener noreferrer">({x[0]})</a></span>)}</span>
            </li>
          ))}
        </ol>
      </section>

      <section class="pila-s prot-parte ali-bloque">
        <h2 class="etq prot-h"><Icono n="pregunta" style={ico(16, 'morado')} /> Preguntas frecuentes</h2>
        <div class="prot-dudas">{PREGUNTAS_ALI.map(([q, r, ir], i) => (
          <details key={q} class="prot-duda"><summary><span class="prot-duda-n" aria-hidden="true">{i + 1}</span>{q}</summary><p class="secundario">{r}</p>
            {ir && (ir[0] !== 'pantalla' || conSupl) && <button type="button" class="btn-texto mini estr-duda-ir" onClick={() => irA(ir)}>{ir[2]} <Icono n="derecha" style={ico(12)} /></button>}</details>
        ))}</div>
      </section>

      {/* Cuándo consultar antes: una tarjeta para toda la sección */}
      <div class="prot-consulta ali-consulta" role="note">
        <span class="prot-consulta-ico" aria-hidden="true"><Icono n="alerta" /></span>
        <div class="pila-xs"><p><strong>Cuándo consultar antes</strong></p>
          <ul class="ali-consulta-l">{CONSULTAR_ALI.map((t) => <li key={t} class="peq">{t}</li>)}</ul></div>
      </div>

      <section class="pila-s prot-parte ali-bloque">
        <h2 class="etq prot-h"><Icono n="altavoz" style={ico(16, 'morado')} /> Para escuchar</h2>
        <ul class="prot-lista prot-escuchar">
          {ESCUCHAR_ALI.map(([t, de, url]) => (
            <li key={url}><a class="prot-fila prot-escucha" href={url} target="_blank" rel="noopener noreferrer" data-plataforma="youtube">
              <span class="prot-escucha-ico" aria-hidden="true" data-p="youtube"><Icono n="video" style={ico(18, 'alerta')} /></span>
              <span class="pila-xs"><strong>{t}</strong><span class="mini secundario">{de}</span><span class="prot-sitio mini" data-p="youtube">YouTube · Vídeo</span></span><Icono n="enlace" />
            </a></li>
          ))}
        </ul>
        <p class="mini terciario">Se abren fuera de la app.</p>
      </section>

      <section class="pila-s prot-parte ali-bloque">
        <h2 class="etq prot-h"><Icono n="documento" style={ico(16, 'morado')} /> Fuentes</h2>
        <details class="prot-fuentes-pl">
          <summary class="peq">{`Ver las ${FUENTES_ALI.length} fuentes de la sección`}</summary>
          <ol class="prot-fuentes">
            {FUENTES_ALI.map(([cita, que, f]) => {
              const tipo = tipoFuente(cita, que);
              return <li key={f}><span class="prot-fuente-meta"><span class="prot-anio num">{anioFuente(cita)}</span><span class="mini terciario prot-tipo"><Icono n={TIPOS_FUENTE[tipo][1]} style={ico(12)} /> {TIPOS_FUENTE[tipo][0]}</span></span>
                <a href={enlaceFuente(f)} target="_blank" rel="noopener noreferrer">{cita}</a> <span class="mini terciario">{que}</span></li>;
            })}
          </ol>
        </details>
        <p class="mini terciario">Las de cada tarjeta y cada dicho van con ellos; las de cada protocolo, en su ficha.</p>
      </section>

      {supl && <Suplementos alCerrar={() => setSupl(false)} />}
    </div>
  );
}
