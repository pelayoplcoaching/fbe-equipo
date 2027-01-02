import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { SeguimientoCheckin } from './Vida.jsx';
import { esPorSuCuenta } from '../../logica/esencial.js';
import { perezoso } from '../perezoso.jsx';
import { trasElCheckin, queHacerConMolestia, queHacerDolor, URL_SEMAFORO, APARTADOS_SUYO } from '../../logica/esencial-checkin.js';
// (v0.256) el motor de molestias: quien va por su cuenta, con la 109, apunta las suyas de 0 a 10 con las zonas del cuestionario de lesiones
import { ZONAS_DOLOR, intensidadDe } from '../../logica/dolor.js';
import { GuiaSugerida } from '../Guias.jsx';
import { ocasionesDeCheckin } from '../../logica/guias.js';
import { CabeceraGrande, Siluetas, useApp, useCarga, ErrorCaja, Paso, Segmentos, Icono, Pista, pistaHecha } from '../comunes.jsx';
import { Regla } from '../Regla.jsx';
import { LOBO_CAJA, loboD } from '../lobo-trazo.js';
import { Hilo } from '../Hilo.jsx';
import { ESCALAS, HORAS_SUENO, ZONAS, MEDIDAS, num, signo } from '../../logica/calculos.js';
import { semanaCheckin, hoyISO, lunesDe, sumarDias, rangoSemana, fmtCorta, diasEntre } from '../../logica/fechas.js';
import { TEXTO_CONSENTIMIENTO_SALUD } from '../../legal-version.js';
import { conNutricion } from '../../logica/nivel.js';
import { pregunta, limpiarRespuestas, respuestasNoValidas } from '../../logica/preguntas.js';
import { cabeCorto, esCompleto, esPasoCorto, pidioCompleto, tocaCompleto } from '../../logica/checkin-corto.js';
import { vibrar } from '../hapticos.js';
import { Imagen, hayImagen } from '../Imagen.jsx';
import { imagenPasoCheckin } from '../../logica/imagenes.js';
import { semanaSalud } from '../../logica/integraciones.js';
import { serieDias, datoSalud } from '../../logica/salud-vista.js';
import { IcoSalud, MiniSalud, scSalud } from '../salud-graficas.jsx';
import { leerBorradorCheckin, guardarBorradorCheckin, borrarBorradorCheckin, respuestasSemanaPasada, lineasSemanaCheckin } from '../../logica/cierre.js';
import { cifraVistazo } from '../../logica/vistazo.js';
import { pluginNativo, esApp as dentroDeLaApp } from '../nativo.js';

// v0.49: las respuestas de una sola opción, en filas grandes (número y frase), fáciles de tocar con el pulgar
// (v0.244) la ilustración de lo de quien va por su cuenta, con su lista, en su trozo
const Arte = perezoso(() => import('./EsencialArte.jsx'), 'Arte', { mientras: null });
// (v0.245) FBE Esencial: el check-in contesta a cada cosa que marca (apagado hasta el visto bueno de Pelayo)
const CheckinResponde = perezoso(() => import('./EsencialAyuda.jsx'), 'CheckinResponde', { mientras: null });
// (v0.256) las zonas y la escala de 0 a 10, en el trozo del motor de molestias
const MolestiasDolor = perezoso(() => import('./EsencialDolor.jsx'), 'MolestiasDolor', { mientras: null });
// (IA del iPhone, tercera tanda) contestar hablando: solo en la app de iPhone, en su propio trozo
const CheckinHablado = perezoso(() => import('./CheckinHablado.jsx'), 'CheckinHablado', { mientras: null });
function OpcionesGrandes({ etiqueta, opciones, valor, alCambiar }) {
  return (
    <div class="opciones-grandes" role="group" aria-label={etiqueta}>
      {opciones.map(([v, t, ayuda]) => (
        <button type="button" key={String(v)} aria-pressed={valor === v ? 'true' : 'false'} onClick={(ev) => alCambiar(valor === v ? null : v, ev, `${t}${ayuda ? `, ${ayuda}` : ''}`)}>
          <span class="op-n num">{t}</span>{ayuda && ' '}{ayuda && <span class="op-t">{ayuda}</span>}
          <span class="op-check" aria-hidden="true"><Icono n="hecho" /></span>
        </button>
      ))}
    </div>
  );
}

const escala = (frases) => frases.map((f, i) => [i + 1, String(i + 1), f]);

// Una pregunta propia del coach: escala del 1 al 5, número, sí o no, o texto
function RespuestaPregunta({ p, valor, alCambiar }) {
  const id = `ck-p-${p.id}`;
  const extremos = p.etiqueta_min || p.etiqueta_max ? `1 = ${(p.etiqueta_min || '—').toLowerCase()}; 5 = ${(p.etiqueta_max || '—').toLowerCase()}` : '1 = poco; 5 = mucho';
  if (p.tipo === 'numero' || p.tipo === 'texto') {
    return (
      <div class="campo">
        <label for={id}>{p.texto}{p.unidad ? ` (${p.unidad})` : ''}</label>
        {p.tipo === 'numero'
          ? <input id={id} class="entrada entrada-num" inputMode="decimal" value={valor ?? ''} onInput={(e) => alCambiar(e.currentTarget.value)} />
          : <textarea id={id} class="area" maxLength={1000} value={valor ?? ''} onInput={(e) => alCambiar(e.currentTarget.value)} />}
        {p.ayuda && <span class="ayuda">{p.ayuda}</span>}
      </div>
    );
  }
  return (
    <div class="campo">
      <span class="etq" id={id}>{p.texto}</span>
      <Segmentos etiqueta={p.texto} valor={valor ?? null} alCambiar={alCambiar}
        opciones={p.tipo === 'si_no' ? [[true, 'Sí'], [false, 'No']] : [1, 2, 3, 4, 5].map((n) => [n, String(n)])} />
      {p.tipo === 'escala' && <span class="escala-frase">{extremos}</span>}
      {p.ayuda && <span class="ayuda">{p.ayuda}</span>}
    </div>
  );
}

// (ilustraciones vivas) La franja ilustrada de un paso, en su marco de siempre (3:1, pegado arriba del panel): la imagen
// entra desde el lado hacia el que se avanza y el marco la recorta. Si no carga, no hay franja (como antes).
function FranjaPaso({ id, sentido }) {
  const [rota, setRota] = useState(null);
  if (rota === id) return null;
  return <span class="ck-ilu ck-ilu-marco" data-sentido={sentido} aria-hidden="true"><Imagen id={id} clase="ck-ilu-img" tamanos="(min-width: 720px) 640px, 100vw" alFallar={setRota} /></span>;
}

