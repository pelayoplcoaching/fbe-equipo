// (FBE Esencial en el App Store, 15/12/2026) La pantalla de los planes en la app de iPhone: el nivel (Entrenamiento, o
// Entrenamiento y nutrición), mensual o anual con el precio de Apple, «Suscribirme», «Restaurar compras» y lo que Apple
// pide que se diga (norma 3.1.2: qué se compra, cuánto, cada cuánto se renueva, cómo se cancela, condiciones y privacidad).
// Decisiones de Pelayo (15/12): se compra desde el 3/1 y cada uno empieza el lunes siguiente; precio normal; sin prueba
// gratis. Los textos de los niveles son los de su página de FBE Esencial. Va en su trozo (solo en la app de iPhone).
import { useEffect, useState } from 'preact/hooks';
import { useApp, Icono, Hoja, Cargando } from './comunes.jsx';
import { vibrar } from './hapticos.js';
import { planes, comprar, sincronizar, compraAbiertaAhora, planDeTienda, olvidarTienda, escucharTienda } from './esencial-compra.js';
import { TextoPrivacidad } from './Acceso.jsx';
import { TEXTO_CONSENTIMIENTO_SALUD } from '../legal-version.js';
import { guardarActivacionPendiente } from './App.jsx';
import { lunesDeInicio } from '../logica/compras-apple.js';
import { fechaMadrid } from '../logica/fechas.js';
import { fechaLarga } from '../logica/esencial-alta.js';
import { NOMBRE_NIVEL, nombrePlan, diaMes, cambioInmediato, suscripcionVigente, URL_PAGO_APPLE } from '../logica/suscripcion-apple.js';
import { leerLlegada, llegadaPendiente, resumenPlan } from '../logica/esencial-llegada.js';
import { OBJETIVOS, nombre as nombreDe } from '../logica/cuestionario.js';

export const URL_CONDICIONES_APPLE = 'https://www.apple.com/legal/internet-services/itunes/dev/stdeula/';
const NIVELES = [
  ['entrenamiento', 'Entrenamiento', ['Plantilla según tu objetivo, tus días, tu material y tu nivel', 'Cada semana, la siguiente, con mis reglas de progresión y los cuatro frenos', 'Tu progreso y tus récords, la comunidad, las guías y las respuestas a las dudas frecuentes']],
  ['nutricion', 'Entrenamiento y nutrición', ['Todo lo de Entrenamiento', 'Plan de nutrición con ajuste cada semana', 'Menú semanal con las recetas del recetario']],
];
// (tanda de la noche del 15 al 16/12; textos aprobados por Pelayo el 16/12 a las 07:13) La app por dentro, encima de los planes: tres capturas de la demo (sin datos de nadie;
// las mismas de la ficha de instalar, web/instalar/)
const CAPTURAS = [['esencial-hoy.webp', 'Hoy'], ['esencial-sesion.webp', 'La sesión'], ['esencial-progreso.webp', 'Tu progreso']];
// (La llegada a FBE Esencial, 16/12/2026) los objetivos con los que «Entrenamiento y nutrición» le encaja especialmente
const CON_NUTRICION = ['perder_grasa', 'musculo'];
const moneda = (importe, cod) => { try { return new Intl.NumberFormat('es-ES', { style: 'currency', currency: cod || 'EUR' }).format(importe); } catch { return `${Math.round(importe)} €`; } };

