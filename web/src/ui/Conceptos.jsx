// «Entrenar con cabeza» (3/12/2026): la ficha entera, «Lo de esta semana» en Hoy (las 9 primeras semanas en FBE
// Equipo; en FBE Esencial, una por semana tras sus lecciones), el aviso de una vez para quien ya estaba y la ficha entera.
// Los textos, en logica/conceptos.js; sus 70 imágenes, en datos/imagenes-conceptos.json. La estantería va en Guias.jsx (con
// las clases de sus tarjetas, para que sus estilos sigan en su trozo).
import { useState } from 'preact/hooks';
import { useApp, useCarga, Hoja, Icono, usePreferencia } from './comunes.jsx';
import { Imagen, hayImagen } from './Imagen.jsx';
import './conceptos-imagenes.js';
import { MARCO, FUENTES, urlPubmed, etapaDe, conceptoDe, conceptosDeSemana, semanaDesde, NUEVOS_DESDE, lineaCardio } from '../logica/conceptos.js';
import { semanaDelPlan } from '../logica/esencial-lecciones.js';
import { hoyISO } from '../logica/fechas.js';

// Lo leído (de la base; sin la 119, nada) y cómo marcarlo
export function useLeidos() {
  const { api, atleta } = useApp();
  const l = useCarga(() => (atleta ? api.conceptosLeidos(atleta.id) : Promise.resolve([])), [atleta?.id], { recuerdo: atleta ? `conceptos:${atleta.id}` : null });
  const leidos = new Set(l.datos || []);
  const marcar = async (id, si = true) => {
    if (!atleta) return;
    try { await api.marcarConcepto(atleta.id, id, si); } catch { /* sin la 119, no se guarda */ }
    l.recargar(true);
  };
  return { leidos, marcar };
}

// (5/12/2026, belleza 4.29) una por línea, con su icono de enlace
const Fuentes = ({ claves }) => (
  <div class="fb4-fuentes"><p class="mini terciario">Fuentes:</p><ul>{claves.map((k) => <li key={k} class="mini"><Icono n="enlace" /><a href={urlPubmed(FUENTES[k][1])} target="_blank" rel="noopener">{FUENTES[k][0]}</a></li>)}</ul></div>
);

// (4/12/2026, capítulo de nutrición, punto 6) «Tu cardio, en una línea»: con su trabajo y sus pasos del cuestionario de
// nutrición (sin la 105 o sin haberlo contestado, nada)
function TuCardio() {
  const { backend, atleta } = useApp();
  const d = useCarga(() => (atleta?.id ? import('../datos/api-nutricion.js').then((m) => m.perfil(backend, atleta.id)).catch(() => null) : Promise.resolve(null)), [atleta?.id]);
  const t = d.datos ? lineaCardio({ trabajo: d.datos.trabajo, pasos: d.datos.pasos }) : null;
  if (!t) return null;
  return (
    <div class="pila-s" data-tu-cardio="">
      <span class="etq">Tu cardio</span>
      <p class="peq">{t}</p>
    </div>
  );
}

// La ficha entera
export function HojaConcepto({ concepto: c, etapa = null, leida = false, alMarcar = null, alCerrar }) {
  const img = (id, clase = 'franja-ilu concepto-ilu') => (id && hayImagen(id) ? <Imagen id={id} clase={clase} tamanos="(min-width: 720px) 640px, 100vw" /> : null);
  return (
    <Hoja titulo={c.titulo} alCerrar={alCerrar}>
      <div class="pila concepto">
        {img(c.imagen)}
        <p><strong>{c.idea}</strong></p>
        {c.lista && (
          <>
            <span class="etq">De más a menos</span>
            {/* (7/12/2026) el texto, en un solo bloque: el número es una columna de la rejilla y, suelto, el «: …» caía en ella
                (24 px) y salía una palabra por línea */}
            <ol class="pila-xs">{c.lista.map(([t, x]) => <li key={t}><span><strong>{t}</strong>{x ? `: ${x}` : '.'}</span></li>)}</ol>
          </>
        )}
        {c.pasos && (
          <ol class="pila fb4-pasos-c">
            {c.pasos.map((p, i) => (
              <li key={i} class="pila-s">
                {p.imagen && img(p.imagen)}
                {p.pareja && (
                  <div class="fila-campos">
                    {p.pareja.map(([id, t, x], k) => <div key={id} class="pila-xs fb4-pareja" data-segunda={k ? '' : undefined}>{img(id, 'franja-ilu concepto-pareja')}<strong class="peq">{t}</strong><span class="peq secundario">{x}</span></div>)}
                  </div>
                )}
                <span>{p.texto}</span>
              </li>
            ))}
          </ol>
        )}
        <div class="pila-s">
          <h3 class="etq fb4-t">Por qué funciona</h3>
          {img(c.porque.imagen)}
          <p class="peq">{c.porque.texto}</p>
        </div>
        <div class="pila-s fb4-pregunta">
          <h3 class="etq fb4-t">Pregunta</h3>
          {img(c.pregunta.imagen)}
          <p class="peq"><strong>{c.pregunta.p}</strong> {c.pregunta.r}</p>
        </div>
        <Fuentes claves={c.fuentes} />
        {c.id === 'cardio' && <TuCardio />}
        {c.id === 'marco' && (
          <div class="pila-s">
            <span class="etq">Tu etapa</span>
            {etapa ? (
              <>
                {hayImagen(etapa.imagen) && <div style="max-width:320px">{img(etapa.imagen, 'franja-ilu concepto-etapa')}</div>}
                <p><strong>{etapa.titulo}.</strong> {etapa.texto}</p>
              </>
            ) : <p class="peq secundario">Cuando rellenes tu cuestionario inicial, aquí verás la tuya.</p>}
            <p class="peq">{MARCO.etapaPorque}</p>
            <Fuentes claves={MARCO.etapaFuentes} />
          </div>
        )}
        {alMarcar && (leida
          ? <span class="chip ok" style="justify-self:start"><Icono n="hecho" />Leída</span>
          : <button type="button" class="btn btn-primario" onClick={() => { alMarcar(); alCerrar(); }}><Icono n="hecho" /> Marcar como leída</button>)}
      </div>
    </Hoja>
  );
}

