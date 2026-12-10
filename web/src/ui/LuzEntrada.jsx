// La entrada de la sección «Luz» de Protocolos (9/12/2026; aprobada por Pelayo el 9/12 en el formulario, «Sí, a todo»; Doc
// «Protocolos FBE: el marco y el primero»): no es un protocolo que se activa. Tu día de luz (de que te levantas a que te
// acuestas, con el amanecer y la puesta de sol de hoy, sus cuatro tramos y lo que te toca ahora), sus protocolos, lo que
// sabemos (con su sello y su fuente), lo que se dice revisado, sus preguntas, cuándo consultar antes, para escuchar y sus
// fuentes. Las horas salen de tus protocolos (la de levantarte, de «Luz natural por la mañana»; la de acostarte, de «Luz baja
// por la noche» o de «Horario fijo para dormir»); si no los tienes, las pones aquí y se quedan solo en este móvil
// (fbe-luz-horas). Los textos, en logica/luz.js. Y el botón del índice UV de hoy, para la ficha de «Sol en la piel».
import { useState, useEffect } from 'preact/hooks';
import { Icono } from './comunes.jsx';
import { Imagen, hayImagen } from './Imagen.jsx';
import { partesMadrid } from '../logica/fechas.js';
import { SELLOS, enlaceFuente, anioFuente, tipoFuente, TIPOS_FUENTE, protocoloPorId, estadoProtocolo, horaDePregunta, solMadrid } from '../logica/protocolos.js';
import { ENTRADA_LUZ, HORAS_LUZ, diaDeLuz, horaValida, SABEMOS_LUZ, VEREDICTOS_LUZ, DICHOS_LUZ, CONSULTAR_LUZ, PREGUNTAS_LUZ, ESCUCHAR_LUZ, FUENTES_LUZ,
  FUENTES_DIA, fuentesDichoLuz, AEMET_UV } from '../logica/luz.js';

const ico = (t, c = null) => ({ width: `var(--ico-${t})`, height: `var(--ico-${t})`, flex: 'none', ...(c ? { color: `var(--${c})` } : {}) });
const ICONO_SELLO = { solida: 'escudo', prometedora: 'estrella', debil: 'alerta' };
const ICONO_DICHO = { falso: 'cerrar', vida: 'cerrar', pruebas: 'pregunta', matiz: 'ajustes' };
// las mismas que en la ficha de cada protocolo (Protocolos.jsx): el sitio de cada pódcast o vídeo, con su color
const plataforma = (url) => (/spotify\./.test(url) ? 'spotify' : /youtube\.|youtu\.be/.test(url) ? 'youtube' : /ivoox\./.test(url) ? 'ivoox' : 'otra');
const NOMBRE_PLATAFORMA = { spotify: 'Spotify', youtube: 'YouTube', ivoox: 'iVoox', otra: 'Web' };
const COLOR_PLATAFORMA = { spotify: 'ok', youtube: 'alerta', ivoox: 'aviso', otra: 'morado' };

// El sol saliendo o poniéndose sobre el horizonte (el mismo dibujo que el momento del día de cada protocolo)
function IcoSol({ sube = true, t = 14 }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style={ico(t)}>
      <path d="M3 18h18M7 18a5 5 0 0 1 10 0M12 4v3M5.2 9.2l1.6 1.6M18.8 9.2l-1.6 1.6" />
      <path d={sube ? 'M9.5 22l2.5-2.5 2.5 2.5' : 'M9.5 19.5l2.5 2.5 2.5-2.5'} />
    </svg>
  );
}
const IcoTramo = ({ n, t = 16 }) => (n === 'amanecer' ? <IcoSol t={t} /> : <Icono n={n} style={ico(t)} />);

// Las horas que pones tú (si no salen de tus protocolos): solo en este móvil
const CLAVE_HORAS = 'fbe-luz-horas';
function leerHoras() {
  try {
    const x = JSON.parse(localStorage.getItem(CLAVE_HORAS) || 'null') || {};
    return { levantar: horaValida(x.levantar) ? x.levantar : HORAS_LUZ.levantar, acostar: horaValida(x.acostar) ? x.acostar : HORAS_LUZ.acostar };
  } catch { return { ...HORAS_LUZ }; }
}
const guardarHoras = (h) => { try { localStorage.setItem(CLAVE_HORAS, JSON.stringify(h)); } catch { /* sin sitio: se quedan para esta vez */ } };

