// Protocolos FBE (1/12/2026): las seis secciones, cada protocolo con lo que hay que saber (cómo hacerlo, por qué funciona,
// sus preguntas, cuándo consultar antes y sus fuentes) y lo suyo: activarlo con su recordatorio, marcarlo hoy y ver su
// semana (migración 115; logica/protocolos.js el catálogo, datos/api-protocolos.js los botones). Lo activa el atleta: el
// coach lo ve en su ficha. Se carga aparte y su lista de imágenes viaja con ella (datos/imagenes-trozos.json).
import { useState } from 'preact/hooks';
import LISTA_TROZOS from '../datos/imagenes-trozos.json';
import { anadirImagenes } from '../logica/imagenes.js';
import { fechaMadrid } from '../logica/fechas.js';
import { Imagen, hayImagen } from './Imagen.jsx';
import { useApp, CabeceraGrande, Icono, Hoja, useUnaVez } from './comunes.jsx';
import { useProtocolos } from './TarjetaProtocolos.jsx';
import { tomarProtocolo } from './protocolos-ir.js';
import { activarProtocolo, quitarProtocolo, marcarProtocolo } from '../datos/api-protocolos.js';
import { SECCIONES_PROTOCOLOS, IMG_PORTADA, IMG_PRONTO, IMG_MARCO, SELLOS, MAX_ACTIVOS, protocolosDe, protocoloPorId, resumenSeccion, estadoProtocolo,
  activosDe, conHecho, horaRecordatorio, horaDePregunta, textoRecordatorio, avisoDeHoy, solMadrid } from '../logica/protocolos.js';

anadirImagenes(LISTA_TROZOS);

const arriba = () => window.scrollTo?.(0, 0);
const DIA = ['D', 'L', 'M', 'X', 'J', 'V', 'S'];
const letraDia = (iso) => DIA[new Date(`${iso}T12:00:00Z`).getUTCDay()];