// (sin coach, 17) Con una molestia moderada o grave y sin coach a quien contárselo: qué hacer, con las reglas del
// «Semáforo del dolor» de la web y cuándo consultar
function QueHacerMolestia({ m }) {
  return (
    <div class={`sinco-dolor pila-s${m.grave ? ' grave' : ''}`} role="note" aria-label="Qué hacer con esa molestia">
      <Arte id="esencial-molestia" />
      <p class="fila-icono"><Icono n="alerta" /><strong>{m.titulo}</strong></p>
      <ul class="sinco-dolor-pasos peq">{m.pasos.map((t) => <li key={t}>{t}</li>)}</ul>
      <p class="peq secundario">{m.consulta}</p>
      <p class="peq"><a href={URL_SEMAFORO} target="_blank" rel="noopener">Abrir el semáforo del dolor</a>: apuntas cuánto duele durante, después y a la mañana siguiente, y te dice si seguir, mantener o bajar la carga.</p>
    </div>
  );
}

// (salud 41) «Desde Salud», con la minigráfica de los 7 días de esa semana
function DesdeSalud({ k, dias = [], lunes }) {
  return (
    <>
      <span class="sld-chip"><IcoSalud k="fc_reposo" />Desde Salud</span>
      <span class="sld-checkin-mini" style={scSalud(datoSalud(k)?.color)}><MiniSalud k={k} serie={serieDias(dias, k, sumarDias(lunes, 6), 7)} /></span>
    </>
  );
}