// La etapa del atleta (por su cuestionario)
export function useEtapa() {
  const { api, atleta } = useApp();
  const q = useCarga(() => (atleta ? api.cuestionario(atleta.id).catch(() => null) : Promise.resolve(null)), [atleta?.id], { recuerdo: atleta ? `cuestionario:${atleta.id}` : null });
  return etapaDe(q.datos?.experiencia);
}

// Hoy: «Lo de esta semana». FBE Equipo, las 9 primeras semanas de quien entra nuevo; FBE Esencial, tras sus lecciones.
export function ConceptosSemana({ p, esencial = false }) {
  const { leidos, marcar } = useLeidos();
  const etapa = useEtapa();
  const [abierta, setAbierta] = useState(null);
  const hoy = hoyISO();
  const conLecciones = esencial && semanaDelPlan(p?.bloques, p?.actual?.fecha_inicio) != null;
  const n = semanaDesde(p?.bloques, hoy);
  const primero = (p?.bloques || []).filter((b) => b && !b.es_plantilla && b.fecha_inicio).map((b) => b.fecha_inicio).sort()[0];
  const [oculta, setOculta] = usePreferencia(`fbe-conceptos-oculta-${n}`, false);
  const fichas = !esencial && primero && primero < NUEVOS_DESDE ? [] : conceptosDeSemana(n, { esencial, conLecciones });
  if (!fichas.length || oculta) return null;
  const todas = fichas.every((c) => leidos.has(c.id));
  return (
    <section class="nota-coach conceptos-semana" aria-labelledby="conc-t" data-aviso="info" data-aviso-nombre="Lo de esta semana">
      <Icono n="biblioteca" />
      <div class="pila-s">
        <span class="mini terciario">Lo de esta semana · semana {n} · Entrenar con cabeza</span>
        <strong id="conc-t">{fichas.map((c) => c.titulo).join(' y ')}</strong>
        <span class="peq secundario">{fichas[0].idea}</span>
        <div class="fila-envolver">
          {fichas.map((c) => (
            <button type="button" key={c.id} class={`btn btn-peq ${leidos.has(c.id) ? '' : 'btn-primario'}`} onClick={() => setAbierta(c)}>
              {leidos.has(c.id) ? <><Icono n="hecho" /> Leída: </> : 'Leer: '}{c.titulo.charAt(0).toLowerCase()}{c.titulo.slice(1)}
            </button>
          ))}
          {todas && <button type="button" class="btn-texto peq" onClick={() => setOculta(true)}>Ocultar</button>}
        </div>
      </div>
      {abierta && <HojaConcepto concepto={abierta} etapa={etapa} leida={leidos.has(abierta.id)} alMarcar={() => marcar(abierta.id)} alCerrar={() => setAbierta(null)} />}
    </section>
  );
}