// cuentaId: la de quien compra (va dentro de la compra); vuelta: su suscripción terminó; consentir: pedir la privacidad
// (y, si quiere, la salud) antes de comprar; alComprado(): ya tiene FBE Esencial; alCodigo: «Tengo un código de invitación»
// (tanda de la noche del 15 al 16/12) cambio: { actual, nivel, periodo }: quien ya está suscrito cambia de plan (añadir la
// nutrición o pasarse al anual), con el que se le ofrece ya elegido; alComprado(texto) le dice cómo ha quedado
export function PlanesEsencial({ cuentaId, vuelta = false, consentir = false, alComprado, alCodigo = null, alSalir = null, cambio = null }) {
  const { backend } = useApp();
  const [lista, setLista] = useState(null);
  const [abierta, setAbierta] = useState(null);
  // (16/12/2026, comprar desde la tienda) el plan que tocó en la página de la app en el App Store, ya elegido
  const [deTienda] = useState(() => (cambio ? null : planDeTienda()));
  const [nivel, setNivel] = useState(cambio?.nivel || deTienda?.nivel || 'entrenamiento');
  const [periodo, setPeriodo] = useState(cambio?.periodo || deTienda?.periodo || 'mensual');
  const actual = cambio?.actual || null;
  // (el lunes en que empezaría: el mismo que le pondrá el servidor al comprar)
  const inicio = cambio ? null : lunesDeInicio(fechaMadrid());
  const [ocupado, setOcupado] = useState(null);   // 'comprar' | 'restaurar'
  const [aviso, setAviso] = useState(null);       // { texto, tipo }
  const [privacidad, setPrivacidad] = useState(false);
  const [salud, setSalud] = useState(false);
  const [verPrivacidad, setVerPrivacidad] = useState(false);
  // (La llegada a FBE Esencial, 16/12/2026) el plan que vio antes de crear la cuenta, arriba («Tu plan: …»)
  const [tuPlan] = useState(() => { if (cambio || vuelta) return null; const x = leerLlegada(); return llegadaPendiente(x) ? x : null; });
  const objetivo = tuPlan?.respuestas?.objetivos?.[0] || null;
  const cargar = () => { setLista(null); planes().then(setLista).catch(() => setLista([])); };
  useEffect(() => { cargar(); compraAbiertaAhora().then(setAbierta).catch(() => setAbierta(false)); }, []);
  // (comprar desde la tienda) el iPhone guarda el aviso hasta que alguien lo escucha: llega al abrir esta pantalla (o con ella
  // abierta, si se toca otro plan en la tienda) y deja ese plan elegido
  useEffect(() => {
    if (cambio) return undefined;
    escucharTienda();
    const elegir = () => { const t = planDeTienda(); if (t) { setNivel(t.nivel); setPeriodo(t.periodo); } };
    window.addEventListener('fbe-compra-tienda', elegir);
    return () => window.removeEventListener('fbe-compra-tienda', elegir);
  }, []);

  const elegido = (lista || []).find((p) => p.nivel === nivel && p.periodo === periodo) || null;
  const mensual = (lista || []).find((p) => p.nivel === nivel && p.periodo === 'mensual');
  const anual = (lista || []).find((p) => p.nivel === nivel && p.periodo === 'anual');
  const ahorro = mensual && anual && mensual.importe * 12 - anual.importe > 0.5 ? moneda(mensual.importe * 12 - anual.importe, anual.moneda) : null;
  const elQueTiene = !!actual && actual.nivel === nivel && actual.periodo === periodo;
  const inmediato = cambioInmediato(actual, nivel);

  async function suscribirme() {
    if (!elegido || ocupado || elQueTiene) return;
    if (consentir && !privacidad) { setAviso({ tipo: 'error', texto: 'Para seguir tienes que aceptar la política de privacidad.' }); return; }
    vibrar('toque'); setAviso(null); setOcupado('comprar');
    if (consentir) guardarActivacionPendiente({ privacidad: true, salud });
    try {
      const r = await comprar(backend, elegido.id, cuentaId);
      if (r.estado === 'hecha' && r.acceso) {
        vibrar('hecho');
        olvidarTienda();
        alComprado?.(cambio ? (inmediato ? `Listo: ya tienes ${NOMBRE_NIVEL[nivel]}` : `Hecho: el plan ${periodo === 'anual' ? 'anual' : 'mensual'} empieza en tu próxima renovación`) : undefined);
        return;
      }
      if (r.estado === 'hecha') setAviso({ tipo: 'aviso', texto: 'La compra está hecha, pero aún no hemos podido activar tu cuenta. Toca «Restaurar compras» o vuelve a abrir la app en un momento.' });
      else if (r.estado === 'pendiente') setAviso({ tipo: 'aviso', texto: 'Tu compra está pendiente de aprobación (por ejemplo, en «En familia»). Cuando se apruebe, tu cuenta se activará sola.' });
      else if (r.estado === 'error') setAviso({ tipo: 'error', texto: 'No se ha podido completar la compra. Inténtalo de nuevo.' });
    } finally { setOcupado(null); }
  }
  async function restaurar() {
    if (ocupado) return;
    vibrar('toque'); setAviso(null); setOcupado('restaurar');
    if (consentir && privacidad) guardarActivacionPendiente({ privacidad: true, salud });
    try {
      const r = await sincronizar(backend, { restaurar: true });
      if (r?.acceso) { vibrar('hecho'); alComprado?.(); return; }
      setAviso({ tipo: 'aviso', texto: r?.ajena ? 'Esa suscripción se compró con otra cuenta de FBE Equipo: entra con aquella.' : 'No hay ninguna suscripción activa con esta cuenta de Apple.' });
    } finally { setOcupado(null); }
  }

  return (
    <section class="pila esc-planes" aria-labelledby="esc-tit">
      <div class="pila-s">
        <h1 id="esc-tit">{vuelta ? 'Tu suscripción ha terminado' : 'FBE Esencial'}</h1>
        <p class="lema">{actual ? `Ahora tienes ${nombrePlan(actual)}.` : vuelta ? 'Vuelve cuando quieras: tu historial te espera.' : 'Entrena por tu cuenta, con mis reglas de progresión.'}</p>
        {tuPlan && <p class="lle-tu-plan esc-tu-plan"><span class="lle-tu-plan-i"><Icono n="estrella" width="16" height="16" /></span> <span><span class="peq secundario">Tu plan</span> <strong>{resumenPlan(tuPlan)}</strong>{inicio && <span class="peq secundario"> · empiezas el {fechaLarga(inicio)}</span>}</span></p>}
      </div>
      {!cambio && (
        <div class="esc-capturas" role="group" aria-label="La app por dentro">
          {CAPTURAS.map(([f, t]) => (
            <figure class="esc-captura" key={f}>
              <img src={`instalar/${f}`} alt={`La app por dentro: ${t}`} width="780" height="1688" decoding="async" />
              <figcaption class="mini terciario">{t}</figcaption>
            </figure>
          ))}
        </div>
      )}
      {lista == null ? <Cargando texto="Cargando los planes" /> : !lista.length ? (
        <div class="nota pila-s" role="alert">
          <span>Ahora no se pueden cargar los planes. Comprueba la conexión e inténtalo de nuevo.</span>
          <button type="button" class="btn btn-peq" onClick={cargar}>Reintentar</button>
        </div>
      ) : (
        <>
          <div class="esc-niveles" role="radiogroup" aria-label="Nivel">
            {NIVELES.map(([k, titulo, puntos]) => (
              <button key={k} type="button" role="radio" aria-checked={nivel === k ? 'true' : 'false'} class={`esc-nivel${nivel === k ? ' esc-elegido' : ''}`} onClick={() => { vibrar('toque'); setNivel(k); }}>
                <span class="esc-nivel-t">{nivel === k ? <Icono n="hecho" /> : <i class="esc-punto" aria-hidden="true" />} {titulo}</span>
                <ul class="esc-puntos">{puntos.map((p) => <li key={p}>{p}</li>)}</ul>
                {k === 'nutricion' && CON_NUTRICION.includes(objetivo) && <span class="chip morado mini esc-encaja">Encaja con tu objetivo: {nombreDe(OBJETIVOS, objetivo).toLowerCase()}</span>}
              </button>
            ))}
          </div>
          <div class="esc-periodo" role="radiogroup" aria-label="Cada cuánto se paga">
            {[['mensual', 'Mensual'], ['anual', 'Anual']].map(([k, t]) => (
              <button key={k} type="button" role="radio" aria-checked={periodo === k ? 'true' : 'false'} class={periodo === k ? 'esc-elegido' : ''} onClick={() => { vibrar('toque'); setPeriodo(k); }}>
                {t}{k === 'anual' && ahorro ? <span class="mini"> · ahorras {ahorro}</span> : null}
              </button>
            ))}
          </div>
          {elegido && <p class="esc-precio"><b class="num">{elegido.precio}</b> {periodo === 'anual' ? 'al año' : 'al mes'}</p>}
          {consentir && (
            <div class="pila-s">
              <label class="casilla">
                <input type="checkbox" checked={privacidad} onChange={(e) => setPrivacidad(e.currentTarget.checked)} />
                <span>He leído y acepto la <button type="button" class="btn-texto" style="padding:0;min-height:0" onClick={() => setVerPrivacidad(true)}>política de privacidad</button>.</span>
              </label>
              <label class="casilla">
                <input type="checkbox" checked={salud} onChange={(e) => setSalud(e.currentTarget.checked)} />
                <span>{TEXTO_CONSENTIMIENTO_SALUD} <span class="terciario">En FBE Esencial lo necesitas: sin él, la app no puede usar las preguntas de salud de tu cuestionario para prepararte el plan.</span></span>
              </label>
            </div>
          )}
          {aviso && <p class={`nota${aviso.tipo === 'error' ? ' error' : ''}`} role="alert">{aviso.texto}</p>}
          {abierta === false && !cambio ? (
            <p class="nota" role="status">FBE Esencial se abre el 3 de enero.</p>
          ) : (
            <button type="button" class="btn btn-primario btn-grande" disabled={!elegido || !!ocupado || (abierta == null && !cambio) || elQueTiene} onClick={suscribirme}>
              {ocupado === 'comprar' ? 'Un momento…' : cambio ? 'Cambiar a este plan' : 'Suscribirme'}
            </button>
          )}
          {cambio && (
            <p class="nota esc-cambio" role="status">
              {elQueTiene ? 'Es el plan que ya tienes.'
                : inmediato ? 'El cambio es inmediato y Apple te devuelve la parte que no has usado del plan de ahora.'
                  : `El cambio se hace en tu próxima renovación${actual?.hasta ? `, el ${diaMes(actual.hasta)}` : ''}. Hasta entonces sigues con tu plan de ahora.`}
            </p>
          )}
          {!cambio && !vuelta && inicio && (
            <section class="esc-pasos" aria-labelledby="esc-pasos-t">
              <h2 id="esc-pasos-t" class="esc-pasos-t">Qué pasa al suscribirte</h2>
              <ol class="esc-pasos-l">
                {tuPlan ? <>
                  <li><strong>Tus preguntas de salud.</strong> Un minuto: lo demás ya lo has contestado.</li>
                  <li><strong>Tu rutina.</strong> La de tu plan sale la primera.</li>
                </> : <>
                  <li><strong>Tu cuestionario.</strong> Unos minutos: tu experiencia, tus días, dónde entrenas y unas preguntas de salud.</li>
                  <li><strong>Tu plan.</strong> Con tus respuestas, la app te lo prepara.</li>
                </>}
                <li><strong>Empiezas el {fechaLarga(inicio)}.</strong> Cada semana, la app te prepara la siguiente con lo que apuntas.</li>
              </ol>
            </section>
          )}
          <p class="mini terciario esc-letra">
            {inicio ? `Empiezas el ${fechaLarga(inicio)}. ` : ''}La suscripción se renueva sola cada {periodo === 'anual' ? 'año' : 'mes'} al mismo precio y se cobra en tu cuenta de Apple al confirmar la compra.
            Puedes cancelarla cuando quieras en los ajustes de tu cuenta de Apple, al menos 24 horas antes de que se renueve: sigues dentro hasta el final del periodo pagado.
          </p>
          <p class="mini esc-enlaces">
            <a href={URL_CONDICIONES_APPLE} target="_blank" rel="noopener noreferrer">Condiciones de uso</a>
            <button type="button" class="btn-texto" onClick={() => setVerPrivacidad(true)}>Política de privacidad</button>
          </p>
        </>
      )}
      {!cambio && <span class="fila-envolver esc-mas">
        <button type="button" class="btn-texto" disabled={!!ocupado} onClick={restaurar}>{ocupado === 'restaurar' ? 'Buscando…' : 'Restaurar compras'}</button>
        {alCodigo && <button type="button" class="btn-texto" onClick={alCodigo}>Tengo un código de invitación</button>}
        {alSalir && <button type="button" class="btn-texto" onClick={alSalir}><Icono n="salir" /> Cerrar sesión</button>}
      </span>}
      {verPrivacidad && <Hoja titulo="Política de privacidad" alCerrar={() => setVerPrivacidad(false)}><TextoPrivacidad /></Hoja>}
    </section>
  );
}