export function Checkin({ salud, recargarConsentimientos, checkinSemana, releer }) {
  const { api, backend, atleta, aviso } = useApp();
  // (FBE Esencial) quien va por su cuenta: su check-in no espera respuesta (lo usan la app y su plan); sin conversación
  const suyo = esPorSuCuenta(atleta);
  // (v0.256) ¿la base tiene la 109? (el motor de molestias: de 0 a 10)
  const [con109, setCon109] = useState(false);
  useEffect(() => {
    if (!suyo || !backend) return undefined;
    let vivo = true;
    import('../../datos/api-dolor.js').then((m) => m.hay109(backend)).then((h) => { if (vivo) setCon109(!!h); }).catch(() => {});
    return () => { vivo = false; };
  }, [suyo, backend]);
  const estaSemana = lunesDe(hoyISO());
  // El lunes se abre la semana que acaba de terminar (es la que toca contar)
  const [lunes, setLunes] = useState(() => semanaCheckin(hoyISO()));
  const datos = useCarga(() => api.checkin(atleta.id, lunes), [lunes]);
  // La semana que se ve ahora (lo que llega tarde de otra semana no se mezcla)
  const lunesActual = useRef(lunes);
  lunesActual.current = lunes;
  const [f, setF] = useState(null);
  const [molestias, setMolestias] = useState({});
  const [dolor10, setDolor10] = useState({});        // (v0.256) { zona: 0-10 }, con las zonas del cuestionario de lesiones
  const [peso, setPeso] = useState(null);
  const [medidas, setMedidas] = useState({});
  const [verMedidas, setVerMedidas] = useState(false);
  const [verOpcionales, setVerOpcionales] = useState(false);
  const [todo, setTodo] = useState(false);   // (2/1/2027) ha pedido el completo en una semana de corto
  const [pasosHabito, setPasosHabito] = useState(null);
  const [deSalud, setDeSalud] = useState(null);   // (v0.105) lo que llegó de Salud del iPhone esa semana
  const [kcalNutricion, setKcalNutricion] = useState(null);
  const [resp, setResp] = useState({});
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState(null);
  // v0.49: el paso que se ve (999 = el repaso), si se llegó desde el repaso, y el aviso de «enviado»
  const [paso, setPaso] = useState(0);
  // (ilustraciones vivas) hacia dónde se va: la franja del paso entra desde ese lado
  const pasoAntes = useRef(0);
  const sentido = paso < pasoAntes.current ? 'atras' : 'adelante';
  useEffect(() => { pasoAntes.current = paso; }, [paso]);
  const [desdeRepaso, setDesdeRepaso] = useState(false);
  const [enviado, setEnviado] = useState(null);
  const tituloRef = useRef(null);
  const enfocar = useRef(false);
  const temporizador = useRef(null);
  const [anuncioRespuesta, setAnuncioRespuesta] = useState('');
  const [borrador, setBorrador] = useState(null);      // (054) lo que dejó a medias en este móvil
  const [resumen, setResumen] = useState(null);        // (054) su semana de un vistazo (sesiones, esfuerzo, peso)
  const [copiado, setCopiado] = useState(false);       // (054) «igual que la semana pasada» ya aplicado
  useEffect(() => () => clearTimeout(temporizador.current), []);
  // Otra semana (o los datos de otra semana): nada de lo de antes sigue en marcha
  useEffect(() => { setEnviado(null); clearTimeout(temporizador.current); setAnuncioRespuesta(''); }, [lunes]);
  // El foco va al título de la pregunta nada más pintarla (antes de que el navegador la enseñe)
  useLayoutEffect(() => {
    if (!enfocar.current) return;
    enfocar.current = false;
    tituloRef.current?.focus({ preventScroll: true });
    const r = tituloRef.current?.closest('.ck-paso')?.getBoundingClientRect();
    if (r && (r.top < 0 || r.top > window.innerHeight * 0.6)) window.scrollTo({ top: window.scrollY + r.top - 140 });
  }, [paso]);
  // Lo que le pregunta su coach (sin elegir nada, todo)
  // A quien solo le lleva el entrenamiento, nada de alimentación (aunque el apartado esté elegido)
  const conNut = conNutricion(atleta) && datos.datos?.nutricion !== false;
  const ver = (k) => (k !== 'alimentacion' || conNut) && pregunta({ checkin_apartados: datos.datos?.apartados ?? (suyo ? APARTADOS_SUYO : null) }, k);

  useEffect(() => {
    if (!datos.datos) return;
    const c = datos.datos.checkin || {};
    // (054) sin enviar aún y con un borrador en este móvil: se recupera (las respuestas, las molestias, el peso)
    const bor = !datos.datos.checkin ? leerBorradorCheckin(atleta.id, lunes) : null;
    setBorrador(bor);
    setCopiado(false);
    setF({ ...c, ...(bor?.f || {}) });
    // Ya enviado, se abre en el repaso (cada respuesta se cambia tocándola); si no, en la primera pregunta
    clearTimeout(temporizador.current);
    setPaso(datos.datos.checkin ? 999 : 0);
    setDesdeRepaso(false);
    const pidio = pidioCompleto();
    setTodo(pidio);
    if (pidio) setPaso(0);
    // Las respuestas, como se escriben (los números con coma)
    setResp(Object.fromEntries(Object.entries(c.respuestas || {}).map(([k, v]) => [k, typeof v === 'number' && datos.datos.preguntas?.find((q) => q.id === k)?.tipo === 'numero' ? num(v, 2) : v])));
    setMolestias(Object.fromEntries(ZONAS.map(([z]) => [z, bor?.molestias?.[z] ?? datos.datos.molestias.find((m) => m.zona === z)?.intensidad ?? 0])));
    setDolor10(Object.fromEntries(ZONAS_DOLOR.map(([z]) => [z, bor?.molestias10?.[z] ?? datos.datos.molestias.find((m) => m.zona === z && m.valor != null)?.valor ?? 0])));
    if (bor?.resp && Object.keys(bor.resp).length) setResp((r) => ({ ...r, ...bor.resp }));
    setPeso(bor?.peso ?? null);
    // (054) su semana de un vistazo, si la base ya tiene la 054
    setResumen(null);
    { const pedido = lunes; api.resumenSemanaAtleta?.(atleta.id, lunes).then((r) => { if (pedido === lunesActual.current) setResumen(r); }).catch(() => {}); }
    setMedidas({});
    // Las medidas se piden cada 4 semanas: se abren solas si toca
    const ultima = datos.datos.medidas?.[0];
    setVerMedidas(!ultima || diasEntre(ultima.fecha, hoyISO()) >= 25);
    setVerOpcionales(!!(c.fc_reposo || c.hrv || c.pasos_media || c.calorias_media));
    setPasosHabito(null);
    setDeSalud(null);
    setKcalNutricion(null);
    // Si apunta lo que come, la media de kcal de esa semana ya está hecha (solo los días completos)
    if (!c.calorias_media && salud && ver('reloj') && conNut) {
      (async () => {
        try {
          // Solo días acabados (hoy no) y completos (ni marcados como a medias ni con muy pocas kcal)
          const pedido = lunes;
          const regs = (await api.registrosNutricion(atleta.id, lunes, sumarDias(lunes, 6)))
            .filter((r) => r.kcal != null && r.fecha < hoyISO() && r.completo !== false && Number(r.kcal) >= 800);
          if (!regs.length || pedido !== lunesActual.current) return;
          const media = Math.round(regs.reduce((t, r) => t + Number(r.kcal), 0) / regs.length / 10) * 10;
          setF((x) => (x && !x.calorias_media ? { ...x, calorias_media: media } : x));
          setKcalNutricion({ media, dias: regs.length });
          setVerOpcionales(true);
        } catch { /* sin registro de nutrición: nada que proponer */ }
      })();
    }
    // Si apunta los pasos como hábito, la media de esa semana ya está hecha
    if (!c.pasos_media && salud && ver('reloj')) {
      (async () => {
        try {
          const hab = (await api.habitos(atleta.id, { todos: true })).find((h) => h.tipo === 'numero' && String(h.unidad || '').toLowerCase() === 'pasos');
          if (!hab) return;
          const pedido = lunes;
          const regs = (await api.registrosHabitos(atleta.id, lunes, sumarDias(lunes, 6))).filter((r) => r.habito_id === hab.id);
          if (!regs.length || pedido !== lunesActual.current) return;
          const media = Math.round(regs.reduce((t, r) => t + Number(r.valor), 0) / regs.length / 10) * 10;
          setF((x) => (x && !x.pasos_media ? { ...x, pasos_media: media } : x));
          setPasosHabito({ media, dias: regs.length });
          setVerOpcionales(true);
        } catch { /* sin hábitos: nada que proponer */ }
      })();
    }
    // (v0.105) Si su iPhone manda los datos de Salud: el sueño, el pulso, la HRV y los pasos de esa semana, ya puestos
    if (salud && !datos.datos.checkin) {
      (async () => {
        try {
          const pedido = lunes;
          const r = await api.saludDiaria(atleta.id, lunes, sumarDias(lunes, 6));
          if (!r?.dias?.length || pedido !== lunesActual.current) return;
          const m = semanaSalud(r.dias, lunes, hoyISO());
          if (!m.hay) return;
          const puestos = {};
          setF((x) => {
            if (!x) return x;
            const y = { ...x };
            if (ver('descanso') && !y.horas_sueno && m.horas_sueno) { y.horas_sueno = m.horas_sueno; puestos.sueno = m.dias_sueno; }
            if (ver('reloj') && !y.fc_reposo && m.fc_reposo) { y.fc_reposo = m.fc_reposo; puestos.fc = true; }
            if (ver('reloj') && !y.hrv && m.hrv) { y.hrv = m.hrv; puestos.hrv = true; }
            if (ver('reloj') && !y.pasos_media && m.pasos_media) { y.pasos_media = m.pasos_media; puestos.pasos = m.dias_pasos; }
            return y;
          });
          setDeSalud({ ...m, puestos, dias: r.dias });
          if (m.fc_reposo || m.hrv || m.pasos_media) setVerOpcionales(true);
        } catch { /* sin la 051 o sin datos: nada que proponer */ }
      })();
    }
  }, [datos.datos]);

  // (054) cada cambio se queda en este móvil hasta que se envía (si cierra la app a medias, no se pierde)
  useEffect(() => {
    if (!f || !datos.datos || datos.datos.checkin) return;
    guardarBorradorCheckin(atleta.id, lunes, { f, molestias, molestias10: dolor10, resp, peso });
  }, [f, molestias, dolor10, resp, peso]);

  if (!salud) {
    return (
      <div class="contenido">
        <CabeceraGrande><div class="titulo"><h1>Check-in semanal</h1></div></CabeceraGrande>
        <div class="panel panel-pad pila">
          <p>Para registrar tu peso, sueño, energía y molestias hace falta tu consentimiento para tratar datos de salud.</p>
          <p class="secundario peq">{TEXTO_CONSENTIMIENTO_SALUD}{suyo ? ' En FBE Esencial, «mi coach» es Pelayo Fernández Cidón (FBE), que responde de tus datos.' : ''}</p>
          <button class="btn btn-primario btn-grande" onClick={async () => { await api.darConsentimientos(['datos_salud']); recargarConsentimientos(); }}>Dar consentimiento</button>
        </div>
      </div>
    );
  }
  if (datos.cargando && !f) return <div class="contenido"><Siluetas forma="formulario" n={5} texto="Cargando el check-in" /></div>;
  if (!f) return <div class="contenido"><ErrorCaja error={datos.error} reintentar={datos.recargar} /></div>;

  const pesos = datos.datos.pesos;
  const ultimoPeso = pesos[0];
  const ultimasMedidas = datos.datos.medidas?.[0] || null;
  const yaEnviado = !!datos.datos.checkin;
  const set = (k) => (v) => { pistaHecha('checkin'); setF((x) => ({ ...x, [k]: v })); };
  // (v0.256) de 0 a 10: quien va por su cuenta, con la 109 y si esa semana no tiene ya molestias de las de antes (de 0 a 3)
  const escala10 = suyo && con109 && !(datos.datos.molestias || []).some((m) => m.valor == null);
  const intens10 = Object.fromEntries(Object.entries(dolor10).map(([z, v]) => [z, intensidadDe(v) ?? 0]));
  const queHacer = escala10 ? queHacerDolor(dolor10) : queHacerConMolestia(molestias);

  async function guardar(e) {
    e.preventDefault();
    if (datos.cargando) return; // aún se están cargando los datos de la semana elegida
    // Una respuesta escrita que no vale se dice (no se pierde en silencio)
    const malas = respuestasNoValidas(datos.datos.preguntas || [], resp);
    if (malas.length) {
      const q = malas[0];
      setError(`Revisa tu respuesta a «${q.texto}»: ${q.tipo === 'numero' ? 'tiene que ser un número de 0 a 999.999, con dos decimales como mucho' : 'escribe algo'}.`);
      return;
    }
    setError(null); setGuardando(true);
    try {
      // El peso y las medidas van con la fecha de hoy si es esta semana (o el lunes justo después de la semana);
      // si se rellena una semana anterior, con su domingo
      const fechaDato = lunes === estaSemana || sumarDias(lunes, 7) === hoyISO() ? hoyISO() : sumarDias(lunes, 6);
      // Las respuestas a sus preguntas; las de preguntas que ya no se le hacen se quedan como estaban
      const preguntas = datos.datos.preguntas || [];
      let enviar = f;
      if (preguntas.length) {
        const actuales = new Set(preguntas.map((q) => q.id));
        const otras = Object.fromEntries(Object.entries(datos.datos.checkin?.respuestas || {}).filter(([k]) => !actuales.has(k)));
        enviar = { ...f, respuestas: { ...otras, ...(limpiarRespuestas(preguntas, resp) || {}) } };
      }
      await api.guardarCheckin(atleta.id, lunes, enviar, ver('molestias') ? (escala10 ? dolor10 : molestias) : {}, null, { escala10 });
      // (nativas) el ánimo, a Salud del iPhone si lo ha activado en «Tu iPhone y tu reloj» (sin esperar: si falla, no pasa nada)
      if (f.animo && ver('descanso') && dentroDeLaApp()) import('../salud-nativa.js').then((m) => m.animoASalud(atleta.id, lunes, f.animo)).catch(() => {});
      borrarBorradorCheckin(atleta.id, lunes); setBorrador(null);
      if (peso && ver('peso')) await api.guardarPeso(atleta.id, fechaDato, peso);
      if (ver('medidas') && Object.values(medidas).some((v) => v != null)) await api.guardarMedidas(atleta.id, fechaDato, medidas);
      aviso(yaEnviado ? 'Check-in actualizado' : suyo ? 'Check-in enviado' : 'Check-in enviado a tu coach');
      setEnviado(yaEnviado ? 'actualizado' : 'enviado');
      vibrar('checkin');
      datos.recargar(true);
      checkinSemana.recargar(true);
    } catch (err) { setError(err.message); } finally { setGuardando(false); }
  }

  // ---------- v0.49: una pregunta por pantalla ----------
  // Cada paso: su título (el encabezado que recibe el foco), lo que se ve, y cómo se resume en la revisión. Los de una
  // sola respuesta pasan solos al siguiente (con un momento para ver lo elegido).
  const frase = (frases, v) => (v ? `${v}: ${frases[v - 1]}` : null);
  // (2/1/2027) FBE Equipo: el corto casi siempre y el completo una vez al mes. Ya enviado, se ve lo que mandó
  const corto = !suyo && !todo && cabeCorto(datos.datos.apartados) && (yaEnviado ? !esCompleto(datos.datos.checkin) : !tocaCompleto(datos.datos.recientes, lunes));
  const todosPasos = [
    ver('peso') && {
      id: 'peso', titulo: 'Tu peso de hoy', resumen: peso ? `${num(peso)} kg` : ultimoPeso ? `Sin apuntar (el último, ${num(ultimoPeso.kg)} kg)` : null,
      cuerpo: () => (
        <div class="campo">
          <label for="ck-peso">En ayunas, en kg</label>
          <Paso id="ck-peso" valor={peso ?? (ultimoPeso ? Number(ultimoPeso.kg) : null)} paso={0.1} min={25} max={350} dec={1} etiqueta="peso en kilos" alCambiar={setPeso} />
          {/* (tacto 203) la misma regla que en la sesión: arranca en tu último peso y va de 100 en 100 g */}
          <Regla variante="peso" valor={peso} base={ultimoPeso ? Number(ultimoPeso.kg) : 70} paso={0.1} min={25} max={350} dec={1} mayor={10} unidad="kg" etiqueta="Regla del peso: desliza para cambiar de 100 en 100 gramos" alCambiar={setPeso} />
          <span class="ayuda">
            {ultimoPeso ? `Último registro: ${num(ultimoPeso.kg)} kg el ${ultimoPeso.fecha.slice(8, 10)}/${ultimoPeso.fecha.slice(5, 7)}` : 'Aún no hay pesos registrados.'}
            {peso && ultimoPeso ? ` (${signo(peso - ultimoPeso.kg)} kg)` : ''}
            {!peso && ultimoPeso ? '. Toca − o + o escribe el de hoy para guardarlo.' : ''}
          </span>
        </div>
      ),
    },
    ver('descanso') && { id: 'sueno', titulo: '¿Cuánto duermes por noche?', auto: true, resumen: f.horas_sueno ? `${f.horas_sueno.replace('-', '–')} h` : null,
      cuerpo: (avanzar) => <>
        <OpcionesGrandes etiqueta="Horas de sueño" valor={f.horas_sueno ?? null} opciones={HORAS_SUENO.map((h) => [h, `${h.replace('-', '–')} h`])} alCambiar={(v, ev, t) => { set('horas_sueno')(v); avanzar(v, ev, t); }} />
        {deSalud?.puestos?.sueno && f.horas_sueno === deSalud.horas_sueno && <p class="ayuda checkin-salud sld-checkin"><DesdeSalud k="sueno_min" dias={deSalud.dias} lunes={lunes} /><span>De media, {Math.floor(deSalud.sueno_min / 60)} h {String(deSalud.sueno_min % 60).padStart(2, '0')} ({deSalud.puestos.sueno} {deSalud.puestos.sueno === 1 ? 'noche' : 'noches'}).</span></p>}
      </> },
    ver('descanso') && { id: 'energia', titulo: '¿Cómo vas de energía?', auto: true, resumen: frase(ESCALAS.energia, f.energia),
      cuerpo: (avanzar) => <OpcionesGrandes etiqueta="Energía (cansancio)" valor={f.energia ?? null} opciones={escala(ESCALAS.energia)} alCambiar={(v, ev, t) => { set('energia')(v); avanzar(v, ev, t); }} /> },
    ver('descanso') && { id: 'recuperacion', titulo: '¿Cómo te recuperas?', auto: true, resumen: frase(ESCALAS.recuperacion, f.recuperacion),
      cuerpo: (avanzar) => <OpcionesGrandes etiqueta="Recuperación" valor={f.recuperacion ?? null} opciones={escala(ESCALAS.recuperacion)} alCambiar={(v, ev, t) => { set('recuperacion')(v); avanzar(v, ev, t); }} /> },
    ver('descanso') && { id: 'motivacion', titulo: '¿Qué tal de motivación?', auto: true, resumen: frase(ESCALAS.motivacion, f.motivacion),
      cuerpo: (avanzar) => <OpcionesGrandes etiqueta="Motivación" valor={f.motivacion ?? null} opciones={escala(ESCALAS.motivacion)} alCambiar={(v, ev, t) => { set('motivacion')(v); avanzar(v, ev, t); }} /> },
    // (nativas, 14/12/2026) el ánimo de la semana; con la app de iPhone, si lo activa, va a Salud como estado de ánimo
    ver('descanso') && { id: 'animo', titulo: '¿Qué tal de ánimo?', auto: true, resumen: frase(ESCALAS.animo, f.animo),
      cuerpo: (avanzar) => <OpcionesGrandes etiqueta="Ánimo" valor={f.animo ?? null} opciones={escala(ESCALAS.animo)} alCambiar={(v, ev, t) => { set('animo')(v); avanzar(v, ev, t); }} /> },
    ver('molestias') && {
      id: 'molestias', titulo: '¿Te ha molestado algo?',
      resumen: (escala10 ? ZONAS_DOLOR.filter(([z]) => dolor10[z] > 0).map(([z, nombre]) => `${nombre} (${dolor10[z]} de 10)`)
        : ZONAS.filter(([z]) => molestias[z] > 0).map(([z, nombre]) => `${nombre} (${['', 'leve', 'moderada', 'grave'][molestias[z]]})`)).join(', ') || 'Sin molestias',
      cuerpo: () => (escala10 ? (
        <div class="pila">
          <MolestiasDolor valores={dolor10} alCambiar={setDolor10} />
          {queHacer ? <QueHacerMolestia m={queHacer} /> : <p class="peq secundario">Si un dolor es agudo o no mejora, para y consulta con tu médico o tu fisioterapeuta.</p>}
        </div>
      ) : (
        <div class="pila">
          <span class="peq secundario" id="ck-zonas">Toca las zonas donde hayas notado molestias esta semana.</span>
          <div class="zonas" role="group" aria-labelledby="ck-zonas">
            {ZONAS.map(([z, nombre]) => (
              <button type="button" key={z} aria-pressed={molestias[z] > 0 ? 'true' : 'false'}
                onClick={() => setMolestias((m) => ({ ...m, [z]: m[z] > 0 ? 0 : 1 }))}>{nombre}</button>
            ))}
          </div>
          {ZONAS.filter(([z]) => molestias[z] > 0).map(([z, nombre]) => (
            <div class="zona-intensidad" key={z}>
              <span class="peq" style="font-weight:600">{nombre}</span>
              <Segmentos clase="dolor" etiqueta={`Intensidad en ${nombre}`} valor={molestias[z]}
                alCambiar={(v) => setMolestias((m) => ({ ...m, [z]: v ?? 1 }))}
                opciones={ESCALAS.molestia.slice(1).map((t, i) => [i + 1, ['Leve', 'Moderada', 'Grave'][i], t])} />
            </div>
          ))}
          {suyo && queHacer ? <QueHacerMolestia m={queHacer} />
            : <p class="peq secundario">{suyo ? 'Si un dolor es agudo o no mejora, para y consulta con tu médico o tu fisioterapeuta.' : 'Si un dolor es agudo o no mejora, avisa a tu coach directamente.'}</p>}
        </div>
      )),
    },
    ver('alimentacion') && {
      id: 'adherencia', titulo: 'Alimentación',
      resumen: [['adherencia_desayuno', 'Desayuno'], ['adherencia_comida', 'Comida'], ['adherencia_merienda', 'Merienda'], ['adherencia_cena', 'Cena']].filter(([k]) => f[k]).map(([k, t]) => `${t} ${ESCALAS.adherencia[f[k] - 1]}`).join(', ') || null,
      cuerpo: () => (
        <div class="pila">
          <p class="peq secundario">¿Qué parte de cada comida seguiste según tu plan?</p>
          {[['adherencia_desayuno', 'Desayuno'], ['adherencia_comida', 'Comida'], ['adherencia_merienda', 'Merienda'], ['adherencia_cena', 'Cena']].map(([k, t]) => (
            <div class="campo" key={k}>
              <span class="etq">{t}</span>
              <Segmentos etiqueta={`Adherencia en ${t}`} valor={f[k] ?? null} alCambiar={set(k)} opciones={ESCALAS.adherencia.map((x, i) => [i + 1, x.replace(' %', '')])} />
            </div>
          ))}
        </div>
      ),
    },
    ver('alimentacion') && { id: 'saciedad', titulo: '¿Te has quedado con hambre?', auto: true, resumen: frase(ESCALAS.saciedad, f.saciedad),
      cuerpo: (avanzar) => <OpcionesGrandes etiqueta="Saciedad" valor={f.saciedad ?? null} opciones={escala(ESCALAS.saciedad)} alCambiar={(v, ev, t) => { set('saciedad')(v); avanzar(v, ev, t); }} /> },
    ver('alimentacion') && { id: 'satisfaccion', titulo: '¿Estás a gusto con la dieta?', auto: true, resumen: frase(ESCALAS.satisfaccion, f.satisfaccion_dieta),
      cuerpo: (avanzar) => <OpcionesGrandes etiqueta="Satisfacción con la dieta" valor={f.satisfaccion_dieta ?? null} opciones={escala(ESCALAS.satisfaccion)} alCambiar={(v, ev, t) => { set('satisfaccion_dieta')(v); avanzar(v, ev, t); }} /> },
    ver('medidas') && {
      id: 'medidas', titulo: 'Medidas', resumen: MEDIDAS.filter(([k]) => medidas[k] != null).map(([k, t]) => `${t} ${num(medidas[k])} cm`).join(', ') || (verMedidas ? 'Sin apuntar' : 'Esta semana no tocan'),
      cuerpo: () => (
        <div class="pila">
          <button type="button" class="btn-texto" onClick={() => setVerMedidas(!verMedidas)} aria-expanded={verMedidas}>
            <Icono n={verMedidas ? 'arriba' : 'abajo'} /> Medidas (cada 4 semanas)
          </button>
          {verMedidas && (
            <>
              <p class="peq secundario">Por la mañana, con la cinta ajustada sin apretar. {ultimasMedidas ? `Entre paréntesis, las del ${fmtCorta(ultimasMedidas.fecha)}.` : 'Si vas con prisa, basta con la cintura.'}</p>
              <div class="rejilla-campos">
                {MEDIDAS.map(([k, t]) => (
                  <div class="campo" key={k}>
                    <label for={`ck-${k}`}>{t} (cm){ultimasMedidas?.[k] != null && <span class="terciario"> (antes {num(ultimasMedidas[k])})</span>}</label>
                    <Paso id={`ck-${k}`} valor={medidas[k] ?? null} paso={0.5} min={10} max={250} dec={1} etiqueta={`${t} en centímetros`}
                      alCambiar={(v) => setMedidas((m) => ({ ...m, [k]: v ?? (ultimasMedidas?.[k] != null ? Number(ultimasMedidas[k]) : null) }))} />
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      ),
    },
    ver('reloj') && {
      id: 'reloj', titulo: 'Datos de reloj o app', resumen: [['pasos_media', 'pasos'], ['calorias_media', 'kcal'], ['fc_reposo', 'lpm'], ['hrv', 'ms de HRV']].filter(([k]) => f[k] != null).map(([k, u]) => `${num(f[k], 0)} ${u}`).join(', ') || 'Sin apuntar (son opcionales)',
      cuerpo: () => (
        <div class="pila">
          <button type="button" class="btn-texto" onClick={() => setVerOpcionales(!verOpcionales)} aria-expanded={verOpcionales}>
            <Icono n={verOpcionales ? 'arriba' : 'abajo'} /> Datos de reloj o app (opcionales)
          </button>
          {verOpcionales && (
            <div class="rejilla-campos">
              {[['pasos_media', 'Pasos al día (media)', 500, 0, 100000, 0], ['calorias_media', 'Calorías al día (media)', 50, 500, 8000, 0],
                ['fc_reposo', 'FC en reposo (lpm)', 1, 25, 150, 0], ['hrv', 'HRV (ms)', 1, 0, 300, 0]].map(([k, t, paso, min, max, dec]) => (
                <div class="campo" key={k}>
                  <label for={`ck-${k}`}>{t}</label>
                  <Paso id={`ck-${k}`} valor={f[k] ?? null} paso={paso} min={min} max={max} dec={dec} etiqueta={t} alCambiar={set(k)} />
                  {k === 'pasos_media' && pasosHabito && <span class="ayuda">Media de los {pasosHabito.dias} días que apuntaste en tus hábitos.</span>}
                  {k === 'pasos_media' && !pasosHabito && deSalud?.puestos?.pasos && f.pasos_media === deSalud.pasos_media && <span class="ayuda sld-checkin"><DesdeSalud k="pasos" dias={deSalud.dias} lunes={lunes} /><span>Media de {deSalud.puestos.pasos} {deSalud.puestos.pasos === 1 ? 'día' : 'días'}.</span></span>}
                  {(k === 'fc_reposo' || k === 'hrv') && deSalud?.puestos?.[k === 'fc_reposo' ? 'fc' : 'hrv'] && f[k] === deSalud[k] && <span class="ayuda sld-checkin"><DesdeSalud k={k} dias={deSalud.dias} lunes={lunes} /><span>Media de la semana.</span></span>}
                  {k === 'calorias_media' && kcalNutricion && <span class="ayuda">Media de los {kcalNutricion.dias} días completos que apuntaste en tu nutrición.</span>}
                </div>
              ))}
            </div>
          )}
        </div>
      ),
    },
    // Las preguntas de su coach, una a una (las de escala y las de sí o no también pasan solas)
    ...(datos.datos.preguntas || []).map((q) => ({
      id: `p-${q.id}`, titulo: q.texto, deCoach: true, auto: q.tipo === 'escala' || q.tipo === 'si_no',
      resumen: resp[q.id] === true ? 'Sí' : resp[q.id] === false ? 'No' : resp[q.id] != null && resp[q.id] !== '' ? `${resp[q.id]}${q.tipo === 'numero' && q.unidad ? ` ${q.unidad}` : ''}` : null,
      cuerpo: (avanzar) => <RespuestaPregunta p={q} valor={resp[q.id]} alCambiar={(v, ev) => { setResp((r) => ({ ...r, [q.id]: v })); if (q.tipo === 'escala' || q.tipo === 'si_no') avanzar(v, ev); }} />,
    })),
    {
      id: 'notas', titulo: suyo ? 'Algo más de tu semana' : 'Algo más para tu coach', resumen: f.notas?.trim() ? (f.notas.trim().length > 90 ? `${f.notas.trim().slice(0, 88)}…` : f.notas.trim()) : null,
      cuerpo: () => <div class="campo"><label for="ck-notas" class="sr">{suyo ? 'Algo más de tu semana' : 'Algo más para tu coach'}</label><textarea id="ck-notas" class="area" value={f.notas || ''} onInput={(e) => set('notas')(e.currentTarget.value)} placeholder="Viajes, cambios de horario, cómo te has sentido…" /></div>,
    },
  ].filter(Boolean);
  const pasos = corto ? todosPasos.filter((x) => esPasoCorto(x.id)) : todosPasos;
  const total = pasos.length;
  const enRevision = paso >= total;
  const actual = enRevision ? null : pasos[Math.max(0, paso)];
  // Ir a un paso (o al repaso, con total); desde el repaso, «Volver al repaso» en lugar de «Siguiente»
  function ir(n, desde = false) {
    clearTimeout(temporizador.current);
    const destino = Math.max(0, Math.min(n, total));
    if (destino >= total) setDesdeRepaso(false); else if (desde) setDesdeRepaso(true);
    if (destino !== paso) { enfocar.current = true; setPaso(destino); setError(null); setAnuncioRespuesta(''); }
  }
  // Al elegir una respuesta de una sola opción, al siguiente paso (o al repaso) un momento después; quitarla lo para.
  // Con el teclado o un lector de pantalla (un clic sin puntero: ev.detail === 0) no se avanza solo: se dice lo
  // elegido y se sigue con «Siguiente», para no mover el foco por sorpresa.
  const avanzarSolo = (v, ev, texto) => {
    clearTimeout(temporizador.current);
    if (v == null) { setAnuncioRespuesta('Respuesta quitada'); return; }
    setAnuncioRespuesta(`Elegido: ${texto || (v === true ? 'Sí' : v === false ? 'No' : String(v))}`);
    if (ev && ev.detail === 0) return;
    const a = paso;
    temporizador.current = setTimeout(() => ir(desdeRepaso ? total : a + 1), 420);
  };
  const anuncio = enRevision ? 'Repaso de tus respuestas antes de enviarlas' : `Pregunta ${paso + 1} de ${total}: ${actual.titulo}`;

  return (
    <div class="contenido">
    <form class="en-linea" onSubmit={(e) => { if (!enRevision) { e.preventDefault(); ir(paso + 1); return; } guardar(e); }}>
      <CabeceraGrande>
        <div class="titulo">
          <h1>Check-in semanal</h1>
          <div class="sub">Semana del {rangoSemana(lunes)}{yaEnviado ? ', enviado' : ''}</div>
        </div>
        <button type="button" class="btn btn-peq" onClick={() => setLunes(lunes === estaSemana ? sumarDias(estaSemana, -7) : estaSemana)}>
          {lunes === estaSemana ? 'Semana pasada' : 'Esta semana'}
        </button>
      </CabeceraGrande>
      <Pista id="checkin" icono="checkin">Un minuto a la semana. No hace falta rellenarlo todo.</Pista>
      {corto && (
        <p class="peq secundario ck-corto">{yaEnviado ? 'Enviaste el corto. Si quieres contar más, sigue con el completo.' : 'Esta semana, el corto: energía, recuperación y molestias.'}{' '}
          <button type="button" class="btn-texto mini" onClick={() => { const n = yaEnviado ? 0 : paso; setTodo(true); setPaso(n); }}>Hacer el completo</button></p>
      )}
      {/* (alta, 50) quien va por su cuenta: para qué es su check-in (nadie lo contesta uno a uno) */}
      {suyo && !yaEnviado && <p class="peq secundario alta-checkin">Tu check-in queda en tu progreso: así ves cómo duermes, cómo llegas y cómo vas de una semana a otra. Pelayo no lo contesta uno a uno; {escala10 ? 'si marcas una molestia de 3 o más sobre 10' : 'si marcas una molestia moderada o grave'}, le sale como aviso.</p>}
      {/* (054) su semana de un vistazo, para que conteste con los datos delante */}
      {!yaEnviado && lineasSemanaCheckin(resumen).length > 0 && (
        <section class="panel panel-pad ck-vistazo" aria-label="Tu semana de un vistazo">
          <span class="mini terciario">Tu semana de un vistazo</span>
          {/* (orden 978) una fila de cifras grandes sin caja (eran cuatro fichas grises con icono); la frase entera, para el lector de pantalla */}
          <ul class="ck-vistazo-lista">{lineasSemanaCheckin(resumen).map((t) => {
            const c = cifraVistazo(t);
            return c
              ? <li key={t} class="ck-vc"><span class="sr">{t}</span><span aria-hidden="true"><span class="ck-vc-n">{c.v}</span>{c.u && <span class="ck-vc-u">{c.u}</span>}</span><span class="ck-vc-pie" aria-hidden="true">{c.pie}</span></li>
              : <li key={t} class="peq ck-vc-frase">{t}</li>;
          })}</ul>
        </section>
      )}
      {/* (054) lo que dejó a medias en este móvil */}
      {borrador && !yaEnviado && <p class="peq secundario ck-borrador" role="status"><Icono n="guardar" /> Hemos recuperado lo que dejaste a medias. {' '}<button type="button" class="btn-texto mini" onClick={() => { borrarBorradorCheckin(atleta.id, lunes); setBorrador(null); datos.recargar(true); }}>Empezar de cero</button></p>}
      {/* (054) una semana igual que la anterior: las escalas y los números, copiados de un toque (el peso y las notas, no) */}
      {!yaEnviado && !corto && !copiado && paso === 0 && respuestasSemanaPasada(datos.datos.anterior) && (
        <p class="peq secundario ck-borrador"><button type="button" class="btn btn-peq" onClick={() => { const a = respuestasSemanaPasada(datos.datos.anterior); setF((x) => ({ ...a, ...Object.fromEntries(Object.entries(x || {}).filter(([, v]) => v != null && v !== '')) })); setCopiado(true); aviso('Copiadas las respuestas de la semana pasada; cambia lo que sea distinto'); ir(total); }}><Icono n="duplicar" /> Igual que la semana pasada</button></p>
      )}

      {/* (IA del iPhone, tercera tanda) contarlo hablando: rellena lo dicho y lleva al repaso */}
      {!yaEnviado && paso === 0 && pluginNativo('FbeApp')?.iaResponder && (
        <CheckinHablado campos={[...(ver('descanso') ? ['energia', 'recuperacion', 'motivacion'] : []), ...(ver('alimentacion') ? ['saciedad', 'satisfaccion_dieta'] : [])]}
          conSueno={!!ver('descanso')} conPeso={!!ver('peso')} conMolestias={!!ver('molestias')}
          alRellenar={(res, { dolor }) => {
            setF((x) => ({ ...(x || {}), ...res.f, notas: res.f.notas ? (x?.notas?.trim() ? `${x.notas.trimEnd()}\n${res.f.notas}` : res.f.notas) : x?.notas }));
            if (res.peso != null) setPeso(res.peso);
            const n = res.rellenas.length;
            // (2/1/2027) si ha contado más de lo que pregunta el corto (el sueño, la motivación, su peso), el completo, para repasarlo
            const mas = corto && (res.peso != null || Object.entries(res.f).some(([k, v]) => v != null && v !== '' && !['energia', 'recuperacion', 'notas'].includes(k)));
            aviso(`Rellenado con lo que has dicho (${n} ${n === 1 ? 'respuesta' : 'respuestas'}): repásalo y envíalo.${dolor ? ' Has hablado de una molestia: márcala en su pregunta.' : ''}`);
            if (mas) { setTodo(true); enfocar.current = true; setPaso(todosPasos.length); } else ir(total);
          }} />
      )}
      <div class="ck-progreso">
        <div class="separa">
          <span class="peq secundario num" aria-hidden="true">{enRevision ? 'Repaso' : `${paso + 1} de ${total}`}</span>
          {!enRevision && <button type="button" class="btn-texto mini" onClick={() => ir(total)}>Ir al repaso</button>}
        </div>
        <div class="ck-barra" style={{ '--pasos': total }} role="progressbar" aria-label="Progreso del check-in" aria-valuemin="0" aria-valuemax={total} aria-valuenow={Math.min(paso + 1, total)}
          aria-valuetext={enRevision ? 'Repaso de las respuestas' : `${paso + 1} de ${total}`}>
          <span style={{ width: `${(Math.min(paso + 1, total) / total) * 100}%`, '--verde': `${enRevision ? 100 : (paso / (paso + 1)) * 100}%` }} />
        </div>
        <p class="sr" aria-live="polite">{anuncio}</p>
        <p class="sr" aria-live="polite">{anuncioRespuesta}</p>
      </div>

      {enviado && (
        <div class="ck-enviado" role="status">
          <span class="ck-enviado-ico" aria-hidden="true"><Icono n="hecho" /></span>
          <span class="pila-xs"><strong>{enviado === 'actualizado' ? 'Check-in actualizado' : suyo ? '¡Check-in enviado!' : '¡Enviado a tu coach!'}</strong><span class="peq secundario">{suyo ? 'Abajo tienes lo que la app hace con él.' : 'Lo revisa y te contesta aquí abajo si hace falta.'}</span></span>
          {/* (diseño, tanda 45) el check-in vuela hasta el lobo de tu coach */}
          <span class="ck-enviado-vuelo" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M21 3 10.5 13.5M21 3l-6.5 18-4-7.5L3 9.5z" /></svg></span>
          <span class="ck-enviado-lobo" aria-hidden="true"><svg viewBox={LOBO_CAJA}><path fill-rule="evenodd" d={loboD()} /></svg></span>
        </div>
      )}
      {/* (filosofía) recién enviado: si ha contado poco sueño o pocas ganas, la guía que viene a cuento */}
      {enviado && ocasionesDeCheckin(f).map((o) => <GuiaSugerida key={o} ocasion={o} />)}

      {!enRevision ? (
        <section class="ck-paso panel panel-pad pila" key={actual.id} aria-labelledby="ck-titulo">
          {hayImagen(imagenPasoCheckin(actual.id)) && <FranjaPaso id={imagenPasoCheckin(actual.id)} sentido={sentido} />}
          {actual.deCoach && <span class="mini terciario ck-de-coach"><Icono n="mensaje" /> {suyo ? 'Pregunta de Pelayo' : 'Pregunta de tu coach'}</span>}
          <h2 id="ck-titulo" tabIndex={-1} ref={tituloRef}>{actual.titulo}</h2>
          {/* (personalización 3, tanda 6) lo que contestó la semana pasada, para preguntarle cómo sigue */}
          <SeguimientoCheckin id={actual.id} anterior={datos.datos?.anterior} molestias={datos.datos?.molestiasAnterior || []} />
          {actual.cuerpo(avanzarSolo)}
        </section>
      ) : (
        <section class="ck-paso pila" key="revision" aria-labelledby="ck-titulo">
          {hayImagen(imagenPasoCheckin(null, { revision: true, enviado: yaEnviado })) && <Imagen id={imagenPasoCheckin(null, { revision: true, enviado: yaEnviado })} clase="ck-ilu ck-ilu-suelta" tamanos="(min-width: 720px) 640px, 100vw" />}
          <h2 id="ck-titulo" tabIndex={-1} ref={tituloRef}>{yaEnviado ? 'Tus respuestas' : 'Repasa y envía'}</h2>
          <div class="panel">
            <ul class="lista ck-repaso">
              {pasos.map((x, i) => (
                <li key={x.id}>
                  {/* (accesibilidad, axe 4.14) su nombre es lo que se ve (la pregunta y la respuesta) y, al final, «Cambiar» */}
                  <button type="button" class="ck-repaso-fila" onClick={() => ir(i, true)}>
                    <span class="pila-xs"><span class="peq secundario">{x.titulo}</span>{' '}<span class={x.resumen ? 'ck-resp' : 'ck-resp terciario'}>{x.resumen || 'Sin contestar'}</span></span>
                    <Icono n="editar" /><span class="sr">. Cambiar</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
      {error && <div class="error" role="alert">{error}</div>}

      <div class="ck-nav">
        {enRevision ? (
          <button class="btn btn-primario btn-grande btn-ancho" disabled={guardando || datos.cargando}>{guardando ? 'Enviando…' : yaEnviado ? 'Actualizar check-in' : suyo ? 'Enviar' : 'Enviar a tu coach'}</button>
        ) : (
          <>
            <button type="button" class="btn btn-grande" disabled={paso === 0} onClick={() => ir(paso - 1)}><Icono n="atras" /> Atrás</button>
            {desdeRepaso
              ? <button type="button" class="btn btn-primario btn-grande" onClick={() => ir(total)}>Volver al repaso</button>
              : <button type="button" class="btn btn-primario btn-grande" onClick={() => ir(paso + 1)}>{paso === total - 1 ? 'Repasar' : 'Siguiente'} <Icono n="derecha" /></button>}
          </>
        )}
      </div>
    </form>
      {/* (sin coach, 16 y 17) quien va por su cuenta: qué pasa ahora con su check-in y, con una molestia, qué hacer */}
      {yaEnviado && suyo && (
        <section class="seccion sinco-tras" aria-labelledby="sinco-tras-t">
          <div class="seccion-cab"><h2 id="sinco-tras-t">Qué pasa ahora con tu check-in</h2></div>
          <Arte id="esencial-checkin-enviado" />
          <div class="panel"><ul class="lista">
            {trasElCheckin(escala10 ? { f, molestias: intens10, valores: dolor10 } : { f, molestias }).map((l) => <li key={l.id} class="panel-pad fila-icono peq" data-linea={l.id}><Icono n={l.icono} /><span>{l.texto}</span></li>)}
          </ul></div>
          <CheckinResponde f={f} />
          {queHacer && <QueHacerMolestia m={queHacer} />}
        </section>
      )}
      {yaEnviado && !suyo && (
        <section class="seccion">
          <div class="seccion-cab"><h2>Comentarios con tu coach</h2>{datos.datos.checkin.revisado_en && <span class="chip ok"><Icono n="hecho" />Revisado</span>}</div>
          <div class="panel panel-pad">
            <Hilo atletaId={atleta.id} checkinId={datos.datos.checkin.id} alLeer={releer} vacio="Tu coach revisa tu check-in y te contesta aquí si hace falta." />
          </div>
        </section>
      )}
    </div>
  );
}