// Las horas que ya dicen tus protocolos activados: [hora, protocolo] o null
function horasDeProtocolos(datos, hoy) {
  if (!datos) return {};
  const de = (id) => {
    const p = protocoloPorId(id);
    const aviso = p ? estadoProtocolo(datos, id, hoy).aviso : null;
    const h = aviso ? horaDePregunta(aviso, p) : null;
    return h ? [h, p] : null;
  };
  return { levantar: de('luz-manana'), acostar: de('luz-baja') || de('horario-sueno') };
}

// Una de tus dos horas: la de tu protocolo (con de dónde sale) o la tuya, para cambiarla
function HoraLuz({ id, etiqueta, valor, de = null, alCambiar }) {
  if (de) {
    return (
      <span class="luz-hora" data-de="">
        <span class="mini terciario">{etiqueta}</span>
        <b class="num luz-hora-v">{valor}</b>
        <span class="mini terciario">{`De «${de.titulo}»`}</span>
      </span>
    );
  }
  return (
    <span class="luz-hora campo">
      <label class="mini terciario" for={id}>{etiqueta}</label>
      <input id={id} type="time" class="entrada entrada-hora luz-hora-in" step="300" value={valor}
        onChange={(e) => { const h = e.currentTarget.value; if (!horaValida(h) || alCambiar(h) === false) e.currentTarget.value = valor; }} />
    </span>
  );
}

