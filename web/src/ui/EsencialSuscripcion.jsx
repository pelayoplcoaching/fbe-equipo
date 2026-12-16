// (FBE Esencial en el App Store, tanda de la noche del 15 al 16/12/2026) La suscripción de Apple de cada uno, en la app de
// iPhone: «Tu suscripción» en Ajustes (qué plan tiene, hasta cuándo, y añadir la nutrición o pasarse al anual), la tarjeta de
// Hoy (si falla el cobro, si quitó la renovación, y las dos ofertas, una vez cada una) y la hoja para cambiar de plan (la
// pantalla de los planes con el elegido ya marcado; el cambio lo hace Apple). Lo que se decide, en logica/suscripcion-apple.js.
// Va en su trozo: solo lo descarga quien compró FBE Esencial con Apple en la app de iPhone.
// Textos aprobados por Pelayo el 16/12/2026 a las 07:13 («Visto bueno a todo»; doc del proyecto claude/tanda-esencial-noche.md).
import { useEffect, useState } from 'preact/hooks';
import { useApp, Icono, Hoja, GrupoIos, FilaIos, Cargando } from './comunes.jsx';
import { vibrar } from './hapticos.js';
import { gestionar, sincronizar, planes } from './esencial-compra.js';
import { perezoso } from './perezoso.jsx';
import { suscripcionVigente, resumenSuscripcion, ofertasSuscripcion, tarjetaSuscripcion, ahorroAnual, NOMBRE_NIVEL, diaMes, URL_PAGO_APPLE, cambioInmediato, CLAVE_CAMBIO } from '../logica/suscripcion-apple.js';
import { fechaMadrid } from '../logica/fechas.js';

const moneda = ({ importe, moneda: cod }) => { try { return new Intl.NumberFormat('es-ES', { style: 'currency', currency: cod || 'EUR' }).format(importe); } catch { return `${Math.round(importe)} €`; } };

// (la pantalla de los planes, en su trozo de siempre: si se importara de aquí, sus estilos dejarían de ir con ella)
const PlanesEsencial = perezoso(() => import('./EsencialCompra.jsx'), 'PlanesEsencial', { mientras: <Cargando texto="Cargando los planes" /> });

// Lo de su suscripción: { r (el resumen), recargar } (r: undefined mientras carga; null si no hay)
export function useSuscripcionApple() {
  const { api } = useApp();
  const [r, setR] = useState(undefined);
  const cargar = () => Promise.resolve(api?.misSuscripcionesApple?.()).then((filas) => setR(resumenSuscripcion(suscripcionVigente(filas || []), fechaMadrid()))).catch(() => setR(null));
  useEffect(() => { cargar(); }, []);
  return { r, recargar: cargar };
}

// Una línea con su estado: lo que sale debajo de su plan en Ajustes
export function textoEstado(r, hoy = fechaMadrid()) {
  if (!r) return '';
  const cada = r.periodo === 'anual' ? 'Anual' : 'Mensual';
  if (r.estado === 'en_gracia') return `No se ha podido cobrar: revisa tu forma de pago antes del ${diaMes(r.hasta, hoy)}`;
  if (r.estado === 'reintentando') return 'No se ha podido cobrar: revisa tu forma de pago en Apple';
  if (!r.acceso) return r.hasta ? `Terminó el ${diaMes(r.hasta, hoy)}` : 'Terminada';
  if (!r.renueva) return `${cada}. No se renueva: sigues dentro hasta el ${diaMes(r.hasta, hoy)}`;
  return r.hasta ? `${cada}. Se renueva el ${diaMes(r.hasta, hoy)}` : cada;
}