// Hoy: para quien ya estaba en FBE Equipo, un aviso de una vez. (3/12/2026) Y otro de cada ficha nueva («Cómo levantar el
// peso», «Elegir tus ejercicios», «Cuánto apretar», «Cómo progresar» y «Cuánto entrenar»), para quien ya vio el primero o ya pasó la semana en la que le tocaba sin leerla
const FICHAS_NUEVAS = [['tecnica', 2], ['elegir', 3], ['esfuerzo', 4], ['progresar', 5], ['volumen', 6], ['reparto', 7], ['carga', 8], ['pausas', 9], ['avanzadas', 12], ['plan', 12], ['comer', 13], ['cardio', 13]];
export function AvisoConceptos({ p, irA }) {
  const [visto, setVisto] = usePreferencia('fbe-conceptos-aviso', false);
  const [visto2, setVisto2] = usePreferencia('fbe-conceptos-aviso-tecnica', false);
  const [visto3, setVisto3] = usePreferencia('fbe-conceptos-aviso-elegir', false);
  const [visto4, setVisto4] = usePreferencia('fbe-conceptos-aviso-esfuerzo', false);
  const [visto5, setVisto5] = usePreferencia('fbe-conceptos-aviso-progresar', false);
  const [visto6, setVisto6] = usePreferencia('fbe-conceptos-aviso-volumen', false);
  const [visto7, setVisto7] = usePreferencia('fbe-conceptos-aviso-reparto', false);
  const [visto8, setVisto8] = usePreferencia('fbe-conceptos-aviso-carga', false);
  const [visto9, setVisto9] = usePreferencia('fbe-conceptos-aviso-pausas', false);
  const [visto12, setVisto12] = usePreferencia('fbe-conceptos-aviso-avanzadas', false);
  // (4/12/2026, capítulo de periodización) «El plan a meses vista»
  const [visto13, setVisto13] = usePreferencia('fbe-conceptos-aviso-plan', false);
  // (4/12/2026, capítulo de nutrición, cardio y suplementos) «Comer para entrenar» y «Cardio y suplementos, en su sitio»
  const [visto14, setVisto14] = usePreferencia('fbe-conceptos-aviso-comer', false);
  const [visto15, setVisto15] = usePreferencia('fbe-conceptos-aviso-cardio', false);
  const { leidos, marcar } = useLeidos();
  const etapa = useEtapa();
  const [abierta, setAbierta] = useState(null);
  const primero = (p?.bloques || []).filter((b) => b && !b.es_plantilla && b.fecha_inicio).map((b) => b.fecha_inicio).sort()[0];
  if (!primero) return null;
  const antiguo = primero < NUEVOS_DESDE;
  if (antiguo && !visto) {
    const vale = () => { setVisto(true); setVisto2(true); setVisto3(true); setVisto4(true); setVisto5(true); setVisto6(true); setVisto7(true); setVisto8(true); };
    return (
      <section class="nota-coach" aria-label="Nuevo en Aprende" data-aviso="info" data-aviso-nombre="Nuevo en Aprende">
        <Icono n="biblioteca" />
        <div class="pila-s">
          <strong>Nuevo en Aprende: «Entrenar con cabeza»</strong>
          <span class="peq secundario">{conceptoDe('marco').idea} Veintiséis fichas cortas para entrenar mejor.</span>
          <div class="fila-envolver">
            <button type="button" class="btn btn-peq btn-primario" onClick={() => { vale(); irA?.('aprende'); }}>Verlas</button>
            <button type="button" class="btn-texto peq" onClick={vale}>Ahora no</button>
          </div>
        </div>
      </section>
    );
  }
  const vistos = { tecnica: [visto2, setVisto2], elegir: [visto3, setVisto3], esfuerzo: [visto4, setVisto4], progresar: [visto5, setVisto5], volumen: [visto6, setVisto6], reparto: [visto7, setVisto7], carga: [visto8, setVisto8], pausas: [visto9, setVisto9], avanzadas: [visto12, setVisto12], plan: [visto13, setVisto13], comer: [visto14, setVisto14], cardio: [visto15, setVisto15] };
  const abiertaC = abierta && conceptoDe(abierta);
  const hoja = abiertaC && <HojaConcepto concepto={abiertaC} etapa={etapa} leida={leidos.has(abierta)} alMarcar={() => marcar(abierta)} alCerrar={() => setAbierta(null)} />;
  const semana = semanaDesde(p?.bloques, hoyISO());
  const toca = FICHAS_NUEVAS.find(([id, n]) => !vistos[id][0] && !leidos.has(id) && (antiguo || semana > n));
  if (!toca) return hoja || null;
  const c = conceptoDe(toca[0]);
  const vale = vistos[toca[0]][1];
  return (
    <section class="nota-coach" aria-label="Nuevo en Aprende" data-aviso="info" data-aviso-nombre="Nuevo en Aprende">
      <Icono n="biblioteca" />
      <div class="pila-s">
        <strong>Nuevo en Aprende: «{c.titulo}»</strong>
        <span class="peq secundario">{c.idea}</span>
        <div class="fila-envolver">
          <button type="button" class="btn btn-peq btn-primario" onClick={() => { vale(true); setAbierta(c.id); }}>Leerla</button>
          <button type="button" class="btn-texto peq" onClick={() => vale(true)}>Ahora no</button>
        </div>
      </div>
      {hoja}
    </section>
  );
}

// Hoy de FBE Equipo: las dos cosas
export function ConceptosHoy({ p, irA }) {
  return <><ConceptosSemana p={p} /><AvisoConceptos p={p} irA={irA} /></>;
}