// Quien compró con Apple y su suscripción terminó (su ficha pasó a baja): el aviso de Hoy, con «Volver a FBE Esencial»
// (tanda de la noche del 15 al 16/12) Si terminó porque Apple no consigue cobrar (después de los 16 días de gracia), no es
// «volver a comprar» (seguiría suscrito): es revisar su forma de pago, y en cuanto Apple cobre, vuelve a tener su plan
export function VolverEsencial() {
  const { backend, recargar, api } = useApp();
  const [abierta, setAbierta] = useState(false);
  const [cobro, setCobro] = useState(false);
  useEffect(() => { Promise.resolve(api?.misSuscripcionesApple?.()).then((f) => setCobro(suscripcionVigente(f || [])?.estado === 'reintentando')).catch(() => {}); }, []);
  if (cobro) {
    return (
      <div class="nota-coach esc-vuelta" data-suscripcion="reintento"><Icono n="alerta" /><div class="pila-s">
        <span>No se ha podido cobrar tu suscripción a FBE Esencial. Revisa tu forma de pago en tu cuenta de Apple: en cuanto se cobre, vuelves a tener tu plan.</span>
        <a class="btn btn-peq btn-primario esc-volver" href={URL_PAGO_APPLE} target="_blank" rel="noopener">Revisar mi pago en Apple</a>
      </div></div>
    );
  }
  return (
    <>
      <div class="nota-coach esc-vuelta"><Icono n="alerta" /><div class="pila-s">
        <span>Tu suscripción a FBE Esencial ha terminado: puedes ver tu historial y descargar tus datos desde Perfil, pero ya no se guarda nada nuevo.</span>
        <button type="button" class="btn btn-peq btn-primario esc-volver" onClick={() => { vibrar('toque'); setAbierta(true); }}>Volver a FBE Esencial</button>
      </div></div>
      {abierta && (
        <Hoja titulo="FBE Esencial" alCerrar={() => setAbierta(false)}>
          <PlanesEsencial cuentaId={backend.auth.sesion()?.user?.id} vuelta alComprado={() => { setAbierta(false); recargar?.(); }} />
        </Hoja>
      )}
    </>
  );
}