// ---------- La hoja para cambiar de plan ----------
export function HojaCambiarPlan({ actual, nivel, periodo, alCerrar, alCambiado = null }) {
  const { backend, recargar, aviso, atleta } = useApp();
  // (1.0.5, punto 10) si el cambio entra en la próxima renovación, «Tu primer mes» no dice el precio (sería el de antes)
  const apuntar = () => { if (actual?.hasta && !cambioInmediato(actual, nivel)) try { localStorage.setItem(CLAVE_CAMBIO(atleta?.id), actual.hasta); } catch { /* sin almacenamiento */ } };
  return (
    <Hoja titulo="Cambiar tu plan" alCerrar={alCerrar}>
      <PlanesEsencial cuentaId={backend.auth.sesion()?.user?.id} cambio={{ actual, nivel, periodo }}
        alComprado={(texto) => { apuntar(); alCerrar(); aviso?.(texto || 'Listo: tu plan está cambiado'); recargar?.(); alCambiado?.(); }} />
    </Hoja>
  );
}

// ---------- «Tu suscripción», en Ajustes ----------
export function GrupoSuscripcionApple() {
  const { backend } = useApp();
  const { r, recargar } = useSuscripcionApple();
  const [cambio, setCambio] = useState(null);   // { nivel, periodo }
  const [lista, setLista] = useState(null);
  const ofertas = ofertasSuscripcion(r || null);
  useEffect(() => { if (ofertas.anual) planes().then(setLista).catch(() => setLista([])); }, [ofertas.anual]);
  const ahorro = ofertas.anual ? ahorroAnual(lista, r.nivel) : null;
  const enApple = (que) => (que === 'gestionar' ? gestionar() : sincronizar(backend, { restaurar: true })).then(() => recargar()).catch(() => {});
  return (
    <GrupoIos titulo="Tu suscripción" id="grupo-suscripcion" pie="Se cobra en tu cuenta de Apple. Si la cancelas, sigues dentro hasta el final del periodo pagado.">
      {r && <FilaIos icono="estrella" titulo={`FBE Esencial · ${NOMBRE_NIVEL[r.nivel]}`} detalle={textoEstado(r)} clase="susc-estado" />}
      {r && (r.estado === 'en_gracia' || r.estado === 'reintentando') && (
        <FilaIos icono="alerta" tono="alerta" titulo="Revisar mi pago en Apple" detalle="La forma de pago de tu cuenta de Apple" href={URL_PAGO_APPLE} etiqueta="Revisar mi pago en Apple" />
      )}
      {ofertas.nutricion && (
        <FilaIos icono="nutricion" titulo="Añade la nutrición" detalle="Plan de nutrición con ajuste cada semana y menú con las recetas del recetario. El cambio es inmediato."
          alTocar={() => { vibrar('toque'); setCambio({ nivel: 'nutricion', periodo: r.periodo }); }} etiqueta="Añade la nutrición" clase="susc-oferta" />
      )}
      {ofertas.anual && (
        <FilaIos icono="calendario" titulo="Pásate al anual" detalle={ahorro ? `Ahorras ${moneda(ahorro)} al año. El cambio se hace en tu próxima renovación.` : 'Pagas una vez al año y ahorras. El cambio se hace en tu próxima renovación.'}
          alTocar={() => { vibrar('toque'); setCambio({ nivel: r.nivel, periodo: 'anual' }); }} etiqueta="Pásate al anual" clase="susc-oferta" />
      )}
      <FilaIos icono="ajustes" titulo="Gestionar la suscripción" detalle="Cambiar de plan o darte de baja, en tu cuenta de Apple" alTocar={() => enApple('gestionar')} etiqueta="Gestionar la suscripción" />
      <FilaIos icono="reiniciar" titulo="Restaurar compras" detalle="Si cambias de iPhone o algo no cuadra" alTocar={() => enApple('restaurar')} etiqueta="Restaurar compras" />
      {cambio && <HojaCambiarPlan actual={r} {...cambio} alCerrar={() => setCambio(null)} alCambiado={recargar} />}
    </GrupoIos>
  );
}

// ---------- La tarjeta de Hoy ----------
const CLAVE_VISTAS = (id) => `fbe-suscripcion-vistas-${id}`;
const leerVistas = (id) => { try { return JSON.parse(localStorage.getItem(CLAVE_VISTAS(id)) || '{}') || {}; } catch { return {}; } };
const guardarVistas = (id, v) => { try { localStorage.setItem(CLAVE_VISTAS(id), JSON.stringify(v)); } catch { /* sin almacenamiento */ } };