// Tu día de luz: lo que te toca ahora, la línea del día con el sol y los cuatro tramos con sus protocolos
function DiaDeLuz({ datos, irProtocolo }) {
  const [reloj, setReloj] = useState(() => partesMadrid());
  useEffect(() => { const t = setInterval(() => setReloj(partesMadrid()), 60000); return () => clearInterval(t); }, []);
  const [propias, setPropias] = useState(leerHoras);
  const hoy = reloj.fecha;
  const prot = horasDeProtocolos(datos, hoy);
  const levantar = prot.levantar?.[0] || propias.levantar;
  const acostar = prot.acostar?.[0] || propias.acostar;
  const amanecer = solMadrid(hoy, 'amanecer'), atardecer = solMadrid(hoy, 'atardecer');
  const dia = diaDeLuz({ levantar, acostar, amanecer, atardecer, ahora: reloj.hora })
    || diaDeLuz({ ...HORAS_LUZ, amanecer, atardecer, ahora: reloj.hora });
  const cambiar = (k, h) => {
    const otra = k === 'levantar' ? acostar : levantar;
    if (h === otra) return false;   // las dos iguales no valen: se queda como estaba
    const n = { ...propias, [k]: h };
    setPropias(n);
    guardarHoras(n);
  };
  const ahoraId = dia.deAhora?.id || null;
  return (
    <section class="panel panel-pad pila-s luz-dia" aria-label="Tu día de luz" data-ahora={ahoraId || undefined}>
      <h2 class="etq prot-h"><Icono n="sol" style={ico(16, 'morado')} /> Tu día de luz</h2>
      {dia.deAhora && (
        <p class="luz-ahora" data-t={ahoraId}>
          <span class="luz-ahora-ico" aria-hidden="true"><IcoTramo n={dia.tramos.find((t) => t.id === ahoraId)?.icono || 'sol'} t={18} /></span>
          <span class="pila-xs"><span class="mini luz-ahora-et">Ahora te toca</span><strong class="luz-ahora-t">{dia.deAhora.texto}</strong></span>
        </p>
      )}
      {/* la línea de tu día, de que te levantas al día siguiente: dibujo; lo que dice va en la lista */}
      <div class="luz-barra" aria-hidden="true">
        <span class="luz-barra-tramos">{dia.tramos.map((t) => <i key={t.id} data-t={t.id} style={`flex-grow:${t.parte}`} />)}</span>
        {dia.amanecer != null && <span class="luz-marca" data-k="amanecer" style={`--x:${dia.amanecer}`}><IcoSol t={14} /></span>}
        {dia.atardecer != null && <span class="luz-marca" data-k="atardecer" style={`--x:${dia.atardecer}`}><IcoSol sube={false} t={14} /></span>}
        {dia.ahora != null && <span class="luz-marca-ahora" style={`--x:${dia.ahora}`} />}
      </div>
      <ul class="luz-leyenda mini secundario">
        {amanecer && <li data-k="amanecer"><span class="luz-leyenda-ico" data-k="amanecer"><IcoSol t={14} /></span> {`Amanece a las ${amanecer}`}</li>}
        {atardecer && <li data-k="atardecer"><span class="luz-leyenda-ico" data-k="atardecer"><IcoSol sube={false} t={14} /></span> {`Se pone el sol a las ${atardecer}`}</li>}
        <li data-k="ahora"><i class="luz-leyenda-ahora" aria-hidden="true" /> {`Ahora, ${reloj.hora}`}</li>
      </ul>
      <p class="mini terciario luz-madrid">El amanecer y la puesta de sol, los de hoy en Madrid.</p>
      <ol class="luz-tramos">
        {dia.tramos.map((t) => (
          <li key={t.id} class="luz-tramo" data-t={t.id} data-ahora={ahoraId === t.id ? '' : undefined} aria-current={ahoraId === t.id ? 'time' : undefined}>
            <span class="luz-tramo-ico" data-t={t.id} aria-hidden="true"><IcoTramo n={t.icono} /></span>
            <span class="pila-xs">
              <span class="luz-tramo-cab"><strong class="peq">{t.titulo}</strong><span class="mini terciario num">{`${t.desde}–${t.hasta}`}</span></span>
              <span class="mini secundario">{t.texto}</span>
              {t.protocolos.length > 0 && (
                <span class="luz-tramo-ir">{t.protocolos.map((id) => protocoloPorId(id)).filter(Boolean).map((p) => (
                  <button key={p.id} type="button" class="btn-texto mini luz-ir" onClick={() => irProtocolo(p.id)}>{p.titulo} <Icono n="derecha" style={ico(12)} /></button>
                ))}</span>
              )}
            </span>
          </li>
        ))}
      </ol>
      <div class="luz-horas" role="group" aria-label="Tus horas">
        <HoraLuz id="luz-levantar" etiqueta="Me levanto" valor={levantar} de={prot.levantar?.[1] || null} alCambiar={(h) => cambiar('levantar', h)} />
        <HoraLuz id="luz-acostar" etiqueta="Me acuesto" valor={acostar} de={prot.acostar?.[1] || null} alCambiar={(h) => cambiar('acostar', h)} />
      </div>
      {(!prot.levantar || !prot.acostar) && <p class="mini terciario luz-horas-nota">Las horas que pones aquí se quedan solo en este móvil.</p>}
      <p class="mini terciario luz-dia-fuente">Fuente: {FUENTES_DIA.map(([c, q, f]) => <a key={f} href={enlaceFuente(f)} target="_blank" rel="noopener noreferrer" title={q}>{c}</a>)}.</p>
    </section>
  );
}