export function Protocolos() {
  const datos = useProtocolos();
  const [vista, setVista] = useState(() => { const id = tomarProtocolo(); const p = id && protocoloPorId(id); return p ? { seccion: p.seccion, protocolo: p.id } : { seccion: null, protocolo: null }; });
  const ir = (v) => { setVista(v); arriba(); };
  const sec = SECCIONES_PROTOCOLOS.find((s) => s.id === vista.seccion) || null;
  const p = vista.protocolo ? protocoloPorId(vista.protocolo) : null;
  const activos = activosDe(datos.datos);
  return (
    <div class="contenido">
      <CabeceraGrande>
        <div class="titulo">
          <h1>{p ? p.titulo : sec ? sec.titulo : 'Protocolos'}</h1>
          <div class="sub">{p ? sec?.titulo : sec ? sec.frase : 'Hábitos con evidencia para dormir, recuperarte y rendir mejor'}</div>
        </div>
      </CabeceraGrande>
      {p ? <Ficha p={p} datos={datos} alVolver={() => ir({ seccion: p.seccion, protocolo: null })} />
        : sec ? <Seccion sec={sec} datos={datos} alAbrir={(id) => ir({ seccion: sec.id, protocolo: id })} alVolver={() => ir({ seccion: null, protocolo: null })} /> : (
          <div class="pila">
            <figure class="prot-portada"><Imagen id={IMG_PORTADA} clase="prot-img" tamanos="(min-width: 720px) 640px, 100vw" prioridad /></figure>
            <p class="secundario">Cada protocolo, revisado con los estudios: qué tiene base, cómo aplicarlo y cuándo te lo recuerda la app.</p>
            {activos.length > 0 && (
              <section class="panel panel-pad pila-s" aria-label="Los que tienes activados">
                <strong>Los que tienes activados</strong>
                <ul class="prot-lista">
                  {activos.map(({ protocolo: x }) => (
                    <li key={x.id}><button type="button" class="prot-fila" onClick={() => ir({ seccion: x.seccion, protocolo: x.id })}>
                      <span class="pila-xs"><strong>{x.titulo}</strong><span class="mini terciario">{estadoProtocolo(datos.datos, x.id, fechaMadrid()).hechos7} de 7 días esta semana</span></span>
                      <Icono n="derecha" />
                    </button></li>
                  ))}
                </ul>
              </section>
            )}
            <ul class="prot-secciones" aria-label="Secciones">
              {SECCIONES_PROTOCOLOS.map((s) => {
                const n = protocolosDe(s.id).length;
                return (
                  <li key={s.id}>
                    <button type="button" class="prot-tarjeta" data-seccion={s.id} onClick={() => ir({ seccion: s.id, protocolo: null })}>
                      <span class="prot-tarjeta-img"><Imagen id={s.img} clase="prot-img" tamanos="(min-width: 720px) 300px, 44vw" /></span>
                      <span class="prot-tarjeta-txt">
                        <strong>{s.titulo}</strong>
                        <span class="mini terciario">{s.frase}</span>
                        <span class={`chip ${n ? 'morado' : ''}`}>{resumenSeccion(s.id)}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
    </div>
  );
}

function Seccion({ sec, datos, alAbrir, alVolver }) {
  const lista = protocolosDe(sec.id);
  return (
    <div class="pila">
      <button type="button" class="btn-texto" onClick={alVolver}><Icono n="atras" /> Todos los protocolos</button>
      <figure class="prot-portada"><Imagen id={sec.img} clase="prot-img" tamanos="(min-width: 720px) 640px, 100vw" prioridad /></figure>
      {lista.length ? (
        <ul class="prot-lista">
          {lista.map((p) => {
            const st = estadoProtocolo(datos.datos, p.id, fechaMadrid());
            return (
              <li key={p.id}>
                <button type="button" class="prot-tarjeta prot-tarjeta-larga" data-protocolo={p.id} onClick={() => alAbrir(p.id)}>
                  {hayImagen(p.img) && <span class="prot-tarjeta-img"><Imagen id={p.img} clase="prot-img" tamanos="(min-width: 720px) 640px, 100vw" /></span>}
                  <span class="prot-tarjeta-txt">
                    <strong>{p.titulo}</strong>
                    <span class="mini secundario">{p.frase}</span>
                    <span class="prot-chips"><span class={`chip ${SELLOS[p.sello][1]}`}>{SELLOS[p.sello][0]}</span>{st.activo && <span class="chip ok">Activado</span>}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <div class="panel prot-pronto">
          <span class="prot-pronto-img"><Imagen id={IMG_PRONTO} clase="prot-img" tamanos="(min-width: 720px) 420px, 80vw" /></span>
          <p class="prot-pronto-titulo"><strong>Pronto</strong></p>
          <p class="secundario">Aquí irán los protocolos de esta sección, revisados con la evidencia y listos para activar.</p>
        </div>
      )}
    </div>
  );
}

function Ficha({ p, datos, alVolver }) {
  const { backend, aviso, atleta } = useApp();
  const [hoja, setHoja] = useState(false);
  const [ocupado, una] = useUnaVez();
  const hoy = fechaMadrid();
  const st = estadoProtocolo(datos.datos, p.id, hoy);
  // (sin la 115, cargando o sin conexión no hay nada que enseñar de lo suyo: solo la ficha)
  const conDatos = datos.datos != null;
  const baja = atleta?.estado === 'baja';
  const marcar = () => datos.alMomento((x) => conHecho(x, p.id, hoy, !st.hoy), () => marcarProtocolo(backend, p.id, !st.hoy, hoy)).catch((e) => aviso(e.message, 'error'));
  const quitar = () => una(async () => { try { await quitarProtocolo(backend, p.id); await datos.recargar(true); aviso('Quitado: ya no te lo recordamos'); } catch (e) { aviso(e.message, 'error'); } });
  const [nombre, tono] = SELLOS[p.sello];
  const ap = p.apoyo || {};
  return (
    <div class="pila prot-ficha">
      <button type="button" class="btn-texto" onClick={alVolver}><Icono n="atras" /> Volver</button>
      {hayImagen(p.img) && <figure class="prot-portada"><Imagen id={p.img} clase="prot-img" tamanos="(min-width: 720px) 640px, 100vw" prioridad /></figure>}
      <p class="prot-entrada">{p.frase}</p>
      <p class="prot-sello"><span class={`chip ${tono}`}>{nombre}</span><span class="mini terciario">{p.selloPor}</span></p>
      {conDatos && !baja && (
        <section class="panel panel-pad pila-s prot-estado" aria-label="Lo tuyo">
          {st.activo ? (
            <>
              <div class="pila-xs"><strong>Lo tienes activado</strong><span class="peq secundario">{textoRecordatorio(st.aviso, p)}</span></div>
              <div class="prot-dias" role="img" aria-label={`Esta semana: ${st.hechos7} de 7 días`}>
                {st.semana.map((d) => <span key={d.fecha} class="prot-dia" data-hecho={d.hecho ? '' : undefined} data-hoy={d.fecha === hoy ? '' : undefined} aria-hidden="true">{letraDia(d.fecha)}</span>)}
              </div>
              <button type="button" class={`btn ${st.hoy ? '' : 'btn-primario'} prot-hecho`} aria-pressed={st.hoy ? 'true' : 'false'} onClick={marcar}>
                <Icono n="hecho" /> {st.hoy ? 'Hecho hoy' : 'Marcar hecho hoy'}
              </button>
              <div class="prot-acciones">
                <button type="button" class="btn-texto peq" onClick={() => setHoja(true)}>Cambiar el recordatorio</button>
                <button type="button" class="btn-texto peq" disabled={ocupado} onClick={quitar}>Quitar</button>
              </div>
            </>
          ) : (
            <>
              <Imagen id={IMG_MARCO.hecho} clase="prot-img prot-marco-img" tamanos="(min-width: 720px) 560px, 90vw" />
              <strong>¿Lo pruebas?</strong>
              <p class="peq secundario">Actívalo y te lo recordamos; lo marcas en Hoy con un toque. Como mucho, {MAX_ACTIVOS} protocolos a la vez.</p>
              <button type="button" class="btn btn-primario" style="justify-self:start" onClick={() => setHoja(true)}>Activar</button>
            </>
          )}
        </section>
      )}
      <section class="pila-s">
        <h2 class="etq">Cómo hacerlo</h2>
        <ol class="prot-pasos">{p.pasos.map((x, i) => (
          <li key={i}>
            {x}
            {ap.tira?.paso === i && (
              <ul class="prot-cielo" aria-label={ap.tira.etiqueta || 'Cuánto rato, según el cielo'}>
                {ap.tira.imagenes.map(([img, cielo, rato]) => (
                  <li key={img}><Imagen id={img} clase="prot-img" tamanos="(min-width: 720px) 200px, 30vw" /><span class="prot-cielo-txt"><span class="mini secundario">{cielo}</span><strong>{rato}</strong></span></li>
                ))}
              </ul>
            )}
            {ap.pasos?.[i] && <Apoyo id={ap.pasos[i]} />}
          </li>
        ))}</ol>
      </section>
      <section class="pila-s">
        <h2 class="etq">Por qué funciona</h2>
        {ap.porque?.[0] && <Apoyo id={ap.porque[0]} />}
        <p>{p.porque}</p>
        {ap.porque?.[1] && <Apoyo id={ap.porque[1]} />}
      </section>
      <section class="pila-s">
        <h2 class="etq">Preguntas frecuentes</h2>
        <div class="prot-dudas">{p.preguntas.map(([q, r], i) => <details key={q} class="prot-duda"><summary>{q}</summary>{ap.preguntas?.[i] && <Apoyo id={ap.preguntas[i]} />}<p class="secundario">{r}</p></details>)}</div>
      </section>
      <div class="prot-consulta" role="note"><Icono n="alerta" /><p>{p.consulta}</p></div>
      {p.escuchar?.length > 0 && (
        <section class="pila-s">
          <h2 class="etq">Para escuchar mientras entrenas</h2>
          <ul class="prot-lista prot-escuchar">
            {p.escuchar.map(([t, de, url, tipo]) => (
              <li key={url}><a class="prot-fila prot-escucha" href={url} target="_blank" rel="noopener noreferrer">
                <span class="pila-xs"><strong>{t}</strong><span class="mini secundario">{de}</span></span><Icono n={tipo === 'video' ? 'video' : 'play'} />
              </a></li>
            ))}
          </ul>
          <p class="mini terciario">Se abren fuera de la app.</p>
        </section>
      )}
      <section class="pila-s">
        <h2 class="etq">Fuentes</h2>
        <ul class="prot-fuentes">
          {p.fuentes.map(([cita, que, doi]) => <li key={doi}><a href={`https://doi.org/${doi}`} target="_blank" rel="noopener noreferrer">{cita}</a> <span class="mini terciario">{que}</span></li>)}
        </ul>
      </section>
      {hoja && <HojaActivar p={p} actual={st.activo ? st.aviso : undefined} alCerrar={() => setHoja(false)}
        alHecho={async (txt) => { setHoja(false); await datos.recargar(true); aviso(txt); }} />}
    </div>
  );
}

// Una ilustración de apoyo dentro de la ficha (decorativa: lo que explica lo dice el texto de al lado). Sin la imagen (o con
// ahorro de datos), nada: ni el hueco
// Con una lista de [imagen, texto], una pareja de cuadradas con su texto debajo (la mañana y la tarde)
function Apoyo({ id }) {
  if (Array.isArray(id)) {
    const l = id.filter(([i]) => hayImagen(i));
    return l.length ? <ul class="prot-cielo prot-par">{l.map(([i, t]) => <li key={i}><Imagen id={i} clase="prot-img" tamanos="(min-width: 720px) 300px, 45vw" /><span class="prot-cielo-txt"><strong>{t}</strong></span></li>)}</ul> : null;
  }
  return hayImagen(id) ? <figure class="prot-apoyo"><Imagen id={id} clase="prot-img" tamanos="(min-width: 720px) 640px, 92vw" /></figure> : null;
}

function HojaActivar({ p, actual, alCerrar, alHecho }) {
  const { backend } = useApp();
  const r = p.recordatorio;
  const cambiar = actual !== undefined;
  const [hora, setHora] = useState((cambiar && actual && horaDePregunta(actual, p)) || r.defecto);
  const [con, setCon] = useState(!cambiar || !!actual);
  const [error, setError] = useState(null);
  const [ocupado, una] = useUnaVez();
  const aviso = con ? horaRecordatorio(hora, p) : null;
  // (116) a qué hora le llegaría hoy, si el amanecer o la puesta de sol la mueven
  const hoy = fechaMadrid();
  const hoyLlega = aviso ? avisoDeHoy(aviso, p, hoy) : null;
  const guardar = (e) => {
    e.preventDefault();
    if (con && !aviso) { setError('Esa hora no vale'); return; }
    una(async () => {
      setError(null);
      try { await activarProtocolo(backend, p, aviso); await alHecho(cambiar ? `Guardado: ${textoRecordatorio(aviso, p).toLowerCase()}` : `Activado: ${textoRecordatorio(aviso, p).toLowerCase()}`); } catch (x) { setError(x.message); }
    });
  };
  return (
    <Hoja titulo={cambiar ? 'Cambiar el recordatorio' : `Activar: ${p.titulo}`} alCerrar={alCerrar}>
      <form class="pila" onSubmit={guardar} noValidate>
        <Imagen id={IMG_MARCO.recordatorio} clase="prot-img prot-marco-img" tamanos="(min-width: 720px) 480px, 90vw" />
        <label class="pila-xs"><span>{r.pregunta}</span>
          <input type="time" class="prot-hora" value={hora} step="300" required onInput={(e) => setHora(e.currentTarget.value)} /></label>
        <label class="prot-casilla"><input type="checkbox" checked={con} onChange={(e) => setCon(e.currentTarget.checked)} /> Recordármelo</label>
        <p class="peq secundario" aria-live="polite">{con ? (aviso ? `${textoRecordatorio(aviso, p)}.` : 'Esa hora no vale.') : 'Sin recordatorio: lo marcas tú en Hoy.'}</p>
        {con && aviso && hoyLlega && hoyLlega !== aviso && (
          <p class="peq secundario prot-hoy-sol">{r.trasAmanecer ? `Hoy amanece a las ${solMadrid(hoy, 'amanecer')} (en Madrid): te llegaría a las ${hoyLlega}.` : `Hoy se pone el sol a las ${solMadrid(hoy, 'atardecer')} (en Madrid): te llegaría a las ${hoyLlega}.`}</p>
        )}
        {error && <div class="error" role="alert">{error}</div>}
        <button type="submit" class="btn btn-primario btn-grande" disabled={ocupado}>{cambiar ? 'Guardar' : 'Activar'}</button>
      </form>
    </Hoja>
  );
}