export function TarjetaSuscripcionApple() {
  const { atleta } = useApp();
  const { r, recargar } = useSuscripcionApple();
  const [vistas, setVistas] = useState(() => leerVistas(atleta?.id));
  const [cambio, setCambio] = useState(null);
  const [lista, setLista] = useState(null);
  const hoy = fechaMadrid();
  const que = tarjetaSuscripcion(r || null, { hoy, inicio: atleta?.esencial_inicio || null, vistas });
  useEffect(() => { if (que === 'anual') planes().then(setLista).catch(() => setLista([])); }, [que]);
  if (!que) return null;
  const cerrar = (k, v = true) => { vibrar('toque'); const n = { ...vistas, [k]: v }; setVistas(n); guardarVistas(atleta?.id, n); };
  const ahorro = que === 'anual' ? ahorroAnual(lista, r.nivel) : null;
  const ahoraNo = (k, v) => <button type="button" class="btn btn-peq plano" onClick={() => cerrar(k, v)}>Ahora no</button>;
  let cuerpo;
  if (que === 'cobro') {
    cuerpo = (
      <>
        <strong>No se ha podido cobrar tu suscripción</strong>
        <span>Apple lo vuelve a intentar estos días y, mientras, sigues con todo. Para no perder tu plan, revisa tu forma de pago antes del {diaMes(r.hasta, hoy)}.</span>
        <span class="fila-envolver"><a class="btn btn-peq btn-primario" href={URL_PAGO_APPLE} target="_blank" rel="noopener">Revisar mi pago en Apple</a></span>
      </>
    );
  } else if (que === 'fin') {
    cuerpo = (
      <>
        <strong>Tu plan acaba el {diaMes(r.hasta, hoy)}</strong>
        <span>Quitaste la renovación: hasta ese día sigues con todo. Si quieres seguir, vuelve a activarla en tu cuenta de Apple.</span>
        <span class="fila-envolver">
          <button type="button" class="btn btn-peq btn-primario" onClick={() => { vibrar('toque'); gestionar().then(() => recargar()).catch(() => {}); }}>Seguir con FBE Esencial</button>
          {ahoraNo('fin', r.hasta)}
        </span>
      </>
    );
  } else if (que === 'nutricion') {
    cuerpo = (
      <>
        <strong>¿Le añades la nutrición?</strong>
        <span>Tu plan de nutrición, con ajuste cada semana, y el menú semanal con las recetas del recetario, junto a tu entrenamiento.</span>
        <span class="fila-envolver">
          <button type="button" class="btn btn-peq btn-primario" onClick={() => { vibrar('toque'); setCambio({ nivel: 'nutricion', periodo: r.periodo }); }}>Ver el plan</button>
          {ahoraNo('nutricion')}
        </span>
      </>
    );
  } else {
    cuerpo = (
      <>
        <strong>Pásate al anual</strong>
        <span>{ahorro ? `Pagas una vez al año y ahorras ${moneda(ahorro)}.` : 'Pagas una vez al año y ahorras.'} El cambio se hace en tu próxima renovación.</span>
        <span class="fila-envolver">
          <button type="button" class="btn btn-peq btn-primario" onClick={() => { vibrar('toque'); setCambio({ nivel: r.nivel, periodo: 'anual' }); }}>Ver el plan anual</button>
          {ahoraNo('anual')}
        </span>
      </>
    );
  }
  return (
    <>
      <div class={`nota-coach susc-tarjeta susc-${que}`} data-suscripcion={que} role={que === 'cobro' ? 'alert' : undefined}>
        <Icono n={que === 'cobro' ? 'alerta' : que === 'fin' ? 'calendario' : que === 'nutricion' ? 'nutricion' : 'estrella'} />
        <div class="pila-s">{cuerpo}</div>
      </div>
      {cambio && <HojaCambiarPlan actual={r} {...cambio} alCerrar={() => setCambio(null)} alCambiado={() => { recargar(); cerrar(cambio.periodo === 'anual' && cambio.nivel === r.nivel ? 'anual' : 'nutricion'); }} />}
    </>
  );
}