// alIr({ seccion, protocolo }): ir a un protocolo; datos: los protocolos del atleta (para sus horas); children: los de la sección
export function EntradaLuz({ alIr = null, datos = null, children = null }) {
  const irProtocolo = (id) => { const x = protocoloPorId(id); if (x) alIr?.({ seccion: x.seccion, protocolo: id }); };
  const irA = ([tipo, id]) => (tipo === 'seccion' ? alIr?.({ seccion: id, protocolo: null }) : irProtocolo(id));
  return (
    <div class="pila luz-entrada">
      <p class="prot-entrada luz-intro">{ENTRADA_LUZ}</p>

      <DiaDeLuz datos={datos} irProtocolo={irProtocolo} />

      {children}

      <section class="pila-s prot-parte luz-bloque">
        <h2 class="etq prot-h"><Icono n="estrella" style={ico(16, 'morado')} /> Lo que sabemos</h2>
        <ul class="mov-ben-lista">
          {SABEMOS_LUZ.map((x) => (
            <li key={x.id}>
              <details class="mov-ben luz-sabe" data-s={x.id}>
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

      <section class="pila-s prot-parte luz-bloque">
        <h2 class="etq prot-h"><Icono n="historial" style={ico(16, 'morado')} /> Lo que se dice, revisado</h2>
        {hayImagen('luz-dichos') && <span class="mov-consejo-img" aria-hidden="true"><Imagen id="luz-dichos" clase="prot-img" tamanos="(min-width: 720px) 640px, 100vw" /></span>}
        <p class="mini secundario">Lo que se oye sobre la luz y el sol, uno a uno.</p>
        <ol class="mov-consejos">
          {DICHOS_LUZ.map(([t, v, pq, f]) => (
            <li key={t} class="mov-consejo luz-dicho" data-v={v}>
              <span class="mov-consejo-cab"><strong class="peq">{t}</strong>
                <span class={`chip ${VEREDICTOS_LUZ[v][1]} prot-chip mov-veredicto`}><Icono n={ICONO_DICHO[v]} style={ico(12)} /> {VEREDICTOS_LUZ[v][0]}</span></span>
              <span class="mini secundario">{pq}{fuentesDichoLuz(f).map((x) => <span key={x[2]}> <a href={enlaceFuente(x[2])} target="_blank" rel="noopener noreferrer">({x[0]})</a></span>)}</span>
            </li>
          ))}
        </ol>
      </section>

      <section class="pila-s prot-parte luz-bloque">
        <h2 class="etq prot-h"><Icono n="pregunta" style={ico(16, 'morado')} /> Preguntas frecuentes</h2>
        <div class="prot-dudas">{PREGUNTAS_LUZ.map(([q, r, ir], i) => (
          <details key={q} class="prot-duda"><summary><span class="prot-duda-n" aria-hidden="true">{i + 1}</span>{q}</summary><p class="secundario">{r}</p>
            {ir && <button type="button" class="btn-texto mini estr-duda-ir" onClick={() => irA(ir)}>{ir[2]} <Icono n="derecha" style={ico(12)} /></button>}</details>
        ))}</div>
      </section>

      {/* Cuándo consultar antes: una tarjeta para toda la sección */}
      <div class="prot-consulta luz-consulta" role="note">
        <span class="prot-consulta-ico" aria-hidden="true"><Icono n="alerta" /></span>
        <div class="pila-xs"><p><strong>Cuándo consultar antes</strong></p>
          <ul class="luz-consulta-l">{CONSULTAR_LUZ.map((t) => <li key={t} class="peq">{t}</li>)}</ul></div>
      </div>

      <section class="pila-s prot-parte luz-bloque">
        <h2 class="etq prot-h"><Icono n="altavoz" style={ico(16, 'morado')} /> Para escuchar</h2>
        <ul class="prot-lista prot-escuchar">
          {ESCUCHAR_LUZ.map(([t, de, url, tipo]) => (
            <li key={url}><a class="prot-fila prot-escucha" href={url} target="_blank" rel="noopener noreferrer" data-plataforma={plataforma(url)}>
              <span class="prot-escucha-ico" aria-hidden="true" data-p={plataforma(url)}><Icono n={tipo === 'video' ? 'video' : 'play'} style={ico(18, COLOR_PLATAFORMA[plataforma(url)])} /></span>
              <span class="pila-xs"><strong>{t}</strong><span class="mini secundario">{de}</span>
                <span class="prot-sitio mini" data-p={plataforma(url)}>{NOMBRE_PLATAFORMA[plataforma(url)]} · {tipo === 'video' ? 'Vídeo' : 'Pódcast'}</span></span><Icono n="enlace" />
            </a></li>
          ))}
        </ul>
        <p class="mini terciario">Se abren fuera de la app.</p>
      </section>

      <section class="pila-s prot-parte luz-bloque">
        <h2 class="etq prot-h"><Icono n="documento" style={ico(16, 'morado')} /> Fuentes</h2>
        <details class="prot-fuentes-pl">
          <summary class="peq">{`Ver las ${FUENTES_LUZ.length} fuentes de la sección`}</summary>
          <ol class="prot-fuentes">
            {FUENTES_LUZ.map(([cita, que, f]) => {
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

// En la ficha de «Sol en la piel»: el índice UV de hoy, en la predicción de AEMET (se abre fuera de la app)
export function BotonUV() {
  return (
    <p class="luz-uv">
      <a class="btn btn-peq luz-uv-b" href={AEMET_UV} target="_blank" rel="noopener noreferrer"><Icono n="sol" style={ico(16)} /> Índice UV de hoy <Icono n="enlace" style={ico(14)} /></a>
      <span class="mini terciario">La predicción de AEMET, fuera de la app.</span>
    </p>
  );
}
